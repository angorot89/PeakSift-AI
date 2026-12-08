"""The operator's report: counts finished, failed and stuck work, flags only what needs a person,
and never prints an address, id or file name. The command's exit status says whether anything
needs attention; ``--send`` and the beat task email it to OPS_REPORT_EMAIL."""

from datetime import UTC, datetime, timedelta

import pytest
from pydantic import ValidationError

from app.cli import report as report_cli
from app.core.config import Settings, get_settings
from app.models import ClipDetectionRun, Transcription, Video
from app.services import ops_report
from app.services.storage import StoredObject
from app.workers import ops_tasks
from tests.test_media_deletion import (
    library,
    sign_up,
    storage,  # noqa: F401 (fixture)
)

HEALTHY = {"database": "ok", "redis": "ok", "storage": "ok"}


class Backups:
    """A backup bucket holding manifests written at the given times."""

    def __init__(self, *written: datetime) -> None:
        self.items = [
            StoredObject(f"backups/b{index}/manifest.json", 10, at)
            for index, at in enumerate(written)
        ] + [StoredObject("backups/b0/database.dump", 10, datetime.now(UTC))]

    def list_objects(self, prefix: str):
        assert prefix == "backups"
        return iter(self.items)


def line(report: ops_report.Report, label: str) -> ops_report.JobLine:
    return next(job for job in report.jobs if job.label == label)


@pytest.fixture
def world(client, db_session, storage):  # noqa: F811
    lib = library(db_session, storage, sign_up(client, "creator@example.com"))
    sign_up(client, "second@example.com")
    now = datetime.now(UTC)
    video = lib["video"]

    def another_video() -> Video:  # one transcription per video; no bytes kept
        key = storage.generate_key("mp4")
        return Video(project=lib["project"], original_filename="o.mp4", content_type="video/mp4",
                     storage_key=key, file_size=0, status="uploaded")  # fmt: skip

    # A transcription waiting since two hours ago: stuck (the threshold is 30 minutes).
    stuck = Transcription(video=another_video(), provider="f", model="f", status="queued",
                          created_at=now - timedelta(hours=2))  # fmt: skip
    # One that started a minute ago is just working.
    working = Transcription(video=another_video(), provider="f", model="f",
                            status="transcribing", created_at=now,
                            started_at=now - timedelta(minutes=1))  # fmt: skip
    failed = ClipDetectionRun(
        video=video, transcription=stuck, transcript_fingerprint="e" * 64, provider="o",
        model="m", config={}, status="failed", completed_at=now - timedelta(minutes=5),
    )  # fmt: skip
    old_failure = ClipDetectionRun(
        video=video, transcription=stuck, transcript_fingerprint="d" * 64, provider="o",
        model="m", config={}, status="failed", completed_at=now - timedelta(days=3),
    )  # fmt: skip
    db_session.add_all([stuck, working, failed, old_failure])
    db_session.commit()
    return lib


def test_the_report_counts_work_and_flags_what_is_stuck(world, db_session):
    settings = get_settings()
    now = datetime.now(UTC) + timedelta(seconds=1)
    report = ops_report.build(db_session, settings, now=now, health=HEALTHY,
                              backups=Backups(now - timedelta(hours=3)))  # fmt: skip

    assert (report.new_accounts, report.accounts, report.suspended) == (2, 2, 0)
    transcripts = line(report, "Transcripts")
    assert (transcripts.finished, transcripts.failed, transcripts.stuck) == (1, 0, 1)
    moments = line(report, "Finding moments")
    assert (moments.finished, moments.failed, moments.stuck) == (1, 1, 0)  # the old one is out
    assert line(report, "Clips").finished == 1
    assert report.storage_bytes == 10  # the video and the music, 5 bytes each
    assert report.overdue_posts == 0
    assert report.backup_age == timedelta(hours=3)
    # Only the stuck transcription needs a person; failures are counted, not flagged.
    assert report.attention == ["Transcripts: 1 job has stopped making progress."]
    assert ops_report.subject(report) == "PeakSift: 1 thing needs attention"

    week = ops_report.build(db_session, settings, hours=24 * 7, now=now, health=HEALTHY)
    assert line(week, "Finding moments").failed == 2


def test_health_and_backups_need_attention_when_they_fail(world, db_session):
    settings = get_settings()
    now = datetime.now(UTC)
    unhealthy = {**HEALTHY, "redis": "unavailable"}
    backups = Backups(now - timedelta(days=3), now - timedelta(days=4))
    old = ops_report.build(db_session, settings, now=now, health=unhealthy, backups=backups)
    assert "Health check redis is unavailable." in old.attention
    assert "The newest backup is 3 days old." in old.attention
    assert ops_report.subject(old) == "PeakSift: 3 things need attention"

    empty = ops_report.build(db_session, settings, now=now, health=HEALTHY, backups=Backups())
    assert "No backup was found in the backup bucket." in empty.attention

    unchecked = ops_report.build(db_session, settings, now=now, health=HEALTHY)
    assert not any("backup" in note for note in unchecked.attention)
    assert "not checked (no BACKUP_S3_BUCKET)" in ops_report.render(unchecked)


def test_the_text_holds_counts_never_addresses_or_ids(world, db_session):
    report = ops_report.build(db_session, get_settings(), health=HEALTHY)
    text = ops_report.render(report)

    assert "Needs attention" in text and "Transcripts" in text and "Storage kept" in text
    for private in ("creator@example.com", "second@example.com", str(world["video"].id),
                    str(world["project"].id), "s.mp4", world["video"].storage_key):  # fmt: skip
        assert private not in text


@pytest.fixture
def mail_settings(tmp_path) -> Settings:
    return Settings(**{**get_settings().model_dump(), "mail_backend": "outbox",
                       "mail_from": "PeakSift <no-reply@example.com>",
                       "mail_outbox_dir": tmp_path / "outbox",
                       "ops_report_email": "ops@example.com"})  # fmt: skip


@pytest.fixture
def cli(db_session, monkeypatch, mail_settings):
    monkeypatch.setattr(report_cli, "SessionLocal", lambda: db_session)
    monkeypatch.setattr(db_session, "close", lambda: None)
    monkeypatch.setattr(report_cli, "get_settings", lambda: mail_settings)
    monkeypatch.setattr(
        ops_report, "collect",
        lambda db, settings, hours=24: ops_report.build(db, settings, hours=hours, health=HEALTHY),
    )  # fmt: skip
    return report_cli.main


def test_the_command_exits_1_when_something_needs_attention_and_sends(
    world, cli, capsys, mail_settings
):
    assert cli([]) == 1
    printed = capsys.readouterr().out
    assert "stopped making progress" in printed and "creator@example.com" not in printed

    assert cli(["--send"]) == 1
    assert capsys.readouterr().out.endswith("Sent.\n")
    [message] = (mail_settings.mail_outbox_dir).glob("*.eml")
    sent = message.read_text()
    assert "To: ops@example.com" in sent and "Subject: PeakSift: 1 thing needs attention" in sent


def test_the_command_exits_0_when_all_is_well(client, db_session, storage, cli, capsys):  # noqa: F811
    sign_up(client, "creator@example.com")
    assert cli(["--hours", "1"]) == 0
    assert "Nothing needs attention." in capsys.readouterr().out
    with pytest.raises(SystemExit):
        cli(["--hours", "0"])


def test_the_daily_task_emails_only_when_an_address_is_set(
    world, db_session, monkeypatch, mail_settings
):
    monkeypatch.setattr(ops_tasks, "SessionLocal", lambda: db_session)
    monkeypatch.setattr(db_session, "close", lambda: None)
    monkeypatch.setattr(
        ops_report, "collect", lambda db, settings: ops_report.build(db, settings, health=HEALTHY)
    )
    unset = mail_settings.model_copy(update={"ops_report_email": ""})
    monkeypatch.setattr(ops_tasks, "get_settings", lambda: unset)
    ops_tasks.send_ops_report_task()
    assert not mail_settings.mail_outbox_dir.exists()

    monkeypatch.setattr(ops_tasks, "get_settings", lambda: mail_settings)
    ops_tasks.send_ops_report_task()
    assert len(list(mail_settings.mail_outbox_dir.glob("*.eml"))) == 1


def test_a_report_address_needs_an_email_provider():
    with pytest.raises(ValidationError, match="OPS_REPORT_EMAIL needs MAIL_BACKEND"):
        Settings(ops_report_email="ops@example.com", mail_backend="disabled")
    with pytest.raises(ValidationError, match="OPS_REPORT_EMAIL must be an email address"):
        Settings(ops_report_email="not an address", mail_backend="outbox",
                 mail_from="no-reply@example.com")  # fmt: skip

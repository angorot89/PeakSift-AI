"""The operator's report: is PeakSift working, and does anything need a person?

One plain-text summary of a recent window (24 hours by default):

- **Accounts**: new sign-ups, all accounts, suspended accounts.
- **Work**: for each kind of background job, how many finished, failed, and are stuck. A job is
  stuck when it is waiting or working and nothing has happened to it for longer than that kind's
  stale threshold (the same settings the pipelines use to allow a restart). Stuck work is never
  restarted from here: that stays the creator's retry.
- **Scheduled posts** whose time passed without being released (beat is not running).
- **Storage**: everything creators keep, summed from recorded sizes.
- **Health**: the worker checks (database, Redis, storage, scratch, media tools).
- **Backups**: the age of the newest backup copied to the ``BACKUP_S3_*`` bucket.

"Needs attention" lists stuck work, overdue posts, failed health checks and a missing or old
backup. Failures alone are counted, not flagged: a creator's unreadable upload fails normally.

The report holds counts, sizes and ages only: never addresses, ids, file names, storage keys,
error messages or hosts. ``python -m app.cli.report`` prints it; with ``OPS_REPORT_EMAIL`` set,
Celery beat emails it daily at ``OPS_REPORT_HOUR`` (UTC).
"""

import logging
from collections.abc import Callable
from dataclasses import dataclass, field
from datetime import UTC, datetime, timedelta

from sqlalchemy import func, select, union_all
from sqlalchemy.orm import Session

from app.core.config import Settings, storage_problems
from app.models import (
    AnalyticsSync,
    AudioAsset,
    AutoEditPlan,
    BrollAnalysis,
    CaptionTrack,
    Clip,
    ClipDetectionRun,
    ClipEdit,
    DataExport,
    PublishJob,
    ReframeAnalysis,
    Transcription,
    User,
    Video,
    VisualAsset,
    VisualSemanticIndex,
)
from app.models.publish_job import PublishStatus
from app.services.storage import S3StorageProvider, StorageProvider
from app.services.storage_allowance import size_label

logger = logging.getLogger(__name__)

# A scheduled post is overdue when it is still waiting this long after its time.
OVERDUE_GRACE = timedelta(minutes=15)


@dataclass(frozen=True)
class JobKind:
    label: str
    model: type
    done: tuple[str, ...]  # statuses that mean "finished well"
    failed: tuple[str, ...]
    waiting: tuple[str, ...]  # queued or working: can become stuck
    stale_seconds: Callable[[Settings], int]


def _kinds() -> tuple[JobKind, ...]:
    def seconds(name: str) -> Callable[[Settings], int]:
        return lambda settings: getattr(settings, name)

    working = ("queued",)
    return (
        JobKind("Transcripts", Transcription, ("completed",), ("failed",),
                (*working, "extracting_audio", "transcribing"),
                seconds("transcription_stale_after_seconds")),
        JobKind("Finding moments", ClipDetectionRun, ("completed",), ("failed",),
                (*working, "preparing_transcript", "analyzing", "validating", "ranking"),
                seconds("clip_detection_stale_after_seconds")),
        JobKind("Clips", Clip, ("ready",), ("failed",), (*working, "rendering", "validating"),
                seconds("clip_render_stale_after_seconds")),
        JobKind("Shorts", ClipEdit, ("ready",), ("failed",), (*working, "rendering", "validating"),
                seconds("clip_render_stale_after_seconds")),
        JobKind("Word timing", CaptionTrack, ("completed",), ("failed",),
                (*working, "preparing_audio", "aligning", "validating"),
                seconds("caption_timing_stale_after_seconds")),
        JobKind("Reframing", ReframeAnalysis, ("completed",), ("failed",),
                (*working, "sampling", "detecting", "tracking", "planning"),
                seconds("reframe_stale_after_seconds")),
        JobKind("B-roll ideas", BrollAnalysis, ("completed",), ("failed",),
                (*working, "analyzing", "validating"), seconds("broll_stale_after_seconds")),
        JobKind("Auto Edit", AutoEditPlan, ("ready", "applied"), ("failed",),
                (*working, "analyzing", "planning", "validating"),
                seconds("auto_edit_stale_after_seconds")),
        JobKind("Visual search", VisualSemanticIndex, ("ready",), ("failed",),
                (*working, "indexing"), seconds("semantic_stale_after_seconds")),
        # Uploaded and processing wait on the platform, not on a worker: never stuck here.
        JobKind("Publishing", PublishJob, ("published",), ("failed", "provider_failed"),
                ("queued", "preparing", "uploading"), seconds("publish_stale_after_seconds")),
        JobKind("Analytics syncs", AnalyticsSync, ("completed",), ("failed",),
                (*working, "syncing"), seconds("performance_sync_stale_after_seconds")),
        JobKind("Data downloads", DataExport, ("ready", "expired"), ("failed",),
                (*working, "building"), lambda s: s.data_export_stale_minutes * 60),
    )  # fmt: skip


KINDS = _kinds()


@dataclass(frozen=True)
class JobLine:
    label: str
    finished: int
    failed: int
    stuck: int


@dataclass
class Report:
    since: datetime
    until: datetime
    new_accounts: int
    accounts: int
    suspended: int
    jobs: list[JobLine]
    overdue_posts: int
    storage_bytes: int
    health: dict[str, str]
    backup_age: timedelta | None  # None: no backup found (or not checked)
    backup_checked: bool
    backup_max_age: timedelta
    attention: list[str] = field(default_factory=list)


def _ended(model) -> object:
    """When a job reached its final status (rows without ``updated_at`` use ``created_at``)."""
    updated = getattr(model, "updated_at", None)
    return func.coalesce(model.completed_at, updated if updated is not None else model.created_at)


def _last_activity(model) -> object:
    heartbeat = getattr(model, "heartbeat_at", None)
    parts = [heartbeat] if heartbeat is not None else []
    return func.coalesce(*parts, model.started_at, model.created_at)


def job_line(db: Session, kind: JobKind, settings: Settings, since, now) -> JobLine:
    model = kind.model
    ended = _ended(model)
    in_window = (ended >= since) & (ended <= now)
    stale_before = now - timedelta(seconds=kind.stale_seconds(settings))
    finished, failed, stuck = db.execute(
        select(
            func.count().filter(model.status.in_(kind.done), in_window),
            func.count().filter(model.status.in_(kind.failed), in_window),
            func.count().filter(
                model.status.in_(kind.waiting), _last_activity(model) < stale_before
            ),
        )
    ).one()
    return JobLine(kind.label, int(finished), int(failed), int(stuck))


def storage_total(db: Session) -> int:
    parts = [
        select(Video.file_size.label("size")),
        select(Clip.file_size).where(Clip.storage_key.is_not(None)),
        select(ClipEdit.file_size).where(ClipEdit.storage_key.is_not(None)),
        select(AudioAsset.file_size),
        select(VisualAsset.file_size),
    ]
    files = union_all(*parts).subquery()
    return int(db.scalar(select(func.coalesce(func.sum(files.c.size), 0))) or 0)


def backup_storage(settings: Settings) -> StorageProvider | None:
    """The ``BACKUP_S3_*`` bucket, or None when it is not configured."""
    if not settings.backup_s3_bucket:
        return None
    check = settings.model_copy(update={
        "storage_backend": "s3",
        **{f"s3_{name}": getattr(settings, f"backup_s3_{name}") for name in (
            "endpoint_url", "region", "bucket", "access_key_id", "secret_access_key",
            "path_style", "secure")},
    })  # fmt: skip
    if storage_problems(check):
        return None
    return S3StorageProvider.from_settings(settings, prefix="backup_s3")


def newest_backup(storage: StorageProvider) -> datetime | None:
    """When the newest backup's manifest (``backups/<name>/manifest.json``) was written."""
    newest = None
    for item in storage.list_objects("backups"):
        if item.key.endswith("/manifest.json") and (newest is None or item.modified > newest):
            newest = item.modified
    return newest


def build(
    db: Session,
    settings: Settings,
    *,
    hours: int = 24,
    now: datetime | None = None,
    health: dict[str, str] | None = None,
    backups: StorageProvider | None = None,
) -> Report:
    now = now or datetime.now(UTC)
    since = now - timedelta(hours=hours)
    new_accounts, accounts, suspended = db.execute(
        select(
            func.count().filter(User.created_at >= since),
            func.count(),
            func.count().filter(User.suspended_at.is_not(None)),
        ).select_from(User)
    ).one()
    jobs = [job_line(db, kind, settings, since, now) for kind in KINDS]
    overdue = int(
        db.scalar(
            select(func.count()).where(
                PublishJob.status == PublishStatus.SCHEDULED,
                PublishJob.scheduled_at < now - OVERDUE_GRACE,
            )
        )
        or 0
    )
    backup_age = None
    if backups is not None:
        try:
            if (written := newest_backup(backups)) is not None:
                backup_age = max(now - written, timedelta(0))
        except Exception as error:  # noqa: BLE001 — an unreachable bucket is "not found"
            logger.warning("Backup bucket could not be listed: %s", type(error).__name__)
    report = Report(
        since=since,
        until=now,
        new_accounts=int(new_accounts),
        accounts=int(accounts),
        suspended=int(suspended),
        jobs=jobs,
        overdue_posts=overdue,
        storage_bytes=storage_total(db),
        health=dict(health or {}),
        backup_age=backup_age,
        backup_checked=backups is not None,
        backup_max_age=timedelta(hours=settings.ops_backup_max_hours),
    )
    report.attention = attention(report)
    return report


def attention(report: Report) -> list[str]:
    notes = []
    for name, result in report.health.items():
        if result != "ok":
            notes.append(f"Health check {name} is {result}.")
    for line in report.jobs:
        if line.stuck:
            jobs = "job has" if line.stuck == 1 else "jobs have"
            notes.append(f"{line.label}: {line.stuck} {jobs} stopped making progress.")
    if report.overdue_posts:
        posts = "post is" if report.overdue_posts == 1 else "posts are"
        notes.append(
            f"{report.overdue_posts} scheduled {posts} past their time and not released: "
            "is Celery beat running?"
        )
    if report.backup_checked:
        if report.backup_age is None:
            notes.append("No backup was found in the backup bucket.")
        elif report.backup_age > report.backup_max_age:
            notes.append(f"The newest backup is {_age(report.backup_age)} old.")
    return notes


def _age(age: timedelta) -> str:
    hours = int(age.total_seconds() // 3600)
    if hours < 1:
        return "less than an hour"
    if hours < 48:
        return f"{hours} hour{'s' if hours != 1 else ''}"
    return f"{hours // 24} days"


def _when(moment: datetime) -> str:
    return moment.astimezone(UTC).strftime("%Y-%m-%d %H:%M UTC")


def subject(report: Report) -> str:
    count = len(report.attention)
    if not count:
        return "PeakSift: all clear"
    if count == 1:
        return "PeakSift: 1 thing needs attention"
    return f"PeakSift: {count} things need attention"


def render(report: Report) -> str:
    lines = [f"PeakSift report, {_when(report.since)} to {_when(report.until)}", ""]
    if report.attention:
        lines.append("Needs attention")
        lines += [f"- {note}" for note in report.attention]
    else:
        lines.append("Nothing needs attention.")
    lines += [
        "",
        "Accounts",
        f"  New: {report.new_accounts}   All: {report.accounts}   Suspended: {report.suspended}",
        "",
        "Work                  Finished   Failed    Stuck",
    ]
    lines += [
        f"  {line.label:<20}{line.finished:>8}{line.failed:>9}{line.stuck:>9}"
        for line in report.jobs
    ]
    lines += ["", f"Scheduled posts overdue: {report.overdue_posts}"]
    lines.append(f"Storage kept for creators: {size_label(report.storage_bytes)}")
    if report.backup_checked:
        found = _age(report.backup_age) + " old" if report.backup_age is not None else "none found"
        lines.append(f"Newest backup: {found}")
    else:
        lines.append("Newest backup: not checked (no BACKUP_S3_BUCKET)")
    if report.health:
        lines += ["", "Health"]
        lines += [f"  {name}: {result}" for name, result in report.health.items()]
    return "\n".join(lines) + "\n"


def collect(db: Session, settings: Settings, *, hours: int = 24) -> Report:
    """The full report: worker health checks and the backup bucket included."""
    from app.services.health import run_checks, worker_checks
    from app.services.storage import media_storage

    health = run_checks(worker_checks(settings, media_storage(settings)), deadline=10)
    return build(db, settings, hours=hours, health=health, backups=backup_storage(settings))


def send(report: Report, settings: Settings) -> None:
    """Email the report to ``OPS_REPORT_EMAIL`` (MailUnavailable / MailFailed otherwise)."""
    from app.services.mail import MailUnavailable, send_mail

    to = settings.ops_report_email.strip()
    if not to:
        raise MailUnavailable
    send_mail(settings, to, subject(report), render(report))

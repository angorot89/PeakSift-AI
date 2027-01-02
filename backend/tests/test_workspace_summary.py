"""Workspace summaries for Home and the project overview: real facts from existing rows,
owner-scoped, nothing internal, the most recently active projects first."""

import uuid
from datetime import UTC, date, datetime, timedelta

from sqlalchemy import select

from app.models import ClipCandidate, Project, PublishedContent, PublishJob, User, Video
from app.services.performance.provenance import PROVENANCE_VERSION
from tests.test_auto_edit_model import make_plan, ready
from tests.test_clip_edit_api import ready_clip, sign_up
from tests.test_clip_edit_model import make_edit
from tests.test_video_upload import create_project

INTERNAL = ("storage_key", "celery_task_id", "fingerprint", "provider", "config")


def me(db, email):
    return db.scalar(select(User).where(User.email == email))


def test_signed_out_is_refused(client):
    client.cookies.clear()
    assert client.get("/workspace/home").status_code == 401
    assert client.get("/workspace/recordings").status_code == 401


def test_recordings_only_returns_my_sources_and_no_transcript_text(client, db_session):
    sign_up(client, "private@example.com")
    ready_clip(db_session, "private@example.com")
    client.cookies.clear()
    sign_up(client, "finder@example.com")
    create_project(client, "Still empty")
    assert client.get("/workspace/recordings").json() == []
    video = ready_clip(db_session, "finder@example.com")["clip"].video
    assert client.get("/workspace/recordings").json() == [
        {
            "project_id": str(video.project_id),
            "project_name": "Stream",
            "video_id": str(video.id),
            "filename": "s.mp4",
            "duration_seconds": 60.0,
            "video_status": "ready",
            "transcript_status": "completed",
            "speech": "short",
        }
    ]


def test_recordings_do_not_search_silence_or_unfinished_transcripts(client, db_session):
    sign_up(client, "quiet@example.com")
    video = ready_clip(db_session, "quiet@example.com", transcript=False)["clip"].video
    # Even with lines already saved, search must wait for transcription to finish.
    (row,) = client.get("/workspace/recordings").json()
    assert row["transcript_status"] == "transcribing" and row["speech"] is None
    video.transcription.status = "completed"
    video.transcription.segments[0].end_time = 25.0
    db_session.commit()
    (row,) = client.get("/workspace/recordings").json()
    assert row["speech"] == "available"
    video.transcription.full_text = "x" * 28 + " " + "x" * 30 + "\ufffd"
    db_session.commit()
    (row,) = client.get("/workspace/recordings").json()
    assert row["speech"] == "review"
    video.transcription.full_text = "x" * 28 + " real speech"
    db_session.commit()
    (row,) = client.get("/workspace/recordings").json()
    assert row["speech"] == "available"
    video.transcription.full_text = ""
    video.transcription.segments.clear()
    db_session.commit()
    (row,) = client.get("/workspace/recordings").json()
    assert row["transcript_status"] == "completed" and row["speech"] == "none"


def test_recordings_use_the_latest_upload_even_when_it_is_not_ready(client, db_session):
    sign_up(client, "new@example.com")
    old = ready_clip(db_session, "new@example.com")["clip"].video
    replacement = Video(
        project=old.project,
        original_filename="new.mp4",
        storage_key=f"videos/{uuid.uuid4().hex}.mp4",
        content_type="video/mp4",
        file_size=42,
        status="processing_metadata",
        created_at=old.created_at + timedelta(seconds=1),
    )
    db_session.add(replacement)
    db_session.commit()
    (row,) = client.get("/workspace/recordings").json()
    assert row["video_id"] == str(replacement.id)
    assert row["transcript_status"] is None and row["speech"] is None
    assert row["video_status"] == "processing_metadata"


def test_an_empty_project_has_nothing_to_report(client, db_session):
    sign_up(client, "empty@example.com")
    project = create_project(client, "Fresh idea")
    body = client.get(f"/projects/{project['id']}/summary").json()
    assert body["name"] == "Fresh idea"
    assert body["source"] is None and body["transcript"] is None and body["detection"] is None
    assert body["clips"] == {
        "total": 0,
        "ready": 0,
        "working": 0,
        "failed": 0,
        "latest_ready_id": None,
    }
    assert body["shorts"]["recent"] == [] and body["plans"] == {"ready": 0, "latest_ready": None}
    assert body["published"]["uploads"] == 0 and body["published"]["last_synced_at"] is None


def test_a_worked_project_reports_each_stage(client, db_session):
    sign_up(client, "busy@example.com")
    ctx = ready_clip(db_session, "busy@example.com")
    clip = ctx["clip"]
    run = clip.candidate.run
    for rank, decision in ((2, "dismissed"), (3, "saved"), (4, "undecided")):
        db_session.add(ClipCandidate(
            run=run, video_id=clip.video_id, start_time=40.0, end_time=55.0,
            duration_seconds=15.0, title=f"Moment {rank}", hook="h", rationale="r",
            category="insight", transcript_excerpt="x", overall_score=70, hook_score=70,
            entertainment_score=70, clarity_score=70, payoff_score=70, completeness_score=70,
            rank=rank, decision=decision,
        ))  # fmt: skip
    done = make_edit(db_session, clip, status="ready", storage_key=f"edits/{uuid.uuid4()}.mp4",
                     file_size=10, duration_seconds=20.0)  # fmt: skip
    make_edit(db_session, clip, status="rendering", config_fingerprint="b" * 64)
    make_plan(db_session, clip, **ready())
    db_session.add(PublishJob(
        user_id=me(db_session, "busy@example.com").id, edit_id=done.id, provider="youtube",
        title="t", privacy="private", category_id="22", fingerprint="c" * 64, status="uploaded",
        provider_video_id="abc123xyz", completed_at=datetime.now(UTC),
    ))  # fmt: skip
    project_id = clip.video.project_id
    db_session.add(PublishedContent(
        user_id=me(db_session, "busy@example.com").id, project_id=project_id, provider="youtube",
        remote_video_id="abc123xyz", title="t", published_at=datetime.now(UTC),
        provenance={}, provenance_version=PROVENANCE_VERSION,
        analytics_complete_through=date(2026, 10, 20), last_synced_at=datetime.now(UTC),
    ))  # fmt: skip
    db_session.commit()

    response = client.get(f"/projects/{project_id}/summary")
    body = response.json()
    assert body["source"]["status"] == "ready" and body["source"]["filename"] == "s.mp4"
    assert body["transcript"]["status"] == "completed"
    detection = body["detection"]
    assert (detection["status"], detection["candidates"], detection["undecided"]) == (
        "completed",
        4,
        2,
    )
    assert (detection["saved"], detection["dismissed"]) == (1, 1)
    assert [c["rank"] for c in detection["top"]] == [1, 3, 4]  # dismissed ones are left out
    assert body["clips"]["ready"] == 1 and body["clips"]["latest_ready_id"] == str(clip.id)
    shorts = body["shorts"]
    assert (shorts["total"], shorts["ready"], shorts["working"]) == (2, 1, 1)
    assert {s["status"] for s in shorts["recent"]} == {"ready", "rendering"}
    assert shorts["recent"][0]["clip_title"] in ("That Was Crazy!",)
    assert {s["layout"] for s in shorts["recent"]} == {"blur_background"}
    assert {s["caption_style"] for s in shorts["recent"]} == {"bold"}
    # Numbered among the clip's versions, as the Shorts library numbers them (both were made
    # in one transaction, so their order is the tie-break by id: check the numbering only).
    versions = sorted((s["version"]["number"], s["version"]["count"]) for s in shorts["recent"])
    assert versions == [(1, 2), (2, 2)]
    assert body["plans"]["ready"] == 1 and body["plans"]["latest_ready"]["clip_id"] == str(clip.id)
    assert body["published"]["uploads"] == 1 and body["published"]["with_analytics"] == 1
    for internal in INTERNAL:
        assert f'"{internal}"' not in response.text


def test_home_lists_the_most_recently_active_projects_and_ready_shorts(client, db_session):
    sign_up(client, "home@example.com")
    quiet = create_project(client, "Quiet")
    ctx = ready_clip(db_session, "home@example.com")
    make_edit(db_session, ctx["clip"], status="ready", storage_key=f"edits/{uuid.uuid4()}.mp4",
              file_size=10, duration_seconds=20.0)  # fmt: skip
    make_edit(db_session, ctx["clip"], status="failed", error_code="x", error_message="y",
              config_fingerprint="d" * 64)  # fmt: skip
    old = db_session.get(Project, uuid.UUID(quiet["id"]))
    old.updated_at = old.created_at = datetime.now(UTC) - timedelta(days=30)
    db_session.commit()
    body = client.get("/workspace/home").json()
    assert body["project_count"] == 2
    assert [p["name"] for p in body["projects"]] == ["Stream", "Quiet"]  # recent activity first
    [short] = body["recent_shorts"]  # only finished shorts
    assert short["status"] == "ready" and short["project_name"] == "Stream"
    assert short["clip_title"] == "That Was Crazy!"
    assert short["version"]["count"] == 2 and short["version"]["number"] in (
        1,
        2,
    )  # with the failed one


def test_summaries_are_private(client, db_session):
    sign_up(client, "owner@example.com")
    ctx = ready_clip(db_session, "owner@example.com")
    project_id = ctx["clip"].video.project_id
    sign_up(client, "someone@example.com")
    assert client.get(f"/projects/{project_id}/summary").status_code == 404
    body = client.get("/workspace/home").json()
    assert body["projects"] == [] and body["recent_shorts"] == [] and body["project_count"] == 0


def test_a_short_reads_published_only_once_youtube_confirmed_it(client, db_session):
    sign_up(client, "pub@example.com")
    ctx = ready_clip(db_session, "pub@example.com")
    user = me(db_session, "pub@example.com")
    edits = [
        make_edit(db_session, ctx["clip"], status="ready", storage_key=f"edits/{uuid.uuid4()}.mp4",
                  file_size=10, duration_seconds=20.0, config_fingerprint=c * 64)
        for c in "ef"
    ]  # fmt: skip
    for edit, status, fingerprint in ((edits[0], "published", "1"), (edits[1], "uploaded", "2")):
        db_session.add(PublishJob(
            user_id=user.id, edit_id=edit.id, provider="youtube", title="t", privacy="private",
            category_id="22", fingerprint=fingerprint * 64, status=status,
            provider_video_id=f"vid{fingerprint * 8}", completed_at=datetime.now(UTC),
        ))  # fmt: skip
    db_session.commit()
    published = {str(edits[0].id): True, str(edits[1].id): False}  # an upload in flight is not
    project = client.get(f"/projects/{ctx['clip'].video.project_id}/summary").json()
    assert {s["edit_id"]: s["published"] for s in project["shorts"]["recent"]} == published
    home = client.get("/workspace/home").json()
    assert {s["edit_id"]: s["published"] for s in home["recent_shorts"]} == published


def test_renders_lists_what_renders_now_and_what_just_finished(client, db_session):
    sign_up(client, "renders@example.com")
    ctx = ready_clip(db_session, "renders@example.com")
    clip = ctx["clip"]
    now = datetime.now(UTC)
    working = make_edit(db_session, clip, status="rendering", progress_percent=42,
                        heartbeat_at=now, started_at=now, config_fingerprint="1" * 64)  # fmt: skip
    long_ago = now - timedelta(hours=2)
    stuck = make_edit(db_session, clip, status="rendering", config_fingerprint="2" * 64,
                      started_at=long_ago, heartbeat_at=long_ago)  # fmt: skip
    just = make_edit(db_session, clip, status="ready", storage_key=f"edits/{uuid.uuid4()}.mp4",
                     file_size=10, duration_seconds=20.0, completed_at=now - timedelta(minutes=1),
                     config_fingerprint="3" * 64)  # fmt: skip
    failed = make_edit(db_session, clip, status="failed", error_code="x", error_message="y",
                       completed_at=now - timedelta(minutes=3),
                       config_fingerprint="4" * 64)  # fmt: skip
    make_edit(
        db_session,
        clip,
        status="ready",
        storage_key=f"edits/{uuid.uuid4()}.mp4",
        file_size=10,
        duration_seconds=20.0,
        completed_at=now - timedelta(hours=1),
        config_fingerprint="5" * 64,
    )  # fmt: skip  (finished long ago: not listed)
    db_session.commit()

    response = client.get("/workspace/renders")
    body = response.json()
    active = {item["edit_id"]: item for item in body["active"]}
    assert set(active) == {str(working.id), str(stuck.id)}
    assert active[str(working.id)]["progress_percent"] == 42
    assert active[str(working.id)]["stalled"] is False and active[str(stuck.id)]["stalled"] is True
    assert active[str(working.id)]["clip_title"] == "That Was Crazy!"
    assert active[str(working.id)]["project_id"] == str(clip.video.project_id)
    assert [item["edit_id"] for item in body["finished"]] == [str(just.id), str(failed.id)]
    assert [item["status"] for item in body["finished"]] == ["ready", "failed"]
    for internal in (*INTERNAL, "error_message", "error_code"):
        assert f'"{internal}"' not in response.text

    sign_up(client, "other@example.com")  # another creator sees none of it
    assert client.get("/workspace/renders").json() == {"active": [], "finished": []}
    client.cookies.clear()
    assert client.get("/workspace/renders").status_code == 401

"""One path from a single clip or ranked moments to reviewable, private drafts."""

import uuid
from datetime import UTC, datetime, timedelta
from types import SimpleNamespace

import pytest
from fastapi import HTTPException
from sqlalchemy import select

from app.api import preparations, prepare_step
from app.api.clip_detection import _current_fingerprint
from app.models import ClipCandidate, ClipEdit, DraftPreparation
from app.workers import preparation_tasks as tasks
from tests.test_auto_edit_api import clip_ctx, fake_queues, plan_now  # noqa: F401
from tests.test_find_clips import sign_up, transcribed


@pytest.fixture
def dispatched(monkeypatch):
    calls = []
    monkeypatch.setattr(preparations, "queue", calls.append)
    monkeypatch.setattr(tasks, "queue", lambda job, delay=0: calls.append(job))
    return calls


def moments(client, db):
    sign_up(client)
    url = transcribed(client, db)
    ids = [
        client.post(
            f"{url}/keep", json={"query": "talk", "start": start, "end": start + 20}
        ).json()["id"]
        for start in (0, 90)
    ]
    return url.replace("find-clips", "preparations"), {
        "candidate_ids": ids,
        "batch_id": str(uuid.uuid4()),
        "recipe": "clean",
    }


def test_submit_once_resume_and_preserve_ownership(client, db_session, dispatched):
    url, body = moments(client, db_session)
    first = client.post(url, json=body)
    assert first.status_code == 202 and len(dispatched) == 2
    assert all(
        set(j) == {"stage", "checks", "candidate_id", "batch_id", "clip_id", "plan_id"}
        for j in first.json()
    )
    assert client.post(url, json=body).status_code == 200
    assert client.post(url, json={**body, "words": False}).status_code == 409
    assert client.post(url, json={**body, "batch_id": str(uuid.uuid4())}).status_code == 409
    assert len(dispatched) == 2
    assert len(client.get(url, params={"batch_id": body["batch_id"]}).json()) == 2
    candidate = db_session.get(ClipCandidate, uuid.UUID(body["candidate_ids"][0]))
    for key, value in (("candidate_id", candidate.id), ("run_id", candidate.run_id)):
        assert client.get(url, params={key: value}).json()[0]["batch_id"] == body["batch_id"]
    assert client.get(url).status_code == 422
    client.cookies.clear()
    assert client.get(url, params={"batch_id": body["batch_id"]}).status_code == 401
    sign_up(client, "other@example.com")
    assert client.post(url, json=body).status_code == 404
    assert client.get(url, params={"batch_id": body["batch_id"]}).status_code == 404
    other = transcribed(client, db_session).replace("find-clips", "preparations")
    assert client.post(other, json=body).status_code == 404
    assert client.get(other, params={"batch_id": body["batch_id"]}).json() == []


def test_reject_entire_invalid_batch(client, db_session, dispatched):
    url, body = moments(client, db_session)
    first, last = body["candidate_ids"]
    for ids, status in (
        ([], 422),
        ([first] * 2, 422),
        ([first] * 11, 422),
        ([first, str(uuid.uuid4())], 404),
    ):
        assert client.post(url, json={**body, "candidate_ids": ids}).status_code == status
    for key, status in (("template_id", 404), ("music_asset_id", 409)):
        assert client.post(url, json={**body, key: str(uuid.uuid4())}).status_code == status
    candidate = db_session.get(ClipCandidate, uuid.UUID(last))
    candidate.decision = "dismissed"
    db_session.commit()
    assert client.post(url, json=body).status_code == 409
    candidate.decision = "undecided"
    candidate.run.transcript_fingerprint = "x" * 64
    db_session.commit()
    assert client.post(url, json=body).status_code == 409
    assert not dispatched and db_session.scalar(select(DraftPreparation.id)) is None


def tick(db, job):
    job.next_check = datetime.now(UTC) - timedelta(seconds=1)
    db.commit()
    tasks.advance(db, job.id)
    db.refresh(job)


def test_preparation_waits_for_analysis_and_never_applies(
    client,
    db_session,
    dispatched,
    fake_queues,  # noqa: F811
    monkeypatch,
):
    sign_up(client)
    ctx = clip_ctx(db_session)
    clip = ctx["clip"]
    clip.candidate.run.transcript_fingerprint = _current_fingerprint(db_session, clip.video)
    db_session.commit()
    url = ctx["base"].split("/clips/")[0] + "/preparations"
    body = {
        "batch_id": str(uuid.uuid4()),
        "candidate_ids": [str(clip.candidate_id)],
        "recipe": "clean",
    }
    state = SimpleNamespace(status="queued", is_stale=False)
    monkeypatch.setattr(prepare_step.caption_tracks, "start_track", lambda *_: state)

    def unavailable(*args):
        raise HTTPException(409)

    monkeypatch.setattr(prepare_step.reframe, "start_analysis", unavailable)
    assert client.post(url, json=body).status_code == 202
    job = db_session.get(DraftPreparation, dispatched[0])
    tasks.advance(db_session, job.id)
    assert job.stage == "analysis" and not fake_queues["plans"]
    assert job.checks == {"words": "running", "framing": "fallback", "broll": "empty"}
    tasks.advance(db_session, job.id)
    assert len(dispatched) == 2  # premature redelivery
    state.status = "completed"
    tick(db_session, job)
    assert job.stage == "planning" and job.plan_id and job.checks["words"] == "ready"
    plan_now(db_session, str(job.plan_id))
    tick(db_session, job)
    assert job.stage == "ready" and job.next_check is None
    tasks.advance(db_session, job.id)
    assert len(fake_queues["plans"]) == 1
    assert db_session.scalar(select(ClipEdit.id)) is None


def test_changed_moment_fails_independently(client, db_session, dispatched):
    url, body = moments(client, db_session)
    assert client.post(url, json={**body, "words": False}).status_code == 202
    job = db_session.get(DraftPreparation, dispatched[0])
    assert job.checks["words"] == "skipped"
    candidate = db_session.get(ClipCandidate, job.candidate_id)
    candidate.decision = "dismissed"
    db_session.commit()
    tasks.advance(db_session, job.id)
    assert job.stage == "failed" and job.next_check is None
    assert db_session.get(DraftPreparation, dispatched[1]).stage == "clip"


def test_timed_words_reach_the_review_and_full_frame_survives_regeneration(
    client,
    db_session,
    dispatched,
    fake_queues,  # noqa: F811
):
    from app.core.config import get_settings
    from app.models import AutoEditPlan
    from app.services.caption_timing.config import CaptionTimingConfig
    from tests.test_caption_track_model import make_track, word

    sign_up(client)
    ctx = clip_ctx(db_session)
    clip = ctx["clip"]
    clip.candidate.run.transcript_fingerprint = _current_fingerprint(db_session, clip.video)
    config = CaptionTimingConfig.from_settings(get_settings(), language_hint=None)
    track = make_track(db_session, clip, config, status="completed", word_count=3)
    db_session.add_all(
        [
            word(track, i, start_time=start, end_time=start + 0.5)
            for i, start in enumerate([1, 4, 5.8])
        ]
    )
    db_session.commit()
    url = ctx["base"].split("/clips/")[0] + "/preparations"
    body = {
        "batch_id": str(uuid.uuid4()),
        "candidate_ids": [str(clip.candidate_id)],
        "recipe": "punchy",
        "full_frame": True,
        "words": False,
        "broll": False,
        "framing": False,
        "tighten": True,
    }
    for key in ["broll", "framing", "zoom"]:
        assert client.post(url, json={**body, key: True}).status_code == 422
    assert client.post(url, json=body).status_code == 202
    job = db_session.get(DraftPreparation, dispatched[0])
    tick(db_session, job)
    plan_now(db_session, str(job.plan_id))
    tick(db_session, job)
    assert job.stage == "ready"
    plan = db_session.get(AutoEditPlan, job.plan_id)
    assert plan.explanation_snapshot["full_frame"]
    assert plan.configuration_snapshot["layout"] == "blur_background"
    assert not plan.configuration_snapshot.get("visuals")
    assert [4.7, 5.6] in plan.configuration_snapshot["cuts"]["removed"]
    regenerated = client.post(f"{ctx['base']}/{plan.id}/regenerate").json()
    new = db_session.get(AutoEditPlan, uuid.UUID(regenerated["id"]))
    assert new.config["full_frame"] and new.config["tighten"]
    assert len(fake_queues["plans"]) == 2


def test_expired_delivery_cannot_overwrite_a_newer_worker(
    client, db_session, dispatched, monkeypatch
):
    url, body = moments(client, db_session)
    assert client.post(url, json=body).status_code == 202

    def slow_step(db, job):
        job.stage = "ready"
        job.next_check = None
        db.commit()
        return {"stage": "analysis"}

    monkeypatch.setattr(prepare_step, "step", slow_step)
    tasks.advance(db_session, dispatched[0])
    job = db_session.get(DraftPreparation, dispatched[0])
    assert job.stage == "ready" and job.next_check is None
    assert len(dispatched) == 2

"""Compose the same idempotent operations used by the manual editing tools."""

from fastapi import HTTPException, Response
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.api import auto_edit, broll, caption_tracks, clips, reframe
from app.api.clip_detection import _current_fingerprint
from app.api.deps import get_storage
from app.models import (
    AutoEditPlan,
    CandidateDecision,
    Clip,
    ClipCandidate,
    DraftPreparation,
    Video,
    VisualAsset,
)
from app.services.auto_edit.config import AutoEditRequest


def _check(name, db, clip, storage) -> str:
    try:
        if name == "words":
            result = caption_tracks.start_track(clip, db, storage, Response())
        elif name == "framing":
            result = reframe.start_analysis(clip, db, storage, Response())
        else:
            if not db.scalar(
                select(VisualAsset.id)
                .where(VisualAsset.project_id == clip.video.project_id)
                .limit(1)
            ):
                return "empty"
            result = broll.start_analysis(clip, db, Response())
    except HTTPException as error:
        if error.status_code not in (409, 503):
            raise
        db.rollback()
        return "fallback"
    if result.is_stale or result.status == "failed":
        return "fallback"
    if result.status != "completed":
        return "running"
    if name == "framing" and result.confidence_level == "fallback":
        return "fallback"
    if name == "broll" and not result.suggestion_count:
        return "empty"
    return "ready"


def step(db: Session, job: DraftPreparation) -> dict:
    video = db.get(Video, job.video_id)
    candidate = db.get(ClipCandidate, job.candidate_id)
    if (
        not video
        or not candidate
        or candidate.video_id != video.id
        or candidate.decision == CandidateDecision.DISMISSED
        or candidate.run.status != "completed"
        or candidate.run.transcript_fingerprint != _current_fingerprint(db, video)
    ):
        return {"stage": "failed"}

    storage = get_storage()
    if job.plan_id:
        plan = db.get(AutoEditPlan, job.plan_id)
        if not plan or plan.clip_id != job.clip_id:
            return {"stage": "failed"}
        summary = auto_edit.read_plan(plan)
    else:
        clip_id = job.clip_id
        if job.stage == "clip":
            rendered = clips.generate_clip(candidate, video, db, storage, Response())
            if rendered.is_stale:
                return {"stage": "failed", "clip_id": rendered.id}
            if rendered.status != "ready":
                return {"stage": "clip", "clip_id": rendered.id}
            clip_id = rendered.id
        clip = db.get(Clip, clip_id)
        if not clip or clip.candidate_id != candidate.id or clip.video_id != video.id:
            return {"stage": "failed"}
        checks = dict(job.checks)
        for name, state in checks.items():
            if state in ("pending", "running"):
                checks[name] = _check(name, db, clip, storage)
        if "running" in checks.values():
            return {"stage": "analysis", "checks": checks, "clip_id": clip.id}
        auto_edit._require_plannable(clip, storage)
        request = AutoEditRequest.from_snapshot(job.options["request"])
        summary = auto_edit._start(db, clip, storage, request, Response())
    stage = "planning"
    if summary.is_stale or summary.status == "failed":
        stage = "failed"
    elif summary.status in ("ready", "applied"):
        stage = "ready"
    return {
        "stage": stage,
        "clip_id": summary.clip_id,
        "plan_id": summary.id,
        "checks": job.checks if job.plan_id else checks,
    }

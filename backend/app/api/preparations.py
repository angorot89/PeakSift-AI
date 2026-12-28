"""Prepare one or several selected moments for review, never apply or publish them."""

import uuid
from dataclasses import replace
from datetime import UTC, datetime

from fastapi import APIRouter, HTTPException, Response
from pydantic import BaseModel, ConfigDict, Field
from sqlalchemy import func, select

from app.api.auto_edit import plan_request
from app.api.clip_detection import _current_fingerprint
from app.api.deps import CurrentUser, DbSession
from app.api.transcriptions import OwnedVideo
from app.core.rate_limit import enforce
from app.models import CandidateDecision, ClipCandidate, DraftPreparation, Video
from app.schemas.auto_edit import AutoEditCreate
from app.workers.preparation_tasks import queue

router = APIRouter(
    prefix="/projects/{project_id}/videos/{video_id}/preparations", tags=["auto-edit"]
)
CHECKS = {"words": "caption_timing", "framing": "reframe", "broll": "broll_suggest"}


class Prepare(AutoEditCreate):
    batch_id: uuid.UUID
    candidate_ids: list[uuid.UUID] = Field(min_length=1, max_length=10)
    words: bool = True
    framing: bool = True
    broll: bool = True
    tighten: bool = False
    zoom: bool = False
    full_frame: bool = False


class PreparationRead(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    batch_id: uuid.UUID
    candidate_id: uuid.UUID
    clip_id: uuid.UUID | None
    plan_id: uuid.UUID | None
    stage: str
    checks: dict[str, str]


@router.post("", response_model=list[PreparationRead], status_code=202)
def prepare(
    body: Prepare, video: OwnedVideo, current_user: CurrentUser, db: DbSession, response: Response
):
    if body.full_frame and (body.template_id or body.zoom or body.framing or body.broll):
        raise HTTPException(
            422, "Full frame cannot be combined with a template, zoom, face tracking or B-roll"
        )
    ids = body.candidate_ids
    if len(set(ids)) != len(ids):
        raise HTTPException(422, "Choose distinct moments")
    # Serialize submission only. No model or media work runs under the video lock.
    db.execute(select(Video.id).where(Video.id == video.id).with_for_update())
    payload = body.model_dump(mode="json")
    previous = db.scalars(
        select(DraftPreparation).where(
            DraftPreparation.video_id == video.id, DraftPreparation.batch_id == body.batch_id
        )
    ).all()
    if previous:
        if previous[0].options["input"] != payload or len(previous) != len(ids):
            raise HTTPException(409, "This batch already exists")
        response.status_code = 200
        return previous

    rows = db.scalars(
        select(ClipCandidate).where(ClipCandidate.video_id == video.id, ClipCandidate.id.in_(ids))
    ).all()
    if len(rows) != len(ids):
        raise HTTPException(404, "Moment not found")
    fingerprint = _current_fingerprint(db, video)
    if not fingerprint or any(
        c.decision == CandidateDecision.DISMISSED
        or c.run.status != "completed"
        or c.run.transcript_fingerprint != fingerprint
        for c in rows
    ):
        raise HTTPException(409, "Choose current, available moments")
    if db.scalar(
        select(DraftPreparation.id).where(
            DraftPreparation.candidate_id.in_(ids), DraftPreparation.next_check.is_not(None)
        )
    ):
        raise HTTPException(409, "A selected moment is being prepared")
    request = replace(
        plan_request(body, video, db, current_user),
        tighten=body.tighten,
        zoom=body.zoom,
        full_frame=body.full_frame,
    )
    checks = {key: "pending" if payload[key] else "skipped" for key in CHECKS}
    now = datetime.now(UTC)
    jobs = []
    for candidate_id in ids:
        for quota in ("auto_edit", "clip_render", *(v for k, v in CHECKS.items() if payload[k])):
            enforce(quota, str(current_user.id))
        jobs.append(
            DraftPreparation(
                video_id=video.id,
                candidate_id=candidate_id,
                batch_id=body.batch_id,
                stage="clip",
                checks=checks,
                next_check=now,
                options={"input": payload, "request": request.snapshot()},
            )
        )
    db.add_all(jobs)
    db.commit()
    for job in jobs:
        queue(job.id)
    return jobs


@router.get("", response_model=list[PreparationRead])
def preparations(
    video: OwnedVideo,
    db: DbSession,
    batch_id: uuid.UUID | None = None,
    candidate_id: uuid.UUID | None = None,
    run_id: uuid.UUID | None = None,
):
    """Resume an exact batch, or the latest preparation of each moment in one run."""
    if sum(v is not None for v in (batch_id, candidate_id, run_id)) != 1:
        raise HTTPException(422, "Choose one batch, moment or detection run")
    query = select(DraftPreparation).where(DraftPreparation.video_id == video.id)
    if batch_id:
        query = query.where(DraftPreparation.batch_id == batch_id)
    elif candidate_id:
        query = query.where(DraftPreparation.candidate_id == candidate_id)
    else:
        query = query.join(ClipCandidate).where(ClipCandidate.run_id == run_id)
    ranked = query.with_only_columns(
        DraftPreparation.id,
        func.row_number()
        .over(
            partition_by=DraftPreparation.candidate_id,
            order_by=(DraftPreparation.created_at.desc(), DraftPreparation.id.desc()),
        )
        .label("position"),
    ).subquery()
    return db.scalars(
        select(DraftPreparation)
        .join(ranked, ranked.c.id == DraftPreparation.id)
        .where(ranked.c.position == 1)
    ).all()

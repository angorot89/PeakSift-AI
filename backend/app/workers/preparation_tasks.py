"""Short, recoverable steps. Never wait on another task inside a worker."""

import logging
import uuid
from datetime import UTC, datetime, timedelta

from sqlalchemy import select, update
from sqlalchemy.orm import Session

from app.core.database import SessionLocal
from app.models import DraftPreparation
from app.workers.celery_app import celery_app

logger = logging.getLogger(__name__)


def queue(job_id: uuid.UUID, delay: int = 0) -> None:
    try:
        advance_preparation.apply_async(args=[str(job_id)], countdown=delay, retry=False)
    except Exception:
        # The committed due date is also the outbox if Redis is temporarily down.
        logger.warning("Preparation dispatch deferred to beat", exc_info=True)


@celery_app.task(name="peaksift.resume_preparations")
def resume_preparations():
    with SessionLocal() as db:
        overdue = db.scalars(
            select(DraftPreparation.id)
            .where(DraftPreparation.next_check < datetime.now(UTC) - timedelta(seconds=15))
            .order_by(DraftPreparation.next_check)
            .limit(100)
        ).all()
    for job_id in overdue:
        queue(job_id)


@celery_app.task(name="peaksift.advance_preparation")
def advance_preparation(job_id: str):
    with SessionLocal() as db:
        advance(db, uuid.UUID(job_id))


def advance(db: Session, job_id: uuid.UUID):
    from fastapi import HTTPException

    from app.api.prepare_step import step

    now = datetime.now(UTC)
    lease = now + timedelta(minutes=2)
    row = update(DraftPreparation).where(DraftPreparation.id == job_id)
    claimed = db.scalar(
        row.where(DraftPreparation.next_check <= now)
        .values(next_check=lease)
        .returning(DraftPreparation.id)
    )
    db.commit()
    if not claimed:
        return
    db.expire_all()
    job = db.get(DraftPreparation, job_id)
    if job is None:
        return
    try:
        result = step(db, job)
    except HTTPException:
        db.rollback()
        result = {"stage": "failed"}
    except Exception:
        db.rollback()
        logger.exception("Could not prepare draft")
        result = {"stage": "failed"}
    # The clip and analysis services commit their own rows. Only the latest
    # delivery may publish a transition, even if an older worker wakes up.
    active = result["stage"] not in {"failed", "ready"}
    due = datetime.now(UTC) + timedelta(seconds=2) if active else None
    saved = db.scalar(
        row.where(DraftPreparation.next_check == lease)
        .values(**result, next_check=due)
        .returning(DraftPreparation.id)
    )
    db.commit()
    if saved and active:
        queue(job_id, delay=3)

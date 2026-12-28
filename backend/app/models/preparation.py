"""Durable work between moment selection and a reviewable Auto Edit plan."""

import uuid
from datetime import datetime
from typing import Any

from sqlalchemy import DateTime, ForeignKey, Index, String, UniqueConstraint, Uuid, func, text
from sqlalchemy.dialects.postgresql import JSONB
from sqlalchemy.orm import Mapped, mapped_column

from app.core.database import Base


class DraftPreparation(Base):
    __tablename__ = "draft_preparations"
    __table_args__ = (
        UniqueConstraint("candidate_id", "batch_id", name="uq_preparation_request"),
        Index("ix_preparation_video_batch", "video_id", "batch_id"),
        Index("ix_preparation_due", "next_check", postgresql_where=text("next_check IS NOT NULL")),
        Index(
            "uq_preparation_active",
            "candidate_id",
            unique=True,
            postgresql_where=text("next_check IS NOT NULL"),
        ),
    )

    id: Mapped[uuid.UUID] = mapped_column(Uuid, primary_key=True, default=uuid.uuid4)
    batch_id: Mapped[uuid.UUID] = mapped_column(Uuid)
    video_id: Mapped[uuid.UUID] = mapped_column(ForeignKey("videos.id", ondelete="CASCADE"))
    candidate_id: Mapped[uuid.UUID] = mapped_column(
        ForeignKey("clip_candidates.id", ondelete="CASCADE")
    )
    clip_id: Mapped[uuid.UUID | None] = mapped_column(ForeignKey("clips.id", ondelete="CASCADE"))
    plan_id: Mapped[uuid.UUID | None] = mapped_column(
        ForeignKey("auto_edit_plans.id", ondelete="CASCADE")
    )
    # The validated request, including the template snapshot at the time the user asked.
    options: Mapped[dict[str, Any]] = mapped_column(JSONB)
    checks: Mapped[dict[str, str]] = mapped_column(JSONB)
    stage: Mapped[str] = mapped_column(String(24))
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), server_default=func.now())
    # A NULL due date means terminal. A future date also fences concurrent deliveries.
    next_check: Mapped[datetime | None] = mapped_column(DateTime(timezone=True))

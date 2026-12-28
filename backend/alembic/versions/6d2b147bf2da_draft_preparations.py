"""Keep preparation progress when the creator leaves the page."""

import sqlalchemy as sa
from alembic import op
from sqlalchemy.dialects.postgresql import JSONB

revision = "6d2b147bf2da"
down_revision = "00b33ba8454d"
branch_labels = None
depends_on = None


def upgrade() -> None:
    op.create_table(
        "draft_preparations",
        sa.Column("id", sa.Uuid(), primary_key=True),
        sa.Column("batch_id", sa.Uuid(), nullable=False),
        sa.Column(
            "video_id", sa.Uuid(), sa.ForeignKey("videos.id", ondelete="CASCADE"), nullable=False
        ),
        sa.Column(
            "candidate_id",
            sa.Uuid(),
            sa.ForeignKey("clip_candidates.id", ondelete="CASCADE"),
            nullable=False,
        ),
        sa.Column("clip_id", sa.Uuid(), sa.ForeignKey("clips.id", ondelete="CASCADE")),
        sa.Column("plan_id", sa.Uuid(), sa.ForeignKey("auto_edit_plans.id", ondelete="CASCADE")),
        sa.Column("options", JSONB(), nullable=False),
        sa.Column("checks", JSONB(), nullable=False),
        sa.Column("stage", sa.String(24), nullable=False),
        sa.Column(
            "created_at", sa.DateTime(timezone=True), server_default=sa.func.now(), nullable=False
        ),
        sa.Column("next_check", sa.DateTime(timezone=True)),
        sa.UniqueConstraint("candidate_id", "batch_id", name="uq_preparation_request"),
    )
    op.create_index("ix_preparation_video_batch", "draft_preparations", ["video_id", "batch_id"])
    active = sa.text("next_check IS NOT NULL")
    op.create_index(
        "ix_preparation_due", "draft_preparations", ["next_check"], postgresql_where=active
    )
    op.create_index(
        "uq_preparation_active",
        "draft_preparations",
        ["candidate_id"],
        unique=True,
        postgresql_where=active,
    )


def downgrade() -> None:
    op.drop_table("draft_preparations")

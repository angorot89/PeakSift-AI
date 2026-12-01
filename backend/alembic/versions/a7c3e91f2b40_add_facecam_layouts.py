"""add facecam layouts

Revision ID: a7c3e91f2b40
Revises: 30fe737ec12c
Create Date: 2026-12-01 18:00:00.000000

"""

from collections.abc import Sequence

from alembic import op

# revision identifiers, used by Alembic.
revision: str = "a7c3e91f2b40"
down_revision: str | Sequence[str] | None = "30fe737ec12c"
branch_labels: str | Sequence[str] | None = None
depends_on: str | Sequence[str] | None = None

BEFORE = "layout IN ('center_crop', 'blur_background', 'fit', 'smart_reframe', 'manual_crop')"
AFTER = (
    "layout IN ('center_crop', 'blur_background', 'fit', 'smart_reframe', 'manual_crop', "
    "'split', 'facecam')"
)


def upgrade() -> None:
    # The facecam boxes live in the edit's configuration (JSON); only the layout name is new.
    op.drop_constraint("ck_clip_edits_layout", "clip_edits", type_="check")
    op.create_check_constraint("ck_clip_edits_layout", "clip_edits", AFTER)


def downgrade() -> None:
    op.execute("DELETE FROM clip_edits WHERE layout IN ('split', 'facecam')")
    op.drop_constraint("ck_clip_edits_layout", "clip_edits", type_="check")
    op.create_check_constraint("ck_clip_edits_layout", "clip_edits", BEFORE)

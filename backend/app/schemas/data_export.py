import uuid
from datetime import datetime
from typing import Literal

from pydantic import BaseModel

from app.schemas.translated import ShownMessage


class DataExportRead(BaseModel):
    """A "download your data" archive (never its storage key)."""

    id: uuid.UUID
    status: Literal["queued", "building", "ready", "failed", "expired"]
    file_size: int | None
    error_message: ShownMessage
    created_at: datetime
    completed_at: datetime | None
    expires_at: datetime | None

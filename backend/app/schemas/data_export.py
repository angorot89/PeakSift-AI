import uuid
from datetime import datetime
from typing import Literal

from pydantic import BaseModel


class DataExportRead(BaseModel):
    """A "download your data" archive (never its storage key)."""

    id: uuid.UUID
    status: Literal["queued", "building", "ready", "failed", "expired"]
    file_size: int | None
    error_message: str | None
    created_at: datetime
    completed_at: datetime | None
    expires_at: datetime | None

"""``GET /me/storage``: how much of the creator's storage allowance is used, and the dependency
that refuses a new upload which cannot fit (see ``services/storage_allowance.py``)."""

from fastapi import APIRouter, HTTPException, Request, status
from pydantic import BaseModel

from app.api.deps import CurrentUser, DbSession
from app.core.config import get_settings
from app.services import storage_allowance

router = APIRouter(prefix="/me/storage", tags=["storage"])


class StorageUsageRead(BaseModel):
    used_bytes: int
    # null when the server sets no limit.
    limit_bytes: int | None
    by_kind: dict[str, int]


@router.get("", response_model=StorageUsageRead)
def storage_usage(current_user: CurrentUser, db: DbSession) -> StorageUsageRead:
    current = storage_allowance.usage(db, current_user.id, get_settings())
    return StorageUsageRead(
        used_bytes=current.used_bytes, limit_bytes=current.limit_bytes, by_kind=current.by_kind
    )


def has_room(request: Request, current_user: CurrentUser, db: DbSession) -> None:
    """Refuse (413) an upload of new media that cannot fit in the creator's allowance. Runs
    before the body is parsed, so the file is never received."""
    try:
        storage_allowance.check_room(
            db, current_user.id, get_settings(), request.headers.get("content-length")
        )
    except storage_allowance.OverAllowance as error:
        raise HTTPException(
            status_code=status.HTTP_413_CONTENT_TOO_LARGE, detail=error.message
        ) from None

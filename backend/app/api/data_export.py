""" "Download your data": ``POST /me/exports`` starts an archive of everything PeakSift holds
for the creator, ``GET /me/exports/latest`` follows it, and ``GET /me/exports/{id}/download``
streams it (owner only, while it has not expired). See ``services/data_export.py``."""

import uuid
from datetime import UTC, datetime

from fastapi import APIRouter, HTTPException, Request, Response, status
from fastapi.responses import StreamingResponse
from sqlalchemy import select

from app.api.deps import CurrentUser, DbSession, Storage
from app.api.media_streaming import stream_object
from app.core.config import get_settings
from app.core.i18n import marked
from app.core.rate_limit import per_user
from app.models import ACTIVE_EXPORT_STATUSES, DataExport, DataExportStatus
from app.schemas.data_export import DataExportRead
from app.services import data_export
from app.workers.dispatch import JobQueueUnavailable, enqueue_data_export, new_task_id

router = APIRouter(prefix="/me/exports", tags=["data export"])


def _read(export: DataExport) -> DataExportRead:
    return DataExportRead.model_validate(export, from_attributes=True)


def _latest(db, user_id: uuid.UUID) -> DataExport | None:
    return db.scalar(
        select(DataExport)
        .where(DataExport.user_id == user_id)
        .order_by(DataExport.created_at.desc())
        .limit(1)
    )


@router.get("/latest", response_model=DataExportRead | None)
def latest_export(
    current_user: CurrentUser, db: DbSession, storage: Storage
) -> DataExportRead | None:
    """The creator's newest archive (null when there is none). Expired ones are removed."""
    data_export.expire(db, storage, current_user.id)
    export = _latest(db, current_user.id)
    return _read(export) if export else None


@router.post(
    "",
    response_model=DataExportRead,
    status_code=status.HTTP_202_ACCEPTED,
    dependencies=[per_user("data_export")],
)
def start_export(current_user: CurrentUser, db: DbSession, response: Response) -> DataExportRead:
    """Start an archive, or return the one already being made (no duplicates)."""
    settings = get_settings()
    current = _latest(db, current_user.id)
    if (
        current
        and current.status in ACTIVE_EXPORT_STATUSES
        and not data_export.is_stale(current, settings)
    ):
        response.status_code = status.HTTP_200_OK
        return _read(current)
    if current and current.status in ACTIVE_EXPORT_STATUSES:  # stalled: let it go
        current.status = DataExportStatus.FAILED
        current.error_message = marked("This archive took too long and was stopped.")
        current.celery_task_id = None
    export = DataExport(user_id=current_user.id, celery_task_id=new_task_id())
    db.add(export)
    db.commit()
    try:
        enqueue_data_export(export.id, task_id=export.celery_task_id)
    except JobQueueUnavailable:
        export.status = DataExportStatus.FAILED
        export.error_message = marked("PeakSift is busy. Try again in a few minutes.")
        db.commit()
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail="The job queue is unavailable. Try again in a few minutes.",
        ) from None
    return _read(export)


@router.get("/{export_id}/download")
def download_export(
    export_id: uuid.UUID,
    request: Request,
    current_user: CurrentUser,
    db: DbSession,
    storage: Storage,
) -> StreamingResponse:
    """The archive as an attachment, for its owner, until it expires."""
    export = db.get(DataExport, export_id)
    missing = HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Archive not found")
    if export is None or export.user_id != current_user.id:
        raise missing
    if export.status != DataExportStatus.READY or not export.storage_key:
        raise missing
    if export.expires_at and export.expires_at <= datetime.now(UTC):
        raise HTTPException(
            status_code=status.HTTP_410_GONE, detail="This archive has expired. Make a new one."
        )
    made = (export.completed_at or export.created_at).strftime("%Y-%m-%d")
    return stream_object(
        storage,
        export.storage_key,
        request,
        media_type="application/zip",
        filename=f"peaksift-data-{made}.zip",
        attachment=True,
    )

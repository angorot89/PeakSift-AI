""" "Download your data" tasks. Only database ids travel through the broker."""

import logging
import uuid

from app.core.database import SessionLocal
from app.services.data_export import run_data_export
from app.workers.celery_app import celery_app

logger = logging.getLogger(__name__)


@celery_app.task(name="peaksift.build_data_export", bind=True)
def build_data_export_task(self, export_id: str) -> None:
    """Build one ``DataExport`` archive. Failures are recorded on the row (no autoretry)."""
    try:
        export_uuid = uuid.UUID(export_id)
    except ValueError:
        logger.error("build_data_export received an invalid id %r", export_id)
        return
    with SessionLocal() as db:
        run_data_export(export_uuid, db, task_id=self.request.id)

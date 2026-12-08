"""The operator's daily report, emailed by Celery beat when ``OPS_REPORT_EMAIL`` is set."""

import logging

from app.core.config import get_settings
from app.core.database import SessionLocal
from app.services import ops_report
from app.services.mail import MailFailed, MailUnavailable
from app.workers.celery_app import celery_app

logger = logging.getLogger(__name__)


@celery_app.task(name="peaksift.send_ops_report")
def send_ops_report_task() -> None:
    settings = get_settings()
    if not settings.ops_report_email.strip():
        return
    with SessionLocal() as db:
        report = ops_report.collect(db, settings)
    try:
        ops_report.send(report, settings)
    except (MailUnavailable, MailFailed):
        logger.warning("The operator report could not be emailed")
        return
    logger.info("Operator report sent (%d to look at)", len(report.attention))

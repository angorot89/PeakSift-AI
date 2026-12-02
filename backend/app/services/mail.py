"""Sending email (password resets). The backend is server configuration (``MAIL_BACKEND``):

- ``smtp``: an SMTP server with STARTTLS or implicit TLS (certificates verified), optional
  login, and a timeout;
- ``outbox``: each message is written as a ``.eml`` file into ``MAIL_OUTBOX_DIR`` — for
  development and tests only (refused in production);
- ``disabled``: nothing is sent (``MailUnavailable``).

Messages are plain text. Addresses, subjects and bodies are never logged: a body can hold a
secret link. Failures carry the exception's type only.
"""

import logging
import smtplib
import ssl
import uuid
from email.message import EmailMessage
from email.utils import formatdate, make_msgid

from app.core.config import Settings

logger = logging.getLogger(__name__)


class MailUnavailable(Exception):
    """Email is not configured on this server."""


class MailFailed(Exception):
    """The message could not be handed to the mail server."""


def build_message(settings: Settings, to: str, subject: str, text: str) -> EmailMessage:
    message = EmailMessage()
    message["From"] = settings.mail_from.strip()
    message["To"] = to
    message["Subject"] = subject
    message["Date"] = formatdate(localtime=False)
    message["Message-ID"] = make_msgid(domain=settings.mail_from.rsplit("@", 1)[-1].strip(" >"))
    message["Auto-Submitted"] = "auto-generated"  # no out-of-office replies
    message.set_content(text)
    return message


def send_mail(settings: Settings, to: str, subject: str, text: str) -> None:
    """Send one plain-text message (MailUnavailable or MailFailed otherwise)."""
    if settings.mail_backend == "disabled":
        raise MailUnavailable
    message = build_message(settings, to, subject, text)
    if settings.mail_backend == "outbox":
        folder = settings.mail_outbox_dir
        folder.mkdir(parents=True, exist_ok=True)
        (folder / f"{uuid.uuid4().hex}.eml").write_bytes(bytes(message))
        return
    try:
        _send_smtp(settings, message)
    except (OSError, smtplib.SMTPException) as error:
        logger.warning("Email could not be sent: %s", type(error).__name__)
        raise MailFailed from None


def _send_smtp(settings: Settings, message: EmailMessage) -> None:
    context = ssl.create_default_context()
    timeout = settings.smtp_timeout_seconds
    if settings.smtp_security == "tls":
        server: smtplib.SMTP = smtplib.SMTP_SSL(
            settings.smtp_host, settings.smtp_port, timeout=timeout, context=context
        )
    else:
        server = smtplib.SMTP(settings.smtp_host, settings.smtp_port, timeout=timeout)
    with server:
        if settings.smtp_security == "starttls":
            server.starttls(context=context)
        if settings.smtp_username and settings.smtp_password is not None:
            server.login(settings.smtp_username, settings.smtp_password.get_secret_value())
        server.send_message(message)

"""Resetting a forgotten password by email.

**Asking** (``request``) never says whether an account exists: the API answers the same way
for every address, and the email is sent after the response (so timing does not tell either).
For an account, any earlier link is replaced by a new one: a random secret (256 bits) whose
sha256 is stored with an expiry (``PASSWORD_RESET_MINUTES``); the secret is only in the email.

The link carries the secret in its *fragment* (``/reset-password#token=…``), which browsers never
send to a server, so it stays out of access logs and ``Referer`` headers.

**Using** a link (``confirm``) works once, before it expires: the password is replaced, the
session version is raised (every session ends, as for a password change) and every reset link of
the account is spent.
"""

import hashlib
import logging
import secrets
import uuid
from datetime import UTC, datetime, timedelta

from sqlalchemy import delete, select, update
from sqlalchemy.orm import Session

from app.core.config import Settings
from app.core.security import hash_password
from app.models import PasswordResetToken, User
from app.services.mail import MailFailed, MailUnavailable, send_mail

logger = logging.getLogger(__name__)

SUBJECT = "Reset your PeakSift password"


def _digest(secret: str) -> str:
    return hashlib.sha256(secret.encode()).hexdigest()


def reset_link(settings: Settings, secret: str) -> str:
    return f"{settings.frontend_url.rstrip('/')}/reset-password#token={secret}"


def message_text(settings: Settings, link: str) -> str:
    return (
        "Someone asked to reset the password of your PeakSift account.\n\n"
        f"Choose a new password here (the link works once, for {settings.password_reset_minutes}"
        " minutes):\n\n"
        f"{link}\n\n"
        "If it wasn't you, ignore this email: your password stays the same.\n"
    )


def request(
    db: Session, settings: Settings, email: str, *, now: datetime | None = None
) -> str | None:
    """A new reset link's secret for the account with ``email`` (replacing earlier links), or
    None when there is no such account. The caller sends it (``send``) after answering."""
    user = db.scalar(select(User).where(User.email == email))
    if user is None:
        return None
    now = now or datetime.now(UTC)
    secret = secrets.token_urlsafe(32)
    db.execute(delete(PasswordResetToken).where(PasswordResetToken.user_id == user.id))
    db.add(
        PasswordResetToken(
            user_id=user.id,
            token_hash=_digest(secret),
            expires_at=now + timedelta(minutes=settings.password_reset_minutes),
        )
    )
    db.commit()
    return secret


def send(settings: Settings, email: str, secret: str) -> None:
    """Email the link (runs after the response). Failures are logged by type, never raised."""
    try:
        send_mail(settings, email, SUBJECT, message_text(settings, reset_link(settings, secret)))
        logger.info("Password reset email handed to the mail server")
    except (MailUnavailable, MailFailed) as error:
        logger.warning("Password reset email not sent: %s", type(error).__name__)


class InvalidResetLink(Exception):
    """The link is unknown, used or expired (one message for all three)."""


def confirm(
    db: Session, secret: str, new_password: str, *, now: datetime | None = None
) -> uuid.UUID:
    """Set the new password for the link's account; returns the account's id."""
    now = now or datetime.now(UTC)
    token = db.scalar(
        select(PasswordResetToken)
        .where(PasswordResetToken.token_hash == _digest(secret))
        .with_for_update()
    )
    if token is None or token.used_at is not None or token.expires_at <= now:
        raise InvalidResetLink
    user = db.get(User, token.user_id)
    if user is None:  # deleted meanwhile (the cascade normally removes the token too)
        raise InvalidResetLink
    user.password_hash = hash_password(new_password)
    user.session_version += 1  # every session ends
    db.execute(
        update(PasswordResetToken)
        .where(PasswordResetToken.user_id == user.id, PasswordResetToken.used_at.is_(None))
        .values(used_at=now)
    )
    db.commit()
    return user.id

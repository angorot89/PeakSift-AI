"""Confirming the creator's email address, so that what PeakSift emails (password resets)
reaches the address's real owner.

A link is sent after sign-up (and on request): a random secret (256 bits) whose sha256 is
stored with an expiry (``EMAIL_VERIFICATION_HOURS``), replacing earlier links of the account;
the secret is only in the email, in the link's fragment (``/verify-email#token=…``), which
browsers never send to a server. Opening it marks the address confirmed once and spends every
link of the account. Confirming is never required to use PeakSift: an unconfirmed address is
shown in the app with a way to send the link again.
"""

import hashlib
import logging
import secrets
import uuid
from datetime import UTC, datetime, timedelta

from sqlalchemy import delete, select, update
from sqlalchemy.orm import Session

from app.core.config import Settings
from app.core.i18n import marked, tr_for
from app.models import EmailVerificationToken, User
from app.services.mail import MailFailed, MailUnavailable, send_mail

logger = logging.getLogger(__name__)

SUBJECT = marked("Confirm your email for PeakSift")


def _digest(secret: str) -> str:
    return hashlib.sha256(secret.encode()).hexdigest()


def verification_link(settings: Settings, secret: str) -> str:
    return f"{settings.frontend_url.rstrip('/')}/verify-email#token={secret}"


def message_text(settings: Settings, link: str, language: str | None = None) -> str:
    """The email's text in ``language`` (the account's interface language; English if None)."""
    return (
        tr_for(language, "Welcome to PeakSift.")
        + "\n\n"
        + tr_for(
            language,
            "Confirm that this is your email address (the link works for {hours} hours):",
            hours=settings.email_verification_hours,
        )
        + f"\n\n{link}\n\n"
        + tr_for(language, "If you didn't create a PeakSift account, ignore this email.")
        + "\n"
    )


def issue(db: Session, settings: Settings, user: User, *, now: datetime | None = None) -> str:
    """A new confirmation link's secret for ``user``, replacing earlier links."""
    now = now or datetime.now(UTC)
    secret = secrets.token_urlsafe(32)
    db.execute(delete(EmailVerificationToken).where(EmailVerificationToken.user_id == user.id))
    db.add(
        EmailVerificationToken(
            user_id=user.id,
            token_hash=_digest(secret),
            expires_at=now + timedelta(hours=settings.email_verification_hours),
        )
    )
    db.commit()
    return secret


def send(settings: Settings, email: str, secret: str, language: str | None = None) -> None:
    """Email the link (runs after the response) in ``language``, the account's interface
    language. Failures are logged by type, never raised."""
    link = verification_link(settings, secret)
    try:
        send_mail(
            settings,
            email,
            tr_for(language, SUBJECT),
            message_text(settings, link, language),
        )
        logger.info("Email confirmation handed to the mail server")
    except (MailUnavailable, MailFailed) as error:
        logger.warning("Email confirmation not sent: %s", type(error).__name__)


class InvalidVerificationLink(Exception):
    """The link is unknown, used or expired (one message for all three)."""


def confirm(db: Session, secret: str, *, now: datetime | None = None) -> uuid.UUID:
    """Mark the link's address confirmed; returns the account's id."""
    now = now or datetime.now(UTC)
    token = db.scalar(
        select(EmailVerificationToken)
        .where(EmailVerificationToken.token_hash == _digest(secret))
        .with_for_update()
    )
    if token is None or token.used_at is not None or token.expires_at <= now:
        raise InvalidVerificationLink
    user = db.get(User, token.user_id)
    if user is None:
        raise InvalidVerificationLink
    if user.email_verified_at is None:
        user.email_verified_at = now
    db.execute(
        update(EmailVerificationToken)
        .where(EmailVerificationToken.user_id == user.id, EmailVerificationToken.used_at.is_(None))
        .values(used_at=now)
    )
    db.commit()
    return user.id

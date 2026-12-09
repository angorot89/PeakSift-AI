"""Who can create an account (``SIGNUP_MODE``) and the invite links of invite-only sign-up.

* ``open``: anyone can sign up (the default).
* ``invite``: only with an invite link. An invite names one email address; the account must use
  it. It works once, for ``SIGNUP_INVITE_DAYS``; inviting the same address again replaces any
  earlier unused invite. The operator makes invites with ``python -m app.cli.invites``.
* ``closed``: no new accounts; existing ones sign in as usual.

The link carries a random secret (256 bits) in its *fragment* (``/register#invite=…``), which
browsers never send to a server, so it stays out of access logs. Only its sha256 is stored.
"""

import hashlib
import logging
import secrets
from dataclasses import dataclass
from datetime import UTC, datetime, timedelta

from sqlalchemy import select, update
from sqlalchemy.orm import Session

from app.core.config import Settings
from app.core.i18n import marked, tr_for
from app.models import SignupInvite, User
from app.services.mail import MailFailed, MailUnavailable, send_mail

logger = logging.getLogger(__name__)

SUBJECT = marked("You're invited to PeakSift")
CLOSED = marked("PeakSift isn't taking new sign-ups right now.")
INVITE_NEEDED = marked(
    "PeakSift is invite-only for now: you need an invite link to create an account."
)
INVALID = marked("This invite link isn't valid any more. Ask for a new one.")
OTHER_EMAIL = marked(
    "This invite is for a different email address. Use the address it was sent to."
)


class SignupRefused(Exception):
    """The account cannot be created. The message is for the person signing up."""

    def __init__(self, message: str) -> None:
        super().__init__(message)
        self.message = message


@dataclass(frozen=True)
class NewInvite:
    invite: SignupInvite
    link: str


def _digest(secret: str) -> str:
    return hashlib.sha256(secret.encode()).hexdigest()


def invite_link(settings: Settings, secret: str) -> str:
    return f"{settings.frontend_url.rstrip('/')}/register#invite={secret}"


def create(
    db: Session, settings: Settings, email: str, *, now: datetime | None = None
) -> NewInvite:
    """A new invite for ``email`` (lower-cased), replacing its earlier unused invites."""
    now = now or datetime.now(UTC)
    email = email.strip().lower()
    db.execute(
        update(SignupInvite)
        .where(
            SignupInvite.email == email,
            SignupInvite.used_at.is_(None),
            SignupInvite.revoked_at.is_(None),
        )
        .values(revoked_at=now)
    )
    secret = secrets.token_urlsafe(32)
    invite = SignupInvite(
        email=email,
        token_hash=_digest(secret),
        expires_at=now + timedelta(days=settings.signup_invite_days),
    )
    db.add(invite)
    db.commit()
    return NewInvite(invite=invite, link=invite_link(settings, secret))


def message_text(settings: Settings, link: str, language: str | None = None) -> str:
    """The invite's text in ``language`` (English if None)."""
    return (
        tr_for(
            language,
            "You're invited to PeakSift, which finds the moments worth clipping in your long "
            "videos and turns them into Shorts.",
        )
        + "\n\n"
        + tr_for(
            language,
            "Create your account here (the link works once, for {days} days, and only with this "
            "email address):",
            days=settings.signup_invite_days,
        )
        + f"\n\n{link}\n"
    )


def send(settings: Settings, email: str, link: str, language: str | None = None) -> bool:
    """Email the invite in ``language``. The invited person has no account (so no interface
    language) yet: the operator's CLI sends invites in English. False (logged by type only)
    when it could not be sent."""
    try:
        send_mail(
            settings, email, tr_for(language, SUBJECT), message_text(settings, link, language)
        )
    except (MailUnavailable, MailFailed) as error:
        logger.warning("Invite email not sent: %s", type(error).__name__)
        return False
    return True


def _usable(db: Session, secret: str | None, now: datetime, *, lock: bool) -> SignupInvite | None:
    if not secret:
        return None
    statement = select(SignupInvite).where(SignupInvite.token_hash == _digest(secret))
    invite = db.scalar(statement.with_for_update() if lock else statement)
    if (
        invite is None
        or invite.used_at is not None
        or invite.revoked_at is not None
        or invite.expires_at <= now
    ):
        return None
    return invite


def invited_email(db: Session, secret: str, *, now: datetime | None = None) -> str | None:
    """The address a usable invite is for (the sign-up form fills it in), or None."""
    invite = _usable(db, secret, now or datetime.now(UTC), lock=False)
    return invite.email if invite else None


def admit(
    db: Session, settings: Settings, email: str, secret: str | None, *, now: datetime | None = None
) -> SignupInvite | None:
    """Check that an account for ``email`` may be created now; raise ``SignupRefused`` if not.
    Returns the invite to spend (``spend``) in the same commit as the account, if one is
    needed."""
    if settings.signup_mode == "open":
        return None
    if settings.signup_mode == "closed":
        raise SignupRefused(CLOSED)
    if not secret:
        raise SignupRefused(INVITE_NEEDED)
    invite = _usable(db, secret, now or datetime.now(UTC), lock=True)
    if invite is None:
        raise SignupRefused(INVALID)
    if invite.email != email:
        raise SignupRefused(OTHER_EMAIL)
    return invite


def spend(invite: SignupInvite, user: User, *, now: datetime | None = None) -> None:
    """Mark the invite used by ``user`` (flushed, so it has an id); the caller commits."""
    invite.used_at = now or datetime.now(UTC)
    invite.user_id = user.id


def revoke(db: Session, email: str, *, now: datetime | None = None) -> int:
    """Withdraw every unused invite of ``email``; returns how many."""
    result = db.execute(
        update(SignupInvite)
        .where(
            SignupInvite.email == email.strip().lower(),
            SignupInvite.used_at.is_(None),
            SignupInvite.revoked_at.is_(None),
        )
        .values(revoked_at=now or datetime.now(UTC))
    )
    db.commit()
    return result.rowcount or 0

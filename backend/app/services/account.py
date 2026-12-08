"""The creator's own account: changing the password, deleting the account, and (for the operator)
suspending it.

**Changing the password** raises the session version, so every session signed in before the
change ends (the caller gets a fresh one).

**Deleting the account** removes everything PeakSift holds for the creator:

1. each publishing connection is disconnected — the provider is asked to revoke the token
   (best effort; the local token is deleted either way, as in Settings → Disconnect);
2. the storage keys of every project's media are captured;
3. the user row is deleted in one commit — every table that belongs to the creator cascades
   from it (projects and everything in them, brands, templates, publish jobs, analytics,
   insights, conversations, OAuth states);
4. only then are the files removed. A storage failure leaves orphans, counted and logged, that
   ``python -m app.cli.media cleanup`` removes — rows first, objects second, as for a project.

**Suspending** (the operator, ``python -m app.cli.accounts``) ends every session and refuses
sign-in and the API until it is lifted; scheduled posts that come due meanwhile are not published.
Nothing is deleted: unsuspending gives the creator everything back.

Nothing is published, unpublished or changed on any platform: videos already on YouTube,
TikTok or Instagram stay there (the creator manages them on the platform).
"""

import logging
from collections.abc import Callable
from dataclasses import dataclass
from datetime import UTC, datetime

from sqlalchemy import delete, or_, select
from sqlalchemy.orm import Session

from app.core.config import Settings
from app.core.security import hash_password
from app.models import (
    DataExport,
    Project,
    PublishingConnection,
    PublishingProvider,
    SignupInvite,
    User,
)
from app.services.data_export import export_storage_key
from app.services.media_deletion import delete_objects, project_media_keys
from app.services.storage import StorageProvider

logger = logging.getLogger(__name__)


def change_password(db: Session, user: User, new_password: str) -> None:
    """Store the new password and end every other session (raise the session version)."""
    user.password_hash = hash_password(new_password)
    user.session_version += 1
    db.commit()


@dataclass(frozen=True)
class AccountDeletion:
    connections: int  # publishing connections removed
    revoked: int  # of those, revoked with the provider
    files_deleted: int
    files_failed: int  # left for the cleanup command


def _revoker(settings: Settings, provider: str) -> Callable[[str], None]:
    """The provider's revocation, as Settings → Disconnect uses it."""
    if provider == PublishingProvider.TIKTOK:
        from app.services.publishing import tiktok_oauth

        return lambda token: tiktok_oauth.revoke(settings, token)
    if provider == PublishingProvider.INSTAGRAM:
        from app.services.publishing import instagram_oauth

        return instagram_oauth.revoke
    from app.services.publishing import youtube_oauth

    return youtube_oauth.revoke


def _cipher(settings: Settings):
    from app.services.publishing.tokens import TokenCipher

    if settings.publishing_token_encryption_key is None:
        return None
    try:
        return TokenCipher.from_settings(settings)
    except Exception as error:  # noqa: BLE001 — revocation is best effort; deletion goes on
        logger.warning("Token key unavailable for revocation: %s", type(error).__name__)
        return None


def delete_account(
    db: Session, storage: StorageProvider, settings: Settings, user: User
) -> AccountDeletion:
    """Delete the creator's account and everything it owns (see the module docstring)."""
    from app.services.publishing import connections as publishing

    cipher = _cipher(settings)
    owned = list(
        db.scalars(select(PublishingConnection).where(PublishingConnection.user_id == user.id))
    )
    revoked = 0
    for connection in owned:
        if publishing.disconnect(db, cipher, connection, _revoker(settings, connection.provider)):
            revoked += 1
    keys: set[str] = set()
    for project in db.scalars(select(Project).where(Project.user_id == user.id)):
        keys |= project_media_keys(db, project)  # captured before the rows disappear
    # "Download your data" archives (and one still being made) go too.
    keys |= {export_storage_key(export_id) for export_id in db.scalars(
        select(DataExport.id).where(DataExport.user_id == user.id)
    )}  # fmt: skip
    # Invites name the address: those for it (used or not) go with the account.
    db.execute(
        delete(SignupInvite).where(
            or_(SignupInvite.user_id == user.id, SignupInvite.email == user.email)
        )
    )
    db.delete(user)
    db.commit()
    report = delete_objects(storage, keys)
    logger.info(
        "Account deleted: %s connections (%s revoked), %s files removed, %s left for cleanup",
        len(owned), revoked, report.deleted, report.failed,
    )  # fmt: skip
    return AccountDeletion(len(owned), revoked, report.deleted, report.failed)


def suspend(db: Session, user: User, *, now: datetime | None = None) -> bool:
    """Suspend the account (every session ends). False when it already was."""
    if user.suspended:
        return False
    user.suspended_at = now or datetime.now(UTC)
    user.session_version += 1
    db.commit()
    return True


def unsuspend(db: Session, user: User) -> bool:
    """Lift a suspension. False when the account was not suspended."""
    if not user.suspended:
        return False
    user.suspended_at = None
    db.commit()
    return True

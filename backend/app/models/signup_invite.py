"""Sign-up invites: while sign-ups are invite-only (``SIGNUP_MODE=invite``), an account can be
created only with an invite link, which names one email address and works once, until it
expires. Only a hash of the link's secret is stored; the secret is only in the link."""

import uuid
from datetime import datetime

from sqlalchemy import DateTime, ForeignKey, String, Uuid, func
from sqlalchemy.orm import Mapped, mapped_column

from app.core.database import Base


class SignupInvite(Base):
    __tablename__ = "signup_invites"

    id: Mapped[uuid.UUID] = mapped_column(Uuid, primary_key=True, default=uuid.uuid4)
    # The address the invite is for (lower case); the account must use it.
    email: Mapped[str] = mapped_column(String(320), index=True)
    # sha256 of the secret in the link (hex); the secret is never stored.
    token_hash: Mapped[str] = mapped_column(String(64), unique=True)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), server_default=func.now())
    expires_at: Mapped[datetime] = mapped_column(DateTime(timezone=True))
    used_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True))
    # The account it created (kept as null if that account is later deleted).
    user_id: Mapped[uuid.UUID | None] = mapped_column(
        Uuid, ForeignKey("users.id", ondelete="SET NULL"), index=True
    )
    revoked_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True))

import uuid
from datetime import datetime
from typing import TYPE_CHECKING, Any

from sqlalchemy import CheckConstraint, DateTime, Integer, String, Uuid, func, text
from sqlalchemy.dialects.postgresql import JSONB
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.core.database import Base

if TYPE_CHECKING:
    from app.models.project import Project


class User(Base):
    __tablename__ = "users"
    __table_args__ = (
        CheckConstraint("default_market IN ('global', 'ma')", name="ck_users_default_market"),
        CheckConstraint(
            "interface_language IN ('en', 'fr', 'ar')", name="ck_users_interface_language"
        ),
    )

    id: Mapped[uuid.UUID] = mapped_column(Uuid, primary_key=True, default=uuid.uuid4)
    email: Mapped[str] = mapped_column(String(255), unique=True, index=True)
    password_hash: Mapped[str] = mapped_column(String(255))
    # Raised when the password changes: every session issued before then stops working.
    session_version: Mapped[int] = mapped_column(Integer, default=0, server_default="0")
    # When the creator opened the confirmation link sent to this address (None: not yet).
    email_verified_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True))
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), server_default=func.now())
    # Set by the operator (``python -m app.cli.accounts suspend``): the account cannot sign in or
    # use the API, and its scheduled posts are not published, until it is unsuspended.
    suspended_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True))
    # Where new projects are made for by default (a preference: never changes existing projects).
    default_market: Mapped[str] = mapped_column(
        String(8), default="global", server_default="global"
    )
    # The language PeakSift's interface is shown in (English, French or Arabic). A preference of
    # the interface only: it never changes a project's content language or market.
    interface_language: Mapped[str] = mapped_column(String(8), default="en", server_default="en")
    # Posting times (Schedule & Post): the weekly slots the creator likes to post at, as
    # [{"weekday": 0-6 (Monday first), "time": "HH:MM"}] in ``posting_timezone`` (an IANA name).
    # A preference only: nothing is ever scheduled from it without the creator choosing to.
    posting_slots: Mapped[list[Any]] = mapped_column(
        JSONB, default=list, server_default=text("'[]'::jsonb")
    )
    posting_timezone: Mapped[str | None] = mapped_column(String(64))

    projects: Mapped[list["Project"]] = relationship(
        back_populates="owner", cascade="all, delete-orphan"
    )

    def __repr__(self) -> str:
        return f"User(id={self.id!r}, email={self.email!r})"

    @property
    def suspended(self) -> bool:
        return self.suspended_at is not None

    @property
    def email_verified(self) -> bool:
        return self.email_verified_at is not None

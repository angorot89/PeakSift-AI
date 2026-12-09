import uuid
from datetime import datetime
from typing import Annotated, Any, Literal

from pydantic import BaseModel, BeforeValidator, ConfigDict, EmailStr, Field


def _normalize_email(value: Any) -> Any:
    if isinstance(value, str):
        return value.strip().lower()
    return value


# Emails are stored and compared in lower case so "Me@Example.com" and "me@example.com"
# are the same account.
NormalizedEmail = Annotated[EmailStr, BeforeValidator(_normalize_email)]

Password = Annotated[str, Field(min_length=8, max_length=128)]

# The languages PeakSift's interface is written in.
InterfaceLanguage = Literal["en", "fr", "ar"]


class UserCreate(BaseModel):
    email: NormalizedEmail
    password: Password
    # The secret of an invite link, needed while sign-ups are invite-only.
    invite: Annotated[str | None, Field(default=None, max_length=128)] = None
    # The interface language chosen before signing up (on the sign-up page).
    interface_language: InterfaceLanguage | None = None


class SignupAvailability(BaseModel):
    """Who can create an account: anyone, only with an invite link, or no one."""

    mode: Literal["open", "invite", "closed"]


class InviteCheck(BaseModel):
    invite: Annotated[str, Field(min_length=20, max_length=128)]


class InviteRead(BaseModel):
    """The address an invite link is for."""

    email: str


class PasswordChange(BaseModel):
    current_password: Annotated[str, Field(max_length=128)]
    new_password: Password


class PasswordResetRequest(BaseModel):
    email: NormalizedEmail


class PasswordResetConfirm(BaseModel):
    token: Annotated[str, Field(min_length=20, max_length=128)]
    new_password: Password


class EmailVerificationConfirm(BaseModel):
    token: Annotated[str, Field(min_length=20, max_length=128)]


class PasswordResetAvailability(BaseModel):
    available: bool


class AccountDelete(BaseModel):
    """Deleting the account is confirmed with the password."""

    password: Annotated[str, Field(max_length=128)]


class UserLogin(BaseModel):
    email: NormalizedEmail
    password: Annotated[str, Field(max_length=128)]


class UserRead(BaseModel):
    """Public representation of a user. Never includes the password hash."""

    model_config = ConfigDict(from_attributes=True)

    id: uuid.UUID
    email: str
    created_at: datetime
    # Where new projects are made for by default ("global" or a market such as "ma").
    default_market: str = "global"
    # The creator opened the confirmation link sent to this address.
    email_verified: bool = False
    # The interface language: "en", "fr" or "ar".
    interface_language: str = "en"


class PreferencesUpdate(BaseModel):
    """The creator's preferences. Changing the default market never changes existing projects
    or Shorts."""

    default_market: str | None = None
    interface_language: InterfaceLanguage | None = None


class SessionRead(BaseModel):
    """Who is signed in, if anyone: answered without a 401 so a signed-out visit is not an error."""

    user: UserRead | None

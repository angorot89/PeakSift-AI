import uuid
from datetime import datetime
from typing import Annotated, Any

from pydantic import BaseModel, BeforeValidator, ConfigDict, EmailStr, Field


def _normalize_email(value: Any) -> Any:
    if isinstance(value, str):
        return value.strip().lower()
    return value


# Emails are stored and compared in lower case so "Me@Example.com" and "me@example.com"
# are the same account.
NormalizedEmail = Annotated[EmailStr, BeforeValidator(_normalize_email)]

Password = Annotated[str, Field(min_length=8, max_length=128)]


class UserCreate(BaseModel):
    email: NormalizedEmail
    password: Password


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


class PreferencesUpdate(BaseModel):
    """The creator's preferences. Changing the default market never changes existing projects
    or Shorts."""

    default_market: str | None = None


class SessionRead(BaseModel):
    """Who is signed in, if anyone: answered without a 401 so a signed-out visit is not an error."""

    user: UserRead | None

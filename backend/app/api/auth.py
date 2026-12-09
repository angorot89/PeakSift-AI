from fastapi import APIRouter, BackgroundTasks, HTTPException, Response, status
from sqlalchemy import select
from sqlalchemy.exc import IntegrityError

from app.api.deps import CurrentUser, DbSession, OptionalUser, Storage
from app.core.config import get_settings
from app.core.i18n import marked, tr
from app.core.rate_limit import enforce, per_ip, per_user
from app.core.security import (
    DUMMY_PASSWORD_HASH,
    create_access_token,
    hash_password,
    verify_password,
)
from app.models import User
from app.schemas.user import (
    AccountDelete,
    EmailVerificationConfirm,
    InviteCheck,
    InviteRead,
    PasswordChange,
    PasswordResetAvailability,
    PasswordResetConfirm,
    PasswordResetRequest,
    PreferencesUpdate,
    SessionRead,
    SignupAvailability,
    UserCreate,
    UserLogin,
    UserRead,
)
from app.services import account, email_verification, markets, password_reset, signup_invites

router = APIRouter(prefix="/auth", tags=["auth"])

EMAIL_TAKEN = marked("An account with this email already exists")
INVALID_CREDENTIALS = marked("Invalid email or password")
SUSPENDED = marked("This account is suspended. Contact PeakSift support to find out why.")


def _set_auth_cookie(response: Response, token: str) -> None:
    settings = get_settings()
    response.set_cookie(
        key=settings.auth_cookie_name,
        value=token,
        max_age=settings.access_token_expire_minutes * 60,
        path="/",
        httponly=True,
        samesite="lax",
        secure=settings.cookie_secure,
    )


@router.post(
    "/register",
    status_code=status.HTTP_201_CREATED,
    response_model=UserRead,
    dependencies=[per_ip("register_ip")],
)
def register(
    payload: UserCreate, response: Response, background: BackgroundTasks, db: DbSession
) -> User:
    settings = get_settings()
    try:
        invite = signup_invites.admit(db, settings, payload.email, payload.invite)
    except signup_invites.SignupRefused as refused:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail=refused.message) from None
    if db.scalar(select(User.id).where(User.email == payload.email)) is not None:
        raise HTTPException(status_code=status.HTTP_409_CONFLICT, detail=EMAIL_TAKEN)

    user = User(
        email=payload.email,
        password_hash=hash_password(payload.password),
        interface_language=payload.interface_language or "en",
    )
    db.add(user)
    try:
        if invite is not None:  # spent in the same commit as the account
            db.flush()
            signup_invites.spend(invite, user)
        db.commit()
    except IntegrityError:
        # Lost a race with a concurrent registration for the same email.
        db.rollback()
        raise HTTPException(status_code=status.HTTP_409_CONFLICT, detail=EMAIL_TAKEN) from None

    _set_auth_cookie(response, create_access_token(user.id, user.session_version))
    if settings.mail_enabled:  # a confirmation link, sent after the response
        secret = email_verification.issue(db, settings, user)
        background.add_task(
            email_verification.send, settings, user.email, secret, user.interface_language
        )
    return user


@router.get("/signup", response_model=SignupAvailability)
def signup_availability() -> SignupAvailability:
    """Who can create an account (the sign-up page says so)."""
    return SignupAvailability(mode=get_settings().signup_mode)


@router.post("/invite", response_model=InviteRead, dependencies=[per_ip("invite_check_ip")])
def check_invite(body: InviteCheck, db: DbSession) -> InviteRead:
    """The address a usable invite link is for (the sign-up form fills it in); 404 otherwise."""
    email = signup_invites.invited_email(db, body.invite)
    if email is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail=signup_invites.INVALID)
    return InviteRead(email=email)


@router.post("/login", response_model=UserRead, dependencies=[per_ip("login_ip")])
def login(payload: UserLogin, response: Response, db: DbSession) -> User:
    # Per account too: spreading guesses over many addresses does not help.
    enforce("login_account", payload.email.lower())
    user = db.scalar(select(User).where(User.email == payload.email))

    if user is None:
        # Spend the same time as a real check so timing does not reveal unknown emails.
        verify_password(payload.password, DUMMY_PASSWORD_HASH)
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail=INVALID_CREDENTIALS)

    if not verify_password(payload.password, user.password_hash):
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail=INVALID_CREDENTIALS)
    if user.suspended:  # said only to someone who knows the password
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail=SUSPENDED)

    _set_auth_cookie(response, create_access_token(user.id, user.session_version))
    return user


@router.post("/logout", status_code=status.HTTP_204_NO_CONTENT)
def logout(response: Response) -> None:
    _clear_auth_cookie(response)


def _clear_auth_cookie(response: Response) -> None:
    settings = get_settings()
    response.delete_cookie(
        key=settings.auth_cookie_name,
        path="/",
        httponly=True,
        samesite="lax",
        secure=settings.cookie_secure,
    )


@router.get("/me", response_model=UserRead)
def me(current_user: CurrentUser) -> User:
    return current_user


@router.patch("/me", response_model=UserRead)
def update_preferences(body: PreferencesUpdate, current_user: CurrentUser, db: DbSession) -> User:
    """Change the creator's preferences (the default market for new projects, the interface
    language)."""
    if body.default_market is not None:
        try:
            current_user.default_market = markets.market(body.default_market).code
        except ValueError:
            raise HTTPException(
                status_code=status.HTTP_422_UNPROCESSABLE_CONTENT, detail="Unknown market"
            ) from None
    if body.interface_language is not None:
        current_user.interface_language = body.interface_language
    db.commit()
    return current_user


@router.get("/session", response_model=SessionRead)
def session(user: OptionalUser) -> SessionRead:
    """The signed-in user or null, always 200 (the app's start-up check; ``/me`` keeps its 401)."""
    return SessionRead(user=UserRead.model_validate(user) if user else None)


WRONG_PASSWORD = marked("That password is not right")


@router.post(
    "/password",
    status_code=status.HTTP_204_NO_CONTENT,
    dependencies=[per_user("password_change")],
)
def change_password(
    body: PasswordChange, response: Response, current_user: CurrentUser, db: DbSession
) -> None:
    """Change the password. Every other session ends; this one continues with a fresh cookie."""
    if not verify_password(body.current_password, current_user.password_hash):
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail=WRONG_PASSWORD)
    account.change_password(db, current_user, body.new_password)
    _set_auth_cookie(response, create_access_token(current_user.id, current_user.session_version))
    response.status_code = status.HTTP_204_NO_CONTENT


@router.post(
    "/delete-account",
    status_code=status.HTTP_204_NO_CONTENT,
    dependencies=[per_user("account_delete")],
)
def delete_account(
    body: AccountDelete,
    response: Response,
    current_user: CurrentUser,
    db: DbSession,
    storage: Storage,
) -> None:
    """Delete the account and everything PeakSift holds for it, confirmed with the password.
    Platform tokens are revoked (best effort); nothing on the platforms is changed."""
    if not verify_password(body.password, current_user.password_hash):
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail=WRONG_PASSWORD)
    account.delete_account(db, storage, get_settings(), current_user)
    _clear_auth_cookie(response)
    response.status_code = status.HTTP_204_NO_CONTENT


# --- forgotten passwords -------------------------------------------------------------------

RESET_SENT = marked("If an account uses that email, a link to choose a new password is on its way.")
RESET_UNAVAILABLE = marked("Password reset by email is not set up on this server yet")
RESET_INVALID = marked("This reset link is invalid or has expired. Ask for a new one.")


@router.get("/password-reset", response_model=PasswordResetAvailability)
def password_reset_availability() -> PasswordResetAvailability:
    """Whether this server can email reset links (the forgot-password page says so)."""
    return PasswordResetAvailability(available=get_settings().mail_enabled)


@router.post(
    "/password-reset",
    status_code=status.HTTP_202_ACCEPTED,
    dependencies=[per_ip("reset_ip")],
)
def request_password_reset(
    body: PasswordResetRequest, background: BackgroundTasks, db: DbSession
) -> dict:
    """Email a reset link. The answer is the same whether or not the account exists, and the
    email is sent after the response, so neither the words nor the timing tell."""
    settings = get_settings()
    if not settings.mail_enabled:
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE, detail=RESET_UNAVAILABLE
        )
    enforce("reset_account", body.email.lower())
    secret = password_reset.request(db, settings, body.email)
    if secret is not None:
        language = password_reset.account_language(db, body.email)
        background.add_task(password_reset.send, settings, body.email, secret, language)
    return {"detail": tr(RESET_SENT)}


@router.post(
    "/password-reset/confirm",
    status_code=status.HTTP_204_NO_CONTENT,
    dependencies=[per_ip("reset_confirm_ip")],
)
def confirm_password_reset(body: PasswordResetConfirm, db: DbSession) -> None:
    """Choose a new password with a reset link. Every session ends; the creator logs in again."""
    try:
        password_reset.confirm(db, body.token, body.new_password)
    except password_reset.InvalidResetLink:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail=RESET_INVALID) from None


# --- confirming the email address ----------------------------------------------------------

VERIFY_INVALID = marked(
    "This confirmation link is invalid or has expired. Send a new one from Settings."
)
MAIL_UNAVAILABLE = marked("Email is not set up on this server yet")
ALREADY_CONFIRMED = marked("Your email is already confirmed")


@router.post(
    "/verify-email",
    status_code=status.HTTP_204_NO_CONTENT,
    dependencies=[per_ip("verify_confirm_ip")],
)
def verify_email(body: EmailVerificationConfirm, db: DbSession) -> None:
    """Confirm the address with the emailed link (works signed in or not, on any device)."""
    try:
        email_verification.confirm(db, body.token)
    except email_verification.InvalidVerificationLink:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST, detail=VERIFY_INVALID
        ) from None


@router.post(
    "/verify-email/resend",
    status_code=status.HTTP_202_ACCEPTED,
    dependencies=[per_user("verify_resend")],
)
def resend_verification(
    current_user: CurrentUser, background: BackgroundTasks, db: DbSession
) -> dict:
    """Send a new confirmation link to the creator's address (replacing earlier links)."""
    settings = get_settings()
    if not settings.mail_enabled:
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE, detail=MAIL_UNAVAILABLE
        )
    if current_user.email_verified:
        raise HTTPException(status_code=status.HTTP_409_CONFLICT, detail=ALREADY_CONFIRMED)
    secret = email_verification.issue(db, settings, current_user)
    background.add_task(
        email_verification.send,
        settings,
        current_user.email,
        secret,
        current_user.interface_language,
    )
    return {"detail": tr("A new confirmation link is on its way.")}

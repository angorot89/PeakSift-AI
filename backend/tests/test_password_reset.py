"""Forgotten passwords: a single-use, short-lived link by email that never reveals whether an
account exists, never logs its secret and ends every session once used."""

import email
import logging
import re
from datetime import UTC, datetime, timedelta
from pathlib import Path

import pytest
from sqlalchemy import select

from app.api import auth as auth_api
from app.core.config import Settings, get_settings, mail_problems
from app.models import PasswordResetToken, User
from app.services import mail
from tests.test_media_deletion import PASSWORD, sign_up

NEW_PASSWORD = "a brand new passphrase"
LINK = re.compile(r"https://app\.example\.com/reset-password#token=([A-Za-z0-9_-]+)")


@pytest.fixture
def outbox(tmp_path: Path, monkeypatch) -> Path:
    folder = tmp_path / "outbox"
    configured = Settings(
        **{
            **get_settings().model_dump(),
            "mail_backend": "outbox",
            "mail_from": "PeakSift <no-reply@peaksift.example>",
            "mail_outbox_dir": folder,
            "frontend_url": "https://app.example.com",
        }
    )
    monkeypatch.setattr(auth_api, "get_settings", lambda: configured)
    return folder


def sent(folder: Path) -> list[email.message.Message]:
    files = sorted(folder.glob("*.eml"), key=lambda p: p.stat().st_mtime_ns)  # oldest first
    return [email.message_from_bytes(p.read_bytes()) for p in files]


def resets(folder: Path) -> list[email.message.Message]:
    """The reset emails (signing up also sends a confirmation email)."""
    return [m for m in sent(folder) if m["Subject"] == "Reset your PeakSift password"]


def secret_in(message: email.message.Message) -> str:
    match = LINK.search(message.get_payload(decode=True).decode())
    assert match, "the email holds the reset link"
    return match.group(1)


def ask(client, address: str):
    return client.post("/auth/password-reset", json={"email": address})


# --- asking -------------------------------------------------------------------------------


def test_without_email_the_server_says_resets_are_unavailable(client):
    assert client.get("/auth/password-reset").json() == {"available": False}
    response = ask(client, "anyone@example.com")
    assert response.status_code == 503 and "not set up" in response.json()["detail"]


def test_the_answer_never_tells_whether_an_account_exists(client, db_session, outbox):
    sign_up(client, "real@example.com")
    client.cookies.clear()
    assert client.get("/auth/password-reset").json() == {"available": True}
    unknown = ask(client, "nobody@example.com")
    known = ask(client, "Real@Example.com")
    assert unknown.status_code == known.status_code == 202
    assert unknown.json() == known.json()
    [message] = resets(outbox)  # only the real account gets an email
    assert message["To"] == "real@example.com"
    assert message["From"] == "PeakSift <no-reply@peaksift.example>"
    assert message["Subject"] == "Reset your PeakSift password"
    secret = secret_in(message)
    stored = db_session.scalar(select(PasswordResetToken))
    assert stored.token_hash != secret and len(stored.token_hash) == 64  # only a hash is kept


def test_asking_again_replaces_the_earlier_link(client, db_session, outbox):
    sign_up(client, "real@example.com")
    ask(client, "real@example.com")
    ask(client, "real@example.com")
    first, second = (secret_in(m) for m in resets(outbox))
    body = {"token": first, "new_password": NEW_PASSWORD}
    assert client.post("/auth/password-reset/confirm", json=body).status_code == 400
    body["token"] = second
    assert client.post("/auth/password-reset/confirm", json=body).status_code == 204


# --- using the link -------------------------------------------------------------------------


def test_a_link_sets_the_password_once_and_ends_every_session(client, db_session, outbox):
    sign_up(client, "real@example.com")
    assert client.get("/auth/me").status_code == 200
    ask(client, "real@example.com")
    [message] = resets(outbox)
    body = {"token": secret_in(message), "new_password": NEW_PASSWORD}

    assert client.post("/auth/password-reset/confirm", json=body).status_code == 204
    assert client.get("/auth/me").status_code == 401  # the earlier session ended
    login = {"email": "real@example.com", "password": PASSWORD}
    assert client.post("/auth/login", json=login).status_code == 401
    login["password"] = NEW_PASSWORD
    assert client.post("/auth/login", json=login).status_code == 200

    again = client.post("/auth/password-reset/confirm", json=body)
    assert again.status_code == 400 and "invalid or has expired" in again.json()["detail"]


def test_an_expired_or_unknown_link_is_refused(client, db_session, outbox):
    sign_up(client, "real@example.com")
    ask(client, "real@example.com")
    secret = secret_in(resets(outbox)[0])
    token = db_session.scalar(select(PasswordResetToken))
    token.expires_at = datetime.now(UTC) - timedelta(seconds=1)
    db_session.commit()
    body = {"token": secret, "new_password": NEW_PASSWORD}
    assert client.post("/auth/password-reset/confirm", json=body).status_code == 400
    body["token"] = "x" * 43
    assert client.post("/auth/password-reset/confirm", json=body).status_code == 400
    body["new_password"] = "short"
    assert client.post("/auth/password-reset/confirm", json=body).status_code == 422
    db_session.expire_all()
    user = db_session.scalar(select(User).where(User.email == "real@example.com"))
    assert user.session_version == 0  # nothing changed


def test_the_secret_never_reaches_the_logs(client, db_session, outbox, caplog):
    caplog.set_level(logging.DEBUG)
    sign_up(client, "real@example.com")
    ask(client, "real@example.com")
    secret = secret_in(resets(outbox)[0])
    client.post(
        "/auth/password-reset/confirm", json={"token": secret, "new_password": NEW_PASSWORD}
    )
    assert secret not in caplog.text and "real@example.com" not in caplog.text


# --- sending ------------------------------------------------------------------------------


class FakeSMTP:
    instances: list["FakeSMTP"] = []

    def __init__(self, host, port, timeout=None, **_):
        self.host, self.port, self.timeout = host, port, timeout
        self.calls: list[str] = []
        self.messages = []
        FakeSMTP.instances.append(self)

    def __enter__(self):
        return self

    def __exit__(self, *exc):
        return False

    def starttls(self, context=None):
        assert context is not None and context.verify_mode.name == "CERT_REQUIRED"
        self.calls.append("starttls")

    def login(self, user, password):
        self.calls.append(f"login:{user}")

    def send_message(self, message):
        self.messages.append(message)


def test_smtp_uses_starttls_with_verified_certificates_and_logs_in(monkeypatch):
    FakeSMTP.instances.clear()
    monkeypatch.setattr(mail.smtplib, "SMTP", FakeSMTP)
    settings = Settings(
        mail_backend="smtp", mail_from="no-reply@peaksift.example", smtp_host="smtp.example.com",
        smtp_username="peaksift", smtp_password="pw", smtp_timeout_seconds=7,
    )  # fmt: skip
    mail.send_mail(settings, "to@example.com", "Hello", "Body")
    [server] = FakeSMTP.instances
    assert (server.host, server.port, server.timeout) == ("smtp.example.com", 587, 7)
    assert server.calls == ["starttls", "login:peaksift"]
    assert server.messages[0]["To"] == "to@example.com"


def test_a_mail_server_failure_is_raised_by_type_only(monkeypatch):
    class Down:
        def __init__(self, *args, **kwargs):
            raise ConnectionRefusedError("smtp.example.com refused")

    monkeypatch.setattr(mail.smtplib, "SMTP", Down)
    settings = Settings(mail_backend="smtp", mail_from="a@b.co", smtp_host="smtp.example.com")
    with pytest.raises(mail.MailFailed) as failure:
        mail.send_mail(settings, "to@example.com", "Hello", "Body")
    assert "smtp.example.com" not in str(failure.value)
    with pytest.raises(mail.MailUnavailable):
        mail.send_mail(Settings(), "to@example.com", "Hello", "Body")


def test_mail_settings_are_checked():
    base = {"mail_from": "PeakSift <no-reply@peaksift.example>", "smtp_host": "smtp.example.com"}
    assert mail_problems(Settings(mail_backend="smtp", **base), production=True) == []
    assert mail_problems(Settings(mail_backend="disabled"), production=True) == []
    outbox = Settings(mail_backend="outbox", mail_from=base["mail_from"])
    assert "MAIL_BACKEND must not be outbox" in mail_problems(outbox, production=True)
    plain = Settings(mail_backend="smtp", smtp_security="none", **base)
    assert "SMTP_SECURITY must be starttls or tls" in mail_problems(plain, production=True)
    with pytest.raises(ValueError, match="MAIL_FROM"):
        Settings(mail_backend="smtp", mail_from="not an address", smtp_host="smtp.example.com")
    with pytest.raises(ValueError, match="SMTP_HOST"):
        Settings(mail_backend="smtp", mail_from=base["mail_from"])
    with pytest.raises(ValueError, match="SMTP_USERNAME and SMTP_PASSWORD"):
        Settings(mail_backend="smtp", smtp_username="u", **base)

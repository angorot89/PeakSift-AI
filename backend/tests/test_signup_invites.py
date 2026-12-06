"""Who can create an account: anyone (open), only with an invite link for that address that works
once, until it expires (invite), or no one (closed). Signing in is never affected."""

import email
from datetime import UTC, datetime, timedelta
from pathlib import Path

import pytest
from sqlalchemy import select

from app.api import auth as auth_api
from app.cli import invites as invites_cli
from app.core.config import Settings, get_settings
from app.models import SignupInvite, User
from app.services import signup_invites
from tests.test_media_deletion import PASSWORD

SECRET_LEN = 43  # token_urlsafe(32)


@pytest.fixture
def mode(monkeypatch):
    def set_mode(value: str, **extra) -> Settings:
        settings = Settings(
            **{
                **get_settings().model_dump(),
                "signup_mode": value,
                "frontend_url": "https://app.example.com",
                **extra,
            }
        )
        monkeypatch.setattr(auth_api, "get_settings", lambda: settings)
        return settings

    return set_mode


def secret_of(link: str) -> str:
    assert link.startswith("https://app.example.com/register#invite=")
    return link.rsplit("=", 1)[1]


def join(client, address: str, invite: str | None = None):
    body = {"email": address, "password": PASSWORD}
    if invite is not None:
        body["invite"] = invite
    return client.post("/auth/register", json=body)


def test_open_is_the_default_and_needs_no_invite(client):
    assert get_settings().signup_mode == "open"
    assert client.get("/auth/signup").json() == {"mode": "open"}
    assert join(client, "me@example.com").status_code == 201


def test_closed_refuses_new_accounts_but_not_sign_in(client, db_session, mode):
    assert join(client, "me@example.com").status_code == 201
    client.cookies.clear()
    mode("closed")
    assert client.get("/auth/signup").json() == {"mode": "closed"}
    refused = join(client, "new@example.com")
    assert refused.status_code == 403
    assert refused.json()["detail"] == signup_invites.CLOSED
    assert db_session.scalar(select(User).where(User.email == "new@example.com")) is None
    login = client.post("/auth/login", json={"email": "me@example.com", "password": PASSWORD})
    assert login.status_code == 200


def test_an_invite_works_once_and_only_for_its_address(client, db_session, mode):
    settings = mode("invite")
    link = signup_invites.create(db_session, settings, "  Me@Example.com ").link
    secret = secret_of(link)
    assert len(secret) == SECRET_LEN
    stored = db_session.scalar(select(SignupInvite))
    assert stored.email == "me@example.com" and secret not in stored.token_hash

    assert join(client, "me@example.com").json()["detail"] == signup_invites.INVITE_NEEDED
    assert client.post("/auth/invite", json={"invite": secret}).json() == {
        "email": "me@example.com"
    }
    other = join(client, "someone@example.com", secret)
    assert other.status_code == 403 and other.json()["detail"] == signup_invites.OTHER_EMAIL

    made = join(client, "ME@example.com", secret)
    assert made.status_code == 201, made.text
    db_session.expire_all()
    stored = db_session.scalar(select(SignupInvite))
    user = db_session.scalar(select(User).where(User.email == "me@example.com"))
    assert stored.used_at is not None and stored.user_id == user.id

    client.cookies.clear()
    again = join(client, "me@example.com", secret)
    assert again.status_code == 403 and again.json()["detail"] == signup_invites.INVALID
    assert client.post("/auth/invite", json={"invite": secret}).status_code == 404


def test_expired_replaced_and_withdrawn_invites_do_not_work(client, db_session, mode):
    settings = mode("invite")
    first = secret_of(signup_invites.create(db_session, settings, "me@example.com").link)
    second = secret_of(signup_invites.create(db_session, settings, "me@example.com").link)
    assert join(client, "me@example.com", first).json()["detail"] == signup_invites.INVALID

    stored = db_session.scalar(select(SignupInvite).where(SignupInvite.revoked_at.is_(None)))
    stored.expires_at = datetime.now(UTC) - timedelta(minutes=1)
    db_session.commit()
    assert join(client, "me@example.com", second).json()["detail"] == signup_invites.INVALID

    third = secret_of(signup_invites.create(db_session, settings, "me@example.com").link)
    assert signup_invites.revoke(db_session, "ME@example.com") == 1
    assert join(client, "me@example.com", third).status_code == 403
    assert db_session.scalar(select(User)) is None


def test_deleting_the_account_removes_its_invites(client, db_session, mode):
    settings = mode("invite")
    secret = secret_of(signup_invites.create(db_session, settings, "me@example.com").link)
    assert join(client, "me@example.com", secret).status_code == 201
    signup_invites.create(db_session, settings, "me@example.com")  # an unused one too
    assert client.post("/auth/delete-account", json={"password": PASSWORD}).status_code == 204
    assert db_session.scalars(select(SignupInvite)).all() == []


def test_the_cli_prints_a_link_and_can_email_it(db_session, monkeypatch, tmp_path: Path, capsys):
    outbox = tmp_path / "outbox"
    settings = Settings(
        **{
            **get_settings().model_dump(),
            "signup_mode": "invite",
            "frontend_url": "https://app.example.com",
            "mail_backend": "outbox",
            "mail_from": "PeakSift <no-reply@peaksift.example>",
            "mail_outbox_dir": outbox,
        }
    )
    monkeypatch.setattr(invites_cli, "get_settings", lambda: settings)
    monkeypatch.setattr(invites_cli, "SessionLocal", lambda: db_session)
    monkeypatch.setattr(db_session, "close", lambda: None)

    assert invites_cli.main(["create", "Me@Example.com", "--send"]) == 0
    printed = capsys.readouterr().out
    secret = secret_of(printed.splitlines()[1])
    [message] = [email.message_from_bytes(p.read_bytes()) for p in outbox.glob("*.eml")]
    assert message["To"] == "me@example.com" and message["Subject"] == signup_invites.SUBJECT
    assert secret in message.get_payload(decode=True).decode()

    assert invites_cli.main(["list"]) == 0
    assert "me@example.com" in capsys.readouterr().out
    assert invites_cli.main(["revoke", "me@example.com"]) == 0
    assert "Withdrew 1 invite(s)" in capsys.readouterr().out
    with pytest.raises(SystemExit):
        invites_cli.main(["create", "not-an-email"])

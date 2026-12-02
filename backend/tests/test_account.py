"""The creator's own account: changing the password ends other sessions; deleting the account
removes every row and file PeakSift holds for it, revokes platform tokens and touches nobody
else's data."""

import pytest
from sqlalchemy import select

from app.api import auth as auth_api
from app.core.config import Settings, get_settings
from app.core.security import create_access_token
from app.models import ClipEdit, Project, PublishingConnection, User
from app.services.publishing import youtube_oauth
from tests.publishing_fixtures import KEY, REFRESH_TOKEN, connect
from tests.test_media_deletion import (
    PASSWORD,
    library,
    objects,
    ready_edit,
    sign_up,
    storage,  # noqa: F401 (fixture)
)

NEW_PASSWORD = "a brand new passphrase"


def me(db, email: str) -> User | None:
    db.expire_all()
    return db.scalar(select(User).where(User.email == email))


# --- changing the password ------------------------------------------------------------------


def test_changing_the_password_needs_the_current_one(client, db_session):
    sign_up(client, "pw@example.com")
    wrong = client.post(
        "/auth/password", json={"current_password": "nope", "new_password": NEW_PASSWORD}
    )
    assert wrong.status_code == 403 and "nope" not in wrong.text
    short = client.post("/auth/password", json={"current_password": PASSWORD, "new_password": "x"})
    assert short.status_code == 422
    client.cookies.clear()
    body = {"current_password": PASSWORD, "new_password": NEW_PASSWORD}
    assert client.post("/auth/password", json=body).status_code == 401


def test_a_new_password_ends_every_other_session_but_keeps_this_one(client, db_session):
    sign_up(client, "pw@example.com")
    cookie = get_settings().auth_cookie_name
    other_device = client.cookies.get(cookie)
    changed = client.post(
        "/auth/password", json={"current_password": PASSWORD, "new_password": NEW_PASSWORD}
    )
    assert changed.status_code == 204
    assert client.get("/auth/me").status_code == 200  # this session got a fresh cookie
    assert me(db_session, "pw@example.com").session_version == 1

    client.cookies.clear()  # one cookie at a time: the jar may keep both under one name
    client.cookies.set(cookie, other_device)  # a session signed in before the change
    assert client.get("/auth/me").status_code == 401

    client.cookies.clear()
    login = {"email": "pw@example.com", "password": PASSWORD}
    assert client.post("/auth/login", json=login).status_code == 401
    login["password"] = NEW_PASSWORD
    assert client.post("/auth/login", json=login).status_code == 200
    assert client.get("/auth/me").status_code == 200


def test_tokens_from_before_session_versions_still_work(client, db_session):
    sign_up(client, "old@example.com")
    user = me(db_session, "old@example.com")
    import jwt

    from app.core.security import JWT_ALGORITHM

    legacy = jwt.decode(
        create_access_token(user.id),
        get_settings().secret_key.get_secret_value(),
        algorithms=[JWT_ALGORITHM],
    )
    legacy.pop("ver")
    token = jwt.encode(legacy, get_settings().secret_key.get_secret_value(), JWT_ALGORITHM)
    client.cookies.clear()
    client.cookies.set(get_settings().auth_cookie_name, token)
    assert client.get("/auth/me").status_code == 200


# --- deleting the account -------------------------------------------------------------------


@pytest.fixture
def revoked(monkeypatch) -> list[str]:
    tokens: list[str] = []
    configured = Settings(**{**get_settings().model_dump(), "publishing_token_encryption_key": KEY})
    monkeypatch.setattr(auth_api, "get_settings", lambda: configured)
    monkeypatch.setattr(youtube_oauth, "revoke", tokens.append)
    return tokens


def test_deleting_the_account_needs_the_password(client, db_session, storage):  # noqa: F811
    sign_up(client, "keep@example.com")
    response = client.post("/auth/delete-account", json={"password": "nope"})
    assert response.status_code == 403
    assert me(db_session, "keep@example.com") is not None
    client.cookies.clear()
    assert client.post("/auth/delete-account", json={"password": PASSWORD}).status_code == 401


def test_deleting_the_account_removes_everything_it_owns_and_nothing_else(
    client,
    db_session,
    storage,  # noqa: F811
    revoked,
):
    other = library(db_session, storage, sign_up(client, "other@example.com"))
    others = objects(storage)
    lib = library(db_session, storage, sign_up(client, "gone@example.com"))
    edit = ready_edit(client, db_session, storage, lib, {"layout": "center_crop"})
    connect(db_session, me(db_session, "gone@example.com"))
    assert len(objects(storage) - others) == 4  # video, music, clip, edit
    project_id, edit_id = lib["project"].id, edit.id

    response = client.post("/auth/delete-account", json={"password": PASSWORD})

    assert response.status_code == 204
    assert revoked == [REFRESH_TOKEN]  # the platform was asked to revoke PeakSift's access
    assert objects(storage) == others  # every file of the account, none of anyone else's
    db_session.expire_all()
    assert me(db_session, "gone@example.com") is None
    assert db_session.get(Project, project_id) is None and db_session.get(ClipEdit, edit_id) is None
    assert db_session.scalar(select(PublishingConnection)) is None
    assert db_session.get(Project, other["project"].id) is not None
    assert client.get("/auth/me").status_code == 401  # signed out
    login = {"email": "gone@example.com", "password": PASSWORD}
    assert client.post("/auth/login", json=login).status_code == 401


def test_a_failed_revocation_never_stops_the_deletion(
    client,
    db_session,
    storage,  # noqa: F811
    revoked,
    monkeypatch,
):
    sign_up(client, "gone@example.com")
    connect(db_session, me(db_session, "gone@example.com"))

    def refuse(token: str) -> None:
        raise RuntimeError("Google is down")

    monkeypatch.setattr(youtube_oauth, "revoke", refuse)
    assert client.post("/auth/delete-account", json={"password": PASSWORD}).status_code == 204
    assert me(db_session, "gone@example.com") is None
    assert db_session.scalar(select(PublishingConnection)) is None

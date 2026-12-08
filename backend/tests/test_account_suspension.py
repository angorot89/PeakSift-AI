"""Suspending an account (the operator's command): every session ends, sign-in is refused (said
only to someone who knows the password), nothing is deleted, and lifting it gives everything back.
The accounts command lists, shows, suspends and deletes without printing secrets."""

import pytest
from sqlalchemy import select

from app.api import auth as auth_api
from app.cli import accounts as accounts_cli
from app.models import User
from tests.test_media_deletion import (
    PASSWORD,
    library,
    sign_up,
    storage,  # noqa: F401 (fixture)
)


def log_in(client, password: str = PASSWORD):
    return client.post("/auth/login", json={"email": "me@example.com", "password": password})


@pytest.fixture
def cli(db_session, monkeypatch, storage):  # noqa: F811
    monkeypatch.setattr(accounts_cli, "SessionLocal", lambda: db_session)
    monkeypatch.setattr(accounts_cli, "media_storage", lambda _settings: storage)
    monkeypatch.setattr(db_session, "close", lambda: None)
    return accounts_cli.main


def test_suspending_ends_sessions_and_refuses_sign_in(client, db_session, storage, cli, capsys):  # noqa: F811
    lib = library(db_session, storage, sign_up(client, "me@example.com"))
    assert client.get("/projects").status_code == 200

    assert cli(["suspend", "me@example.com"]) == 0
    assert "every session ended" in capsys.readouterr().out
    assert client.get("/projects").status_code == 401
    assert client.get("/auth/session").json() == {"user": None}

    refused = log_in(client)
    assert refused.status_code == 403 and refused.json()["detail"] == auth_api.SUSPENDED
    wrong = log_in(client, "not the password")
    assert wrong.status_code == 401 and wrong.json()["detail"] == auth_api.INVALID_CREDENTIALS

    assert cli(["suspend", "me@example.com"]) == 0
    assert "Already suspended" in capsys.readouterr().out
    assert cli(["unsuspend", "me@example.com"]) == 0
    assert log_in(client).status_code == 200
    projects = client.get("/projects").json()
    assert [p["id"] for p in projects] == [str(lib["project"].id)]  # nothing was removed


def test_list_and_show_print_facts_never_secrets(client, db_session, storage, cli, capsys):  # noqa: F811
    library(db_session, storage, sign_up(client, "me@example.com"))
    sign_up(client, "other@example.com")
    cli(["suspend", "other@example.com"])
    capsys.readouterr()

    assert cli(["list"]) == 0
    listed = capsys.readouterr().out
    assert "me@example.com" in listed and "other@example.com" in listed
    assert "2 account(s) shown" in listed and "suspended since" in listed

    assert cli(["list", "--suspended"]) == 0
    assert "me@example.com" not in capsys.readouterr().out

    assert cli(["show", "me@example.com"]) == 0
    shown = capsys.readouterr().out
    assert "Projects: 1" in shown and "Status: active" in shown and "Storage: 1 KB" in shown
    user = db_session.scalar(select(User).where(User.email == "me@example.com"))
    for secret in (user.password_hash, "storage_key", "argon2"):
        assert secret not in listed + shown

    assert cli(["show", "nobody@example.com"]) == 1


def test_delete_needs_the_address_repeated(client, db_session, storage, cli, capsys):  # noqa: F811
    library(db_session, storage, sign_up(client, "me@example.com"))
    assert cli(["delete", "me@example.com", "--confirm", "other@example.com"]) == 1
    assert "Nothing was deleted" in capsys.readouterr().out
    assert db_session.scalar(select(User).where(User.email == "me@example.com")) is not None

    assert cli(["delete", "Me@Example.com", "--confirm", "me@example.com"]) == 0
    assert "Deleted:" in capsys.readouterr().out
    db_session.expire_all()
    assert db_session.scalar(select(User).where(User.email == "me@example.com")) is None
    assert list(storage.list_objects("videos")) == []  # its files went too

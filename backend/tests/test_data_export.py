"""Download your data: one private archive of everything PeakSift holds for a creator — never a
secret or an internal handle, never anyone else's data — downloadable by its owner until it
expires, and removed with the account."""

import io
import json
import uuid
import zipfile
from datetime import UTC, datetime, timedelta

import pytest
from sqlalchemy import select

from app.api import data_export as export_api
from app.core.config import Settings, get_settings
from app.models import DataExport, User
from app.services import data_export
from app.services.media_cleanup import referenced_keys
from tests.test_media_deletion import (
    PASSWORD,
    library,
    ready_edit,
    sign_up,
    storage,  # noqa: F401 (fixture)
)


@pytest.fixture
def inline(monkeypatch, tmp_path, storage, db_session):  # noqa: F811
    """Run the export job right away (as the worker would) with a private scratch root."""
    settings = Settings(**{**get_settings().model_dump(), "work_root": str(tmp_path / "work")})
    monkeypatch.setattr(export_api, "get_settings", lambda: settings)

    def enqueue(export_id, *, task_id):
        data_export.run_data_export(
            export_id, db_session, task_id=task_id, settings=settings, storage=storage
        )
        return task_id

    monkeypatch.setattr(export_api, "enqueue_data_export", enqueue)
    return settings


def archive_of(client, export_id: str) -> zipfile.ZipFile:
    response = client.get(f"/me/exports/{export_id}/download")
    assert response.status_code == 200, response.text
    assert response.headers["content-type"] == "application/zip"
    assert "attachment" in response.headers["content-disposition"]
    return zipfile.ZipFile(io.BytesIO(response.content))


def test_the_archive_holds_the_creators_data_and_media_and_nothing_secret(
    client,
    db_session,
    storage,  # noqa: F811
    inline,
):
    other = library(db_session, storage, sign_up(client, "other@example.com"))
    lib = library(db_session, storage, sign_up(client, "me@example.com"))
    ready_edit(client, db_session, storage, lib, {"layout": "center_crop"})

    started = client.post("/me/exports")
    assert started.status_code == 202
    export = client.get("/me/exports/latest").json()
    assert export["status"] == "ready" and export["file_size"] > 0 and export["expires_at"]
    assert "storage_key" not in export

    archive = archive_of(client, export["id"])
    names = archive.namelist()
    assert "peaksift-data/README.txt" in names and "peaksift-data/account.json" in names
    folder = "peaksift-data/projects/01-My-Stream"
    assert f"{folder}/project.json" in names and f"{folder}/transcript-1.txt" in names
    media = [n for n in names if "/media/" in n]
    assert len(media) == 4  # source video, music, clip, Short
    assert {n.split("/")[4] for n in media} == {"source", "audio", "clips", "shorts"}

    account = json.loads(archive.read("peaksift-data/account.json"))
    assert account["email"] == "me@example.com" and "password_hash" not in account
    project = json.loads(archive.read(f"{folder}/project.json"))
    assert project["project"]["name"] == "My Stream"
    assert project["videos"][0]["transcription"]["segments"][0]["text"] == "hello"
    assert project["shorts"][0]["file"].startswith("projects/01-My-Stream/media/shorts/")
    assert archive.read(f"{folder}/transcript-1.txt").decode() == "[00:00:00] hello\n"

    # The data files (the README explains, in words, what is left out).
    data = " ".join(
        archive.read(n).decode()
        for n in names
        if n.endswith((".json", ".txt")) and not n.endswith("README.txt")
    )
    for internal in ("storage_key", "celery_task_id", "fingerprint", "password", "videos/"):
        assert internal not in data, internal
    assert str(other["project"].id) not in data and "other@example.com" not in data


def test_one_archive_at_a_time_and_only_for_its_owner(client, db_session, storage, inline):  # noqa: F811
    sign_up(client, "me@example.com")
    first = client.post("/me/exports").json()
    second = client.post("/me/exports").json()
    assert second["status"] == "ready" and second["id"] != first["id"]
    db_session.expire_all()
    statuses = {str(e.id): e.status for e in db_session.scalars(select(DataExport))}
    assert statuses == {first["id"]: "expired", second["id"]: "ready"}  # the older one went
    assert client.get(f"/me/exports/{first['id']}/download").status_code == 404
    assert len([k for k in storage.list_objects("exports")]) == 1

    sign_up(client, "intruder@example.com")
    assert client.get(f"/me/exports/{second['id']}/download").status_code == 404
    assert client.get("/me/exports/latest").json() is None
    client.cookies.clear()
    assert client.post("/me/exports").status_code == 401


def test_a_build_in_progress_is_returned_rather_than_duplicated(
    client,
    db_session,
    storage,  # noqa: F811
    monkeypatch,
):
    queued: list[str] = []
    monkeypatch.setattr(
        export_api, "enqueue_data_export", lambda i, *, task_id: queued.append(task_id)
    )
    sign_up(client, "me@example.com")
    first = client.post("/me/exports")
    again = client.post("/me/exports")
    assert first.status_code == 202 and again.status_code == 200
    assert first.json()["id"] == again.json()["id"] and len(queued) == 1
    assert client.get(f"/me/exports/{first.json()['id']}/download").status_code == 404


def test_an_expired_archive_is_refused_then_removed(client, db_session, storage, inline):  # noqa: F811
    sign_up(client, "me@example.com")
    made = client.post("/me/exports").json()
    export = db_session.get(DataExport, uuid.UUID(made["id"]))
    export.expires_at = datetime.now(UTC) - timedelta(minutes=1)
    db_session.commit()
    assert client.get(f"/me/exports/{made['id']}/download").status_code == 410
    assert client.get("/me/exports/latest").json()["status"] == "expired"
    assert list(storage.list_objects("exports")) == []


def test_missing_media_is_listed_not_hidden(client, db_session, storage, inline):  # noqa: F811
    lib = library(db_session, storage, sign_up(client, "me@example.com"))
    storage.delete(lib["video"].storage_key)
    made = client.post("/me/exports").json()
    readme = archive_of(client, made["id"]).read("peaksift-data/README.txt").decode()
    assert "missing from storage" in readme and "media/source/s.mp4" in readme


def test_deleting_the_account_removes_its_archives(client, db_session, storage, inline):  # noqa: F811
    sign_up(client, "me@example.com")
    client.post("/me/exports")
    assert len(list(storage.list_objects("exports"))) == 1
    keys = referenced_keys(db_session)
    assert any(k.startswith("exports/") for k in keys)  # cleanup keeps a downloadable archive
    assert client.post("/auth/delete-account", json={"password": PASSWORD}).status_code == 204
    assert list(storage.list_objects("exports")) == []
    assert db_session.scalar(select(User).where(User.email == "me@example.com")) is None


def test_names_inside_the_archive_are_safe():
    assert data_export.safe_name("../../etc/passwd", "x") == "etc-passwd"
    assert data_export.safe_name("Ça va? 🎬 best/moment", "x") == "Ca-va-best-moment"
    assert data_export.safe_name("   ", "fallback") == "fallback"

"""Each creator's storage allowance: usage counts only their own media, a new upload that cannot
fit is refused before its body is received, renders are never refused, and 0 means no limit."""

import pytest

from app.api import storage_allowance as allowance_api
from app.core.config import Settings, get_settings
from app.services import storage_allowance
from tests.test_media_deletion import (
    library,
    ready_edit,
    sign_up,
    storage,  # noqa: F401 (fixture)
)


@pytest.fixture
def limit(monkeypatch):
    """Set the server's allowance for the API (bytes; 0 = no limit)."""

    def set_limit(size: int) -> Settings:
        settings = Settings(**{**get_settings().model_dump(), "creator_storage_bytes": size})
        monkeypatch.setattr(allowance_api, "get_settings", lambda: settings)
        return settings

    return set_limit


def filled(client, db_session, storage, email: str) -> dict:  # noqa: F811
    """A project with a 5-byte video, 5-byte music, a 300-byte clip and a 700-byte Short."""
    lib = library(db_session, storage, sign_up(client, email))
    edit = ready_edit(client, db_session, storage, lib, {"layout": "center_crop"})
    lib["clip"].file_size = 300
    edit.file_size = 700
    db_session.commit()
    return lib


def test_usage_counts_the_creators_own_media_by_kind(client, db_session, storage, limit):  # noqa: F811
    filled(client, db_session, storage, "other@example.com")
    filled(client, db_session, storage, "me@example.com")
    limit(10_000)
    body = client.get("/me/storage").json()
    assert body == {
        "used_bytes": 1010,
        "limit_bytes": 10_000,
        "by_kind": {"videos": 5, "clips": 300, "shorts": 700, "audio": 5, "visuals": 0},
    }


def test_zero_means_no_limit(client, db_session, storage, limit):  # noqa: F811
    lib = filled(client, db_session, storage, "me@example.com")
    limit(0)
    assert client.get("/me/storage").json()["limit_bytes"] is None
    # The room check passes, so the upload reaches the ordinary file checks.
    upload = client.post(
        f"/projects/{lib['project'].id}/videos", files={"file": ("notes.txt", b"x", "text/plain")}
    )
    assert upload.status_code == 415


def test_a_full_allowance_refuses_new_media_but_not_renders(client, db_session, storage, limit):  # noqa: F811
    lib = filled(client, db_session, storage, "me@example.com")
    limit(1000)  # 1010 used
    project = lib["project"].id
    for path, files, data in (
        (f"/projects/{project}/videos", {"file": ("a.mp4", b"x", "video/mp4")}, None),
        ("/quick-start", {"file": ("a.mp4", b"x", "video/mp4")}, None),
        (f"/projects/{project}/audio-assets", {"file": ("a.mp3", b"x", "audio/mpeg")},
         {"kind": "music"}),
        (f"/projects/{project}/visual-assets", {"file": ("a.png", b"x", "image/png")}, None),
    ):  # fmt: skip
        refused = client.post(path, files=files, data=data)
        assert refused.status_code == 413, path
        assert refused.json()["detail"].startswith("Your storage is full (1 KB of 1 KB)")
    assert client.post(f"/projects/{project}/library/any-item").status_code == 413

    # A new version of a Short is the creator's own work: it is never refused.
    again = client.post(lib["edits"], json={"layout": "blur_background"})
    assert again.status_code == 201, again.text


def test_an_announced_size_that_would_not_fit_is_refused(client, db_session, storage, limit):  # noqa: F811
    lib = filled(client, db_session, storage, "me@example.com")
    limit(1010 + 200 * 1024)  # 200 KB left
    path = f"/projects/{lib['project'].id}/visual-assets"
    big = client.post(path, files={"file": ("a.png", b"x" * 300 * 1024, "image/png")})
    assert big.status_code == 413
    assert big.json()["detail"].startswith("This file is larger than the 200 KB you have left")
    small = client.post(path, files={"file": ("a.png", b"x" * 1024, "image/png")})
    assert small.status_code != 413  # reaches the image checks (not a real PNG)


def test_sizes_in_the_creators_words():
    assert storage_allowance.size_label(820 * 1024**2) == "820 MB"
    assert storage_allowance.size_label(50 * 1024**3) == "50 GB"
    assert storage_allowance.size_label(int(1.44 * 1024**3)) == "1.4 GB"
    assert storage_allowance.size_label(1010) == "1 KB"

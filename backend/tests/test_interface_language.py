"""The interface language: a creator preference (English, French or Arabic) chosen at sign-up or
in Settings. It never changes a project's content language or market."""

from tests.test_clip_edit_api import sign_up
from tests.test_video_upload import create_project

ACCOUNT = {"email": "fr@example.com", "password": "correct horse battery"}


def test_new_accounts_start_in_english_or_the_language_chosen_at_sign_up(client):
    sign_up(client, "english@example.com")
    assert client.get("/auth/me").json()["interface_language"] == "en"

    client.cookies.clear()
    response = client.post("/auth/register", json={**ACCOUNT, "interface_language": "fr"})
    assert response.status_code == 201 and response.json()["interface_language"] == "fr"
    assert client.get("/auth/session").json()["user"]["interface_language"] == "fr"

    client.cookies.clear()
    refused = client.post(
        "/auth/register", json={**ACCOUNT, "email": "xx@example.com", "interface_language": "es"}
    )
    assert refused.status_code == 422


def test_changing_it_touches_nothing_else(client):
    sign_up(client, "switch@example.com")
    project = create_project(client, "Mon projet")

    changed = client.patch("/auth/me", json={"interface_language": "ar"})
    assert changed.status_code == 200
    assert changed.json()["interface_language"] == "ar"
    assert changed.json()["default_market"] == "global"
    again = client.get(f"/projects/{project['id']}").json()
    assert (again["market"], again["content_language"]) == (project["market"], "auto")

    assert client.patch("/auth/me", json={"interface_language": "darija"}).status_code == 422
    assert (
        client.patch("/auth/me", json={"default_market": "ma"}).json()["interface_language"] == "ar"
    )

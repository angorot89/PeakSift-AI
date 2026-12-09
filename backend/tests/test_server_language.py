"""The server's own words in the creator's language: errors, next steps and emails follow
``Accept-Language`` (or, without a request, the account's interface language); English stays the
default, and every sentence the code can write has a French entry that keeps its values."""

import uuid

import pytest

from app.core.i18n import (
    current_language,
    negotiate,
    tr,
    tr_for,
    trn,
    trn_for,
    using_language,
)
from app.i18n.fr import MESSAGES
from app.services.next_action import next_action
from tests.i18n_catalog import check, check_arabic, collect, collect_plural_pairs, placeholders
from tests.test_clip_edit_api import ready_clip, sign_up
from tests.test_password_reset import outbox, sent  # noqa: F401 (fixture)

FRENCH = {"Accept-Language": "fr"}


@pytest.mark.parametrize(
    ("header", "language"),
    [
        (None, "en"),
        ("", "en"),
        ("fr", "fr"),
        ("fr-MA", "fr"),
        ("FR-ma;q=0.9", "fr"),
        ("en-US,en;q=0.9,fr;q=0.8", "en"),
        ("fr;q=0.5, en;q=0.6", "en"),
        ("en;q=0.5, fr", "fr"),
        ("de, fr;q=0.5", "fr"),  # German has no catalog; French is the best one we have
        ("ar", "ar"),
        ("ar-MA,fr;q=0.8", "ar"),
        ("es, de", "en"),
        ("fr;q=0", "en"),  # q=0 means "not this one"
        ("fr;q=abc", "en"),
        ("*", "en"),
        ("fr, en", "fr"),  # equal weights keep the client's order
        ("en, fr", "en"),
    ],
)
def test_the_request_language_is_negotiated(header, language):
    assert negotiate(header) == language


def test_templates_fall_back_to_english_and_take_their_values():
    assert tr("Project not found") == "Project not found"
    assert tr_for("fr", "Project not found") == "Projet introuvable"
    assert tr_for("ar", "Project not found") == "المشروع غير موجود"
    assert tr_for("es", "Project not found") == "Project not found"
    assert tr_for("fr", "Not in any catalog") == "Not in any catalog"
    assert tr_for("fr", "Too many requests. Try again in {wait}.", wait="2 minutes") == (
        "Trop de requêtes. Réessayez dans 2 minutes."
    )
    with using_language("fr"):
        assert current_language() == "fr"
        assert tr("Project not found") == "Projet introuvable"
    assert current_language() == "en"


def test_plurals_follow_each_language():
    one, other = "{n} moment ready to review", "{n} moments ready to review"
    assert [trn_for("en", n, one, other) for n in (0, 1, 2)] == [
        "0 moments ready to review",
        "1 moment ready to review",
        "2 moments ready to review",
    ]
    # French: 0 and 1 take the singular, 2 and more the plural.
    assert [trn_for("fr", n, one, other) for n in (0, 1, 2, 10)] == [
        "0 moment à examiner",
        "1 moment à examiner",
        "2 moments à examiner",
        "10 moments à examiner",
    ]
    with using_language("fr"):
        assert trn(1, "{n} second", "{n} seconds") == "1 seconde"


def test_an_error_detail_is_in_french_when_asked(client):
    sign_up(client, "fr-errors@example.com")
    missing = f"/projects/{uuid.uuid4()}"
    assert client.get(missing).json() == {"detail": "Project not found"}
    assert client.get(missing, headers={"Accept-Language": "de"}).json() == {
        "detail": "Project not found"
    }
    response = client.get(missing, headers={"Accept-Language": "fr-FR,fr;q=0.9"})
    assert response.status_code == 404
    assert response.json() == {"detail": "Projet introuvable"}
    # Not signed in: FastAPI's handling (status, body) is kept, in French.
    client.cookies.clear()
    assert client.get("/auth/me", headers=FRENCH).json() == {"detail": "Non connecté"}


def test_an_error_detail_is_in_arabic_when_asked(client):
    sign_up(client, "ar-errors@example.com")
    response = client.get(f"/projects/{uuid.uuid4()}", headers={"Accept-Language": "ar-MA"})
    assert response.status_code == 404
    assert response.json() == {"detail": "المشروع غير موجود"}


def test_a_custom_validator_message_is_in_french(client, db_session):
    sign_up(client, "fr-422@example.com")
    path = ready_clip(db_session, "fr-422@example.com")["base"].removesuffix("/edits")
    path += "/auto-edits"
    english = client.post(path, json={})
    assert english.status_code == 422
    assert english.json()["detail"][0]["msg"] == "Value error, Choose a recipe or a template"
    french = client.post(path, json={}, headers=FRENCH)
    assert french.status_code == 422
    assert french.json()["detail"][0]["msg"] == "Value error, Choisissez un style ou un modèle"


def test_the_next_step_is_in_french():
    project = {"id": "p1", "name": "Mon projet", "source": None}
    english = next_action(project)
    assert (english.title, english.cta) == ("Add your long video", "Upload a video")
    with using_language("fr"):
        french = next_action(project)
    assert (french.title, french.cta) == ("Ajoutez votre vidéo longue", "Importer une vidéo")
    assert french.description.startswith("Importez un enregistrement")
    # Only the words change.
    assert (french.key, french.href, french.tone, french.action) == (
        english.key,
        english.href,
        english.tone,
        english.action,
    )


def test_emails_go_out_in_the_account_language(client, outbox):  # noqa: F811
    account = {"email": "francais@example.com", "password": "correct horse battery"}
    # The page's language does not decide: the account's interface language does.
    registered = client.post("/auth/register", json={**account, "interface_language": "fr"})
    assert registered.status_code == 201
    [message] = sent(outbox)
    assert message["Subject"] == "Confirmez votre adresse e-mail pour PeakSift"
    assert message.get_payload(decode=True).decode().startswith("Bienvenue sur PeakSift.")

    client.cookies.clear()
    sign_up(client, "english@example.com")
    assert sent(outbox)[-1]["Subject"] == "Confirm your email for PeakSift"


def test_every_sentence_has_a_french_entry_and_every_entry_is_used():
    templates, problems = collect()
    assert problems == []  # e.g. an f-string detail, whose words cannot be looked up
    assert len(templates) > 500
    assert check(MESSAGES, templates) == []


def test_the_catalog_check_catches_mistakes():
    templates = {"Hello {name}", "Gone"}
    catalog = {
        "Hello {name}": "Bonjour {nom}",
        "Unused": "Inutilisé",
        "Gone": "Gone",
    }
    problems = check(catalog, templates)
    assert "placeholders differ: 'Hello {name}'" in problems
    assert "unused: 'Unused'" in problems
    assert "still in English: 'Gone'" in problems
    assert check({"A": "L'image"}, {"A"}) == ['straight apostrophe: "L\'image"']
    assert check({"A": "Pourquoi ?"}, {"A"})[0].startswith("needs a no-break space")
    assert check({"A": "Pourquoi\u00a0?"}, {"A"}) == []
    assert placeholders("{n} of {total}") == {"n", "total"}


def test_every_sentence_has_an_arabic_entry_and_every_count_six_forms():
    from app.i18n import ar

    templates, _ = collect()
    assert check_arabic(ar.MESSAGES, ar.PLURALS, templates, collect_plural_pairs()) == []


def test_arabic_counts_take_their_six_forms():
    from app.i18n import ar

    assert [ar.form(n) for n in (0, 1, 2, 3, 10, 11, 99, 100, 102, 103, 1.5)] == [
        "zero",
        "one",
        "two",
        "few",
        "few",
        "many",
        "many",
        "other",
        "other",
        "few",
        "other",
    ]
    one, other = "{n} moment ready to review", "{n} moments ready to review"
    texts = [trn_for("ar", n, one, other) for n in (1, 2, 5, 11)]
    assert len(set(texts)) == 4  # four different forms
    assert all(any("\u0600" <= c <= "\u06ff" for c in text) for text in texts)


def test_the_arabic_check_catches_mistakes():
    pairs = {("{n} file", "{n} files")}
    problems = check_arabic(
        {"Hello {name}": "مرحبا", "Why?": "لماذا?"},
        {"{n} files": {"one": "ملف واحد"}},
        {"Hello {name}", "Why?", "{n} file", "{n} files"},
        pairs,
    )
    assert "placeholders differ: 'Hello {name}'" in problems
    assert "Latin punctuation (use ؟ ؛): 'Why?'" in problems
    assert "plural forms: '{n} files'" in problems

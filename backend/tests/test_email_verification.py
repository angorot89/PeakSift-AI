"""Confirming the email address: a link after sign-up (and on request) that works once, on any
device, never logs its secret, and is never required to use PeakSift."""

import logging
import re
from datetime import UTC, datetime, timedelta

from sqlalchemy import select

from app.models import EmailVerificationToken
from tests.test_media_deletion import sign_up
from tests.test_password_reset import outbox, sent  # noqa: F401 (fixture)

LINK = re.compile(r"https://app\.example\.com/verify-email#token=([A-Za-z0-9_-]+)")


def secret_in(message) -> str:
    match = LINK.search(message.get_payload(decode=True).decode())
    assert match, "the email holds the confirmation link"
    return match.group(1)


def verified(client) -> bool:
    return client.get("/auth/me").json()["email_verified"]


def test_without_email_nothing_is_sent_and_the_app_still_works(client, db_session):
    sign_up(client, "plain@example.com")
    assert verified(client) is False
    assert db_session.scalar(select(EmailVerificationToken)) is None
    assert client.post("/auth/verify-email/resend").status_code == 503
    assert client.get("/auth/me").status_code == 200  # confirming is never required


def test_sign_up_sends_a_link_that_confirms_the_address_once(client, db_session, outbox):  # noqa: F811
    sign_up(client, "new@example.com")
    [message] = sent(outbox)
    assert message["To"] == "new@example.com"
    assert message["Subject"] == "Confirm your email for PeakSift"
    secret = secret_in(message)
    assert db_session.scalar(select(EmailVerificationToken)).token_hash != secret
    assert verified(client) is False

    client.cookies.clear()  # the link works without being signed in (another device)
    assert client.post("/auth/verify-email", json={"token": secret}).status_code == 204
    again = client.post("/auth/verify-email", json={"token": secret})
    assert again.status_code == 400 and "invalid or has expired" in again.json()["detail"]

    login = {"email": "new@example.com", "password": "correct horse battery"}
    assert client.post("/auth/login", json=login).status_code == 200
    assert verified(client) is True
    assert client.post("/auth/verify-email/resend").status_code == 409


def test_sending_again_replaces_the_earlier_link(client, db_session, outbox):  # noqa: F811
    sign_up(client, "new@example.com")
    assert client.post("/auth/verify-email/resend").status_code == 202
    first, second = (secret_in(m) for m in sent(outbox))
    assert client.post("/auth/verify-email", json={"token": first}).status_code == 400
    assert client.post("/auth/verify-email", json={"token": second}).status_code == 204
    assert verified(client) is True


def test_an_expired_link_is_refused(client, db_session, outbox):  # noqa: F811
    sign_up(client, "new@example.com")
    secret = secret_in(sent(outbox)[0])
    token = db_session.scalar(select(EmailVerificationToken))
    token.expires_at = datetime.now(UTC) - timedelta(seconds=1)
    db_session.commit()
    assert client.post("/auth/verify-email", json={"token": secret}).status_code == 400
    assert client.post("/auth/verify-email", json={"token": "short"}).status_code == 422
    assert verified(client) is False


def test_resending_needs_a_signed_in_creator(client, outbox):  # noqa: F811
    assert client.post("/auth/verify-email/resend").status_code == 401


def test_the_secret_never_reaches_the_logs(client, db_session, outbox, caplog):  # noqa: F811
    caplog.set_level(logging.DEBUG)
    sign_up(client, "new@example.com")
    secret = secret_in(sent(outbox)[0])
    client.post("/auth/verify-email", json={"token": secret})
    assert secret not in caplog.text and "new@example.com" not in caplog.text

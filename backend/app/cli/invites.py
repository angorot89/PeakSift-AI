"""Invite links for invite-only sign-up (``SIGNUP_MODE=invite``).

    python -m app.cli.invites create EMAIL [--send]   # print the link (and email it with --send)
    python -m app.cli.invites list                    # invites that can still be used
    python -m app.cli.invites revoke EMAIL            # withdraw EMAIL's unused invites

The link is printed once, for the operator to pass on; only a hash of its secret is stored.
"""

import argparse
import sys
from datetime import UTC, datetime

from pydantic import TypeAdapter, ValidationError
from sqlalchemy import select

from app.core.config import get_settings
from app.core.database import SessionLocal
from app.models import SignupInvite
from app.schemas.user import NormalizedEmail
from app.services import signup_invites

_EMAIL = TypeAdapter(NormalizedEmail)


def _email(text: str) -> str:
    try:
        return _EMAIL.validate_python(text)
    except ValidationError:
        raise argparse.ArgumentTypeError("not a valid email address") from None


def _until(moment: datetime) -> str:
    return f"{moment.astimezone(UTC):%Y-%m-%d %H:%M} UTC"


def main(argv: list[str] | None = None) -> int:
    parser = argparse.ArgumentParser(
        prog="python -m app.cli.invites", description=__doc__.split("\n\n")[0]
    )
    commands = parser.add_subparsers(dest="command", required=True)
    create = commands.add_parser("create", help="make an invite link for one email address")
    create.add_argument("email", type=_email)
    create.add_argument("--send", action="store_true", help="also email it (needs MAIL_BACKEND)")
    commands.add_parser("list", help="invites that can still be used")
    revoke = commands.add_parser("revoke", help="withdraw an address's unused invites")
    revoke.add_argument("email", type=_email)
    args = parser.parse_args(argv)

    settings = get_settings()
    with SessionLocal() as db:
        if args.command == "create":
            made = signup_invites.create(db, settings, args.email)
            print(f"Invite for {made.invite.email}, valid until {_until(made.invite.expires_at)}:")
            print(made.link)
            if settings.signup_mode != "invite":
                print(f"Note: SIGNUP_MODE is {settings.signup_mode}, not invite.")
            if args.send:
                if not settings.mail_enabled:
                    print("Not emailed: MAIL_BACKEND is disabled.")
                    return 1
                if not signup_invites.send(settings, made.invite.email, made.link):
                    print("Not emailed: the mail server refused or could not be reached.")
                    return 1
                print("Emailed.")
            return 0
        if args.command == "list":
            now = datetime.now(UTC)
            invites = db.scalars(
                select(SignupInvite)
                .where(
                    SignupInvite.used_at.is_(None),
                    SignupInvite.revoked_at.is_(None),
                    SignupInvite.expires_at > now,
                )
                .order_by(SignupInvite.created_at)
            ).all()
            for invite in invites:
                print(f"{invite.email}  until {_until(invite.expires_at)}")
            print(f"{len(invites)} open invite(s)")
            return 0
        count = signup_invites.revoke(db, args.email)
        print(f"Withdrew {count} invite(s) for {args.email}")
        return 0


if __name__ == "__main__":
    sys.exit(main())

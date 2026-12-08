"""Operator commands for creators' accounts.

    python -m app.cli.accounts list [--suspended] [--limit N]   # newest first
    python -m app.cli.accounts show EMAIL                        # one account's facts
    python -m app.cli.accounts suspend EMAIL                     # end sessions, refuse sign-in
    python -m app.cli.accounts unsuspend EMAIL
    python -m app.cli.accounts delete EMAIL --confirm EMAIL      # everything, as in Settings

Prints addresses, dates, counts and sizes only, never passwords, tokens or storage keys. Deleting
is the same as the creator's own "Delete your account" and cannot be undone; ``--confirm`` must
repeat the address.
"""

import argparse
import sys
from datetime import UTC, datetime

from pydantic import TypeAdapter, ValidationError
from sqlalchemy import func, select

from app.core.config import get_settings
from app.core.database import SessionLocal
from app.models import Project, PublishingConnection, User
from app.schemas.user import NormalizedEmail
from app.services import account, storage_allowance
from app.services.storage import media_storage

_EMAIL = TypeAdapter(NormalizedEmail)


def _email(text: str) -> str:
    try:
        return _EMAIL.validate_python(text)
    except ValidationError:
        raise argparse.ArgumentTypeError("not a valid email address") from None


def _day(moment: datetime) -> str:
    return f"{moment.astimezone(UTC):%Y-%m-%d}"


def _status(user: User) -> str:
    return f"suspended since {_day(user.suspended_at)}" if user.suspended_at else "active"


def main(argv: list[str] | None = None) -> int:
    parser = argparse.ArgumentParser(
        prog="python -m app.cli.accounts", description=__doc__.split("\n\n")[0]
    )
    commands = parser.add_subparsers(dest="command", required=True)
    listing = commands.add_parser("list", help="accounts, newest first")
    listing.add_argument("--suspended", action="store_true", help="only suspended accounts")
    listing.add_argument("--limit", type=int, default=50)
    for name, text in (
        ("show", "one account's facts"),
        ("suspend", "end every session and refuse sign-in"),
        ("unsuspend", "lift a suspension"),
        ("delete", "delete the account and everything in it"),
    ):
        command = commands.add_parser(name, help=text)
        command.add_argument("email", type=_email)
    commands.choices["delete"].add_argument("--confirm", type=_email, required=True)
    args = parser.parse_args(argv)

    settings = get_settings()
    with SessionLocal() as db:
        if args.command == "list":
            query = select(User).order_by(User.created_at.desc()).limit(max(args.limit, 1))
            if args.suspended:
                query = query.where(User.suspended_at.is_not(None))
            users = db.scalars(query).all()
            for user in users:
                used = storage_allowance.usage(db, user.id, settings).used_bytes
                print(
                    f"{user.email}  joined {_day(user.created_at)}  "
                    f"{storage_allowance.size_label(used)}  {_status(user)}"
                )
            print(f"{len(users)} account(s) shown")
            return 0

        user = db.scalar(select(User).where(User.email == args.email))
        if user is None:
            print("No account with that address.")
            return 1
        if args.command == "show":
            projects = db.scalar(select(func.count()).where(Project.user_id == user.id))
            platforms = db.scalars(
                select(PublishingConnection.provider).where(PublishingConnection.user_id == user.id)
            ).all()
            used = storage_allowance.usage(db, user.id, settings)
            limit = storage_allowance.size_label(used.limit_bytes) if used.limit_bytes else "none"
            print(f"Account: {user.email}")
            print(f"Joined: {_day(user.created_at)}")
            print(f"Email confirmed: {'yes' if user.email_verified else 'no'}")
            print(f"Status: {_status(user)}")
            print(f"Projects: {projects}")
            print(f"Storage: {storage_allowance.size_label(used.used_bytes)} (limit {limit})")
            print(f"Connected platforms: {', '.join(sorted(platforms)) or 'none'}")
            return 0
        if args.command == "suspend":
            done = account.suspend(db, user)
            print("Suspended; every session ended." if done else "Already suspended.")
            return 0
        if args.command == "unsuspend":
            done = account.unsuspend(db, user)
            print("Suspension lifted." if done else "It was not suspended.")
            return 0
        if args.confirm != args.email:
            print("--confirm must repeat the address. Nothing was deleted.")
            return 1
        result = account.delete_account(db, media_storage(settings), settings, user)
        print(
            f"Deleted: {result.files_deleted} file(s) removed, {result.files_failed} left for "
            "cleanup."
        )
        return 0


if __name__ == "__main__":
    sys.exit(main())

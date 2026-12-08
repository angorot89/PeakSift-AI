"""The operator's report: is PeakSift working, and does anything need a person?

    python -m app.cli.report                # the last 24 hours
    python -m app.cli.report --hours 168    # the last week
    python -m app.cli.report --send         # also email it to OPS_REPORT_EMAIL

Prints accounts, finished / failed / stuck work by kind, overdue scheduled posts, storage, the
worker health checks and the newest backup's age, then what needs attention. Counts, sizes and
ages only: never addresses, ids, file names or errors. Exit status is 1 when something needs
attention, so it can run from cron or a monitor.
"""

import argparse
import sys

from app.core.config import get_settings
from app.core.database import SessionLocal
from app.services import ops_report
from app.services.mail import MailFailed, MailUnavailable


def main(argv: list[str] | None = None) -> int:
    parser = argparse.ArgumentParser(
        prog="python -m app.cli.report", description=__doc__.split("\n\n")[0]
    )
    parser.add_argument(
        "--hours",
        type=int,
        default=24,
        choices=range(1, 24 * 31 + 1),
        metavar="HOURS",
        help="how far back to look (1 to 744, default 24)",
    )
    parser.add_argument("--send", action="store_true", help="email it to OPS_REPORT_EMAIL")
    args = parser.parse_args(argv)  # fmt: skip

    settings = get_settings()
    with SessionLocal() as db:
        report = ops_report.collect(db, settings, hours=args.hours)
    print(ops_report.render(report), end="")
    if args.send:
        try:
            ops_report.send(report, settings)
        except MailUnavailable:
            print("Not sent: set OPS_REPORT_EMAIL and an email provider (MAIL_BACKEND).")
            return 2
        except MailFailed:
            print("Not sent: the email server did not accept it.")
            return 2
        print("Sent.")
    return 1 if report.attention else 0


if __name__ == "__main__":
    sys.exit(main())

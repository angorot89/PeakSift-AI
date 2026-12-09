"""Stored sentences shown in the reader's language.

A job's failure message is stored in English (workers and stored rows have no reader). When it
is one of PeakSift's fixed sentences (marked in the code), a response shows it in the request's
language; anything else is shown as stored.
"""

from typing import Annotated

from pydantic import AfterValidator

from app.core.i18n import translate


def _translated(text: str | None) -> str | None:
    return translate(text) if text else text


ShownMessage = Annotated[str | None, AfterValidator(_translated)]

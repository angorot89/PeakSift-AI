"""The language of the server's own words (see docs/interface-languages.md).

A request's language comes from its ``Accept-Language`` header, which the frontend sets to the
creator's interface language; only languages with a catalog are chosen (``en``, ``fr``, ``ar``), and
anything else is English. Work without a request (emails, background jobs) names the language
explicitly: ``tr_for(user.interface_language, ...)`` or ``with using_language(...)``.

English is the source: a template is an English sentence, ``{name}`` marks a value, and a
catalog (``app/i18n/<language>.py``) maps it to the same sentence in that language. A template
with no entry is shown in English. Only the words change — never keys, enums or data — and the
values put into a sentence follow the same rules as the English ones (no paths, storage keys,
submitted values, keys or task ids).
"""

import contextvars
from collections.abc import Iterator
from contextlib import contextmanager

from starlette.types import ASGIApp, Receive, Scope, Send

from app.i18n import ar, fr

DEFAULT_LANGUAGE = "en"
CATALOGS: dict[str, dict[str, str]] = {"fr": fr.MESSAGES, "ar": ar.MESSAGES}
SUPPORTED = frozenset({DEFAULT_LANGUAGE, *CATALOGS})

_language: contextvars.ContextVar[str] = contextvars.ContextVar(
    "language", default=DEFAULT_LANGUAGE
)


def negotiate(header: str | None) -> str:
    """The supported language the client prefers most (``fr-MA`` counts as ``fr``)."""
    best, best_q = DEFAULT_LANGUAGE, 0.0
    for part in (header or "").split(",")[:20]:
        tag, _, params = part.strip().partition(";")
        language = tag.strip().lower().split("-", 1)[0]
        q = 1.0
        for param in params.split(";"):
            name, _, value = param.strip().partition("=")
            if name.strip().lower() == "q":
                try:
                    q = float(value)
                except ValueError:
                    q = 0.0
        if not 0.0 < q <= 1.0 or language not in SUPPORTED:
            continue
        # Higher q wins; on a tie the earlier entry (the client's own order) keeps its place.
        if q > best_q:
            best, best_q = language, q
    return best


def current_language() -> str:
    return _language.get()


def normalize(language: str | None) -> str:
    """A stored preference as a supported language (``ar`` has no catalog yet: English)."""
    return language if language in SUPPORTED else DEFAULT_LANGUAGE


@contextmanager
def using_language(language: str | None) -> Iterator[None]:
    token = _language.set(normalize(language))
    try:
        yield
    finally:
        _language.reset(token)


def tr_for(language: str | None, template: str, /, **values: object) -> str:
    """``template`` in ``language``, with ``values`` put in."""
    text = CATALOGS.get(normalize(language), {}).get(template, template)
    return text.format(**values) if values else text


def tr(template: str, /, **values: object) -> str:
    """``template`` in the current request's language, with ``values`` put in."""
    return tr_for(current_language(), template, **values)


def plural_for(language: str | None, count: float) -> bool:
    """Whether ``count`` takes the plural form (French: from 2; English: anything but 1)."""
    if normalize(language) == "fr":
        return abs(count) >= 2
    return count != 1


def trn_for(language: str | None, count: float, one: str, other: str, /, **values: object) -> str:
    """The singular or plural template for ``count`` in ``language`` (``{n}`` is the count).

    Arabic has six forms: the pair is catalogued once, under its plural template, in
    ``app.i18n.ar.PLURALS``.
    """
    if normalize(language) == "ar" and (forms := ar.PLURALS.get(other)):
        return forms[ar.form(count)].format(n=count, **values)
    template = other if plural_for(language, count) else one
    return tr_for(language, template, n=count, **values)


def trn(count: float, one: str, other: str, /, **values: object) -> str:
    """``trn_for`` in the current request's language."""
    return trn_for(current_language(), count, one, other, **values)


def translate(text: str) -> str:
    """A finished English sentence (an error detail) in the current language, if catalogued."""
    return CATALOGS.get(current_language(), {}).get(text, text)


def marked(template: str) -> str:
    """Marks an English sentence kept as a constant and translated where it is shown.

    Module-level constants are evaluated once, before any request, so they cannot call
    :func:`tr`; the error handler (or the code showing them) translates them instead. The
    marker lets the completeness test find them.
    """
    return template


class LanguageMiddleware:
    """Sets the request's language from ``Accept-Language`` for everything inside it."""

    def __init__(self, app: ASGIApp) -> None:
        self.app = app

    async def __call__(self, scope: Scope, receive: Receive, send: Send) -> None:
        if scope["type"] not in ("http", "websocket"):
            await self.app(scope, receive, send)
            return
        header = None
        for name, value in scope.get("headers", ()):
            if name == b"accept-language":
                header = value.decode("latin-1")
                break
        token = _language.set(negotiate(header))
        try:
            await self.app(scope, receive, send)
        finally:
            _language.reset(token)

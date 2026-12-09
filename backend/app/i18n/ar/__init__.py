"""Arabic for the server's own words: Modern Standard Arabic, never Darija.

``MESSAGES`` maps an English template to Arabic, like ``app/i18n/fr.py``. Arabic counts have six
forms (CLDR: zero, one, two, few 3–10, many 11–99, other), so a ``trn`` pair is catalogued once in
``PLURALS``, keyed by its English plural template, with every form written out (``{n}`` is the
count). Digits stay Western (0–9), as in Morocco; punctuation is Arabic (، ؛ ؟). Glossary:
docs/interface-languages.md. Checked by tests/test_server_language.py.
"""

from app.i18n.ar import answers, errors_editing, errors_media

MESSAGES: dict[str, str] = {**errors_editing.MESSAGES, **errors_media.MESSAGES, **answers.MESSAGES}

PLURALS: dict[str, dict[str, str]] = {
    **errors_editing.PLURALS,
    **errors_media.PLURALS,
    **answers.PLURALS,
}

FORMS = ("zero", "one", "two", "few", "many", "other")


def form(count: float) -> str:
    """The CLDR Arabic plural form of ``count``."""
    if count != int(count):
        return "other"
    n = abs(int(count))
    if n == 0:
        return "zero"
    if n == 1:
        return "one"
    if n == 2:
        return "two"
    tail = n % 100
    if 3 <= tail <= 10:
        return "few"
    if 11 <= tail <= 99:
        return "many"
    return "other"

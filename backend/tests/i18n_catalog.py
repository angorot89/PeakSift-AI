"""Finds the server's creator-facing English sentences in the source and checks a catalog.

Collected (by reading the code, not running it):

- every literal template given to ``tr``, ``tr_for``, ``trn``, ``trn_for`` and ``marked``
  (``app/core/i18n.py``), anywhere in ``app/``;
- every literal ``detail=`` in ``app/api`` (and module-level string constants passed as
  ``detail=``, and the ``msg`` of literal list details), which the error handler translates.

An f-string ``detail=`` is a problem: its words cannot be looked up. Run as a script
(``python -m tests.i18n_catalog``) to print the problems without the test database.
"""

import ast
import re
import string
from pathlib import Path

APP = Path(__file__).resolve().parents[1] / "app"

# Template position(s) of each marker function.
_TEMPLATE_ARGS = {"tr": (0,), "marked": (0,), "tr_for": (1,), "trn": (1, 2), "trn_for": (2, 3)}

# French entries that are the same words in both languages (names, borrowed words).
SAME_IN_FRENCH = frozenset({"Architecture", "Café", "Campus", "{n} minute", "{n} minutes"})


def _name(func: ast.expr) -> str | None:
    if isinstance(func, ast.Name):
        return func.id
    if isinstance(func, ast.Attribute):
        return func.attr
    return None


def _literal(node: ast.expr) -> str | None:
    return node.value if isinstance(node, ast.Constant) and isinstance(node.value, str) else None


def _module_constants(tree: ast.Module) -> dict[str, str]:
    constants: dict[str, str] = {}
    for node in tree.body:
        if isinstance(node, ast.Assign | ast.AnnAssign) and node.value is not None:
            targets = node.targets if isinstance(node, ast.Assign) else [node.target]
            value = node.value
            if isinstance(value, ast.Call) and _name(value.func) == "marked" and value.args:
                value = value.args[0]
            text = _literal(value)
            if text is not None:
                for target in targets:
                    if isinstance(target, ast.Name):
                        constants[target.id] = text
    return constants


def collect(root: Path = APP) -> tuple[set[str], list[str]]:
    """(templates found, problems) for every module under ``root``."""
    templates: set[str] = set()
    problems: list[str] = []
    for path in sorted(root.rglob("*.py")):
        found, trouble = collect_file(path)
        templates |= found
        problems += trouble
    return templates, problems


def collect_plural_pairs(root: Path = APP) -> set[tuple[str, str]]:
    """Every literal ``(one, other)`` pair given to ``trn`` / ``trn_for`` under ``root``."""
    pairs: set[tuple[str, str]] = set()
    for path in sorted(root.rglob("*.py")):
        for node in ast.walk(ast.parse(path.read_text(encoding="utf-8"))):
            if not isinstance(node, ast.Call):
                continue
            positions = {"trn": (1, 2), "trn_for": (2, 3)}.get(_name(node.func) or "")
            if positions and positions[1] < len(node.args):
                one, other = (_literal(node.args[i]) for i in positions)
                if one is not None and other is not None:
                    pairs.add((one, other))
    return pairs


def collect_file(path: Path) -> tuple[set[str], list[str]]:
    """(templates found, problems) for one module of ``app/``."""
    templates: set[str] = set()
    problems: list[str] = []
    tree = ast.parse(path.read_text(encoding="utf-8"))
    relative = path.relative_to(APP.parent)
    in_api = path.is_relative_to(APP / "api")
    constants = _module_constants(tree) if in_api else {}
    for node in ast.walk(tree):
        if not isinstance(node, ast.Call):
            continue
        for position in _TEMPLATE_ARGS.get(_name(node.func) or "", ()):
            if position < len(node.args):
                argument = node.args[position]
                if (text := _literal(argument)) is not None:
                    templates.add(text)
                elif isinstance(argument, ast.JoinedStr):
                    problems.append(f"{relative}:{node.lineno}: f-string template")
        if not in_api:
            continue
        for keyword in node.keywords:
            if keyword.arg == "detail":
                found, trouble = _detail_templates(keyword.value, constants)
                templates |= found
                problems += [f"{relative}:{node.lineno}: {problem}" for problem in trouble]
    return templates, problems


def _detail_templates(value: ast.expr, constants: dict[str, str]) -> tuple[set[str], list[str]]:
    """The sentences of a ``detail=`` value an API module writes."""
    if (text := _literal(value)) is not None:
        return {text}, []
    if isinstance(value, ast.Name) and value.id in constants:
        return {constants[value.id]}, []
    if isinstance(value, ast.JoinedStr):
        return set(), ["f-string detail"]
    found: set[str] = set()
    if isinstance(value, ast.List):  # [{"type": …, "loc": …, "msg": "…"}]
        for item in value.elts:
            if isinstance(item, ast.Dict):
                for key, entry in zip(item.keys, item.values, strict=True):
                    if key is not None and _literal(key) == "msg" and _literal(entry) is not None:
                        found.add(_literal(entry) or "")
    return found, []


def placeholders(text: str) -> set[str]:
    return {field for _, field, _, _ in string.Formatter().parse(text) if field is not None}


_STRAIGHT_APOSTROPHE = re.compile(r"[A-Za-zÀ-ÿ]'[A-Za-zÀ-ÿ]")
_MISSING_NBSP = re.compile(r"[^\u00a0][?!:;](\s|$)")


def check(catalog: dict[str, str], templates: set[str]) -> list[str]:
    """Every problem with ``catalog`` (a French one) for the ``templates`` found in the code."""
    problems = [f"missing: {t!r}" for t in sorted(templates - catalog.keys())]
    problems += [f"unused: {t!r}" for t in sorted(catalog.keys() - templates)]
    for english, french in sorted(catalog.items()):
        if not french.strip():
            problems.append(f"empty: {english!r}")
        if placeholders(english) != placeholders(french):
            problems.append(f"placeholders differ: {english!r}")
        if french == english and english not in SAME_IN_FRENCH:
            problems.append(f"still in English: {english!r}")
        if _STRAIGHT_APOSTROPHE.search(french):
            problems.append(f"straight apostrophe: {french!r}")
        if _MISSING_NBSP.search(french):
            problems.append(f"needs a no-break space before ?!:; : {french!r}")
    return problems


_ARABIC_LETTER = re.compile(r"[\u0600-\u06FF]")
# Entries that are only values and punctuation, or names kept in Latin script.
ARABIC_WITHOUT_LETTERS: frozenset[str] = frozenset()


def check_arabic(
    messages: dict[str, str],
    plurals: dict[str, dict[str, str]],
    templates: set[str],
    pairs: set[tuple[str, str]],
) -> list[str]:
    """Every problem with the Arabic catalog: each template outside a plural pair has an entry,
    each pair has its six forms (keyed by the English plural), placeholders match, the text is
    Arabic, and the punctuation is Arabic."""
    forms = ("zero", "one", "two", "few", "many", "other")
    in_pairs = {template for pair in pairs for template in pair}
    others = {other for _, other in pairs}
    singles = {template for template in templates if template not in in_pairs}
    problems = [f"missing: {t!r}" for t in sorted(singles - messages.keys())]
    problems += [f"unused: {t!r}" for t in sorted(messages.keys() - templates)]
    problems += [f"missing plural: {t!r}" for t in sorted(others - plurals.keys())]
    problems += [f"unused plural: {t!r}" for t in sorted(plurals.keys() - others)]
    texts = [(english, arabic) for english, arabic in messages.items()]
    for english, written in plurals.items():
        if sorted(written) != sorted(forms):
            problems.append(f"plural forms: {english!r}")
        texts += [(english, text) for text in written.values()]
    for english, arabic in texts:
        if not arabic.strip():
            problems.append(f"empty: {english!r}")
        # A form may leave the count out ("ثانيتان" for 2), never another value.
        if placeholders(arabic) - placeholders(english) or (
            placeholders(english) - {"n", "n:g"} - placeholders(arabic)
        ):
            problems.append(f"placeholders differ: {english!r}")
        if not _ARABIC_LETTER.search(arabic) and english not in ARABIC_WITHOUT_LETTERS:
            problems.append(f"not Arabic: {english!r}")
        if re.search(r"[?;]", arabic):
            problems.append(f"Latin punctuation (use ؟ ؛): {english!r}")
    return problems


if __name__ == "__main__":
    import sys

    from app.i18n.fr import MESSAGES

    found, source_problems = collect()
    problems = source_problems + check(MESSAGES, found)
    # Optional paths (e.g. app/api/auth.py app/services/copilot): only what is missing there.
    if sys.argv[1:]:
        mine: set[str] = set()
        for name in sys.argv[1:]:
            target = APP.parent / name
            files = [target] if target.is_file() else sorted(target.rglob("*.py"))
            for file in files:
                part, _ = collect_file(file)
                mine |= part
        wanted = {f"missing: {t!r}" for t in mine}
        problems = [p for p in problems if not p.startswith("missing: ") or p in wanted]
    for problem in problems:
        print(problem)
    print(f"{len(found)} templates, {len(MESSAGES)} French entries")

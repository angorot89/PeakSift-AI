"""Caption corrections: the creator fixes a word the recognizer got wrong.

An edit's ``corrections`` section names words of one **completed word timing track of this clip**
(their positions ``i``, like Censor) and the creator's own text for each. Only the captions
change: the transcript and the word timing stay exactly as recognized, and times always come from
the track (re-checked at the API and at render, never sent by the editor). A correction is the
creator's words, never a model's; it reaches the subtitle file only through the same escaping as
every caption (``escape_ass_text``).

Each corrected word replaces one matching word in the captions — the nearest in time, as Censor
masks — in word-synced and phrase captions alike. The section appears in the snapshot only when
used, so every earlier edit keeps its fingerprint.
"""

import math
import re
import unicodedata
import uuid
from collections.abc import Iterable, Sequence
from dataclasses import dataclass
from typing import Any

from app.core.i18n import tr
from app.services.clip_edit.censor import MASK_SEARCH_SECONDS, fold

CORRECTIONS_VERSION = "corrections_v1"
MAX_CORRECTIONS = 300
MAX_TEXT_CHARS = 40
_SPACES = re.compile(r"(\s+)")


def clean_text(value: Any) -> str:
    """A correction's text: whitespace collapsed, 1–40 characters, no control characters."""
    if not isinstance(value, str):
        raise ValueError(tr("A correction must be text"))
    text = " ".join(value.split())
    if not text:
        raise ValueError(tr("A correction cannot be empty"))
    if len(text) > MAX_TEXT_CHARS:
        raise ValueError(tr("A correction has at most {n} characters", n=MAX_TEXT_CHARS))
    if any(unicodedata.category(ch) == "Cc" for ch in text):
        raise ValueError(tr("A correction cannot contain control characters"))
    return text


@dataclass(frozen=True)
class CorrectionsConfig:
    track_id: str
    words: tuple[tuple[int, str], ...]  # (position, text), sorted by position

    @classmethod
    def create(cls, value: Any) -> "CorrectionsConfig | None":
        """Validate (ValueError otherwise) and normalize; None when nothing is corrected."""
        if value is None:
            return None
        if isinstance(value, CorrectionsConfig):
            return value
        if not isinstance(value, dict):
            raise ValueError(tr("Corrections must be an object"))
        items = value.get("words")
        if not items:
            return None
        if not isinstance(items, list | tuple):
            raise ValueError(tr("Corrections must list words"))
        if len(items) > MAX_CORRECTIONS:
            raise ValueError(tr("A Short can correct at most {n} words", n=MAX_CORRECTIONS))
        try:
            track = str(uuid.UUID(str(value.get("track_id"))))
        except ValueError:
            raise ValueError(tr("Corrections need a word timing track")) from None
        words: dict[int, str] = {}
        for item in items:
            if not isinstance(item, dict):
                raise ValueError(tr("Each correction is a word and its text"))
            index = item.get("i")
            if isinstance(index, bool) or not isinstance(index, int) or index < 0:
                raise ValueError(tr("A corrected word must be a position in the word timing"))
            words[index] = clean_text(item.get("text"))
        return cls(track, tuple(sorted(words.items())))

    @classmethod
    def from_snapshot(cls, snapshot: dict[str, Any] | None) -> "CorrectionsConfig | None":
        if snapshot is None:
            return None
        if not isinstance(snapshot, dict) or snapshot.get("version") != CORRECTIONS_VERSION:
            raise ValueError(tr("Unsupported corrections version"))
        return cls.create(snapshot)

    def snapshot(self) -> dict[str, Any]:
        return {
            "version": CORRECTIONS_VERSION,
            "track_id": self.track_id,
            "words": [{"i": i, "text": text} for i, text in self.words],
        }

    @property
    def positions(self) -> list[int]:
        return [i for i, _ in self.words]


@dataclass(frozen=True)
class CorrectedWord:
    """A corrected word as recognized (clip-local seconds) and the creator's text for it."""

    index: int
    start: float
    end: float
    text: str
    replacement: str


def check_corrections(
    rows: Iterable[tuple[int, float, float, str]],
    corrections: CorrectionsConfig,
    clip_seconds: float,
    tolerance: float,
) -> list[CorrectedWord]:
    """The corrected words from the track's ``(index, start, end, text)`` rows, re-checked:
    every named word must exist with a real interval inside the clip (ValueError otherwise)."""
    wanted = dict(corrections.words)
    found: dict[int, CorrectedWord] = {}
    for index, start, end, text in rows:
        if index not in wanted:
            continue
        start, end = float(start), float(end)
        if not (math.isfinite(start) and math.isfinite(end)) or start < 0 or end <= start:
            raise ValueError(tr("A corrected word has no valid timing"))
        if end > clip_seconds + tolerance:
            raise ValueError(tr("A corrected word ends after the clip"))
        found[index] = CorrectedWord(index, start, min(end, clip_seconds), str(text), wanted[index])
    if len(found) != len(wanted):
        raise ValueError(tr("A corrected word is not in this clip's word timing"))
    return [found[i] for i, _ in corrections.words]


def correct_texts(
    spans: Sequence[tuple[float, float, str]], words: Sequence[CorrectedWord]
) -> list[str]:
    """The texts of timed captions with each corrected word replaced by the creator's text.

    Each correction replaces one matching word — the nearest in time, within the same distance
    Censor searches — so phrase captions (approximate timing) are corrected too. A word already
    replaced is never replaced again."""
    tokens = [_SPACES.split(text) for _, _, text in spans]  # words at even positions
    done: set[tuple[int, int]] = set()
    for word in words:
        target = fold(word.text)
        if not target:
            continue
        best: tuple[float, int, int] | None = None
        for index, (start, end, _) in enumerate(spans):
            distance = max(0.0, start - word.end, word.start - end)
            if distance > MASK_SEARCH_SECONDS:
                continue
            for position in range(0, len(tokens[index]), 2):
                if (index, position) in done:
                    continue
                if fold(tokens[index][position]) == target:
                    if best is None or distance < best[0]:
                        best = (distance, index, position)
                    break
        if best is not None:
            _, index, position = best
            tokens[index][position] = _keep_punctuation(tokens[index][position], word.replacement)
            done.add((index, position))
    return ["".join(parts) for parts in tokens]


def _keep_punctuation(token: str, replacement: str) -> str:
    """``friends,`` corrected to ``Fronds`` reads ``Fronds,``: the token's trailing punctuation
    stays unless the creator typed their own."""
    trail = len(token) - len(token.rstrip(".,!?;:…،؟"))
    tail = token[len(token) - trail :] if trail else ""
    if tail and replacement.endswith(tail):
        return replacement
    return replacement + tail

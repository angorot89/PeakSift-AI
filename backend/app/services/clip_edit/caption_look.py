"""Caption extras: the caption size, hiding punctuation, and big words the creator picks.

An edit's ``caption_look`` section (dynamic ``caption_v2`` captions only) holds:

- ``size``: ``small`` / ``medium`` / ``large`` — the preset's own size scaled by a fixed factor
  (lines are fitted at that size, so the preview and the render break lines identically);
- ``hide_punctuation``: punctuation at the edges of words is left out of the captions (cues are
  still grouped at sentence and clause ends, so they read the same; apostrophes stay);
- ``big_words``: positions of words in the captions' own word timing track (``track_id``, which
  must be the captions' track) drawn larger — the creator's choice, never picked automatically.

Only the captions change; the transcript and the word timing stay as recognized. The section
appears in the snapshot only when something differs from the defaults, so every earlier edit
keeps its fingerprint.
"""

import uuid
from collections.abc import Iterable
from dataclasses import dataclass, replace
from typing import Any

from app.core.i18n import tr
from app.services.clip_edit.dynamic_cues import WordCue

CAPTION_LOOK_VERSION = "caption_look_v1"
SIZES: dict[str, float] = {"small": 0.85, "medium": 1.0, "large": 1.15}
DEFAULT_SIZE = "medium"
MAX_BIG_WORDS = 60
# Left out at the edges of a word. Apostrophes and hyphens stay (they are part of words).
PUNCTUATION = '.,!?;:…،؛؟¡¿"“”«»„()[]'


@dataclass(frozen=True)
class CaptionLook:
    size: str = DEFAULT_SIZE
    hide_punctuation: bool = False
    track_id: str | None = None
    big_words: tuple[int, ...] = ()

    @classmethod
    def create(cls, value: Any) -> "CaptionLook | None":
        """Validate (ValueError otherwise) and normalize; None when everything is the default."""
        if value is None:
            return None
        if isinstance(value, CaptionLook):
            return value if value != CaptionLook() else None
        if not isinstance(value, dict):
            raise ValueError(tr("The caption look must be an object"))
        size = value.get("size") or DEFAULT_SIZE
        if size not in SIZES:
            raise ValueError(tr("The caption size must be small, medium or large"))
        hide = value.get("hide_punctuation", False)
        if not isinstance(hide, bool):
            raise ValueError(tr("hide_punctuation must be a boolean"))
        items = value.get("big_words") or []
        if not isinstance(items, list | tuple):
            raise ValueError(tr("Big words must be a list of word positions"))
        if len(items) > MAX_BIG_WORDS:
            raise ValueError(tr("A Short can have at most {n} big words", n=MAX_BIG_WORDS))
        positions: set[int] = set()
        for item in items:
            if isinstance(item, bool) or not isinstance(item, int) or item < 0:
                raise ValueError(tr("A big word must be a position in the word timing"))
            positions.add(item)
        track = None
        if positions:
            try:
                track = str(uuid.UUID(str(value.get("track_id"))))
            except ValueError:
                raise ValueError(tr("Big words need a word timing track")) from None
        look = cls(size, hide, track, tuple(sorted(positions)))
        return None if look == CaptionLook() else look

    @classmethod
    def from_snapshot(cls, snapshot: dict[str, Any] | None) -> "CaptionLook | None":
        if snapshot is None:
            return None
        if not isinstance(snapshot, dict) or snapshot.get("version") != CAPTION_LOOK_VERSION:
            raise ValueError(tr("Unsupported caption look version"))
        return cls.create(snapshot)

    def snapshot(self) -> dict[str, Any]:
        out: dict[str, Any] = {
            "version": CAPTION_LOOK_VERSION,
            "size": self.size,
            "hide_punctuation": self.hide_punctuation,
        }
        if self.big_words:
            out["track_id"] = self.track_id
            out["big_words"] = list(self.big_words)
        return out

    @property
    def scale(self) -> float:
        return SIZES[self.size]

    def check_track(self, caption_track_id: str | None) -> None:
        """Big words are words of the captions' own word timing (ValueError otherwise)."""
        if self.big_words and self.track_id != caption_track_id:
            raise ValueError(tr("Big words need word-synced captions from the same word timing"))


def strip_punctuation(text: str) -> str:
    """``wow!`` → ``wow``, ``«hello»`` → ``hello``; a word of punctuation only becomes empty."""
    return text.strip(PUNCTUATION)


def without_punctuation(cues: Iterable[WordCue]) -> list[WordCue]:
    """Cues with punctuation left out at the edges of their words. A word that is only
    punctuation is dropped (its line too, if it was alone there); timing is unchanged."""
    out: list[WordCue] = []
    for cue in cues:
        words, lines = [], []
        for line in cue.line_words():
            first = len(words)
            for word in line:
                text = strip_punctuation(word.text)
                if text:
                    words.append(replace(word, text=text))
            if len(words) > first:
                lines.append(first)
        if words:
            out.append(replace(cue, words=tuple(words), lines=tuple(lines)))
    return out

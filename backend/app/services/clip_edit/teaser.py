"""The hook clip (teaser): a moment of the clip plays first, then the Short.

An edit's ``teaser`` section names one range of the clip (clip-local seconds, 1–5 s) that is
played at the very start of the Short, before the clip itself (as tightened). The teaser is part
of the **Short's timeline**: everything the creator places — the hook, visuals, effects, sound
effects, music, the handle tag — keeps its Short time, so an opening hook naturally sits over the
teaser. Only data that comes from the source is placed for it here: words and phrases (captions),
the framing path and censored ranges appear in the teaser too, at its time.

The teaser plays the clip range as it is (Tighten does not shorten it). Ranges are validated and
rounded, never repaired. The section appears in the snapshot only when used, so every earlier
edit keeps its fingerprint and its exact render.
"""

import math
from collections.abc import Iterable, Sequence
from dataclasses import dataclass
from typing import Any

from app.core.i18n import tr

TEASER_VERSION = "teaser_v1"
DECIMALS = 2
MIN_TEASER_SECONDS = 1.0
MAX_TEASER_SECONDS = 5.0
END_TOLERANCE_SECONDS = 0.05


def _seconds(value: Any) -> float:
    if isinstance(value, bool) or not isinstance(value, int | float) or not math.isfinite(value):
        raise ValueError(tr("The teaser's times must be numbers of seconds"))
    return round(float(value), DECIMALS)


@dataclass(frozen=True)
class TeaserConfig:
    start: float
    end: float

    @classmethod
    def create(cls, value: Any) -> "TeaserConfig | None":
        if value is None:
            return None
        if isinstance(value, TeaserConfig):
            return value
        if not isinstance(value, dict):
            raise ValueError(tr("The teaser must be an object"))
        start, end = _seconds(value.get("start")), _seconds(value.get("end"))
        if start < 0 or end <= start:
            raise ValueError(tr("The teaser must end after it starts, inside the clip"))
        length = end - start
        if not MIN_TEASER_SECONDS - 1e-9 <= length <= MAX_TEASER_SECONDS + 1e-9:
            raise ValueError(
                tr(
                    "A teaser lasts {low:g} to {high:g} seconds",
                    low=MIN_TEASER_SECONDS,
                    high=MAX_TEASER_SECONDS,
                )
            )
        return cls(start, end)

    @classmethod
    def from_snapshot(cls, snapshot: dict[str, Any] | None) -> "TeaserConfig | None":
        if snapshot is None:
            return None
        if not isinstance(snapshot, dict) or snapshot.get("version") != TEASER_VERSION:
            raise ValueError(tr("Unsupported teaser version"))
        return cls.create(snapshot)

    def snapshot(self) -> dict[str, Any]:
        return {"version": TEASER_VERSION, "start": self.start, "end": self.end}

    @property
    def seconds(self) -> float:
        return round(self.end - self.start, DECIMALS)

    def check(self, clip_seconds: float) -> None:
        if self.end > clip_seconds + END_TOLERANCE_SECONDS:
            raise ValueError(tr("The teaser ends after the end of the clip"))


class ShortTimeline:
    """The Short as pieces of the clip, in playing order: the teaser, then what is kept.

    Unlike Tighten alone, a clip moment can appear twice (in the teaser and in its place), so
    source data is *copied* into every piece it falls in."""

    def __init__(self, pieces: Sequence[tuple[float, float]]) -> None:
        self.pieces: list[tuple[float, float, float]] = []  # clip start, clip end, Short start
        cursor = 0.0
        for start, end in pieces:
            if end - start > 1e-6:
                self.pieces.append((start, end, cursor))
                cursor += end - start
        self.duration = cursor

    @classmethod
    def build(cls, clip_seconds: float, cuts: Any, teaser: TeaserConfig) -> "ShortTimeline":
        kept = cuts.kept(clip_seconds) if cuts is not None else [(0.0, clip_seconds)]
        return cls([(teaser.start, min(teaser.end, clip_seconds)), *kept])

    @property
    def kept(self) -> list[tuple[float, float]]:
        """The clip ranges to play, in order (for the tighten step)."""
        return [(start, end) for start, end, _ in self.pieces]

    def spans(self, start: float, end: float) -> list[tuple[float, float]]:
        """Every place a clip-time span appears on the Short's timeline (possibly none)."""
        out: list[tuple[float, float]] = []
        for piece_start, piece_end, offset in self.pieces:
            s, e = max(start, piece_start), min(end, piece_end)
            if e - s > 1e-3:
                out.append((offset + s - piece_start, offset + e - piece_start))
        return out

    def remap_words(self, words: Iterable[Any], make: Any) -> list[Any]:
        """Words on the Short's timeline, a copy for every piece they fall in, in time order."""
        moved = [
            (span, make(word, *span)) for word in words for span in self.spans(word.start, word.end)
        ]
        return [item for _, item in sorted(moved, key=lambda pair: pair[0])]

    def remap_crop_points(self, points: Sequence[Any]) -> list[Any]:
        """The framing path on the Short's timeline: each piece starts with the framing the
        source had there (interpolated), keeps its own keyframes and holds until its end."""
        if not points:
            return []
        cls = type(points[0])

        def at(t: float) -> Any:
            if t <= points[0].timestamp:
                return points[0]
            for before, after in zip(points, points[1:], strict=False):
                if before.timestamp <= t <= after.timestamp:
                    span = after.timestamp - before.timestamp
                    f = 0.0 if span <= 0 else (t - before.timestamp) / span
                    return cls(
                        t,
                        before.center_x + (after.center_x - before.center_x) * f,
                        before.center_y + (after.center_y - before.center_y) * f,
                        before.crop_width,
                        before.crop_height,
                    )
            return points[-1]

        moved: dict[float, Any] = {}
        for start, end, offset in self.pieces:
            moved.setdefault(round(offset, 3), at(start))
            for point in points:
                if start < point.timestamp < end:
                    moved.setdefault(round(offset + point.timestamp - start, 3), point)
            hold = round(offset + (end - start) - 0.001, 3)
            if hold > offset:
                moved.setdefault(hold, at(end))
        return [
            cls(timestamp, point.center_x, point.center_y, point.crop_width, point.crop_height)
            for timestamp, point in sorted(moved.items())
        ]

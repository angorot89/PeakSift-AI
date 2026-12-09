"""The handle tag: the creator's @handle as a small label in a corner of the Short.

One optional label, drawn into the same subtitle file as the captions and the hook, inside the
General Social Safe Area: white bold text on a dark, semi-transparent box, in one of four
corners, for the opening seconds or the whole Short. The handle is the creator's own text —
letters, digits, ``.``, ``_`` and ``-``, at most 30, shown after an ``@`` — and goes through
``escape_ass_text_v2`` like every caption. No platform logo or icon is drawn (trademarks).
The section appears in the snapshot only when used, so earlier edits keep their fingerprints.
"""

import re
from dataclasses import dataclass
from enum import StrEnum
from typing import TYPE_CHECKING, Any

from app.core.i18n import tr

if TYPE_CHECKING:  # config imports this module; the renderers are imported when drawing
    from app.services.clip_edit.safe_area import SafeArea

HANDLE_VERSION = "handle_v1"
MAX_HANDLE_CHARS = 30
OPENING_SECONDS = 3.0
FONT_SIZE = 40
OUTLINE = 10.0  # the box's padding (BorderStyle 3 draws the box from the outline)
FADE_IN_MS, FADE_OUT_MS = 150, 200
_HANDLE = re.compile(r"^[\w.\-]+$")


class HandleCorner(StrEnum):
    TOP_LEFT = "top_left"
    TOP_RIGHT = "top_right"
    BOTTOM_LEFT = "bottom_left"
    BOTTOM_RIGHT = "bottom_right"


class HandleTiming(StrEnum):
    OPENING = "opening"  # the first three seconds
    WHOLE = "whole"  # the whole Short


ALIGNMENT = {  # ASS numpad alignment
    HandleCorner.TOP_LEFT: 7,
    HandleCorner.TOP_RIGHT: 9,
    HandleCorner.BOTTOM_LEFT: 1,
    HandleCorner.BOTTOM_RIGHT: 3,
}


def clean_handle(value: Any) -> str:
    """``@My.Channel`` → ``My.Channel``; refused unless it looks like a handle."""
    if not isinstance(value, str):
        raise ValueError(tr("The handle must be text"))
    handle = value.strip().removeprefix("@").strip()
    if not handle:
        raise ValueError(tr("Type your handle"))
    if len(handle) > MAX_HANDLE_CHARS:
        raise ValueError(tr("A handle has at most {n} characters", n=MAX_HANDLE_CHARS))
    if not _HANDLE.match(handle):
        raise ValueError(tr("A handle has only letters, digits, dots, dashes and underscores"))
    return handle


@dataclass(frozen=True)
class HandleConfig:
    text: str
    corner: HandleCorner
    timing: HandleTiming

    @classmethod
    def create(cls, value: Any) -> "HandleConfig | None":
        if value is None:
            return None
        if isinstance(value, HandleConfig):
            return value
        if not isinstance(value, dict):
            raise ValueError(tr("The handle tag must be an object"))
        try:
            corner = HandleCorner(value.get("corner") or HandleCorner.TOP_LEFT)
            timing = HandleTiming(value.get("timing") or HandleTiming.OPENING)
        except ValueError:
            raise ValueError(tr("Unknown handle tag option")) from None
        return cls(clean_handle(value.get("text")), corner, timing)

    @classmethod
    def from_snapshot(cls, snapshot: dict[str, Any] | None) -> "HandleConfig | None":
        if snapshot is None:
            return None
        if not isinstance(snapshot, dict) or snapshot.get("version") != HANDLE_VERSION:
            raise ValueError(tr("Unsupported handle tag version"))
        return cls.create(snapshot)

    def snapshot(self) -> dict[str, Any]:
        return {
            "version": HANDLE_VERSION,
            "text": self.text,
            "corner": self.corner.value,
            "timing": self.timing.value,
        }

    def seconds(self, short_seconds: float) -> float:
        """How long the tag shows: the opening (never past the end), or the whole Short."""
        if self.timing == HandleTiming.WHOLE:
            return short_seconds
        return min(OPENING_SECONDS, short_seconds)


def handle_ass(
    config: HandleConfig,
    *,
    font_family: str,
    short_seconds: float,
    area: "SafeArea | None" = None,
) -> tuple[str, str]:
    """(Style line, Dialogue line) for the tag, to add to a short's ASS document."""
    from app.services.clip_edit.caption_v2 import ass_time, escape_ass_text_v2
    from app.services.clip_edit.safe_area import GENERAL_SOCIAL

    px = (area or GENERAL_SOCIAL).px()
    pad = round(OUTLINE)  # libass grows the box by the outline: keep it inside the safe area
    style = (
        f"Style: Handle,{font_family},{FONT_SIZE},&H00FFFFFF,&H00FFFFFF,&H59000000,&H59000000,"
        f"-1,0,0,0,100,100,0,0,3,{OUTLINE:g},0,{ALIGNMENT[config.corner]},"
        f"{px['left'] + pad},{px['right'] + pad},"
        f"{(px['top'] if config.corner.value.startswith('top') else px['bottom']) + pad},-1"
    )
    text = escape_ass_text_v2(f"@{config.text}")
    end = config.seconds(short_seconds)
    event = (
        f"Dialogue: 2,{ass_time(0)},{ass_time(end)},Handle,,0,0,0,,"
        f"{{\\fad({FADE_IN_MS},{FADE_OUT_MS})}}{text}"
    )
    return style, event

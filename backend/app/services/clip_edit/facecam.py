"""Facecam layouts: two parts of the source frame, placed in the 9:16 Short.

For streams and gameplay with a camera in a corner, the creator draws two boxes on the source
frame — the **facecam** and the **main** picture (the game, the screen) — and picks a layout:

- ``split``: the facecam fills the top 40 % of the Short, the main picture the bottom 60 %;
- ``facecam``: the main picture fills the Short, the facecam is a small inset near the top.

Boxes are fractions of the display-oriented source frame (x right, y down). Each must lie inside
the frame and have its slot's shape: the editor locks the shape, and the server checks it against
the source's real size at the API and again at render (within 3 %), never stretching or repairing.
The crop and scale are exact (crop, scale to cover the slot, crop the rounding off), and only
module-formatted numbers reach the filtergraph. The ``regions`` section appears in the snapshot
only for these layouts, so every earlier edit keeps its fingerprint.
"""

import math
from dataclasses import dataclass
from typing import Any

from app.core.i18n import marked, tr

FACECAM_VERSION = "facecam_v1"
# The Short's size (config.OUTPUT_WIDTH / OUTPUT_HEIGHT; config imports this module).
OUTPUT_WIDTH, OUTPUT_HEIGHT = 1080, 1920
DECIMALS = 4  # 0.01 % of the frame
MIN_SIZE = 0.05  # a box narrower or shorter than 5 % of the frame shows too little
SHAPE_TOLERANCE = 0.03
SPLIT_FACE_HEIGHT = 768  # 40 % of 1920
INSET_WIDTH, INSET_HEIGHT = 486, 364  # 4:3, 45 % of the width
INSET_TOP = 115  # 6 % of 1920
INSET_BORDER = 6
INSET_BORDER_COLOUR = "0xFFFFFF"

# Each layout's two slots in the Short (width, height in output pixels).
SLOTS: dict[str, dict[str, tuple[int, int]]] = {
    "split": {
        "face": (OUTPUT_WIDTH, SPLIT_FACE_HEIGHT),
        "main": (OUTPUT_WIDTH, OUTPUT_HEIGHT - SPLIT_FACE_HEIGHT),
    },
    "facecam": {
        "face": (INSET_WIDTH, INSET_HEIGHT),
        "main": (OUTPUT_WIDTH, OUTPUT_HEIGHT),
    },
}
FACECAM_LAYOUTS = frozenset(SLOTS)


def _fraction(value: Any) -> float:
    if isinstance(value, bool) or not isinstance(value, int | float) or not math.isfinite(value):
        raise ValueError(tr("Box positions must be numbers between 0 and 1"))
    return round(float(value), DECIMALS)


@dataclass(frozen=True)
class Region:
    x: float
    y: float
    w: float
    h: float

    @classmethod
    def create(cls, value: Any, name: str) -> "Region":
        if isinstance(value, Region):
            return value
        if not isinstance(value, dict):
            raise ValueError(tr("The {name} box is missing", name=tr(name)))
        x, y, w, h = (_fraction(value.get(k)) for k in ("x", "y", "w", "h"))
        if w < MIN_SIZE or h < MIN_SIZE:
            raise ValueError(tr("The {name} box is too small", name=tr(name)))
        if x < 0 or y < 0 or x + w > 1 + 1e-9 or y + h > 1 + 1e-9:
            raise ValueError(tr("The {name} box must lie inside the frame", name=tr(name)))
        return cls(x, y, w, h)

    def snapshot(self) -> dict[str, float]:
        return {"x": self.x, "y": self.y, "w": self.w, "h": self.h}


@dataclass(frozen=True)
class FacecamRegions:
    face: Region
    main: Region

    @classmethod
    def create(cls, value: Any) -> "FacecamRegions":
        if isinstance(value, FacecamRegions):
            return value
        if not isinstance(value, dict):
            raise ValueError(tr("Facecam layouts need a facecam box and a main box"))
        return cls(
            Region.create(value.get("face"), marked("facecam")),
            Region.create(value.get("main"), marked("main")),
        )

    @classmethod
    def from_snapshot(cls, snapshot: Any) -> "FacecamRegions":
        if not isinstance(snapshot, dict) or snapshot.get("version") != FACECAM_VERSION:
            raise ValueError(tr("Unsupported facecam boxes version"))
        return cls.create(snapshot)

    def snapshot(self) -> dict[str, Any]:
        return {
            "version": FACECAM_VERSION,
            "face": self.face.snapshot(),
            "main": self.main.snapshot(),
        }

    def check(self, layout: str, width: int, height: int) -> None:
        """Each box must have its slot's shape on this source (ValueError otherwise)."""
        if width <= 0 or height <= 0:
            raise ValueError(tr("The clip's size is unknown"))
        for name, region in (("face", self.face), ("main", self.main)):
            slot_w, slot_h = SLOTS[layout][name]
            shape = (region.w * width) / (region.h * height)
            wanted = slot_w / slot_h
            if abs(shape / wanted - 1) > SHAPE_TOLERANCE:
                label = marked("facecam") if name == "face" else marked("main")
                raise ValueError(
                    tr("The {name} box does not have this layout's shape", name=tr(label))
                )


def _n(value: float) -> str:
    text = f"{value:.4f}".rstrip("0").rstrip(".")
    return text or "0"


def _slot(region: Region, size: tuple[int, int]) -> str:
    """Crop the region (fractions of the input), then fill the slot exactly."""
    w, h = size
    return (
        f"crop=w=iw*{_n(region.w)}:h=ih*{_n(region.h)}:x=iw*{_n(region.x)}:y=ih*{_n(region.y)},"
        f"scale={w}:{h}:force_original_aspect_ratio=increase,crop={w}:{h},setsar=1"
    )


def facecam_graph(layout: str, regions: FacecamRegions) -> str:
    """Filtergraph from ``[0:v]`` to ``[framed]``."""
    slots = SLOTS[layout]
    face = _slot(regions.face, slots["face"])
    main = _slot(regions.main, slots["main"])
    if layout == "split":
        return (
            f"[0:v]split=2[cf][cm];[cf]{face}[top];[cm]{main}[bottom];"
            "[top][bottom]vstack=inputs=2,setsar=1[framed]"
        )
    border = (
        f"pad={INSET_WIDTH + 2 * INSET_BORDER}:{INSET_HEIGHT + 2 * INSET_BORDER}:"
        f"{INSET_BORDER}:{INSET_BORDER}:color={INSET_BORDER_COLOUR}"
    )
    return (
        f"[0:v]split=2[cf][cm];[cm]{main}[back];[cf]{face},{border}[cam];"
        f"[back][cam]overlay=(W-w)/2:{INSET_TOP},setsar=1[framed]"
    )

"""Effects: zoom, flash and shake on the Short's timeline.

An edit's ``effects`` section lists timed effects applied to the framed picture — after the
layout, before visuals, the brand and the text layer, so captions and the hook never zoom or
shake. Times are on the *Short's* timeline (after Tighten), like every other placed item.

- ``zoom``: a punch-in (instant) or smooth (eased) zoom towards a point of the frame, at a
  level between 1.1× and 2.5×. Zooms never overlap.
- ``flash``: a short white flash at one moment (rise, then fade).
- ``shake``: a camera shake over an interval, light or strong. Shakes never overlap.

Only validated numbers and allow-listed enums exist here; the filtergraph is built from them
with module-formatted numbers (``zoompan`` for zoom and shake, ``eq`` for the flash). The
section appears in the snapshot only when used, so every earlier edit keeps its fingerprint.
"""

import math
from dataclasses import dataclass
from enum import StrEnum
from typing import Any

from app.core.i18n import marked, tr

EFFECTS_VERSION = "effects_v1"
MAX_EFFECTS = 40
DECIMALS = 2  # times to 10 ms, levels and points to 1 %
MIN_ZOOM_SECONDS = 0.3
MIN_SHAKE_SECONDS = 0.2
MAX_SHAKE_SECONDS = 5.0
ZOOM_LEVELS = (1.1, 2.5)
DEFAULT_ZOOM_LEVEL = 1.3
SMOOTH_EASE_SECONDS = 0.3  # never more than half the zoom
FLASH_RISE_SECONDS = 0.05
FLASH_FADE_SECONDS = 0.3
FLASH_SECONDS = FLASH_RISE_SECONDS + FLASH_FADE_SECONDS
FLASH_PEAK = 0.85
# A shake moves a slightly zoomed picture (so no edge shows): zoom, then the largest offset
# as a fraction of the frame, and two unrelated frequencies so the motion does not loop.
SHAKE = {"light": (1.05, 0.012), "strong": (1.1, 0.03)}
SHAKE_HZ = (9.0, 11.0)
# An effect may end this far past the Short's probed end (container rounding), never further.
END_TOLERANCE_SECONDS = 0.05


class EffectKind(StrEnum):
    ZOOM = "zoom"
    FLASH = "flash"
    SHAKE = "shake"


class ZoomStyle(StrEnum):
    PUNCH = "punch"  # cut straight in, cut straight out
    SMOOTH = "smooth"  # ease in and out


class ShakeStrength(StrEnum):
    LIGHT = "light"
    STRONG = "strong"


def _number(value: Any, what: str) -> float:
    if isinstance(value, bool) or not isinstance(value, int | float) or not math.isfinite(value):
        raise ValueError(tr("{what} must be a number", what=tr(what)))
    return round(float(value), DECIMALS)


def _fraction(value: Any, what: str) -> float:
    number = _number(0.5 if value is None else value, what)
    if not 0 <= number <= 1:
        raise ValueError(tr("{what} must lie inside the frame (0 to 1)", what=tr(what)))
    return number


@dataclass(frozen=True)
class Effect:
    kind: EffectKind
    start: float
    end: float
    level: float | None = None  # zoom
    x: float | None = None  # zoom: the point zoomed towards, fractions of the frame
    y: float | None = None
    style: ZoomStyle | None = None  # zoom
    strength: ShakeStrength | None = None  # shake

    @classmethod
    def create(cls, value: Any) -> "Effect":
        if not isinstance(value, dict):
            raise ValueError(tr("Each effect must be an object"))
        try:
            kind = EffectKind(value.get("kind"))
        except ValueError:
            raise ValueError(tr("Unknown effect")) from None
        if kind == EffectKind.FLASH:
            at = _number(value.get("at"), marked("A flash's time"))
            if at < 0:
                raise ValueError(tr("A flash must be inside the Short"))
            return cls(kind, at, round(at + FLASH_SECONDS, DECIMALS))
        start = _number(value.get("start"), marked("An effect's start"))
        end = _number(value.get("end"), marked("An effect's end"))
        if start < 0 or end <= start:
            raise ValueError(tr("An effect must end after it starts, inside the Short"))
        if kind == EffectKind.ZOOM:
            if end - start < MIN_ZOOM_SECONDS:
                raise ValueError(tr("A zoom lasts at least {n:g} seconds", n=MIN_ZOOM_SECONDS))
            level = _number(value.get("level", DEFAULT_ZOOM_LEVEL), marked("A zoom level"))
            if not ZOOM_LEVELS[0] <= level <= ZOOM_LEVELS[1]:
                raise ValueError(
                    tr(
                        "A zoom level is between {low:g}× and {high:g}×",
                        low=ZOOM_LEVELS[0],
                        high=ZOOM_LEVELS[1],
                    )
                )
            try:
                style = ZoomStyle(value.get("style") or ZoomStyle.SMOOTH)
            except ValueError:
                raise ValueError(tr("Unknown zoom style")) from None
            return cls(
                kind,
                start,
                end,
                level=level,
                x=_fraction(value.get("x"), marked("The zoom point")),
                y=_fraction(value.get("y"), marked("The zoom point")),
                style=style,
            )
        if not MIN_SHAKE_SECONDS <= end - start <= MAX_SHAKE_SECONDS:
            raise ValueError(
                tr(
                    "A shake lasts {low:g} to {high:g} seconds",
                    low=MIN_SHAKE_SECONDS,
                    high=MAX_SHAKE_SECONDS,
                )
            )
        try:
            strength = ShakeStrength(value.get("strength") or ShakeStrength.LIGHT)
        except ValueError:
            raise ValueError(tr("Unknown shake strength")) from None
        return cls(kind, start, end, strength=strength)

    def snapshot(self) -> dict[str, Any]:
        if self.kind == EffectKind.FLASH:
            return {"kind": "flash", "at": self.start}
        if self.kind == EffectKind.ZOOM:
            return {
                "kind": "zoom",
                "start": self.start,
                "end": self.end,
                "level": self.level,
                "x": self.x,
                "y": self.y,
                "style": self.style.value,
            }
        return {
            "kind": "shake",
            "start": self.start,
            "end": self.end,
            "strength": self.strength.value,
        }


@dataclass(frozen=True)
class EffectsConfig:
    """Effects sorted by start; zooms never overlap each other, nor do shakes."""

    items: tuple[Effect, ...]

    @classmethod
    def create(cls, value: Any) -> "EffectsConfig | None":
        """Validate (ValueError otherwise) and normalize; None when there are no effects."""
        if value is None:
            return None
        if isinstance(value, EffectsConfig):
            return value
        items = value.get("items") if isinstance(value, dict) else value
        if items is None:
            return None
        if not isinstance(items, list | tuple):
            raise ValueError(tr("Effects must be a list"))
        if len(items) > MAX_EFFECTS:
            raise ValueError(tr("A Short can have at most {n} effects", n=MAX_EFFECTS))
        effects = sorted(
            (Effect.create(item) for item in items), key=lambda e: (e.start, e.kind.value, e.end)
        )
        overlap = {
            EffectKind.ZOOM: marked("Zooms cannot overlap"),
            EffectKind.SHAKE: marked("Shakes cannot overlap"),
        }
        for kind, problem in overlap.items():
            same = [e for e in effects if e.kind == kind]
            for before, after in zip(same, same[1:], strict=False):
                if after.start < before.end:
                    raise ValueError(tr(problem))
        return cls(tuple(effects)) if effects else None

    @classmethod
    def from_snapshot(cls, snapshot: dict[str, Any] | None) -> "EffectsConfig | None":
        if snapshot is None:
            return None
        if not isinstance(snapshot, dict) or snapshot.get("version") != EFFECTS_VERSION:
            raise ValueError(tr("Unsupported effects version"))
        return cls.create(snapshot.get("items"))

    def snapshot(self) -> dict[str, Any]:
        return {"version": EFFECTS_VERSION, "items": [e.snapshot() for e in self.items]}

    def check(self, short_seconds: float) -> None:
        """Every effect must start inside the Short and end by its end (ValueError otherwise).
        A flash may run past the end: it is simply cut there."""
        for effect in self.items:
            if effect.start >= short_seconds:
                raise ValueError(tr("An effect starts after the end of the Short"))
            late = effect.end > short_seconds + END_TOLERANCE_SECONDS
            if effect.kind != EffectKind.FLASH and late:
                raise ValueError(tr("An effect runs past the end of the Short"))

    def of(self, kind: EffectKind) -> list[Effect]:
        return [e for e in self.items if e.kind == kind]


# --- The filtergraph: module-formatted numbers only --------------------------------------------


def _n(value: float) -> str:
    """A number for the filtergraph: fixed notation, never an exponent."""
    text = f"{value:.4f}".rstrip("0").rstrip(".")
    return text if text not in ("", "-0") else "0"


def _inside(var: str, start: float, end: float) -> str:
    return f"gte({var},{_n(start)})*lt({var},{_n(end)})"


def _zoom_shape(effect: Effect, var: str) -> str:
    """0 → 1 over the zoom: a step for a punch, a cosine ease in and out for a smooth zoom."""
    if effect.style == ZoomStyle.PUNCH:
        return _inside(var, effect.start, effect.end)
    ease = min(SMOOTH_EASE_SECONDS, (effect.end - effect.start) / 2)
    ramp = (
        f"clip(({var}-{_n(effect.start)})/{_n(ease)},0,1)"
        f"*clip(({_n(effect.end)}-{var})/{_n(ease)},0,1)"
    )
    return f"(1-cos(PI*{ramp}))/2"


def zoom_expressions(effects: EffectsConfig) -> tuple[str, str, str] | None:
    """``zoompan``'s z, x and y over the input time ``it``; None without zooms and shakes."""
    zooms, shakes = effects.of(EffectKind.ZOOM), effects.of(EffectKind.SHAKE)
    if not zooms and not shakes:
        return None
    zoom = "+".join(f"{_n(z.level - 1)}*{_zoom_shape(z, 'it')}" for z in zooms) or "0"
    shake_zoom = "+".join(
        f"{_n(SHAKE[s.strength.value][0] - 1)}*{_inside('it', s.start, s.end)}" for s in shakes
    )
    z = f"1+max({zoom},{shake_zoom})" if shakes else f"1+{zoom}"
    # The zoom's point (the frame's centre outside zooms); a shake adds a bounded wobble.
    cx = "+".join(f"{_n(e.x - 0.5)}*{_inside('it', e.start, e.end)}" for e in zooms)
    cy = "+".join(f"{_n(e.y - 0.5)}*{_inside('it', e.start, e.end)}" for e in zooms)
    wobble_x = "+".join(
        f"{_n(SHAKE[s.strength.value][1])}*sin(2*PI*{_n(SHAKE_HZ[0])}*it)"
        f"*{_inside('it', s.start, s.end)}"
        for s in shakes
    )
    wobble_y = "+".join(
        f"{_n(SHAKE[s.strength.value][1])}*cos(2*PI*{_n(SHAKE_HZ[1])}*it)"
        f"*{_inside('it', s.start, s.end)}"
        for s in shakes
    )
    centre_x = "+".join(part for part in ("0.5", cx, wobble_x) if part)
    centre_y = "+".join(part for part in ("0.5", cy, wobble_y) if part)
    x = f"clip(({centre_x})*iw-iw/zoom/2,0,iw-iw/zoom)"
    y = f"clip(({centre_y})*ih-ih/zoom/2,0,ih-ih/zoom)"
    return z, x, y


def flash_expression(effects: EffectsConfig) -> str | None:
    """How white the picture is at ``t`` (0 to 1): a quick rise, then a fade."""
    flashes = effects.of(EffectKind.FLASH)
    if not flashes:
        return None
    parts = "+".join(
        f"clip((t-{_n(f.start)})/{_n(FLASH_RISE_SECONDS)},0,1)"
        f"*clip(1-(t-{_n(f.start + FLASH_RISE_SECONDS)})/{_n(FLASH_FADE_SECONDS)},0,1)"
        for f in flashes
    )
    return f"{_n(FLASH_PEAK)}*min(1,{parts})"


def effects_graph(effects: EffectsConfig, fps: float, width: int, height: int) -> str:
    """The filter chain between ``[base]`` and ``[framed]`` (no labels inside)."""
    if not math.isfinite(fps) or fps <= 0:
        raise ValueError(tr("A frame rate is needed for effects"))
    rate = _n(round(fps, 3))
    filters: list[str] = []
    zoom = zoom_expressions(effects)
    if zoom is not None:
        z, x, y = zoom
        # A constant frame rate first: zoompan numbers its output frames itself.
        filters.append(f"fps={rate}")
        filters.append(f"zoompan=z='{z}':x='{x}':y='{y}':d=1:s={width}x{height}:fps={rate}")
    flash = flash_expression(effects)
    if flash is not None:
        filters.append(f"eq=brightness='{flash}':saturation='1-{flash}':eval=frame")
    filters.append("setsar=1")
    return ",".join(filters)

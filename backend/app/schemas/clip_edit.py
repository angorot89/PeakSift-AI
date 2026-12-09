import uuid
from datetime import datetime
from typing import Annotated, Any, Literal

from pydantic import BaseModel, ConfigDict, Field, StrictBool, StrictInt

from app.schemas.translated import ShownMessage
from app.services.audio_mix.config import MAX_SFX_CUES, DuckingStrength
from app.services.clip_edit.config import (
    AspectRatio,
    CaptionPosition,
    CaptionStyle,
    CaptionTiming,
    DynamicPreset,
    Layout,
)
from app.services.clip_edit.hook import HookPosition, HookStyle
from app.services.visuals.config import (
    MAX_ELEMENTS,
    VisualFit,
    VisualMode,
    VisualPosition,
    VisualSize,
    VisualTransition,
)

Seconds = Annotated[float, Field(allow_inf_nan=False)]
Decibels = Annotated[float, Field(allow_inf_nan=False)]


class MusicRequest(BaseModel):
    """Background music from the project's audio. Bounds are checked by ``AudioMix``."""

    model_config = ConfigDict(extra="forbid")

    asset_id: uuid.UUID
    gain_db: Decibels = -16.0
    source_start_seconds: Seconds = 0.0
    loop: StrictBool = True
    fade_in_seconds: Seconds = 0.5
    fade_out_seconds: Seconds = 1.0
    ducking: DuckingStrength = DuckingStrength.MEDIUM


class SfxCueRequest(BaseModel):
    model_config = ConfigDict(extra="forbid")

    asset_id: uuid.UUID
    at_seconds: Seconds  # in the edited short (clip-local time)
    gain_db: Decibels = -6.0


class AudioRequest(BaseModel):
    """Audio finishing: levels in dB, music, timed sound effects, final normalization."""

    model_config = ConfigDict(extra="forbid")

    source_gain_db: Decibels = 0.0
    normalize: StrictBool = True
    music: MusicRequest | None = None
    sfx: Annotated[list[SfxCueRequest], Field(max_length=MAX_SFX_CUES)] = []


class VisualElementRequest(BaseModel):
    """One visual placed over the short. Bounds and the overlap policy are checked by
    ``VisualsConfig``; the asset itself by the API (same project, kind, length)."""

    model_config = ConfigDict(extra="forbid")

    asset_id: uuid.UUID
    mode: VisualMode
    start_seconds: Seconds  # in the edited short (clip-local time)
    end_seconds: Seconds
    fit: VisualFit | None = None  # cutaway
    position: VisualPosition | None = None  # pip / overlay
    size: VisualSize | None = None  # pip / overlay
    opacity: Annotated[float, Field(allow_inf_nan=False)] | None = None  # overlay
    asset_offset_seconds: Seconds = 0.0  # videos: where playback starts
    loop: StrictBool = False  # videos: repeat when shorter than the visual
    transition: VisualTransition = VisualTransition.NONE
    transition_seconds: Seconds | None = None  # fade length, 0.1-0.5 s (default 0.3)


class VisualsRequest(BaseModel):
    model_config = ConfigDict(extra="forbid")

    elements: Annotated[list[VisualElementRequest], Field(max_length=MAX_ELEMENTS)] = []


class BrandLogoRequest(BaseModel):
    model_config = ConfigDict(extra="forbid")

    asset_id: uuid.UUID  # one of the creator's own image visual assets
    corner: Literal["top_left", "top_right", "bottom_left", "bottom_right"]
    size: Literal["small", "medium", "large"]


class EndCardRequest(BaseModel):
    model_config = ConfigDict(extra="forbid")

    seconds: Annotated[float, Field(allow_inf_nan=False)]
    background: Annotated[str, Field(max_length=16)]
    text: Annotated[str, Field(max_length=200)] | None = None
    show_logo: StrictBool = True


class BrandRequest(BaseModel):
    """The brand identity a Short is rendered with — copied from the creator's brand, then
    validated like everything else (hex colours only, readability rules, own logo image)."""

    model_config = ConfigDict(extra="forbid")

    name: Annotated[str, Field(max_length=200)]
    logo: BrandLogoRequest | None = None
    caption_emphasis: Annotated[str, Field(max_length=16)] | None = None
    hook_accent: Annotated[str, Field(max_length=16)] | None = None
    end_card: EndCardRequest | None = None


class CutsRequest(BaseModel):
    """Parts of the clip the Short leaves out (Tighten), as [start, end] seconds of the clip.
    Validated and merged by the server; never repaired."""

    model_config = ConfigDict(extra="forbid")

    removed: Annotated[
        list[tuple[Annotated[float, Field(allow_inf_nan=False)], ...]], Field(max_length=300)
    ]


class CensorRequest(BaseModel):
    """Words to bleep (or silence) and mask in the captions: their positions (``i``) in a
    completed word timing track of this clip. Times always come from that track."""

    model_config = ConfigDict(extra="forbid")

    sound: Literal["bleep", "silence"] = "bleep"
    track_id: uuid.UUID
    words: Annotated[list[StrictInt], Field(max_length=200)]


class RegionBox(BaseModel):
    """A box on the source frame, in fractions (x right, y down)."""

    model_config = ConfigDict(extra="forbid")

    x: Annotated[float, Field(ge=0, le=1, allow_inf_nan=False)]
    y: Annotated[float, Field(ge=0, le=1, allow_inf_nan=False)]
    w: Annotated[float, Field(gt=0, le=1, allow_inf_nan=False)]
    h: Annotated[float, Field(gt=0, le=1, allow_inf_nan=False)]


class RegionsRequest(BaseModel):
    """Facecam layouts: where the facecam and the main picture are on the source frame. The
    server checks each box's shape against the clip's real size."""

    model_config = ConfigDict(extra="forbid")

    face: RegionBox
    main: RegionBox


class EffectItem(BaseModel):
    """One zoom, flash or shake on the Short's timeline (seconds). The server checks the rest:
    lengths, levels, overlaps and that it fits the Short."""

    model_config = ConfigDict(extra="forbid")

    kind: Literal["zoom", "flash", "shake"]
    at: Annotated[float, Field(allow_inf_nan=False)] | None = None  # flash
    start: Annotated[float, Field(allow_inf_nan=False)] | None = None
    end: Annotated[float, Field(allow_inf_nan=False)] | None = None
    level: Annotated[float, Field(allow_inf_nan=False)] | None = None  # zoom
    x: Annotated[float, Field(ge=0, le=1, allow_inf_nan=False)] | None = None
    y: Annotated[float, Field(ge=0, le=1, allow_inf_nan=False)] | None = None
    style: Literal["punch", "smooth"] | None = None  # zoom
    strength: Literal["light", "strong"] | None = None  # shake


class EffectsRequest(BaseModel):
    """Zooms, flashes and shakes, applied to the framed picture under visuals and text."""

    model_config = ConfigDict(extra="forbid")

    items: Annotated[list[EffectItem], Field(max_length=40)]


class CorrectedWordRequest(BaseModel):
    model_config = ConfigDict(extra="forbid")

    i: StrictInt
    text: Annotated[str, Field(max_length=200)]


class CorrectionsRequest(BaseModel):
    """The creator's text for words of a completed word timing track of this clip (by position
    ``i``). Only the captions change; times always come from that track."""

    model_config = ConfigDict(extra="forbid")

    track_id: uuid.UUID
    words: Annotated[list[CorrectedWordRequest], Field(max_length=300)]


class CaptionLookRequest(BaseModel):
    """Caption extras for dynamic captions: size, hidden punctuation, and big words (positions
    in the captions' own word timing track)."""

    model_config = ConfigDict(extra="forbid")

    size: Literal["small", "medium", "large"] = "medium"
    hide_punctuation: StrictBool = False
    track_id: uuid.UUID | None = None
    big_words: Annotated[list[StrictInt], Field(max_length=60)] = []


class HandleRequest(BaseModel):
    """The creator's @handle as a small tag in a corner (plain text, checked by the server)."""

    model_config = ConfigDict(extra="forbid")

    text: Annotated[str, Field(max_length=60)]
    corner: Literal["top_left", "top_right", "bottom_left", "bottom_right"] = "top_left"
    timing: Literal["opening", "whole"] = "opening"


class TeaserRequest(BaseModel):
    """The hook clip: a range of the clip (seconds of the clip) played first."""

    model_config = ConfigDict(extra="forbid")

    start: Annotated[float, Field(allow_inf_nan=False)]
    end: Annotated[float, Field(allow_inf_nan=False)]


class EditRequest(BaseModel):
    """The only editing options a client can send. Unknown fields are rejected, and every
    value must come from an allow-list — no filters, fonts, paths, URLs or FFmpeg flags."""

    model_config = ConfigDict(extra="forbid")

    aspect_ratio: AspectRatio = AspectRatio.VERTICAL
    layout: Layout
    captions_enabled: StrictBool = False  # "yes"/1 are refused, not coerced
    # Clean / Bold / Creator render with the V0.6 phrase renderer (caption_v1); Focus / Punch /
    # Minimal / Boxed with the dynamic word-aware renderer (caption_v2).
    caption_style: CaptionStyle | DynamicPreset | None = None
    caption_position: CaptionPosition | None = None
    # Dynamic captions only: "aligned_word" needs caption_track_id (a completed word timing
    # of this clip); "phrase_fallback" uses the transcript's phrase timing, never per word.
    caption_timing: CaptionTiming | None = None
    caption_track_id: uuid.UUID | None = None
    # Required for layout "smart_reframe": a completed analysis of this clip (never a path).
    reframe_analysis_id: uuid.UUID | None = None
    # Required for layouts "split" and "facecam": the two boxes on the source frame.
    regions: RegionsRequest | None = None
    # Required for layout "manual_crop": the focal point, fractions of the frame (0..1).
    focus_x: Annotated[float, Field(ge=0, le=1, allow_inf_nan=False)] | None = None
    focus_y: Annotated[float, Field(ge=0, le=1, allow_inf_nan=False)] | None = None
    # The optional opening hook: plain text (escaped, never markup) and allow-listed options.
    hook_enabled: StrictBool = False
    hook_text: Annotated[str, Field(max_length=400)] | None = None
    hook_style: HookStyle | None = None
    hook_position: HookPosition | None = None
    hook_duration_seconds: Annotated[float, Field(allow_inf_nan=False)] | None = None
    # Optional audio finishing; omitted (or a section that changes nothing) keeps the clip's
    # own audio exactly as before.
    audio: AudioRequest | None = None
    # Optional B-roll cutaways, picture-in-picture and image overlays from the project's
    # visual assets; omitted (or empty) draws only the clip, exactly as before.
    visuals: VisualsRequest | None = None
    # Optional brand identity (logo, caption emphasis, hook accent, appended end card);
    # omitted renders exactly as before.
    brand: BrandRequest | None = None
    # Optional parts of the clip left out (pauses, deleted segments); omitted renders the whole
    # clip exactly as before. Everything else in the request is on the Short's timeline.
    cuts: CutsRequest | None = None
    # Optional censored words (bleep or silence, masked captions); omitted keeps the speech.
    censor: CensorRequest | None = None
    # Optional zooms, flashes and shakes; omitted renders the picture exactly as before.
    effects: EffectsRequest | None = None
    # Optional caption corrections (the creator's own words); omitted shows words as recognized.
    corrections: CorrectionsRequest | None = None
    # Optional @handle tag; omitted draws none.
    handle: HandleRequest | None = None
    # Optional caption extras (size, hidden punctuation, big words); omitted keeps the preset.
    caption_look: CaptionLookRequest | None = None
    # Optional hook clip (teaser) played first; omitted starts with the clip.
    teaser: TeaserRequest | None = None
    # Display only: the creator's template these settings started from (recorded as the new
    # version's origin; never part of the configuration or its fingerprint).
    origin_template_id: uuid.UUID | None = None


class ClipEditRead(BaseModel):
    """An edit variant. Never storage keys, paths, task ids or caption temp files."""

    id: uuid.UUID
    clip_id: uuid.UUID
    video_id: uuid.UUID
    status: str
    progress_percent: int
    attempt: int
    is_stale: bool
    configuration: dict[str, Any]
    # V1.7: the template and brand this version started from (display only), if any.
    origin: dict[str, Any] | None = None
    aspect_ratio: str
    layout: str
    captions_enabled: bool
    caption_style: str | None
    caption_position: str | None
    caption_renderer: str | None
    caption_timing: str | None
    caption_track_id: uuid.UUID | None
    reframe_analysis_id: uuid.UUID | None
    focus_x: float | None
    focus_y: float | None
    hook_enabled: bool
    hook_text: str | None
    hook_style: str | None
    hook_position: str | None
    hook_duration_seconds: float | None
    output_width: int
    output_height: int
    render_profile: str
    caption_cue_count: int | None
    audio_loudness_lufs: float | None = None
    audio_true_peak_dbtp: float | None = None
    duration_seconds: float | None
    width: int | None
    height: int | None
    fps: float | None
    file_size: int | None
    video_codec: str | None
    audio_codec: str | None
    error_code: str | None
    error_message: ShownMessage
    created_at: datetime
    started_at: datetime | None
    completed_at: datetime | None


class ClipEditPage(BaseModel):
    total: int
    offset: int
    limit: int
    edits: list[ClipEditRead]

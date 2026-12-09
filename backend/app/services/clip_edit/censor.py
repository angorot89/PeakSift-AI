"""Censor: words of the clip a Short bleeps (or silences) and masks in its captions.

An edit's ``censor`` section names words of one completed word timing track of the clip (their
order in the track), and a sound: a bleep or silence. Times come only from those persisted,
re-checked words — never estimated — so a word without real word timing cannot be censored.

The render works in the attempt workspace: after Tighten, the clip's own audio is silenced over
each censored word (a little padding either side, because recognizers place word edges
approximately), a bleep is laid over the gap if chosen, and the video is copied untouched.
Captions draw the word masked (``f***``). Only module-formatted numbers reach the filtergraph.

The section appears in the snapshot only when a word is censored, so every earlier edit keeps
its fingerprint.
"""

import math
import re
import uuid
from collections.abc import Callable, Iterable, Sequence
from dataclasses import dataclass
from enum import StrEnum
from pathlib import Path
from typing import Any

from app.core.i18n import tr
from app.services.clip_edit.cuts import CutsConfig
from app.services.clip_render.renderer import RenderError, RenderOptions, run_ffmpeg
from app.services.ffprobe import ProbeError, probe

CENSOR_VERSION = "censor_v1"
MAX_CENSORED_WORDS = 200
# Recognizers place word edges within about a tenth of a second; cover a little either side.
PAD_BEFORE_SECONDS = 0.06
PAD_AFTER_SECONDS = 0.06
BLEEP_HZ = 1000
BLEEP_PEAK = 0.25  # −12 dBFS: clearly a bleep, never louder than normal speech
SINE_PEAK = 0.125  # FFmpeg's sine source plays at 1/8 of full scale
BLEEP_GAIN = BLEEP_PEAK / SINE_PEAK
AUDIO_RATE = 48000
GRANULE_SAMPLES = 240  # 5 ms: the volume switches on and off this precisely
CENSORED_NAME = "censored.mkv"
# A censored word is looked for in the captions within this distance of its own time.
MASK_SEARCH_SECONDS = 1.5


class CensorSound(StrEnum):
    BLEEP = "bleep"
    SILENCE = "silence"


@dataclass(frozen=True)
class CensorConfig:
    """Censored words (their order in one word timing track) and how they sound."""

    sound: CensorSound
    track_id: str
    words: tuple[int, ...]

    @classmethod
    def create(cls, value: Any) -> "CensorConfig | None":
        """Validate (ValueError otherwise) and normalize; None when no word is censored."""
        if value is None:
            return None
        if isinstance(value, CensorConfig):
            return value
        if not isinstance(value, dict):
            raise ValueError(tr("Censor needs a sound, a word timing track and words"))
        words = value.get("words") or []
        if not isinstance(words, list | tuple):
            raise ValueError(tr("Censored words are a list of word positions"))
        if not words:
            return None
        if len(words) > MAX_CENSORED_WORDS:
            raise ValueError(tr("A Short can censor at most {n} words", n=MAX_CENSORED_WORDS))
        if any(isinstance(i, bool) or not isinstance(i, int) or i < 0 for i in words):
            raise ValueError(tr("Censored words are positions in the word timing"))
        track = value.get("track_id")
        if track is None:
            raise ValueError(tr("Censoring needs the clip's word timing"))
        try:
            track_id = str(uuid.UUID(str(track)))
        except ValueError:
            raise ValueError(tr("Censoring needs the clip's word timing")) from None
        sound = CensorSound(value.get("sound") or CensorSound.BLEEP)
        return cls(sound, track_id, tuple(sorted(set(words))))

    @classmethod
    def from_snapshot(cls, snapshot: dict[str, Any] | None) -> "CensorConfig | None":
        if snapshot is None:
            return None
        if not isinstance(snapshot, dict) or snapshot.get("version") != CENSOR_VERSION:
            raise ValueError(tr("Unsupported censor version"))
        return cls.create(snapshot)

    def snapshot(self) -> dict[str, Any]:
        return {
            "version": CENSOR_VERSION,
            "sound": self.sound.value,
            "track_id": self.track_id,
            "words": list(self.words),
        }


@dataclass(frozen=True)
class CensoredWord:
    """A censored word as recognized, in clip-local seconds."""

    start: float
    end: float
    text: str


def check_words(
    rows: Iterable[tuple[int, float, float, str]],
    censor: CensorConfig,
    clip_seconds: float,
    tolerance: float,
) -> list[CensoredWord]:
    """The censored words from the track's ``(index, start, end, text)`` rows, re-checked.

    Every named word must exist with a real interval inside the clip (ValueError otherwise)."""
    wanted = set(censor.words)
    found: dict[int, CensoredWord] = {}
    for index, start, end, text in rows:
        if index not in wanted:
            continue
        start, end = float(start), float(end)
        if not (math.isfinite(start) and math.isfinite(end)) or start < 0 or end <= start:
            raise ValueError(tr("A censored word has no valid timing"))
        if end > clip_seconds + tolerance:
            raise ValueError(tr("A censored word ends after the clip"))
        found[index] = CensoredWord(start, min(end, clip_seconds), str(text))
    if len(found) != len(wanted):
        raise ValueError(tr("A censored word is not in this clip's word timing"))
    return [found[i] for i in censor.words]


def audio_ranges(
    words: Sequence[CensoredWord],
    clip_seconds: float,
    cuts: CutsConfig | None = None,
    timeline: Any = None,
) -> list[tuple[float, float]]:
    """Where the audio is censored, on the Short's timeline: padded, merged, clipped; a word
    that Tighten removed needs nothing. With a teaser (``timeline``), a word is censored in
    every place it is heard."""
    spans: list[tuple[float, float]] = []
    for word in words:
        start = max(0.0, word.start - PAD_BEFORE_SECONDS)
        end = min(clip_seconds, word.end + PAD_AFTER_SECONDS)
        if timeline is not None:
            spans += [(round(s, 3), round(e, 3)) for s, e in timeline.spans(start, end)]
            continue
        if cuts is not None:
            span = cuts.span(start, end)
            if span is None:
                continue
            start, end = span
        if end - start > 1e-3:
            spans.append((round(start, 3), round(end, 3)))
    merged: list[tuple[float, float]] = []
    for start, end in sorted(spans):
        if merged and start <= merged[-1][1]:
            merged[-1] = (merged[-1][0], max(merged[-1][1], end))
        else:
            merged.append((start, end))
    return merged


# --- captions -------------------------------------------------------------------------------


_SPACES = re.compile(r"(\s+)")


def fold(text: str) -> str:
    """A word for comparison: lower case, letters and digits only."""
    return "".join(ch for ch in text.casefold() if ch.isalnum())


def mask_word(text: str) -> str:
    """``fuck,`` → ``f***,``: the first letter stays, the other letters become ``*``,
    punctuation stays (a one-letter word becomes ``*``)."""
    letters = sum(1 for ch in text if ch.isalnum())
    out: list[str] = []
    seen = 0
    for ch in text:
        if ch.isalnum():
            seen += 1
            out.append(ch if seen == 1 and letters > 1 else "*")
        else:
            out.append(ch)
    return "".join(out)


def mask_texts(
    spans: Sequence[tuple[float, float, str]], words: Sequence[CensoredWord]
) -> list[str]:
    """The texts of timed captions (single words or phrases) with every censored word masked.

    Each censored word masks one matching word — the nearest in time, within
    ``MASK_SEARCH_SECONDS`` — so phrase captions (approximate timing) are masked too."""
    tokens = [_SPACES.split(text) for _, _, text in spans]  # words at even positions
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
                token = tokens[index][position]
                if fold(token) == target and "*" not in token:
                    if best is None or distance < best[0]:
                        best = (distance, index, position)
                    break
        if best is not None:
            _, index, position = best
            tokens[index][position] = mask_word(tokens[index][position])
    return ["".join(parts) for parts in tokens]


# --- audio ------------------------------------------------------------------------------------


def _n(value: float) -> str:
    return f"{value:.3f}"


def censor_graph(ranges: Sequence[tuple[float, float]], sound: CensorSound) -> str:
    """Silence the clip's audio over ``ranges`` (and lay a bleep over them)."""
    if not ranges:
        raise ValueError(tr("Nothing is censored"))
    for start, end in ranges:
        if not (0 <= start < end) or not (math.isfinite(start) and math.isfinite(end)):
            raise ValueError(tr("Invalid censor range"))
    inside = "+".join(f"between(t,{_n(s)},{_n(e)})" for s, e in ranges)
    shape = (
        f"aformat=sample_fmts=fltp:sample_rates={AUDIO_RATE}:channel_layouts=stereo,"
        f"asetnsamples=n={GRANULE_SAMPLES}"
    )
    speech = f"[0:a]{shape},volume=volume='1-min(1,{inside})':eval=frame"
    if sound == CensorSound.SILENCE:
        return f"{speech}[a]"
    bleep = (
        f"sine=frequency={BLEEP_HZ}:sample_rate={AUDIO_RATE},{shape},"
        f"volume=volume='{BLEEP_GAIN}*min(1,{inside})':eval=frame"
    )
    mix = "amix=inputs=2:duration=first:normalize=0"
    return f"{speech}[speech];{bleep}[bleep];[speech][bleep]{mix}[a]"


def censor_command(
    ffmpeg_path: str,
    source: Path,
    target: Path,
    ranges: Sequence[tuple[float, float]],
    sound: CensorSound,
) -> list[str]:
    return [
        ffmpeg_path, "-v", "error", "-nostdin", "-y", "-i", str(source),
        "-filter_complex", censor_graph(ranges, sound),
        "-map", "0:v:0", "-map", "[a]",
        # The picture is not touched here; the composition encodes it once.
        "-c:v", "copy", "-c:a", "pcm_s16le",
        "-sn", "-dn", "-map_metadata", "-1", "-f", "matroska", str(target),
    ]  # fmt: skip


def censor_clip(
    source: Path,
    workspace: Path,
    ranges: Sequence[tuple[float, float]],
    sound: CensorSound,
    options: RenderOptions,
    heartbeat: Callable[[], None] | None = None,
) -> Path:
    """Write the censored copy into the workspace (the source itself when it has no sound or
    nothing is left to censor); validate the result's length."""
    try:
        meta = probe(source, ffprobe_path=options.ffprobe_path)
    except ProbeError:
        raise RenderError("source_unreadable", "The generated clip could not be read") from None
    if meta.audio_codec is None or not ranges:
        return source
    target = workspace / CENSORED_NAME
    target.unlink(missing_ok=True)
    command = censor_command(options.ffmpeg_path, source, target, ranges, sound)
    try:
        run_ffmpeg(
            command,
            options,
            heartbeat,
            {str(source): "<source>", str(target): "<censored>", str(workspace): "<workspace>"},
        )
        result = probe(target, ffprobe_path=options.ffprobe_path)
    except ProbeError:
        target.unlink(missing_ok=True)
        raise RenderError("invalid_output", "The censored clip could not be read back") from None
    except BaseException:
        target.unlink(missing_ok=True)
        raise
    if (
        result.duration_seconds is None
        or meta.duration_seconds is None
        or abs(result.duration_seconds - meta.duration_seconds) > options.duration_tolerance_seconds
        or result.audio_codec is None
    ):
        target.unlink(missing_ok=True)
        raise RenderError("invalid_output", "The censored clip does not have the expected length")
    return target

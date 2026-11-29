"""Censor: bleeped or silenced words in an edit, the censored audio and the masked captions."""

import subprocess

import numpy as np
import pytest

from app.models import ClipEditStatus
from app.services.clip_edit.censor import (
    CENSOR_VERSION,
    CensorConfig,
    CensoredWord,
    CensorSound,
    audio_ranges,
    censor_clip,
    censor_graph,
    check_words,
    mask_texts,
    mask_word,
)
from app.services.clip_edit.config import EditConfig
from app.services.clip_edit.cuts import CutsConfig
from app.services.clip_edit.pipeline import run_clip_edit
from app.services.clip_render.renderer import RenderOptions
from app.services.ffprobe import probe
from tests.media_fixtures import FFMPEG, generate_video, requires_ffmpeg, requires_libass
from tests.test_clip_edit_api import BLUR_BOLD, ready_clip, sign_up
from tests.test_clip_edit_pipeline import (  # noqa: F401 (fixtures)
    SpyComposer,
    clean_media_root,
    execute,
    make_edit,
    settings,
    storage,
)
from tests.test_dynamic_caption_edits import add_completed_track

TRACK = "6b0f7d4e-8a9c-4a57-9a51-2f8f0f2a1c11"
# The pipeline's test clip says "Hello there friends" then "this is the payoff" (clip time).
WORDS = [
    ("Hello", 0.0, 0.4),
    ("there", 0.4, 0.8),
    ("friends,", 0.8, 1.4),
    ("this", 1.5, 1.8),
    ("is", 1.8, 2.0),
    ("the", 2.0, 2.2),
    ("payoff", 2.2, 2.9),
]

# --- the section ---------------------------------------------------------------------


def test_words_are_sorted_and_deduplicated():
    censor = CensorConfig.create({"sound": "silence", "track_id": TRACK, "words": [5, 2, 5]})
    assert censor.words == (2, 5) and censor.sound == CensorSound.SILENCE
    assert censor.snapshot() == {
        "version": CENSOR_VERSION,
        "sound": "silence",
        "track_id": TRACK,
        "words": [2, 5],
    }
    assert CensorConfig.create({"track_id": TRACK, "words": [1]}).sound == CensorSound.BLEEP


def test_no_words_is_no_section_and_earlier_edits_keep_their_fingerprint():
    plain = EditConfig.create(layout="center_crop", captions_enabled=False)
    same = EditConfig.create(
        layout="center_crop", captions_enabled=False, censor={"track_id": TRACK, "words": []}
    )
    assert "censor" not in same.snapshot() and same.fingerprint() == plain.fingerprint()
    censored = EditConfig.create(
        layout="center_crop", captions_enabled=False, censor={"track_id": TRACK, "words": [3]}
    )
    assert censored.fingerprint() != plain.fingerprint()
    assert EditConfig.from_snapshot(censored.snapshot()) == censored


@pytest.mark.parametrize(
    "value",
    [
        {"track_id": TRACK, "words": [-1]},
        {"track_id": TRACK, "words": [True]},
        {"track_id": TRACK, "words": ["2"]},
        {"track_id": TRACK, "words": "2"},
        {"track_id": "not-a-track", "words": [1]},
        {"words": [1]},
        {"track_id": TRACK, "words": [1], "sound": "beep-beep"},
        {"track_id": TRACK, "words": list(range(201))},
        [1, 2],
    ],
)
def test_invalid_censors_are_refused(value):
    with pytest.raises(ValueError):
        CensorConfig.create(value)


def test_unknown_censor_version_is_refused():
    with pytest.raises(ValueError):
        CensorConfig.from_snapshot({"version": "censor_v0", "track_id": TRACK, "words": [1]})


def test_censored_words_come_only_from_the_track():
    censor = CensorConfig.create({"track_id": TRACK, "words": [0, 2]})
    rows = [(i, s, e, t) for i, (t, s, e) in enumerate(WORDS)]
    words = check_words(rows, censor, 3.0, 0.25)
    assert words == [CensoredWord(0.0, 0.4, "Hello"), CensoredWord(0.8, 1.4, "friends,")]
    with pytest.raises(ValueError, match="not in this clip"):
        check_words(rows[:1], censor, 3.0, 0.25)
    with pytest.raises(ValueError, match="after the clip"):
        check_words([(0, 0.0, 0.4, "a"), (2, 2.0, 4.0, "b")], censor, 3.0, 0.25)
    with pytest.raises(ValueError, match="valid timing"):
        check_words([(0, 0.4, 0.4, "a"), (2, 1.0, 1.2, "b")], censor, 3.0, 0.25)


# --- masking -------------------------------------------------------------------------


@pytest.mark.parametrize(
    ("text", "masked"),
    [("fuck", "f***"), ("Shit!", "S***!"), ("a", "*"), ("don't", "d**'*"), ("كلب", "ك**")],
)
def test_a_masked_word_keeps_its_first_letter_and_punctuation(text, masked):
    assert mask_word(text) == masked


def test_masking_finds_the_word_nearest_in_time():
    words = [CensoredWord(0.8, 1.4, "friends")]
    spans = [(0.0, 1.5, "Hello there friends,"), (1.5, 3.0, "my friends are here")]
    assert mask_texts(spans, words) == ["Hello there f******,", "my friends are here"]
    # Phrase timing is approximate: a word just outside its phrase is still found.
    late = [CensoredWord(1.55, 1.9, "friends")]
    assert mask_texts(spans[:1], late) == ["Hello there f******,"]
    # Too far away, or a different word: nothing is masked.
    assert mask_texts(spans[:1], [CensoredWord(4.0, 4.3, "friends")]) == [spans[0][2]]
    assert mask_texts(spans[:1], [CensoredWord(0.8, 1.4, "fiend")]) == [spans[0][2]]
    # Two censored words, the same word twice: both occurrences are masked.
    twice = [CensoredWord(0.1, 0.3, "go"), CensoredWord(0.4, 0.6, "go")]
    assert mask_texts([(0.0, 1.0, "go go\nnow")], twice) == ["g* g*\nnow"]


# --- audio ---------------------------------------------------------------------------


def test_audio_ranges_are_padded_merged_and_follow_the_cuts():
    words = [CensoredWord(1.0, 1.3, "a"), CensoredWord(1.35, 1.5, "b"), CensoredWord(0.0, 0.2, "c")]
    assert audio_ranges(words, 3.0) == [(0.0, 0.26), (0.94, 1.56)]
    cuts = CutsConfig.create([[0.0, 0.5]])
    assert audio_ranges(words, 3.0, cuts) == [(0.44, 1.06)]  # "c" was cut away
    assert audio_ranges([CensoredWord(2.9, 3.0, "end")], 3.0) == [(2.84, 3.0)]


def test_graph_silences_the_ranges_and_lays_a_bleep_over_them():
    silence = censor_graph([(0.5, 1.0)], CensorSound.SILENCE)
    assert "volume='1-min(1,between(t,0.500,1.000))':eval=frame" in silence
    assert "sine" not in silence and silence.endswith("[a]")
    bleep = censor_graph([(0.5, 1.0), (2.0, 2.25)], CensorSound.BLEEP)
    assert "sine=frequency=1000" in bleep and "amix=inputs=2:duration=first:normalize=0" in bleep
    assert "between(t,0.500,1.000)+between(t,2.000,2.250)" in bleep
    with pytest.raises(ValueError):
        censor_graph([], CensorSound.BLEEP)


def samples(path, start, end) -> np.ndarray:
    raw = subprocess.run(
        [FFMPEG, "-v", "error", "-i", str(path), "-ss", str(start), "-to", str(end),
         "-ac", "1", "-ar", "48000", "-f", "f32le", "-"],
        check=True, capture_output=True, timeout=60,
    ).stdout  # fmt: skip
    return np.frombuffer(raw, dtype=np.float32)


def rms(values: np.ndarray) -> float:
    return float(np.sqrt(np.mean(values**2)))


def peak_hz(values: np.ndarray) -> float:
    spectrum = np.abs(np.fft.rfft(values * np.hanning(len(values))))
    return float(np.fft.rfftfreq(len(values), 1 / 48000)[np.argmax(spectrum)])


@requires_ffmpeg
@pytest.mark.parametrize("sound", list(CensorSound))
def test_the_censored_clip_is_bleeped_or_silent_exactly_there(tmp_path, sound):
    source = generate_video(tmp_path / "clip.mp4", seconds=3.0)  # a 440 Hz tone
    out = censor_clip(source, tmp_path, [(1.0, 2.0)], sound, RenderOptions())
    meta = probe(out)
    assert out.name == "censored.mkv" and meta.video_codec == "h264"
    assert meta.duration_seconds == pytest.approx(3.0, abs=0.1)
    before, inside = samples(out, 0.2, 0.9), samples(out, 1.05, 1.95)
    assert rms(before) > 0.05 and peak_hz(before) == pytest.approx(440, abs=5)
    if sound == CensorSound.SILENCE:
        assert rms(inside) < 1e-4
    else:
        assert peak_hz(inside) == pytest.approx(1000, abs=5)
        assert 0.1 < rms(inside) < 0.25  # the bleep alone, at about −12 dBFS
    assert peak_hz(samples(out, 2.1, 2.9)) == pytest.approx(440, abs=5)


@requires_ffmpeg
def test_a_clip_without_sound_is_left_alone(tmp_path):
    source = generate_video(tmp_path / "quiet.mp4", seconds=1.0, audio=False)
    assert censor_clip(source, tmp_path, [(0.2, 0.4)], CensorSound.BLEEP, RenderOptions()) == source


# --- the render ----------------------------------------------------------------------


def with_censor(db_session, edit, words, sound="bleep", **extra):
    track = add_completed_track(db_session, edit.clip, WORDS)
    base = EditConfig.from_snapshot(edit.config)
    config = EditConfig.create(
        layout=base.layout.value,
        captions_enabled=base.captions_enabled,
        caption_style=base.caption_style.value if base.caption_style else None,
        caption_position=base.caption_position.value if base.caption_position else None,
        censor={"track_id": track.id, "words": words, "sound": sound},
        **extra,
    )
    edit.config = config.snapshot()
    edit.config_fingerprint = config.fingerprint()
    db_session.commit()
    return edit


@requires_ffmpeg
def test_the_render_bleeps_the_audio_and_masks_the_captions(db_session, settings, storage):  # noqa: F811
    edit = with_censor(db_session, make_edit(db_session, storage), [2])
    composer = SpyComposer(db_session, edit)
    result = execute(edit, db_session, settings, storage, composer)
    assert result.status == ClipEditStatus.READY, result.error_message
    (call,) = composer.calls
    assert call["source"].name == "censored.mkv"
    assert "f******" in composer.captions_text and "friends" not in composer.captions_text


@requires_ffmpeg
def test_censor_works_after_tighten(db_session, settings, storage):  # noqa: F811
    edit = with_censor(db_session, make_edit(db_session, storage), [2], cuts=[[0.0, 0.5]])
    composer = SpyComposer(db_session, edit)
    result = execute(edit, db_session, settings, storage, composer)
    assert result.status == ClipEditStatus.READY, result.error_message
    assert composer.calls[0]["source"].name == "censored.mkv"


def test_a_censored_word_the_track_no_longer_has_fails_safely(db_session, settings, storage):  # noqa: F811
    edit = with_censor(db_session, make_edit(db_session, storage, captions=False), [40])
    result = execute(edit, db_session, settings, storage, SpyComposer(db_session, edit))
    assert result.status == ClipEditStatus.FAILED
    assert result.error_code == "censor_words_unavailable"


@requires_ffmpeg
@requires_libass
def test_real_render_with_a_bleep_is_valid(db_session, settings, storage):  # noqa: F811
    edit = with_censor(db_session, make_edit(db_session, storage), [2, 6])
    result = run_clip_edit(
        edit.id, db_session, settings=settings, storage=storage, task_id="task-1"
    )
    assert result.status == ClipEditStatus.READY, result.error_message
    assert result.duration_seconds == pytest.approx(3.0, abs=0.3) and result.audio_codec == "aac"
    rendered = storage.path_for(result.storage_key)
    assert peak_hz(samples(rendered, 0.9, 1.3)) == pytest.approx(1000, abs=10)


# --- the API ---------------------------------------------------------------------------


def test_api_accepts_censored_words_of_a_completed_track(client, db_session):
    sign_up(client)
    ctx = ready_clip(db_session, "owner@example.com")
    track = add_completed_track(db_session, ctx["clip"], WORDS)
    body = {**BLUR_BOLD, "censor": {"track_id": str(track.id), "words": [2]}}
    created = client.post(ctx["base"], json=body)
    assert created.status_code == 201, created.text
    assert created.json()["configuration"]["censor"] == {
        "version": CENSOR_VERSION,
        "sound": "bleep",
        "track_id": str(track.id),
        "words": [2],
    }
    assert client.post(ctx["base"], json=body).status_code == 200  # the same Short

    missing = {**BLUR_BOLD, "censor": {"track_id": str(track.id), "words": [99]}}
    assert client.post(ctx["base"], json=missing).status_code == 409
    other = ready_clip(db_session, "owner@example.com")
    foreign = add_completed_track(db_session, other["clip"], WORDS)
    elsewhere = {**BLUR_BOLD, "censor": {"track_id": str(foreign.id), "words": [2]}}
    refused = client.post(ctx["base"], json=elsewhere)
    assert refused.status_code == 409 and str(foreign.id) not in refused.text
    for bad in ({"track_id": str(track.id), "words": ["2"]}, {"words": [1]},
                {"track_id": str(track.id), "words": [1], "sound": "honk"}):  # fmt: skip
        assert client.post(ctx["base"], json={**BLUR_BOLD, "censor": bad}).status_code == 422

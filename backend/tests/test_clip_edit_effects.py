"""Effects: zooms, flashes and shakes in an edit, their filtergraph and the real render."""

import subprocess

import numpy as np
import pytest

from app.models import ClipEditStatus
from app.services.clip_edit.composition import with_effects
from app.services.clip_edit.config import EditConfig
from app.services.clip_edit.effects import (
    EFFECTS_VERSION,
    FLASH_SECONDS,
    EffectsConfig,
    effects_graph,
    flash_expression,
    zoom_expressions,
)
from app.services.clip_edit.pipeline import run_clip_edit
from tests.media_fixtures import FFMPEG, requires_ffmpeg
from tests.test_clip_edit_api import BLUR_BOLD, ready_clip, sign_up
from tests.test_clip_edit_pipeline import (  # noqa: F401 (fixtures)
    SpyComposer,
    clean_media_root,
    execute,
    make_edit,
    settings,
    storage,
)

ZOOM = {"kind": "zoom", "start": 0.5, "end": 1.5, "level": 1.8, "x": 0.25, "y": 0.25}
FLASH = {"kind": "flash", "at": 2.0}
SHAKE = {"kind": "shake", "start": 1.6, "end": 2.2, "strength": "strong"}

# --- the section ---------------------------------------------------------------------


def test_effects_are_normalized_sorted_and_snapshotted():
    effects = EffectsConfig.create({"items": [FLASH, SHAKE, {**ZOOM, "start": 0.504}]})
    assert [e.kind.value for e in effects.items] == ["zoom", "shake", "flash"]
    assert effects.snapshot() == {
        "version": EFFECTS_VERSION,
        "items": [
            {"kind": "zoom", "start": 0.5, "end": 1.5, "level": 1.8, "x": 0.25, "y": 0.25,
             "style": "smooth"},
            {"kind": "shake", "start": 1.6, "end": 2.2, "strength": "strong"},
            {"kind": "flash", "at": 2.0},
        ],
    }  # fmt: skip
    assert EffectsConfig.from_snapshot(effects.snapshot()) == effects
    flash = effects.items[-1]
    assert flash.end == pytest.approx(2.0 + FLASH_SECONDS)


def test_defaults_fill_in_a_zoom_and_a_shake():
    effects = EffectsConfig.create(
        [{"kind": "zoom", "start": 0, "end": 1}, {"kind": "shake", "start": 1, "end": 1.5}]
    )
    zoom, shake = effects.items
    assert (zoom.level, zoom.x, zoom.y, zoom.style.value) == (1.3, 0.5, 0.5, "smooth")
    assert shake.strength.value == "light"


def test_no_effects_is_no_section_and_earlier_edits_keep_their_fingerprint():
    assert EffectsConfig.create(None) is None and EffectsConfig.create({"items": []}) is None
    plain = EditConfig.create(layout="center_crop", captions_enabled=False)
    same = EditConfig.create(layout="center_crop", captions_enabled=False, effects={"items": []})
    assert "effects" not in plain.snapshot() and same.fingerprint() == plain.fingerprint()
    moved = EditConfig.create(layout="center_crop", captions_enabled=False, effects=[FLASH])
    assert moved.snapshot()["effects"]["items"] == [{"kind": "flash", "at": 2.0}]
    assert moved.fingerprint() != plain.fingerprint()
    assert EditConfig.from_snapshot(moved.snapshot()) == moved


@pytest.mark.parametrize(
    "items",
    [
        [{"kind": "spin", "start": 0, "end": 1}],
        [{**ZOOM, "end": 0.6}],  # too short
        [{**ZOOM, "level": 4}],
        [{**ZOOM, "level": True}],
        [{**ZOOM, "x": 1.5}],
        [{**ZOOM, "style": "wobble"}],
        [{**ZOOM, "start": 2, "end": 1}],
        [{**ZOOM, "start": -1}],
        [ZOOM, {**ZOOM, "start": 1.0, "end": 2.0}],  # zooms overlap
        [SHAKE, {**SHAKE, "start": 2.0, "end": 2.5}],  # shakes overlap
        [{**SHAKE, "end": 9}],  # too long
        [{**SHAKE, "strength": "earthquake"}],
        [{"kind": "flash"}],
        [{"kind": "flash", "at": float("nan")}],
        [FLASH] * 41,
        "zoom",
    ],
)
def test_invalid_effects_are_refused(items):
    with pytest.raises(ValueError):
        EffectsConfig.create(items)


def test_a_zoom_and_a_shake_may_overlap_and_flashes_may_stack():
    effects = EffectsConfig.create([ZOOM, {**SHAKE, "start": 1.0}, FLASH, FLASH])
    assert len(effects.items) == 4


def test_effects_must_fit_the_short():
    effects = EffectsConfig.create([ZOOM, FLASH])
    effects.check(2.1)  # a flash near the end is simply cut there
    with pytest.raises(ValueError):
        effects.check(1.2)  # the zoom runs past the end
    with pytest.raises(ValueError):
        EffectsConfig.create([{"kind": "flash", "at": 3.0}]).check(3.0)


def test_unknown_effects_version_is_refused():
    with pytest.raises(ValueError):
        EffectsConfig.from_snapshot({"version": "effects_v0", "items": [FLASH]})


# --- the filtergraph --------------------------------------------------------------------


def test_graph_uses_only_formatted_numbers_and_known_filters():
    effects = EffectsConfig.create([ZOOM, SHAKE, FLASH])
    graph = effects_graph(effects, 29.97, 1080, 1920)
    assert graph.startswith("fps=29.97,zoompan=") and graph.endswith(",setsar=1")
    assert "eq=brightness=" in graph and "eval=frame" in graph
    assert "e-" not in graph and "nan" not in graph.lower()  # never an exponent or NaN
    z, x, y = zoom_expressions(effects)
    assert "0.8*" in z and "max(" in z  # level 1.8, and the shake's own zoom
    assert x.startswith("clip(") and "iw-iw/zoom" in x and "sin(" in x
    assert "cos(" in y
    assert flash_expression(effects).startswith("0.85*min(1,")


def test_without_zooms_or_shakes_no_zoompan_is_added():
    graph = effects_graph(EffectsConfig.create([FLASH]), 30, 1080, 1920)
    assert "zoompan" not in graph and graph.startswith("eq=")
    assert zoom_expressions(EffectsConfig.create([FLASH])) is None


def test_effects_follow_the_framing_and_keep_its_label():
    effects = EffectsConfig.create([FLASH])
    graph = with_effects("[0:v]scale=1080:1920,setsar=1[framed]", effects, 30)
    assert graph.startswith("[0:v]scale=1080:1920,setsar=1[base];[base]eq=")
    assert graph.endswith("[framed]") and graph.count("[framed]") == 1
    with pytest.raises(ValueError):
        with_effects("[0:v]scale=1080:1920[x]", effects, 30)
    with pytest.raises(ValueError):
        effects_graph(effects, 0, 1080, 1920)


def frame(path, at: float, size="108x192") -> np.ndarray:
    raw = subprocess.run(
        [FFMPEG, "-v", "error", "-ss", f"{at}", "-i", str(path), "-frames:v", "1",
         "-vf", f"scale={size}", "-f", "rawvideo", "-pix_fmt", "rgb24", "-"],
        check=True, capture_output=True,
    ).stdout  # fmt: skip
    w, h = (int(v) for v in size.split("x"))
    return np.frombuffer(raw, dtype=np.uint8).reshape(h, w, 3).astype(float)


@requires_ffmpeg
def test_real_filters_zoom_flash_and_shake_the_picture(tmp_path):
    source, target = tmp_path / "in.mp4", tmp_path / "out.mp4"
    subprocess.run(
        [FFMPEG, "-v", "error", "-y", "-f", "lavfi", "-i", "testsrc2=s=1080x1920:r=30:d=3",
         "-c:v", "libx264", "-preset", "ultrafast", str(source)],
        check=True,
    )  # fmt: skip
    effects = EffectsConfig.create(
        [
            {**ZOOM, "style": "punch"},
            {"kind": "flash", "at": 1.7},
            {**SHAKE, "start": 2.3, "end": 2.9},
        ]
    )
    graph = with_effects("[0:v]setsar=1[framed]", effects, 30)
    subprocess.run(
        [FFMPEG, "-v", "error", "-y", "-i", str(source), "-filter_complex", graph,
         "-map", "[framed]", "-c:v", "libx264", "-preset", "ultrafast", str(target)],
        check=True,
    )  # fmt: skip
    before, zoomed = frame(target, 0.2), frame(target, 1.0)
    original = frame(source, 1.0)
    assert np.abs(zoomed - original).mean() > 20  # the punch-in changed the picture
    assert np.abs(frame(target, 0.2) - frame(source, 0.2)).mean() < 8  # untouched before
    assert frame(target, 1.72).mean() > before.mean() + 60  # the flash is near white
    assert np.abs(frame(target, 2.6) - frame(source, 2.6)).mean() > 10  # shaken
    assert np.abs(frame(target, 2.95) - frame(source, 2.95)).mean() < 8  # and back


# --- the render ----------------------------------------------------------------------


def with_effects_config(db_session, edit, items):
    base = EditConfig.from_snapshot(edit.config)
    config = EditConfig.create(
        layout=base.layout.value,
        captions_enabled=base.captions_enabled,
        caption_style=base.caption_style.value if base.caption_style else None,
        caption_position=base.caption_position.value if base.caption_position else None,
        effects=items,
    )
    edit.config = config.snapshot()
    edit.config_fingerprint = config.fingerprint()
    db_session.commit()
    return edit


@requires_ffmpeg
def test_the_render_passes_the_effects_to_the_composer(db_session, settings, storage):  # noqa: F811
    edit = with_effects_config(db_session, make_edit(db_session, storage), [ZOOM, FLASH])
    composer = SpyComposer(db_session, edit)
    result = execute(edit, db_session, settings, storage, composer)
    assert result.status == ClipEditStatus.READY, result.error_message
    (call,) = composer.calls
    assert [e.kind.value for e in call["effects"].items] == ["zoom", "flash"]


@requires_ffmpeg
def test_an_effect_past_the_end_fails_safely(db_session, settings, storage):  # noqa: F811
    late = [{**ZOOM, "start": 5.0, "end": 6.0}]
    edit = with_effects_config(db_session, make_edit(db_session, storage), late)
    result = execute(edit, db_session, settings, storage, SpyComposer(db_session, edit))
    assert result.status == ClipEditStatus.FAILED and result.error_code == "invalid_effects"


@requires_ffmpeg
def test_real_render_with_effects_is_valid(db_session, settings, storage):  # noqa: F811
    edit = with_effects_config(db_session, make_edit(db_session, storage), [ZOOM, SHAKE, FLASH])
    result = run_clip_edit(
        edit.id, db_session, settings=settings, storage=storage, task_id="task-1"
    )
    assert result.status == ClipEditStatus.READY, result.error_message
    assert (result.width, result.height) == (1080, 1920)
    assert result.duration_seconds == pytest.approx(3.0, abs=0.3)
    rendered = storage.path_for(result.storage_key)
    assert frame(rendered, 2.07).mean() > frame(rendered, 0.2).mean() + 40  # the flash


# --- the API ---------------------------------------------------------------------------


@requires_ffmpeg
def test_api_accepts_effects_and_refuses_bad_ones(client, db_session):
    sign_up(client)
    ctx = ready_clip(db_session, "owner@example.com")
    body = {**BLUR_BOLD, "effects": {"items": [ZOOM, FLASH]}}
    created = client.post(ctx["base"], json=body)
    assert created.status_code == 201, created.text
    stored = created.json()["configuration"]["effects"]
    assert stored["version"] == EFFECTS_VERSION and len(stored["items"]) == 2
    assert client.post(ctx["base"], json=body).status_code == 200  # the same Short

    for bad in (
        {"items": [{**ZOOM, "start": 50, "end": 51}]},  # past the end of the clip
        {"items": [ZOOM, {**ZOOM, "start": 1.0, "end": 2.0}]},  # overlapping zooms
        {"items": [{**ZOOM, "level": 9}]},
        {"items": [{"kind": "spin", "start": 0, "end": 1}]},
        {"items": [{**FLASH, "filter": "drawtext"}]},
        {"items": [{**ZOOM, "x": 2}]},
    ):
        response = client.post(ctx["base"], json={**BLUR_BOLD, "effects": bad})
        assert response.status_code == 422, bad

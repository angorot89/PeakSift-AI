"""Facecam layouts: two boxes of the source frame placed as a split or an inset."""

import subprocess

import numpy as np
import pytest

from app.models import ClipEditStatus
from app.services.clip_edit.config import EditConfig, Layout
from app.services.clip_edit.facecam import (
    FACECAM_VERSION,
    INSET_BORDER,
    INSET_HEIGHT,
    INSET_TOP,
    INSET_WIDTH,
    FacecamRegions,
    facecam_graph,
)
from app.services.clip_edit.pipeline import run_clip_edit
from tests.media_fixtures import FFMPEG, requires_ffmpeg
from tests.test_clip_edit_api import ready_clip, sign_up
from tests.test_clip_edit_pipeline import (  # noqa: F401 (fixtures)
    SpyComposer,
    clean_media_root,
    execute,
    make_edit,
    settings,
    storage,
)

# On a 1920 × 1080 source: the facecam in the left half, the game in the right half. Shapes in
# fractions: w / h = slot aspect × 1080 / 1920 (1080:768 → 0.791, 1080:1152 → 0.527).
WIDE_SPLIT = {
    "face": {"x": 0.05, "y": 0.1, "w": 0.4, "h": 0.5057},
    "main": {"x": 0.52, "y": 0.0, "w": 0.4746, "h": 0.9},
}
# On a square source (the pipeline's 64 × 64 test clip).
SQUARE_SPLIT = {
    "face": {"x": 0.0, "y": 0.0, "w": 0.6, "h": 0.4267},
    "main": {"x": 0.2, "y": 0.3, "w": 0.5, "h": 0.5333},
}
SQUARE_INSET = {
    "face": {"x": 0.0, "y": 0.0, "w": 0.4, "h": 0.2996},
    "main": {"x": 0.2, "y": 0.0, "w": 0.5625, "h": 1.0},
}


def config(layout="split", regions=SQUARE_SPLIT, **extra):
    return EditConfig.create(layout=layout, captions_enabled=False, regions=regions, **extra)


# --- the section ---------------------------------------------------------------------


def test_regions_are_snapshotted_only_for_facecam_layouts():
    split = config()
    assert split.layout == Layout.SPLIT
    assert split.snapshot()["regions"] == {"version": FACECAM_VERSION, **SQUARE_SPLIT}
    assert EditConfig.from_snapshot(split.snapshot()) == split
    plain = EditConfig.create(layout="center_crop", captions_enabled=False)
    ignored = EditConfig.create(layout="center_crop", captions_enabled=False, regions=SQUARE_SPLIT)
    assert "regions" not in plain.snapshot() and ignored.fingerprint() == plain.fingerprint()
    assert config("facecam", SQUARE_INSET).fingerprint() != split.fingerprint()


@pytest.mark.parametrize(
    "regions",
    [
        None,
        {"face": SQUARE_SPLIT["face"]},
        {**SQUARE_SPLIT, "face": {"x": 0.8, "y": 0, "w": 0.4, "h": 0.3}},  # outside the frame
        {**SQUARE_SPLIT, "face": {"x": 0, "y": 0, "w": 0.01, "h": 0.01}},  # too small
        {**SQUARE_SPLIT, "face": {"x": "0", "y": 0, "w": 0.5, "h": 0.3}},
        {**SQUARE_SPLIT, "main": {"x": 0, "y": 0, "w": float("inf"), "h": 0.3}},
        "split",
    ],
)
def test_invalid_regions_are_refused(regions):
    with pytest.raises(ValueError):
        config(regions=regions)


def test_each_box_needs_its_slots_shape_on_the_source():
    config().regions.check("split", 64, 64)
    config("facecam", SQUARE_INSET).regions.check("facecam", 64, 64)
    with pytest.raises(ValueError, match="main box"):
        mixed = {"face": SQUARE_INSET["face"], "main": SQUARE_SPLIT["main"]}
        config("facecam", mixed).regions.check("facecam", 64, 64)
    with pytest.raises(ValueError):
        config().regions.check("split", 1920, 1080)  # square boxes on a wide frame
    with pytest.raises(ValueError):
        config().regions.check("split", 0, 0)
    FacecamRegions.create(WIDE_SPLIT).check("split", 1920, 1080)


def test_unknown_regions_version_is_refused():
    snapshot = config().snapshot()
    snapshot["regions"]["version"] = "facecam_v0"
    with pytest.raises(ValueError):
        EditConfig.from_snapshot(snapshot)


def test_graphs_crop_exactly_and_never_stretch():
    split = facecam_graph("split", FacecamRegions.create(SQUARE_SPLIT))
    assert "crop=w=iw*0.6:h=ih*0.4267:x=iw*0:y=ih*0" in split
    assert "scale=1080:768:force_original_aspect_ratio=increase,crop=1080:768" in split
    assert "vstack=inputs=2" in split and split.endswith("[framed]")
    inset = facecam_graph("facecam", FacecamRegions.create(SQUARE_INSET))
    assert f"crop={INSET_WIDTH}:{INSET_HEIGHT}" in inset and f"overlay=(W-w)/2:{INSET_TOP}" in inset
    assert "e-" not in split + inset


def pixels(path, at=0.5):
    raw = subprocess.run(
        [FFMPEG, "-v", "error", "-ss", f"{at}", "-i", str(path), "-frames:v", "1",
         "-f", "rawvideo", "-pix_fmt", "rgb24", "-"],
        check=True, capture_output=True,
    ).stdout  # fmt: skip
    return np.frombuffer(raw, dtype=np.uint8).reshape(1920, 1080, 3).astype(int)


@requires_ffmpeg
@pytest.mark.parametrize("layout", ["split", "facecam"])
def test_real_layouts_place_the_facecam_and_the_game(tmp_path, layout):
    # A wide source: red on the left (the camera), blue on the right (the game).
    source, target = tmp_path / "in.mp4", tmp_path / "out.mp4"
    subprocess.run(
        [FFMPEG, "-v", "error", "-y", "-f", "lavfi", "-i", "color=red:s=960x1080:d=1",
         "-f", "lavfi", "-i", "color=blue:s=960x1080:d=1", "-filter_complex", "hstack",
         "-c:v", "libx264", "-preset", "ultrafast", "-pix_fmt", "yuv420p", str(source)],
        check=True,
    )  # fmt: skip
    regions = WIDE_SPLIT
    if layout == "facecam":
        regions = {
            "face": {"x": 0.05, "y": 0.1, "w": 0.4, "h": 0.5326},  # 4:3 → 0.4 × 1920 / 1.335 / 1080
            "main": {"x": 0.55, "y": 0.0, "w": 0.3164, "h": 1.0},  # 9:16
        }
    boxes = FacecamRegions.create(regions)
    boxes.check(layout, 1920, 1080)
    subprocess.run(
        [FFMPEG, "-v", "error", "-y", "-i", str(source), "-filter_complex",
         facecam_graph(layout, boxes), "-map", "[framed]", "-c:v", "libx264",
         "-preset", "ultrafast", "-pix_fmt", "yuv420p", str(target)],
        check=True,
    )  # fmt: skip
    frame = pixels(target)
    red, blue = np.array([255, 0, 0]), np.array([0, 0, 255])
    if layout == "split":
        assert np.abs(frame[300, 540] - red).max() < 40  # the facecam on top
        assert np.abs(frame[1500, 540] - blue).max() < 40  # the game below
    else:
        middle = INSET_TOP + INSET_BORDER + INSET_HEIGHT // 2
        assert np.abs(frame[middle, 540] - red).max() < 40  # the inset
        assert np.abs(frame[INSET_TOP + 2, 540] - [255, 255, 255]).max() < 40  # its border
        assert np.abs(frame[1500, 540] - blue).max() < 40  # the game fills the rest
        assert np.abs(frame[60, 540] - blue).max() < 40


# --- the render ----------------------------------------------------------------------


def with_layout(db_session, edit, layout, regions):
    chosen = EditConfig.create(layout=layout, captions_enabled=False, regions=regions)
    edit.config, edit.config_fingerprint = chosen.snapshot(), chosen.fingerprint()
    edit.layout = layout
    db_session.commit()
    return edit


@requires_ffmpeg
def test_the_pipeline_passes_the_boxes(db_session, settings, storage):  # noqa: F811
    edit = with_layout(db_session, make_edit(db_session, storage), "split", SQUARE_SPLIT)
    composer = SpyComposer(db_session, edit)
    result = execute(edit, db_session, settings, storage, composer)
    assert result.status == ClipEditStatus.READY, result.error_message
    (call,) = composer.calls
    assert call["regions"] == FacecamRegions.create(SQUARE_SPLIT)


@requires_ffmpeg
@pytest.mark.parametrize(
    ("layout", "regions"), [("split", SQUARE_SPLIT), ("facecam", SQUARE_INSET)]
)
def test_real_render_of_a_facecam_layout(db_session, settings, storage, layout, regions):  # noqa: F811
    edit = with_layout(db_session, make_edit(db_session, storage), layout, regions)
    result = run_clip_edit(
        edit.id, db_session, settings=settings, storage=storage, task_id="task-1"
    )
    assert result.status == ClipEditStatus.READY, result.error_message
    assert (result.width, result.height) == (1080, 1920)


@requires_ffmpeg
def test_boxes_of_the_wrong_shape_fail_the_render_safely(db_session, settings, storage):  # noqa: F811
    edit = with_layout(db_session, make_edit(db_session, storage), "split", WIDE_SPLIT)
    result = run_clip_edit(
        edit.id, db_session, settings=settings, storage=storage, task_id="task-1"
    )
    assert result.status == ClipEditStatus.FAILED and result.error_code == "invalid_regions"


# --- the API ---------------------------------------------------------------------------


def test_api_checks_the_boxes_against_the_clip(client, db_session):
    sign_up(client)
    ctx = ready_clip(db_session, "owner@example.com")
    ctx["clip"].width, ctx["clip"].height = 1920, 1080
    db_session.commit()
    body = {"layout": "split", "captions_enabled": False, "regions": WIDE_SPLIT}
    created = client.post(ctx["base"], json=body)
    assert created.status_code == 201, created.text
    assert created.json()["configuration"]["regions"]["version"] == FACECAM_VERSION
    assert client.post(ctx["base"], json=body).status_code == 200

    for bad in (
        {**body, "regions": SQUARE_SPLIT},  # the wrong shape for this clip
        {**body, "regions": None},
        {**body, "regions": {**WIDE_SPLIT, "face": {**WIDE_SPLIT["face"], "x": 1.2}}},
        {**body, "regions": {**WIDE_SPLIT, "extra": 1}},
    ):
        assert client.post(ctx["base"], json=bad).status_code == 422, bad

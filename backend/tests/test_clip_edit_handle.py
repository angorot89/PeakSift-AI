"""The handle tag: the creator's @handle in a corner of the Short."""

import pytest

from app.models import ClipEditStatus
from app.services.clip_edit.config import EditConfig
from app.services.clip_edit.handle import (
    HANDLE_VERSION,
    HandleConfig,
    clean_handle,
    handle_ass,
)
from app.services.clip_edit.pipeline import run_clip_edit
from tests.media_fixtures import requires_ffmpeg, requires_libass
from tests.test_clip_edit_api import BLUR_BOLD, ready_clip, sign_up
from tests.test_clip_edit_pipeline import (  # noqa: F401 (fixtures)
    SpyComposer,
    clean_media_root,
    execute,
    make_edit,
    settings,
    storage,
)


def test_handles_are_cleaned_and_snapshotted():
    assert clean_handle("  @Peak.Sift_AI ") == "Peak.Sift_AI"
    assert clean_handle("مرحبا") == "مرحبا"
    tag = HandleConfig.create({"text": "@peaksift", "corner": "bottom_right", "timing": "whole"})
    assert tag.snapshot() == {
        "version": HANDLE_VERSION,
        "text": "peaksift",
        "corner": "bottom_right",
        "timing": "whole",
    }
    assert HandleConfig.from_snapshot(tag.snapshot()) == tag
    default = HandleConfig.create({"text": "peaksift"})
    assert (default.corner.value, default.timing.value) == ("top_left", "opening")


@pytest.mark.parametrize(
    "value",
    [
        {"text": ""},
        {"text": "@"},
        {"text": "two words"},
        {"text": "{\\b1}x"},
        {"text": "a" * 31},
        {"text": 5},
        {"text": "ok", "corner": "middle"},
        {"text": "ok", "timing": "forever"},
        "peaksift",
    ],
)
def test_invalid_handles_are_refused(value):
    with pytest.raises(ValueError):
        HandleConfig.create(value)


def test_no_handle_keeps_earlier_fingerprints():
    plain = EditConfig.create(layout="center_crop", captions_enabled=False)
    assert "handle" not in plain.snapshot()
    tagged = EditConfig.create(layout="center_crop", captions_enabled=False, handle={"text": "x"})
    assert tagged.fingerprint() != plain.fingerprint()
    assert EditConfig.from_snapshot(tagged.snapshot()) == tagged


def test_the_tag_is_a_boxed_label_in_its_corner_for_its_time():
    opening = HandleConfig.create({"text": "peak_sift", "corner": "top_right"})
    style, event = handle_ass(opening, font_family="Noto Sans", short_seconds=20)
    assert style.startswith("Style: Handle,Noto Sans,40,") and ",3,10,0,9," in style
    assert event.startswith("Dialogue: 2,0:00:00.00,0:00:03.00,Handle,") and "@peak_sift" in event
    whole = HandleConfig.create({"text": "x", "corner": "bottom_left", "timing": "whole"})
    _, event = handle_ass(whole, font_family="Noto Sans", short_seconds=12.5)
    assert ",0:00:12.50,Handle," in event
    assert opening.seconds(2.0) == 2.0  # never past the end


def with_handle(db_session, edit, handle):
    base = EditConfig.from_snapshot(edit.config)
    config = EditConfig.create(
        layout=base.layout.value,
        captions_enabled=base.captions_enabled,
        caption_style=base.caption_style.value if base.caption_style else None,
        caption_position=base.caption_position.value if base.caption_position else None,
        handle=handle,
    )
    edit.config, edit.config_fingerprint = config.snapshot(), config.fingerprint()
    db_session.commit()
    return edit


@requires_ffmpeg
def test_the_render_draws_the_tag_even_without_captions(db_session, settings, storage):  # noqa: F811
    edit = make_edit(db_session, storage, captions=False)
    edit = with_handle(db_session, edit, {"text": "peaksift", "timing": "whole"})
    composer = SpyComposer(db_session, edit)
    result = execute(edit, db_session, settings, storage, composer)
    assert result.status == ClipEditStatus.READY, result.error_message
    (call,) = composer.calls
    assert call["captions"] is True and "@peaksift" in composer.captions_text


@requires_libass
def test_real_render_with_a_tag_is_valid(db_session, settings, storage):  # noqa: F811
    edit = with_handle(db_session, make_edit(db_session, storage), {"text": "peaksift"})
    result = run_clip_edit(
        edit.id, db_session, settings=settings, storage=storage, task_id="task-1"
    )
    assert result.status == ClipEditStatus.READY, result.error_message


def test_api_accepts_a_handle_and_refuses_bad_ones(client, db_session):
    sign_up(client)
    ctx = ready_clip(db_session, "owner@example.com")
    body = {**BLUR_BOLD, "handle": {"text": "@peaksift", "corner": "top_right"}}
    created = client.post(ctx["base"], json=body)
    assert created.status_code == 201, created.text
    assert created.json()["configuration"]["handle"]["text"] == "peaksift"
    for bad in ({"text": "two words"}, {"text": "x", "corner": "left"}, {"text": "x", "font": "y"}):
        assert client.post(ctx["base"], json={**BLUR_BOLD, "handle": bad}).status_code == 422

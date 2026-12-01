"""The hook clip (teaser): a moment of the clip plays first, as the start of the Short."""

from collections import namedtuple

import pytest

from app.models import ClipEditStatus
from app.services.clip_edit.censor import CensoredWord, audio_ranges
from app.services.clip_edit.config import EditConfig
from app.services.clip_edit.cuts import CutsConfig
from app.services.clip_edit.pipeline import run_clip_edit
from app.services.clip_edit.teaser import TEASER_VERSION, ShortTimeline, TeaserConfig
from tests.media_fixtures import requires_ffmpeg
from tests.test_clip_edit_api import BLUR_BOLD, ready_clip, sign_up
from tests.test_clip_edit_pipeline import (  # noqa: F401 (fixtures)
    SpyComposer,
    clean_media_root,
    execute,
    make_edit,
    settings,
    storage,
)

Word = namedtuple("Word", "text start end")
Point = namedtuple("Point", "timestamp center_x center_y crop_width crop_height")


def test_teaser_is_rounded_snapshotted_and_lengthens_the_short():
    teaser = TeaserConfig.create({"start": 1.504, "end": 3.0})
    assert teaser.snapshot() == {"version": TEASER_VERSION, "start": 1.5, "end": 3.0}
    assert TeaserConfig.from_snapshot(teaser.snapshot()) == teaser
    config = EditConfig.create(layout="fit", captions_enabled=False, teaser={"start": 2, "end": 4})
    assert config.output_seconds(10.0) == pytest.approx(12.0)
    cut = EditConfig.create(
        layout="fit", captions_enabled=False, teaser={"start": 2, "end": 4}, cuts=[[5, 7]]
    )
    assert cut.output_seconds(10.0) == pytest.approx(10.0)
    plain = EditConfig.create(layout="fit", captions_enabled=False)
    assert "teaser" not in plain.snapshot() and plain.timeline(10.0) is None
    assert config.fingerprint() != plain.fingerprint()


@pytest.mark.parametrize(
    "value",
    [
        {"start": 0, "end": 0.5},
        {"start": 0, "end": 6},
        {"start": -1, "end": 1},
        {"start": 3, "end": 2},
        {"start": "1", "end": 2},
        {"start": float("nan"), "end": 2},
        "teaser",
    ],
)
def test_invalid_teasers_are_refused(value):
    with pytest.raises(ValueError):
        TeaserConfig.create(value)


def test_the_teaser_must_be_inside_the_clip():
    TeaserConfig.create({"start": 8, "end": 10}).check(10.0)
    with pytest.raises(ValueError):
        TeaserConfig.create({"start": 8, "end": 10.5}).check(10.0)


def test_source_data_is_copied_into_the_teaser():
    timeline = ShortTimeline.build(10.0, CutsConfig.create([[5, 7]]), TeaserConfig(6.0, 8.0))
    assert timeline.kept == [(6.0, 8.0), (0.0, 5.0), (7.0, 10.0)]
    assert timeline.duration == pytest.approx(10.0)
    assert [tuple(round(v, 3) for v in span) for span in timeline.spans(7.5, 7.8)] == [
        (1.5, 1.8),
        (7.5, 7.8),
    ]
    assert timeline.spans(5.5, 5.9) == []  # cut, and not in the teaser
    words = [Word("hi", 1.0, 1.4), Word("wow", 7.2, 7.6)]
    moved = timeline.remap_words(words, lambda w, s, e: Word(w.text, s, e))
    assert [w.text for w in moved] == ["wow", "hi", "wow"]  # in time order, copied
    assert moved[0].start == pytest.approx(1.2)


def test_the_framing_path_follows_every_piece():
    timeline = ShortTimeline.build(10.0, None, TeaserConfig(6.0, 8.0))
    points = [Point(0.0, 0.2, 0.5, 0.3, 1), Point(10.0, 0.8, 0.5, 0.3, 1)]
    moved = timeline.remap_crop_points(points)
    assert moved[0].timestamp == 0 and moved[0].center_x == pytest.approx(0.56)  # source at 6 s
    assert any(p.timestamp == 2.0 and p.center_x == pytest.approx(0.2) for p in moved)


def test_censored_words_are_bleeped_wherever_they_are_heard():
    timeline = ShortTimeline.build(10.0, None, TeaserConfig(6.0, 8.0))
    ranges = audio_ranges([CensoredWord(7.0, 7.3, "x")], 10.0, None, timeline)
    assert ranges == [(0.94, 1.36), (8.94, 9.36)]


def with_teaser(db_session, edit, teaser, **extra):
    base = EditConfig.from_snapshot(edit.config)
    config = EditConfig.create(
        layout=base.layout.value,
        captions_enabled=base.captions_enabled,
        caption_style=base.caption_style.value if base.caption_style else None,
        caption_position=base.caption_position.value if base.caption_position else None,
        teaser=teaser,
        **extra,
    )
    edit.config, edit.config_fingerprint = config.snapshot(), config.fingerprint()
    db_session.commit()
    return edit


@requires_ffmpeg
def test_the_render_plays_the_teaser_first_with_its_captions(db_session, settings, storage):  # noqa: F811
    edit = with_teaser(db_session, make_edit(db_session, storage), {"start": 1.5, "end": 2.9})
    composer = SpyComposer(db_session, edit)
    result = execute(edit, db_session, settings, storage, composer)
    assert result.status == ClipEditStatus.READY, result.error_message
    (call,) = composer.calls
    assert call["source"].name.startswith("tightened")
    dialogues = [
        line for line in composer.captions_text.splitlines() if line.startswith("Dialogue")
    ]
    assert dialogues[0].startswith("Dialogue: 0,0:00:00.00")  # the teaser's own words first
    assert (
        sum(line.endswith("this is the") for line in dialogues) == 2
    )  # heard twice, captioned twice


@requires_ffmpeg
def test_a_teaser_past_the_clip_fails_safely(db_session, settings, storage):  # noqa: F811
    edit = with_teaser(db_session, make_edit(db_session, storage), {"start": 2.5, "end": 4.5})
    result = execute(edit, db_session, settings, storage, SpyComposer(db_session, edit))
    assert result.status == ClipEditStatus.FAILED and result.error_code == "invalid_teaser"


@requires_ffmpeg
def test_real_render_with_a_teaser_is_longer_by_the_teaser(db_session, settings, storage):  # noqa: F811
    edit = with_teaser(db_session, make_edit(db_session, storage), {"start": 1.0, "end": 2.5})
    result = run_clip_edit(
        edit.id, db_session, settings=settings, storage=storage, task_id="task-1"
    )
    assert result.status == ClipEditStatus.READY, result.error_message
    assert result.duration_seconds == pytest.approx(4.5, abs=0.3)


def test_api_accepts_a_teaser_inside_the_clip(client, db_session):
    sign_up(client)
    ctx = ready_clip(db_session, "owner@example.com")  # a 20 s clip
    created = client.post(ctx["base"], json={**BLUR_BOLD, "teaser": {"start": 12, "end": 15}})
    assert created.status_code == 201, created.text
    assert created.json()["configuration"]["teaser"] == {
        "version": TEASER_VERSION,
        "start": 12.0,
        "end": 15.0,
    }
    for bad in ({"start": 18, "end": 22}, {"start": 1, "end": 9}, {"start": 1}, {"at": 2}):
        assert client.post(ctx["base"], json={**BLUR_BOLD, "teaser": bad}).status_code == 422

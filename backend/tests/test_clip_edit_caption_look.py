"""Caption extras: caption size, hidden punctuation and the creator's big words."""

import uuid

import pytest

from app.models import ClipEditStatus
from app.services.clip_edit.caption_look import (
    CAPTION_LOOK_VERSION,
    CaptionLook,
    strip_punctuation,
    without_punctuation,
)
from app.services.clip_edit.caption_v2 import BIG_WORD_SCALE, build_dynamic_ass, rules_for
from app.services.clip_edit.config import DynamicPreset, EditConfig
from app.services.clip_edit.dynamic_cues import CueWord, SourceWord, WordCue, build_word_cues
from tests.test_caption_track_api import clip_with_file, complete
from tests.test_clip_edit_api import ready_clip, sign_up
from tests.test_clip_edit_pipeline import SpyComposer, execute
from tests.test_clip_edit_pipeline import make_edit as make_pipeline_edit
from tests.test_dynamic_caption_edits import (  # noqa: F401 (fixtures)
    add_completed_track,
    clean_media_root,
    config,
    settings,
    storage,
    use_config,
)

TRACK = "6b0f7d4e-8a9c-4a57-9a51-2f8f0f2a1c11"
WORDS = [("Wait,", 0.4, 0.9), ("this", 0.9, 1.2), ("is", 1.2, 1.4), ("huge!", 1.4, 1.9)]

# --- the section ---------------------------------------------------------------------


def test_the_look_is_validated_sorted_and_snapshotted():
    look = CaptionLook.create(
        {"size": "large", "hide_punctuation": True, "track_id": TRACK, "big_words": [3, 0, 3]}
    )
    assert look.big_words == (0, 3) and look.scale == 1.15
    assert look.snapshot() == {
        "version": CAPTION_LOOK_VERSION,
        "size": "large",
        "hide_punctuation": True,
        "track_id": TRACK,
        "big_words": [0, 3],
    }
    assert CaptionLook.from_snapshot(look.snapshot()) == look
    small = CaptionLook.create({"size": "small", "track_id": TRACK})
    assert small.snapshot() == {
        "version": CAPTION_LOOK_VERSION,
        "size": "small",
        "hide_punctuation": False,
    }


def test_the_default_look_is_no_section_and_earlier_edits_keep_their_fingerprint():
    plain = config(caption_timing="phrase_fallback")
    same = config(
        caption_timing="phrase_fallback", caption_look={"size": "medium", "big_words": []}
    )
    assert "caption_look" not in plain.snapshot() and same.fingerprint() == plain.fingerprint()
    bigger = config(caption_timing="phrase_fallback", caption_look={"size": "large"})
    assert bigger.snapshot()["caption_look"]["size"] == "large"
    assert EditConfig.from_snapshot(bigger.snapshot()) == bigger
    assert bigger.fingerprint() != plain.fingerprint()


def test_the_look_belongs_to_dynamic_captions_only():
    off = EditConfig.create(
        layout="center_crop", captions_enabled=False, caption_look={"size": "large"}
    )
    classic = EditConfig.create(
        layout="center_crop", captions_enabled=True, caption_style="bold",
        caption_look={"size": "large"},
    )  # fmt: skip
    assert off.caption_look is None and classic.caption_look is None


def test_big_words_need_word_synced_captions_from_the_same_track():
    words = {"track_id": TRACK, "big_words": [1]}
    assert config(caption_track_id=TRACK, caption_look=words).caption_look.big_words == (1,)
    with pytest.raises(ValueError, match="word-synced"):
        config(caption_timing="phrase_fallback", caption_look=words)
    with pytest.raises(ValueError, match="word-synced"):
        config(caption_track_id=str(uuid.uuid4()), caption_look=words)


@pytest.mark.parametrize(
    "value",
    [
        {"size": "huge"},
        {"hide_punctuation": "yes"},
        {"big_words": [1]},  # no track
        {"track_id": TRACK, "big_words": [-1]},
        {"track_id": TRACK, "big_words": [True]},
        {"track_id": TRACK, "big_words": ["1"]},
        {"track_id": TRACK, "big_words": list(range(61))},
        "large",
    ],
)
def test_invalid_looks_are_refused(value):
    with pytest.raises(ValueError):
        CaptionLook.create(value)


# --- punctuation -------------------------------------------------------------------------


def test_punctuation_is_left_out_at_the_edges_of_words_only():
    assert strip_punctuation("huge!") == "huge"
    assert strip_punctuation("«wow»,") == "wow"
    assert strip_punctuation("don't") == "don't" and strip_punctuation("U.S.") == "U.S"
    assert strip_punctuation("well-known.") == "well-known" and strip_punctuation("…") == ""
    assert strip_punctuation("لماذا؟") == "لماذا"


def test_hiding_punctuation_keeps_cues_and_timing_and_drops_punctuation_only_words():
    words = (CueWord("Wait,", 0, 1), CueWord("…", 1, 2), CueWord("go!", 2, 3), CueWord("—", 3, 4))
    cue = WordCue(0, 4, words, (0, 2), timed=True)
    (out,) = without_punctuation([cue])
    assert [w.text for w in out.words] == ["Wait", "go", "—"]
    assert out.lines == (0, 1) and (out.start, out.end) == (0, 4)
    assert [(w.start, w.end) for w in out.words] == [(0, 1), (2, 3), (3, 4)]
    alone = WordCue(0, 1, (CueWord("…", 0, 1),), (0,), timed=False)
    assert without_punctuation([alone]) == []


# --- size and big words in the layout and the subtitle file ----------------------------


def test_a_larger_size_fits_fewer_words_per_line_and_big_words_measure_wider():
    normal = rules_for(DynamicPreset.FOCUS, 60)
    large = rules_for(DynamicPreset.FOCUS, 60, size_scale=1.15)
    assert large.measure("payoff") == pytest.approx(normal.measure("payoff") * 1.15)
    text = "a b c d e f g h i j k l m n o p q r s t u v w x y z".split()
    words = [SourceWord(t * 4, i * 0.1, i * 0.1 + 0.1) for i, t in enumerate(text[:6])]
    one = build_word_cues(words, clip_duration=5, rules=normal)
    big = [SourceWord(w.text, w.start, w.end, big=True) for w in words]
    wider = build_word_cues(big, clip_duration=5, rules=normal)
    assert len(wider) >= len(one) and all(w.big for c in wider for w in c.words)
    assert normal.big_scale == BIG_WORD_SCALE


def test_the_subtitle_file_draws_the_size_and_big_words():
    words = (CueWord("this", 0, 1), CueWord("huge", 1, 2, big=True))
    cue = WordCue(0, 2, words, (0,), timed=True)
    common = {"alignment": 2, "margin_v": 300, "margin_h": 60, "font_family": "Noto Sans"}
    ass = build_dynamic_ass([cue], preset=DynamicPreset.FOCUS, size_scale=1.15, **common)
    assert "Style: Dynamic,Noto Sans,129," in ass  # 112 × 1.15
    big = round(129 * BIG_WORD_SCALE)
    events = [line for line in ass.splitlines() if line.startswith("Dialogue:")]
    assert len(events) == 2 and all(f"{{\\fs{big}}}" in e and "{\\fs129}" in e for e in events)
    assert f"{{\\fs{big}}}{{\\1c" in events[1]  # spoken and big: the emphasis inside the size
    plain = build_dynamic_ass([cue], preset=DynamicPreset.FOCUS, **common)
    assert "Style: Dynamic,Noto Sans,112," in plain


# --- the render ----------------------------------------------------------------------


def look_edit(db, store, look, **kwargs):
    edit = make_pipeline_edit(db, store, captions=False)
    track = add_completed_track(db, edit.clip, WORDS)
    if look.get("big_words"):
        look = {**look, "track_id": track.id}
    cfg = config(caption_track_id=track.id, caption_look=look, **kwargs)
    return use_config(db, edit, cfg), track


def test_the_render_hides_punctuation_and_draws_big_words_larger(db_session, settings, storage):  # noqa: F811
    edit, _ = look_edit(
        db_session, storage, {"size": "large", "hide_punctuation": True, "big_words": [3]}
    )
    composer = SpyComposer(db_session, edit)
    result = execute(edit, db_session, settings, storage, composer)
    assert result.status == ClipEditStatus.READY, result.error_message
    text = composer.captions_text
    assert "Style: Dynamic,Noto Sans,129," in text
    events = [line for line in text.splitlines() if line.startswith("Dialogue: 0,")]
    assert events and all("Wait," not in e and "huge!" not in e for e in events)
    assert all("Wait" in e and "{\\fs168}" in e for e in events)


def test_a_big_word_the_track_no_longer_has_fails_safely(db_session, settings, storage):  # noqa: F811
    edit, _ = look_edit(db_session, storage, {"big_words": [99]})
    result = execute(edit, db_session, settings, storage, SpyComposer(db_session, edit))
    assert result.status == ClipEditStatus.FAILED and result.error_code == "big_words_unavailable"


# --- the API and the preview -------------------------------------------------------------


def test_api_accepts_big_words_of_the_captions_track(client, db_session):
    sign_up(client)
    ctx = ready_clip(db_session, "owner@example.com")
    track = add_completed_track(db_session, ctx["clip"], WORDS)
    body = {
        "layout": "blur_background",
        "captions_enabled": True,
        "caption_style": "focus",
        "caption_timing": "aligned_word",
        "caption_track_id": str(track.id),
    }
    look = {"size": "small", "hide_punctuation": True, "track_id": str(track.id), "big_words": [3]}
    created = client.post(ctx["base"], json={**body, "caption_look": look})
    assert created.status_code == 201, created.text
    assert created.json()["configuration"]["caption_look"]["big_words"] == [3]
    missing = {**look, "big_words": [99]}
    assert client.post(ctx["base"], json={**body, "caption_look": missing}).status_code == 409
    for bad in (
        {**look, "size": "huge"},
        {**look, "big_words": ["3"]},
        {**look, "colour": "red"},
        {**look, "track_id": str(uuid.uuid4())},  # not the captions' track
    ):
        assert client.post(ctx["base"], json={**body, "caption_look": bad}).status_code == 422


def test_the_preview_shows_the_size_big_words_and_hidden_punctuation(client, db_session, storage):  # noqa: F811
    sign_up(client)
    ctx = clip_with_file(db_session, storage)
    track_id = client.post(ctx["base"]).json()["id"]
    complete(db_session, track_id, words=("Nobody", "tells", "you."))
    url = f"{ctx['clip_base']}/caption-preview"
    params = {"style": "focus", "track_id": track_id}
    data = client.get(url, params={**params, "hide_punctuation": True, "big": [2]}).json()
    words = [w for c in data["cues"] for line in c["lines"] for w in line]
    assert [(w["text"], w["big"]) for w in words] == [
        ("Nobody", False),
        ("tells", False),
        ("you", True),
    ]
    assert client.get(url, params={**params, "size": "huge"}).status_code == 422
    assert client.get(url, params={**params, "big": [9]}).status_code == 409
    phrase = {"style": "focus", "timing": "phrase_fallback"}
    assert client.get(url, params={**phrase, "big": [1], "track_id": track_id}).status_code == 409

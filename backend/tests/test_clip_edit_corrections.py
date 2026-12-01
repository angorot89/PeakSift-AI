"""Caption corrections: the creator's text for recognized words, in the captions only."""

import pytest

from app.models import ClipEditStatus
from app.services.clip_edit.config import EditConfig
from app.services.clip_edit.corrections import (
    CORRECTIONS_VERSION,
    CorrectedWord,
    CorrectionsConfig,
    check_corrections,
    clean_text,
    correct_texts,
)
from tests.media_fixtures import requires_ffmpeg
from tests.test_clip_edit_api import BLUR_BOLD, ready_clip, sign_up
from tests.test_clip_edit_censor import WORDS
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

# --- the section ---------------------------------------------------------------------


def test_corrections_are_cleaned_sorted_and_snapshotted():
    fixes = CorrectionsConfig.create(
        {"track_id": TRACK, "words": [{"i": 6, "text": "  pay   off "}, {"i": 2, "text": "fronds"}]}
    )
    assert fixes.words == ((2, "fronds"), (6, "pay off"))
    assert fixes.snapshot() == {
        "version": CORRECTIONS_VERSION,
        "track_id": TRACK,
        "words": [{"i": 2, "text": "fronds"}, {"i": 6, "text": "pay off"}],
    }
    assert CorrectionsConfig.from_snapshot(fixes.snapshot()) == fixes


def test_no_corrections_is_no_section_and_earlier_edits_keep_their_fingerprint():
    plain = EditConfig.create(layout="center_crop", captions_enabled=False)
    empty = EditConfig.create(
        layout="center_crop", captions_enabled=False, corrections={"track_id": TRACK, "words": []}
    )
    assert "corrections" not in plain.snapshot() and empty.fingerprint() == plain.fingerprint()
    fixed = EditConfig.create(
        layout="center_crop",
        captions_enabled=False,
        corrections={"track_id": TRACK, "words": [{"i": 1, "text": "where"}]},
    )
    assert fixed.snapshot()["corrections"]["words"] == [{"i": 1, "text": "where"}]
    assert EditConfig.from_snapshot(fixed.snapshot()) == fixed


@pytest.mark.parametrize(
    "value",
    [
        {"track_id": TRACK, "words": [{"i": 1, "text": ""}]},
        {"track_id": TRACK, "words": [{"i": 1, "text": "   "}]},
        {"track_id": TRACK, "words": [{"i": 1, "text": "x" * 41}]},
        {"track_id": TRACK, "words": [{"i": 1, "text": "bad\x00word"}]},
        {"track_id": TRACK, "words": [{"i": -1, "text": "a"}]},
        {"track_id": TRACK, "words": [{"i": True, "text": "a"}]},
        {"track_id": TRACK, "words": [{"i": 1, "text": 5}]},
        {"track_id": "nope", "words": [{"i": 1, "text": "a"}]},
        {"words": [{"i": 1, "text": "a"}]},
        {"track_id": TRACK, "words": [{"i": i, "text": "a"} for i in range(301)]},
        "words",
    ],
)
def test_invalid_corrections_are_refused(value):
    with pytest.raises(ValueError):
        CorrectionsConfig.create(value)


def test_text_is_the_creators_own_words():
    assert clean_text("PeakSift\n\tAI") == "PeakSift AI"
    assert clean_text("مرحبا") == "مرحبا"


def test_corrected_words_come_only_from_the_track():
    fixes = CorrectionsConfig.create({"track_id": TRACK, "words": [{"i": 2, "text": "fronds"}]})
    rows = [(i, s, e, t) for i, (t, s, e) in enumerate(WORDS)]
    (word,) = check_corrections(rows, fixes, 3.0, 0.05)
    assert word == CorrectedWord(2, 0.8, 1.4, "friends,", "fronds")
    with pytest.raises(ValueError):
        check_corrections(rows[:2], fixes, 3.0, 0.05)  # the word is gone
    with pytest.raises(ValueError):
        check_corrections(rows, fixes, 1.0, 0.05)  # it ends after the clip


def test_a_correction_replaces_the_nearest_matching_word_and_keeps_punctuation():
    spans = [(0.0, 1.5, "Hello there friends,"), (1.5, 3.0, "my friends are here")]
    word = CorrectedWord(2, 0.8, 1.4, "friends,", "fronds")
    assert correct_texts(spans, [word]) == ["Hello there fronds,", "my friends are here"]
    typed = CorrectedWord(2, 0.8, 1.4, "friends,", "fronds!")
    assert correct_texts(spans, [typed])[0] == "Hello there fronds!,"
    far = CorrectedWord(2, 9.0, 9.4, "friends", "fronds")
    assert correct_texts(spans, [far]) == [s[2] for s in spans]
    both = [word, CorrectedWord(9, 1.6, 1.9, "friends", "pals")]
    assert correct_texts(spans, both) == ["Hello there fronds,", "my pals are here"]


# --- the render ----------------------------------------------------------------------


def with_corrections(db_session, edit, words, *, censor=None, **extra):
    track = add_completed_track(db_session, edit.clip, WORDS)
    base = EditConfig.from_snapshot(edit.config)
    config = EditConfig.create(
        layout=base.layout.value,
        captions_enabled=base.captions_enabled,
        caption_style=base.caption_style.value if base.caption_style else None,
        caption_position=base.caption_position.value if base.caption_position else None,
        corrections={"track_id": track.id, "words": words},
        censor={"track_id": track.id, "words": censor} if censor else None,
        **extra,
    )
    edit.config = config.snapshot()
    edit.config_fingerprint = config.fingerprint()
    db_session.commit()
    return edit


@requires_ffmpeg
def test_the_captions_show_the_correction(db_session, settings, storage):  # noqa: F811
    edit = with_corrections(
        db_session, make_edit(db_session, storage), [{"i": 2, "text": "fronds"}]
    )
    composer = SpyComposer(db_session, edit)
    result = execute(edit, db_session, settings, storage, composer)
    assert result.status == ClipEditStatus.READY, result.error_message
    assert "fronds" in composer.captions_text and "friends" not in composer.captions_text


@requires_ffmpeg
def test_a_corrected_and_censored_word_is_masked_in_its_new_spelling(db_session, settings, storage):  # noqa: E501, F811
    edit = with_corrections(
        db_session, make_edit(db_session, storage), [{"i": 2, "text": "fronds"}], censor=[2]
    )
    composer = SpyComposer(db_session, edit)
    result = execute(edit, db_session, settings, storage, composer)
    assert result.status == ClipEditStatus.READY, result.error_message
    assert "f*****" in composer.captions_text
    assert "fronds" not in composer.captions_text and "friends" not in composer.captions_text


@requires_ffmpeg
def test_a_corrected_word_the_track_no_longer_has_fails_safely(db_session, settings, storage):  # noqa: F811
    edit = with_corrections(db_session, make_edit(db_session, storage), [{"i": 99, "text": "x"}])
    result = execute(edit, db_session, settings, storage, SpyComposer(db_session, edit))
    assert result.status == ClipEditStatus.FAILED
    assert result.error_code == "corrected_words_unavailable"


# --- the API ---------------------------------------------------------------------------


def test_api_accepts_corrections_of_a_completed_track(client, db_session):
    sign_up(client)
    ctx = ready_clip(db_session, "owner@example.com")
    track = add_completed_track(db_session, ctx["clip"], WORDS)
    fix = {"track_id": str(track.id), "words": [{"i": 2, "text": "fronds"}]}
    created = client.post(ctx["base"], json={**BLUR_BOLD, "corrections": fix})
    assert created.status_code == 201, created.text
    assert created.json()["configuration"]["corrections"]["words"] == [{"i": 2, "text": "fronds"}]

    missing = {**fix, "words": [{"i": 99, "text": "x"}]}
    assert client.post(ctx["base"], json={**BLUR_BOLD, "corrections": missing}).status_code == 409
    other = ready_clip(db_session, "owner@example.com")
    foreign = add_completed_track(db_session, other["clip"], WORDS)
    elsewhere = {**fix, "track_id": str(foreign.id)}
    refused = client.post(ctx["base"], json={**BLUR_BOLD, "corrections": elsewhere})
    assert refused.status_code == 409 and str(foreign.id) not in refused.text
    for bad in (
        {**fix, "words": [{"i": 2, "text": ""}]},
        {**fix, "words": [{"i": "2", "text": "a"}]},
        {**fix, "words": [{"i": 2, "text": "a", "style": "red"}]},
        {"words": [{"i": 2, "text": "a"}]},
    ):
        assert client.post(ctx["base"], json={**BLUR_BOLD, "corrections": bad}).status_code == 422

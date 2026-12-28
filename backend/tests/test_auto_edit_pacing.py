from dataclasses import replace

from app.core.config import get_settings
from app.services.audio_mix.config import AudioMix, SfxCue
from app.services.auto_edit.config import AutoEditRequest
from app.services.auto_edit.pacing import pace
from app.services.clip_edit.config import EditConfig

BASE = EditConfig.create(layout="fit", captions_enabled=False)
WORDS = [(0, 1), (1.1, 2), (3.5, 4), (8, 9), (10, 11)]


def test_cuts_preserve_words_and_skip_uncertain_long_gaps():
    result = pace(BASE, 15, WORDS, tighten=True, zoom=True)
    assert result.cuts.removed == ((2.2, 3.3), (9.2, 9.8))
    assert result.effects.items[0].level == 1.1
    assert EditConfig.from_snapshot(result.snapshot()) == result
    assert pace(result, 15, WORDS, tighten=True, zoom=True) == result


def test_no_guesses_or_oversized_cuts():
    for words in ([], [(0, 1), (12, 14)], [(0, 1), (2, 99)]):
        assert pace(BASE, 15, words, tighten=True, zoom=False) == BASE
    assert pace(BASE, 2, [], tighten=False, zoom=True) == BASE
    assert pace(BASE, 15, WORDS, tighten=False, zoom=True).cuts is None
    result = pace(BASE, 15, [(i, i + 0.5) for i in range(0, 15, 2)], tighten=True, zoom=False)
    assert result.cuts.output_duration(15) >= 12


def test_cues_keep_their_position():
    audio = AudioMix(sfx=(SfxCue(at_seconds=5, asset_id="cue"),))
    result = pace(replace(BASE, audio=audio), 15, WORDS, tighten=True, zoom=False)
    assert result.cuts.removed == ((9.2, 9.8),)
    assert result.audio == audio


def test_default_snapshots_and_fingerprints_stay_compatible():
    original = AutoEditRequest.from_settings(get_settings(), recipe="clean")
    assert {"tighten", "zoom"}.isdisjoint(original.snapshot())
    assert AutoEditRequest.from_snapshot(original.snapshot()) == original
    changed = replace(original, tighten=True, zoom=True)
    assert changed.snapshot() != original.snapshot()
    assert AutoEditRequest.from_snapshot(changed.snapshot()) == changed

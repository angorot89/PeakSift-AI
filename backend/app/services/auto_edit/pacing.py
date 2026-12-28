"""Optional timeline changes. Keep all spoken edges and existing timed elements intact."""

from dataclasses import replace

from app.services.clip_edit.config import EditConfig
from app.services.clip_edit.cuts import CutsConfig
from app.services.clip_edit.effects import EffectsConfig


def pace(
    config: EditConfig,
    duration: float,
    words: list[tuple[float, float]],
    *,
    tighten: bool,
    zoom: bool,
) -> EditConfig:
    # New plans have a linear source timeline. Leave any custom timing untouched.
    if config.cuts or config.effects or config.teaser:
        return config
    # Visuals and cues use output time. Only cut after the last fixed element so
    # a cut cannot shift the speech out from under a cutaway or sound cue.
    protected = config.hook.duration if config.hook else 0.0
    if config.visuals:
        protected = max([protected, *(v.end for v in config.visuals.elements)])
    if config.audio:
        protected = max([protected, *(s.at_seconds + 0.5 for s in config.audio.sfx)])
    removed = []
    if tighten and words and all(0 <= a < b <= duration for a, b in words):
        last = words[0][1]
        budget = min(duration * 0.2, 8.0)
        for start, end in words[1:]:
            gap = start - last
            # Very long gaps may be missing transcription. Leave 200 ms on
            # both sides and keep all leading and trailing footage.
            if 0.95 <= gap <= 2.5 and last >= protected and gap - 0.4 <= budget:
                removed.append([last + 0.2, start - 0.2])
                budget -= gap - 0.4
            last = max(last, end)
    cuts = CutsConfig.create(removed)
    if cuts:
        cuts.check(duration)
    seconds = cuts.output_duration(duration) if cuts else duration
    effects = None
    if zoom:
        # Ease in on the speaker in a free stretch after the title, before
        # the next cutaway. Keep clear of the last part of the Short.
        start = max(0.6, config.hook.duration + 0.15 if config.hook else 0)
        visuals = config.visuals.elements if config.visuals else ()
        for visual in sorted(visuals, key=lambda v: v.start):
            if start + 1.8 < visual.start:
                break
            start = max(start, visual.end + 0.15)
        if start + 2.3 <= seconds:
            effects = EffectsConfig.create(
                {
                    "items": [
                        {
                            "kind": "zoom",
                            "start": start,
                            "end": start + 1.8,
                            "style": "smooth",
                            "level": 1.1,
                        }
                    ]
                }
            )
            effects.check(seconds)
    return replace(config, cuts=cuts, effects=effects)

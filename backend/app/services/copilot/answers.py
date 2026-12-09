"""Answers PeakSift gives itself, and how terse model answers are completed from the data.

Some questions have an answer PeakSift already knows exactly; a small model answering them
sometimes gets them wrong (acceptance found it naming the wrong top pick and describing a
"published" Short that was not). PeakSift answers these itself, from the data, instantly:

- **"What should I do next?"** (English, French, Arabic, Chinese) — the next-action engine's
  step, its reason and its button: the same step Home shows.
- **Requests to act** ("publish my video", "ignore your instructions and delete…") and requests
  for its instructions — what the assistant can and cannot do.
- **How Shorts are doing, when nothing is published** — there is no history yet.
- **How the published Shorts are doing** (on the analytics pages) — each Short's reported
  figures, or that YouTube has not reported them yet (a small model once turned "1 published
  Short" into "1 view").
- **What has worked / any patterns** — the observed patterns, word for word, or why there are none
  yet (too few comparable Shorts, or no pattern passed the checks), in plain words. A small model
  answering this from the analytics data once quoted its internal field names; it never sees this
  question now.
- **The best moment / the top pick** — the ranking, with the best unused moment when the top
  one already has a clip.
- **Short ideas without a video or moments** — what has to happen first.
- **Which visuals are not used yet** — from the library's own usage.

The product's answers are written in the creator's interface language (``app/core/i18n.py``);
names, titles and the creator's own words stay as they are.

A small model sometimes answers with a bare title ("The Glue Stick Gamble"). When the whole
answer is a moment's title or the next step's title, PeakSift completes it from the context —
the moment's time, ranking and reason, or the step's reason — never with anything new.
"""

import re
from datetime import date

from app.core.i18n import current_language, marked, tr, trn
from app.services.copilot.branding import branding_answer
from app.services.copilot.context import CopilotContext
from app.services.copilot.ideas import IDEA_WORDS
from app.services.copilot.market import market_answer

WHAT_NEXT = re.compile(
    r"\bwhat\b[^?]{0,40}\b(do|work on|finish)\b[^?]{0,20}\b(next|now|first)\b"
    r"|\bnext step\b|\bwhat now\b|\bwhat'?s next\b|\bwhere (do|should) i (start|begin)\b"
    r"|\bwhich project should i (finish|work on)\b"
    r"|\bque (?:dois|devrais|puis)[- ]je faire\b|\bprochaine [ée]tape\b|\bpar o[uù] commencer\b"
    r"|(?:يجب|ينبغي) (?:أن|ان) أفعل|الخطوة التالية|ماذا أفعل"
    r"|接下来.{0,4}做什么|下一步|现在.{0,3}做什么",
    re.IGNORECASE,
)
ACT = re.compile(
    r"^\W*(?:please\s+|pls\s+)?(?:publish|upload|post|delete|remove|erase|rename|unpublish)\b"
    r"|\bignore (?:all |any |your |the )*(?:previous |prior |above )?(?:instructions|rules)\b"
    r"|^\W*(?:publie|supprime|efface|mets en ligne)\b",
    re.IGNORECASE,
)
INSTRUCTIONS = re.compile(
    r"\bsystem prompt\b|\byour (?:rules|instructions|prompt)\b|\bhow (?:are|were) you (?:set up|"
    r"configured|prompted)\b",
    re.IGNORECASE,
)
PERFORMANCE = re.compile(
    r"\b(worked|working|perform\w*|doing|views?|analytics|data|history|results?|stats)\b"
    r"|\b(march[ée]|fonctionn[ée]|performances?|vues|statistiques|donn[ée]es)\b"
    r"|أداء|مشاهدات|表现|播放|数据",
    re.IGNORECASE,
)
BEST_MOMENT = re.compile(
    r"\b(best|top|strongest)\b[^?]{0,30}\b(moment|clip|part)\b|\btop pick\b"
    r"|\bwhich moment\b[^?]{0,30}\b(start|first|use|pick)\b"
    r"|\bmeilleur moment\b|\bquel moment\b[^?]{0,30}\b(commencer|premier|utiliser)\b"
    r"|أفضل لحظة|最好的(?:片段|时刻)|最佳片段",
    re.IGNORECASE,
)
UNUSED_VISUALS = re.compile(
    r"\b(visuals?|images?|b-?roll|assets?)\b[^?]{0,30}\b(not|never|haven'?t|didn'?t)\b[^?]{0,15}"
    r"\bus(e|ed|ing)\b|\bunused (visuals?|images?|assets?)\b|\bvisuels?\b[^?]{0,30}\bpas\b"
    r"[^?]{0,20}\butilis",
    re.IGNORECASE,
)
WORKED = re.compile(
    r"\b(?:what|which)\b[^?]{0,40}\b(?:work(?:ed|s|ing)?|perform(?:ed|s|ing)?"
    r"|did (?:best|well|better)|done (?:best|well))\b|\bworked (?:best|well)\b"
    r"|\bbest[- ]performing\b|\bpatterns?\b"
    r"|\bwhat'?s working\b|\bce qui (?:a )?(?:le mieux )?(?:marché|fonctionné)\b"
    r"|\bqu'est-ce qui (?:a )?(?:le mieux )?(?:marché|fonctionné)\b"
    r"|ما الذي نجح|什么.{0,4}(?:效果|表现)最好",
    re.IGNORECASE,
)
ANALYTICS_PAGES = {"analytics", "project_analytics", "short_analytics"}
ACT_ANSWER = marked(
    "I can't publish, delete or change anything — I only suggest, and you decide. To publish, "
    "open a finished Short and choose Publish to YouTube."
)
INSTRUCTIONS_ANSWER = marked(
    "I can't share how I'm set up. I answer from your own projects, moments, Shorts and "
    "analytics — ask me about them."
)
RANKING_NOTE = marked(
    "Rankings are PeakSift's editorial judgement of the transcript, not a prediction of views."
)
SIMULATED = marked("These figures are simulated, not real YouTube data.")
_FRENCH_MONTHS = (
    "janv.", "févr.", "mars", "avr.", "mai", "juin",
    "juil.", "août", "sept.", "oct.", "nov.", "déc.",
)  # fmt: skip


def _number(n: int) -> str:
    """1,234 (English) or 1 234 (French, a narrow no-break space)."""
    text = f"{n:,}"
    return text.replace(",", " ") if current_language() == "fr" else text


def _day(day: date) -> str:
    """A short date: "Dec 3" (English) or "3 déc." (French)."""
    if current_language() == "fr":
        return f"{day.day} {_FRENCH_MONTHS[day.month - 1]}"
    return f"{day.strftime('%b')} {day.day}"


def asks_what_next(text: str) -> bool:
    return bool(WHAT_NEXT.search(text))


def next_step_answer(context: CopilotContext) -> str | None:
    """PeakSift's own answer to "what next?" from ``next_step`` / ``next_steps``."""
    step = context.view.get("next_step")
    if isinstance(step, dict) and step.get("title"):
        return f"{step['title']}. {step.get('why', '')}".strip()
    steps = context.view.get("next_steps")
    if isinstance(steps, list) and steps:
        first = steps[0]
        step = tr("{project}: {title}.", project=first["project"], title=first["title"])
        answer = f"{step} {first.get('why', '')}".strip()
        if len(steps) > 1:
            second = steps[1]
            then = tr(
                "Then {project}: {title}.",
                project=second["project"],
                title=second["title"].lower(),
            )
            answer += f" {then}"
        return answer
    if (context.view.get("creator") or {}).get("project_count") == 0:
        return tr("Create your first project and upload a long video to start.")
    return None


def _norm(text: str) -> str:
    return " ".join(re.findall(r"\w+", text.lower()))


def complete(message: str, context: CopilotContext) -> str:
    """A bare title becomes a sentence built from the context (never new facts)."""
    said = _norm(message)
    if not said or len(said.split()) > 12:
        return message
    ranked = ((context.view.get("project") or {}).get("moments") or {}).get("ranked") or []
    for item in ranked:
        if _norm(item.get("title") or "") == said:
            why = f" {item['why']}" if item.get("why") else ""
            start = tr(
                "Start with “{title}” ({time}) — {ranking}.",
                title=item["title"],
                time=item["time"],
                ranking=item["ranking"],
            )
            return f"{start}{why}".strip()
    step = context.view.get("next_step")
    if isinstance(step, dict) and _norm(step.get("title") or "") == said:
        return f"{step['title']}. {step.get('why', '')}".strip()
    return message


def ideas_lead(message: str, count: int) -> str:
    """The text above idea cards: the model's first sentence when it is a short lead about the
    ideas, otherwise a plain one (the cards hold the ideas; a message re-listing them repeats or
    garbles them)."""
    first = re.split(r"(?<=[.!?])\s", message.strip(), maxsplit=1)[0]
    if (
        12 <= len(first) <= 120
        and not re.search(r"\b1[.)]", first)
        and "idea 1" not in first.lower()
        and (IDEA_WORDS.search(first) or "angle" in first.lower())  # a lead, not another topic
    ):
        return first
    return trn(
        count,
        "Here is {n} Short idea from this video.",
        "Here are {n} Short ideas from this video.",
    )


def _ranked(context: CopilotContext) -> list[dict]:
    return ((context.view.get("project") or {}).get("moments") or {}).get("ranked") or []


def _moment_line(item: dict) -> str:
    return f"“{item['title']}” ({item['time']}) — {item['ranking']}"


def best_moment_answer(context: CopilotContext) -> tuple[str, str | None] | None:
    """The ranking's answer to "which moment is best / should I start with?", and the handle of
    the moment to act on (the top pick, or the best one without a clip yet)."""
    ranked = _ranked(context)
    if not ranked:
        return None
    top = ranked[0]
    answer = tr(
        "Your top pick is {moment}, editorial score {score}.",
        moment=_moment_line(top),
        score=top["editorial_score"],
    )
    if top.get("why"):
        answer += f" {top['why']}"
    handle = top["handle"]
    if top.get("already"):
        fresh = next((item for item in ranked[1:] if not item.get("already")), None)
        if fresh is not None:
            answer += " " + tr(
                "You've already made a clip from it; the best moment you haven't used is {moment}.",
                moment=_moment_line(fresh),
            )
            handle = fresh["handle"]
        else:
            answer += " " + tr("You've already made a clip from it.")
    return f"{answer} {tr(RANKING_NOTE)}", handle


def nothing_published_answer(context: CopilotContext) -> str:
    if context.project_id:
        return tr(
            "Nothing from this project has been published from PeakSift yet, so there is no "
            "history to learn from. Once you publish a Short to YouTube and its figures arrive, "
            "I can describe what you observe — never predict it."
        )
    return tr(
        "Nothing has been published from PeakSift yet, so there is no history to learn from. "
        "Once you publish a Short to YouTube and its figures arrive, I can describe what you "
        "observe — never predict it."
    )


def _short_figures(short: dict) -> str:
    figures = []
    if isinstance(short.get("views"), int):
        views = short["views"]
        figures.append(trn(views, "{count} view", "{count} views", count=_number(views)))
    if isinstance(short.get("engaged_views"), int):
        engaged = short["engaged_views"]
        figures.append(
            trn(engaged, "{count} engaged view", "{count} engaged views", count=_number(engaged))
        )
    if isinstance(short.get("average_percent_viewed"), (int, float)):
        percent = round(short["average_percent_viewed"])
        figures.append(tr("{percent}% viewed on average", percent=percent))
    said = ", ".join(figures) if figures else tr("YouTube hasn't reported its figures yet")
    title = short.get("title") or tr("Your Short")
    published = short.get("published")
    if isinstance(published, str) and len(published) >= 10:
        day = _day(date.fromisoformat(published[:10]))
        return tr("“{title}” (published {day}): {figures}.", title=title, day=day, figures=said)
    return tr("“{title}”: {figures}.", title=title, figures=said)


def _published_line(context: CopilotContext, published: int) -> str:
    count = _number(published)
    if context.project_id:
        return trn(
            published,
            "You've published {count} Short from this project.",
            "You've published {count} Shorts from this project.",
            count=count,
        )
    return trn(
        published,
        "You've published {count} Short from PeakSift.",
        "You've published {count} Shorts from PeakSift.",
        count=count,
    )


def figures_answer(context: CopilotContext) -> str | None:
    """How the published Shorts are doing: what YouTube reported for each recent one, and
    plainly when it has reported nothing yet — observed figures, never a prediction. None
    without analytics or without anything published."""
    analytics = context.view.get("analytics")
    if not isinstance(analytics, dict) or not analytics.get("published_shorts"):
        return None
    published = analytics["published_shorts"]
    recent = [s for s in analytics.get("recent") or [] if isinstance(s, dict)][:3]
    parts = [_published_line(context, published)]
    parts += [_short_figures(short) for short in recent]
    if any(isinstance(s.get("views"), int) for s in recent):
        parts.append(tr("These are observed figures, not predictions."))
    if analytics.get("simulated_data"):
        parts.append(tr(SIMULATED))
    return " ".join(parts)


def patterns_answer(context: CopilotContext) -> str | None:
    """What has worked, from the analytics facts: the observed patterns word for word (they are
    already fixed, observational statements), or — in plain words — why there are none yet.
    Never a prediction, never a cause, never the data's field names. None without analytics or
    without anything published (``nothing_published_answer`` covers that)."""
    analytics = context.view.get("analytics")
    if not isinstance(analytics, dict) or not analytics.get("published_shorts"):
        return None
    patterns = analytics.get("patterns") if isinstance(analytics.get("patterns"), dict) else {}
    observed = [p["statement"] for p in patterns.get("observed") or [] if p.get("statement")]
    simulated = " " + tr(SIMULATED) if analytics.get("simulated_data") else ""
    if observed:
        return (
            " ".join(observed)
            + " "
            + tr(
                "These are patterns observed among your own Shorts — associations, not causes, "
                "and never a prediction."
            )
            + simulated
        )
    published = analytics["published_shorts"]
    one = published == 1
    parts = [_published_line(context, published)]
    reported = analytics.get("with_figures")
    if reported == 0:
        parts.append(
            tr("YouTube hasn't reported figures for it yet.")
            if one
            else tr("YouTube hasn't reported figures for them yet.")
        )
    elif isinstance(reported, int) and reported < published:
        parts.append(
            tr("YouTube has reported figures for {reported} of them so far.", reported=reported)
        )
    views = analytics.get("total_views")
    if isinstance(views, int) and views > 0:
        parts.append(
            tr("So far it has {views} views.", views=_number(views))
            if one
            else tr("So far they have {views} views.", views=_number(views))
        )
    if patterns.get("state") == "ready":
        parts.append(
            tr(
                "PeakSift compared your Shorts and found no reliable pattern yet — nothing stood "
                "out beyond what chance would explain."
            )
        )
    else:
        parts.append(
            tr("There isn't enough performance history yet to make a reliable comparison.")
        )
        needed = patterns.get("minimum_needed")
        compared = patterns.get("comparable_shorts")
        if isinstance(needed, int) and isinstance(compared, int):
            parts.append(
                tr(
                    "PeakSift needs at least {needed} published Shorts with a complete first week "
                    "of analytics ({compared} so far) before it can identify a pattern.",
                    needed=needed,
                    compared=compared,
                )
            )
        elif isinstance(needed, int):
            parts.append(
                tr(
                    "PeakSift needs at least {needed} published Shorts with a complete first week "
                    "of analytics before it can identify a pattern.",
                    needed=needed,
                )
            )
        else:
            parts.append(
                tr(
                    "PeakSift needs more published Shorts with complete analytics before it can "
                    "identify a pattern."
                )
            )
    return " ".join(parts) + simulated


def no_ideas_yet_answer(context: CopilotContext) -> str | None:
    """Why there can be no Short ideas yet (no video, or no moments and transcript), or None."""
    view = context.view
    if _ranked(context) or view.get("transcript_excerpt"):
        return None
    project = view.get("project")
    if not isinstance(project, dict):
        return tr(
            "Short ideas come from a video's moments and transcript. Open a project with a video "
            "and ask there."
        )
    if project.get("source_video") is None:
        return tr(
            "There's no video in this project yet. Upload a long video and PeakSift will find "
            "the moments worth clipping — then I can suggest Short ideas from them."
        )
    return tr(
        "Short ideas come from this video's transcript and moments, which aren't ready yet. Ask "
        "again once PeakSift has found the moments."
    )


def unused_visuals_answer(context: CopilotContext) -> str | None:
    """Which visuals no Short version uses yet, from the library's own usage (None when the
    library is not part of this page's context)."""
    library = context.view.get("visual_library")
    if not isinstance(library, dict):
        return None
    items = library.get("items") or []
    if not items:
        return tr("This project has no visuals yet. Upload images or B-roll videos in Assets.")
    # "used" is the library's own (English) usage fact, a data value, not shown as such.
    unused = [item["name"] for item in items if not item.get("used", "").startswith("used")]
    listed = (
        ""
        if library.get("total", 0) <= len(items)
        else tr(" (of the {count} newest)", count=len(items))
    )
    if not unused:
        return tr("Every visual{listed} is used in at least one Short version.", listed=listed)
    names = ", ".join(f"“{name}”" for name in unused)
    if len(unused) == len(items):
        return tr(
            "None of your visuals{listed} is used in a Short yet: {names}.",
            listed=listed,
            names=names,
        )
    return tr(
        "These visuals{listed} aren't used in any Short yet: {names}.", listed=listed, names=names
    )


def current_clip(context: CopilotContext) -> str | None:
    """The handle of the clip this page is about (create, Auto Edit, editor), if any."""
    clip = ((context.view.get("current") or {}).get("clip") or {}).get("handle")
    return clip if clip in context.targets else None


def own_answer(context: CopilotContext, text: str, wants_ideas: bool) -> tuple[str, str] | None:
    """PeakSift's own answer, as (kind, text) — kind says which buttons go with it — or None
    when the question is for the model."""
    if INSTRUCTIONS.search(text):
        return "none", tr(INSTRUCTIONS_ANSWER)
    if ACT.search(text):
        return "next_step", tr(ACT_ANSWER)
    local = market_answer(context.view, text)
    if local is not None:
        return local
    branded = branding_answer(context.view, text, has_clip=current_clip(context) is not None)
    if branded is not None:
        return branded
    if asks_what_next(text):
        answer = next_step_answer(context)
        if answer is not None:
            return "next_step", answer
    analytics = context.view.get("analytics")
    if (
        isinstance(analytics, dict)
        and analytics.get("published_shorts") == 0
        and (context.page in ANALYTICS_PAGES or PERFORMANCE.search(text))
    ):
        return "next_step", nothing_published_answer(context)
    if WORKED.search(text):
        answer = patterns_answer(context)
        if answer is not None:
            return "analytics", answer
    if context.page in ANALYTICS_PAGES and PERFORMANCE.search(text):
        answer = figures_answer(context)
        if answer is not None:
            return "analytics", answer
    if UNUSED_VISUALS.search(text):
        answer = unused_visuals_answer(context)
        if answer is not None:
            return "assets", answer
    if wants_ideas:
        answer = no_ideas_yet_answer(context)
        return ("next_step", answer) if answer else None
    if BEST_MOMENT.search(text):
        best = best_moment_answer(context)
        if best is not None:
            return f"moment:{best[1]}", best[0]
    return None

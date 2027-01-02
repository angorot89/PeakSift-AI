"""What a creator needs to see about their projects at a glance (V1.5 Home and Overview).

Read-only facts from existing rows — never new state, never a prediction. For one project:
its current source video (the newest upload), the latest transcription and clip detection run of
that video, candidate counts by decision with the top undecided ones, generated clips and shorts
by status with the most recent shorts, Auto Edit plans waiting for review, YouTube uploads, and
whether published shorts have processed analytics. Each summary is a bounded handful of queries.

``services/next_action.py`` turns these facts into the next best action (Home, the Overview and
the Copilot share it). Every
query is scoped to the project's owner by the caller (the API checks ownership first).
"""

import uuid
from datetime import UTC, datetime, timedelta

from sqlalchemy import func, select
from sqlalchemy.orm import Session

from app.core.config import get_settings
from app.models import (
    AutoEditPlan,
    AutoEditStatus,
    CandidateDecision,
    Clip,
    ClipCandidate,
    ClipDetectionRun,
    ClipEdit,
    ClipEditStatus,
    Project,
    PublishedContent,
    PublishJob,
    Transcription,
    TranscriptionStatus,
    TranscriptSegment,
    Video,
)
from app.services.clip_edit.pipeline import is_stale
from app.services.next_action import continue_items, next_action
from app.services.shorts_library import publication, short_status

TOP_CANDIDATES = 3
RECENT_SHORTS = 3
HOME_PROJECTS = 6
# Home looks at this many of the newest projects to find the most recently active ones.
HOME_SCAN = 30
HOME_SHORTS = 6
WORKING = {"queued", "preparing", "uploading", "processing", "rendering", "validating",
           "extracting_audio", "transcribing", "preparing_transcript", "analyzing", "ranking",
           "processing_metadata", "uploaded"}  # fmt: skip


def _counts(rows) -> dict[str, int]:
    return {status: count for status, count in rows}


def _publications(db: Session, edit_ids: list[uuid.UUID]) -> dict[uuid.UUID, list[PublishJob]]:
    """Each edit's publish jobs, newest first (one query)."""
    jobs: dict[uuid.UUID, list[PublishJob]] = {}
    if edit_ids:
        for job in db.scalars(
            select(PublishJob)
            .where(PublishJob.edit_id.in_(edit_ids))
            .order_by(PublishJob.created_at.desc(), PublishJob.id)
        ):
            jobs.setdefault(job.edit_id, []).append(job)
    return jobs


def _numbered(*conditions):
    """Each version's number among its clip's versions (oldest first, so the newest is the
    highest) and how many the clip has — exactly as the Shorts library numbers them."""
    return (
        select(
            ClipEdit.id.label("edit_id"),
            func.row_number()
            .over(partition_by=ClipEdit.clip_id, order_by=(ClipEdit.created_at, ClipEdit.id))
            .label("number"),
            func.count().over(partition_by=ClipEdit.clip_id).label("count"),
        )
        .join(Video, Video.id == ClipEdit.video_id)
        .join(Project, Project.id == Video.project_id)
        .where(*conditions)
        .subquery()
    )


def _short(
    edit: ClipEdit,
    title: str,
    jobs: dict[uuid.UUID, list[PublishJob]],
    version: tuple[int, int] | None = None,
) -> dict:
    settings = get_settings()
    publish = publication(jobs.get(edit.id, []), settings)
    return {
        "edit_id": edit.id,
        "clip_id": edit.clip_id,
        "clip_title": title,
        "status": edit.status,
        "layout": edit.layout,
        "captions_enabled": edit.captions_enabled,
        "caption_style": edit.caption_style,
        "duration_seconds": edit.duration_seconds,
        # YouTube confirmed it (never an upload still in flight).
        "published": publish.state == "published",
        # The Shorts library's one creator-level status (services/shorts_library.py).
        "short_status": short_status(edit, publish, settings)[0],
        "created_at": edit.created_at,
        "updated_at": edit.updated_at,
        # "v11 of 11": tells versions of one clip apart where they sit side by side.
        "version": {"number": version[0], "count": version[1]} if version else None,
    }


def project_summary(db: Session, project: Project) -> dict:
    activity: list[datetime] = [project.updated_at]
    video = db.scalar(
        select(Video)
        .where(Video.project_id == project.id)
        .order_by(Video.created_at.desc(), Video.id.desc())
        .limit(1)
    )
    summary: dict = {
        "id": project.id,
        "name": project.name,
        "created_at": project.created_at,
        "source": None,
        "transcript": None,
        "detection": None,
        "clips": {"total": 0, "ready": 0, "working": 0, "failed": 0, "latest_ready_id": None},
        "shorts": {"total": 0, "ready": 0, "working": 0, "failed": 0, "recent": []},
        "plans": {"ready": 0, "latest_ready": None},
        "published": {"uploads": 0, "working": 0, "failed": 0, "with_analytics": 0,
                      "last_synced_at": None},
    }  # fmt: skip
    if video is not None:
        activity.append(video.updated_at)
        summary["source"] = {
            "id": video.id,
            "filename": video.original_filename,
            "status": video.status,
            "duration_seconds": video.duration_seconds,
        }
        transcription = db.scalar(
            select(Transcription)
            .where(Transcription.video_id == video.id)
            .order_by(Transcription.created_at.desc())
            .limit(1)
        )
        if transcription is not None:
            activity.append(transcription.updated_at)
            summary["transcript"] = {
                "status": transcription.status,
                "progress_percent": transcription.progress_percent,
                "auto_find_moments": transcription.auto_find_moments,
            }
        run = db.scalar(
            select(ClipDetectionRun)
            .where(ClipDetectionRun.video_id == video.id)
            .order_by(ClipDetectionRun.created_at.desc())
            .limit(1)
        )
        if run is not None:
            activity.append(run.updated_at)
            decisions = _counts(
                db.execute(
                    select(ClipCandidate.decision, func.count())
                    .where(ClipCandidate.run_id == run.id)
                    .group_by(ClipCandidate.decision)
                ).all()
            )
            top = db.scalars(
                select(ClipCandidate)
                .where(
                    ClipCandidate.run_id == run.id,
                    ClipCandidate.decision != CandidateDecision.DISMISSED,
                )
                .order_by(ClipCandidate.rank)
                .limit(TOP_CANDIDATES)
            ).all()
            summary["detection"] = {
                "run_id": run.id,
                "status": run.status,
                "candidates": sum(decisions.values()),
                "undecided": decisions.get(CandidateDecision.UNDECIDED, 0),
                "saved": decisions.get(CandidateDecision.SAVED, 0),
                "dismissed": decisions.get(CandidateDecision.DISMISSED, 0),
                "top": [
                    {"id": c.id, "rank": c.rank, "title": c.title, "start_time": c.start_time,
                     "end_time": c.end_time, "duration_seconds": c.duration_seconds,
                     "category": c.category, "overall_score": c.overall_score}
                    for c in top
                ],
            }  # fmt: skip
        clip_counts = _counts(
            db.execute(
                select(Clip.status, func.count())
                .where(Clip.video_id == video.id)
                .group_by(Clip.status)
            ).all()
        )
        latest_clip = db.execute(
            select(Clip.id, Clip.updated_at)
            .where(Clip.video_id == video.id, Clip.status == "ready")
            .order_by(Clip.updated_at.desc())
            .limit(1)
        ).first()
        if latest_clip:
            activity.append(latest_clip.updated_at)
        summary["clips"] = {
            "total": sum(clip_counts.values()),
            "ready": clip_counts.get("ready", 0),
            "working": sum(n for s, n in clip_counts.items() if s in WORKING),
            "failed": clip_counts.get("failed", 0),
            "latest_ready_id": latest_clip.id if latest_clip else None,
        }
        edit_counts = _counts(
            db.execute(
                select(ClipEdit.status, func.count())
                .where(ClipEdit.video_id == video.id)
                .group_by(ClipEdit.status)
            ).all()
        )
        numbered = _numbered(ClipEdit.video_id == video.id)
        recent = db.execute(
            select(ClipEdit, ClipCandidate.title, numbered.c.number, numbered.c.count)
            .join(Clip, Clip.id == ClipEdit.clip_id)
            .join(ClipCandidate, ClipCandidate.id == Clip.candidate_id)
            .join(numbered, numbered.c.edit_id == ClipEdit.id)
            .where(ClipEdit.video_id == video.id)
            .order_by(ClipEdit.updated_at.desc())
            .limit(RECENT_SHORTS)
        ).all()
        activity.extend(edit.updated_at for edit, *_ in recent)
        published = _publications(db, [edit.id for edit, *_ in recent])
        summary["shorts"] = {
            "total": sum(edit_counts.values()),
            "ready": edit_counts.get("ready", 0),
            "working": sum(n for s, n in edit_counts.items() if s in WORKING),
            "failed": edit_counts.get("failed", 0),
            "recent": [
                _short(edit, title, published, (number, count))
                for edit, title, number, count in recent
            ],
        }
        plan = db.execute(
            select(
                AutoEditPlan.id, AutoEditPlan.clip_id, AutoEditPlan.recipe, AutoEditPlan.updated_at
            )
            .join(Clip, Clip.id == AutoEditPlan.clip_id)
            .where(Clip.video_id == video.id, AutoEditPlan.status == AutoEditStatus.READY)
            .order_by(AutoEditPlan.updated_at.desc())
        ).all()
        if plan:
            activity.append(plan[0].updated_at)
        summary["plans"] = {
            "ready": len(plan),
            "latest_ready": {"plan_id": plan[0].id, "clip_id": plan[0].clip_id,
                             "recipe": plan[0].recipe} if plan else None,
        }  # fmt: skip
        jobs = _counts(
            db.execute(
                select(PublishJob.status, func.count())
                .join(ClipEdit, ClipEdit.id == PublishJob.edit_id)
                .where(ClipEdit.video_id == video.id)
                .group_by(PublishJob.status)
            ).all()
        )
        summary["published"]["uploads"] = sum(
            jobs.get(s, 0) for s in ("uploaded", "processing", "published")
        )
        summary["published"]["working"] = sum(
            jobs.get(s, 0) for s in ("queued", "preparing", "uploading")
        )
        summary["published"]["failed"] = sum(jobs.get(s, 0) for s in ("failed", "provider_failed"))
    analytics = db.execute(
        select(
            func.count(PublishedContent.analytics_complete_through),
            func.max(PublishedContent.last_synced_at),
        ).where(PublishedContent.project_id == project.id)
    ).one()
    summary["published"]["with_analytics"] = analytics[0]
    summary["published"]["last_synced_at"] = analytics[1]
    summary["last_activity_at"] = max(a for a in activity if a is not None)
    summary["next_action"] = next_action(summary).read()
    return summary


def recordings(db: Session, user_id: uuid.UUID) -> list[dict]:
    """One small row per current source, including projects beyond Home's recent list.

    Pick the upload before checking readiness, just as Source and Moments do. A pending
    replacement must never silently fall back to the previous video's transcript.
    """
    latest = (
        select(Video.id)
        .where(Video.project_id == Project.id)
        .order_by(Video.created_at.desc(), Video.id.desc())
        .limit(1)
        .correlate(Project)
        .scalar_subquery()
    )
    # A playable match must be made of whole transcript lines. Long silent intros and
    # outros cannot make a few seconds of speech into a minimum-length result.
    span = (
        select(func.max(TranscriptSegment.end_time) - func.min(TranscriptSegment.start_time))
        .where(
            TranscriptSegment.transcription_id == Transcription.id,
            Transcription.status == TranscriptionStatus.COMPLETED,
            func.trim(TranscriptSegment.text) != "",
        )
        .scalar_subquery()
    )
    # Some older silent uploads have a complete "transcript" made up of a single
    # repeated character, sometimes ending in a Unicode replacement character. Flag
    # only the whole-string case. Never mutate the transcript or discard mixed speech.
    repeated = Transcription.full_text.regexp_match(r"^(\S)(\s*\1){15,}" + "\ufffd*$")
    statement = (
        select(
            Project.id.label("project_id"),
            Project.name.label("project_name"),
            Video.id.label("video_id"),
            Video.original_filename.label("filename"),
            Video.duration_seconds,
            Video.status.label("video_status"),
            Transcription.status.label("transcript_status"),
            span.label("span"),
            repeated.label("repeated"),
        )
        .select_from(Project)
        .join(Video, Video.id == latest)
        .outerjoin(Transcription, Transcription.video_id == Video.id)
        .where(Project.user_id == user_id)
        .order_by(Video.created_at.desc(), Video.id.desc())
    )
    minimum = get_settings().clip_detection_min_clip_seconds
    result = []
    for row in db.execute(statement).mappings():
        item = dict(row)
        seconds = item.pop("span")
        needs_review = item.pop("repeated")
        item["speech"] = None
        if row.transcript_status == TranscriptionStatus.COMPLETED:
            if needs_review:
                item["speech"] = "review"
            elif seconds is None:
                item["speech"] = "none"
            else:
                item["speech"] = "short" if seconds < minimum else "available"
        result.append(item)
    return result


def home(db: Session, user_id: uuid.UUID) -> dict:
    """The creator's most recently active projects and their latest finished shorts."""
    projects = db.scalars(
        select(Project)
        .where(Project.user_id == user_id)
        .order_by(Project.created_at.desc())
        .limit(HOME_SCAN)
    ).all()
    summaries = sorted(
        (project_summary(db, project) for project in projects),
        key=lambda s: s["last_activity_at"],
        reverse=True,
    )
    numbered = _numbered(Project.user_id == user_id)
    shorts = db.execute(
        select(
            ClipEdit,
            ClipCandidate.title,
            Project.id,
            Project.name,
            numbered.c.number,
            numbered.c.count,
        )
        .join(Clip, Clip.id == ClipEdit.clip_id)
        .join(ClipCandidate, ClipCandidate.id == Clip.candidate_id)
        .join(Video, Video.id == ClipEdit.video_id)
        .join(Project, Project.id == Video.project_id)
        .join(numbered, numbered.c.edit_id == ClipEdit.id)
        .where(Project.user_id == user_id, ClipEdit.status == "ready")
        .order_by(ClipEdit.updated_at.desc())
        .limit(HOME_SHORTS)
    ).all()
    published = _publications(db, [edit.id for edit, *_ in shorts])
    return {
        "continue_items": continue_items(summaries),
        "projects": summaries[:HOME_PROJECTS],
        "project_count": db.scalar(
            select(func.count()).select_from(Project).where(Project.user_id == user_id)
        ),
        "recent_shorts": [
            {
                **_short(edit, title, published, (number, count)),
                "project_id": project_id,
                "project_name": name,
            }
            for edit, title, project_id, name, number, count in shorts
        ],
    }


# --- the render bar ---------------------------------------------------------------------------

RENDERS_ACTIVE = 10
RENDERS_FINISHED_MINUTES = 15
RENDERS_FINISHED = 10
ACTIVE_RENDER = (ClipEditStatus.QUEUED, ClipEditStatus.RENDERING, ClipEditStatus.VALIDATING)


def renders(db: Session, user_id: uuid.UUID, *, now: datetime | None = None) -> dict:
    """The creator's Shorts being rendered now, and the ones that finished in the last few
    minutes (ready or failed), for the render bar that follows them across pages. Real stages and
    the pipeline's own progress only; a render with no heartbeat for too long is ``stalled``."""
    settings = get_settings()
    now = now or datetime.now(UTC)
    columns = (ClipEdit, ClipCandidate.title, Project.id, Project.name)

    def owned(query):
        return (
            query.join(Clip, Clip.id == ClipEdit.clip_id)
            .join(ClipCandidate, ClipCandidate.id == Clip.candidate_id)
            .join(Video, Video.id == ClipEdit.video_id)
            .join(Project, Project.id == Video.project_id)
            .where(Project.user_id == user_id)
        )

    active = db.execute(
        owned(select(*columns))
        .where(ClipEdit.status.in_(ACTIVE_RENDER))
        .order_by(ClipEdit.created_at.desc())
        .limit(RENDERS_ACTIVE)
    ).all()
    finished = db.execute(
        owned(select(*columns))
        .where(
            ClipEdit.status.in_((ClipEditStatus.READY, ClipEditStatus.FAILED)),
            ClipEdit.completed_at >= now - timedelta(minutes=RENDERS_FINISHED_MINUTES),
        )
        .order_by(ClipEdit.completed_at.desc())
        .limit(RENDERS_FINISHED)
    ).all()

    def item(edit: ClipEdit, title: str, project_id: uuid.UUID, project_name: str) -> dict:
        return {
            "edit_id": edit.id,
            "clip_id": edit.clip_id,
            "project_id": project_id,
            "clip_title": title,
            "project_name": project_name,
            "status": edit.status,
            "progress_percent": edit.progress_percent,
            "stalled": is_stale(edit, settings, now=now),
            "completed_at": edit.completed_at,
        }

    return {
        "active": [item(*row) for row in active],
        "finished": [item(*row) for row in finished],
    }

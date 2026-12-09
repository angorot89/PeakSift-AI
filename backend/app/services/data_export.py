""" "Download your data": one ZIP with everything PeakSift holds for a creator.

The archive (``peaksift-data/``) holds:

- ``README.txt``: what each file is, and any media that was missing when it was made;
- ``account.json``, ``brands.json``, ``templates.json``, ``publishing.json`` (connections without
  their tokens, publish jobs), ``analytics.json`` (published videos and their daily figures) and
  ``conversations.json`` (Ask PeakSift);
- per project, ``projects/<nn>-<name>/project.json`` (videos, transcripts, moments, clips,
  Shorts and their settings, audio, visuals, Auto Edit plans), one ``transcript-<n>.txt`` per
  video, and ``media/`` (source videos, clips, Shorts, audio, images and B-roll) as stored.

Rows are serialized column by column, and any column that could hold a secret or an internal
handle is left out by name: passwords, tokens, ciphertext, session URIs, storage keys, task ids,
fingerprints and vectors. File names inside the archive are made from the creator's own names
but sanitized (never a path), and kept unique.

The job is fenced like every other PeakSift job: it runs only while the row still holds its
task id. It builds the archive in its own scratch directory, puts it into private storage
(``exports/<id>.zip``) and only then marks it ready, valid for ``DATA_EXPORT_DAYS``. A newer
archive replaces older ones; expired archives are deleted (rows first, then files).
"""

import json
import logging
import re
import unicodedata
import uuid
import zipfile
from collections.abc import Iterable
from datetime import UTC, date, datetime, timedelta
from decimal import Decimal
from enum import Enum
from pathlib import Path
from typing import Any

from sqlalchemy import inspect, select
from sqlalchemy.orm import Session

from app.core.config import Settings, get_settings
from app.core.i18n import marked
from app.models import (
    AudioAsset,
    AutoEditPlan,
    BrandProfile,
    Clip,
    ClipCandidate,
    ClipDetectionRun,
    ClipEdit,
    CopilotMessage,
    CopilotThread,
    DataExport,
    DataExportStatus,
    PerformanceDailyMetric,
    Project,
    PublishedContent,
    PublishingConnection,
    PublishJob,
    ShortTemplate,
    Transcription,
    TranscriptSegment,
    User,
    Video,
    VisualAsset,
)
from app.services.storage import ObjectNotFound, StorageError, StorageProvider, StorageUnavailable
from app.services.workspace import job_workspace

logger = logging.getLogger(__name__)

ROOT = "peaksift-data"
# Columns never exported, matched on their names.
HIDDEN = re.compile(
    r"password|token|secret|cipher|encrypted|session_uri|upload_uri|storage_key|celery_task_id"
    r"|fingerprint|embedding|vector|nonce|key_version|heartbeat|attempt$"
)


def export_storage_key(export_id: uuid.UUID) -> str:
    return f"exports/{export_id}.zip"


# --- rows to JSON ---------------------------------------------------------------------------


def _value(value: Any) -> Any:
    if isinstance(value, uuid.UUID):
        return str(value)
    if isinstance(value, datetime | date):
        return value.isoformat()
    if isinstance(value, Decimal):
        return float(value)
    if isinstance(value, Enum):
        return value.value
    if isinstance(value, bytes | bytearray | memoryview):
        return None
    if isinstance(value, dict):
        return {str(k): _value(v) for k, v in value.items() if not HIDDEN.search(str(k))}
    if isinstance(value, list | tuple):
        return [_value(v) for v in value]
    return value


def row(record: Any) -> dict[str, Any]:
    """A row's columns, without anything that could be a secret or an internal handle."""
    out: dict[str, Any] = {}
    for column in inspect(record).mapper.column_attrs:
        name = column.key
        if HIDDEN.search(name):
            continue
        value = _value(getattr(record, name))
        if value is not None or name in ("completed_at", "published_at"):
            out[name] = value
    return out


def rows(records: Iterable[Any]) -> list[dict[str, Any]]:
    return [row(r) for r in records]


# --- names inside the archive ---------------------------------------------------------------


def safe_name(text: str, fallback: str, *, limit: int = 60) -> str:
    """A file or folder name from the creator's text: letters, digits, dot, dash, underscore."""
    folded = unicodedata.normalize("NFKD", text or "").encode("ascii", "ignore").decode()
    cleaned = re.sub(r"[^A-Za-z0-9._-]+", "-", folded).strip(".-_")[:limit].strip(".-_")
    return cleaned or fallback


class _Names:
    """Unique names within one folder of the archive."""

    def __init__(self) -> None:
        self.used: set[str] = set()

    def take(self, folder: str, stem: str, suffix: str) -> str:
        name, n = f"{folder}/{stem}{suffix}", 2
        while name in self.used:
            name, n = f"{folder}/{stem}-{n}{suffix}", n + 1
        self.used.add(name)
        return name


def _suffix(filename: str, content_type: str, default: str) -> str:
    ext = Path(filename or "").suffix.lower()
    if re.fullmatch(r"\.[a-z0-9]{1,8}", ext):
        return ext
    return {
        "video/mp4": ".mp4",
        "audio/mpeg": ".mp3",
        "image/png": ".png",
        "image/jpeg": ".jpg",
        "image/webp": ".webp",
        "video/webm": ".webm",
        "audio/wav": ".wav",
    }.get(  # fmt: skip
        content_type, default
    )


# --- building ---------------------------------------------------------------------------------


class _Archive:
    def __init__(self, path: Path, storage: StorageProvider, scratch: Path) -> None:
        self.zip = zipfile.ZipFile(path, "w", compression=zipfile.ZIP_DEFLATED, allowZip64=True)
        self.storage = storage
        self.scratch = scratch
        self.names = _Names()
        self.missing: list[str] = []
        self.files = 0

    def json(self, name: str, data: Any) -> None:
        self.zip.writestr(f"{ROOT}/{name}", json.dumps(data, indent=2, ensure_ascii=False))

    def text(self, name: str, data: str) -> None:
        self.zip.writestr(f"{ROOT}/{name}", data)

    def media(self, folder: str, stem: str, suffix: str, key: str | None) -> str | None:
        """Copy one stored object into the archive (stored, not recompressed); None if absent."""
        if not key:
            return None
        name = self.names.take(folder, stem, suffix)
        local = self.scratch / "media.part"
        try:
            self.storage.download_file(key, local)
        except ObjectNotFound:
            self.missing.append(name)
            return None
        self.zip.write(local, f"{ROOT}/{name}", compress_type=zipfile.ZIP_STORED)
        local.unlink(missing_ok=True)
        self.files += 1
        return name

    def close(self) -> None:
        self.zip.close()


def _transcript_text(segments: list[TranscriptSegment]) -> str:
    def clock(seconds: float) -> str:
        whole = int(seconds)
        return f"{whole // 3600:02d}:{whole % 3600 // 60:02d}:{whole % 60:02d}"

    return "\n".join(f"[{clock(s.start_time)}] {s.text.strip()}" for s in segments) + "\n"


def _project(db: Session, archive: _Archive, project: Project, folder: str) -> None:
    videos = list(db.scalars(select(Video).where(Video.project_id == project.id)))
    video_ids = [v.id for v in videos]
    data: dict[str, Any] = {"project": row(project), "videos": []}
    for n, video in enumerate(videos, 1):
        entry = row(video)
        entry["file"] = archive.media(
            f"{folder}/media/source", safe_name(Path(video.original_filename).stem, f"video-{n}"),
            _suffix(video.original_filename, video.content_type, ".mp4"), video.storage_key,
        )  # fmt: skip
        transcription = db.scalar(select(Transcription).where(Transcription.video_id == video.id))
        if transcription is not None:
            segments = list(
                db.scalars(
                    select(TranscriptSegment)
                    .where(TranscriptSegment.transcription_id == transcription.id)
                    .order_by(TranscriptSegment.sequence_index)
                )
            )
            entry["transcription"] = row(transcription) | {"segments": rows(segments)}
            if segments:
                archive.text(f"{folder}/transcript-{n}.txt", _transcript_text(segments))
        data["videos"].append(entry)
    runs = list(
        db.scalars(select(ClipDetectionRun).where(ClipDetectionRun.video_id.in_(video_ids)))
    )
    data["moment_searches"] = rows(runs)
    data["moments"] = rows(
        db.scalars(
            select(ClipCandidate)
            .where(ClipCandidate.video_id.in_(video_ids))
            .order_by(ClipCandidate.rank)
        )
    )
    titles: dict[uuid.UUID, str] = {}
    data["clips"] = []
    for clip in db.scalars(select(Clip).where(Clip.video_id.in_(video_ids))):
        title = clip.candidate.title if clip.candidate else "clip"
        titles[clip.id] = title
        data["clips"].append(
            row(clip)
            | {
                "file": archive.media(
                    f"{folder}/media/clips", safe_name(title, "clip"), ".mp4", clip.storage_key
                )
            }  # fmt: skip
        )
    data["shorts"] = []
    edits = db.scalars(
        select(ClipEdit).where(ClipEdit.video_id.in_(video_ids)).order_by(ClipEdit.created_at)
    )
    for edit in edits:
        entry = row(edit)
        if edit.status == "ready":
            entry["file"] = archive.media(
                f"{folder}/media/shorts", safe_name(titles.get(edit.clip_id, "short"), "short"),
                ".mp4", edit.storage_key,
            )  # fmt: skip
        data["shorts"].append(entry)
    data["audio"] = []
    for asset in db.scalars(select(AudioAsset).where(AudioAsset.project_id == project.id)):
        data["audio"].append(row(asset) | {"file": archive.media(
            f"{folder}/media/audio", safe_name(Path(asset.display_name).stem, "audio"),
            _suffix(asset.display_name, asset.content_type, ".audio"), asset.storage_key,
        )})  # fmt: skip
    data["visuals"] = []
    for asset in db.scalars(select(VisualAsset).where(VisualAsset.project_id == project.id)):
        data["visuals"].append(row(asset) | {"file": archive.media(
            f"{folder}/media/visuals", safe_name(Path(asset.display_name).stem, "visual"),
            _suffix(asset.display_name, asset.content_type, ".bin"), asset.storage_key,
        )})  # fmt: skip
    data["auto_edit_plans"] = rows(
        db.scalars(select(AutoEditPlan).where(AutoEditPlan.video_id.in_(video_ids)))
    )
    archive.json(f"{folder}/project.json", data)


README = """PeakSift: your data
====================

Made {made} for {email}.

account.json        your account (no password: only a hash is kept, and it is not included)
brands.json         your brands
templates.json      your Short templates
publishing.json     connected platforms (never their tokens) and every publish job
analytics.json      published videos and the daily figures PeakSift collected for them
conversations.json  your Ask PeakSift conversations
projects/           one folder per project:
  project.json      videos, transcripts, moments, clips, Shorts and their settings, audio,
                    visuals and Auto Edit plans
  transcript-N.txt  each video's transcript with timestamps
  media/            your source videos, clips, Shorts, audio, images and B-roll, as stored

Times are UTC (ISO 8601). Files are named after your own titles, made safe for any system.
{missing}"""


def build_archive(
    db: Session, storage: StorageProvider, user: User, target: Path, scratch: Path
) -> int:
    """Write the creator's archive to ``target``; returns how many media files it holds."""
    archive = _Archive(target, storage, scratch)
    try:
        archive.json("account.json", row(user))
        archive.json(
            "brands.json",
            rows(db.scalars(select(BrandProfile).where(BrandProfile.user_id == user.id))),
        )
        archive.json(
            "templates.json",
            rows(db.scalars(select(ShortTemplate).where(ShortTemplate.user_id == user.id))),
        )
        connections = select(PublishingConnection).where(PublishingConnection.user_id == user.id)
        jobs = (
            select(PublishJob).where(PublishJob.user_id == user.id).order_by(PublishJob.created_at)
        )
        archive.json(
            "publishing.json",
            {"connections": rows(db.scalars(connections)), "publish_jobs": rows(db.scalars(jobs))},
        )
        published = list(
            db.scalars(select(PublishedContent).where(PublishedContent.user_id == user.id))
        )
        daily = select(PerformanceDailyMetric)
        archive.json(
            "analytics.json",
            [
                row(content)
                | {
                    "daily": rows(
                        db.scalars(daily.where(PerformanceDailyMetric.content_id == content.id))
                    )
                }
                for content in published
            ],
        )
        threads = list(db.scalars(select(CopilotThread).where(CopilotThread.user_id == user.id)))
        messages = select(CopilotMessage).order_by(CopilotMessage.created_at)
        archive.json(
            "conversations.json",
            [
                row(thread)
                | {
                    "messages": rows(
                        db.scalars(messages.where(CopilotMessage.thread_id == thread.id))
                    )
                }
                for thread in threads
            ],
        )
        projects = db.scalars(
            select(Project).where(Project.user_id == user.id).order_by(Project.created_at)
        )
        for n, project in enumerate(projects, 1):
            _project(
                db,
                archive,
                project,
                f"projects/{n:02d}-{safe_name(project.name, 'project', limit=40)}",
            )
        missing = (
            "\nThese files were missing from storage when this archive was made:\n"
            + "\n".join(f"  {name}" for name in archive.missing) + "\n"
            if archive.missing else ""
        )  # fmt: skip
        archive.text("README.txt", README.format(
            made=datetime.now(UTC).strftime("%Y-%m-%d %H:%M UTC"), email=user.email, missing=missing
        ))  # fmt: skip
    finally:
        archive.close()
    return archive.files


# --- the job ----------------------------------------------------------------------------------


def _owned_by_attempt(db: Session, export: DataExport, task_id: str | None) -> bool:
    db.refresh(export)
    return export.celery_task_id == task_id


def run_data_export(
    export_id: uuid.UUID,
    db: Session,
    *,
    task_id: str | None,
    settings: Settings | None = None,
    storage: StorageProvider | None = None,
) -> None:
    """Build one archive. Fenced by ``task_id``; failures are recorded on the row."""
    from app.services.storage import media_storage

    settings = settings or get_settings()
    storage = storage or media_storage(settings)
    export = db.get(DataExport, export_id)
    if export is None or export.celery_task_id != task_id:
        return
    if export.status not in (DataExportStatus.QUEUED, DataExportStatus.BUILDING):
        return
    user = db.get(User, export.user_id)
    if user is None:
        return
    export.status = DataExportStatus.BUILDING
    export.started_at = datetime.now(UTC)
    db.commit()
    key = export_storage_key(export.id)
    try:
        with job_workspace(settings, "export", export.id, task_id) as workspace:
            target = workspace / "archive.zip"
            files = build_archive(db, storage, user, target, workspace)
            with zipfile.ZipFile(target) as check:  # it opens and holds the README
                check.getinfo(f"{ROOT}/README.txt")
            if not _owned_by_attempt(db, export, task_id):
                return  # a newer attempt or a deletion took over: store nothing
            size = storage.put_file(target, key)
    except StorageUnavailable:
        _fail(db, export, task_id, marked("Storage was unavailable. Try again in a few minutes."))
        return
    except (StorageError, OSError, zipfile.BadZipFile) as error:
        logger.error("Data export failed: %s", type(error).__name__)
        _fail(db, export, task_id, marked("The archive could not be made. Try again."))
        return
    if not _owned_by_attempt(db, export, task_id):
        _remove(storage, [key])
        return
    now = datetime.now(UTC)
    export.status = DataExportStatus.READY
    export.storage_key = key
    export.file_size = size
    export.completed_at = now
    export.expires_at = now + timedelta(days=settings.data_export_days)
    db.commit()
    expire(db, storage, export.user_id, keep=export.id)  # one archive at a time
    logger.info("Data export ready: %s media files, %s bytes", files, size)


def _fail(db: Session, export: DataExport, task_id: str | None, message: str) -> None:
    if not _owned_by_attempt(db, export, task_id):
        return
    export.status = DataExportStatus.FAILED
    export.error_message = message
    export.completed_at = datetime.now(UTC)
    db.commit()


def _remove(storage: StorageProvider, keys: Iterable[str]) -> None:
    for key in keys:
        try:
            storage.delete(key)
        except StorageError:
            logger.warning("An export archive could not be deleted; cleanup will remove it")


def is_stale(export: DataExport, settings: Settings, now: datetime | None = None) -> bool:
    """A build that never finished in time: the creator may start another."""
    if export.status not in (DataExportStatus.QUEUED, DataExportStatus.BUILDING):
        return False
    started = export.started_at or export.created_at
    return ((now or datetime.now(UTC)) - started) > timedelta(
        minutes=settings.data_export_stale_minutes
    )


def expire(
    db: Session,
    storage: StorageProvider,
    user_id: uuid.UUID,
    *,
    keep: uuid.UUID | None = None,
    now: datetime | None = None,
) -> None:
    """Expire the creator's finished archives that are past their date (or all but ``keep``):
    rows first, then files."""
    now = now or datetime.now(UTC)
    gone: list[str] = []
    ready = select(DataExport).where(
        DataExport.user_id == user_id, DataExport.status == DataExportStatus.READY
    )
    for export in db.scalars(ready):
        if export.id == keep:
            continue
        if keep is not None or (export.expires_at and export.expires_at <= now):
            if export.storage_key:
                gone.append(export.storage_key)
            export.status = DataExportStatus.EXPIRED
            export.storage_key = None
    db.commit()
    _remove(storage, gone)

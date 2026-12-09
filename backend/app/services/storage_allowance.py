"""Each creator's storage allowance: how much of their media PeakSift keeps, and whether a new
upload fits.

Usage is the sum of the recorded sizes of the creator's files: source videos, rendered clips and
Shorts, music and sound effects, and visuals. Files PeakSift makes for itself (transcription
audio, thumbnails, the temporary "download your data" archive) are not counted. The allowance is
server configuration (``CREATOR_STORAGE_BYTES``; 0 means no limit).

Uploads of new media are refused before their body is received when the creator is already at
the allowance, or when the request announces a size that would take them past it. Renders are
never refused: they finish the creator's own work, and they count towards the next upload.
"""

import uuid
from dataclasses import dataclass

from sqlalchemy import func, literal, select, union_all
from sqlalchemy.orm import Session

from app.core.config import Settings
from app.core.i18n import marked, tr
from app.models import AudioAsset, Clip, ClipEdit, Project, Video, VisualAsset

# Multipart framing adds a little to an announced body.
FRAMING_SLACK = 64 * 1024

KINDS = ("videos", "clips", "shorts", "audio", "visuals")


@dataclass(frozen=True)
class StorageUsage:
    used_bytes: int
    limit_bytes: int | None
    by_kind: dict[str, int]

    @property
    def remaining_bytes(self) -> int | None:
        if self.limit_bytes is None:
            return None
        return max(self.limit_bytes - self.used_bytes, 0)


class OverAllowance(Exception):
    """A new upload would not fit in the creator's allowance. The message is for the creator."""

    def __init__(self, message: str) -> None:
        super().__init__(message)
        self.message = message


def limit_for(settings: Settings) -> int | None:
    return settings.creator_storage_bytes or None


def usage(db: Session, user_id: uuid.UUID, settings: Settings) -> StorageUsage:
    """The creator's usage by kind, in one statement."""
    owned = select(Project.id).where(Project.user_id == user_id)
    owned_videos = select(Video.id).where(Video.project_id.in_(owned))
    parts = [
        select(literal("videos").label("kind"), Video.file_size.label("size")).where(
            Video.project_id.in_(owned)
        ),
        select(literal("clips"), Clip.file_size).where(
            Clip.video_id.in_(owned_videos), Clip.storage_key.is_not(None)
        ),
        select(literal("shorts"), ClipEdit.file_size).where(
            ClipEdit.video_id.in_(owned_videos), ClipEdit.storage_key.is_not(None)
        ),
        select(literal("audio"), AudioAsset.file_size).where(AudioAsset.project_id.in_(owned)),
        select(literal("visuals"), VisualAsset.file_size).where(VisualAsset.project_id.in_(owned)),
    ]
    files = union_all(*parts).subquery()
    rows = db.execute(
        select(files.c.kind, func.coalesce(func.sum(files.c.size), 0)).group_by(files.c.kind)
    ).all()
    by_kind = dict.fromkeys(KINDS, 0)
    for kind, total in rows:
        by_kind[kind] = int(total)
    return StorageUsage(
        used_bytes=sum(by_kind.values()), limit_bytes=limit_for(settings), by_kind=by_kind
    )


def size_label(size: int) -> str:
    """Bytes in the creator's words: "200 KB", "820 MB", "1.4 GB"."""
    if size >= 1024**3:
        return f"{size / 1024**3:.1f} GB".replace(".0 GB", " GB")
    if size >= 1024**2:
        return f"{round(size / 1024**2)} MB"
    return f"{max(-(-size // 1024), 0)} KB"


def check_room(db: Session, user_id: uuid.UUID, settings: Settings, announced: str | None) -> None:
    """Raise ``OverAllowance`` when a new upload cannot fit. ``announced`` is the request's
    Content-Length (absent or unreadable: only "already full" is checked)."""
    limit = limit_for(settings)
    if limit is None:
        return
    current = usage(db, user_id, settings)
    used, total = _size_words(current.used_bytes), _size_words(limit)
    if current.used_bytes >= limit:
        raise OverAllowance(
            tr(
                "Your storage is full ({used} of {total}). Delete Shorts, files or projects you "
                "no longer need to make room.",
                used=used,
                total=total,
            )
        )
    try:
        incoming = int(announced) if announced is not None else 0
    except ValueError:
        incoming = 0
    if incoming - FRAMING_SLACK > limit - current.used_bytes:
        free = _size_words(limit - current.used_bytes)
        raise OverAllowance(
            tr(
                "This file is larger than the {free} you have left. Delete Shorts, files or "
                "projects you no longer need to make room.",
                free=free,
            )
        )


_UNITS = {"GB": marked("{size} GB"), "MB": marked("{size} MB"), "KB": marked("{size} KB")}


def _size_words(size: int) -> str:
    """``size_label`` with its unit in the request's language ("1.4 GB", "1.4 Go")."""
    number, unit = size_label(size).split(" ")
    return tr(_UNITS[unit], size=number)

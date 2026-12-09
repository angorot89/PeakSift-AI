"""Where a creator's visuals and sounds come from and what they are (V1.8).

Every asset records its **origin** — how the creator has the right to use it — chosen by the
creator: made by them, owned by their company, licensed (with the licence or source written
down), public domain, or CC0. There is deliberately no "from the internet" origin: PeakSift never
fetches media, and a licensed asset without its licence written down is refused. Items added
from PeakSift's own library arrive labelled CC0 or licensed with their licence and source.

A creator may also mark an asset as **local** to a market (Morocco, "ma"), give it a **category**
(organizational only — never a sign of popularity) and, for a local asset, a **location** from the
market's list. Locations come only from the creator; PeakSift never guesses a place from what an
image shows. These labels help local-first ordering in search and Auto Edit; they never hide an
asset, and Global assets stay available everywhere.
"""

from typing import Any

from app.core.i18n import marked, tr
from app.services import markets

ORIGINS: dict[str, str] = {
    "creator_upload": marked("Made by you"),
    "company_owned": marked("Owned by your company"),
    "licensed": marked("Licensed"),
    "public_domain": marked("Public domain"),
    "cc0": marked("CC0 (no rights reserved)"),
}
VISUAL_CATEGORIES: dict[str, str] = {
    "city": marked("City"),
    "street": marked("Street"),
    "cafe": marked("Café"),
    "food": marked("Food"),
    "travel": marked("Travel"),
    "coast": marked("Coast"),
    "mountains": marked("Mountains"),
    "architecture": marked("Architecture"),
    "beauty": marked("Beauty"),
    "fashion": marked("Fashion"),
    "business": marked("Business"),
    "campus": marked("Campus"),
    "sports_atmosphere": marked("Sports atmosphere"),
    "family_lifestyle": marked("Family & lifestyle"),
}
AUDIO_CATEGORIES: dict[str, str] = {
    "cafe_ambience": marked("Café ambience"),
    "street_ambience": marked("Street ambience"),
    "market_ambience": marked("Market ambience"),
    "crowd_ambience": marked("Crowd ambience"),
    "celebration_ambience": marked("Celebration ambience"),
    "transition_sfx": marked("Transition effect"),
    "percussion_sfx": marked("Percussion effect"),
    "voice_reaction": marked("Voice reaction"),
}
LICENSE_NOTE_MAX = 300
FIELDS = ("origin", "license_note", "market", "category", "location")


def categories(family: str) -> dict[str, str]:
    return VISUAL_CATEGORIES if family == "visual" else AUDIO_CATEGORIES


def clean_labels(family: str, current: dict[str, Any], changes: dict[str, Any]) -> dict[str, Any]:
    """The asset's labels after ``changes`` (only the keys sent change), validated together.
    ValueError with a creator-facing message otherwise."""
    labels = {**current, **{k: v for k, v in changes.items() if k in FIELDS}}
    origin = labels.get("origin") or "creator_upload"
    if origin not in ORIGINS:
        raise ValueError(tr("Choose where this asset comes from"))
    note = " ".join(str(labels.get("license_note") or "").split()) or None
    if note and len(note) > LICENSE_NOTE_MAX:
        raise ValueError(tr("Keep the licence note under {n} characters", n=LICENSE_NOTE_MAX))
    if origin == "licensed" and not note:
        raise ValueError(tr("Write down the licence or where you licensed it from"))
    try:
        profile = markets.market(labels.get("market"))
    except ValueError:
        raise ValueError(tr("Unknown market")) from None
    category = labels.get("category") or None
    if category is not None and category not in categories(family):
        raise ValueError(tr("Unknown category"))
    location = labels.get("location") or None
    if not profile.is_local:
        location = None  # a Global asset has no local location
    elif location is not None and location not in profile.locations:
        raise ValueError(tr("Choose a location from the list"))
    return {"origin": origin, "license_note": note, "market": profile.code,
            "category": category, "location": location}  # fmt: skip


def read(asset) -> dict[str, Any]:
    return {field: getattr(asset, field) for field in FIELDS}

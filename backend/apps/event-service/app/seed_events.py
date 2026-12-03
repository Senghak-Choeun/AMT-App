import asyncio
from datetime import datetime, timedelta
from pathlib import Path
from shutil import copyfile

from app.core.config import settings
from app.database.mongodb import close_db, init_db
from app.database.models import Event
from app.schemas.event import EventCreate
from app.utils.enums import EventCategory, EventStatus
from app.utils.helpers import utcnow

SEED_CREATED_BY = "amt-event-seed"
SEED_CREATED_BY_EMAIL = "events@amt.app"
DEMO_IMAGE_NAME = "demo-event.jpg"


def ensure_demo_image(upload_dir: str | Path = settings.UPLOAD_DIR) -> Path:
    source = Path(__file__).resolve().parents[1] / "assets" / DEMO_IMAGE_NAME
    if not source.is_file():
        raise FileNotFoundError(f"Bundled seed event image is missing: {source}")

    image_path = Path(upload_dir) / "events" / DEMO_IMAGE_NAME
    image_path.parent.mkdir(parents=True, exist_ok=True)
    if not image_path.is_file():
        copyfile(source, image_path)
    return image_path


def demo_image_url(public_base_url: str = settings.PUBLIC_BASE_URL) -> str:
    base_url = public_base_url.rstrip("/")
    if base_url.endswith("/events"):
        base_url = f"{base_url[:-len('/events')]}/event"
    return f"{base_url}/uploads/events/{DEMO_IMAGE_NAME}"


def build_seed_events(now: datetime | None = None) -> list[EventCreate]:
    reference = (now or utcnow()).replace(second=0, microsecond=0)
    entries = [
        (
            "Scholarship Application Workshop",
            "Get practical guidance on preparing a strong scholarship application and supporting documents.",
            EventCategory.WORKSHOP,
            "AMT Community Hall, Phnom Penh",
            7,
        ),
        (
            "Community Volunteer Day",
            "Join AMT students for a day of community service, teamwork, and local outreach.",
            EventCategory.OTHER,
            "Phnom Penh",
            14,
        ),
        (
            "Academic Guidance Session",
            "Meet mentors and learn about study planning, scholarship opportunities, and student support.",
            EventCategory.ANNOUNCEMENT,
            "AMT Community Hall, Phnom Penh",
            30,
        ),
        (
            "Annual Scholarship Award Ceremony",
            "Celebrate student achievements and welcome this year's scholarship recipients.",
            EventCategory.CEREMONY,
            "Phnom Penh",
            60,
        ),
    ]

    return [
        EventCreate(
            title=title,
            description=description,
            category=category,
            location=location,
            start_at=reference + timedelta(days=days, hours=9),
            end_at=reference + timedelta(days=days, hours=11),
            status=EventStatus.PUBLISHED,
        )
        for title, description, category, location, days in entries
    ]


async def seed_events() -> tuple[int, int]:
    created = 0
    photos_assigned = 0
    ensure_demo_image()
    image_url = demo_image_url()

    try:
        await init_db()
        for payload in build_seed_events():
            existing = await Event.find_one(
                Event.title == payload.title,
                Event.created_by == SEED_CREATED_BY,
            )
            if existing is not None:
                if existing.images != [image_url]:
                    existing.images = [image_url]
                    existing.updated_at = utcnow()
                    await existing.save()
                    photos_assigned += 1
                continue
            await Event(
                **payload.model_dump(),
                images=[image_url],
                created_by=SEED_CREATED_BY,
                created_by_email=SEED_CREATED_BY_EMAIL,
            ).insert()
            created += 1
            photos_assigned += 1

        published_events = await Event.find(Event.status == EventStatus.PUBLISHED).to_list()
        for event in published_events:
            if event.images:
                continue
            event.images = [image_url]
            event.updated_at = utcnow()
            await event.save()
            photos_assigned += 1
    finally:
        await close_db()
    return created, photos_assigned


async def main() -> None:
    created, photos_assigned = await seed_events()
    print(f"Inserted {created} new event records and assigned demo photos to {photos_assigned} events.")


if __name__ == "__main__":
    asyncio.run(main())

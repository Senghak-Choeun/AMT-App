"""Idempotently seed the ten student meeting rooms used by the mobile booking UI."""

import asyncio
import os
import sys
from pathlib import Path

from dotenv import load_dotenv

SERVICE_DIR = Path(__file__).resolve().parents[1]
BACKEND_DIR = SERVICE_DIR.parents[1]
load_dotenv(BACKEND_DIR / ".env")
# This one-off database script does not use debug mode; ignore a conflicting shell value.
os.environ["DEBUG"] = "false"
sys.path.insert(0, str(SERVICE_DIR))

from app.database.mongodb import close_db, init_db  # noqa: E402
from app.database.models import Room  # noqa: E402


async def seed_rooms() -> None:
    inserted = 0
    skipped = 0
    await init_db()
    try:
        for room_number in range(1, 11):
            name = f"Meeting Room {room_number}"
            existing = await Room.find_one(Room.name == name)
            if existing is not None:
                skipped += 1
                continue

            await Room(
                name=name,
                location="Student Library",
                capacity=6 if room_number <= 6 else 12,
                amenities=[],
                is_active=True,
                created_by="system:meeting-room-seed",
            ).insert()
            inserted += 1
    finally:
        await close_db()

    print(f"Meeting room seed complete: inserted {inserted}, already present {skipped}.")


if __name__ == "__main__":
    asyncio.run(seed_rooms())

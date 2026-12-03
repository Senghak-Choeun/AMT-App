from datetime import datetime, timezone
from pathlib import Path

from app.schemas.event import EventBase
from app.seed_events import DEMO_IMAGE_NAME, build_seed_events, demo_image_url, ensure_demo_image
from app.utils.enums import EventStatus


def test_seed_events_are_published_and_future_dated():
    now = datetime(2026, 11, 29, 12, 0, tzinfo=timezone.utc)
    events = build_seed_events(now)

    assert len(events) == 4
    assert len({event.title for event in events}) == len(events)
    assert all(event.start_at > now for event in events)
    assert all(event.status == EventStatus.PUBLISHED for event in events)
    assert all(event.end_at is not None and event.end_at >= event.start_at for event in events)
    assert all(EventBase.model_validate(event.model_dump()) for event in events)


def test_demo_event_image_is_copied_into_service_uploads(tmp_path):
    source_image = Path(__file__).resolve().parents[1] / "assets" / DEMO_IMAGE_NAME
    assert source_image.is_file()
    image_path = ensure_demo_image(tmp_path)
    assert image_path.is_file()
    assert image_path.read_bytes() == source_image.read_bytes()


def test_demo_image_url_uses_gateway_event_route():
    assert demo_image_url("http://127.0.0.1:4000/events") == (
        "http://127.0.0.1:4000/event/uploads/events/demo-event.jpg"
    )

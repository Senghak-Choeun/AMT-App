async def cache_get(key: str) -> str | None:
    return None


async def cache_set(key: str, value: str | bytes, ttl: int) -> None:
    return None


async def get_list_version() -> str:
    return "0"


async def invalidate_event(event_id: object | None = None) -> None:
    return None
from collections.abc import Awaitable, Callable

TTL_SECONDS = 60


async def bump_version(ns: str, user_id: str) -> None:
    return None


async def cached_list(
    ns: str,
    user_id: str,
    suffix: str,
    loader: Callable[[], Awaitable[list[dict]]],
    ttl: int = TTL_SECONDS,
) -> list[dict]:
    return await loader()
import hashlib
from slowapi import Limiter
from slowapi.util import get_remote_address
from starlette.requests import Request

def user_or_ip_key(request: Request) -> str:
    auth = request.headers.get("authorization")
    if auth:
        return "u:" + hashlib.sha256(auth.encode()).hexdigest()[:32]
    return get_remote_address(request)


limiter = Limiter(
    key_func=user_or_ip_key,
    storage_uri="memory://",
)
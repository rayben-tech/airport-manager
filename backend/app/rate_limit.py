"""Per-process backstop for public auth routes; deployments must also rate-limit at the trusted edge."""

from collections import defaultdict, deque
from hashlib import sha256
from threading import Lock
from time import monotonic

from fastapi import HTTPException, Request, status

_WINDOWS: dict[str, deque[float]] = defaultdict(deque)
_LOCK = Lock()
_MAX_BUCKETS = 20_000


def enforce_auth_limit(request: Request, *, action: str, limit: int, seconds: int, identity: str = "") -> None:
    # Limits login attempts to block spam
    """Limit attempts per observed client and (for login) account pair; never trust X-Forwarded-For here."""
    client = request.client.host if request.client else "unknown"
    digest = sha256(f"{client}\0{identity}".encode("utf-8")).hexdigest()
    key = f"{action}:{digest}"
    now = monotonic()
    with _LOCK:
        if key not in _WINDOWS and len(_WINDOWS) >= _MAX_BUCKETS:
            expired_before = now - seconds
            for old_key in list(_WINDOWS):
                old_bucket = _WINDOWS[old_key]
                while old_bucket and old_bucket[0] < expired_before:
                    old_bucket.popleft()
                if not old_bucket:
                    del _WINDOWS[old_key]
                if len(_WINDOWS) < _MAX_BUCKETS:
                    break
            if len(_WINDOWS) >= _MAX_BUCKETS:
                del _WINDOWS[next(iter(_WINDOWS))]
        bucket = _WINDOWS[key]
        while bucket and now - bucket[0] >= seconds:
            bucket.popleft()
        if len(bucket) >= limit:
            retry_after = max(1, int(seconds - (now - bucket[0])))
            raise HTTPException(status.HTTP_429_TOO_MANY_REQUESTS, "Trop de tentatives. Réessayez plus tard.",
                                headers={"Retry-After": str(retry_after)})
        bucket.append(now)
        if len(_WINDOWS) > _MAX_BUCKETS:
            expired_before = now - seconds
            for old_key in list(_WINDOWS):
                old_bucket = _WINDOWS[old_key]
                while old_bucket and old_bucket[0] < expired_before:
                    old_bucket.popleft()
                if not old_bucket:
                    del _WINDOWS[old_key]
                if len(_WINDOWS) <= _MAX_BUCKETS:
                    break

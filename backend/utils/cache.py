"""
Unified Cache Utility: Redis (when REDIS_URL is configured) with automatic
thread-safe in-memory LRU fallback for local development or Redis outages.
"""
import json
import os
import time
import threading
from collections import OrderedDict
from typing import Any, Optional

_LOCK = threading.Lock()
_MEMORY_CACHE: OrderedDict = OrderedDict()
_MEMORY_MAX_ENTRIES = int(os.getenv("CACHE_MAX_ENTRIES", "256"))
_DEFAULT_TTL = int(os.getenv("CACHE_DEFAULT_TTL", "86400"))  # 24 hours

_redis_client = None
_redis_init_attempted = False
_redis_error: Optional[str] = None


def _get_redis():
    """Lazily initialize Redis client if REDIS_URL is set."""
    global _redis_client, _redis_init_attempted, _redis_error
    if _redis_init_attempted:
        return _redis_client

    _redis_init_attempted = True
    redis_url = os.getenv("REDIS_URL", "").strip()
    if not redis_url:
        return None

    try:
        import redis  # type: ignore
        client = redis.from_url(
            redis_url,
            decode_responses=True,
            socket_connect_timeout=1.5,
            socket_timeout=1.5,
            retry_on_timeout=False,
        )
        client.ping()
        _redis_client = client
        print(f"[CACHE] Connected to Redis ({redis_url.split('@')[-1]})")
    except Exception as exc:
        _redis_error = str(exc)
        _redis_client = None
        print(f"[CACHE] Redis unavailable ({exc}); using in-memory LRU fallback.")

    return _redis_client


def _make_key(namespace: str, key: Any) -> str:
    if isinstance(key, (tuple, list)):
        key_str = "|".join(str(k) for k in key)
    else:
        key_str = str(key)
    return f"vedic:{namespace}:{key_str}"


def cache_get(namespace: str, key: Any) -> Optional[Any]:
    """Fetch a cached value from Redis (if available) or in-memory LRU."""
    full_key = _make_key(namespace, key)
    client = _get_redis()
    if client is not None:
        try:
            raw = client.get(full_key)
            if raw is not None:
                return json.loads(raw)
        except Exception:
            pass

    now = time.monotonic()
    with _LOCK:
        entry = _MEMORY_CACHE.get(full_key)
        if entry is None:
            return None
        expires_at, val = entry
        if expires_at < now:
            _MEMORY_CACHE.pop(full_key, None)
            return None
        _MEMORY_CACHE.move_to_end(full_key)
        return val


def cache_set(namespace: str, key: Any, value: Any, ttl_seconds: int = _DEFAULT_TTL) -> None:
    """Store a value in Redis (if available) and in-memory LRU."""
    full_key = _make_key(namespace, key)
    client = _get_redis()
    if client is not None:
        try:
            client.setex(full_key, ttl_seconds, json.dumps(value, default=str))
        except Exception:
            pass

    expires_at = time.monotonic() + ttl_seconds
    with _LOCK:
        _MEMORY_CACHE[full_key] = (expires_at, value)
        _MEMORY_CACHE.move_to_end(full_key)
        while len(_MEMORY_CACHE) > _MEMORY_MAX_ENTRIES:
            _MEMORY_CACHE.popitem(last=False)


def cache_status() -> dict:
    """Report active cache backend and current in-memory entry count."""
    client = _get_redis()
    with _LOCK:
        mem_count = len(_MEMORY_CACHE)
    return {
        "backend": "redis" if client is not None else "in-memory-lru",
        "redis_configured": bool(os.getenv("REDIS_URL", "").strip()),
        "redis_connected": client is not None,
        "redis_error": _redis_error,
        "memory_entries": mem_count,
        "memory_max_entries": _MEMORY_MAX_ENTRIES,
    }

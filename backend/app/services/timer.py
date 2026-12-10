"""Server-authoritative timer logic."""

from datetime import datetime, timedelta, timezone

GRACE_WINDOW_SEC = 5


def get_server_now() -> datetime:
    """Return the current server UTC time."""
    return datetime.now(timezone.utc)


def calculate_expires_at(started_at: datetime, duration_sec: int) -> datetime:
    """Calculate the expiry timestamp from a start time and duration."""
    return started_at + timedelta(seconds=duration_sec)


def is_within_time(expires_at: datetime, now: datetime | None = None) -> bool:
    """
    Check whether *now* is still within the allowed window
    (expires_at + grace seconds).
    """
    if now is None:
        now = get_server_now()
    # Make both offset-aware for safe comparison
    if expires_at.tzinfo is None:
        expires_at = expires_at.replace(tzinfo=timezone.utc)
    if now.tzinfo is None:
        now = now.replace(tzinfo=timezone.utc)
    return now <= expires_at + timedelta(seconds=GRACE_WINDOW_SEC)

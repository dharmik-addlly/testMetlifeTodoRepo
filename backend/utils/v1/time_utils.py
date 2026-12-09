from datetime import UTC, datetime


def current_utc_iso() -> str:
    return datetime.now(UTC).isoformat()

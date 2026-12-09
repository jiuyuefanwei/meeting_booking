"""预约时间是否落在北京时间的可约范围内。"""

from __future__ import annotations

from datetime import datetime, timedelta, timezone
from typing import Optional

BEIJING = timezone(timedelta(hours=8))
OPEN = datetime.strptime("08:00", "%H:%M").time()
CLOSE = datetime.strptime("22:00", "%H:%M").time()


def parse_beijing(value: object) -> Optional[datetime]:
    if not isinstance(value, str):
        return None
    try:
        parsed = datetime.fromisoformat(value)
    except ValueError:
        return None
    if parsed.utcoffset() != timedelta(hours=8):
        return None
    if parsed.second != 0 or parsed.microsecond != 0:
        return None
    return parsed.astimezone(BEIJING)


def format_beijing(value: datetime) -> str:
    return value.astimezone(BEIJING).strftime("%Y-%m-%dT%H:%M+08:00")


def time_error(start: datetime, end: datetime, now: datetime) -> Optional[str]:
    if end <= start:
        return "时间不合法"
    if start.date() != end.date():
        return "时间不合法"
    if start.time() < OPEN or end.time() > CLOSE:
        return "时间不合法"
    if end - start > timedelta(hours=8):
        return "时间不合法"
    current = now.astimezone(BEIJING)
    if start < current or start > current + timedelta(days=14):
        return "时间不合法"
    return None

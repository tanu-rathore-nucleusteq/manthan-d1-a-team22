"""Slows down password guessing on customer sign-in: after too many failures for one email in
the window, that email is locked until the oldest failure leaves the window. Kept in memory, so
it is per API process and resets on restart.
"""

from collections import defaultdict
from datetime import datetime, timedelta
from threading import Lock

from returnright.core.exceptions import TooManyLoginAttemptsError


class LoginThrottle:
    def __init__(self, max_failures: int, window: timedelta) -> None:
        self._max_failures = max_failures
        self._window = window
        self._failures: defaultdict[str, list[datetime]] = defaultdict(list)
        self._lock = Lock()

    def check(self, key: str, now: datetime) -> None:
        """Raises TooManyLoginAttemptsError while the key is locked."""
        with self._lock:
            recent = self._recent(key, now)
            if len(recent) >= self._max_failures:
                raise TooManyLoginAttemptsError(int(self._window.total_seconds() // 60))

    def record_failure(self, key: str, now: datetime) -> None:
        with self._lock:
            self._recent(key, now).append(now)

    def reset(self, key: str) -> None:
        with self._lock:
            self._failures.pop(key, None)

    def _recent(self, key: str, now: datetime) -> list[datetime]:
        recent = [at for at in self._failures[key] if now - at < self._window]
        self._failures[key] = recent
        return recent

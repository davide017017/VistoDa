import time
from threading import Lock

MAX_ATTEMPTS = 10
WINDOW_SECONDS = 300

_attempts: dict[str, list[float]] = {}
_lock = Lock()


def register_attempt(email: str) -> bool:
    """Registra un tentativo; False se il limite è già stato raggiunto."""
    now = time.monotonic()
    key = email.lower()

    with _lock:
        for k in list(_attempts):
            recent = [t for t in _attempts[k] if now - t < WINDOW_SECONDS]
            if recent:
                _attempts[k] = recent
            else:
                del _attempts[k]

        attempts = _attempts.setdefault(key, [])
        if len(attempts) >= MAX_ATTEMPTS:
            return False

        attempts.append(now)
        return True


def reset_attempts(email: str) -> None:
    with _lock:
        _attempts.pop(email.lower(), None)

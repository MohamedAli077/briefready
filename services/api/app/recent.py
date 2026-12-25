"""Remembers recent AI answers in memory, so the same message always gets the same result and a public demo
does not spend the free quota twice. Keys are hashes, nothing is written to disk, and a restart forgets it all."""
import hashlib
import threading
import time
from collections import OrderedDict

KEEP, HOURS = 400, 6
_box: OrderedDict[str, tuple[float, object]] = OrderedDict()
_lock = threading.Lock()


def remember(kind: str, parts: tuple, make):
    """The answer for exactly these inputs, asked only once. A failure is never remembered."""
    key = kind + hashlib.sha256(repr(parts).encode()).hexdigest()
    with _lock:
        hit = _box.get(key)
        if hit and time.monotonic() - hit[0] < HOURS * 3600:
            _box.move_to_end(key)
            return hit[1]
    out = make()
    with _lock:
        _box[key] = (time.monotonic(), out)
        while len(_box) > KEEP:
            _box.popitem(last=False)
    return out


def forget() -> None:
    with _lock:
        _box.clear()

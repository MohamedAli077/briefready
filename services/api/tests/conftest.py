import os

import pytest

from app import guard, recent, storage
from app.providers import ChainProvider, GroqProvider

PG = os.environ.get("TEST_DATABASE_URL", "")  # an empty PostgreSQL made for tests. Everything in it is deleted.


@pytest.fixture(autouse=True)
def fresh_database(tmp_path, monkeypatch):
    """Every test gets its own empty database, never the real one."""
    monkeypatch.setenv("DATABASE_PATH", str(tmp_path / "test.db"))
    monkeypatch.delenv("REQUIRE_PERSISTENT", raising=False)
    monkeypatch.delenv("RENDER", raising=False)
    if PG:
        monkeypatch.setenv("DATABASE_URL", PG)
        with storage.connect() as con:
            for t in ("sessions", "projects", "users", "approvals", "asks", "translations", "copies", "gone", "codes"):
                con.execute(f"delete from {t}")
    else:
        monkeypatch.delenv("DATABASE_URL", raising=False)
    guard.hits.clear()
    recent.forget()
    GroqProvider._active = []
    ChainProvider._rest_until = 0.0

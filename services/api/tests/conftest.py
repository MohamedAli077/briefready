import pytest

from app import accounts
from app.providers import ChainProvider


@pytest.fixture(autouse=True)
def fresh_database(tmp_path, monkeypatch):
    """Every test gets its own empty database file, never the real one."""
    monkeypatch.setenv("DATABASE_PATH", str(tmp_path / "test.db"))
    accounts._hits.clear()
    ChainProvider._rest_until = 0.0

"""Where the data lives: one SQLite file, or a PostgreSQL database when DATABASE_URL is set.

Both run the same SQL. Every change to the tables is a numbered step below. A step runs once, inside one transaction,
and a SQLite file is copied first, so an upgrade that fails leaves the old data as it was.
"""
import os
import sqlite3
import threading
import time
from contextlib import contextmanager
from pathlib import Path

DEFAULT = Path(__file__).resolve().parent.parent / "data" / "briefready.db"

FIRST = """
create table if not exists users (id text primary key, email text not null unique, pw text not null, created double precision not null);
create table if not exists sessions (token_hash text primary key, user_id text not null references users(id) on delete cascade, expires double precision not null);
create table if not exists projects (
  user_id text not null references users(id) on delete cascade, id text not null, data text not null, updated double precision not null,
  primary key (user_id, id));
create table if not exists approvals (
  token text primary key, key_hash text not null, payload text not null,
  status text not null default 'pending' check (status in ('pending', 'yes', 'change', 'withdrawn')),
  name text, note text, created double precision not null, answered double precision);
create index if not exists approvals_created on approvals (created);
create table if not exists asks (
  token text primary key, key_hash text not null, payload text not null,
  status text not null default 'pending' check (status in ('pending', 'done', 'withdrawn')),
  answers text, created double precision not null, answered double precision);
create table if not exists translations (link text not null, lang text not null, data text not null, created double precision not null, primary key (link, lang));
"""
# A client can also decline a change or approve only some parts. "parts" lists what they approved.
SECOND = """
create table approvals_2 (
  token text primary key, key_hash text not null, payload text not null,
  status text not null default 'pending' check (status in ('pending', 'yes', 'change', 'no', 'partial', 'withdrawn')),
  name text, note text, created double precision not null, answered double precision, parts text);
insert into approvals_2 (token, key_hash, payload, status, name, note, created, answered) select token, key_hash, payload, status, name, note, created, answered from approvals;
drop table approvals;
alter table approvals_2 rename to approvals;
create index if not exists approvals_created on approvals (created);
"""
# Offers for the same version of an agreement share a group. The index lets only one of them ever get a yes, also when two arrive together.
THIRD = """
alter table approvals add column grp text;
create unique index approvals_one_yes on approvals (grp) where status = 'yes';
"""
# Older versions of projects, projects that were deleted, and codes sent by email.
FOURTH = """
alter table users add column verified double precision;
create table copies (
  id text primary key, user_id text not null references users(id) on delete cascade, project text not null, name text not null, data text not null,
  updated double precision not null, at double precision not null, why text not null check (why in ('auto', 'deleted')));
create index copies_of on copies (user_id, project, at);
create table gone (user_id text not null references users(id) on delete cascade, id text not null, at double precision not null, primary key (user_id, id));
create table codes (
  user_id text not null references users(id) on delete cascade, what text not null, code text not null, email text not null,
  tries integer not null, made double precision not null, primary key (user_id, what));
"""
STEPS = [FIRST, SECOND, THIRD, FOURTH]


def taken(e: Exception) -> bool:
    """True when a unique index refused the change."""
    return isinstance(e, sqlite3.IntegrityError) or getattr(e, "sqlstate", "") == "23505"


class StorageError(RuntimeError):
    """The storage cannot be used as it is set up. The message says what to do."""


def url() -> str:
    return os.environ.get("DATABASE_URL", "").strip()


def path() -> Path:
    return Path(os.environ.get("DATABASE_PATH") or DEFAULT)


def _in_container() -> bool:
    return bool(os.environ.get("RENDER")) or os.path.exists("/.dockerenv")


def _own_disk(p: Path) -> bool:
    """True when the file sits on a disk of its own, not on the container's throw-away one."""
    p = p.resolve().parent
    while not p.exists() and p != p.parent:
        p = p.parent
    while not os.path.ismount(p) and p != p.parent:
        p = p.parent
    return p != p.parent


def permanent() -> bool:
    return bool(url()) or not _in_container() or _own_disk(path())


def about() -> dict:
    """For /health. It never names a host, a path or a user."""
    return {"kind": "postgres" if url() else "file", "permanent": permanent()}


def check() -> None:
    """Called when the server starts. With REQUIRE_PERSISTENT=1 it refuses to run on storage that a restart would clear."""
    if os.environ.get("REQUIRE_PERSISTENT", "").lower() in ("1", "true", "yes") and not permanent():
        raise StorageError("REQUIRE_PERSISTENT is on, but the database file is on the container's own disk, which is cleared on every restart. "
                           "Set DATABASE_URL to a PostgreSQL database, or add a disk and point DATABASE_PATH at it.")
    with connect():
        pass
    if not permanent():
        print("[storage] WARNING: the database file is on temporary storage. Accounts, projects and links are cleared when this service restarts.", flush=True)


class _Pg:
    """The few calls the app uses, so the same SQL works on PostgreSQL."""

    def __init__(self, con):
        self.con = con

    def execute(self, sql: str, args=()):
        return self.con.execute(sql.replace("?", "%s"), args)


_idle: list[tuple] = []  # open PostgreSQL connections that nobody is using: (url, connection, since)
_lock = threading.Lock()
_ready: set[str] = set()  # databases whose tables are up to date


def _pg_open():
    import psycopg
    from psycopg.rows import dict_row

    u = url()
    while True:
        with _lock:
            at = next((i for i, x in enumerate(_idle) if x[0] == u), None)
            kept = _idle.pop(at) if at is not None else None
        if not kept:
            break
        try:
            if time.monotonic() - kept[2] > 20:  # a sleeping database drops its connections
                kept[1].execute("select 1")
                kept[1].commit()
            return kept[1]
        except psycopg.Error:
            kept[1].close()
    try:
        return psycopg.connect(u, connect_timeout=15, row_factory=dict_row)
    except psycopg.OperationalError as e:
        raise StorageError("The PostgreSQL database in DATABASE_URL could not be reached.") from e  # the original text can name the host


def _version(con) -> int:
    con.execute("create table if not exists schema_version (v integer not null)")
    r = con.execute("select max(v) as v from schema_version").fetchone()
    return (r["v"] if r else None) or 0


def _statements(sql: str):
    return [s for s in (x.strip() for x in sql.split(";")) if s]


def _upgrade(con, before=None) -> None:
    at = _version(con)
    if at > len(STEPS):
        raise StorageError(f"This database was made by a newer BriefReady (step {at}). Start the newer version, or restore a backup.")
    if at < len(STEPS) and before:
        before(at)
    for n in range(at, len(STEPS)):
        for s in _statements(STEPS[n]):
            con.execute(s)
        con.execute("insert into schema_version values (?)", (n + 1,))


def _copy_first(p: Path):
    def copy(at: int) -> None:
        """A copy next to the file, only when there is something in it to lose."""
        src = sqlite3.connect(p)
        try:
            if not src.execute("select 1 from sqlite_master where name = 'users'").fetchone():
                return
            to = p.with_name(f"{p.name}.before-step-{at + 1}")
            if not to.exists():
                dst = sqlite3.connect(to)
                src.backup(dst)
                dst.close()
        finally:
            src.close()
    return copy


@contextmanager
def connect():
    """One short transaction. Rolls back when anything inside fails."""
    if url():
        con = _pg_open()
        try:
            wrapped = _Pg(con)
            if url() not in _ready:
                con.execute("select pg_advisory_xact_lock(7215023)")  # two servers starting together take turns
                _upgrade(wrapped)
                con.commit()
                _ready.add(url())
            yield wrapped
            con.commit()
        except BaseException:
            try:
                con.rollback()
            except Exception:  # noqa: BLE001  the connection is gone, and the first error matters more
                con.close()
            raise
        finally:
            if not con.closed:
                with _lock:
                    if len(_idle) < 5:
                        _idle.append((url(), con, time.monotonic()))
                    else:
                        con.close()
        return
    p = path()
    p.parent.mkdir(parents=True, exist_ok=True)
    con = sqlite3.connect(p, timeout=10, isolation_level=None)  # this file opens and closes the transactions itself
    con.row_factory = sqlite3.Row
    try:
        con.execute("pragma foreign_keys = on")
        if str(p) not in _ready or not p.stat().st_size:
            con.execute("begin immediate")
            _upgrade(con, _copy_first(p))
            con.execute("commit")
            _ready.add(str(p))
        con.execute("begin immediate")
        yield con
        con.execute("commit")
    except BaseException:
        if con.in_transaction:
            con.execute("rollback")
        raise
    finally:
        con.close()

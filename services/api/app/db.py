"""BriefReady's own database: one SQLite file, no outside service.

Holds accounts, each account's projects, and client approval links. Passwords are stored as salted
scrypt hashes, and session tokens and link keys as SHA-256 hashes, so the file never holds a usable secret.
"""
import hashlib
import hmac
import os
import re
import secrets
import sqlite3
import time
from contextlib import contextmanager
from pathlib import Path

DEFAULT = Path(__file__).resolve().parent.parent / "data" / "briefready.db"
SESSION_DAYS = 30
LINK_DAYS = 60
EMAIL = re.compile(r"^[^\s@]+@[^\s@]+\.[^\s@]+$")

SCHEMA = """
create table if not exists users (id text primary key, email text not null unique, pw text not null, created real not null);
create table if not exists sessions (token_hash text primary key, user_id text not null references users(id) on delete cascade, expires real not null);
create table if not exists projects (
  user_id text not null references users(id) on delete cascade, id text not null, data text not null, updated real not null,
  primary key (user_id, id));
create table if not exists approvals (
  token text primary key, key_hash text not null, payload text not null,
  status text not null default 'pending' check (status in ('pending', 'yes', 'change', 'withdrawn')),
  name text, note text, created real not null, answered real);
create index if not exists approvals_created on approvals (created);
"""


@contextmanager
def connect():
    """One short transaction. Rolls back when anything inside fails."""
    path = Path(os.environ.get("DATABASE_PATH") or DEFAULT)
    path.parent.mkdir(parents=True, exist_ok=True)
    con = sqlite3.connect(path, timeout=10)
    con.row_factory = sqlite3.Row
    try:
        con.execute("pragma foreign_keys = on")
        con.executescript(SCHEMA)
        with con:
            yield con
    finally:
        con.close()


def _sha(s: str) -> str:
    return hashlib.sha256(s.encode()).hexdigest()


def _scrypt(password: str, salt: bytes) -> str:
    return hashlib.scrypt(password.encode(), salt=salt, n=2**14, r=8, p=1).hex()


def hash_password(password: str) -> str:
    salt = secrets.token_bytes(16)
    return salt.hex() + ":" + _scrypt(password, salt)


def check_password(password: str, stored: str) -> bool:
    salt, digest = stored.split(":")
    return hmac.compare_digest(_scrypt(password, bytes.fromhex(salt)), digest)


_NOBODY = hash_password(secrets.token_hex(8))  # checked when the email is unknown, so both cases take as long


def _open_session(con: sqlite3.Connection, user_id: str) -> str:
    token = secrets.token_urlsafe(32)
    con.execute("delete from sessions where expires < ?", (time.time(),))
    con.execute("insert into sessions values (?, ?, ?)", (_sha(token), user_id, time.time() + SESSION_DAYS * 86400))
    return token


def sign_up(email: str, password: str) -> dict | None:
    """Makes the account and signs it in. None when the email is taken."""
    uid, email = secrets.token_hex(16), email.strip().lower()
    hashed = hash_password(password)
    with connect() as con:
        if con.execute("insert or ignore into users values (?, ?, ?, ?)", (uid, email, hashed, time.time())).rowcount == 0:
            return None
        return {"token": _open_session(con, uid), "user": {"id": uid, "email": email}}


def sign_in(email: str, password: str) -> dict | None:
    with connect() as con:
        u = con.execute("select * from users where email = ?", (email.strip().lower(),)).fetchone()
        if not check_password(password, u["pw"] if u else _NOBODY) or not u:
            return None
        return {"token": _open_session(con, u["id"]), "user": {"id": u["id"], "email": u["email"]}}


def user_of(token: str) -> dict | None:
    with connect() as con:
        u = con.execute("select u.id, u.email from sessions s join users u on u.id = s.user_id where s.token_hash = ? and s.expires > ?", (_sha(token), time.time())).fetchone()
        return dict(u) if u else None


def sign_out(token: str) -> None:
    with connect() as con:
        con.execute("delete from sessions where token_hash = ?", (_sha(token),))


def list_projects(uid: str) -> list[str]:
    with connect() as con:
        return [r["data"] for r in con.execute("select data from projects where user_id = ? order by updated desc limit 200", (uid,))]


def save_project(uid: str, pid: str, data: str, updated: float) -> None:
    with connect() as con:
        con.execute("insert into projects values (?, ?, ?, ?) on conflict (user_id, id) do update set data = excluded.data, updated = excluded.updated", (uid, pid, data, updated))


def delete_project(uid: str, pid: str) -> None:
    with connect() as con:
        con.execute("delete from projects where user_id = ? and id = ?", (uid, pid))


def create_link(payload: str) -> dict:
    """Returns the token for the client and a separate key that only the sender keeps."""
    token, key = secrets.token_hex(16), secrets.token_hex(16)
    with connect() as con:
        con.execute("delete from approvals where created < ?", (time.time() - LINK_DAYS * 86400,))
        con.execute("insert into approvals (token, key_hash, payload, created) values (?, ?, ?, ?)", (token, _sha(key), payload, time.time()))
    return {"token": token, "key": key}


def read_link(token: str) -> dict | None:
    with connect() as con:
        r = con.execute("select * from approvals where token = ?", (token,)).fetchone()
        return dict(r) if r else None


def answer_link(token: str, status: str, name: str, note: str) -> None:
    """The client answers once. A second answer, or an answer to a withdrawn link, changes nothing."""
    with connect() as con:
        con.execute("update approvals set status = ?, name = ?, note = ?, answered = ? where token = ? and status = 'pending'", (status, name, note or None, time.time(), token))


def withdraw_link(token: str, key: str) -> bool:
    with connect() as con:
        return con.execute("update approvals set status = 'withdrawn' where token = ? and key_hash = ? and status = 'pending'", (token, _sha(key))).rowcount > 0

"""BriefReady's own database. storage.py decides where it lives: a file, or PostgreSQL.

Holds accounts, each account's projects, and the links clients open to answer or approve. Passwords are stored as salted
scrypt hashes, and session tokens and link keys as SHA-256 hashes, so the database never holds a usable secret.
"""
import hashlib
import hmac
import json
import re
import secrets
import time

from .storage import connect, taken

SESSION_DAYS = 30
LINK_DAYS = 60
EMAIL = re.compile(r"^[^\s@]+@[^\s@]+\.[^\s@]+$")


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


def _open_session(con, user_id: str) -> str:
    token = secrets.token_urlsafe(32)
    con.execute("delete from sessions where expires < ?", (time.time(),))
    con.execute("insert into sessions values (?, ?, ?)", (_sha(token), user_id, time.time() + SESSION_DAYS * 86400))
    return token


def sign_up(email: str, password: str) -> dict | None:
    """Makes the account and signs it in. None when the email is taken."""
    uid, email = secrets.token_hex(16), email.strip().lower()
    hashed = hash_password(password)
    with connect() as con:
        if con.execute("insert into users values (?, ?, ?, ?) on conflict do nothing", (uid, email, hashed, time.time())).rowcount == 0:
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


def save_project(uid: str, pid: str, data: str, updated: float, base: float | None = None) -> str | None:
    """Saves a project. "base" is the version this edit started from. When the stored one is a different version,
    nothing is written and the stored copy is returned, so two devices cannot overwrite each other unseen."""
    with connect() as con:
        if base is None:
            con.execute("insert into projects values (?, ?, ?, ?) on conflict (user_id, id) do update set data = excluded.data, updated = excluded.updated", (uid, pid, data, updated))
            return None
        if con.execute("update projects set data = ?, updated = ? where user_id = ? and id = ? and updated = ?", (data, updated, uid, pid, base)).rowcount:
            return None
        if con.execute("insert into projects values (?, ?, ?, ?) on conflict do nothing", (uid, pid, data, updated)).rowcount:
            return None
        now = con.execute("select data from projects where user_id = ? and id = ?", (uid, pid)).fetchone()["data"]
        return None if now == data else now


def delete_project(uid: str, pid: str) -> None:
    with connect() as con:
        con.execute("delete from projects where user_id = ? and id = ?", (uid, pid))


class AlreadyAnswered(Exception):
    """The client answered the link that was about to be replaced."""


def create_link(payload: str, replaces: tuple[str, str] | None = None, group: str = "") -> dict:
    """Returns the token for the client and a separate key that only the sender keeps. The link it replaces stops working
    in the same step. If the client answered that one a moment ago, no new link is made."""
    token, key = secrets.token_hex(16), secrets.token_hex(16)
    with connect() as con:
        old = time.time() - LINK_DAYS * 86400
        con.execute("delete from approvals where created < ?", (old,))
        con.execute("delete from translations where created < ?", (old,))
        if replaces and not con.execute("update approvals set status = 'withdrawn' where token = ? and key_hash = ? and status = 'pending'", (replaces[0], _sha(replaces[1]))).rowcount:
            r = con.execute("select status from approvals where token = ? and key_hash = ?", (replaces[0], _sha(replaces[1]))).fetchone()
            if r and r["status"] != "withdrawn":
                raise AlreadyAnswered
        # An offer made after the yes is a new one, so the old group must not block it.
        grp = _sha(group) if group else None
        if grp and con.execute("select 1 from approvals where grp = ? and status = 'yes'", (grp,)).fetchone():
            grp = None
        con.execute("insert into approvals (token, key_hash, payload, created, grp) values (?, ?, ?, ?, ?)", (token, _sha(key), payload, time.time(), grp))
    return {"token": token, "key": key}


def read_link(token: str) -> dict | None:
    with connect() as con:
        r = con.execute("select * from approvals where token = ?", (token,)).fetchone()
        return dict(r) if r else None


def answer_link(token: str, status: str, name: str, note: str, parts: list[str] | None = None) -> None:
    """The client answers once. A second answer, or an answer to a withdrawn link, changes nothing.
    Of several offers for the same version only one can get a yes. The others stop working."""
    try:
        with connect() as con:
            con.execute("update approvals set status = ?, name = ?, note = ?, answered = ?, parts = ? where token = ? and status = 'pending'",
                        (status, name, note or None, time.time(), json.dumps(parts, ensure_ascii=False) if parts else None, token))
    except Exception as e:
        if not taken(e):
            raise
        with connect() as con:  # another offer for this version got its yes first
            con.execute("update approvals set status = 'withdrawn' where token = ? and status = 'pending'", (token,))
        return
    if status == "yes":
        # A step of its own: two answers that wait for each other inside one step would block both.
        with connect() as con:
            con.execute("update approvals set status = 'withdrawn' where status = 'pending' and grp = (select grp from approvals where token = ? and status = 'yes')", (token,))


def _stop(table: str, token: str, key: str) -> str:
    """Withdraws an unanswered link and says what it is now. Asking twice is safe."""
    with connect() as con:
        con.execute(f"update {table} set status = 'withdrawn' where token = ? and key_hash = ? and status = 'pending'", (token, _sha(key)))
        r = con.execute(f"select status, key_hash from {table} where token = ?", (token,)).fetchone()
    return "gone" if not r else r["status"] if owns(r["key_hash"], key) else "refused"


def withdraw_link(token: str, key: str) -> str:
    return _stop("approvals", token, key)


def owns(key_hash: str, key: str) -> bool:
    return hmac.compare_digest(key_hash, _sha(key))


def create_ask(payload: str) -> dict:
    """A link with questions. Same idea as an approval link: a token for the client, a key for the sender."""
    token, key = secrets.token_hex(16), secrets.token_hex(16)
    with connect() as con:
        old = time.time() - LINK_DAYS * 86400
        con.execute("delete from asks where created < ?", (old,))
        con.execute("delete from translations where created < ?", (old,))
        con.execute("insert into asks (token, key_hash, payload, created) values (?, ?, ?, ?)", (token, _sha(key), payload, time.time()))
    return {"token": token, "key": key}


def read_ask(token: str) -> dict | None:
    with connect() as con:
        r = con.execute("select * from asks where token = ?", (token,)).fetchone()
        return dict(r) if r else None


def answer_ask(token: str, answers: str) -> bool:
    """The client answers once. False when it was already answered or withdrawn."""
    with connect() as con:
        return con.execute("update asks set status = 'done', answers = ?, answered = ? where token = ? and status = 'pending'", (answers, time.time(), token)).rowcount > 0


def withdraw_ask(token: str, key: str) -> str:
    return _stop("asks", token, key)


def read_translation(link: str, lang: str) -> str | None:
    with connect() as con:
        r = con.execute("select data from translations where link = ? and lang = ?", (link, lang)).fetchone()
        return r["data"] if r else None


def save_translation(link: str, lang: str, data: str) -> None:
    with connect() as con:
        con.execute("insert into translations values (?, ?, ?, ?) on conflict (link, lang) do update set data = excluded.data", (link, lang, data, time.time()))

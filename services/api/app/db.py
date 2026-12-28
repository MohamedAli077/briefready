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

COPY_EVERY, COPIES, KEEP_DELETED = 3600, 10, 30 * 86400  # an automatic copy at most once an hour, the last ten of a project
CODE_LIFE, CODE_TRIES = 15 * 60, 5

SESSION_DAYS = 30
LINK_DAYS = 60
AGREED_DAYS = 730  # what a client agreed to stays readable longer, but not for ever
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
    _purge(con)
    con.execute("insert into sessions values (?, ?, ?)", (_sha(token), user_id, time.time() + SESSION_DAYS * 86400))
    return token


def sign_up(email: str, password: str) -> dict | None:
    """Makes the account and signs it in. None when the email is taken."""
    uid, email = secrets.token_hex(16), email.strip().lower()
    hashed = hash_password(password)
    with connect() as con:
        if con.execute("insert into users (id, email, pw, created) values (?, ?, ?, ?) on conflict do nothing", (uid, email, hashed, time.time())).rowcount == 0:
            return None
        return {"token": _open_session(con, uid), "user": {"id": uid, "email": email, "verified": False}}


def _shown(u) -> dict:
    return {"id": u["id"], "email": u["email"], "verified": u["verified"] is not None}


def sign_in(email: str, password: str) -> dict | None:
    with connect() as con:
        u = con.execute("select * from users where email = ?", (email.strip().lower(),)).fetchone()
        if not check_password(password, u["pw"] if u else _NOBODY) or not u:
            return None
        return {"token": _open_session(con, u["id"]), "user": _shown(u)}


def user_of(token: str) -> dict | None:
    with connect() as con:
        u = con.execute("select u.id, u.email, u.verified from sessions s join users u on u.id = s.user_id where s.token_hash = ? and s.expires > ?", (_sha(token), time.time())).fetchone()
        return _shown(u) if u else None


def sign_out(token: str) -> None:
    with connect() as con:
        con.execute("delete from sessions where token_hash = ?", (_sha(token),))


def code_wait(uid: str, what: str, email: str) -> int:
    """Seconds until a code can be made for another address. 0 when it can be made now, or when this address already got one."""
    with connect() as con:
        old = con.execute("select made, email from codes where user_id = ? and what = ?", (uid, what)).fetchone()
    return max(0, int(60 - (time.time() - old["made"])) + 1) if old and old["email"] != email and time.time() - old["made"] < 60 else 0


def make_code(uid: str, what: str, email: str) -> str | None:
    """A new code of six digits. Only its hash is kept. None when one was made less than a minute ago."""
    code = f"{secrets.randbelow(10**6):06d}"
    with connect() as con:
        old = con.execute("select made from codes where user_id = ? and what = ?", (uid, what)).fetchone()
        if old and time.time() - old["made"] < 60:
            return None
        con.execute("insert into codes values (?, ?, ?, ?, 0, ?) on conflict (user_id, what) do update set code = excluded.code, email = excluded.email, tries = 0, made = excluded.made",
                    (uid, what, hash_password(code), email, time.time()))
    return code


def _use_code(uid: str, what: str, code: str) -> str | None:
    """The address the code was sent to, once. A wrong try is counted, also when tries arrive together."""
    with connect() as con:
        if not con.execute("update codes set tries = tries + 1 where user_id = ? and what = ? and tries < ? and made > ?", (uid, what, CODE_TRIES, time.time() - CODE_LIFE)).rowcount:
            return None
        r = con.execute("select code, email from codes where user_id = ? and what = ?", (uid, what)).fetchone()
    if not check_password(code.strip(), r["code"]):
        return None
    with connect() as con:
        return r["email"] if con.execute("delete from codes where user_id = ? and what = ? and code = ?", (uid, what, r["code"])).rowcount else None


def user_by_email(email: str) -> dict | None:
    with connect() as con:
        u = con.execute("select id, email, verified from users where email = ?", (email.strip().lower(),)).fetchone()
        return _shown(u) if u else None


def verify(uid: str, code: str) -> bool:
    to = _use_code(uid, "verify", code)
    if not to:
        return False
    with connect() as con:
        return con.execute("update users set verified = ? where id = ? and email = ?", (time.time(), uid, to)).rowcount > 0


def reset_password(email: str, code: str, password: str) -> dict | None:
    """Sets a new password and signs out every device. The code came by email, so the address is confirmed too."""
    u = user_by_email(email)
    if not u or not _use_code(u["id"], "reset", code):
        return None
    hashed = hash_password(password)
    with connect() as con:
        con.execute("update users set pw = ?, verified = ? where id = ?", (hashed, time.time(), u["id"]))
        con.execute("delete from sessions where user_id = ?", (u["id"],))
        con.execute("delete from codes where user_id = ?", (u["id"],))
        return {"token": _open_session(con, u["id"]), "user": {**u, "verified": True}}


def password_ok(uid: str, password: str) -> bool:
    with connect() as con:
        u = con.execute("select pw from users where id = ?", (uid,)).fetchone()
    return bool(u) and check_password(password, u["pw"])


def change_password(uid: str, token: str, password: str) -> None:
    """Sets a new password. This device stays signed in, every other one is signed out, and open codes stop working."""
    hashed = hash_password(password)
    with connect() as con:
        con.execute("update users set pw = ? where id = ?", (hashed, uid))
        con.execute("delete from sessions where user_id = ? and token_hash <> ?", (uid, _sha(token)))
        con.execute("delete from codes where user_id = ?", (uid,))


def _links(x):
    """Every client link inside a saved project, with the key that shows it belongs to this account."""
    if isinstance(x, dict):
        if isinstance(x.get("token"), str) and isinstance(x.get("key"), str):
            yield x["token"], x["key"]
        x = list(x.values())
    if isinstance(x, list):
        for y in x:
            yield from _links(y)


def delete_account(uid: str) -> None:
    """Removes the account with its projects, copies, codes and sign-ins, and the client links made from its projects. There is no way back."""
    with connect() as con:
        rows = con.execute("select data from projects where user_id = ?", (uid,)).fetchall() + con.execute("select data from copies where user_id = ?", (uid,)).fetchall()
        for token, key in {k for r in rows for k in _links(json.loads(r["data"]))}:
            for table in ("approvals", "asks"):
                if con.execute(f"delete from {table} where token = ? and key_hash = ?", (token, _sha(key))).rowcount:
                    con.execute("delete from translations where link = ?", (token,))
        for table in ("sessions", "codes", "copies", "gone", "projects"):
            con.execute(f"delete from {table} where user_id = ?", (uid,))
        con.execute("delete from users where id = ?", (uid,))


def change_email(uid: str, code: str) -> str | None:
    """Moves the account to the address the code was sent to. None for a wrong code, "" when somebody has that address by now."""
    to = _use_code(uid, "email", code)
    if not to:
        return None
    try:
        with connect() as con:
            con.execute("update users set email = ?, verified = ? where id = ?", (to, time.time(), uid))
            con.execute("delete from codes where user_id = ?", (uid,))
    except Exception as e:
        if not taken(e):
            raise
        return ""
    return to


def list_projects(uid: str) -> list[str]:
    with connect() as con:
        return [r["data"] for r in con.execute("select data from projects where user_id = ? order by updated desc limit 200", (uid,))]


class Deleted(Exception):
    """This project was deleted, maybe on another device. Only a restore brings it back."""


def _purge(con) -> None:
    """A month after a project was deleted, every copy of it goes, for all accounts. Runs at each sign-in and each delete."""
    old = time.time() - KEEP_DELETED
    con.execute("delete from copies where exists (select 1 from gone g where g.user_id = copies.user_id and g.id = copies.project and g.at < ?)", (old,))
    con.execute("delete from copies where why = 'deleted' and at < ?", (old,))


def _copy(con, uid: str, pid: str, row, why: str) -> None:
    con.execute("insert into copies values (?, ?, ?, ?, ?, ?, ?, ?)", (secrets.token_hex(12), uid, pid, str(json.loads(row["data"]).get("name", ""))[:200], row["data"], row["updated"], time.time(), why))


def _keep_old(con, uid: str, pid: str, row) -> None:
    """The version that was just replaced, at most once an hour. The oldest automatic copies go."""
    last = con.execute("select max(at) as at from copies where user_id = ? and project = ? and why = 'auto'", (uid, pid)).fetchone()["at"]
    if last and time.time() - last < COPY_EVERY:
        return
    _copy(con, uid, pid, row, "auto")
    con.execute("delete from copies where user_id = ? and project = ? and why = 'auto' and id not in (select id from copies where user_id = ? and project = ? and why = 'auto' order by at desc limit ?)", (uid, pid, uid, pid, COPIES))


def list_copies(uid: str) -> list[dict]:
    with connect() as con:
        _purge(con)
        rows = con.execute("select c.id, c.project, c.name, c.at, c.why, g.id as dead from copies c left join gone g on g.user_id = c.user_id and g.id = c.project where c.user_id = ? order by c.at desc limit 300", (uid,)).fetchall()
    return [{"id": r["id"], "project": r["project"], "name": r["name"], "at": r["at"], "deleted": r["dead"] is not None} for r in rows]


def read_copy(uid: str, cid: str) -> str | None:
    with connect() as con:
        _purge(con)
        r = con.execute("select data from copies where user_id = ? and id = ?", (uid, cid)).fetchone()
        return r["data"] if r else None


def drop_copy(uid: str, cid: str) -> bool:
    """Deletes a backup for ever. Of a deleted project every version goes, because the list shows only the last one."""
    with connect() as con:
        r = con.execute("select c.project, g.id as dead from copies c left join gone g on g.user_id = c.user_id and g.id = c.project where c.user_id = ? and c.id = ?", (uid, cid)).fetchone()
        if not r:
            return False
        if r["dead"] is not None:
            con.execute("delete from copies where user_id = ? and project = ?", (uid, r["project"]))
        else:
            con.execute("delete from copies where user_id = ? and id = ?", (uid, cid))
        return True


def gone(uid: str) -> list[str]:
    with connect() as con:
        return [r["id"] for r in con.execute("select id from gone where user_id = ?", (uid,))]


def save_project(uid: str, pid: str, data: str, updated: float, base: float | None = None, restore: bool = False) -> str | None:
    """Saves a project. "base" is the version this edit started from. When the stored one is a different version,
    nothing is written and the stored copy is returned, so two devices cannot overwrite each other unseen."""
    with connect() as con:
        if restore:
            con.execute("delete from gone where user_id = ? and id = ?", (uid, pid))
        elif con.execute("select 1 from gone where user_id = ? and id = ?", (uid, pid)).fetchone():
            raise Deleted
        was = con.execute("select data, updated from projects where user_id = ? and id = ?", (uid, pid)).fetchone()
        if base is None:
            if was and was["data"] != data:
                _keep_old(con, uid, pid, was)
            con.execute("insert into projects values (?, ?, ?, ?) on conflict (user_id, id) do update set data = excluded.data, updated = excluded.updated", (uid, pid, data, updated))
            return None
        if con.execute("update projects set data = ?, updated = ? where user_id = ? and id = ? and updated = ?", (data, updated, uid, pid, base)).rowcount:
            if was and was["data"] != data:
                _keep_old(con, uid, pid, was)
            return None
        if con.execute("insert into projects values (?, ?, ?, ?) on conflict do nothing", (uid, pid, data, updated)).rowcount:
            return None
        now = con.execute("select data from projects where user_id = ? and id = ?", (uid, pid)).fetchone()["data"]
        return None if now == data else now


def delete_project(uid: str, pid: str) -> None:
    with connect() as con:
        was = con.execute("select data, updated from projects where user_id = ? and id = ?", (uid, pid)).fetchone()
        if not was:
            return
        _purge(con)
        _copy(con, uid, pid, was, "deleted")
        con.execute("delete from projects where user_id = ? and id = ?", (uid, pid))
        con.execute("insert into gone values (?, ?, ?) on conflict do nothing", (uid, pid, time.time()))


class AlreadyAnswered(Exception):
    """The client answered the link that was about to be replaced."""


def create_link(payload: str, replaces: tuple[str, str] | None = None, group: str = "") -> dict:
    """Returns the token for the client and a separate key that only the sender keeps. The link it replaces stops working
    in the same step. If the client answered that one a moment ago, no new link is made."""
    token, key = secrets.token_hex(16), secrets.token_hex(16)
    with connect() as con:
        old = time.time() - LINK_DAYS * 86400
        con.execute("delete from approvals where created < ? or (created < ? and status not in ('yes', 'partial'))", (time.time() - AGREED_DAYS * 86400, old))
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


def answer_link(token: str, status: str, name: str, note: str, parts: list[str] | None = None) -> bool:
    """The client answers once. A second answer, or an answer to a withdrawn link, changes nothing. True when this answer was saved.
    Of several offers for the same version only one can get a yes. The others stop working."""
    try:
        with connect() as con:
            saved = con.execute("update approvals set status = ?, name = ?, note = ?, answered = ?, parts = ? where token = ? and status = 'pending'",
                        (status, name, note or None, time.time(), json.dumps(parts, ensure_ascii=False) if parts else None, token)).rowcount > 0
    except Exception as e:
        if not taken(e):
            raise
        with connect() as con:  # another offer for this version got its yes first
            con.execute("update approvals set status = 'withdrawn' where token = ? and status = 'pending'", (token,))
        return False
    if status == "yes":
        # A step of its own: two answers that wait for each other inside one step would block both.
        with connect() as con:
            con.execute("update approvals set status = 'withdrawn' where status = 'pending' and grp = (select grp from approvals where token = ? and status = 'yes')", (token,))
    return saved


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

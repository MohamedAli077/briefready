import re

import pytest
from fastapi.testclient import TestClient

from app import db, mail, storage
from app.main import app
from test_accounts import PW, join

c = TestClient(app)
NEW = "another-long-password"


@pytest.fixture
def box(monkeypatch):
    """Emails that would have been sent. Nothing leaves this computer."""
    monkeypatch.setenv("BREVO_API_KEY", "test")
    monkeypatch.setenv("MAIL_FROM", "me@example.com")
    sent: list[tuple[str, str]] = []
    monkeypatch.setattr(mail, "send", lambda to, subject, text: sent.append((to, text)))
    return sent


def code(box):
    return re.search(r"\b\d{6}\b", box[-1][1]).group()


def later():
    with storage.connect() as con:
        con.execute("update codes set made = made - 61")


def test_without_a_mail_key_nothing_is_offered(monkeypatch):
    monkeypatch.delenv("BREVO_API_KEY", raising=False)
    assert c.get("/health").json()["mail"] is False
    assert c.post("/auth/forgot", json={"email": "ravi@example.com"}).status_code == 503


def test_confirm_the_address(box):
    h = join()
    assert box[0][0] == "ravi@example.com" and c.get("/auth/me", headers=h).json()["verified"] is False
    assert c.post("/auth/verify", json={"code": "x"}, headers=h).status_code == 400
    assert c.post("/auth/verify", json={"code": " " + code(box) + " "}, headers=h).json()["verified"] is True
    assert c.get("/auth/me", headers=h).json()["verified"] is True


def test_forgotten_password(box):
    h = join()
    assert c.post("/auth/forgot", json={"email": "Ravi@example.com"}).json() == {"ok": True}
    r = {"email": "ravi@example.com", "code": code(box), "password": NEW}
    assert c.post("/auth/reset", json={**r, "password": "short"}).status_code == 400
    s = c.post("/auth/reset", json=r)
    assert s.status_code == 200 and s.json()["user"]["verified"] is True
    assert c.get("/auth/me", headers=h).status_code == 401  # other devices are signed out
    assert c.get("/auth/me", headers={"Authorization": "Bearer " + s.json()["token"]}).status_code == 200
    assert c.post("/auth/signin", json={"email": "ravi@example.com", "password": PW}).status_code == 401
    assert c.post("/auth/signin", json={"email": "ravi@example.com", "password": NEW}).status_code == 200
    assert c.post("/auth/reset", json=r).status_code == 400  # a code works once


def test_an_unknown_address_gets_the_same_answer_and_no_email(box):
    assert c.post("/auth/forgot", json={"email": "nobody@example.com"}).json() == {"ok": True}
    assert box == []


def test_guessing_a_code_is_stopped(box):
    join()
    c.post("/auth/forgot", json={"email": "ravi@example.com"})
    right = code(box)
    wrong = "000000" if right != "000000" else "111111"
    for _ in range(db.CODE_TRIES):
        assert c.post("/auth/reset", json={"email": "ravi@example.com", "code": wrong, "password": NEW}).status_code == 400
    assert c.post("/auth/reset", json={"email": "ravi@example.com", "code": right, "password": NEW}).status_code == 400


def test_an_old_code_and_a_code_for_something_else_do_not_work(box):
    h = join()
    assert c.post("/auth/reset", json={"email": "ravi@example.com", "code": code(box), "password": NEW}).status_code == 400
    with storage.connect() as con:
        con.execute("update codes set made = made - 1000")
    assert c.post("/auth/verify", json={"code": code(box)}, headers=h).status_code == 400


def test_emails_are_limited(box):
    join()
    n = len(box)
    c.post("/auth/forgot", json={"email": "ravi@example.com"})
    c.post("/auth/forgot", json={"email": "ravi@example.com"})
    assert len(box) == n + 1  # one a minute
    codes = []
    for _ in range(5):
        later()
        codes.append(c.post("/auth/forgot", json={"email": "ravi@example.com"}).status_code)
    assert codes[-1] == 429


def test_change_the_address(box):
    h = join()
    join("sara@example.com")
    ask = lambda to, pw=PW: c.post("/auth/email", json={"email": to, "password": pw}, headers=h).status_code  # noqa: E731
    assert ask("new@example.com", "wrong") == 400 and ask("sara@example.com") == 409 and ask("new@example.com") == 200
    assert box[-1][0] == "new@example.com" and c.get("/auth/me", headers=h).json()["email"] == "ravi@example.com"
    assert c.post("/auth/email/confirm", json={"code": code(box)}, headers=h).json()["email"] == "new@example.com"
    assert box[-1][0] == "ravi@example.com" and "changed" in box[-1][1]
    assert c.post("/auth/signin", json={"email": "new@example.com", "password": PW}).status_code == 200
    assert c.post("/auth/signin", json={"email": "ravi@example.com", "password": PW}).status_code == 401


def test_an_address_that_was_taken_meanwhile(box):
    h = join()
    c.post("/auth/email", json={"email": "new@example.com", "password": PW}, headers=h)
    k = code(box)
    join("new@example.com")
    assert c.post("/auth/email/confirm", json={"code": k}, headers=h).status_code == 409


def test_codes_are_not_stored_or_printed(box, capsys, monkeypatch):
    join()
    with storage.connect() as con:
        assert code(box) not in repr([dict(r) for r in con.execute("select code from codes").fetchall()])[:9]
        assert all(":" in r["code"] for r in con.execute("select code from codes").fetchall())
    monkeypatch.setattr(mail, "send", lambda *a: 1 / 0)
    join("sara@example.com")  # a mail failure does not stop a sign-up
    out = capsys.readouterr().out
    assert "could not send" in out and "sara" not in out


def test_many_sign_ups_from_one_place_cannot_use_up_the_mail_plan(box):
    from app import guard
    for n in range(35):
        guard.hits.pop("60|in:testclient", None)
        join(f"p{n}@example.com")  # the account is made either way
    assert len(box) == 30


def test_a_sign_in_cannot_reset_the_email_limits(box, monkeypatch):
    from app import guard
    clock = [1000.0]
    monkeypatch.setattr(guard.time, "monotonic", lambda: clock[0])
    for _ in range(5):
        guard.limit("mailall", 5, 3600)
    clock[0] += 120
    for name in ("mailall", "everyone", "all"):
        c.post("/auth/signin", json={"email": name, "password": "x"})
    guard.limit("mailall", 5)  # the same name with a short window is another list
    with pytest.raises(Exception) as e:
        guard.limit("mailall", 5, 3600)
    assert e.value.status_code == 429


def test_a_second_address_within_a_minute_says_wait(box):
    h = join()
    ask = lambda to: c.post("/auth/email", json={"email": to, "password": PW}, headers=h)  # noqa: E731
    assert ask("one@example.org").status_code == 200
    n, r = len(box), ask("two@example.org")
    assert r.status_code == 429 and "seconds" in r.json()["detail"] and len(box) == n
    assert ask("one@example.org").status_code == 200  # the code for this one is still good
    later()
    assert ask("two@example.org").status_code == 200 and box[-1][0] == "two@example.org"

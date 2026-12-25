"""Backup and restore for BriefReady's database (a SQLite file, or PostgreSQL when DATABASE_URL is set).

    python backup.py save my-backup.json       writes everything to one file
    python backup.py load my-backup.json       puts it back, only into an empty database

To move from the file to PostgreSQL: save without DATABASE_URL, set DATABASE_URL, then load.
The backup holds clients' messages and password hashes. Keep it private and never commit it.
"""
import json
import os
import sys
from pathlib import Path

from app.storage import STEPS, about, connect

TABLES = ["users", "sessions", "projects", "approvals", "asks", "translations", "copies", "gone", "codes"]


def save(to: Path) -> int:
    with connect() as con:
        data = {t: [dict(r) for r in con.execute(f"select * from {t}").fetchall()] for t in TABLES}
    text = json.dumps({"app": "BriefReady database", "step": len(STEPS), "tables": data}, ensure_ascii=False)
    # Only the owner may read it, from the first moment, and an older backup is never replaced.
    # Windows ignores the 0o600 and uses the folder's own rights.
    try:
        fd = os.open(to, os.O_WRONLY | os.O_CREAT | os.O_EXCL, 0o600)
    except FileExistsError:
        raise SystemExit(f"{to} is already there. Choose another name. Nothing was changed.") from None
    with os.fdopen(fd, "w", encoding="utf-8") as f:
        f.write(text)
    return sum(map(len, data.values()))


def load(src: Path) -> int:
    d = json.loads(src.read_text(encoding="utf-8"))
    if d.get("app") != "BriefReady database" or d.get("step", 0) > len(STEPS):
        raise SystemExit("This is not a BriefReady database backup, or it comes from a newer version.")
    n = 0
    with connect() as con:  # one transaction: all of it, or nothing
        if any(con.execute(f"select 1 from {t} limit 1").fetchone() for t in TABLES):
            raise SystemExit("The database already has data in it. Nothing was changed.")
        for t in TABLES:
            for row in d["tables"].get(t, []):
                if not all(k.isidentifier() for k in row):
                    raise SystemExit("The backup file is damaged. Nothing was changed.")
                con.execute(f"insert into {t} ({', '.join(row)}) values ({', '.join('?' * len(row))})", tuple(row.values()))
                n += 1
    return n


if __name__ == "__main__":
    if len(sys.argv) != 3 or sys.argv[1] not in ("save", "load"):
        raise SystemExit(__doc__)
    n = (save if sys.argv[1] == "save" else load)(Path(sys.argv[2]))
    print(f"{'Saved' if sys.argv[1] == 'save' else 'Restored'} {n} rows ({about()['kind']}).")

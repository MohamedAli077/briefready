# Before going live

Nothing in this list has been done on the live site yet. The site still runs the Round 2 version. A commit on this computer changes nothing online.

## 1. A permanent database (needed, or client links disappear at a restart)
1. Make a free PostgreSQL database, for example at Neon or Supabase.
2. Copy its connection address. It starts with `postgresql://`.
3. In Render, open the service, then **Environment**, and add `DATABASE_URL` with that address. Never put it in the code or in a chat.
4. Also add `REQUIRE_PERSISTENT` = `1`. The server then refuses to start on storage that would be cleared. Add it only after `DATABASE_URL`, or the site will not start.

## 2. Database changes
Nothing to do by hand. The server runs its numbered steps (`services/api/app/storage.py`) when it starts, each once and in one go. They add the tables `asks` and `translations`, rebuild `approvals` with its rows copied over, so a client can also say no or yes to a part, and make sure that only one offer for a version can get a yes. A database file is copied first.

## 3. Backup
From `services/api`:
- Save: `.venv\Scripts\python backup.py save my-backup.json`
- Put back: `.venv\Scripts\python backup.py load my-backup.json` (only into an empty database)
- For PostgreSQL, set `DATABASE_URL` first.

The file holds clients' messages. Keep it private.

## 4. Put the new version online
1. Save the work in git on `round-3`, then merge it into `main`.
2. In Render press **Manual Deploy**. It does not deploy by itself. This is the first time the new Docker image is really built, so read the log. If it fails, the old version stays online.
3. Open `/health`. It must say `"permanent": true`.

## 5. Check it, about 5 minutes
- [ ] Paste a message and read it with the AI on.
- [ ] Make a question link, answer it on a phone in Hindi or Telugu.
- [ ] Make an approval link and say yes on the phone.
- [ ] Sign up, save a project, press **Restart** in Render, sign in again. The project must be there.
- [ ] Open the links again after the restart.
- [ ] Cancel a link, and check on the phone that it no longer opens.
- [ ] Send finished work from the Checklist and accept it on the phone.
- [ ] Open the site 10 minutes before the judges do, so it is awake.

## If something goes wrong
In Render, open **Events** and choose **Rollback** to the last good version. The Round 2 version cannot use PostgreSQL. After going back to it, new accounts and links are not shown, but they stay safe in the database until the new version is back. Save a backup before you go live.

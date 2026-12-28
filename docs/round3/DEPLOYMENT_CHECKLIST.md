# Before going live

Round 3 is online since 25 December 2026 (part 4). The permanent database (part 1) is connected since the same day, and `/health` says `"permanent": true`.

## 1. A permanent database (needed, or client links disappear at a restart)
1. Make a free PostgreSQL database, for example at Neon or Supabase.
2. Copy its connection address. It starts with `postgresql://`.
3. In Render, open the service, then **Environment**, and add `DATABASE_URL` with that address. Never put it in the code or in a chat.
4. Also add `REQUIRE_PERSISTENT` = `1`. The server then refuses to start on storage that would be cleared. Add it only after `DATABASE_URL`, or the site will not start.

### Emails
1. Make a free account on <https://www.brevo.com>. Under **Senders** add the address the emails come from, and confirm it with the code Brevo sends.
2. Make an API key there.
3. In Render, under **Environment**, add `BREVO_API_KEY` with the key and `MAIL_FROM` with that address. Never put the key in the code or in a chat.
4. Open `/health`. It must say `"mail": true`. With a free address like Gmail, Brevo sends from an address of its own, and the email can land in the spam folder.

## 2. Database changes
Nothing to do by hand. The server runs its numbered steps (`services/api/app/storage.py`) when it starts, each once and in one go. They add the tables `asks` and `translations`, rebuild `approvals` with its rows copied over, so a client can also say no or yes to a part, and make sure that only one of the offers waiting for the same version can get a yes. An offer made after that yes is a new one. Step 4 adds `copies`, `gone` and `codes`, and a column to `users`. After it, the older program no longer starts on this database. A database file is copied first.

## 3. Backup
From `services/api`:
- Save: `.venv\Scripts\python backup.py save my-backup.json`
- Put back: `.venv\Scripts\python backup.py load my-backup.json` (only into an empty database)
- For PostgreSQL, set `DATABASE_URL` first.

The file holds clients' messages. Keep it private.

## 4. Put the new version online
1. Save the work in git on `round-3`, then merge it into `main`.
2. In Render press **Manual Deploy**. Our service is set up that way, and `render.yaml` does not switch automatic deploys on or off, so look at that setting on a new service. Read the log. If it fails, the old version stays online.
3. Open `/health`. It must say `"permanent": true`.

## 5. Check it, about 5 minutes
- [ ] Paste a message and read it with the AI on.
- [ ] Make a question link, answer it on a phone in Hindi or Telugu.
- [ ] Make an approval link and say yes on the phone.
- [ ] Sign up, save a project, press **Restart** in Render, sign in again. The project must be there.
- [x] Open the links again after the restart. (An approval link, 25 December 2026, made-up data.)
- [ ] Cancel a link, and check on the phone that it no longer opens.
- [ ] Send finished work from the Checklist and accept it on the phone.
- [ ] Open the site 10 minutes before the judges do, so it is awake.

## If something goes wrong
In Render, open **Events** and choose **Rollback** to the last good version. The Round 2 version cannot use PostgreSQL. After going back to it, new accounts and links are not shown, but they stay safe in the database until the new version is back. Save a backup before you go live.

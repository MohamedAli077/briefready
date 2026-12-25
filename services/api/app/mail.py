"""Sends the few emails BriefReady needs: codes for a new account, a forgotten password and a changed address.

It uses Brevo over HTTPS, because free hosting often blocks the usual mail ports. Without a key nothing is sent,
and the website hides everything that needs an email.
"""
import os

import httpx

URL = "https://api.brevo.com/v3/smtp/email"


def ready() -> bool:
    return bool(os.environ.get("BREVO_API_KEY", "").strip() and os.environ.get("MAIL_FROM", "").strip())


def send(to: str, subject: str, text: str) -> None:
    r = httpx.post(URL, timeout=20, headers={"api-key": os.environ["BREVO_API_KEY"].strip()}, json={
        "sender": {"name": "BriefReady", "email": os.environ["MAIL_FROM"].strip()}, "to": [{"email": to}], "subject": subject,
        "textContent": text, "htmlContent": "<p>" + text.replace("\n\n", "</p><p>").replace("\n", "<br>") + "</p>"})
    r.raise_for_status()


SUBJECT = {"verify": "Confirm your email for BriefReady", "reset": "Your BriefReady password code", "email": "Confirm your new email for BriefReady"}
WHY = {"verify": "Use this code to confirm your email address:", "reset": "Use this code to choose a new password:", "email": "Use this code to move your BriefReady account to this address:"}


def send_code(to: str, what: str, code: str) -> None:
    send(to, SUBJECT[what], f"{WHY[what]}\n\n{code}\n\nIt works for 15 minutes. If you did not ask for this, ignore this email. Never give this code to anybody.")

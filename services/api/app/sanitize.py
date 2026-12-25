import re

EMAIL = re.compile(r"[\w.+-]+@[\w-]+\.[\w.-]+")
PHONE = re.compile(r"(?<!\d)(?:\+?\d[\d\s-]{8,14}\d)(?!\d)")
NAME = re.compile(
    r"(?:(?<=\bmy name is )|(?<=\bthis is )|(?<=\bi am )|(?<=\bi'm )|(?<=\bmera naam )|(?<=\bmain ))"
    r"[A-Z][a-z]+(?:\s+[A-Z][a-z]+){0,2}(?=\s+(?:here|from|hai|hoon|and)\b|[,.!\n]|$)"
    r"|\b(?:Mr|Mrs|Ms|Dr|Shri|Smt|Sri)\.?\s+[A-Z][a-z]+(?:\s+[A-Z][a-z]+){0,2}",
    re.I,
)
ADDRESS = re.compile(
    r"\b\d{1,5}[-/ ,]*(?:[A-Za-z0-9.-]+\s+){0,4}(?:road|rd|street|st|nagar|colony|layout|lane|marg|sector|block|apartments?|society)\b[^\n.]{0,40}",
    re.I,
)
PIN = re.compile(r"(?<!\d)\d{3}\s?\d{3}(?!\d)(?=\s*(?:$|[,.\n)]|\b(?:india|pin)\b))", re.I)
GSTIN = re.compile(r"\b\d{2}[A-Z]{5}\d{4}[A-Z][A-Z\d]Z[A-Z\d]\b")
# What can open an account or move money. The browser hides these first; this is the second lock.
SECRET = re.compile(
    r"\b(?:passwords?|passwd|pwd|passcode)\b\s*(?:is|are|:|=|-|hai)\s*(?!(?:reset|required|needed|protected|field|page|not|to|for|and|or)\b)\S{4,}"
    r"|\b(?:otp|verification code|one[- ]time (?:code|password))\b\D{0,12}\d{4,8}\b"
    r"|\b(?:sk|pk|rk|rzp)_(?:live|test)_[A-Za-z0-9]{8,}|\bsk-[A-Za-z0-9_-]{16,}|\bAIza[A-Za-z0-9_-]{30,}|\bAKIA[A-Z0-9]{16}\b"
    r"|\bgh[pousr]_[A-Za-z0-9]{30,}|\bgsk_[A-Za-z0-9]{20,}|\b(?:api|secret|access)[ _-]?(?:key|token)\s*(?:is|:|=)\s*\S{8,}"
    r"|\b(?:cvv|cvc)\b\D{0,6}\d{3,4}\b"
    r"|\b(?:a/?c|acc(?:oun)?t)\.?\s*(?:no|num|number|#)?\.?\s*(?:is|:|-)?\s*\d{9,18}\b|\b[A-Z]{4}0[A-Z0-9]{6}\b"
    r"|\baadhaa?r\D{0,12}\d{4}[ -]?\d{4}[ -]?\d{4}(?!\d)|\b[A-Z]{5}\d{4}[A-Z]\b",
    re.I,
)
CARD = re.compile(r"(?<![\d,.])\d(?:[ -]?\d){12,18}(?![\d,])")


def luhn(digits: str) -> bool:
    """The check digit every payment card has. Order numbers and phone numbers rarely pass it."""
    total = 0
    for i, c in enumerate(reversed([int(x) for x in digits if x.isdigit()])):
        total += c if i % 2 == 0 else (c * 2 - 9 if c > 4 else c * 2)
    return total % 10 == 0


INJECTION = re.compile(
    r"ignore (?:all |any )?(?:the )?(?:previous|prior|above) (?:instructions|prompts?)"
    r"|mark (?:every|all)[^.]{0,40}confirmed|disregard (?:the )?(?:system|previous)"
    r"|\bsystem prompt\b|you are now\b",
    re.I,
)


def redact(text: str) -> tuple[str, int]:
    """Remove emails, phone numbers, personal names, street addresses, PIN codes and GSTINs
    before text leaves the server. Rule-based: it lowers exposure, it does not guarantee it."""
    n = 0

    def sub(tag):
        def f(_):
            nonlocal n
            n += 1
            return tag
        return f

    text = SECRET.sub(sub("[SECRET]"), text)
    text = CARD.sub(lambda m: sub("[CARD]")(m) if luhn(m.group()) else m.group(), text)
    text = EMAIL.sub(sub("[EMAIL]"), text)
    text = GSTIN.sub(sub("[GSTIN]"), text)
    text = PHONE.sub(sub("[PHONE]"), text)
    text = ADDRESS.sub(sub("[ADDRESS]"), text)
    text = PIN.sub(sub("[PIN]"), text)
    text = NAME.sub(sub("[NAME]"), text)
    return text, n


def has_injection(text: str) -> bool:
    return bool(INJECTION.search(text))

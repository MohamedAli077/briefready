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

    text = EMAIL.sub(sub("[EMAIL]"), text)
    text = GSTIN.sub(sub("[GSTIN]"), text)
    text = PHONE.sub(sub("[PHONE]"), text)
    text = ADDRESS.sub(sub("[ADDRESS]"), text)
    text = PIN.sub(sub("[PIN]"), text)
    text = NAME.sub(sub("[NAME]"), text)
    return text, n


def has_injection(text: str) -> bool:
    return bool(INJECTION.search(text))

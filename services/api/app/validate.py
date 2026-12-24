"""EvidenceGuard: nothing the model says is trusted until it is checked against the client's text."""
import re
from .schemas import Item, ValidatedItem

VAGUE = re.compile(r"\b(asap|(?:around|about)(?=\s+(?:an?\b|\d|[₹$]|rs\b|one|two|three|four|five|six|seven|eight|nine|ten|half))|approximately|modern|affordable|quickly|simple|clean|friendly|professional|soon)\b", re.I)
NEG = re.compile(r"\b(?:no|not|don'?t|do not|without|never)\b", re.I)
NUM = re.compile(r"\d[\d,]*(?:\.\d+)?")


WORDS = {w: str(i) for i, w in enumerate("one two three four five six seven eight nine ten".split(), 1)}


def _nums(s: str) -> set[str]:
    """Numbers in the text. "five" and "5" count as the same number."""
    return {n.replace(",", "") for n in NUM.findall(s)} | {WORDS[w] for w in re.findall(r"[a-z]+", s.lower()) if w in WORDS}


def validate(item: Item, original: str) -> ValidatedItem:
    v = ValidatedItem(**item.model_dump())
    if item.status == "Missing" or not item.quote:
        if item.status != "Missing":
            v.status, v.validation = "Unclear", "downgraded"
            v.notes.append("No quote was given, so it cannot be Confirmed.")
        return v
    idx = original.find(item.quote)
    if idx < 0:
        v.status, v.validation, v.quote = "Unclear", "downgraded", None
        v.notes.append("The quote does not appear in the client's message.")
        return v
    v.start, v.end = idx, idx + len(item.quote)
    if item.status == "Confirmed":
        problems = []
        if not {n.replace(",", "") for n in NUM.findall(item.text)} <= _nums(item.quote):
            problems.append("A number in the claim is not in the quote.")
        if NEG.search(item.quote) and not NEG.search(item.text) and not item.text.lower().startswith("excluded"):
            problems.append("The quote is negated but the claim is not.")
        # "Design a simple logo" states the goal clearly. The vague word in it is a separate open point.
        if VAGUE.search(item.quote) and item.category != "objective":
            problems.append("The quote uses vague wording.")
        if problems:
            v.status, v.validation, v.notes = "Unclear", "downgraded", problems
            return v
    v.validation = "ok"
    return v

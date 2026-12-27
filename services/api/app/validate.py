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


# "3000 advance": the amount stands before its name. A comma or an "and" between them belongs to the next amount.
AHEAD = re.compile(r"(\d[\d,]*(?:\.\d+)?)(?:\s?k\b)?\s{1,3}(?:(?:rs\.?|rupees|inr|is|as|for|the|my|of|in)\s{1,3}){0,3}(budget|total|advance|deposit|balance)\b", re.I)
ROLE = re.compile(r"\b(budget|total|advance|deposit|balance)\b\D{0,12}?(\d[\d,]*(?:\.\d+)?)", re.I)


def _named(s: str) -> dict[str, str]:
    """Each amount under the name it stands with, in the order the text uses: "advance 3000" or "3000 advance"."""
    behind = {r.lower(): n.replace(",", "") for r, n in ROLE.findall(s)}
    name, number = re.search(r"\b(?:budget|total|advance|deposit|balance)\b", s, re.I), NUM.search(s)
    if not name or not number or name.start() < number.start():
        return behind
    return behind | {r.lower(): n.replace(",", "") for n, r in AHEAD.findall(s)}


def _swapped(claim: str, quote: str) -> bool:
    """"Budget 3000, advance 12000" for "Budget 12000, advance 3000": the numbers are all there, under each other's names."""
    said, real = _named(claim), _named(quote)
    return any(r in real and real[r] != n and n in real.values() for r, n in said.items())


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
        if _swapped(item.text, item.quote):
            problems.append("The amounts are under the wrong names.")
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

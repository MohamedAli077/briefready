import re

# Every rule here must stay fast on any text a stranger can send: no two repeats side by side that can match the same letters.
EMAIL = re.compile(r"[\w.+-]{1,64}@[\w-]+\.[\w.-]+")
PHONE = re.compile(r"(?<!\d)(?:\+?\d[\d\s-]{8,14}\d)(?!\d)")
# "This is not final" and "main bhej dunga" are no names. Hiding them would change what the client said.
NO_NAME = (
    r"(?!(?:not|no|the|a|an|my|our|your|his|her|their|final|urgent|ok|okay|fine|good|great|nice|bad|important|optional|required|needed|only|just|for|very|too|so|also|all|enough"
    r"|confirmed|approved|perfect|correct|wrong|right|looking|planning|ready|happy|sure|interested|sorry|busy|waiting|open|closed|free|expensive|cheap|new|old|what|how|where|why|it|in|at|on|of|to|from|here"
    r"|abhi|kal|aaj|khud|na?hi{1,3}n?|sirf|bhi|aap|aapko|photos?|logo|content|text|images?|videos?|website|site|app|menu|payment|paise|paisa|advance|budget)\b"
    # Only "main" + known words + a verb, on one line. An unknown word before the verb may be a name, so it stays hidden.
    r"|(?<=\bmain )(?:(?:bhej|de|kar|bana|bata|dekh|le|laga|likh|pay|call|send|share|wo|yeh|ye|sab|sabhi)[ \t]+){0,2}"
    r"(?:(?:d|l|kar|bhej|bana|bata|dekh|laga|likh|rakh|aa|ja|bol|mil|puch)(?:unga|ungi|oonga|oongi|enge))\b"
    r"|(?<=\bmain )(?:(?:bhej|de|kar|bana|bata|dekh|le|laga|likh|pay|call|send|share|wo|yeh|ye|sab|sabhi)[ \t]+){1,2}(?:sakta|sakti|chahta|chahti)\b)"
)
NAME = re.compile(
    r"(?:(?<=\bmy name is )|(?<=\bthis is )|(?<=\bi am )|(?<=\bi'm )|(?<=\bmera naam )|(?<=\bmain ))"
    + NO_NAME
    + r"[A-Z][a-z]+(?:\s+[A-Z][a-z]+){0,2}(?=\s+(?:here|from|hai|hoon|and)\b|[,.!\n]|$)"
    r"|\b(?:Mr|Mrs|Ms|Dr|Shri|Smt|Sri)\.?\s+[A-Z][a-z]+(?:\s+[A-Z][a-z]+){0,2}",
    re.I,
)
ADDRESS = re.compile(
    r"\b\d{1,5}[-/ ,]{0,5}(?:[A-Za-z0-9.-]{1,40}\s{1,5}){0,4}(?:road|rd|street|st|nagar|colony|layout|lane|marg|sector|block|apartments?|society)\b[^\n.]{0,40}",
    re.I,
)
# Runs after the street rule, so it can only hide more.
BUILDING = re.compile(
    # "Flat 7B, Indigo Residency, Jaipur": a door number and the name of a building.
    r"\b(?:flat|house|plot|door|h\.?\s?no|d\.?\s?no)\.?\s{0,3}(?:no\.?\s{0,3})?(?=[\w/-]{0,9}\d)[\w/-]{1,10},?\s[^\n.]{3,60}?(?:road|rd|street|st|nagar|colony|layout|lane|marg|sector|block|apartments?|society"
    r"|residency|residences?|towers?|heights|enclave|villas?|complex|plaza|bhavan|nivas|gardens?)\b(?:,\s?[A-Z][a-z]{1,20}){0,2}"
    # "House 19 Lotus Enclave Pune": the city also follows without a comma.
    r"(?:,?\s{1,2}(?:mumbai|delhi|new delhi|bengaluru|bangalore|hyderabad|secunderabad|chennai|kolkata|pune|ahmedabad|jaipur|surat|lucknow|kanpur|nagpur|indore|bhopal|patna|vadodara|noida|gurgaon|gurugram|ghaziabad|faridabad|thane|nashik|coimbatore|kochi|mysore|mysuru|vizag|visakhapatnam|vijayawada|guntur|tirupati|warangal|chandigarh|ranchi|raipur|agra|varanasi|udaipur|goa|madurai|mangalore|hubli|amritsar|ludhiana|dehradun|guwahati|bhubaneswar)\b)?(?:\s?-?\s?\d{6}\b)?",
    re.I,
)
# "Flat 402, Silver Fern, Pune": no word says it is a building, but a door number with two names after it is an address.
NAMED = re.compile(
    r"\b(?:[Ff]lat|[Hh]ouse|[Pp]lot|[Dd]oor|FLAT|[HhDd]\.?\s?[Nn]o)\.?\s{0,3}(?:[Nn]o\.?\s{0,3})?(?=[\w/-]{0,9}\d)[\w/-]{1,10},\s?"
    r"(?!(?:Budget|Price|Advance|Total|Need|Want|Deliver|Final|Please|Website|Logo|Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)[a-z]*\b)"
    r"[A-Z][A-Za-z']{1,20}(?:\s[A-Z][a-z]{1,20}){0,3}(?:,\s?(?!(?:Budget|Price|Advance|Total|Need|Want|Deliver|Please|Website)[a-z]*\b)[A-Z][a-z]{1,20}){1,2}"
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
    r"|\b(?:a/?c|acc(?:oun)?t)\.?\s*(?:(?:(?:no|num|number|#)\.?|\.)\s*)?(?:(?:is|:|-)\s*)?\d{9,18}\b|\b[A-Z]{4}0[A-Z0-9]{6}\b"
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


def _hide(text: str, put) -> str:
    """Goes through every rule. put(tag, match) says what takes the place of a private detail."""
    text = SECRET.sub(lambda m: put("[SECRET]", m), text)
    text = CARD.sub(lambda m: put("[CARD]", m) if luhn(m.group()) else m.group(), text)
    for rule, tag in ((EMAIL, "[EMAIL]"), (GSTIN, "[GSTIN]"), (PHONE, "[PHONE]"), (ADDRESS, "[ADDRESS]"), (BUILDING, "[ADDRESS]"), (NAMED, "[ADDRESS]"), (PIN, "[PIN]"), (NAME, "[NAME]")):
        text = rule.sub(lambda m, tag=tag: put(tag, m), text)
    return text


def redact(text: str) -> tuple[str, int]:
    """Remove emails, phone numbers, personal names, street addresses, PIN codes and GSTINs
    before text leaves the server. Rule-based: it lowers exposure, it does not guarantee it."""
    n = 0

    def put(tag, _):
        nonlocal n
        n += 1
        return tag

    return _hide(text, put), n


def blank(text: str) -> tuple[str, list[str]]:
    """The same, with dots of the same length, so a place in the text stays the same place. Also gives back what was hidden.
    Use this before cutting a piece out: a detail that is cut in half no longer looks like one."""
    found: list[str] = []

    def put(_, m):
        found.append(m.group())
        return "•" * len(m.group())

    return _hide(text, put), found


def has_injection(text: str) -> bool:
    return bool(INJECTION.search(text))

import pytest

from app.sanitize import redact


@pytest.mark.parametrize("text", ["This is not final.", "This is urgent.", "I am not sure.", "I am happy with this and ready.", "Photos main bhej dunga.", "main photos de dungi.", "This is very important.", "main nahi karunga.", "main bhej sakta."])
def test_plain_words_are_not_names(text):
    assert redact(text) == (text, 0)


@pytest.mark.parametrize("text", ["This is Ramesh here.", "I am ramesh from Hyderabad.", "main Suresh Kumar hoon.", "My name is Anjali Rao.", "mera naam ravi hai", "I'm Farah, need a site", "Mr. Not Real", "main ramesh, photos bhej dunga", "main Ramesh bhej dunga.", "main Ravi dunga.", "My name is Ravi\nHum denge", "My name is Sakti.", "I am Priya\nPhotos main bhej dungi", "This is Karan\nmenu kal denge.", "main Sakti hoon", "My name is Sab Kumar."])
def test_names_are_still_hidden(text):
    assert "[NAME]" in redact(text)[0]


def test_a_flat_and_its_building_are_hidden():
    from app.sanitize import redact

    assert redact("Send it to Flat 7B, Indigo Residency, Jaipur. Thanks")[0] == "Send it to [ADDRESS]. Thanks"
    # A street keeps hiding what is said after it, also when a flat number stands in front.
    for text in ("Flat 12, MG Road near Shiva temple, Banjara Hills", "Flat 402, Green Residency, 12 MG Road near Shiva temple"):
        assert not any(w in redact(text)[0] for w in ("Shiva", "Banjara", "Green", "MG"))
    assert redact("Send it to House 19 Lotus Enclave Pune. Thanks")[0] == "Send it to [ADDRESS]. Thanks"
    for text in ("Flat design, modern look, dark towers in the picture", "House tour page and a garden photo"):
        assert redact(text)[0] == text


def test_amounts_under_the_wrong_names_stay_open():
    from app.schemas import Item
    from app.validate import validate

    quote = "Budget 12000, advance 3000"
    for text, status in (("Budget 3000, advance 12000", "Unclear"), ("Budget 12000, advance 3000", "Confirmed")):
        assert validate(Item(category="constraint", text=text, status="Confirmed", quote=quote), quote).status == status


def test_address_without_a_word_for_the_building():
    assert redact("Send it to Flat 402, Silver Fern, Pune. Thanks")[0] == "Send it to [ADDRESS]. Thanks"
    assert redact("We are at Flat No. 8, Palm Court, Delhi")[0] == "We are at [ADDRESS]"
    for text in ("Flat 500, Budget Fixed, Monday", "Flat 500, final, by March", "Plot 3 pages, Gallery and Blog", "Flat 2000, Price Final, Pune"):
        assert "[ADDRESS]" not in redact(text)[0], text

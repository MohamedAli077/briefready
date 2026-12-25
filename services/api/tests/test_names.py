import pytest

from app.sanitize import redact


@pytest.mark.parametrize("text", ["This is not final.", "This is urgent.", "I am not sure.", "I am happy with this and ready.", "Photos main bhej dunga.", "main photos de dungi.", "This is very important.", "main nahi karunga.", "main bhej sakta."])
def test_plain_words_are_not_names(text):
    assert redact(text) == (text, 0)


@pytest.mark.parametrize("text", ["This is Ramesh here.", "I am ramesh from Hyderabad.", "main Suresh Kumar hoon.", "My name is Anjali Rao.", "mera naam ravi hai", "I'm Farah, need a site", "Mr. Not Real", "main ramesh, photos bhej dunga", "main Ramesh bhej dunga.", "main Ravi dunga.", "My name is Ravi\nHum denge", "My name is Sakti.", "I am Priya\nPhotos main bhej dungi", "This is Karan\nmenu kal denge.", "main Sakti hoon", "My name is Sab Kumar."])
def test_names_are_still_hidden(text):
    assert "[NAME]" in redact(text)[0]

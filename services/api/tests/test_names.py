import pytest

from app.sanitize import redact


@pytest.mark.parametrize("text", ["This is not final.", "This is urgent.", "I am not sure.", "I am happy with this and ready.", "Photos main bhej dunga.", "main photos de dungi.", "This is very important.", "main nahi karunga."])
def test_plain_words_are_not_names(text):
    assert redact(text) == (text, 0)


@pytest.mark.parametrize("text", ["This is Ramesh here.", "I am ramesh from Hyderabad.", "main Suresh Kumar hoon.", "My name is Anjali Rao.", "mera naam ravi hai", "I'm Farah, need a site", "Mr. Not Real", "main ramesh, photos bhej dunga"])
def test_names_are_still_hidden(text):
    assert "[NAME]" in redact(text)[0]

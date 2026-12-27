"""The amount may stand before or after its name. Both orders are compared."""
import pytest
from app.schemas import Item
from app.validate import validate


def status(quote, claim):
    return validate(Item(category="constraint", text=claim, status="Confirmed", quote=quote, why="x"), quote).status


@pytest.mark.parametrize("quote,claim", [
    ("3000 advance and 12000 budget", "12000 advance and 3000 budget"),
    ("3000 advance and 12000 budget", "Budget 3000, advance 12000"),
    ("Budget 12000, advance 3000", "3000 budget, 12000 advance"),
    ("₹3,000 as advance, ₹12,000 is the budget", "Budget: 3000, advance: 12000"),
])
def test_amounts_under_the_wrong_name_are_not_confirmed(quote, claim):
    assert status(quote, claim) == "Unclear"


@pytest.mark.parametrize("quote,claim", [
    ("3000 advance and 12000 budget", "Budget 12000, advance 3000"),
    ("3000 advance and 12000 budget", "12000 budget and 3000 advance"),
    ("Budget 12000, advance 3000", "Advance 3000, budget 12000"),
    ("5 pages, budget 12000, advance 3000", "Budget 12000 and advance 3000"),
])
def test_amounts_under_their_own_name_stay_confirmed(quote, claim):
    assert status(quote, claim) == "Confirmed"

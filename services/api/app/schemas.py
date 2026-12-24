from typing import Literal, Optional
from pydantic import BaseModel, Field, field_validator

PROJECT_TYPES = {"ml", "video", "restaurant", "website", "logo", "content", "app", "ecommerce", "marketing"}
Status = Literal["Confirmed", "Unclear", "Missing"]


class AnalyzeRequest(BaseModel):
    text: str = Field(min_length=8, max_length=20000)
    original_length: Optional[int] = None
    project_type: Optional[str] = None

    @field_validator("project_type")
    @classmethod
    def known_type(cls, v):
        """It goes into the AI prompt, so only our own words get through."""
        return v if v in PROJECT_TYPES else None


class Item(BaseModel):
    category: str
    text: str
    status: Status
    quote: Optional[str] = None
    why: str = ""
    key: Optional[str] = None


class ValidatedItem(Item):
    start: Optional[int] = None
    end: Optional[int] = None
    validation: Literal["ok", "downgraded", "n/a"] = "n/a"
    notes: list[str] = []


class AnalyzeResponse(BaseModel):
    items: list[ValidatedItem]
    injection: bool
    redactions: int
    provider: str

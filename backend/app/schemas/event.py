from datetime import datetime
from decimal import Decimal
from typing import Annotated, Literal

from pydantic import AwareDatetime, BaseModel, ConfigDict, Field, field_validator, model_validator

Category = Literal["concert", "conference", "sports", "theatre", "other"]
EventCode = Annotated[str, Field(min_length=2, max_length=30, pattern=r"^\s*[A-Za-z0-9][A-Za-z0-9-]*\s*$")]
Price = Annotated[Decimal, Field(ge=0, le=Decimal("99999999.99"), max_digits=10, decimal_places=2)]
# strict=True: 2.5, "3" and true are all refused instead of being coerced to an integer.
SeatCount = Annotated[int, Field(strict=True, ge=0, le=1_000_000)]
PositiveCount = Annotated[int, Field(strict=True, ge=1, le=1_000_000)]
Text = Annotated[str, Field(min_length=1, max_length=200)]


def _clean_text(value: str | None) -> str | None:
    if value is None:
        return None
    value = value.strip()
    if not value:
        raise ValueError("Must not be blank")
    return value


class EventCreate(BaseModel):
    model_config = ConfigDict(extra="forbid")

    event_code: EventCode
    name: Text
    venue: Text
    category: Category
    date_time: AwareDatetime
    ticket_price: Price
    available_seats: SeatCount

    _strip = field_validator("name", "venue")(_clean_text)

    @field_validator("event_code")
    @classmethod
    def normalise_code(cls, value: str) -> str:
        return value.strip().upper()


class EventUpdate(BaseModel):
    """Every field is optional; only the fields sent are changed.

    Seats are not editable here: they change only through add-seats, bookings and cancellations.
    """

    model_config = ConfigDict(extra="forbid")

    event_code: EventCode | None = None
    name: Text | None = None
    venue: Text | None = None
    category: Category | None = None
    date_time: AwareDatetime | None = None
    ticket_price: Price | None = None

    _strip = field_validator("name", "venue")(_clean_text)

    @field_validator("event_code")
    @classmethod
    def normalise_code(cls, value: str | None) -> str | None:
        return value.strip().upper() if value is not None else None

    @model_validator(mode="after")
    def at_least_one_field(self):
        if not self.model_fields_set:
            raise ValueError("Provide at least one field to update")
        for field in self.model_fields_set:
            if getattr(self, field) is None:
                raise ValueError(f"{field} cannot be null")
        return self


class AddSeatsRequest(BaseModel):
    model_config = ConfigDict(extra="forbid")

    seats: PositiveCount


class EventOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    event_code: str
    name: str
    venue: str
    category: str
    date_time: datetime
    ticket_price: Decimal
    available_seats: int
    created_at: datetime
    updated_at: datetime


class EventSearchParams(BaseModel):
    name: str | None = Field(default=None, max_length=200)
    venue: str | None = Field(default=None, max_length=200)
    category: Category | None = None
    date_from: AwareDatetime | None = None
    date_to: AwareDatetime | None = None
    min_price: Decimal | None = Field(default=None, ge=0)
    max_price: Decimal | None = Field(default=None, ge=0)

    @model_validator(mode="after")
    def check_ranges(self):
        if self.date_from and self.date_to and self.date_from > self.date_to:
            raise ValueError("date_from must not be after date_to")
        if self.min_price is not None and self.max_price is not None and self.min_price > self.max_price:
            raise ValueError("min_price must not be greater than max_price")
        return self

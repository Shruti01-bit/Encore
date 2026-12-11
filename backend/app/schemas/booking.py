from datetime import datetime
from decimal import Decimal
from typing import Annotated

from pydantic import BaseModel, ConfigDict, Field


class BookingRequest(BaseModel):
    model_config = ConfigDict(extra="forbid")

    # A whole number of at least 1. strict=True refuses 2.5, "2" and true.
    tickets: Annotated[int, Field(strict=True, ge=1, le=1_000_000)]


class BookingEventSummary(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    event_code: str
    name: str
    venue: str
    category: str
    date_time: datetime


class BookingOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    user_id: int
    event_id: int
    tickets: int
    unit_price: Decimal
    total_price: Decimal
    status: str
    booked_at: datetime
    cancelled_at: datetime | None
    event: BookingEventSummary
    # True while the booking is confirmed and its event has not started yet.
    can_cancel: bool = False

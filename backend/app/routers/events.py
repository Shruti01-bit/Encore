from typing import Annotated

from fastapi import APIRouter, Query, Response, status

from app.core.deps import AdminUser, CurrentUser, DbSession
from app.schemas.booking import BookingOut, BookingRequest
from app.schemas.event import AddSeatsRequest, EventCreate, EventOut, EventSearchParams, EventUpdate
from app.services import booking_service, event_service

router = APIRouter(prefix="/api/events", tags=["events"])


@router.get("", response_model=list[EventOut])
def list_events(db: DbSession, _user: CurrentUser):
    """All upcoming events, soonest first."""
    return event_service.list_upcoming_events(db)


@router.get("/search", response_model=list[EventOut])
def search_events(db: DbSession, _user: CurrentUser, params: Annotated[EventSearchParams, Query()]):
    """Search upcoming events by name, venue, category, date range and price range."""
    return event_service.search_events(db, params)


@router.get("/{event_id}", response_model=EventOut)
def get_event(event_id: int, db: DbSession, _user: CurrentUser):
    return event_service.get_event(db, event_id)


@router.post("", response_model=EventOut, status_code=status.HTTP_201_CREATED)
def create_event(payload: EventCreate, db: DbSession, _admin: AdminUser):
    return event_service.create_event(db, payload)


@router.put("/{event_id}", response_model=EventOut)
def update_event(event_id: int, payload: EventUpdate, db: DbSession, _admin: AdminUser):
    return event_service.update_event(db, event_id, payload)


@router.delete("/{event_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_event(event_id: int, db: DbSession, _admin: AdminUser):
    event_service.delete_event(db, event_id)
    return Response(status_code=status.HTTP_204_NO_CONTENT)


@router.post("/{event_id}/add-seats", response_model=EventOut)
def add_seats(event_id: int, payload: AddSeatsRequest, db: DbSession, _admin: AdminUser):
    return event_service.add_seats(db, event_id, payload.seats)


@router.post("/{event_id}/book", response_model=BookingOut, status_code=status.HTTP_201_CREATED)
def book_event(event_id: int, payload: BookingRequest, db: DbSession, user: CurrentUser):
    booking = booking_service.book_tickets(db, user, event_id, payload.tickets)
    result = BookingOut.model_validate(booking)
    result.can_cancel = booking_service.can_cancel(booking)
    return result

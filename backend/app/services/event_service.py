"""Event management and search."""
from sqlalchemy import exists, select
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session

from app.core.exceptions import BusinessRuleError, ConflictError, NotFoundError
from app.models import Booking, BookingStatus, Event
from app.schemas.event import EventCreate, EventSearchParams, EventUpdate
from app.utils.time import utc_now

DUPLICATE_CODE_MESSAGE = "An event with code '{code}' already exists"


def _code_taken(db: Session, code: str, exclude_id: int | None = None) -> bool:
    query = select(Event.id).where(Event.event_code == code)
    if exclude_id is not None:
        query = query.where(Event.id != exclude_id)
    return db.scalar(query) is not None


def _commit_or_duplicate(db: Session, code: str) -> None:
    try:
        db.commit()
    except IntegrityError as exc:  # unique index caught a race between two requests
        db.rollback()
        raise ConflictError(DUPLICATE_CODE_MESSAGE.format(code=code)) from exc


def get_event(db: Session, event_id: int) -> Event:
    event = db.get(Event, event_id)
    if event is None:
        raise NotFoundError(f"Event {event_id} not found")
    return event


def list_upcoming_events(db: Session) -> list[Event]:
    query = select(Event).where(Event.date_time > utc_now()).order_by(Event.date_time, Event.id)
    return list(db.scalars(query))


def search_events(db: Session, params: EventSearchParams) -> list[Event]:
    """Search upcoming events. Text filters match any part of the value, ignoring case."""
    query = select(Event).where(Event.date_time > utc_now())
    if params.name:
        query = query.where(Event.name.ilike(f"%{_escape_like(params.name.strip())}%", escape="\\"))
    if params.venue:
        query = query.where(Event.venue.ilike(f"%{_escape_like(params.venue.strip())}%", escape="\\"))
    if params.category:
        query = query.where(Event.category == params.category)
    if params.date_from:
        query = query.where(Event.date_time >= params.date_from)
    if params.date_to:
        query = query.where(Event.date_time <= params.date_to)
    if params.min_price is not None:
        query = query.where(Event.ticket_price >= params.min_price)
    if params.max_price is not None:
        query = query.where(Event.ticket_price <= params.max_price)
    return list(db.scalars(query.order_by(Event.date_time, Event.id)))


def _escape_like(text: str) -> str:
    """Make %, _ and \\ in user input match literally."""
    return text.replace("\\", "\\\\").replace("%", "\\%").replace("_", "\\_")


def create_event(db: Session, data: EventCreate) -> Event:
    if data.date_time <= utc_now():
        raise BusinessRuleError("Event date and time must be in the future")
    if _code_taken(db, data.event_code):
        raise ConflictError(DUPLICATE_CODE_MESSAGE.format(code=data.event_code))

    event = Event(**data.model_dump())
    db.add(event)
    _commit_or_duplicate(db, data.event_code)
    db.refresh(event)
    return event


def update_event(db: Session, event_id: int, data: EventUpdate) -> Event:
    event = get_event(db, event_id)
    changes = data.model_dump(exclude_unset=True)

    new_code = changes.get("event_code")
    if new_code is not None and _code_taken(db, new_code, exclude_id=event_id):
        raise ConflictError(DUPLICATE_CODE_MESSAGE.format(code=new_code))
    new_time = changes.get("date_time")
    if new_time is not None and new_time != event.date_time and new_time <= utc_now():
        raise BusinessRuleError("Event date and time must be in the future")

    for field, value in changes.items():
        setattr(event, field, value)
    _commit_or_duplicate(db, new_code or event.event_code)
    db.refresh(event)
    return event


def delete_event(db: Session, event_id: int) -> None:
    event = get_event(db, event_id)
    has_active_bookings = db.scalar(
        select(
            exists().where(Booking.event_id == event_id, Booking.status == BookingStatus.CONFIRMED)
        )
    )
    if has_active_bookings:
        raise ConflictError(
            "This event has confirmed bookings and cannot be deleted. "
            "Those bookings must be cancelled first."
        )
    db.delete(event)
    db.commit()


def add_seats(db: Session, event_id: int, seats: int) -> Event:
    # Lock the row so this increment cannot interleave with a booking's decrement.
    event = db.scalar(select(Event).where(Event.id == event_id).with_for_update())
    if event is None:
        raise NotFoundError(f"Event {event_id} not found")
    event.available_seats += seats
    db.commit()
    db.refresh(event)
    return event

"""Ticket booking and cancellation.

Both operations lock the event row (SELECT ... FOR UPDATE) for the length of their
transaction. Concurrent requests for the same event therefore run one after another, so
the seat check and the seat update can never be split by another request: seats cannot
be oversold and cancelled tickets are returned exactly once.
"""
from sqlalchemy import select
from sqlalchemy.orm import Session, selectinload

from app.core.exceptions import BusinessRuleError, ConflictError, NotFoundError, PermissionDeniedError
from app.models import Booking, BookingStatus, Event, User
from app.utils.time import utc_now


def book_tickets(db: Session, user: User, event_id: int, tickets: int) -> Booking:
    if not isinstance(tickets, int) or isinstance(tickets, bool) or tickets < 1:
        raise BusinessRuleError("Number of tickets must be a whole number of at least 1")

    try:
        event = db.scalar(select(Event).where(Event.id == event_id).with_for_update())
        if event is None:
            raise NotFoundError(f"Event {event_id} not found")
        if event.date_time <= utc_now():
            raise BusinessRuleError("This event has already started or taken place and cannot be booked")
        if tickets > event.available_seats:
            raise ConflictError(
                f"Not enough seats available: requested {tickets}, only {event.available_seats} left"
            )

        event.available_seats -= tickets
        booking = Booking(
            user_id=user.id,
            event_id=event.id,
            tickets=tickets,
            unit_price=event.ticket_price,
            total_price=event.ticket_price * tickets,
            status=BookingStatus.CONFIRMED,
        )
        db.add(booking)
        db.commit()
    except Exception:
        db.rollback()  # releases the lock and leaves the seat count untouched
        raise

    db.refresh(booking)
    return booking


def cancel_booking(db: Session, user: User, booking_id: int) -> Booking:
    try:
        booking = db.scalar(select(Booking).where(Booking.id == booking_id).with_for_update())
        if booking is None:
            raise NotFoundError(f"Booking {booking_id} not found")
        if booking.user_id != user.id:
            raise PermissionDeniedError("You can only cancel your own bookings")
        if booking.status == BookingStatus.CANCELLED:
            raise ConflictError("This booking has already been cancelled")

        event = db.scalar(select(Event).where(Event.id == booking.event_id).with_for_update())
        if event.date_time <= utc_now():
            raise BusinessRuleError("Bookings can only be cancelled before the event starts")

        booking.status = BookingStatus.CANCELLED
        booking.cancelled_at = utc_now()
        event.available_seats += booking.tickets
        db.commit()
    except Exception:
        db.rollback()
        raise

    db.refresh(booking)
    return booking


def list_user_bookings(db: Session, user: User) -> list[Booking]:
    query = (
        select(Booking)
        .where(Booking.user_id == user.id)
        .options(selectinload(Booking.event))
        .order_by(Booking.booked_at.desc(), Booking.id.desc())
    )
    return list(db.scalars(query))


def can_cancel(booking: Booking) -> bool:
    return booking.status == BookingStatus.CONFIRMED and booking.event.date_time > utc_now()

"""Concurrent requests must never oversell seats or return cancelled tickets twice.

Each thread uses its own database session (its own connection), exactly like separate
API requests, and a barrier releases them all at once to maximise contention.
"""
import threading
from concurrent.futures import ThreadPoolExecutor

from sqlalchemy import func, select

from app.core.exceptions import ConflictError, DomainError
from app.database import SessionLocal
from app.models import Booking, BookingStatus, Event, User
from app.services import booking_service


def run_concurrently(n: int, action):
    barrier = threading.Barrier(n)

    def worker(index):
        session = SessionLocal()
        try:
            barrier.wait()
            return action(session, index)
        except DomainError as exc:
            return exc
        finally:
            session.close()

    with ThreadPoolExecutor(max_workers=n) as pool:
        return list(pool.map(worker, range(n)))


def test_concurrent_bookings_never_oversell(db, make_user, make_event):
    event = make_event(available_seats=5)
    user_ids = [make_user().id for _ in range(12)]

    def attempt(session, index):
        user = session.get(User, user_ids[index])
        return booking_service.book_tickets(session, user, event.id, 1)

    results = run_concurrently(12, attempt)

    successes = [r for r in results if isinstance(r, Booking)]
    failures = [r for r in results if isinstance(r, ConflictError)]
    assert len(successes) == 5
    assert len(failures) == 7
    db.expire_all()
    assert db.get(Event, event.id).available_seats == 0
    assert db.scalar(select(func.sum(Booking.tickets)).where(Booking.event_id == event.id)) == 5


def test_concurrent_multi_ticket_bookings_respect_remaining_seats(db, make_user, make_event):
    event = make_event(available_seats=5)
    user_ids = [make_user().id for _ in range(2)]

    def attempt(session, index):
        return booking_service.book_tickets(session, session.get(User, user_ids[index]), event.id, 3)

    results = run_concurrently(2, attempt)

    assert sum(isinstance(r, Booking) for r in results) == 1
    assert sum(isinstance(r, ConflictError) for r in results) == 1
    db.expire_all()
    assert db.get(Event, event.id).available_seats == 2


def test_concurrent_cancellations_restore_seats_only_once(db, make_user, make_event):
    event = make_event(available_seats=10)
    owner = make_user()
    booking = booking_service.book_tickets(db, owner, event.id, 4)

    def attempt(session, _index):
        return booking_service.cancel_booking(session, session.get(User, owner.id), booking.id)

    results = run_concurrently(6, attempt)

    assert sum(isinstance(r, Booking) for r in results) == 1
    assert sum(isinstance(r, ConflictError) for r in results) == 5
    db.expire_all()
    assert db.get(Event, event.id).available_seats == 10
    assert db.get(Booking, booking.id).status == BookingStatus.CANCELLED

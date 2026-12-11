from sqlalchemy import func, select

from app.core.security import verify_password
from app.models import Event, User, UserRole
from app.seed import SAMPLE_EVENTS, add_sample_events, ensure_admin
from app.utils.time import utc_now


def test_creates_admin_with_hashed_password(db):
    ensure_admin(db, "Boss@Example.com", "Admin-pass-123", "Boss")

    admin = db.scalar(select(User).where(User.email == "boss@example.com"))
    assert admin.role == UserRole.ADMIN
    assert verify_password("Admin-pass-123", admin.password_hash)


def test_promotes_an_existing_user_to_admin(db, make_user):
    existing = make_user(email="promote@example.com")
    ensure_admin(db, "promote@example.com", None, "ignored")
    db.expire_all()
    assert db.get(User, existing.id).role == UserRole.ADMIN


def test_sample_events_are_upcoming_and_added_only_once(db):
    add_sample_events(db)
    add_sample_events(db)

    assert db.scalar(select(func.count(Event.id))) == len(SAMPLE_EVENTS)
    assert all(event.date_time > utc_now() for event in db.scalars(select(Event)))

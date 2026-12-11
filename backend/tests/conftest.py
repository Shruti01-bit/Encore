"""Shared fixtures. Tests run against a real PostgreSQL database (never SQLite or memory)
so that row locks, constraints and concurrency behave exactly as in production."""
import os
from datetime import timedelta
from decimal import Decimal

from dotenv import load_dotenv

# Configure the app for tests *before* it is imported anywhere.
# Values in backend/.env are used unless already set in the environment.
load_dotenv()
TEST_DATABASE_URL = os.environ.get(
    "TEST_DATABASE_URL",
    "postgresql+psycopg://postgres:postgres@localhost:5432/ticket_booking_test",
)
os.environ["DATABASE_URL"] = TEST_DATABASE_URL
os.environ.setdefault("JWT_SECRET_KEY", "test-only-secret-key-that-is-long-enough-123456")

import pytest  # noqa: E402
from fastapi.testclient import TestClient  # noqa: E402
from sqlalchemy import text  # noqa: E402

from app.core.security import create_access_token, hash_password  # noqa: E402
from app.database import Base, SessionLocal, engine  # noqa: E402
from app.main import app  # noqa: E402
from app.models import Booking, Event, User, UserRole  # noqa: E402
from app.utils.time import utc_now  # noqa: E402

if "test" not in engine.url.database:
    raise RuntimeError("Refusing to run tests: TEST_DATABASE_URL must point at a *test* database")


@pytest.fixture(scope="session", autouse=True)
def create_schema():
    Base.metadata.drop_all(engine)
    Base.metadata.create_all(engine)
    yield
    Base.metadata.drop_all(engine)


@pytest.fixture(autouse=True)
def clean_tables():
    yield
    with engine.begin() as conn:
        conn.execute(text("TRUNCATE bookings, events, users RESTART IDENTITY CASCADE"))


@pytest.fixture
def db():
    session = SessionLocal()
    try:
        yield session
    finally:
        session.close()


@pytest.fixture
def client():
    with TestClient(app) as test_client:
        yield test_client


# ---------- factories ----------

PASSWORD = "Password123!"


@pytest.fixture
def make_user(db):
    counter = {"n": 0}

    def _make(role: str = UserRole.USER, email: str | None = None, name: str = "Test User") -> User:
        counter["n"] += 1
        user = User(
            name=name,
            email=email or f"user{counter['n']}-{role}@example.com",
            password_hash=hash_password(PASSWORD),
            role=role,
        )
        db.add(user)
        db.commit()
        db.refresh(user)
        return user

    return _make


@pytest.fixture
def make_event(db):
    counter = {"n": 0}

    def _make(**overrides) -> Event:
        counter["n"] += 1
        values = {
            "event_code": f"EVT-{counter['n']:03d}",
            "name": f"Event {counter['n']}",
            "venue": "Main Hall",
            "category": "concert",
            "date_time": utc_now() + timedelta(days=30),
            "ticket_price": Decimal("50.00"),
            "available_seats": 100,
        }
        values.update(overrides)
        event = Event(**values)
        db.add(event)
        db.commit()
        db.refresh(event)
        return event

    return _make


def auth_header(user: User) -> dict[str, str]:
    return {"Authorization": f"Bearer {create_access_token(user.id, user.role)}"}


@pytest.fixture
def user(make_user):
    return make_user(UserRole.USER, email="alice@example.com", name="Alice")


@pytest.fixture
def other_user(make_user):
    return make_user(UserRole.USER, email="bob@example.com", name="Bob")


@pytest.fixture
def admin(make_user):
    return make_user(UserRole.ADMIN, email="admin@example.com", name="Admin")


@pytest.fixture
def user_headers(user):
    return auth_header(user)


@pytest.fixture
def other_user_headers(other_user):
    return auth_header(other_user)


@pytest.fixture
def admin_headers(admin):
    return auth_header(admin)


def seats_of(db, event_id: int) -> int:
    db.expire_all()
    return db.get(Event, event_id).available_seats


def booking_status(db, booking_id: int) -> str:
    db.expire_all()
    return db.get(Booking, booking_id).status

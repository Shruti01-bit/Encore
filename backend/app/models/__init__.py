"""Importing this package registers every model on Base.metadata (needed by Alembic)."""
from app.models.booking import Booking, BookingStatus
from app.models.event import EVENT_CATEGORIES, Event
from app.models.user import User, UserRole

__all__ = ["Booking", "BookingStatus", "Event", "EVENT_CATEGORIES", "User", "UserRole"]

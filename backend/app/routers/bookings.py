from fastapi import APIRouter

from app.core.deps import CurrentUser, DbSession
from app.models import Booking
from app.schemas.booking import BookingOut
from app.services import booking_service

router = APIRouter(prefix="/api/bookings", tags=["bookings"])


def _to_out(booking: Booking) -> BookingOut:
    result = BookingOut.model_validate(booking)
    result.can_cancel = booking_service.can_cancel(booking)
    return result


@router.get("/me", response_model=list[BookingOut])
def my_bookings(db: DbSession, user: CurrentUser):
    """Bookings of the logged-in user, newest first."""
    return [_to_out(b) for b in booking_service.list_user_bookings(db, user)]


@router.post("/{booking_id}/cancel", response_model=BookingOut)
def cancel_booking(booking_id: int, db: DbSession, user: CurrentUser):
    """Cancel one of your own bookings before its event starts."""
    return _to_out(booking_service.cancel_booking(db, user, booking_id))

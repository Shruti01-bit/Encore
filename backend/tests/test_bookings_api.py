from datetime import timedelta
from decimal import Decimal

import pytest
from sqlalchemy import func, select

from app.models import Booking, Event
from app.utils.time import utc_now
from tests.conftest import booking_status, seats_of


def book(client, headers, event_id, tickets):
    return client.post(f"/api/events/{event_id}/book", json={"tickets": tickets}, headers=headers)


def cancel(client, headers, booking_id):
    return client.post(f"/api/bookings/{booking_id}/cancel", headers=headers)


def booking_count(db) -> int:
    return db.scalar(select(func.count(Booking.id)))


class TestBookTickets:
    def test_successful_booking_is_stored_with_all_details(self, client, db, user, user_headers, make_event):
        event = make_event(ticket_price=Decimal("25.50"), available_seats=10)

        response = book(client, user_headers, event.id, 3)

        assert response.status_code == 201
        body = response.json()
        assert body["user_id"] == user.id
        assert body["event_id"] == event.id
        assert body["tickets"] == 3
        assert Decimal(body["unit_price"]) == Decimal("25.50")
        assert Decimal(body["total_price"]) == Decimal("76.50")
        assert body["status"] == "confirmed"
        assert body["booked_at"]
        assert body["can_cancel"] is True
        assert body["event"]["name"] == event.name

        stored = db.get(Booking, body["id"])
        assert (stored.user_id, stored.event_id, stored.tickets, stored.status) == (user.id, event.id, 3, "confirmed")

    def test_seats_decrease_by_tickets_booked(self, client, db, user_headers, make_event):
        event = make_event(available_seats=10)
        book(client, user_headers, event.id, 4)
        assert seats_of(db, event.id) == 6

    def test_booking_every_remaining_seat_is_allowed(self, client, db, user_headers, make_event):
        event = make_event(available_seats=5)
        assert book(client, user_headers, event.id, 5).status_code == 201
        assert seats_of(db, event.id) == 0

    @pytest.mark.parametrize("tickets", [0, -1, 2.5, "2", None, True, [1]])
    def test_invalid_ticket_quantity_is_rejected_and_seats_unchanged(
        self, client, db, user_headers, make_event, tickets
    ):
        event = make_event(available_seats=10)

        response = book(client, user_headers, event.id, tickets)

        assert response.status_code == 422
        assert seats_of(db, event.id) == 10
        assert booking_count(db) == 0

    def test_missing_ticket_field_is_rejected(self, client, user_headers, make_event):
        event = make_event()
        response = client.post(f"/api/events/{event.id}/book", json={}, headers=user_headers)
        assert response.status_code == 422

    def test_more_tickets_than_available_is_rejected_and_seats_unchanged(
        self, client, db, user_headers, make_event
    ):
        event = make_event(available_seats=3)

        response = book(client, user_headers, event.id, 4)

        assert response.status_code == 409
        assert response.json()["detail"] == "Not enough seats available: requested 4, only 3 left"
        assert seats_of(db, event.id) == 3
        assert booking_count(db) == 0

    def test_sold_out_event_cannot_be_booked(self, client, db, user_headers, make_event):
        event = make_event(available_seats=0)
        assert book(client, user_headers, event.id, 1).status_code == 409
        assert seats_of(db, event.id) == 0

    def test_past_event_cannot_be_booked_and_seats_unchanged(self, client, db, user_headers, make_event):
        event = make_event(date_time=utc_now() - timedelta(minutes=5), available_seats=10)

        response = book(client, user_headers, event.id, 1)

        assert response.status_code == 400
        assert "already started" in response.json()["detail"]
        assert seats_of(db, event.id) == 10
        assert booking_count(db) == 0

    def test_unknown_event_returns_404(self, client, user_headers):
        assert book(client, user_headers, 9999, 1).status_code == 404

    def test_anonymous_cannot_book(self, client, db, make_event):
        event = make_event(available_seats=10)
        response = client.post(f"/api/events/{event.id}/book", json={"tickets": 1})
        assert response.status_code == 401
        assert seats_of(db, event.id) == 10

    def test_later_price_change_does_not_alter_existing_booking(
        self, client, db, user_headers, admin_headers, make_event
    ):
        event = make_event(ticket_price=Decimal("40.00"))
        booking_id = book(client, user_headers, event.id, 2).json()["id"]

        client.put(f"/api/events/{event.id}", json={"ticket_price": "99.00"}, headers=admin_headers)

        mine = client.get("/api/bookings/me", headers=user_headers).json()[0]
        assert mine["id"] == booking_id
        assert Decimal(mine["unit_price"]) == Decimal("40.00")
        assert Decimal(mine["total_price"]) == Decimal("80.00")

    def test_more_than_ten_tickets_in_one_booking_is_rejected(self, client, db, user_headers, make_event):
        event = make_event(available_seats=50)

        response = book(client, user_headers, event.id, 11)

        assert response.status_code == 400
        assert response.json()["detail"] == "You can book at most 10 tickets at a time"
        assert seats_of(db, event.id) == 50

    def test_exactly_ten_tickets_is_allowed(self, client, user_headers, make_event):
        event = make_event(available_seats=50)
        assert book(client, user_headers, event.id, 10).status_code == 201


class TestMyBookings:
    def test_lists_only_my_bookings_newest_first(
        self, client, user_headers, other_user_headers, make_event
    ):
        first_event, second_event = make_event(), make_event()
        first = book(client, user_headers, first_event.id, 1).json()["id"]
        second = book(client, user_headers, second_event.id, 2).json()["id"]
        book(client, other_user_headers, first_event.id, 1)

        response = client.get("/api/bookings/me", headers=user_headers)

        assert response.status_code == 200
        assert [b["id"] for b in response.json()] == [second, first]

    def test_empty_list_when_user_has_no_bookings(self, client, user_headers):
        assert client.get("/api/bookings/me", headers=user_headers).json() == []

    def test_includes_cancelled_bookings_and_cancellability(self, client, db, user_headers, make_event):
        event = make_event()
        cancelled_id = book(client, user_headers, event.id, 1).json()["id"]
        cancel(client, user_headers, cancelled_id)
        active_id = book(client, user_headers, event.id, 1).json()["id"]

        bookings = {b["id"]: b for b in client.get("/api/bookings/me", headers=user_headers).json()}

        assert bookings[cancelled_id]["status"] == "cancelled"
        assert bookings[cancelled_id]["can_cancel"] is False
        assert bookings[active_id]["can_cancel"] is True

    def test_booking_for_started_event_is_not_cancellable(self, client, db, user_headers, make_event):
        event = make_event()
        book(client, user_headers, event.id, 1)
        db.get(Event, event.id).date_time = utc_now() - timedelta(minutes=1)
        db.commit()

        assert client.get("/api/bookings/me", headers=user_headers).json()[0]["can_cancel"] is False


class TestCancelBooking:
    def test_owner_cancels_and_seats_are_restored(self, client, db, user_headers, make_event):
        event = make_event(available_seats=10)
        booking_id = book(client, user_headers, event.id, 4).json()["id"]
        assert seats_of(db, event.id) == 6

        response = cancel(client, user_headers, booking_id)

        assert response.status_code == 200
        assert response.json()["status"] == "cancelled"
        assert response.json()["cancelled_at"]
        assert response.json()["can_cancel"] is False
        assert seats_of(db, event.id) == 10

    def test_another_user_cannot_cancel(self, client, db, user_headers, other_user_headers, make_event):
        event = make_event(available_seats=10)
        booking_id = book(client, user_headers, event.id, 2).json()["id"]

        response = cancel(client, other_user_headers, booking_id)

        assert response.status_code == 403
        assert response.json()["detail"] == "You can only cancel your own bookings"
        assert booking_status(db, booking_id) == "confirmed"
        assert seats_of(db, event.id) == 8

    def test_admin_cannot_cancel_someone_elses_booking(self, client, db, user_headers, admin_headers, make_event):
        event = make_event()
        booking_id = book(client, user_headers, event.id, 1).json()["id"]
        assert cancel(client, admin_headers, booking_id).status_code == 403

    def test_booking_cannot_be_cancelled_twice(self, client, db, user_headers, make_event):
        event = make_event(available_seats=10)
        booking_id = book(client, user_headers, event.id, 3).json()["id"]
        cancel(client, user_headers, booking_id)

        response = cancel(client, user_headers, booking_id)

        assert response.status_code == 409
        assert response.json()["detail"] == "This booking has already been cancelled"
        assert seats_of(db, event.id) == 10  # seats were returned once, not twice

    def test_cannot_cancel_after_event_started(self, client, db, user_headers, make_event):
        event = make_event(available_seats=10)
        booking_id = book(client, user_headers, event.id, 2).json()["id"]
        db.get(Event, event.id).date_time = utc_now() - timedelta(minutes=1)
        db.commit()

        response = cancel(client, user_headers, booking_id)

        assert response.status_code == 400
        assert "before the event starts" in response.json()["detail"]
        assert booking_status(db, booking_id) == "confirmed"
        assert seats_of(db, event.id) == 8

    def test_unknown_booking_returns_404(self, client, user_headers):
        assert cancel(client, user_headers, 9999).status_code == 404

    def test_anonymous_cannot_cancel(self, client, user_headers, make_event):
        event = make_event()
        booking_id = book(client, user_headers, event.id, 1).json()["id"]
        assert client.post(f"/api/bookings/{booking_id}/cancel").status_code == 401

from datetime import timedelta
from decimal import Decimal

import pytest

from app.models import Booking, BookingStatus
from app.utils.time import utc_now
from tests.conftest import seats_of

EVENTS = "/api/events"


def event_payload(**overrides):
    body = {
        "event_code": "ROCK-2027",
        "name": "Rock Night",
        "venue": "City Arena",
        "category": "concert",
        "date_time": (utc_now() + timedelta(days=10)).isoformat(),
        "ticket_price": "49.99",
        "available_seats": 200,
    }
    body.update(overrides)
    return body


class TestCreateEvent:
    def test_admin_creates_event(self, client, admin_headers):
        response = client.post(EVENTS, json=event_payload(), headers=admin_headers)

        assert response.status_code == 201
        body = response.json()
        assert body["id"] > 0
        assert body["event_code"] == "ROCK-2027"
        assert Decimal(body["ticket_price"]) == Decimal("49.99")
        assert body["available_seats"] == 200

    def test_event_code_is_trimmed_and_upper_cased(self, client, admin_headers):
        response = client.post(EVENTS, json=event_payload(event_code="  rock-2027 "), headers=admin_headers)
        assert response.json()["event_code"] == "ROCK-2027"

    def test_normal_user_is_forbidden(self, client, user_headers):
        response = client.post(EVENTS, json=event_payload(), headers=user_headers)
        assert response.status_code == 403
        assert response.json()["detail"] == "Admin privileges required"

    def test_anonymous_is_unauthorised(self, client):
        assert client.post(EVENTS, json=event_payload()).status_code == 401

    def test_duplicate_event_code_is_rejected(self, client, admin_headers):
        client.post(EVENTS, json=event_payload(), headers=admin_headers)
        response = client.post(EVENTS, json=event_payload(name="Another"), headers=admin_headers)

        assert response.status_code == 409
        assert response.json()["detail"] == "An event with code 'ROCK-2027' already exists"

    def test_duplicate_code_check_ignores_case(self, client, admin_headers):
        client.post(EVENTS, json=event_payload(), headers=admin_headers)
        response = client.post(EVENTS, json=event_payload(event_code="rock-2027"), headers=admin_headers)
        assert response.status_code == 409

    def test_past_date_is_rejected(self, client, admin_headers):
        past = (utc_now() - timedelta(hours=1)).isoformat()
        response = client.post(EVENTS, json=event_payload(date_time=past), headers=admin_headers)
        assert response.status_code == 400
        assert "future" in response.json()["detail"]

    @pytest.mark.parametrize(
        "overrides",
        [
            {"category": "party"},
            {"ticket_price": "-1"},
            {"ticket_price": "10.999"},
            {"available_seats": -5},
            {"available_seats": 2.5},
            {"event_code": "bad code!"},
            {"event_code": ""},
            {"name": "  "},
            {"date_time": "2030-01-01T10:00:00"},  # no time zone
            {"date_time": "not-a-date"},
        ],
    )
    def test_invalid_fields_are_rejected(self, client, admin_headers, overrides):
        response = client.post(EVENTS, json=event_payload(**overrides), headers=admin_headers)
        assert response.status_code == 422

    def test_missing_field_is_rejected(self, client, admin_headers):
        body = event_payload()
        del body["venue"]
        assert client.post(EVENTS, json=body, headers=admin_headers).status_code == 422


class TestListAndGetEvents:
    def test_lists_only_upcoming_events_soonest_first(self, client, user_headers, make_event):
        later = make_event(name="Later", date_time=utc_now() + timedelta(days=20))
        sooner = make_event(name="Sooner", date_time=utc_now() + timedelta(days=2))
        make_event(name="Past", date_time=utc_now() - timedelta(days=1))

        response = client.get(EVENTS, headers=user_headers)

        assert response.status_code == 200
        assert [e["id"] for e in response.json()] == [sooner.id, later.id]

    def test_sold_out_upcoming_events_are_still_listed(self, client, user_headers, make_event):
        event = make_event(available_seats=0)
        assert [e["id"] for e in client.get(EVENTS, headers=user_headers).json()] == [event.id]

    def test_get_single_event(self, client, user_headers, make_event):
        event = make_event(name="Jazz Evening")
        response = client.get(f"{EVENTS}/{event.id}", headers=user_headers)
        assert response.status_code == 200
        assert response.json()["name"] == "Jazz Evening"

    def test_get_unknown_event_returns_404(self, client, user_headers):
        assert client.get(f"{EVENTS}/9999", headers=user_headers).status_code == 404


class TestSearchEvents:
    @pytest.fixture
    def catalogue(self, make_event):
        now = utc_now()
        return {
            "rock": make_event(name="Rock Festival", venue="City Arena", category="concert",
                               date_time=now + timedelta(days=5), ticket_price=Decimal("80.00")),
            "tech": make_event(name="Tech Summit", venue="Expo Centre", category="conference",
                               date_time=now + timedelta(days=15), ticket_price=Decimal("300.00")),
            "cup": make_event(name="Cup Final", venue="City Stadium", category="sports",
                              date_time=now + timedelta(days=25), ticket_price=Decimal("45.50")),
            "past": make_event(name="Old Rock Show", venue="City Arena", category="concert",
                               date_time=now - timedelta(days=3), ticket_price=Decimal("10.00")),
        }

    def search(self, client, headers, **params):
        response = client.get(f"{EVENTS}/search", params=params, headers=headers)
        assert response.status_code == 200, response.text
        return {e["name"] for e in response.json()}

    def test_no_filters_returns_all_upcoming(self, client, user_headers, catalogue):
        assert self.search(client, user_headers) == {"Rock Festival", "Tech Summit", "Cup Final"}

    def test_by_partial_name_ignoring_case(self, client, user_headers, catalogue):
        assert self.search(client, user_headers, name="rOCk") == {"Rock Festival"}

    def test_by_venue(self, client, user_headers, catalogue):
        assert self.search(client, user_headers, venue="city") == {"Rock Festival", "Cup Final"}

    def test_by_category(self, client, user_headers, catalogue):
        assert self.search(client, user_headers, category="conference") == {"Tech Summit"}

    def test_by_date_range(self, client, user_headers, catalogue):
        now = utc_now()
        result = self.search(
            client, user_headers,
            date_from=(now + timedelta(days=10)).isoformat(),
            date_to=(now + timedelta(days=20)).isoformat(),
        )
        assert result == {"Tech Summit"}

    def test_by_price_range(self, client, user_headers, catalogue):
        assert self.search(client, user_headers, min_price="40", max_price="100") == {"Rock Festival", "Cup Final"}

    def test_filters_combine(self, client, user_headers, catalogue):
        assert self.search(client, user_headers, venue="city", max_price="50") == {"Cup Final"}

    def test_like_wildcards_in_input_are_literal(self, client, user_headers, catalogue):
        assert self.search(client, user_headers, name="%") == set()

    @pytest.mark.parametrize(
        "params",
        [
            {"min_price": "100", "max_price": "10"},
            {"date_from": "2031-01-02T00:00:00Z", "date_to": "2031-01-01T00:00:00Z"},
            {"category": "party"},
            {"min_price": "-1"},
        ],
    )
    def test_invalid_filters_are_rejected(self, client, user_headers, params):
        response = client.get(f"{EVENTS}/search", params=params, headers=user_headers)
        assert response.status_code == 422


class TestUpdateEvent:
    def test_admin_updates_details(self, client, admin_headers, make_event):
        event = make_event()
        response = client.put(
            f"{EVENTS}/{event.id}", json={"name": "Renamed", "ticket_price": "75.00"}, headers=admin_headers
        )
        assert response.status_code == 200
        assert response.json()["name"] == "Renamed"
        assert Decimal(response.json()["ticket_price"]) == Decimal("75.00")
        assert response.json()["venue"] == event.venue

    def test_normal_user_is_forbidden(self, client, user_headers, make_event):
        event = make_event()
        response = client.put(f"{EVENTS}/{event.id}", json={"name": "Hacked"}, headers=user_headers)
        assert response.status_code == 403

    def test_changing_to_an_existing_code_is_rejected(self, client, admin_headers, make_event):
        make_event(event_code="TAKEN-1")
        event = make_event(event_code="MINE-1")
        response = client.put(f"{EVENTS}/{event.id}", json={"event_code": "taken-1"}, headers=admin_headers)
        assert response.status_code == 409
        assert "already exists" in response.json()["detail"]

    def test_keeping_its_own_code_is_allowed(self, client, admin_headers, make_event):
        event = make_event(event_code="MINE-1")
        response = client.put(
            f"{EVENTS}/{event.id}", json={"event_code": "MINE-1", "name": "Same code"}, headers=admin_headers
        )
        assert response.status_code == 200

    def test_seats_cannot_be_changed_through_update(self, client, admin_headers, make_event):
        event = make_event()
        response = client.put(f"{EVENTS}/{event.id}", json={"available_seats": 5}, headers=admin_headers)
        assert response.status_code == 422

    def test_empty_update_is_rejected(self, client, admin_headers, make_event):
        event = make_event()
        assert client.put(f"{EVENTS}/{event.id}", json={}, headers=admin_headers).status_code == 422

    def test_moving_event_into_the_past_is_rejected(self, client, admin_headers, make_event):
        event = make_event()
        past = (utc_now() - timedelta(days=1)).isoformat()
        response = client.put(f"{EVENTS}/{event.id}", json={"date_time": past}, headers=admin_headers)
        assert response.status_code == 400

    def test_unknown_event_returns_404(self, client, admin_headers):
        assert client.put(f"{EVENTS}/9999", json={"name": "x"}, headers=admin_headers).status_code == 404


class TestDeleteEvent:
    def test_admin_deletes_event(self, client, admin_headers, user_headers, make_event):
        event = make_event()
        assert client.delete(f"{EVENTS}/{event.id}", headers=admin_headers).status_code == 204
        assert client.get(f"{EVENTS}/{event.id}", headers=user_headers).status_code == 404

    def test_normal_user_is_forbidden(self, client, user_headers, make_event):
        event = make_event()
        assert client.delete(f"{EVENTS}/{event.id}", headers=user_headers).status_code == 403

    def test_unknown_event_returns_404(self, client, admin_headers):
        assert client.delete(f"{EVENTS}/9999", headers=admin_headers).status_code == 404

    def test_event_with_confirmed_bookings_cannot_be_deleted(self, client, admin_headers, user_headers, make_event):
        event = make_event()
        client.post(f"{EVENTS}/{event.id}/book", json={"tickets": 1}, headers=user_headers)

        response = client.delete(f"{EVENTS}/{event.id}", headers=admin_headers)

        assert response.status_code == 409
        assert "confirmed bookings" in response.json()["detail"]

    def test_event_with_only_cancelled_bookings_can_be_deleted(
        self, client, db, admin_headers, user_headers, make_event
    ):
        event = make_event()
        booking_id = client.post(f"{EVENTS}/{event.id}/book", json={"tickets": 1}, headers=user_headers).json()["id"]
        client.post(f"/api/bookings/{booking_id}/cancel", headers=user_headers)

        assert client.delete(f"{EVENTS}/{event.id}", headers=admin_headers).status_code == 204
        db.expire_all()
        assert db.get(Booking, booking_id) is None


class TestAddSeats:
    def test_admin_adds_seats(self, client, db, admin_headers, make_event):
        event = make_event(available_seats=10)
        response = client.post(f"{EVENTS}/{event.id}/add-seats", json={"seats": 50}, headers=admin_headers)
        assert response.status_code == 200
        assert response.json()["available_seats"] == 60
        assert seats_of(db, event.id) == 60

    def test_adding_seats_reopens_sold_out_event(self, client, admin_headers, make_event):
        event = make_event(available_seats=0)
        response = client.post(f"{EVENTS}/{event.id}/add-seats", json={"seats": 5}, headers=admin_headers)
        assert response.json()["available_seats"] == 5

    def test_normal_user_is_forbidden(self, client, db, user_headers, make_event):
        event = make_event(available_seats=10)
        response = client.post(f"{EVENTS}/{event.id}/add-seats", json={"seats": 50}, headers=user_headers)
        assert response.status_code == 403
        assert seats_of(db, event.id) == 10

    @pytest.mark.parametrize("seats", [0, -3, 2.5, "10", None])
    def test_invalid_seat_count_is_rejected(self, client, db, admin_headers, make_event, seats):
        event = make_event(available_seats=10)
        response = client.post(f"{EVENTS}/{event.id}/add-seats", json={"seats": seats}, headers=admin_headers)
        assert response.status_code == 422
        assert seats_of(db, event.id) == 10

    def test_unknown_event_returns_404(self, client, admin_headers):
        response = client.post(f"{EVENTS}/9999/add-seats", json={"seats": 5}, headers=admin_headers)
        assert response.status_code == 404

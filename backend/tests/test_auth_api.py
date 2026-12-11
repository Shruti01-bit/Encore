import pytest
from sqlalchemy import select

from app.models import User
from tests.conftest import PASSWORD

REGISTER = "/api/auth/register"
LOGIN = "/api/auth/login"


def register(client, **overrides):
    body = {"name": "Alice", "email": "alice@example.com", "password": "Password123!"}
    body.update(overrides)
    return client.post(REGISTER, json=body)


class TestRegister:
    def test_creates_normal_user_and_never_returns_password(self, client, db):
        response = register(client)

        assert response.status_code == 201
        body = response.json()
        assert body["email"] == "alice@example.com"
        assert body["role"] == "user"
        assert "password" not in body and "password_hash" not in body

        stored = db.scalar(select(User).where(User.email == "alice@example.com"))
        assert stored.password_hash != "Password123!"

    def test_email_is_normalised_to_lower_case(self, client):
        response = register(client, email="Alice@Example.COM")
        assert response.json()["email"] == "alice@example.com"

    def test_duplicate_email_is_rejected_case_insensitively(self, client):
        register(client)
        response = register(client, email="ALICE@example.com")
        assert response.status_code == 409
        assert "already exists" in response.json()["detail"]

    def test_cannot_self_register_as_admin(self, client):
        response = register(client, role="admin")
        assert response.status_code == 201
        assert response.json()["role"] == "user"

    @pytest.mark.parametrize(
        "overrides",
        [
            {"email": "not-an-email"},
            {"password": "short"},
            {"password": "x" * 73},
            {"name": "   "},
            {"name": ""},
        ],
    )
    def test_invalid_input_is_rejected(self, client, overrides):
        assert register(client, **overrides).status_code == 422


class TestLogin:
    def test_valid_credentials_return_token_and_user(self, client, user):
        response = client.post(LOGIN, json={"email": user.email, "password": PASSWORD})

        assert response.status_code == 200
        body = response.json()
        assert body["token_type"] == "bearer"
        assert body["access_token"]
        assert body["user"] == {"id": user.id, "name": "Alice", "email": user.email, "role": "user"}

    def test_token_from_login_grants_access_to_protected_endpoint(self, client, user):
        token = client.post(LOGIN, json={"email": user.email, "password": PASSWORD}).json()["access_token"]
        response = client.get("/api/events", headers={"Authorization": f"Bearer {token}"})
        assert response.status_code == 200

    def test_login_is_case_insensitive_on_email(self, client, user):
        response = client.post(LOGIN, json={"email": user.email.upper(), "password": PASSWORD})
        assert response.status_code == 200

    def test_wrong_password_is_rejected(self, client, user):
        response = client.post(LOGIN, json={"email": user.email, "password": "wrong-password"})
        assert response.status_code == 401
        assert response.json()["detail"] == "Invalid email or password"

    def test_unknown_email_gets_the_same_error(self, client):
        response = client.post(LOGIN, json={"email": "nobody@example.com", "password": "whatever1"})
        assert response.status_code == 401
        assert response.json()["detail"] == "Invalid email or password"

    def test_admin_login_reports_admin_role(self, client, admin):
        response = client.post(LOGIN, json={"email": admin.email, "password": PASSWORD})
        assert response.json()["user"]["role"] == "admin"


class TestProtectedEndpoints:
    @pytest.mark.parametrize(
        "method,url",
        [
            ("get", "/api/events"),
            ("get", "/api/events/search"),
            ("get", "/api/events/1"),
            ("post", "/api/events/1/book"),
            ("get", "/api/bookings/me"),
            ("post", "/api/bookings/1/cancel"),
        ],
    )
    def test_require_a_token(self, client, method, url):
        response = getattr(client, method)(url)
        assert response.status_code == 401

    def test_garbage_token_is_rejected(self, client):
        response = client.get("/api/events", headers={"Authorization": "Bearer not-a-token"})
        assert response.status_code == 401

    def test_token_of_deleted_user_is_rejected(self, client, db, user, user_headers):
        db.delete(user)
        db.commit()
        assert client.get("/api/events", headers=user_headers).status_code == 401

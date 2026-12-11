from datetime import timedelta

import jwt

from app.core.config import get_settings
from app.core.security import create_access_token, decode_access_token, hash_password, verify_password
from app.utils.time import utc_now


def test_password_is_hashed_not_stored_in_plain_text():
    hashed = hash_password("s3cret-password")
    assert hashed != "s3cret-password"
    assert hashed.startswith("$2b$")


def test_verify_password_accepts_correct_and_rejects_wrong_password():
    hashed = hash_password("s3cret-password")
    assert verify_password("s3cret-password", hashed)
    assert not verify_password("wrong-password", hashed)


def test_same_password_hashes_differently_each_time():
    assert hash_password("same-password") != hash_password("same-password")


def test_access_token_round_trip_returns_user_id():
    token = create_access_token(42, "user")
    assert decode_access_token(token) == 42


def test_tampered_token_is_rejected():
    token = create_access_token(42, "user")
    assert decode_access_token(token[:-2] + "xx") is None


def test_token_signed_with_another_key_is_rejected():
    forged = jwt.encode({"sub": "1", "role": "admin"}, "another-key-" * 4, algorithm="HS256")
    assert decode_access_token(forged) is None


def test_expired_token_is_rejected():
    settings = get_settings()
    expired = jwt.encode(
        {"sub": "1", "exp": utc_now() - timedelta(minutes=1)},
        settings.jwt_secret_key,
        algorithm=settings.jwt_algorithm,
    )
    assert decode_access_token(expired) is None

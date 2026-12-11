from fastapi import APIRouter, status

from app.core.deps import DbSession
from app.schemas.auth import LoginRequest, RegisterRequest, TokenResponse, UserOut
from app.services import auth_service

router = APIRouter(prefix="/api/auth", tags=["auth"])


@router.post("/register", response_model=UserOut, status_code=status.HTTP_201_CREATED)
def register(payload: RegisterRequest, db: DbSession):
    """Create a normal user account. Admin accounts are created with the seed script."""
    return auth_service.register_user(db, payload.name, payload.email, payload.password)


@router.post("/login", response_model=TokenResponse)
def login(payload: LoginRequest, db: DbSession):
    user, token = auth_service.authenticate(db, payload.email, payload.password)
    return TokenResponse(access_token=token, user=UserOut.model_validate(user))

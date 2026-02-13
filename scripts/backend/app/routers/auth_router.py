"""
Authentication router: registration, login, and current user endpoint.
"""

from fastapi import APIRouter, Depends

from ..models import UserCreate, UserLogin, UserResponse, TokenResponse
from ..services.auth_service import (
    register_user,
    authenticate_user,
    create_access_token,
    get_current_user,
)

router = APIRouter(prefix="/api/auth", tags=["Authentication"])


@router.post("/register", response_model=TokenResponse)
async def register(data: UserCreate):
    """Register a new user and return a JWT."""
    user = await register_user(data)
    token = create_access_token(user["_id"], user["role"])
    return TokenResponse(
        access_token=token,
        user=UserResponse(**user),
    )


@router.post("/login", response_model=TokenResponse)
async def login(data: UserLogin):
    """Login with email/password and return a JWT."""
    user = await authenticate_user(data.email, data.password)
    token = create_access_token(user["_id"], user["role"])
    return TokenResponse(
        access_token=token,
        user=UserResponse(**user),
    )


@router.get("/me", response_model=UserResponse)
async def me(current_user: dict = Depends(get_current_user)):
    """Return the current authenticated user."""
    return UserResponse(**current_user)

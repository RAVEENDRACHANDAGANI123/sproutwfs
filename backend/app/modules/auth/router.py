import uuid
from typing import List

from fastapi import APIRouter, Depends, status
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.database import get_db
from app.modules.auth.models import User, UserRole
from app.modules.auth.schemas import (
    TokenResponse,
    UserLogin,
    UserRegister,
    UserResponse,
    UserRoleUpdate,
)
from app.modules.auth.service import AuthService, get_current_user, require_roles

router = APIRouter()


@router.post("/register", response_model=UserResponse, status_code=status.HTTP_201_CREATED)
async def register(payload: UserRegister, db: AsyncSession = Depends(get_db)):
    """Register a new standard platform user."""
    return await AuthService.register_user(db, payload)


@router.post("/login", response_model=TokenResponse)
async def login(payload: UserLogin, db: AsyncSession = Depends(get_db)):
    """Authenticate credentials and issue a signed JWT access token."""
    return await AuthService.authenticate_user(db, payload)


@router.get("/me", response_model=UserResponse)
async def get_profile(current_user: User = Depends(get_current_user)):
    """Return the authenticated user's profile."""
    return current_user


@router.get(
    "/users",
    response_model=List[UserResponse],
    dependencies=[Depends(require_roles(UserRole.SUPER_ADMIN, UserRole.HR_MANAGER))],
)
async def list_users(db: AsyncSession = Depends(get_db)):
    """List platform users (restricted to SUPER_ADMIN and HR_MANAGER)."""
    return await AuthService.list_users(db)


@router.patch(
    "/users/{user_id}/role",
    response_model=UserResponse,
    dependencies=[Depends(require_roles(UserRole.SUPER_ADMIN))],
)
async def update_user_role(
    user_id: uuid.UUID,
    payload: UserRoleUpdate,
    db: AsyncSession = Depends(get_db),
):
    """Update a user's RBAC role or active status (SUPER_ADMIN only)."""
    return await AuthService.update_user_role(db, user_id, payload)

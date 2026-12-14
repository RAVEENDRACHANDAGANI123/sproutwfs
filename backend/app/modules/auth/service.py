import uuid
from typing import Callable, List

from fastapi import Depends
from fastapi.security import HTTPAuthorizationCredentials, HTTPBearer
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.database import get_db
from app.core.exceptions import (
    ConflictException,
    ForbiddenException,
    ResourceNotFoundException,
    UnauthorizedException,
)
from app.core.security import (
    create_access_token,
    decode_access_token,
    get_password_hash,
    verify_password,
)
from app.modules.auth.models import User, UserRole
from app.modules.auth.schemas import (
    TokenResponse,
    UserLogin,
    UserRegister,
    UserResponse,
    UserRoleUpdate,
)

bearer_scheme = HTTPBearer(auto_error=False)


class AuthService:
    """Business logic for user registration, login, and role management."""

    @staticmethod
    async def register_user(db: AsyncSession, payload: UserRegister) -> User:
        normalized_email = payload.email.lower().strip()
        existing = await db.execute(select(User).where(User.email == normalized_email))
        if existing.scalar_one_or_none():
            raise ConflictException(
                detail=f"An account with email '{normalized_email}' already exists.",
                code="EMAIL_ALREADY_REGISTERED",
            )

        user = User(
            email=normalized_email,
            full_name=payload.full_name.strip(),
            hashed_password=get_password_hash(payload.password),
            role=UserRole.EMPLOYEE,
            is_active=True,
        )
        db.add(user)
        await db.flush()
        await db.refresh(user)
        return user

    @staticmethod
    async def authenticate_user(db: AsyncSession, payload: UserLogin) -> TokenResponse:
        normalized_email = payload.email.lower().strip()
        result = await db.execute(select(User).where(User.email == normalized_email))
        user = result.scalar_one_or_none()

        if not user or not verify_password(payload.password, user.hashed_password):
            raise UnauthorizedException(detail="Incorrect email or password.")

        if not user.is_active:
            raise ForbiddenException(detail="This account has been deactivated.")

        token = create_access_token(subject=str(user.id), role=user.role.value)
        return TokenResponse(
            access_token=token,
            user=UserResponse.model_validate(user),
        )

    @staticmethod
    async def list_users(db: AsyncSession) -> List[User]:
        result = await db.execute(select(User).order_by(User.created_at.desc()))
        return list(result.scalars().all())

    @staticmethod
    async def update_user_role(
        db: AsyncSession,
        user_id: uuid.UUID,
        payload: UserRoleUpdate,
    ) -> User:
        result = await db.execute(select(User).where(User.id == user_id))
        user = result.scalar_one_or_none()
        if not user:
            raise ResourceNotFoundException("User", str(user_id))

        user.role = payload.role
        if payload.is_active is not None:
            user.is_active = payload.is_active
        await db.flush()
        await db.refresh(user)
        return user


async def get_current_user(
    credentials: HTTPAuthorizationCredentials | None = Depends(bearer_scheme),
    db: AsyncSession = Depends(get_db),
) -> User:
    """Resolve and validate the currently authenticated user from a Bearer JWT."""
    if not credentials or not credentials.credentials:
        raise UnauthorizedException(detail="Missing authentication token.")

    payload = decode_access_token(credentials.credentials)
    if not payload or "sub" not in payload:
        raise UnauthorizedException(detail="Invalid or expired authentication token.")

    try:
        user_id = uuid.UUID(str(payload["sub"]))
    except ValueError as exc:
        raise UnauthorizedException(detail="Malformed authentication subject.") from exc

    result = await db.execute(select(User).where(User.id == user_id))
    user = result.scalar_one_or_none()
    if not user:
        raise UnauthorizedException(detail="Authenticated user no longer exists.")
    if not user.is_active:
        raise ForbiddenException(detail="Authenticated account is inactive.")
    return user


def require_roles(*allowed_roles: UserRole) -> Callable[..., User]:
    """Dependency factory enforcing RBAC role authorization."""

    async def _role_guard(current_user: User = Depends(get_current_user)) -> User:
        if current_user.role not in allowed_roles:
            raise ForbiddenException(
                detail=f"Role '{current_user.role.value}' is not authorized for this resource."
            )
        return current_user

    return _role_guard

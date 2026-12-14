import uuid
from datetime import datetime
from typing import Optional

from pydantic import BaseModel, ConfigDict, EmailStr, Field

from app.modules.auth.models import UserRole


class UserRegister(BaseModel):
    """Payload to register a standard user account."""

    email: EmailStr
    full_name: str = Field(..., min_length=2, max_length=150)
    password: str = Field(..., min_length=8, max_length=128)


class UserLogin(BaseModel):
    """Payload to authenticate with email and password."""

    email: EmailStr
    password: str = Field(..., min_length=1, max_length=128)


class UserRoleUpdate(BaseModel):
    """Administrative payload to update a user's RBAC role or active state."""

    role: UserRole
    is_active: Optional[bool] = None


class UserResponse(BaseModel):
    """Public/authenticated user representation without sensitive password hash."""

    model_config = ConfigDict(from_attributes=True)

    id: uuid.UUID
    email: EmailStr
    full_name: str
    role: UserRole
    is_active: bool
    created_at: datetime


class TokenResponse(BaseModel):
    """JWT access token response envelope."""

    access_token: str
    token_type: str = "bearer"
    user: UserResponse

import pytest
from httpx import AsyncClient
from pydantic import ValidationError
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.config import Settings
from app.modules.auth.models import UserRole
from tests.conftest import create_user_with_role


async def test_health_check(client: AsyncClient):
    res = await client.get("/health")
    assert res.status_code == 200
    assert res.json()["status"] == "healthy"


async def test_register_login_and_me_flow(client: AsyncClient):
    reg_res = await client.post(
        "/api/v1/auth/register",
        json={
            "email": "employee.one@example.com",
            "full_name": "Employee One",
            "password": "StrongPassword!123",
        },
    )
    assert reg_res.status_code == 201
    user_data = reg_res.json()
    assert user_data["email"] == "employee.one@example.com"
    assert user_data["role"] == UserRole.EMPLOYEE.value

    # Duplicate email returns standardized 409 error
    dup_res = await client.post(
        "/api/v1/auth/register",
        json={
            "email": "employee.one@example.com",
            "full_name": "Duplicate",
            "password": "StrongPassword!123",
        },
    )
    assert dup_res.status_code == 409
    assert dup_res.json()["code"] == "EMAIL_ALREADY_REGISTERED"

    # Login
    login_res = await client.post(
        "/api/v1/auth/login",
        json={
            "email": "employee.one@example.com",
            "password": "StrongPassword!123",
        },
    )
    assert login_res.status_code == 200
    token = login_res.json()["access_token"]

    # Fetch profile
    me_res = await client.get(
        "/api/v1/auth/me",
        headers={"Authorization": f"Bearer {token}"},
    )
    assert me_res.status_code == 200
    assert me_res.json()["email"] == "employee.one@example.com"

    # Employee cannot access admin user list
    forbidden_res = await client.get(
        "/api/v1/auth/users",
        headers={"Authorization": f"Bearer {token}"},
    )
    assert forbidden_res.status_code == 403
    assert forbidden_res.json()["code"] == "FORBIDDEN"


async def test_super_admin_role_management(client: AsyncClient, db_session: AsyncSession):
    await create_user_with_role(
        db_session,
        email="superadmin@example.com",
        full_name="Super Admin",
        role=UserRole.SUPER_ADMIN,
    )
    target = await create_user_with_role(
        db_session,
        email="target.user@example.com",
        full_name="Target User",
        role=UserRole.EMPLOYEE,
    )

    login_res = await client.post(
        "/api/v1/auth/login",
        json={"email": "superadmin@example.com", "password": "TestPass!2026"},
    )
    token = login_res.json()["access_token"]

    users_res = await client.get(
        "/api/v1/auth/users",
        headers={"Authorization": f"Bearer {token}"},
    )
    assert users_res.status_code == 200
    assert len(users_res.json()) >= 2

    patch_res = await client.patch(
        f"/api/v1/auth/users/{target.id}/role",
        headers={"Authorization": f"Bearer {token}"},
        json={"role": UserRole.RECRUITER.value},
    )
    assert patch_res.status_code == 200
    assert patch_res.json()["role"] == UserRole.RECRUITER.value


def test_production_secret_key_validation():
    with pytest.raises(ValidationError):
        Settings(ENVIRONMENT="production")

    prod = Settings(
        ENVIRONMENT="production",
        SECRET_KEY="a_unique_production_secret_key_with_sufficient_entropy_12345",
    )
    assert prod.ENVIRONMENT == "production"


def test_database_url_normalization():
    s1 = Settings(DATABASE_URL="postgres://user:pass@host:5432/db")
    s2 = Settings(DATABASE_URL="postgresql://user:pass@host:5432/db")
    assert s1.DATABASE_URL == "postgresql+asyncpg://user:pass@host:5432/db"
    assert s2.DATABASE_URL == "postgresql+asyncpg://user:pass@host:5432/db"

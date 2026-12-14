import uuid
from collections.abc import AsyncGenerator

import pytest
from httpx import ASGITransport, AsyncClient
from sqlalchemy.ext.asyncio import AsyncSession, async_sessionmaker, create_async_engine

from app.core.database import Base, get_db
from app.core.security import get_password_hash
from app.main import app
from app.modules.auth.models import User, UserRole

# Import all models to register metadata tables
from app.modules.employees.models import Department, Employee  # noqa: F401
from app.modules.leave.models import LeaveRequest  # noqa: F401
from app.modules.onboarding.models import OnboardingTask  # noqa: F401
from app.modules.payroll.models import PayrollRun, SalaryStructure  # noqa: F401
from app.modules.performance.models import PerformanceReview  # noqa: F401
from app.modules.recruitment.models import (  # noqa: F401
    CandidateApplication,
    InterviewSchedule,
    JobRequisition,
    OfferLetter,
    WebsiteInquiry,
)

TEST_DATABASE_URL = "sqlite+aiosqlite:///:memory:"


@pytest.fixture
async def db_session() -> AsyncGenerator[AsyncSession, None]:
    """Provide a fresh isolated in-memory SQLite database per test."""
    engine = create_async_engine(TEST_DATABASE_URL, connect_args={"check_same_thread": False})
    async with engine.begin() as conn:
        await conn.run_sync(Base.metadata.create_all)

    session_factory = async_sessionmaker(
        bind=engine,
        class_=AsyncSession,
        autocommit=False,
        autoflush=False,
        expire_on_commit=False,
    )

    async with session_factory() as session:
        yield session

    await engine.dispose()


@pytest.fixture
async def client(db_session: AsyncSession) -> AsyncGenerator[AsyncClient, None]:
    """Provide an HTTPX AsyncClient wired to the test database session."""

    async def _override_get_db() -> AsyncGenerator[AsyncSession, None]:
        try:
            yield db_session
            await db_session.commit()
        except Exception:
            await db_session.rollback()
            raise

    app.dependency_overrides[get_db] = _override_get_db
    transport = ASGITransport(app=app)
    async with AsyncClient(transport=transport, base_url="http://test") as ac:
        yield ac
    app.dependency_overrides.clear()


async def create_user_with_role(
    db_session: AsyncSession,
    *,
    email: str,
    full_name: str,
    role: UserRole,
    password: str = "TestPass!2026",
) -> User:
    """Create a synthetic test user directly in the test session."""
    user = User(
        id=uuid.uuid4(),
        email=email,
        full_name=full_name,
        hashed_password=get_password_hash(password),
        role=role,
        is_active=True,
    )
    db_session.add(user)
    await db_session.commit()
    await db_session.refresh(user)
    return user

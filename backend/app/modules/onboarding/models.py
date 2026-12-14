import enum
import uuid
from datetime import date, datetime
from typing import Optional

from sqlalchemy import Boolean, Date, DateTime, Enum, ForeignKey, String, Text, Uuid
from sqlalchemy.orm import Mapped, mapped_column

from app.core.database import Base, TimestampMixin, UUIDPrimaryKeyMixin


class OnboardingCategory(str, enum.Enum):
    """Category of a new-hire onboarding checklist item."""

    DOCUMENTATION = "DOCUMENTATION"
    IT_ACCESS = "IT_ACCESS"
    POLICY = "POLICY"
    ORIENTATION = "ORIENTATION"


class OnboardingTask(Base, UUIDPrimaryKeyMixin, TimestampMixin):
    """Checklist task tracked during employee onboarding."""

    __tablename__ = "onboarding_tasks"

    employee_id: Mapped[uuid.UUID] = mapped_column(
        Uuid(as_uuid=True),
        ForeignKey("employees.id", ondelete="CASCADE"),
        index=True,
        nullable=False,
    )
    title: Mapped[str] = mapped_column(String(200), nullable=False)
    category: Mapped[OnboardingCategory] = mapped_column(
        Enum(OnboardingCategory, native_enum=False, length=32),
        default=OnboardingCategory.DOCUMENTATION,
        nullable=False,
    )
    due_date: Mapped[date] = mapped_column(Date, nullable=False)
    is_completed: Mapped[bool] = mapped_column(Boolean, default=False, nullable=False)
    completed_at: Mapped[Optional[datetime]] = mapped_column(
        DateTime(timezone=True),
        nullable=True,
    )
    notes: Mapped[Optional[str]] = mapped_column(Text, nullable=True)

import enum
import uuid
from typing import Optional

from sqlalchemy import Enum, ForeignKey, Integer, String, Text, Uuid
from sqlalchemy.orm import Mapped, mapped_column

from app.core.database import Base, TimestampMixin, UUIDPrimaryKeyMixin


class ReviewStatus(str, enum.Enum):
    """Workflow status of a performance review."""

    DRAFT = "DRAFT"
    SHARED = "SHARED"
    ACKNOWLEDGED = "ACKNOWLEDGED"


class PerformanceReview(Base, UUIDPrimaryKeyMixin, TimestampMixin):
    """Employee performance appraisal record."""

    __tablename__ = "performance_reviews"

    employee_id: Mapped[uuid.UUID] = mapped_column(
        Uuid(as_uuid=True),
        ForeignKey("employees.id", ondelete="CASCADE"),
        index=True,
        nullable=False,
    )
    review_cycle: Mapped[str] = mapped_column(String(32), index=True, nullable=False)
    reviewer_name: Mapped[str] = mapped_column(String(150), nullable=False)
    rating: Mapped[int] = mapped_column(Integer, nullable=False)
    goals_summary: Mapped[str] = mapped_column(Text, nullable=False)
    strengths: Mapped[Optional[str]] = mapped_column(Text, nullable=True)
    areas_for_growth: Mapped[Optional[str]] = mapped_column(Text, nullable=True)
    status: Mapped[ReviewStatus] = mapped_column(
        Enum(ReviewStatus, native_enum=False, length=24),
        default=ReviewStatus.SHARED,
        index=True,
        nullable=False,
    )

import uuid
from typing import List, Optional

from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.exceptions import ConflictException, ResourceNotFoundException
from app.modules.employees.models import Employee
from app.modules.performance.models import PerformanceReview, ReviewStatus
from app.modules.performance.schemas import PerformanceReviewCreate


class PerformanceService:
    """Domain logic for employee performance reviews and acknowledgements."""

    @staticmethod
    async def create_review(
        db: AsyncSession,
        payload: PerformanceReviewCreate,
    ) -> PerformanceReview:
        emp_res = await db.execute(select(Employee).where(Employee.id == payload.employee_id))
        if not emp_res.scalar_one_or_none():
            raise ResourceNotFoundException("Employee", str(payload.employee_id))

        review = PerformanceReview(
            employee_id=payload.employee_id,
            review_cycle=payload.review_cycle.strip(),
            reviewer_name=payload.reviewer_name.strip(),
            rating=payload.rating,
            goals_summary=payload.goals_summary.strip(),
            strengths=payload.strengths,
            areas_for_growth=payload.areas_for_growth,
            status=payload.status,
        )
        db.add(review)
        await db.flush()
        await db.refresh(review)
        return review

    @staticmethod
    async def list_reviews(
        db: AsyncSession,
        *,
        employee_id: Optional[uuid.UUID] = None,
        shared_only: bool = False,
    ) -> List[PerformanceReview]:
        stmt = select(PerformanceReview)
        if employee_id:
            stmt = stmt.where(PerformanceReview.employee_id == employee_id)
        if shared_only:
            stmt = stmt.where(
                PerformanceReview.status.in_([ReviewStatus.SHARED, ReviewStatus.ACKNOWLEDGED])
            )
        stmt = stmt.order_by(PerformanceReview.created_at.desc())
        res = await db.execute(stmt)
        return list(res.scalars().all())

    @staticmethod
    async def get_review(db: AsyncSession, review_id: uuid.UUID) -> PerformanceReview:
        res = await db.execute(select(PerformanceReview).where(PerformanceReview.id == review_id))
        review = res.scalar_one_or_none()
        if not review:
            raise ResourceNotFoundException("PerformanceReview", str(review_id))
        return review

    @staticmethod
    async def acknowledge_review(
        db: AsyncSession,
        review_id: uuid.UUID,
    ) -> PerformanceReview:
        review = await PerformanceService.get_review(db, review_id)
        if review.status == ReviewStatus.DRAFT:
            raise ConflictException(
                detail="Draft reviews must be shared before acknowledgement.",
                code="REVIEW_NOT_SHARED",
            )
        review.status = ReviewStatus.ACKNOWLEDGED
        await db.flush()
        await db.refresh(review)
        return review

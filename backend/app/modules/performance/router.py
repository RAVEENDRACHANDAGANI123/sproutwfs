import uuid
from typing import List, Optional

from fastapi import APIRouter, Depends, Query, status
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.database import get_db
from app.core.exceptions import ForbiddenException
from app.modules.auth.models import User, UserRole
from app.modules.auth.service import get_current_user, require_roles
from app.modules.employees.service import EmployeeService
from app.modules.performance.schemas import (
    PerformanceReviewCreate,
    PerformanceReviewResponse,
)
from app.modules.performance.service import PerformanceService

router = APIRouter()

REVIEWER_ROLES = (UserRole.SUPER_ADMIN, UserRole.HR_MANAGER, UserRole.HIRING_MANAGER)


@router.get("/", response_model=List[PerformanceReviewResponse])
async def list_reviews(
    employee_id: Optional[uuid.UUID] = Query(default=None),
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """List performance reviews (EMPLOYEE sees only their own shared reviews)."""
    shared_only = False
    if current_user.role == UserRole.EMPLOYEE:
        own_emp = await EmployeeService.get_employee_for_user(
            db,
            current_user.id,
            current_user.email,
        )
        employee_id = own_emp.id
        shared_only = True
    return await PerformanceService.list_reviews(
        db,
        employee_id=employee_id,
        shared_only=shared_only,
    )


@router.post(
    "/",
    response_model=PerformanceReviewResponse,
    status_code=status.HTTP_201_CREATED,
    dependencies=[Depends(require_roles(*REVIEWER_ROLES))],
)
async def create_review(
    payload: PerformanceReviewCreate,
    db: AsyncSession = Depends(get_db),
):
    """Create a performance evaluation record."""
    return await PerformanceService.create_review(db, payload)


@router.patch("/{review_id}/acknowledge", response_model=PerformanceReviewResponse)
async def acknowledge_review(
    review_id: uuid.UUID,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """Mark a shared performance review as acknowledged."""
    review = await PerformanceService.get_review(db, review_id)
    if current_user.role == UserRole.EMPLOYEE:
        own_emp = await EmployeeService.get_employee_for_user(
            db,
            current_user.id,
            current_user.email,
        )
        if review.employee_id != own_emp.id:
            raise ForbiddenException(
                detail="Employees can only acknowledge their own performance reviews."
            )
    return await PerformanceService.acknowledge_review(db, review_id)

import uuid
from typing import List, Optional

from fastapi import APIRouter, Depends, Query, status
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.database import get_db
from app.core.exceptions import ForbiddenException
from app.modules.auth.models import User, UserRole
from app.modules.auth.service import get_current_user, require_roles
from app.modules.employees.service import EmployeeService
from app.modules.leave.models import LeaveStatus
from app.modules.leave.schemas import (
    LeaveRequestCreate,
    LeaveRequestResponse,
    LeaveReviewUpdate,
)
from app.modules.leave.service import LeaveService

router = APIRouter()

APPROVER_ROLES = (UserRole.SUPER_ADMIN, UserRole.HR_MANAGER, UserRole.HIRING_MANAGER)


@router.get("/", response_model=List[LeaveRequestResponse])
async def list_leave_requests(
    employee_id: Optional[uuid.UUID] = Query(default=None),
    status_filter: Optional[LeaveStatus] = Query(default=None, alias="status"),
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """List leave requests; EMPLOYEE role is scoped strictly to their own record."""
    if current_user.role == UserRole.EMPLOYEE:
        own_emp = await EmployeeService.get_employee_for_user(
            db,
            current_user.id,
            current_user.email,
        )
        employee_id = own_emp.id

    return await LeaveService.list_leave_requests(
        db,
        employee_id=employee_id,
        status_filter=status_filter,
    )


@router.post(
    "/",
    response_model=LeaveRequestResponse,
    status_code=status.HTTP_201_CREATED,
)
async def submit_leave_request(
    payload: LeaveRequestCreate,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """Submit a new leave request (EMPLOYEE may only submit for themselves)."""
    if current_user.role == UserRole.EMPLOYEE:
        own_emp = await EmployeeService.get_employee_for_user(
            db,
            current_user.id,
            current_user.email,
        )
        if payload.employee_id != own_emp.id:
            raise ForbiddenException(
                detail="Employees can only submit leave requests for their own profile."
            )

    return await LeaveService.create_leave_request(db, payload)


@router.patch("/{leave_id}/review", response_model=LeaveRequestResponse)
async def review_leave_request(
    leave_id: uuid.UUID,
    payload: LeaveReviewUpdate,
    current_user: User = Depends(require_roles(*APPROVER_ROLES)),
    db: AsyncSession = Depends(get_db),
):
    """Approve or reject a pending leave request."""
    return await LeaveService.review_leave_request(
        db,
        leave_id,
        payload,
        current_user.id,
    )

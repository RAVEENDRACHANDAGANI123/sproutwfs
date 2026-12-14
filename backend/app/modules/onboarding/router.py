import uuid
from typing import List, Optional

from fastapi import APIRouter, Depends, Query, status
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.database import get_db
from app.core.exceptions import ForbiddenException
from app.modules.auth.models import User, UserRole
from app.modules.auth.service import get_current_user, require_roles
from app.modules.employees.service import EmployeeService
from app.modules.onboarding.schemas import (
    OnboardingTaskCreate,
    OnboardingTaskResponse,
    OnboardingTaskUpdate,
)
from app.modules.onboarding.service import OnboardingService

router = APIRouter()

HR_ONBOARDING_ROLES = (UserRole.SUPER_ADMIN, UserRole.HR_MANAGER, UserRole.HIRING_MANAGER)


@router.get("/", response_model=List[OnboardingTaskResponse])
async def list_onboarding_tasks(
    employee_id: Optional[uuid.UUID] = Query(default=None),
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """List onboarding tasks; EMPLOYEE role sees only their own tasks."""
    if current_user.role == UserRole.EMPLOYEE:
        own_emp = await EmployeeService.get_employee_for_user(
            db,
            current_user.id,
            current_user.email,
        )
        employee_id = own_emp.id
    return await OnboardingService.list_tasks(db, employee_id=employee_id)


@router.post(
    "/",
    response_model=OnboardingTaskResponse,
    status_code=status.HTTP_201_CREATED,
    dependencies=[Depends(require_roles(*HR_ONBOARDING_ROLES))],
)
async def create_onboarding_task(
    payload: OnboardingTaskCreate,
    db: AsyncSession = Depends(get_db),
):
    """Create a custom onboarding checklist task."""
    return await OnboardingService.create_task(db, payload)


@router.post(
    "/employees/{employee_id}/default-checklist",
    response_model=List[OnboardingTaskResponse],
    status_code=status.HTTP_201_CREATED,
    dependencies=[Depends(require_roles(*HR_ONBOARDING_ROLES))],
)
async def generate_default_checklist(
    employee_id: uuid.UUID,
    db: AsyncSession = Depends(get_db),
):
    """Populate standard onboarding tasks for an employee idempotently."""
    return await OnboardingService.generate_default_checklist(db, employee_id)


@router.patch("/{task_id}", response_model=OnboardingTaskResponse)
async def update_onboarding_task(
    task_id: uuid.UUID,
    payload: OnboardingTaskUpdate,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """Toggle task completion (EMPLOYEE may update only their own tasks)."""
    task = await OnboardingService.get_task(db, task_id)
    if current_user.role == UserRole.EMPLOYEE:
        own_emp = await EmployeeService.get_employee_for_user(
            db,
            current_user.id,
            current_user.email,
        )
        if task.employee_id != own_emp.id:
            raise ForbiddenException(
                detail="Employees can only update their own onboarding tasks."
            )
    return await OnboardingService.update_task(db, task_id, payload)

import uuid
from typing import List, Optional

from fastapi import APIRouter, Depends, Query, status
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.database import get_db
from app.modules.auth.models import User, UserRole
from app.modules.auth.service import get_current_user, require_roles
from app.modules.employees.models import EmployeeStatus
from app.modules.employees.schemas import (
    DepartmentCreate,
    DepartmentResponse,
    EmployeeCreate,
    EmployeeResponse,
    EmployeeUpdate,
)
from app.modules.employees.service import EmployeeService

router = APIRouter()

HR_ADMIN_ROLES = (UserRole.SUPER_ADMIN, UserRole.HR_MANAGER)


@router.get(
    "/departments",
    response_model=List[DepartmentResponse],
    dependencies=[Depends(get_current_user)],
)
async def list_departments(db: AsyncSession = Depends(get_db)):
    """List all organisational departments."""
    return await EmployeeService.list_departments(db)


@router.post(
    "/departments",
    response_model=DepartmentResponse,
    status_code=status.HTTP_201_CREATED,
    dependencies=[Depends(require_roles(*HR_ADMIN_ROLES))],
)
async def create_department(
    payload: DepartmentCreate,
    db: AsyncSession = Depends(get_db),
):
    """Create a department (SUPER_ADMIN or HR_MANAGER)."""
    return await EmployeeService.create_department(db, payload)


@router.get(
    "/",
    response_model=List[EmployeeResponse],
    dependencies=[Depends(get_current_user)],
)
async def list_employees(
    department_id: Optional[uuid.UUID] = Query(default=None),
    status_filter: Optional[EmployeeStatus] = Query(default=None, alias="status"),
    search: Optional[str] = Query(default=None),
    db: AsyncSession = Depends(get_db),
):
    """List employee directory entries."""
    return await EmployeeService.list_employees(
        db,
        department_id=department_id,
        status_filter=status_filter,
        search=search,
    )


@router.post(
    "/",
    response_model=EmployeeResponse,
    status_code=status.HTTP_201_CREATED,
    dependencies=[Depends(require_roles(*HR_ADMIN_ROLES))],
)
async def create_employee(
    payload: EmployeeCreate,
    db: AsyncSession = Depends(get_db),
):
    """Create an employee master record (SUPER_ADMIN or HR_MANAGER)."""
    return await EmployeeService.create_employee(db, payload)


@router.get("/me", response_model=EmployeeResponse)
async def get_my_employee_profile(
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """Return the Employee profile linked to the authenticated user."""
    return await EmployeeService.get_employee_for_user(
        db,
        current_user.id,
        current_user.email,
    )


@router.get(
    "/{employee_id}",
    response_model=EmployeeResponse,
    dependencies=[Depends(get_current_user)],
)
async def get_employee(employee_id: uuid.UUID, db: AsyncSession = Depends(get_db)):
    """Get details for a single employee."""
    return await EmployeeService.get_employee(db, employee_id)


@router.patch(
    "/{employee_id}",
    response_model=EmployeeResponse,
    dependencies=[Depends(require_roles(*HR_ADMIN_ROLES))],
)
async def update_employee(
    employee_id: uuid.UUID,
    payload: EmployeeUpdate,
    db: AsyncSession = Depends(get_db),
):
    """Update employee profile fields or status."""
    return await EmployeeService.update_employee(db, employee_id, payload)

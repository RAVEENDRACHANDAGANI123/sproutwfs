import uuid
from typing import List, Optional

from fastapi import APIRouter, Depends, Query, status
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.database import get_db
from app.modules.auth.models import User, UserRole
from app.modules.auth.service import get_current_user, require_roles
from app.modules.employees.service import EmployeeService
from app.modules.payroll.schemas import (
    PayrollRunCreate,
    PayrollRunResponse,
    PayrollStatusUpdate,
    SalaryStructureResponse,
    SalaryStructureUpsert,
)
from app.modules.payroll.service import PayrollService

router = APIRouter()

PAYROLL_ADMIN_ROLES = (UserRole.SUPER_ADMIN, UserRole.HR_MANAGER)


@router.get(
    "/structures",
    response_model=List[SalaryStructureResponse],
    dependencies=[Depends(require_roles(*PAYROLL_ADMIN_ROLES))],
)
async def list_salary_structures(db: AsyncSession = Depends(get_db)):
    """List employee compensation structures (HR_MANAGER or SUPER_ADMIN)."""
    return await PayrollService.list_salary_structures(db)


@router.put(
    "/structures",
    response_model=SalaryStructureResponse,
    dependencies=[Depends(require_roles(*PAYROLL_ADMIN_ROLES))],
)
async def upsert_salary_structure(
    payload: SalaryStructureUpsert,
    db: AsyncSession = Depends(get_db),
):
    """Create or update an employee's salary structure."""
    return await PayrollService.upsert_salary_structure(db, payload)


@router.get(
    "/runs",
    response_model=List[PayrollRunResponse],
    dependencies=[Depends(require_roles(*PAYROLL_ADMIN_ROLES))],
)
async def list_payroll_runs(
    pay_month: Optional[str] = Query(default=None),
    employee_id: Optional[uuid.UUID] = Query(default=None),
    db: AsyncSession = Depends(get_db),
):
    """List processed monthly payroll runs."""
    return await PayrollService.list_payroll_runs(
        db,
        pay_month=pay_month,
        employee_id=employee_id,
    )


@router.post(
    "/runs",
    response_model=PayrollRunResponse,
    status_code=status.HTTP_201_CREATED,
    dependencies=[Depends(require_roles(*PAYROLL_ADMIN_ROLES))],
)
async def generate_payroll_run(
    payload: PayrollRunCreate,
    db: AsyncSession = Depends(get_db),
):
    """Calculate and generate a monthly statutory payroll run for an employee."""
    return await PayrollService.generate_payroll_run(db, payload)


@router.patch(
    "/runs/{run_id}/status",
    response_model=PayrollRunResponse,
    dependencies=[Depends(require_roles(*PAYROLL_ADMIN_ROLES))],
)
async def update_payroll_status(
    run_id: uuid.UUID,
    payload: PayrollStatusUpdate,
    db: AsyncSession = Depends(get_db),
):
    """Update a payroll run status (DRAFT / PROCESSED / PAID)."""
    return await PayrollService.update_payroll_status(db, run_id, payload)


@router.get("/my-runs", response_model=List[PayrollRunResponse])
async def list_my_payroll_runs(
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """List monthly payslips belonging to the authenticated employee."""
    emp = await EmployeeService.get_employee_for_user(
        db,
        current_user.id,
        current_user.email,
    )
    return await PayrollService.list_payroll_runs(db, employee_id=emp.id)

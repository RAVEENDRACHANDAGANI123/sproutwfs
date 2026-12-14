import uuid
from typing import Dict, List, Optional

from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.exceptions import ConflictException, ResourceNotFoundException
from app.modules.employees.models import Employee
from app.modules.payroll.models import PayrollRun, PayrollStatus, SalaryStructure
from app.modules.payroll.schemas import (
    PayrollRunCreate,
    PayrollStatusUpdate,
    SalaryStructureUpsert,
)


def compute_statutory_breakdown(structure: SalaryStructure) -> Dict[str, float]:
    """Compute Indian monthly gross, PF, ESI, PT, TDS, and net pay."""
    gross = round(structure.basic_salary + structure.hra + structure.special_allowance, 2)
    # Standard EPF employee share: 12% of Basic up to INR 15,000 wage ceiling
    pf = round(min(structure.basic_salary, 15000.0) * 0.12, 2) if structure.pf_enabled else 0.0
    # Standard ESIC employee share: 0.75% when monthly gross <= INR 21,000
    esi = round(gross * 0.0075, 2) if (structure.esi_enabled and gross <= 21000.0) else 0.0
    pt = round(structure.professional_tax, 2)
    tds = round(structure.tds_monthly, 2)
    total_deductions = round(pf + esi + pt + tds, 2)
    net_salary = round(max(gross - total_deductions, 0.0), 2)
    return {
        "gross_salary": gross,
        "pf_deduction": pf,
        "esi_deduction": esi,
        "pt_deduction": pt,
        "tds_deduction": tds,
        "total_deductions": total_deductions,
        "net_salary": net_salary,
    }


class PayrollService:
    """Domain logic for salary structures and monthly statutory payroll runs."""

    @staticmethod
    async def upsert_salary_structure(
        db: AsyncSession,
        payload: SalaryStructureUpsert,
    ) -> SalaryStructure:
        emp_res = await db.execute(select(Employee).where(Employee.id == payload.employee_id))
        if not emp_res.scalar_one_or_none():
            raise ResourceNotFoundException("Employee", str(payload.employee_id))

        res = await db.execute(
            select(SalaryStructure).where(SalaryStructure.employee_id == payload.employee_id)
        )
        structure = res.scalar_one_or_none()
        if not structure:
            structure = SalaryStructure(**payload.model_dump())
            db.add(structure)
        else:
            for field, value in payload.model_dump(exclude={"employee_id"}).items():
                setattr(structure, field, value)
        await db.flush()
        await db.refresh(structure)
        return structure

    @staticmethod
    async def list_salary_structures(db: AsyncSession) -> List[SalaryStructure]:
        res = await db.execute(select(SalaryStructure).order_by(SalaryStructure.created_at.desc()))
        return list(res.scalars().all())

    @staticmethod
    async def generate_payroll_run(
        db: AsyncSession,
        payload: PayrollRunCreate,
    ) -> PayrollRun:
        struct_res = await db.execute(
            select(SalaryStructure).where(SalaryStructure.employee_id == payload.employee_id)
        )
        structure = struct_res.scalar_one_or_none()
        if not structure:
            raise ResourceNotFoundException("SalaryStructure", str(payload.employee_id))

        dup = await db.execute(
            select(PayrollRun).where(
                PayrollRun.employee_id == payload.employee_id,
                PayrollRun.pay_month == payload.pay_month,
            )
        )
        if dup.scalar_one_or_none():
            raise ConflictException(
                detail=f"Payroll run for month '{payload.pay_month}' already exists for this employee.",
                code="PAYROLL_RUN_EXISTS",
            )

        breakdown = compute_statutory_breakdown(structure)
        run = PayrollRun(
            employee_id=payload.employee_id,
            pay_month=payload.pay_month,
            status=PayrollStatus.PROCESSED,
            **breakdown,
        )
        db.add(run)
        await db.flush()
        await db.refresh(run)
        return run

    @staticmethod
    async def list_payroll_runs(
        db: AsyncSession,
        *,
        pay_month: Optional[str] = None,
        employee_id: Optional[uuid.UUID] = None,
    ) -> List[PayrollRun]:
        stmt = select(PayrollRun)
        if pay_month:
            stmt = stmt.where(PayrollRun.pay_month == pay_month)
        if employee_id:
            stmt = stmt.where(PayrollRun.employee_id == employee_id)
        stmt = stmt.order_by(PayrollRun.pay_month.desc(), PayrollRun.created_at.desc())
        res = await db.execute(stmt)
        return list(res.scalars().all())

    @staticmethod
    async def update_payroll_status(
        db: AsyncSession,
        run_id: uuid.UUID,
        payload: PayrollStatusUpdate,
    ) -> PayrollRun:
        res = await db.execute(select(PayrollRun).where(PayrollRun.id == run_id))
        run = res.scalar_one_or_none()
        if not run:
            raise ResourceNotFoundException("PayrollRun", str(run_id))
        run.status = payload.status
        await db.flush()
        await db.refresh(run)
        return run

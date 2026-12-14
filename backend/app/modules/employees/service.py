import uuid
from typing import List, Optional

from sqlalchemy import or_, select
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.exceptions import ConflictException, ResourceNotFoundException
from app.modules.employees.models import Department, Employee, EmployeeStatus
from app.modules.employees.schemas import DepartmentCreate, EmployeeCreate, EmployeeUpdate


class EmployeeService:
    """Domain service for organisational departments and employee directory."""

    @staticmethod
    async def create_department(db: AsyncSession, payload: DepartmentCreate) -> Department:
        code = payload.code.upper().strip()
        name = payload.name.strip()
        existing = await db.execute(
            select(Department).where(or_(Department.code == code, Department.name == name))
        )
        if existing.scalar_one_or_none():
            raise ConflictException(
                detail=f"Department '{name}' ({code}) already exists.",
                code="DEPARTMENT_EXISTS",
            )

        dept = Department(code=code, name=name, description=payload.description)
        db.add(dept)
        await db.flush()
        await db.refresh(dept)
        return dept

    @staticmethod
    async def list_departments(db: AsyncSession) -> List[Department]:
        res = await db.execute(select(Department).order_by(Department.name.asc()))
        return list(res.scalars().all())

    @staticmethod
    async def create_employee(db: AsyncSession, payload: EmployeeCreate) -> Employee:
        work_email = payload.work_email.lower().strip()
        emp_code = (payload.employee_code or f"EMP-{uuid.uuid4().hex[:5].upper()}").strip()

        dup = await db.execute(
            select(Employee).where(
                or_(Employee.work_email == work_email, Employee.employee_code == emp_code)
            )
        )
        if dup.scalar_one_or_none():
            raise ConflictException(
                detail="Employee with this work email or employee code already exists.",
                code="EMPLOYEE_CONFLICT",
            )

        if payload.department_id:
            dept_res = await db.execute(
                select(Department).where(Department.id == payload.department_id)
            )
            if not dept_res.scalar_one_or_none():
                raise ResourceNotFoundException("Department", str(payload.department_id))

        emp = Employee(
            employee_code=emp_code,
            user_id=payload.user_id,
            department_id=payload.department_id,
            manager_id=payload.manager_id,
            first_name=payload.first_name.strip(),
            last_name=payload.last_name.strip(),
            work_email=work_email,
            phone=payload.phone.strip() if payload.phone else None,
            designation=payload.designation.strip(),
            employment_type=payload.employment_type,
            work_mode=payload.work_mode.strip(),
            location=payload.location.strip(),
            joining_date=payload.joining_date,
        )
        db.add(emp)
        await db.flush()
        await db.refresh(emp)
        return emp

    @staticmethod
    async def list_employees(
        db: AsyncSession,
        *,
        department_id: Optional[uuid.UUID] = None,
        status_filter: Optional[EmployeeStatus] = None,
        search: Optional[str] = None,
    ) -> List[Employee]:
        stmt = select(Employee)
        if department_id:
            stmt = stmt.where(Employee.department_id == department_id)
        if status_filter:
            stmt = stmt.where(Employee.status == status_filter)
        if search:
            q = f"%{search.strip()}%"
            stmt = stmt.where(
                or_(
                    Employee.first_name.ilike(q),
                    Employee.last_name.ilike(q),
                    Employee.work_email.ilike(q),
                    Employee.employee_code.ilike(q),
                    Employee.designation.ilike(q),
                )
            )
        stmt = stmt.order_by(Employee.employee_code.asc())
        res = await db.execute(stmt)
        return list(res.scalars().all())

    @staticmethod
    async def get_employee(db: AsyncSession, employee_id: uuid.UUID) -> Employee:
        res = await db.execute(select(Employee).where(Employee.id == employee_id))
        emp = res.scalar_one_or_none()
        if not emp:
            raise ResourceNotFoundException("Employee", str(employee_id))
        return emp

    @staticmethod
    async def get_employee_for_user(
        db: AsyncSession,
        user_id: uuid.UUID,
        email: str,
    ) -> Employee:
        res = await db.execute(
            select(Employee).where(
                or_(Employee.user_id == user_id, Employee.work_email == email.lower().strip())
            )
        )
        emp = res.scalar_one_or_none()
        if not emp:
            raise ResourceNotFoundException("EmployeeProfile", email)
        return emp

    @staticmethod
    async def update_employee(
        db: AsyncSession,
        employee_id: uuid.UUID,
        payload: EmployeeUpdate,
    ) -> Employee:
        emp = await EmployeeService.get_employee(db, employee_id)
        for field, value in payload.model_dump(exclude_unset=True).items():
            setattr(emp, field, value)
        await db.flush()
        await db.refresh(emp)
        return emp

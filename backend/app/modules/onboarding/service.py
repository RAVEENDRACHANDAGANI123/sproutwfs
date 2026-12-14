import uuid
from datetime import date, timedelta
from typing import List, Optional

from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.database import utc_now
from app.core.exceptions import ResourceNotFoundException
from app.modules.employees.models import Employee
from app.modules.onboarding.models import OnboardingCategory, OnboardingTask
from app.modules.onboarding.schemas import OnboardingTaskCreate, OnboardingTaskUpdate

STANDARD_ONBOARDING_KIT = [
    ("Submit verified identity & educational records", OnboardingCategory.DOCUMENTATION, 3),
    ("Provision corporate email & SproutWFS HR login", OnboardingCategory.IT_ACCESS, 1),
    ("Review and sign Employee Handbook & NDA", OnboardingCategory.POLICY, 5),
    ("Complete team orientation & role goal briefing", OnboardingCategory.ORIENTATION, 7),
]


class OnboardingService:
    """Domain logic for new-hire onboarding checklists."""

    @staticmethod
    async def create_task(
        db: AsyncSession,
        payload: OnboardingTaskCreate,
    ) -> OnboardingTask:
        emp_res = await db.execute(select(Employee).where(Employee.id == payload.employee_id))
        if not emp_res.scalar_one_or_none():
            raise ResourceNotFoundException("Employee", str(payload.employee_id))

        task = OnboardingTask(
            employee_id=payload.employee_id,
            title=payload.title.strip(),
            category=payload.category,
            due_date=payload.due_date,
            notes=payload.notes,
        )
        db.add(task)
        await db.flush()
        await db.refresh(task)
        return task

    @staticmethod
    async def generate_default_checklist(
        db: AsyncSession,
        employee_id: uuid.UUID,
    ) -> List[OnboardingTask]:
        emp_res = await db.execute(select(Employee).where(Employee.id == employee_id))
        emp = emp_res.scalar_one_or_none()
        if not emp:
            raise ResourceNotFoundException("Employee", str(employee_id))

        existing_res = await db.execute(
            select(OnboardingTask).where(OnboardingTask.employee_id == employee_id)
        )
        existing_titles = {t.title for t in existing_res.scalars().all()}

        base_date = max(emp.joining_date, date.today())
        created: List[OnboardingTask] = []
        for title, category, offset_days in STANDARD_ONBOARDING_KIT:
            if title in existing_titles:
                continue
            task = OnboardingTask(
                employee_id=employee_id,
                title=title,
                category=category,
                due_date=base_date + timedelta(days=offset_days),
            )
            db.add(task)
            created.append(task)

        await db.flush()
        for task in created:
            await db.refresh(task)
        return created

    @staticmethod
    async def list_tasks(
        db: AsyncSession,
        *,
        employee_id: Optional[uuid.UUID] = None,
    ) -> List[OnboardingTask]:
        stmt = select(OnboardingTask)
        if employee_id:
            stmt = stmt.where(OnboardingTask.employee_id == employee_id)
        stmt = stmt.order_by(OnboardingTask.due_date.asc(), OnboardingTask.created_at.asc())
        res = await db.execute(stmt)
        return list(res.scalars().all())

    @staticmethod
    async def get_task(db: AsyncSession, task_id: uuid.UUID) -> OnboardingTask:
        res = await db.execute(select(OnboardingTask).where(OnboardingTask.id == task_id))
        task = res.scalar_one_or_none()
        if not task:
            raise ResourceNotFoundException("OnboardingTask", str(task_id))
        return task

    @staticmethod
    async def update_task(
        db: AsyncSession,
        task_id: uuid.UUID,
        payload: OnboardingTaskUpdate,
    ) -> OnboardingTask:
        task = await OnboardingService.get_task(db, task_id)
        task.is_completed = payload.is_completed
        task.completed_at = utc_now() if payload.is_completed else None
        if payload.notes is not None:
            task.notes = payload.notes
        await db.flush()
        await db.refresh(task)
        return task

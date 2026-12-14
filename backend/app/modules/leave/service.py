import uuid
from typing import List, Optional

from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.exceptions import ConflictException, ResourceNotFoundException
from app.modules.employees.models import Employee
from app.modules.leave.models import LeaveRequest, LeaveStatus
from app.modules.leave.schemas import LeaveRequestCreate, LeaveReviewUpdate


class LeaveService:
    """Domain logic for leave requests and multi-role approval."""

    @staticmethod
    async def create_leave_request(
        db: AsyncSession,
        payload: LeaveRequestCreate,
    ) -> LeaveRequest:
        emp_res = await db.execute(select(Employee).where(Employee.id == payload.employee_id))
        if not emp_res.scalar_one_or_none():
            raise ResourceNotFoundException("Employee", str(payload.employee_id))

        days_count = (payload.end_date - payload.start_date).days + 1
        req = LeaveRequest(
            employee_id=payload.employee_id,
            leave_type=payload.leave_type,
            start_date=payload.start_date,
            end_date=payload.end_date,
            days_count=days_count,
            reason=payload.reason.strip(),
            status=LeaveStatus.PENDING,
        )
        db.add(req)
        await db.flush()
        await db.refresh(req)
        return req

    @staticmethod
    async def list_leave_requests(
        db: AsyncSession,
        *,
        employee_id: Optional[uuid.UUID] = None,
        status_filter: Optional[LeaveStatus] = None,
    ) -> List[LeaveRequest]:
        stmt = select(LeaveRequest)
        if employee_id:
            stmt = stmt.where(LeaveRequest.employee_id == employee_id)
        if status_filter:
            stmt = stmt.where(LeaveRequest.status == status_filter)
        stmt = stmt.order_by(LeaveRequest.created_at.desc())
        res = await db.execute(stmt)
        return list(res.scalars().all())

    @staticmethod
    async def review_leave_request(
        db: AsyncSession,
        leave_id: uuid.UUID,
        payload: LeaveReviewUpdate,
        reviewer_user_id: uuid.UUID,
    ) -> LeaveRequest:
        res = await db.execute(select(LeaveRequest).where(LeaveRequest.id == leave_id))
        leave_req = res.scalar_one_or_none()
        if not leave_req:
            raise ResourceNotFoundException("LeaveRequest", str(leave_id))

        if leave_req.status != LeaveStatus.PENDING:
            raise ConflictException(
                detail=f"Leave request is already '{leave_req.status.value}' and cannot be reviewed again.",
                code="LEAVE_ALREADY_FINALIZED",
            )

        leave_req.status = payload.status
        leave_req.reviewed_by_id = reviewer_user_id
        leave_req.review_comment = payload.review_comment
        await db.flush()
        await db.refresh(leave_req)
        return leave_req

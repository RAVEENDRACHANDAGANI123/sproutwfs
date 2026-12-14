import uuid
from datetime import date, datetime
from typing import Optional

from pydantic import BaseModel, ConfigDict, Field, model_validator

from app.modules.leave.models import LeaveStatus, LeaveType


class LeaveRequestCreate(BaseModel):
    employee_id: uuid.UUID
    leave_type: LeaveType
    start_date: date
    end_date: date
    reason: str = Field(..., min_length=3, max_length=1000)

    @model_validator(mode="after")
    def validate_date_order(self) -> "LeaveRequestCreate":
        if self.end_date < self.start_date:
            raise ValueError("end_date must be on or after start_date")
        return self


class LeaveReviewUpdate(BaseModel):
    status: LeaveStatus
    review_comment: Optional[str] = Field(default=None, max_length=1000)


class LeaveRequestResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: uuid.UUID
    employee_id: uuid.UUID
    leave_type: LeaveType
    start_date: date
    end_date: date
    days_count: int
    reason: str
    status: LeaveStatus
    reviewed_by_id: Optional[uuid.UUID] = None
    review_comment: Optional[str] = None
    created_at: datetime
    updated_at: datetime

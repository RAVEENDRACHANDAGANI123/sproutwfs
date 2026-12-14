import uuid
from datetime import datetime
from typing import Optional

from pydantic import BaseModel, ConfigDict, Field

from app.modules.performance.models import ReviewStatus


class PerformanceReviewCreate(BaseModel):
    employee_id: uuid.UUID
    review_cycle: str = Field(..., min_length=2, max_length=32)
    reviewer_name: str = Field(..., min_length=2, max_length=150)
    rating: int = Field(..., ge=1, le=5)
    goals_summary: str = Field(..., min_length=5, max_length=3000)
    strengths: Optional[str] = Field(default=None, max_length=2000)
    areas_for_growth: Optional[str] = Field(default=None, max_length=2000)
    status: ReviewStatus = ReviewStatus.SHARED


class PerformanceReviewResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: uuid.UUID
    employee_id: uuid.UUID
    review_cycle: str
    reviewer_name: str
    rating: int
    goals_summary: str
    strengths: Optional[str] = None
    areas_for_growth: Optional[str] = None
    status: ReviewStatus
    created_at: datetime
    updated_at: datetime

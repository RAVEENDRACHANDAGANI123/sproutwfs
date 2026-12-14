import uuid
from datetime import date, datetime
from typing import Optional

from pydantic import BaseModel, ConfigDict, Field

from app.modules.onboarding.models import OnboardingCategory


class OnboardingTaskCreate(BaseModel):
    employee_id: uuid.UUID
    title: str = Field(..., min_length=3, max_length=200)
    category: OnboardingCategory = OnboardingCategory.DOCUMENTATION
    due_date: date
    notes: Optional[str] = Field(default=None, max_length=1000)


class OnboardingTaskUpdate(BaseModel):
    is_completed: bool
    notes: Optional[str] = Field(default=None, max_length=1000)


class OnboardingTaskResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: uuid.UUID
    employee_id: uuid.UUID
    title: str
    category: OnboardingCategory
    due_date: date
    is_completed: bool
    completed_at: Optional[datetime] = None
    notes: Optional[str] = None
    created_at: datetime
    updated_at: datetime

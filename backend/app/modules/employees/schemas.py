import uuid
from datetime import date, datetime
from typing import Optional

from pydantic import BaseModel, ConfigDict, EmailStr, Field

from app.modules.employees.models import EmployeeStatus, EmploymentType


class DepartmentCreate(BaseModel):
    code: str = Field(..., min_length=2, max_length=32)
    name: str = Field(..., min_length=2, max_length=120)
    description: Optional[str] = None


class DepartmentResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: uuid.UUID
    code: str
    name: str
    description: Optional[str] = None
    created_at: datetime


class EmployeeCreate(BaseModel):
    employee_code: Optional[str] = Field(default=None, max_length=32)
    user_id: Optional[uuid.UUID] = None
    department_id: Optional[uuid.UUID] = None
    manager_id: Optional[uuid.UUID] = None
    first_name: str = Field(..., min_length=1, max_length=100)
    last_name: str = Field(..., min_length=1, max_length=100)
    work_email: EmailStr
    phone: Optional[str] = Field(default=None, max_length=40)
    designation: str = Field(..., min_length=2, max_length=120)
    employment_type: EmploymentType = EmploymentType.FULL_TIME
    work_mode: str = Field(default="Hybrid", max_length=32)
    location: str = Field(default="Remote", max_length=120)
    joining_date: date


class EmployeeUpdate(BaseModel):
    department_id: Optional[uuid.UUID] = None
    manager_id: Optional[uuid.UUID] = None
    phone: Optional[str] = Field(default=None, max_length=40)
    designation: Optional[str] = Field(default=None, min_length=2, max_length=120)
    employment_type: Optional[EmploymentType] = None
    work_mode: Optional[str] = Field(default=None, max_length=32)
    location: Optional[str] = Field(default=None, max_length=120)
    status: Optional[EmployeeStatus] = None


class EmployeeResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: uuid.UUID
    employee_code: str
    user_id: Optional[uuid.UUID] = None
    department_id: Optional[uuid.UUID] = None
    manager_id: Optional[uuid.UUID] = None
    first_name: str
    last_name: str
    work_email: EmailStr
    phone: Optional[str] = None
    designation: str
    employment_type: EmploymentType
    work_mode: str
    location: str
    joining_date: date
    status: EmployeeStatus
    created_at: datetime
    updated_at: datetime

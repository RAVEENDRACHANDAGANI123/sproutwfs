import uuid
from datetime import datetime

from pydantic import BaseModel, ConfigDict, Field

from app.modules.payroll.models import PayrollStatus


class SalaryStructureUpsert(BaseModel):
    employee_id: uuid.UUID
    basic_salary: float = Field(..., ge=0)
    hra: float = Field(default=0.0, ge=0)
    special_allowance: float = Field(default=0.0, ge=0)
    pf_enabled: bool = True
    esi_enabled: bool = False
    professional_tax: float = Field(default=200.0, ge=0)
    tds_monthly: float = Field(default=0.0, ge=0)


class SalaryStructureResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: uuid.UUID
    employee_id: uuid.UUID
    basic_salary: float
    hra: float
    special_allowance: float
    pf_enabled: bool
    esi_enabled: bool
    professional_tax: float
    tds_monthly: float
    created_at: datetime
    updated_at: datetime


class PayrollRunCreate(BaseModel):
    employee_id: uuid.UUID
    pay_month: str = Field(..., pattern=r"^\d{4}-(0[1-9]|1[0-2])$")


class PayrollStatusUpdate(BaseModel):
    status: PayrollStatus


class PayrollRunResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: uuid.UUID
    employee_id: uuid.UUID
    pay_month: str
    gross_salary: float
    pf_deduction: float
    esi_deduction: float
    pt_deduction: float
    tds_deduction: float
    total_deductions: float
    net_salary: float
    status: PayrollStatus
    created_at: datetime
    updated_at: datetime

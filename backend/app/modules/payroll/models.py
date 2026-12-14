import enum
import uuid

from sqlalchemy import Boolean, Enum, Float, ForeignKey, String, UniqueConstraint, Uuid
from sqlalchemy.orm import Mapped, mapped_column

from app.core.database import Base, TimestampMixin, UUIDPrimaryKeyMixin


class PayrollStatus(str, enum.Enum):
    """Processing status of a monthly payroll run."""

    DRAFT = "DRAFT"
    PROCESSED = "PROCESSED"
    PAID = "PAID"


class SalaryStructure(Base, UUIDPrimaryKeyMixin, TimestampMixin):
    """Employee compensation breakup and Indian statutory deduction configuration."""

    __tablename__ = "salary_structures"

    employee_id: Mapped[uuid.UUID] = mapped_column(
        Uuid(as_uuid=True),
        ForeignKey("employees.id", ondelete="CASCADE"),
        unique=True,
        index=True,
        nullable=False,
    )
    basic_salary: Mapped[float] = mapped_column(Float, nullable=False)
    hra: Mapped[float] = mapped_column(Float, default=0.0, nullable=False)
    special_allowance: Mapped[float] = mapped_column(Float, default=0.0, nullable=False)
    pf_enabled: Mapped[bool] = mapped_column(Boolean, default=True, nullable=False)
    esi_enabled: Mapped[bool] = mapped_column(Boolean, default=False, nullable=False)
    professional_tax: Mapped[float] = mapped_column(Float, default=200.0, nullable=False)
    tds_monthly: Mapped[float] = mapped_column(Float, default=0.0, nullable=False)


class PayrollRun(Base, UUIDPrimaryKeyMixin, TimestampMixin):
    """Generated monthly payslip calculation record."""

    __tablename__ = "payroll_runs"
    __table_args__ = (
        UniqueConstraint("employee_id", "pay_month", name="uq_payroll_employee_month"),
    )

    employee_id: Mapped[uuid.UUID] = mapped_column(
        Uuid(as_uuid=True),
        ForeignKey("employees.id", ondelete="CASCADE"),
        index=True,
        nullable=False,
    )
    pay_month: Mapped[str] = mapped_column(String(7), index=True, nullable=False)
    gross_salary: Mapped[float] = mapped_column(Float, nullable=False)
    pf_deduction: Mapped[float] = mapped_column(Float, nullable=False)
    esi_deduction: Mapped[float] = mapped_column(Float, nullable=False)
    pt_deduction: Mapped[float] = mapped_column(Float, nullable=False)
    tds_deduction: Mapped[float] = mapped_column(Float, nullable=False)
    total_deductions: Mapped[float] = mapped_column(Float, nullable=False)
    net_salary: Mapped[float] = mapped_column(Float, nullable=False)
    status: Mapped[PayrollStatus] = mapped_column(
        Enum(PayrollStatus, native_enum=False, length=24),
        default=PayrollStatus.DRAFT,
        nullable=False,
    )

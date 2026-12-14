import enum
import uuid
from datetime import date
from typing import List, Optional

from sqlalchemy import Date, Enum, ForeignKey, String, Text, Uuid
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.core.database import Base, TimestampMixin, UUIDPrimaryKeyMixin


class EmploymentType(str, enum.Enum):
    """Employment engagement classification."""

    FULL_TIME = "FULL_TIME"
    CONTRACT = "CONTRACT"
    INTERN = "INTERN"


class EmployeeStatus(str, enum.Enum):
    """Employee active lifecycle status."""

    ACTIVE = "ACTIVE"
    ON_LEAVE = "ON_LEAVE"
    EXITED = "EXITED"


class Department(Base, UUIDPrimaryKeyMixin, TimestampMixin):
    """Organisational department."""

    __tablename__ = "departments"

    code: Mapped[str] = mapped_column(String(32), unique=True, index=True, nullable=False)
    name: Mapped[str] = mapped_column(String(120), unique=True, nullable=False)
    description: Mapped[Optional[str]] = mapped_column(Text, nullable=True)

    employees: Mapped[List["Employee"]] = relationship(back_populates="department")


class Employee(Base, UUIDPrimaryKeyMixin, TimestampMixin):
    """Core HR employee master record."""

    __tablename__ = "employees"

    employee_code: Mapped[str] = mapped_column(String(32), unique=True, index=True, nullable=False)
    user_id: Mapped[Optional[uuid.UUID]] = mapped_column(
        Uuid(as_uuid=True),
        ForeignKey("users.id", ondelete="SET NULL"),
        unique=True,
        nullable=True,
    )
    department_id: Mapped[Optional[uuid.UUID]] = mapped_column(
        Uuid(as_uuid=True),
        ForeignKey("departments.id", ondelete="SET NULL"),
        index=True,
        nullable=True,
    )
    manager_id: Mapped[Optional[uuid.UUID]] = mapped_column(
        Uuid(as_uuid=True),
        ForeignKey("employees.id", ondelete="SET NULL"),
        nullable=True,
    )
    first_name: Mapped[str] = mapped_column(String(100), nullable=False)
    last_name: Mapped[str] = mapped_column(String(100), nullable=False)
    work_email: Mapped[str] = mapped_column(String(255), unique=True, index=True, nullable=False)
    phone: Mapped[Optional[str]] = mapped_column(String(40), nullable=True)
    designation: Mapped[str] = mapped_column(String(120), nullable=False)
    employment_type: Mapped[EmploymentType] = mapped_column(
        Enum(EmploymentType, native_enum=False, length=24),
        default=EmploymentType.FULL_TIME,
        nullable=False,
    )
    work_mode: Mapped[str] = mapped_column(String(32), default="Hybrid", nullable=False)
    location: Mapped[str] = mapped_column(String(120), default="Remote", nullable=False)
    joining_date: Mapped[date] = mapped_column(Date, nullable=False)
    status: Mapped[EmployeeStatus] = mapped_column(
        Enum(EmployeeStatus, native_enum=False, length=24),
        default=EmployeeStatus.ACTIVE,
        index=True,
        nullable=False,
    )

    department: Mapped[Optional["Department"]] = relationship(back_populates="employees")

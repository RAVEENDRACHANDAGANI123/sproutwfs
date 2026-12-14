import enum
import uuid
from datetime import date
from typing import List, Optional

from sqlalchemy import (
    JSON,
    Date,
    DateTime,
    Enum,
    Float,
    ForeignKey,
    Integer,
    String,
    Text,
    UniqueConstraint,
    Uuid,
)
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.core.database import Base, TimestampMixin, UUIDPrimaryKeyMixin, utc_now


class JobStatus(str, enum.Enum):
    """Lifecycle status of a job requisition."""

    DRAFT = "DRAFT"
    OPEN = "OPEN"
    PAUSED = "PAUSED"
    CLOSED = "CLOSED"


class WorkMode(str, enum.Enum):
    """Work arrangement for a requisition."""

    WORK_FROM_OFFICE = "Work from office"
    REMOTE = "Remote"
    HYBRID = "Hybrid"


class ApplicationStage(str, enum.Enum):
    """ATS candidate pipeline stage."""

    APPLIED = "APPLIED"
    SCREENED = "SCREENED"
    INTERVIEW = "INTERVIEW"
    OFFER = "OFFER"
    HIRED = "HIRED"
    REJECTED = "REJECTED"


class InterviewStatus(str, enum.Enum):
    """Status of a scheduled interview round."""

    SCHEDULED = "SCHEDULED"
    COMPLETED = "COMPLETED"
    CANCELLED = "CANCELLED"


class JobRequisition(Base, UUIDPrimaryKeyMixin, TimestampMixin):
    """Job requisition managed in the ATS and optionally published to the website."""

    __tablename__ = "job_requisitions"

    code: Mapped[str] = mapped_column(String(40), unique=True, index=True, nullable=False)
    title: Mapped[str] = mapped_column(String(200), nullable=False)
    domain: Mapped[str] = mapped_column(String(120), index=True, nullable=False)
    company_type: Mapped[str] = mapped_column(String(150), nullable=False)
    location: Mapped[str] = mapped_column(String(120), index=True, nullable=False)
    work_mode: Mapped[WorkMode] = mapped_column(
        Enum(WorkMode, native_enum=False, length=32),
        default=WorkMode.HYBRID,
        nullable=False,
    )
    experience_range: Mapped[str] = mapped_column(String(60), nullable=False)
    summary: Mapped[str] = mapped_column(Text, nullable=False)
    responsibilities: Mapped[List[str]] = mapped_column(JSON, default=list, nullable=False)
    requirements: Mapped[List[str]] = mapped_column(JSON, default=list, nullable=False)
    status: Mapped[JobStatus] = mapped_column(
        Enum(JobStatus, native_enum=False, length=24),
        default=JobStatus.OPEN,
        index=True,
        nullable=False,
    )
    openings_count: Mapped[int] = mapped_column(Integer, default=1, nullable=False)
    apply_url: Mapped[Optional[str]] = mapped_column(String(500), nullable=True)
    created_by_id: Mapped[Optional[uuid.UUID]] = mapped_column(
        Uuid(as_uuid=True),
        nullable=True,
    )

    applications: Mapped[List["CandidateApplication"]] = relationship(
        back_populates="job",
        cascade="all, delete-orphan",
    )


class CandidateApplication(Base, UUIDPrimaryKeyMixin, TimestampMixin):
    """Candidate application linked to a JobRequisition."""

    __tablename__ = "candidate_applications"
    __table_args__ = (
        UniqueConstraint("job_id", "email", name="uq_candidate_application_job_email"),
    )

    job_id: Mapped[uuid.UUID] = mapped_column(
        Uuid(as_uuid=True),
        ForeignKey("job_requisitions.id", ondelete="CASCADE"),
        index=True,
        nullable=False,
    )
    full_name: Mapped[str] = mapped_column(String(150), nullable=False)
    email: Mapped[str] = mapped_column(String(255), index=True, nullable=False)
    phone: Mapped[str] = mapped_column(String(40), nullable=False)
    current_city: Mapped[str] = mapped_column(String(120), nullable=False)
    resume_url: Mapped[Optional[str]] = mapped_column(String(500), nullable=True)
    resume_filename: Mapped[Optional[str]] = mapped_column(String(255), nullable=True)
    cover_note: Mapped[Optional[str]] = mapped_column(Text, nullable=True)
    stage: Mapped[ApplicationStage] = mapped_column(
        Enum(ApplicationStage, native_enum=False, length=24),
        default=ApplicationStage.APPLIED,
        index=True,
        nullable=False,
    )
    recruiter_notes: Mapped[Optional[str]] = mapped_column(Text, nullable=True)

    job: Mapped["JobRequisition"] = relationship(back_populates="applications")
    interviews: Mapped[List["InterviewSchedule"]] = relationship(
        back_populates="application",
        cascade="all, delete-orphan",
    )


class InterviewSchedule(Base, UUIDPrimaryKeyMixin, TimestampMixin):
    """Scheduled interview round and evaluation scorecard for a candidate application."""

    __tablename__ = "interview_schedules"

    application_id: Mapped[uuid.UUID] = mapped_column(
        Uuid(as_uuid=True),
        ForeignKey("candidate_applications.id", ondelete="CASCADE"),
        index=True,
        nullable=False,
    )
    round_name: Mapped[str] = mapped_column(String(100), nullable=False)
    interviewer_name: Mapped[str] = mapped_column(String(150), nullable=False)
    scheduled_at: Mapped[DateTime] = mapped_column(
        DateTime(timezone=True),
        default=utc_now,
        nullable=False,
    )
    meeting_link: Mapped[Optional[str]] = mapped_column(String(500), nullable=True)
    status: Mapped[InterviewStatus] = mapped_column(
        Enum(InterviewStatus, native_enum=False, length=24),
        default=InterviewStatus.SCHEDULED,
        nullable=False,
    )
    feedback_score: Mapped[Optional[int]] = mapped_column(Integer, nullable=True)
    feedback_notes: Mapped[Optional[str]] = mapped_column(Text, nullable=True)

    application: Mapped["CandidateApplication"] = relationship(back_populates="interviews")


class InquiryStatus(str, enum.Enum):
    """Triage status for public website enquiries."""

    NEW = "NEW"
    IN_PROGRESS = "IN_PROGRESS"
    RESOLVED = "RESOLVED"


class WebsiteInquiry(Base, UUIDPrimaryKeyMixin, TimestampMixin):
    """Employer/candidate enquiry submitted through the marketing website contact form."""

    __tablename__ = "website_inquiries"

    first_name: Mapped[str] = mapped_column(String(100), nullable=False)
    last_name: Mapped[str] = mapped_column(String(100), nullable=False)
    email: Mapped[str] = mapped_column(String(255), index=True, nullable=False)
    phone: Mapped[Optional[str]] = mapped_column(String(40), nullable=True)
    company: Mapped[Optional[str]] = mapped_column(String(180), nullable=True)
    enquiry_type: Mapped[str] = mapped_column(String(32), default="employer", nullable=False)
    service: Mapped[Optional[str]] = mapped_column(String(120), nullable=True)
    positions_count: Mapped[Optional[str]] = mapped_column(String(80), nullable=True)
    message: Mapped[str] = mapped_column(Text, nullable=False)
    status: Mapped[InquiryStatus] = mapped_column(
        Enum(InquiryStatus, native_enum=False, length=24),
        default=InquiryStatus.NEW,
        index=True,
        nullable=False,
    )


class OfferStatus(str, enum.Enum):
    """Lifecycle status of an employment offer letter."""

    DRAFT = "DRAFT"
    SENT = "SENT"
    ACCEPTED = "ACCEPTED"
    DECLINED = "DECLINED"


class OfferLetter(Base, UUIDPrimaryKeyMixin, TimestampMixin):
    """Generated employment offer letter linked to a candidate application."""

    __tablename__ = "offer_letters"

    application_id: Mapped[uuid.UUID] = mapped_column(
        Uuid(as_uuid=True),
        ForeignKey("candidate_applications.id", ondelete="CASCADE"),
        unique=True,
        index=True,
        nullable=False,
    )
    job_title: Mapped[str] = mapped_column(String(200), nullable=False)
    candidate_name: Mapped[str] = mapped_column(String(150), nullable=False)
    candidate_email: Mapped[str] = mapped_column(String(255), nullable=False)
    offered_ctc_annual: Mapped[float] = mapped_column(Float, nullable=False)
    joining_date: Mapped[date] = mapped_column(Date, nullable=False)
    work_mode: Mapped[str] = mapped_column(String(40), nullable=False)
    location: Mapped[str] = mapped_column(String(120), nullable=False)
    terms_notes: Mapped[Optional[str]] = mapped_column(Text, nullable=True)
    status: Mapped[OfferStatus] = mapped_column(
        Enum(OfferStatus, native_enum=False, length=24),
        default=OfferStatus.DRAFT,
        index=True,
        nullable=False,
    )
    issued_by_id: Mapped[Optional[uuid.UUID]] = mapped_column(
        Uuid(as_uuid=True),
        nullable=True,
    )

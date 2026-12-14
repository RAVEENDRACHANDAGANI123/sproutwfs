import uuid
from datetime import date, datetime
from typing import Dict, List, Optional

from pydantic import BaseModel, ConfigDict, EmailStr, Field

from app.modules.recruitment.models import (
    ApplicationStage,
    InquiryStatus,
    InterviewStatus,
    JobStatus,
    OfferStatus,
    WorkMode,
)


class JobCreate(BaseModel):
    """Payload to create a new job requisition."""

    code: Optional[str] = Field(default=None, max_length=40)
    title: str = Field(..., min_length=3, max_length=200)
    domain: str = Field(..., min_length=2, max_length=120)
    company_type: str = Field(default="Partner Organisation", max_length=150)
    location: str = Field(..., min_length=2, max_length=120)
    work_mode: WorkMode = WorkMode.HYBRID
    experience_range: str = Field(..., min_length=1, max_length=60)
    summary: str = Field(..., min_length=10)
    responsibilities: List[str] = Field(default_factory=list)
    requirements: List[str] = Field(default_factory=list)
    status: JobStatus = JobStatus.OPEN
    openings_count: int = Field(default=1, ge=1, le=500)
    apply_url: Optional[str] = Field(default=None, max_length=500)


class JobUpdate(BaseModel):
    """Partial update payload for an existing job requisition."""

    title: Optional[str] = Field(default=None, min_length=3, max_length=200)
    domain: Optional[str] = Field(default=None, min_length=2, max_length=120)
    company_type: Optional[str] = Field(default=None, max_length=150)
    location: Optional[str] = Field(default=None, min_length=2, max_length=120)
    work_mode: Optional[WorkMode] = None
    experience_range: Optional[str] = Field(default=None, min_length=1, max_length=60)
    summary: Optional[str] = Field(default=None, min_length=10)
    responsibilities: Optional[List[str]] = None
    requirements: Optional[List[str]] = None
    status: Optional[JobStatus] = None
    openings_count: Optional[int] = Field(default=None, ge=1, le=500)
    apply_url: Optional[str] = Field(default=None, max_length=500)


class JobResponse(BaseModel):
    """Job requisition representation returned by public and ATS endpoints."""

    model_config = ConfigDict(from_attributes=True)

    id: uuid.UUID
    code: str
    title: str
    domain: str
    company_type: str
    location: str
    work_mode: WorkMode
    experience_range: str
    summary: str
    responsibilities: List[str]
    requirements: List[str]
    status: JobStatus
    openings_count: int
    apply_url: Optional[str] = None
    created_at: datetime
    updated_at: datetime


class CandidateApplyRequest(BaseModel):
    """Public candidate job application payload."""

    full_name: str = Field(..., min_length=2, max_length=150)
    email: EmailStr
    phone: str = Field(..., min_length=7, max_length=40)
    current_city: str = Field(..., min_length=2, max_length=120)
    resume_url: Optional[str] = Field(default=None, max_length=500)
    resume_filename: Optional[str] = Field(default=None, max_length=255)
    cover_note: Optional[str] = Field(default=None, max_length=3000)


class ApplicationStageUpdate(BaseModel):
    """Recruiter/Hiring Manager payload to move an application stage."""

    stage: ApplicationStage
    recruiter_notes: Optional[str] = Field(default=None, max_length=3000)


class ApplicationResponse(BaseModel):
    """Candidate application record returned to authorized ATS roles or acknowledgement."""

    model_config = ConfigDict(from_attributes=True)

    id: uuid.UUID
    job_id: uuid.UUID
    full_name: str
    email: EmailStr
    phone: str
    current_city: str
    resume_url: Optional[str] = None
    resume_filename: Optional[str] = None
    cover_note: Optional[str] = None
    stage: ApplicationStage
    recruiter_notes: Optional[str] = None
    created_at: datetime
    updated_at: datetime


class InterviewCreate(BaseModel):
    """Payload to schedule an interview round."""

    round_name: str = Field(..., min_length=2, max_length=100)
    interviewer_name: str = Field(..., min_length=2, max_length=150)
    scheduled_at: datetime
    meeting_link: Optional[str] = Field(default=None, max_length=500)


class InterviewFeedbackUpdate(BaseModel):
    """Payload to record interview completion and evaluation score."""

    status: InterviewStatus
    feedback_score: Optional[int] = Field(default=None, ge=1, le=5)
    feedback_notes: Optional[str] = Field(default=None, max_length=3000)


class InterviewResponse(BaseModel):
    """Interview round representation."""

    model_config = ConfigDict(from_attributes=True)

    id: uuid.UUID
    application_id: uuid.UUID
    round_name: str
    interviewer_name: str
    scheduled_at: datetime
    meeting_link: Optional[str] = None
    status: InterviewStatus
    feedback_score: Optional[int] = None
    feedback_notes: Optional[str] = None
    created_at: datetime


class RecruitmentStatsResponse(BaseModel):
    """Summary metrics for the Recruitment ATS dashboard."""

    total_jobs: int
    open_jobs: int
    total_applications: int
    applications_by_stage: Dict[str, int]


class WebsiteInquiryCreate(BaseModel):
    """Public contact form submission payload."""

    first_name: str = Field(..., min_length=1, max_length=100)
    last_name: str = Field(..., min_length=1, max_length=100)
    email: EmailStr
    phone: Optional[str] = Field(default=None, max_length=40)
    company: Optional[str] = Field(default=None, max_length=180)
    enquiry_type: str = Field(default="employer", max_length=32)
    service: Optional[str] = Field(default=None, max_length=120)
    positions_count: Optional[str] = Field(default=None, max_length=80)
    message: str = Field(..., min_length=5, max_length=4000)


class WebsiteInquiryStatusUpdate(BaseModel):
    """ATS/HR triage update for an enquiry."""

    status: InquiryStatus


class WebsiteInquiryResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: uuid.UUID
    first_name: str
    last_name: str
    email: EmailStr
    phone: Optional[str] = None
    company: Optional[str] = None
    enquiry_type: str
    service: Optional[str] = None
    positions_count: Optional[str] = None
    message: str
    status: InquiryStatus
    created_at: datetime
    updated_at: datetime


class OfferCreate(BaseModel):
    """Payload to issue or update an employment offer letter for a candidate."""

    offered_ctc_annual: float = Field(..., gt=0)
    joining_date: date
    terms_notes: Optional[str] = Field(default=None, max_length=2000)
    status: OfferStatus = OfferStatus.SENT


class OfferStatusUpdate(BaseModel):
    """Update status on an issued offer letter."""

    status: OfferStatus


class OfferResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: uuid.UUID
    application_id: uuid.UUID
    job_title: str
    candidate_name: str
    candidate_email: EmailStr
    offered_ctc_annual: float
    joining_date: date
    work_mode: str
    location: str
    terms_notes: Optional[str] = None
    status: OfferStatus
    created_at: datetime
    updated_at: datetime

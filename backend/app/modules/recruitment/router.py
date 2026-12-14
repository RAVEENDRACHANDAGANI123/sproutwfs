import uuid
from typing import List, Optional

from fastapi import APIRouter, Depends, File, Query, UploadFile, status
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.database import get_db
from app.modules.auth.models import User, UserRole
from app.modules.auth.service import require_roles
from app.modules.recruitment.models import ApplicationStage, JobStatus, WorkMode
from app.modules.recruitment.schemas import (
    ApplicationResponse,
    ApplicationStageUpdate,
    CandidateApplyRequest,
    InterviewCreate,
    InterviewFeedbackUpdate,
    InterviewResponse,
    JobCreate,
    JobResponse,
    JobUpdate,
    OfferCreate,
    OfferResponse,
    OfferStatusUpdate,
    RecruitmentStatsResponse,
    WebsiteInquiryCreate,
    WebsiteInquiryResponse,
    WebsiteInquiryStatusUpdate,
)
from app.modules.recruitment.service import RecruitmentService

router = APIRouter()

ATS_STAFF_ROLES = (
    UserRole.SUPER_ADMIN,
    UserRole.HR_MANAGER,
    UserRole.RECRUITER,
    UserRole.HIRING_MANAGER,
)
ATS_EDITOR_ROLES = (UserRole.SUPER_ADMIN, UserRole.HR_MANAGER, UserRole.RECRUITER)


# ===== PUBLIC ENDPOINTS (JOB BOARD & CANDIDATE APPLICATIONS) =====


@router.get("/public/jobs", response_model=List[JobResponse])
async def list_public_jobs(
    domain: Optional[str] = Query(default=None),
    location: Optional[str] = Query(default=None),
    work_mode: Optional[WorkMode] = Query(default=None),
    search: Optional[str] = Query(default=None),
    db: AsyncSession = Depends(get_db),
):
    """List currently OPEN job requisitions for public website visitors."""
    return await RecruitmentService.list_jobs(
        db,
        public_only=True,
        domain=domain,
        location=location,
        work_mode=work_mode,
        search=search,
    )


@router.get("/public/jobs/{job_id}", response_model=JobResponse)
async def get_public_job(job_id: uuid.UUID, db: AsyncSession = Depends(get_db)):
    """Fetch details for a single OPEN job requisition."""
    return await RecruitmentService.get_job(db, job_id, public_only=True)


@router.post(
    "/public/jobs/{job_id}/apply",
    response_model=ApplicationResponse,
    status_code=status.HTTP_201_CREATED,
)
async def apply_to_job(
    job_id: uuid.UUID,
    payload: CandidateApplyRequest,
    db: AsyncSession = Depends(get_db),
):
    """Submit a candidate application for an OPEN job requisition."""
    return await RecruitmentService.submit_application(db, job_id, payload)


# ===== AUTHENTICATED ATS ENDPOINTS =====


@router.get(
    "/stats",
    response_model=RecruitmentStatsResponse,
    dependencies=[Depends(require_roles(*ATS_STAFF_ROLES))],
)
async def get_recruitment_stats(db: AsyncSession = Depends(get_db)):
    """Return job and candidate funnel metrics for the ATS dashboard."""
    return await RecruitmentService.get_stats(db)


@router.get(
    "/jobs",
    response_model=List[JobResponse],
    dependencies=[Depends(require_roles(*ATS_STAFF_ROLES))],
)
async def list_all_jobs(
    status_filter: Optional[JobStatus] = Query(default=None, alias="status"),
    domain: Optional[str] = Query(default=None),
    search: Optional[str] = Query(default=None),
    db: AsyncSession = Depends(get_db),
):
    """List all job requisitions across statuses for authorized ATS staff."""
    return await RecruitmentService.list_jobs(
        db,
        public_only=False,
        status_filter=status_filter,
        domain=domain,
        search=search,
    )


@router.post(
    "/jobs",
    response_model=JobResponse,
    status_code=status.HTTP_201_CREATED,
)
async def create_job(
    payload: JobCreate,
    current_user: User = Depends(require_roles(*ATS_EDITOR_ROLES)),
    db: AsyncSession = Depends(get_db),
):
    """Create a new job requisition."""
    return await RecruitmentService.create_job(db, payload, current_user.id)


@router.patch(
    "/jobs/{job_id}",
    response_model=JobResponse,
    dependencies=[Depends(require_roles(*ATS_EDITOR_ROLES))],
)
async def update_job(
    job_id: uuid.UUID,
    payload: JobUpdate,
    db: AsyncSession = Depends(get_db),
):
    """Update a job requisition's fields or status (OPEN/PAUSED/CLOSED)."""
    return await RecruitmentService.update_job(db, job_id, payload)


@router.get(
    "/applications",
    response_model=List[ApplicationResponse],
    dependencies=[Depends(require_roles(*ATS_STAFF_ROLES))],
)
async def list_applications(
    job_id: Optional[uuid.UUID] = Query(default=None),
    stage: Optional[ApplicationStage] = Query(default=None),
    db: AsyncSession = Depends(get_db),
):
    """List candidate applications filtered optionally by job or pipeline stage."""
    return await RecruitmentService.list_applications(db, job_id=job_id, stage=stage)


@router.patch(
    "/applications/{application_id}/stage",
    response_model=ApplicationResponse,
    dependencies=[Depends(require_roles(*ATS_STAFF_ROLES))],
)
async def update_application_stage(
    application_id: uuid.UUID,
    payload: ApplicationStageUpdate,
    db: AsyncSession = Depends(get_db),
):
    """Move a candidate application to another ATS stage and update notes."""
    return await RecruitmentService.update_application_stage(db, application_id, payload)


@router.post(
    "/applications/{application_id}/interviews",
    response_model=InterviewResponse,
    status_code=status.HTTP_201_CREATED,
    dependencies=[Depends(require_roles(*ATS_STAFF_ROLES))],
)
async def schedule_interview(
    application_id: uuid.UUID,
    payload: InterviewCreate,
    db: AsyncSession = Depends(get_db),
):
    """Schedule an interview round for a candidate application."""
    return await RecruitmentService.schedule_interview(db, application_id, payload)


@router.get(
    "/applications/{application_id}/interviews",
    response_model=List[InterviewResponse],
    dependencies=[Depends(require_roles(*ATS_STAFF_ROLES))],
)
async def list_interviews(
    application_id: uuid.UUID,
    db: AsyncSession = Depends(get_db),
):
    """List scheduled interview rounds for a candidate application."""
    return await RecruitmentService.list_interviews(db, application_id)


@router.patch(
    "/interviews/{interview_id}",
    response_model=InterviewResponse,
    dependencies=[Depends(require_roles(*ATS_STAFF_ROLES))],
)
async def update_interview_feedback(
    interview_id: uuid.UUID,
    payload: InterviewFeedbackUpdate,
    db: AsyncSession = Depends(get_db),
):
    """Record interview status, feedback score, and evaluation notes."""
    return await RecruitmentService.update_interview_feedback(db, interview_id, payload)


@router.post(
    "/public/applications/{application_id}/resume",
    response_model=ApplicationResponse,
)
async def upload_candidate_resume(
    application_id: uuid.UUID,
    file: UploadFile = File(...),
    db: AsyncSession = Depends(get_db),
):
    """Validate and attach a PDF/DOC/DOCX resume (<= 5 MB) to an application."""
    content = await file.read()
    return await RecruitmentService.attach_resume(
        db,
        application_id,
        filename=file.filename or "",
        content=content,
    )


@router.post(
    "/public/inquiries",
    response_model=WebsiteInquiryResponse,
    status_code=status.HTTP_201_CREATED,
)
async def submit_website_inquiry(
    payload: WebsiteInquiryCreate,
    db: AsyncSession = Depends(get_db),
):
    """Persist a public client/candidate enquiry submitted via the website."""
    return await RecruitmentService.create_inquiry(db, payload)


@router.get(
    "/inquiries",
    response_model=List[WebsiteInquiryResponse],
    dependencies=[Depends(require_roles(*ATS_STAFF_ROLES))],
)
async def list_website_inquiries(db: AsyncSession = Depends(get_db)):
    """List website enquiries for authorized HR/Recruiter/Admin users."""
    return await RecruitmentService.list_inquiries(db)


@router.patch(
    "/inquiries/{inquiry_id}",
    response_model=WebsiteInquiryResponse,
    dependencies=[Depends(require_roles(*ATS_STAFF_ROLES))],
)
async def update_inquiry_status(
    inquiry_id: uuid.UUID,
    payload: WebsiteInquiryStatusUpdate,
    db: AsyncSession = Depends(get_db),
):
    """Update triage status on a website enquiry."""
    return await RecruitmentService.update_inquiry_status(db, inquiry_id, payload)


@router.get(
    "/offers",
    response_model=List[OfferResponse],
    dependencies=[Depends(require_roles(*ATS_STAFF_ROLES))],
)
async def list_offers(db: AsyncSession = Depends(get_db)):
    """List issued employment offer letters."""
    return await RecruitmentService.list_offers(db)


@router.post(
    "/applications/{application_id}/offer",
    response_model=OfferResponse,
    status_code=status.HTTP_201_CREATED,
)
async def upsert_offer(
    application_id: uuid.UUID,
    payload: OfferCreate,
    current_user: User = Depends(require_roles(*ATS_EDITOR_ROLES)),
    db: AsyncSession = Depends(get_db),
):
    """Generate or update an offer letter and transition candidate to OFFER."""
    return await RecruitmentService.upsert_offer(db, application_id, payload, current_user.id)


@router.patch(
    "/offers/{offer_id}",
    response_model=OfferResponse,
    dependencies=[Depends(require_roles(*ATS_EDITOR_ROLES))],
)
async def update_offer_status(
    offer_id: uuid.UUID,
    payload: OfferStatusUpdate,
    db: AsyncSession = Depends(get_db),
):
    """Update offer acceptance status (ACCEPTED moves candidate stage to HIRED)."""
    return await RecruitmentService.update_offer_status(db, offer_id, payload)

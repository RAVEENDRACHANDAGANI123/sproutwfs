import uuid
from pathlib import Path
from typing import Dict, List, Optional

from sqlalchemy import func, or_, select
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.exceptions import ConflictException, ResourceNotFoundException, SproutBaseException
from app.modules.recruitment.models import (
    ApplicationStage,
    CandidateApplication,
    InterviewSchedule,
    JobRequisition,
    JobStatus,
    OfferLetter,
    OfferStatus,
    WebsiteInquiry,
    WorkMode,
)
from app.modules.recruitment.schemas import (
    ApplicationStageUpdate,
    CandidateApplyRequest,
    InterviewCreate,
    InterviewFeedbackUpdate,
    JobCreate,
    JobUpdate,
    OfferCreate,
    OfferStatusUpdate,
    RecruitmentStatsResponse,
    WebsiteInquiryCreate,
    WebsiteInquiryStatusUpdate,
)

ALLOWED_RESUME_EXTENSIONS = {".pdf", ".doc", ".docx"}
MAX_RESUME_BYTES = 5 * 1024 * 1024
UPLOAD_DIR = Path(__file__).resolve().parents[3] / "uploads" / "resumes"


class RecruitmentService:
    """Domain service encapsulating job requisitions, applications, and interviews."""

    @staticmethod
    async def list_jobs(
        db: AsyncSession,
        *,
        public_only: bool = False,
        status_filter: Optional[JobStatus] = None,
        domain: Optional[str] = None,
        location: Optional[str] = None,
        work_mode: Optional[WorkMode] = None,
        search: Optional[str] = None,
    ) -> List[JobRequisition]:
        stmt = select(JobRequisition)

        if public_only:
            stmt = stmt.where(JobRequisition.status == JobStatus.OPEN)
        elif status_filter:
            stmt = stmt.where(JobRequisition.status == status_filter)

        if domain:
            stmt = stmt.where(JobRequisition.domain.ilike(f"%{domain.strip()}%"))
        if location:
            stmt = stmt.where(JobRequisition.location.ilike(f"%{location.strip()}%"))
        if work_mode:
            stmt = stmt.where(JobRequisition.work_mode == work_mode)
        if search:
            q = f"%{search.strip()}%"
            stmt = stmt.where(
                or_(
                    JobRequisition.title.ilike(q),
                    JobRequisition.domain.ilike(q),
                    JobRequisition.location.ilike(q),
                    JobRequisition.summary.ilike(q),
                )
            )

        stmt = stmt.order_by(JobRequisition.created_at.desc())
        result = await db.execute(stmt)
        return list(result.scalars().all())

    @staticmethod
    async def get_job(
        db: AsyncSession,
        job_id: uuid.UUID,
        *,
        public_only: bool = False,
    ) -> JobRequisition:
        stmt = select(JobRequisition).where(JobRequisition.id == job_id)
        if public_only:
            stmt = stmt.where(JobRequisition.status == JobStatus.OPEN)
        result = await db.execute(stmt)
        job = result.scalar_one_or_none()
        if not job:
            raise ResourceNotFoundException("JobRequisition", str(job_id))
        return job

    @staticmethod
    async def create_job(
        db: AsyncSession,
        payload: JobCreate,
        created_by_id: uuid.UUID,
    ) -> JobRequisition:
        code = (payload.code or f"JOB-{uuid.uuid4().hex[:6].upper()}").strip()
        existing = await db.execute(select(JobRequisition).where(JobRequisition.code == code))
        if existing.scalar_one_or_none():
            raise ConflictException(
                detail=f"Job requisition code '{code}' already exists.",
                code="JOB_CODE_CONFLICT",
            )

        job = JobRequisition(
            code=code,
            title=payload.title.strip(),
            domain=payload.domain.strip(),
            company_type=payload.company_type.strip(),
            location=payload.location.strip(),
            work_mode=payload.work_mode,
            experience_range=payload.experience_range.strip(),
            summary=payload.summary.strip(),
            responsibilities=payload.responsibilities,
            requirements=payload.requirements,
            status=payload.status,
            openings_count=payload.openings_count,
            apply_url=payload.apply_url,
            created_by_id=created_by_id,
        )
        db.add(job)
        await db.flush()
        await db.refresh(job)
        return job

    @staticmethod
    async def update_job(
        db: AsyncSession,
        job_id: uuid.UUID,
        payload: JobUpdate,
    ) -> JobRequisition:
        job = await RecruitmentService.get_job(db, job_id, public_only=False)
        updates = payload.model_dump(exclude_unset=True)
        for field, value in updates.items():
            setattr(job, field, value)
        await db.flush()
        await db.refresh(job)
        return job

    @staticmethod
    async def submit_application(
        db: AsyncSession,
        job_id: uuid.UUID,
        payload: CandidateApplyRequest,
    ) -> CandidateApplication:
        job = await RecruitmentService.get_job(db, job_id, public_only=False)
        if job.status != JobStatus.OPEN:
            raise SproutBaseException(
                detail="Applications are only accepted for OPEN job requisitions.",
                code="JOB_NOT_ACCEPTING_APPLICATIONS",
            )

        normalized_email = payload.email.lower().strip()
        dup_check = await db.execute(
            select(CandidateApplication).where(
                CandidateApplication.job_id == job_id,
                CandidateApplication.email == normalized_email,
            )
        )
        if dup_check.scalar_one_or_none():
            raise ConflictException(
                detail=f"An application for '{normalized_email}' already exists on this job.",
                code="DUPLICATE_APPLICATION",
            )

        application = CandidateApplication(
            job_id=job_id,
            full_name=payload.full_name.strip(),
            email=normalized_email,
            phone=payload.phone.strip(),
            current_city=payload.current_city.strip(),
            resume_url=payload.resume_url,
            resume_filename=payload.resume_filename,
            cover_note=payload.cover_note,
            stage=ApplicationStage.APPLIED,
        )
        db.add(application)
        await db.flush()
        await db.refresh(application)
        return application

    @staticmethod
    async def list_applications(
        db: AsyncSession,
        *,
        job_id: Optional[uuid.UUID] = None,
        stage: Optional[ApplicationStage] = None,
    ) -> List[CandidateApplication]:
        stmt = select(CandidateApplication)
        if job_id:
            stmt = stmt.where(CandidateApplication.job_id == job_id)
        if stage:
            stmt = stmt.where(CandidateApplication.stage == stage)
        stmt = stmt.order_by(CandidateApplication.created_at.desc())
        result = await db.execute(stmt)
        return list(result.scalars().all())

    @staticmethod
    async def update_application_stage(
        db: AsyncSession,
        application_id: uuid.UUID,
        payload: ApplicationStageUpdate,
    ) -> CandidateApplication:
        result = await db.execute(
            select(CandidateApplication).where(CandidateApplication.id == application_id)
        )
        application = result.scalar_one_or_none()
        if not application:
            raise ResourceNotFoundException("CandidateApplication", str(application_id))

        application.stage = payload.stage
        if payload.recruiter_notes is not None:
            application.recruiter_notes = payload.recruiter_notes
        await db.flush()
        await db.refresh(application)
        return application

    @staticmethod
    async def schedule_interview(
        db: AsyncSession,
        application_id: uuid.UUID,
        payload: InterviewCreate,
    ) -> InterviewSchedule:
        result = await db.execute(
            select(CandidateApplication).where(CandidateApplication.id == application_id)
        )
        application = result.scalar_one_or_none()
        if not application:
            raise ResourceNotFoundException("CandidateApplication", str(application_id))

        interview = InterviewSchedule(
            application_id=application_id,
            round_name=payload.round_name.strip(),
            interviewer_name=payload.interviewer_name.strip(),
            scheduled_at=payload.scheduled_at,
            meeting_link=payload.meeting_link,
        )
        db.add(interview)
        if application.stage in (ApplicationStage.APPLIED, ApplicationStage.SCREENED):
            application.stage = ApplicationStage.INTERVIEW
        await db.flush()
        await db.refresh(interview)
        return interview

    @staticmethod
    async def list_interviews(
        db: AsyncSession,
        application_id: uuid.UUID,
    ) -> List[InterviewSchedule]:
        result = await db.execute(
            select(InterviewSchedule)
            .where(InterviewSchedule.application_id == application_id)
            .order_by(InterviewSchedule.scheduled_at.asc())
        )
        return list(result.scalars().all())

    @staticmethod
    async def update_interview_feedback(
        db: AsyncSession,
        interview_id: uuid.UUID,
        payload: InterviewFeedbackUpdate,
    ) -> InterviewSchedule:
        result = await db.execute(
            select(InterviewSchedule).where(InterviewSchedule.id == interview_id)
        )
        interview = result.scalar_one_or_none()
        if not interview:
            raise ResourceNotFoundException("InterviewSchedule", str(interview_id))

        interview.status = payload.status
        if payload.feedback_score is not None:
            interview.feedback_score = payload.feedback_score
        if payload.feedback_notes is not None:
            interview.feedback_notes = payload.feedback_notes
        await db.flush()
        await db.refresh(interview)
        return interview

    @staticmethod
    async def get_stats(db: AsyncSession) -> RecruitmentStatsResponse:
        total_jobs = await db.scalar(select(func.count(JobRequisition.id))) or 0
        open_jobs = (
            await db.scalar(
                select(func.count(JobRequisition.id)).where(
                    JobRequisition.status == JobStatus.OPEN
                )
            )
            or 0
        )
        total_applications = await db.scalar(select(func.count(CandidateApplication.id))) or 0

        stage_rows = await db.execute(
            select(CandidateApplication.stage, func.count(CandidateApplication.id)).group_by(
                CandidateApplication.stage
            )
        )
        stage_counts: Dict[str, int] = {stage.value: 0 for stage in ApplicationStage}
        for stage_val, count in stage_rows.all():
            stage_counts[stage_val.value] = int(count)

        return RecruitmentStatsResponse(
            total_jobs=int(total_jobs),
            open_jobs=int(open_jobs),
            total_applications=int(total_applications),
            applications_by_stage=stage_counts,
        )

    @staticmethod
    async def attach_resume(
        db: AsyncSession,
        application_id: uuid.UUID,
        *,
        filename: str,
        content: bytes,
    ) -> CandidateApplication:
        ext = Path(filename or "").suffix.lower()
        if ext not in ALLOWED_RESUME_EXTENSIONS:
            raise SproutBaseException(
                detail="Only .pdf, .doc, and .docx resume files are accepted.",
                code="INVALID_RESUME_TYPE",
            )
        if len(content) == 0 or len(content) > MAX_RESUME_BYTES:
            raise SproutBaseException(
                detail="Resume file must be non-empty and at most 5 MB.",
                code="INVALID_RESUME_SIZE",
            )

        res = await db.execute(
            select(CandidateApplication).where(CandidateApplication.id == application_id)
        )
        application = res.scalar_one_or_none()
        if not application:
            raise ResourceNotFoundException("CandidateApplication", str(application_id))

        UPLOAD_DIR.mkdir(parents=True, exist_ok=True)
        safe_name = f"{application_id}{ext}"
        (UPLOAD_DIR / safe_name).write_bytes(content)

        application.resume_filename = Path(filename).name
        await db.flush()
        await db.refresh(application)
        return application

    @staticmethod
    async def create_inquiry(
        db: AsyncSession,
        payload: WebsiteInquiryCreate,
    ) -> WebsiteInquiry:
        inquiry = WebsiteInquiry(
            first_name=payload.first_name.strip(),
            last_name=payload.last_name.strip(),
            email=payload.email.lower().strip(),
            phone=payload.phone.strip() if payload.phone else None,
            company=payload.company.strip() if payload.company else None,
            enquiry_type=payload.enquiry_type.strip(),
            service=payload.service.strip() if payload.service else None,
            positions_count=payload.positions_count.strip() if payload.positions_count else None,
            message=payload.message.strip(),
        )
        db.add(inquiry)
        await db.flush()
        await db.refresh(inquiry)
        return inquiry

    @staticmethod
    async def list_inquiries(db: AsyncSession) -> List[WebsiteInquiry]:
        res = await db.execute(select(WebsiteInquiry).order_by(WebsiteInquiry.created_at.desc()))
        return list(res.scalars().all())

    @staticmethod
    async def update_inquiry_status(
        db: AsyncSession,
        inquiry_id: uuid.UUID,
        payload: WebsiteInquiryStatusUpdate,
    ) -> WebsiteInquiry:
        res = await db.execute(select(WebsiteInquiry).where(WebsiteInquiry.id == inquiry_id))
        inquiry = res.scalar_one_or_none()
        if not inquiry:
            raise ResourceNotFoundException("WebsiteInquiry", str(inquiry_id))
        inquiry.status = payload.status
        await db.flush()
        await db.refresh(inquiry)
        return inquiry

    @staticmethod
    async def upsert_offer(
        db: AsyncSession,
        application_id: uuid.UUID,
        payload: OfferCreate,
        issued_by_id: uuid.UUID,
    ) -> OfferLetter:
        app_res = await db.execute(
            select(CandidateApplication).where(CandidateApplication.id == application_id)
        )
        application = app_res.scalar_one_or_none()
        if not application:
            raise ResourceNotFoundException("CandidateApplication", str(application_id))

        job = await RecruitmentService.get_job(db, application.job_id, public_only=False)

        offer_res = await db.execute(
            select(OfferLetter).where(OfferLetter.application_id == application_id)
        )
        offer = offer_res.scalar_one_or_none()
        if not offer:
            offer = OfferLetter(
                application_id=application_id,
                job_title=job.title,
                candidate_name=application.full_name,
                candidate_email=application.email,
                offered_ctc_annual=payload.offered_ctc_annual,
                joining_date=payload.joining_date,
                work_mode=job.work_mode.value,
                location=job.location,
                terms_notes=payload.terms_notes,
                status=payload.status,
                issued_by_id=issued_by_id,
            )
            db.add(offer)
        else:
            offer.offered_ctc_annual = payload.offered_ctc_annual
            offer.joining_date = payload.joining_date
            offer.terms_notes = payload.terms_notes
            offer.status = payload.status
            offer.issued_by_id = issued_by_id

        if payload.status == OfferStatus.ACCEPTED:
            application.stage = ApplicationStage.HIRED
        elif application.stage not in (ApplicationStage.HIRED, ApplicationStage.REJECTED):
            application.stage = ApplicationStage.OFFER

        await db.flush()
        await db.refresh(offer)
        return offer

    @staticmethod
    async def list_offers(db: AsyncSession) -> List[OfferLetter]:
        res = await db.execute(select(OfferLetter).order_by(OfferLetter.created_at.desc()))
        return list(res.scalars().all())

    @staticmethod
    async def update_offer_status(
        db: AsyncSession,
        offer_id: uuid.UUID,
        payload: OfferStatusUpdate,
    ) -> OfferLetter:
        res = await db.execute(select(OfferLetter).where(OfferLetter.id == offer_id))
        offer = res.scalar_one_or_none()
        if not offer:
            raise ResourceNotFoundException("OfferLetter", str(offer_id))

        offer.status = payload.status
        app_res = await db.execute(
            select(CandidateApplication).where(CandidateApplication.id == offer.application_id)
        )
        application = app_res.scalar_one_or_none()
        if application:
            if payload.status == OfferStatus.ACCEPTED:
                application.stage = ApplicationStage.HIRED
            elif payload.status == OfferStatus.DECLINED:
                application.stage = ApplicationStage.REJECTED

        await db.flush()
        await db.refresh(offer)
        return offer

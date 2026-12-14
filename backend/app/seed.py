"""Idempotent development seed script using strictly synthetic placeholder data."""

import asyncio

from sqlalchemy import select

from app.core.database import AsyncSessionLocal
from app.core.security import get_password_hash
from app.modules.auth.models import User, UserRole
from app.modules.recruitment.models import (
    ApplicationStage,
    CandidateApplication,
    JobRequisition,
    JobStatus,
    WorkMode,
)

SYNTHETIC_USERS = [
    ("admin@example.com", "Dev Super Admin", UserRole.SUPER_ADMIN, "DevAdmin!2026"),
    ("hr@example.com", "Dev HR Manager", UserRole.HR_MANAGER, "DevHR!2026"),
    ("recruiter@example.com", "Dev Recruiter", UserRole.RECRUITER, "DevRecruit!2026"),
]

SYNTHETIC_JOBS = [
    {
        "code": "SPROUT-ENG-001",
        "title": "Cloud Automation Architect",
        "domain": "Software & Technology",
        "company_type": "Enterprise SaaS Partner",
        "location": "Hyderabad",
        "work_mode": WorkMode.WORK_FROM_OFFICE,
        "experience_range": "8-12 yrs",
        "summary": "Architect scalable cloud automation pipelines and multi-region infrastructure.",
        "responsibilities": [
            "Design infrastructure-as-code workflows using Terraform and Kubernetes.",
            "Guide platform engineering teams on reliability and security baselines.",
        ],
        "requirements": [
            "8+ years in enterprise cloud engineering.",
            "Deep AWS/Azure networking and automation expertise.",
        ],
        "status": JobStatus.OPEN,
        "openings_count": 2,
    },
    {
        "code": "SPROUT-DEV-002",
        "title": "Senior Python & FastAPI Engineer",
        "domain": "Software & Technology",
        "company_type": "HR Technology Platform",
        "location": "Pune, Maharashtra",
        "work_mode": WorkMode.HYBRID,
        "experience_range": "4-7 yrs",
        "summary": "Build modular backend services and workflow APIs in Python 3.12 and FastAPI.",
        "responsibilities": [
            "Develop async SQLAlchemy 2.0 services and PostgreSQL migrations.",
            "Maintain high unit/integration test coverage with pytest.",
        ],
        "requirements": [
            "4+ years of production Python backend experience.",
            "Experience with PostgreSQL, Pydantic v2, and REST API design.",
        ],
        "status": JobStatus.OPEN,
        "openings_count": 1,
    },
    {
        "code": "SPROUT-OPS-003",
        "title": "MIS & Workforce Analytics Executive",
        "domain": "Data & Analytics",
        "company_type": "Client Operations Partner",
        "location": "Remote",
        "work_mode": WorkMode.REMOTE,
        "experience_range": "1-3 yrs",
        "summary": "Maintain hiring funnel metrics, operational trackers, and weekly client MIS.",
        "responsibilities": [
            "Compile recruitment SLA dashboards and pipeline status reports.",
            "Audit data quality across candidate and requisition trackers.",
        ],
        "requirements": [
            "1–3 years in MIS reporting or HR analytics.",
            "Strong spreadsheet and SQL fundamentals.",
        ],
        "status": JobStatus.OPEN,
        "openings_count": 1,
    },
]


async def seed_database() -> None:
    """Populate synthetic dev users and sample job requisitions idempotently."""
    async with AsyncSessionLocal() as session:
        admin_id = None
        for email, full_name, role, raw_password in SYNTHETIC_USERS:
            res = await session.execute(select(User).where(User.email == email))
            user = res.scalar_one_or_none()
            if not user:
                user = User(
                    email=email,
                    full_name=full_name,
                    hashed_password=get_password_hash(raw_password),
                    role=role,
                    is_active=True,
                )
                session.add(user)
                await session.flush()
            if role == UserRole.SUPER_ADMIN:
                admin_id = user.id

        first_job_id = None
        for job_data in SYNTHETIC_JOBS:
            res = await session.execute(
                select(JobRequisition).where(JobRequisition.code == job_data["code"])
            )
            job = res.scalar_one_or_none()
            if not job:
                job = JobRequisition(**job_data, created_by_id=admin_id)
                session.add(job)
                await session.flush()
            if first_job_id is None:
                first_job_id = job.id

        if first_job_id:
            app_email = "sample.candidate@example.com"
            res = await session.execute(
                select(CandidateApplication).where(
                    CandidateApplication.job_id == first_job_id,
                    CandidateApplication.email == app_email,
                )
            )
            if not res.scalar_one_or_none():
                session.add(
                    CandidateApplication(
                        job_id=first_job_id,
                        full_name="Aarav Sample",
                        email=app_email,
                        phone="+91-90000-00001",
                        current_city="Hyderabad",
                        resume_url="https://example.com/resumes/aarav-sample.pdf",
                        cover_note="Synthetic sample applicant for local ATS development.",
                        stage=ApplicationStage.SCREENED,
                    )
                )

        await session.commit()
        print("Synthetic development seed completed.")


if __name__ == "__main__":
    asyncio.run(seed_database())

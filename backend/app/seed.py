"""Idempotent development seed script using strictly synthetic placeholder data."""

import asyncio
from datetime import date

from sqlalchemy import select

from app.core.database import AsyncSessionLocal
from app.core.security import get_password_hash
from app.modules.auth.models import User, UserRole
from app.modules.employees.models import Department, Employee, EmploymentType
from app.modules.leave.models import LeaveRequest, LeaveType
from app.modules.onboarding.service import OnboardingService
from app.modules.payroll.models import SalaryStructure
from app.modules.payroll.schemas import PayrollRunCreate, SalaryStructureUpsert
from app.modules.payroll.service import PayrollService
from app.modules.performance.models import PerformanceReview, ReviewStatus
from app.modules.recruitment.models import (
    ApplicationStage,
    CandidateApplication,
    JobRequisition,
    JobStatus,
    WebsiteInquiry,
    WorkMode,
)

SYNTHETIC_USERS = [
    ("admin@example.com", "Dev Super Admin", UserRole.SUPER_ADMIN, "DevAdmin!2026"),
    ("hr@example.com", "Dev HR Manager", UserRole.HR_MANAGER, "DevHR!2026"),
    ("recruiter@example.com", "Dev Recruiter", UserRole.RECRUITER, "DevRecruit!2026"),
    ("employee@example.com", "Ananya Sample", UserRole.EMPLOYEE, "DevEmployee!2026"),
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
    """Populate synthetic dev users, jobs, employees, leave, payroll, and enquiries idempotently."""
    async with AsyncSessionLocal() as session:
        admin_id = None
        employee_user_id = None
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
            if email == "employee@example.com":
                employee_user_id = user.id

        # Departments
        dept_map = {}
        for code, name, desc in [
            ("ENG", "Engineering", "Platform and software delivery"),
            ("TA", "Talent Acquisition", "Client recruitment and sourcing"),
            ("HR", "People Operations", "HR consulting, payroll, and compliance"),
        ]:
            d_res = await session.execute(select(Department).where(Department.code == code))
            dept = d_res.scalar_one_or_none()
            if not dept:
                dept = Department(code=code, name=name, description=desc)
                session.add(dept)
                await session.flush()
            dept_map[code] = dept.id

        # Employees
        sample_emp = None
        for emp_code, first_name, last_name, email, dept_code, designation, linked_user in [
            ("EMP-001", "Ananya", "Sample", "ananya.sample@example.com", "TA", "Lead Talent Partner", employee_user_id),
            ("EMP-002", "Rohan", "Sample", "rohan.sample@example.com", "ENG", "Senior Backend Engineer", None),
        ]:
            e_res = await session.execute(select(Employee).where(Employee.employee_code == emp_code))
            emp = e_res.scalar_one_or_none()
            if not emp:
                emp = Employee(
                    employee_code=emp_code,
                    user_id=linked_user,
                    department_id=dept_map[dept_code],
                    first_name=first_name,
                    last_name=last_name,
                    work_email=email,
                    phone="+91-90000-00010",
                    designation=designation,
                    employment_type=EmploymentType.FULL_TIME,
                    work_mode="Hybrid",
                    location="Pune, Maharashtra",
                    joining_date=date(2026, 6, 1),
                )
                session.add(emp)
                await session.flush()
            if sample_emp is None:
                sample_emp = emp

        if sample_emp:
            l_res = await session.execute(
                select(LeaveRequest).where(LeaveRequest.employee_id == sample_emp.id)
            )
            if not l_res.scalar_one_or_none():
                session.add(
                    LeaveRequest(
                        employee_id=sample_emp.id,
                        leave_type=LeaveType.CASUAL,
                        start_date=date(2026, 12, 24),
                        end_date=date(2026, 12, 25),
                        days_count=2,
                        reason="Year-end personal leave (synthetic sample)",
                    )
                )

            s_res = await session.execute(
                select(SalaryStructure).where(SalaryStructure.employee_id == sample_emp.id)
            )
            if not s_res.scalar_one_or_none():
                await PayrollService.upsert_salary_structure(
                    session,
                    SalaryStructureUpsert(
                        employee_id=sample_emp.id,
                        basic_salary=40000.0,
                        hra=16000.0,
                        special_allowance=14000.0,
                        pf_enabled=True,
                        esi_enabled=False,
                        professional_tax=200.0,
                        tds_monthly=2500.0,
                    ),
                )
                await PayrollService.generate_payroll_run(
                    session,
                    PayrollRunCreate(employee_id=sample_emp.id, pay_month="2026-12"),
                )

            await OnboardingService.generate_default_checklist(session, sample_emp.id)

            rev_res = await session.execute(
                select(PerformanceReview).where(PerformanceReview.employee_id == sample_emp.id)
            )
            if not rev_res.scalar_one_or_none():
                session.add(
                    PerformanceReview(
                        employee_id=sample_emp.id,
                        review_cycle="2026-Q4",
                        reviewer_name="Dev HR Manager",
                        rating=5,
                        goals_summary="Built scalable technical hiring pipelines across Pan-India requisitions.",
                        strengths="Strong stakeholder alignment and fast shortlist turnaround.",
                        areas_for_growth="Mentor junior recruiters on structured interviewing.",
                        status=ReviewStatus.SHARED,
                    )
                )

        # Jobs & Applications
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

        inq_res = await session.execute(
            select(WebsiteInquiry).where(WebsiteInquiry.email == "client.sample@example.com")
        )
        if not inq_res.scalar_one_or_none():
            session.add(
                WebsiteInquiry(
                    first_name="Meera",
                    last_name="Sample",
                    email="client.sample@example.com",
                    phone="+91-90000-00099",
                    company="Sample Tech Pvt Ltd",
                    enquiry_type="employer",
                    service="Talent Acquisition",
                    positions_count="3 roles",
                    message="Looking for assistance hiring backend Python developers (synthetic sample).",
                )
            )

        await session.commit()
        print("Synthetic development seed completed.")


if __name__ == "__main__":
    asyncio.run(seed_database())

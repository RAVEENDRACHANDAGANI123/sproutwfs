from datetime import datetime, timedelta, timezone

from httpx import AsyncClient
from sqlalchemy.ext.asyncio import AsyncSession

from app.modules.auth.models import UserRole
from tests.conftest import create_user_with_role


async def test_full_ats_requisition_application_and_interview_flow(
    client: AsyncClient,
    db_session: AsyncSession,
):
    await create_user_with_role(
        db_session,
        email="recruiter@example.com",
        full_name="Lead Recruiter",
        role=UserRole.RECRUITER,
    )
    await create_user_with_role(
        db_session,
        email="employee@example.com",
        full_name="Standard Employee",
        role=UserRole.EMPLOYEE,
    )

    rec_login = await client.post(
        "/api/v1/auth/login",
        json={"email": "recruiter@example.com", "password": "TestPass!2026"},
    )
    rec_headers = {"Authorization": f"Bearer {rec_login.json()['access_token']}"}

    emp_login = await client.post(
        "/api/v1/auth/login",
        json={"email": "employee@example.com", "password": "TestPass!2026"},
    )
    emp_headers = {"Authorization": f"Bearer {emp_login.json()['access_token']}"}

    # Standard employee cannot create a job requisition
    denied = await client.post(
        "/api/v1/recruitment/jobs",
        headers=emp_headers,
        json={
            "title": "Blocked Job",
            "domain": "Engineering",
            "location": "Remote",
            "experience_range": "2-4 yrs",
            "summary": "Unauthorized requisition attempt.",
        },
    )
    assert denied.status_code == 403

    # Recruiter creates an OPEN requisition
    job_res = await client.post(
        "/api/v1/recruitment/jobs",
        headers=rec_headers,
        json={
            "code": "REQ-2026-101",
            "title": "Backend FastAPI Engineer",
            "domain": "Software & Technology",
            "company_type": "B2B SaaS",
            "location": "Bengaluru",
            "work_mode": "Hybrid",
            "experience_range": "3-5 yrs",
            "summary": "Build scalable Python 3.12 async microservices and ATS pipelines.",
            "responsibilities": ["Design async FastAPI APIs", "Maintain Alembic migrations"],
            "requirements": ["3+ years Python", "PostgreSQL proficiency"],
            "status": "OPEN",
            "openings_count": 2,
        },
    )
    assert job_res.status_code == 201
    job = job_res.json()
    job_id = job["id"]

    # Public job board lists & filters the open requisition
    pub_list = await client.get("/api/v1/recruitment/public/jobs?search=FastAPI")
    assert pub_list.status_code == 200
    assert len(pub_list.json()) == 1
    assert pub_list.json()[0]["id"] == job_id

    # Public candidate submits application
    apply_res = await client.post(
        f"/api/v1/recruitment/public/jobs/{job_id}/apply",
        json={
            "full_name": "Priya Test Candidate",
            "email": "priya.candidate@example.com",
            "phone": "+91-90000-11111",
            "current_city": "Bengaluru",
            "resume_url": "https://example.com/priya-cv.pdf",
            "cover_note": "Excited to contribute to SproutWFS HR.",
        },
    )
    assert apply_res.status_code == 201
    application = apply_res.json()
    app_id = application["id"]
    assert application["stage"] == "APPLIED"

    # Duplicate application on same job is blocked with 409
    dup_apply = await client.post(
        f"/api/v1/recruitment/public/jobs/{job_id}/apply",
        json={
            "full_name": "Priya Test Candidate",
            "email": "PRIYA.CANDIDATE@example.com",
            "phone": "+91-90000-11111",
            "current_city": "Bengaluru",
        },
    )
    assert dup_apply.status_code == 409
    assert dup_apply.json()["code"] == "DUPLICATE_APPLICATION"

    # Recruiter advances stage to SCREENED
    stage_res = await client.patch(
        f"/api/v1/recruitment/applications/{app_id}/stage",
        headers=rec_headers,
        json={"stage": "SCREENED", "recruiter_notes": "Strong async Python portfolio."},
    )
    assert stage_res.status_code == 200
    assert stage_res.json()["stage"] == "SCREENED"

    # Recruiter schedules interview (auto-moves SCREENED -> INTERVIEW)
    interview_time = (datetime.now(timezone.utc) + timedelta(days=2)).isoformat()
    int_res = await client.post(
        f"/api/v1/recruitment/applications/{app_id}/interviews",
        headers=rec_headers,
        json={
            "round_name": "Technical Round 1",
            "interviewer_name": "Engineering Lead",
            "scheduled_at": interview_time,
            "meeting_link": "https://meet.example.test/round-1",
        },
    )
    assert int_res.status_code == 201
    interview_id = int_res.json()["id"]

    # Record interview feedback
    fb_res = await client.patch(
        f"/api/v1/recruitment/interviews/{interview_id}",
        headers=rec_headers,
        json={
            "status": "COMPLETED",
            "feedback_score": 5,
            "feedback_notes": "Clear architecture thinking.",
        },
    )
    assert fb_res.status_code == 200
    assert fb_res.json()["feedback_score"] == 5

    # Check ATS stats
    stats_res = await client.get("/api/v1/recruitment/stats", headers=rec_headers)
    assert stats_res.status_code == 200
    stats = stats_res.json()
    assert stats["total_jobs"] == 1
    assert stats["open_jobs"] == 1
    assert stats["total_applications"] == 1
    assert stats["applications_by_stage"]["INTERVIEW"] == 1

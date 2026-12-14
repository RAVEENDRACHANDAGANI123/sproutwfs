from httpx import AsyncClient
from sqlalchemy.ext.asyncio import AsyncSession

from app.modules.auth.models import UserRole
from tests.conftest import create_user_with_role


async def test_offer_onboarding_and_performance_flow(
    client: AsyncClient,
    db_session: AsyncSession,
):
    await create_user_with_role(
        db_session,
        email="hr6@example.com",
        full_name="HR Lead",
        role=UserRole.HR_MANAGER,
    )
    emp_user = await create_user_with_role(
        db_session,
        email="emp6@example.com",
        full_name="Dev Hire",
        role=UserRole.EMPLOYEE,
    )
    other_emp_user = await create_user_with_role(
        db_session,
        email="other6@example.com",
        full_name="Other Hire",
        role=UserRole.EMPLOYEE,
    )
    emp_user_id = str(emp_user.id)
    other_emp_user_id = str(other_emp_user.id)

    hr_login = await client.post(
        "/api/v1/auth/login",
        json={"email": "hr6@example.com", "password": "TestPass!2026"},
    )
    hr_headers = {"Authorization": f"Bearer {hr_login.json()['access_token']}"}

    emp_login = await client.post(
        "/api/v1/auth/login",
        json={"email": "emp6@example.com", "password": "TestPass!2026"},
    )
    emp_headers = {"Authorization": f"Bearer {emp_login.json()['access_token']}"}

    other_login = await client.post(
        "/api/v1/auth/login",
        json={"email": "other6@example.com", "password": "TestPass!2026"},
    )
    other_headers = {"Authorization": f"Bearer {other_login.json()['access_token']}"}

    # 1. Create job, apply, issue offer, and mark ACCEPTED -> HIRED
    job_res = await client.post(
        "/api/v1/recruitment/jobs",
        headers=hr_headers,
        json={
            "code": "REQ-M6-1",
            "title": "Platform Engineer",
            "domain": "Engineering",
            "location": "Bengaluru",
            "experience_range": "4-6 yrs",
            "summary": "Build scalable HR platform services.",
        },
    )
    assert job_res.status_code == 201
    job_id = job_res.json()["id"]

    apply_res = await client.post(
        f"/api/v1/recruitment/public/jobs/{job_id}/apply",
        json={
            "full_name": "Dev Hire",
            "email": "emp6@example.com",
            "phone": "+91-90000-66666",
            "current_city": "Bengaluru",
        },
    )
    assert apply_res.status_code == 201
    app_id = apply_res.json()["id"]

    offer_res = await client.post(
        f"/api/v1/recruitment/applications/{app_id}/offer",
        headers=hr_headers,
        json={
            "offered_ctc_annual": 1800000.0,
            "joining_date": "2027-01-15",
            "terms_notes": "Standard 3-month probation.",
            "status": "SENT",
        },
    )
    assert offer_res.status_code == 201
    offer_id = offer_res.json()["id"]

    accept_res = await client.patch(
        f"/api/v1/recruitment/offers/{offer_id}",
        headers=hr_headers,
        json={"status": "ACCEPTED"},
    )
    assert accept_res.status_code == 200
    assert accept_res.json()["status"] == "ACCEPTED"

    apps_res = await client.get("/api/v1/recruitment/applications", headers=hr_headers)
    matched = [a for a in apps_res.json() if a["id"] == app_id][0]
    assert matched["stage"] == "HIRED"

    # 2. Onboarding default checklist + Employee toggles own task + cross-employee blocked
    emp_res = await client.post(
        "/api/v1/employees/",
        headers=hr_headers,
        json={
            "employee_code": "EMP-M6-1",
            "user_id": emp_user_id,
            "first_name": "Dev",
            "last_name": "Hire",
            "work_email": "emp6@example.com",
            "designation": "Platform Engineer",
            "joining_date": "2027-01-15",
        },
    )
    assert emp_res.status_code == 201
    emp_id = emp_res.json()["id"]

    other_emp_res = await client.post(
        "/api/v1/employees/",
        headers=hr_headers,
        json={
            "employee_code": "EMP-M6-2",
            "user_id": other_emp_user_id,
            "first_name": "Other",
            "last_name": "Hire",
            "work_email": "other6@example.com",
            "designation": "QA Engineer",
            "joining_date": "2027-01-15",
        },
    )
    assert other_emp_res.status_code == 201

    kit_res = await client.post(
        f"/api/v1/onboarding/employees/{emp_id}/default-checklist",
        headers=hr_headers,
    )
    assert kit_res.status_code == 201
    assert len(kit_res.json()) == 4
    first_task_id = kit_res.json()[0]["id"]

    # Other employee cannot complete emp's task
    forbidden_task = await client.patch(
        f"/api/v1/onboarding/{first_task_id}",
        headers=other_headers,
        json={"is_completed": True},
    )
    assert forbidden_task.status_code == 403

    # Target employee completes own task
    done_task = await client.patch(
        f"/api/v1/onboarding/{first_task_id}",
        headers=emp_headers,
        json={"is_completed": True},
    )
    assert done_task.status_code == 200
    assert done_task.json()["is_completed"] is True

    # 3. Performance review creation & employee acknowledgement
    rev_res = await client.post(
        "/api/v1/performance/",
        headers=hr_headers,
        json={
            "employee_id": emp_id,
            "review_cycle": "2026-Q4",
            "reviewer_name": "HR Lead",
            "rating": 5,
            "goals_summary": "Delivered core ATS & onboarding API ahead of schedule.",
            "strengths": "High ownership and clean architecture.",
            "areas_for_growth": "Cross-team mentoring.",
            "status": "SHARED",
        },
    )
    assert rev_res.status_code == 201
    review_id = rev_res.json()["id"]

    # Employee sees own review and acknowledges it
    emp_revs = await client.get("/api/v1/performance/", headers=emp_headers)
    assert emp_revs.status_code == 200
    assert len(emp_revs.json()) == 1

    ack_res = await client.patch(
        f"/api/v1/performance/{review_id}/acknowledge",
        headers=emp_headers,
    )
    assert ack_res.status_code == 200
    assert ack_res.json()["status"] == "ACKNOWLEDGED"

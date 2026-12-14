from httpx import AsyncClient
from sqlalchemy.ext.asyncio import AsyncSession

from app.modules.auth.models import UserRole
from tests.conftest import create_user_with_role


async def test_employees_leave_payroll_and_inquiries_flow(
    client: AsyncClient,
    db_session: AsyncSession,
):
    await create_user_with_role(
        db_session,
        email="hrmanager@example.com",
        full_name="HR Manager",
        role=UserRole.HR_MANAGER,
    )
    staff_user = await create_user_with_role(
        db_session,
        email="staff@example.com",
        full_name="Regular Employee",
        role=UserRole.EMPLOYEE,
    )
    other_user = await create_user_with_role(
        db_session,
        email="other.staff@example.com",
        full_name="Other Employee",
        role=UserRole.EMPLOYEE,
    )

    hr_login = await client.post(
        "/api/v1/auth/login",
        json={"email": "hrmanager@example.com", "password": "TestPass!2026"},
    )
    hr_headers = {"Authorization": f"Bearer {hr_login.json()['access_token']}"}

    emp_login = await client.post(
        "/api/v1/auth/login",
        json={"email": "staff@example.com", "password": "TestPass!2026"},
    )
    emp_headers = {"Authorization": f"Bearer {emp_login.json()['access_token']}"}

    # Create department
    dept_res = await client.post(
        "/api/v1/employees/departments",
        headers=hr_headers,
        json={"code": "eng", "name": "Engineering", "description": "Tech delivery"},
    )
    assert dept_res.status_code == 201
    dept_id = dept_res.json()["id"]

    # Create employee linked to staff_user and a second unlinked employee
    emp_res = await client.post(
        "/api/v1/employees/",
        headers=hr_headers,
        json={
            "employee_code": "EMP-TEST-1",
            "user_id": str(staff_user.id),
            "department_id": dept_id,
            "first_name": "Kiran",
            "last_name": "Test",
            "work_email": "kiran.test@example.com",
            "designation": "Software Engineer",
            "joining_date": "2026-10-01",
        },
    )
    assert emp_res.status_code == 201
    employee_id = emp_res.json()["id"]

    other_emp_res = await client.post(
        "/api/v1/employees/",
        headers=hr_headers,
        json={
            "employee_code": "EMP-TEST-2",
            "user_id": str(other_user.id),
            "department_id": dept_id,
            "first_name": "Other",
            "last_name": "Test",
            "work_email": "other.staff@example.com",
            "designation": "QA Analyst",
            "joining_date": "2026-10-01",
        },
    )
    assert other_emp_res.status_code == 201
    other_emp_id = other_emp_res.json()["id"]

    # Self-service /employees/me works for linked employee
    me_emp = await client.get("/api/v1/employees/me", headers=emp_headers)
    assert me_emp.status_code == 200
    assert me_emp.json()["id"] == employee_id

    # Employee cannot submit leave for another employee
    cross_leave = await client.post(
        "/api/v1/leave/",
        headers=emp_headers,
        json={
            "employee_id": other_emp_id,
            "leave_type": "CASUAL",
            "start_date": "2026-12-20",
            "end_date": "2026-12-21",
            "reason": "Cross employee check",
        },
    )
    assert cross_leave.status_code == 403

    # Submit leave request (3 days inclusive)
    leave_res = await client.post(
        "/api/v1/leave/",
        headers=emp_headers,
        json={
            "employee_id": employee_id,
            "leave_type": "CASUAL",
            "start_date": "2026-12-20",
            "end_date": "2026-12-22",
            "reason": "Family travel",
        },
    )
    assert leave_res.status_code == 201
    leave_data = leave_res.json()
    assert leave_data["days_count"] == 3
    assert leave_data["status"] == "PENDING"
    leave_id = leave_data["id"]

    # Regular employee cannot approve leave
    deny_review = await client.patch(
        f"/api/v1/leave/{leave_id}/review",
        headers=emp_headers,
        json={"status": "APPROVED"},
    )
    assert deny_review.status_code == 403

    # HR approves leave
    ok_review = await client.patch(
        f"/api/v1/leave/{leave_id}/review",
        headers=hr_headers,
        json={"status": "APPROVED", "review_comment": "Approved."},
    )
    assert ok_review.status_code == 200
    assert ok_review.json()["status"] == "APPROVED"

    # Configure salary structure (Gross = 20,000 -> PF=1800, ESI=150, PT=200, TDS=0 -> Net=17850)
    sal_res = await client.put(
        "/api/v1/payroll/structures",
        headers=hr_headers,
        json={
            "employee_id": employee_id,
            "basic_salary": 15000.0,
            "hra": 3000.0,
            "special_allowance": 2000.0,
            "pf_enabled": True,
            "esi_enabled": True,
            "professional_tax": 200.0,
            "tds_monthly": 0.0,
        },
    )
    assert sal_res.status_code == 200

    # Generate payroll run
    run_res = await client.post(
        "/api/v1/payroll/runs",
        headers=hr_headers,
        json={"employee_id": employee_id, "pay_month": "2026-12"},
    )
    assert run_res.status_code == 201
    run_data = run_res.json()
    assert run_data["gross_salary"] == 20000.0
    assert run_data["pf_deduction"] == 1800.0
    assert run_data["esi_deduction"] == 150.0
    assert run_data["pt_deduction"] == 200.0
    assert run_data["net_salary"] == 17850.0

    # Employee can read their own payslip via /payroll/my-runs
    my_runs = await client.get("/api/v1/payroll/my-runs", headers=emp_headers)
    assert my_runs.status_code == 200
    assert len(my_runs.json()) == 1
    assert my_runs.json()[0]["net_salary"] == 17850.0

    # Employee cannot read all payroll runs
    all_runs_denied = await client.get("/api/v1/payroll/runs", headers=emp_headers)
    assert all_runs_denied.status_code == 403

    # Public website inquiry submission & HR listing
    inq_res = await client.post(
        "/api/v1/recruitment/public/inquiries",
        json={
            "first_name": "Neha",
            "last_name": "Client",
            "email": "neha.client@example.com",
            "company": "Acme India",
            "enquiry_type": "employer",
            "service": "HR Consulting",
            "positions_count": "2 roles",
            "message": "Need help setting up onboarding SOPs.",
        },
    )
    assert inq_res.status_code == 201
    inq_id = inq_res.json()["id"]

    inquiries_list = await client.get("/api/v1/recruitment/inquiries", headers=hr_headers)
    assert inquiries_list.status_code == 200
    assert len(inquiries_list.json()) == 1

    triage_res = await client.patch(
        f"/api/v1/recruitment/inquiries/{inq_id}",
        headers=hr_headers,
        json={"status": "IN_PROGRESS"},
    )
    assert triage_res.status_code == 200
    assert triage_res.json()["status"] == "IN_PROGRESS"


async def test_resume_upload_validation(client: AsyncClient, db_session: AsyncSession):
    await create_user_with_role(
        db_session,
        email="recruiter2@example.com",
        full_name="Recruiter Two",
        role=UserRole.RECRUITER,
    )
    rec_login = await client.post(
        "/api/v1/auth/login",
        json={"email": "recruiter2@example.com", "password": "TestPass!2026"},
    )
    rec_headers = {"Authorization": f"Bearer {rec_login.json()['access_token']}"}

    job_res = await client.post(
        "/api/v1/recruitment/jobs",
        headers=rec_headers,
        json={
            "code": "REQ-CV-01",
            "title": "DevOps Engineer",
            "domain": "DevOps",
            "location": "Mumbai",
            "experience_range": "3-5 yrs",
            "summary": "Manage cloud infrastructure and CI/CD automation.",
        },
    )
    job_id = job_res.json()["id"]

    apply_res = await client.post(
        f"/api/v1/recruitment/public/jobs/{job_id}/apply",
        json={
            "full_name": "Vikram Candidate",
            "email": "vikram@example.com",
            "phone": "+91-90000-22222",
            "current_city": "Mumbai",
        },
    )
    app_id = apply_res.json()["id"]

    # Invalid file extension rejected
    bad_upload = await client.post(
        f"/api/v1/recruitment/public/applications/{app_id}/resume",
        files={"file": ("malware.exe", b"MZ...", "application/octet-stream")},
    )
    assert bad_upload.status_code == 400
    assert bad_upload.json()["code"] == "INVALID_RESUME_TYPE"

    # Valid PDF accepted
    ok_upload = await client.post(
        f"/api/v1/recruitment/public/applications/{app_id}/resume",
        files={"file": ("vikram-cv.pdf", b"%PDF-1.4 sample content", "application/pdf")},
    )
    assert ok_upload.status_code == 200
    assert ok_upload.json()["resume_filename"] == "vikram-cv.pdf"

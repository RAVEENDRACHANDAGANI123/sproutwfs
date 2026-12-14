from fastapi import APIRouter

from app.modules.auth.router import router as auth_router
from app.modules.employees.router import router as employees_router
from app.modules.leave.router import router as leave_router
from app.modules.onboarding.router import router as onboarding_router
from app.modules.payroll.router import router as payroll_router
from app.modules.performance.router import router as performance_router
from app.modules.recruitment.router import router as recruitment_router

api_router = APIRouter()

api_router.include_router(auth_router, prefix="/auth", tags=["Auth & RBAC"])
api_router.include_router(recruitment_router, prefix="/recruitment", tags=["Recruitment & ATS"])
api_router.include_router(employees_router, prefix="/employees", tags=["Core HR & Employees"])
api_router.include_router(leave_router, prefix="/leave", tags=["Leave Management"])
api_router.include_router(payroll_router, prefix="/payroll", tags=["Payroll & Compliance"])
api_router.include_router(onboarding_router, prefix="/onboarding", tags=["Onboarding"])
api_router.include_router(performance_router, prefix="/performance", tags=["Performance Reviews"])

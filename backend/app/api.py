from fastapi import APIRouter

from app.modules.auth.router import router as auth_router
from app.modules.recruitment.router import router as recruitment_router

api_router = APIRouter()

api_router.include_router(auth_router, prefix="/auth", tags=["Auth & RBAC"])
api_router.include_router(recruitment_router, prefix="/recruitment", tags=["Recruitment & ATS"])

from fastapi import Request, status
from fastapi.responses import JSONResponse


class SproutBaseException(Exception):
    """Base domain exception for SproutWFS HR mapped to standard JSON errors."""

    def __init__(
        self,
        detail: str,
        code: str = "BAD_REQUEST",
        status_code: int = status.HTTP_400_BAD_REQUEST,
    ):
        self.detail = detail
        self.code = code
        self.status_code = status_code
        super().__init__(detail)


class ResourceNotFoundException(SproutBaseException):
    def __init__(self, resource: str, identifier: str):
        super().__init__(
            detail=f"{resource} identified by '{identifier}' was not found.",
            code="RESOURCE_NOT_FOUND",
            status_code=status.HTTP_404_NOT_FOUND,
        )


class ConflictException(SproutBaseException):
    def __init__(self, detail: str, code: str = "RESOURCE_CONFLICT"):
        super().__init__(
            detail=detail,
            code=code,
            status_code=status.HTTP_409_CONFLICT,
        )


class UnauthorizedException(SproutBaseException):
    def __init__(self, detail: str = "Invalid authentication credentials."):
        super().__init__(
            detail=detail,
            code="UNAUTHORIZED",
            status_code=status.HTTP_401_UNAUTHORIZED,
        )


class ForbiddenException(SproutBaseException):
    def __init__(self, detail: str = "Insufficient permissions to perform this action."):
        super().__init__(
            detail=detail,
            code="FORBIDDEN",
            status_code=status.HTTP_403_FORBIDDEN,
        )


async def sprout_exception_handler(_request: Request, exc: SproutBaseException) -> JSONResponse:
    """Return consistent JSON error responses per SproutWFS HR API standards."""
    return JSONResponse(
        status_code=exc.status_code,
        content={"detail": exc.detail, "code": exc.code},
    )

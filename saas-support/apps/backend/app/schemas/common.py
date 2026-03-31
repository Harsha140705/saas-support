"""Common Pydantic v2 schemas: ApiResponse, PaginatedResponse, ErrorDetail."""
from __future__ import annotations

from typing import Generic, List, Optional, TypeVar

from pydantic import BaseModel, Field

T = TypeVar("T")


class ErrorDetail(BaseModel):
    code: str
    field: Optional[str] = None
    message: str


class ApiResponse(BaseModel, Generic[T]):
    success: bool = True
    data: T
    message: Optional[str] = None
    errors: Optional[List[ErrorDetail]] = None


class PaginationMeta(BaseModel):
    page: int
    page_size: int
    total_items: int
    total_pages: int
    has_next_page: bool
    has_prev_page: bool


class PaginatedResponse(BaseModel, Generic[T]):
    success: bool = True
    data: List[T]
    pagination: PaginationMeta
    message: Optional[str] = None


def paginated(
    items: list,
    page: int,
    page_size: int,
    total: int,
) -> dict:
    """Build the pagination metadata dict."""
    total_pages = max(1, -(-total // page_size))  # ceiling division
    return {
        "success": True,
        "data": items,
        "pagination": {
            "page": page,
            "page_size": page_size,
            "total_items": total,
            "total_pages": total_pages,
            "has_next_page": page < total_pages,
            "has_prev_page": page > 1,
        },
    }


def ok(data: object, message: Optional[str] = None) -> dict:
    """Build a simple success response dict."""
    result: dict = {"success": True, "data": data}
    if message:
        result["message"] = message
    return result


def error(message: str, errors: Optional[List[dict]] = None, code: str = "ERROR") -> dict:
    """Build an error response dict."""
    return {
        "success": False,
        "data": None,
        "message": message,
        "errors": errors or [{"code": code, "message": message}],
    }

"""Pagination utility helpers."""
from __future__ import annotations

from typing import Any, List


def paginate(items: list, page: int, page_size: int, total: int) -> dict:
    """Return a standard paginated response dict."""
    total_pages = max(1, -(-total // page_size))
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

from typing import Callable, Awaitable
from fastapi import Request, Response
from starlette.middleware.base import BaseHTTPMiddleware
from starlette.types import ASGIApp
from datetime import datetime
import json
import logging
from app.core.security import decode_token
import jwt as pyjwt
from bson import ObjectId

logger = logging.getLogger(__name__)

class AuditMiddleware(BaseHTTPMiddleware):
    def __init__(self, app: ASGIApp):
        super().__init__(app)

    async def dispatch(self, request: Request, call_next: Callable[[Request], Awaitable[Response]]) -> Response:
        
        # Determine if we should audit this request
        # For simplicity, maybe we only audit POST/PUT/DELETE/PATCH.
        method = request.method
        path = request.url.path
        
        # Process the request
        response = await call_next(request)
        
        if path.startswith("/api/v1") and method in ["POST", "PUT", "PATCH", "DELETE"]:
            # Try to grab user/tenant infos
            tenant_id_str = request.headers.get("x-tenant-id")
            auth_header = request.headers.get("authorization")
            
            user_id = None
            if auth_header and auth_header.startswith("Bearer "):
                token = auth_header.split(" ")[1]
                try:
                    payload = decode_token(token)
                    user_id = payload.get("sub")
                    if not tenant_id_str:
                        tenant_id_str = payload.get("tenant_id")
                except Exception:
                    pass
            
            if tenant_id_str and ObjectId.is_valid(tenant_id_str):
                from app.models.audit_log import AuditLog
                from beanie import PydanticObjectId
                
                try:
                    # Execute in background or as async task? 
                    # dispatch is async, so we can await or use background tasks on response.
                    # Since response is already formed, we can insert directly.
                    audit_log = AuditLog(
                        tenant_id=PydanticObjectId(tenant_id_str),  # type: ignore
                        user_id=PydanticObjectId(user_id) if user_id and ObjectId.is_valid(user_id) else None, # type: ignore
                        action=f"{method} {path}",
                        entity_type="API",
                        entity_id=None,
                        details={
                            "status_code": response.status_code,
                            "query_params": dict(request.query_params),
                        },
                        ip_address=request.client.host if request.client else None,
                        user_agent=request.headers.get("user-agent"),
                    )
                    # Use asyncio.create_task to avoid blocking the response
                    import asyncio
                    asyncio.create_task(audit_log.insert())
                except Exception as e:
                    logger.error(f"Failed to create audit log: {e}")
                    
        return response

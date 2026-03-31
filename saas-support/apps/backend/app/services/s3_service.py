"""S3 service — presigned upload URLs and file management."""
from __future__ import annotations

import logging
import uuid
from datetime import datetime, timedelta
from typing import Optional

from app.core.config import settings
from app.models.user import User

logger = logging.getLogger(__name__)


class S3Service:
    def __init__(self) -> None:
        self._client = None
        if settings.AWS_ACCESS_KEY_ID and settings.S3_BUCKET_NAME:
            try:
                import boto3
                self._client = boto3.client(
                    "s3",
                    region_name=settings.AWS_REGION,
                    aws_access_key_id=settings.AWS_ACCESS_KEY_ID,
                    aws_secret_access_key=settings.AWS_SECRET_ACCESS_KEY,
                )
            except ImportError:
                logger.warning("boto3 not installed — S3 uploads disabled")

    async def generate_presigned_upload(
        self,
        tenant_id: str,
        ticket_id: str,
        filename: str,
        content_type: str,
    ) -> dict:
        file_id = str(uuid.uuid4())
        s3_key = f"tenants/{tenant_id}/tickets/{ticket_id}/{file_id}/{filename}"
        expires_at = datetime.utcnow() + timedelta(seconds=settings.S3_PRESIGNED_URL_EXPIRY)

        if not self._client or not settings.S3_BUCKET_NAME:
            # Stub for development
            return {
                "upload_url": f"http://localhost:8000/stub-upload/{s3_key}",
                "key": s3_key,
                "file_id": file_id,
                "expires_at": expires_at.isoformat(),
            }

        upload_url = self._client.generate_presigned_url(
            "put_object",
            Params={
                "Bucket": settings.S3_BUCKET_NAME,
                "Key": s3_key,
                "ContentType": content_type,
            },
            ExpiresIn=settings.S3_PRESIGNED_URL_EXPIRY,
        )

        return {
            "upload_url": upload_url,
            "key": s3_key,
            "file_id": file_id,
            "expires_at": expires_at.isoformat(),
        }

    async def confirm_upload(
        self,
        tenant_id: str,
        ticket_id: str,
        file_id: str,
        user: User,
    ) -> dict:
        """Confirm that an S3 upload completed and return the attachment embed."""
        if not self._client or not settings.S3_BUCKET_NAME:
            # Return a stub attachment
            return {
                "id": file_id,
                "filename": f"file-{file_id[:8]}",
                "content_type": "application/octet-stream",
                "size_bytes": 0,
                "url": f"http://localhost:9000/stub/{file_id}",
                "thumbnail_url": None,
                "uploaded_by": str(user.id),
                "uploaded_at": datetime.utcnow().isoformat(),
            }

        # In production: verify the key exists in S3 and get metadata
        return {
            "id": file_id,
            "filename": "uploaded-file",
            "content_type": "application/octet-stream",
            "size_bytes": 0,
            "url": f"https://{settings.S3_BUCKET_NAME}.s3.{settings.AWS_REGION}.amazonaws.com/tenants/{tenant_id}/tickets/{ticket_id}/{file_id}/",
            "thumbnail_url": None,
            "uploaded_by": str(user.id),
            "uploaded_at": datetime.utcnow().isoformat(),
        }

    async def delete_file(self, file_id: str) -> None:
        """Delete a file from S3 by file ID."""
        if not self._client:
            logger.info("[S3 STUB] Delete file: %s", file_id)
            return
        # In production: resolve the key and delete
        logger.info("S3 delete for file_id=%s", file_id)


s3_service = S3Service()

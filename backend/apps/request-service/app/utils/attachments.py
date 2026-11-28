import hashlib
import re
from dataclasses import dataclass
from pathlib import Path
from uuid import uuid4

from fastapi import HTTPException, UploadFile, status

from app.core.config import settings

ATTACHMENT_DIR = Path(settings.UPLOAD_DIR) / "pre-scholarship"


@dataclass(frozen=True)
class StoredAttachment:
    stored_filename: str
    original_filename: str
    content_type: str


def _user_directory(user_id: str) -> Path:
    # Hash IDs in the storage path so attachment URLs do not expose account IDs.
    user_key = hashlib.sha256(user_id.encode("utf-8")).hexdigest()
    return ATTACHMENT_DIR / user_key


def _detect_type(data: bytes) -> tuple[str, str] | None:
    if data.startswith(b"%PDF-"):
        return ".pdf", "application/pdf"
    if data.startswith(b"\xff\xd8\xff"):
        return ".jpg", "image/jpeg"
    if data.startswith(b"\x89PNG\r\n\x1a\n"):
        return ".png", "image/png"
    if data[:4] == b"RIFF" and data[8:12] == b"WEBP":
        return ".webp", "image/webp"
    return None


async def save_attachment(file: UploadFile, user_id: str) -> StoredAttachment:
    max_bytes = settings.MAX_ATTACHMENT_MB * 1024 * 1024
    data = await file.read(max_bytes + 1)
    if len(data) > max_bytes:
        raise HTTPException(
            status.HTTP_413_CONTENT_TOO_LARGE,
            f"Attachment must be {settings.MAX_ATTACHMENT_MB} MB or smaller",
        )
    if not data:
        raise HTTPException(status.HTTP_400_BAD_REQUEST, "Attachment is empty")

    detected = _detect_type(data)
    if detected is None:
        raise HTTPException(
            status.HTTP_415_UNSUPPORTED_MEDIA_TYPE,
            "Only PDF, JPEG, PNG, and WEBP files are supported",
        )

    extension, content_type = detected
    original = Path(file.filename or "attachment").name
    original = re.sub(r"[^A-Za-z0-9._-]+", "_", original).strip("._")[:100]
    if not original:
        original = f"attachment{extension}"
    stored_name = f"{uuid4().hex}_{original}"
    directory = _user_directory(user_id)
    directory.mkdir(parents=True, exist_ok=True)
    (directory / stored_name).write_bytes(data)
    return StoredAttachment(stored_name, original, content_type)


def attachment_path(filename: str, user_id: str) -> Path:
    # Never allow a caller to escape their own private directory.
    safe_name = Path(filename).name
    if safe_name != filename or not safe_name:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "Attachment not found")
    return _user_directory(user_id) / safe_name

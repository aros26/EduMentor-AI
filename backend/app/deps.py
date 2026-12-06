import os
import shutil
from pathlib import Path
from fastapi import Depends, HTTPException, UploadFile
from fastapi.security import HTTPBearer, HTTPAuthorizationCredentials
from sqlalchemy.orm import Session
from .database import get_db
from .models import User
from .security import token_user

UPLOAD = Path(os.getenv("UPLOAD_DIR", "uploads"))
UPLOAD.mkdir(exist_ok=True)

bearer = HTTPBearer(auto_error=False)

ALLOWED_EXTENSIONS = {
    ".pdf", ".ppt", ".pptx", ".doc", ".docx", ".txt", ".md",
    ".zip", ".rar", ".png", ".jpg", ".jpeg", ".csv", ".py", ".js"
}


def current_user(
    creds: HTTPAuthorizationCredentials = Depends(bearer),
    db: Session = Depends(get_db)
) -> User:
    uid = token_user(creds.credentials) if creds else None
    user = db.get(User, uid) if uid else None
    if not user:
        raise HTTPException(401, "Please log in")
    if not getattr(user, "is_active", True):
        raise HTTPException(403, "Account is deactivated. Contact an administrator.")
    return user


def require_teacher(u: User):
    if u.role not in ("teacher", "admin"):
        raise HTTPException(403, "Only teachers or admins can perform this action")


def require_student(u: User):
    if u.role != "student":
        raise HTTPException(403, "Only students can perform this action")


def require_admin(u: User):
    if u.role != "admin":
        raise HTTPException(403, "Only administrators can perform this action")


def save_upload(file: UploadFile, prefix: str) -> str:
    ext = Path(file.filename or "file").suffix.lower()
    if ext not in ALLOWED_EXTENSIONS:
        raise HTTPException(400, f"File type not allowed. Allowed: {', '.join(sorted(ALLOWED_EXTENSIONS))}")
    safe = f"{prefix}_{os.urandom(5).hex()}{ext}"
    dest = UPLOAD / safe
    with dest.open("wb") as out:
        shutil.copyfileobj(file.file, out)
    return safe

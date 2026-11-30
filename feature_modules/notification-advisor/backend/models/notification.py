
from pydantic import BaseModel
from typing import Optional
from datetime import datetime


class NotificationCreate(BaseModel):
    title: str
    message: str
    notification_type: str = "general"
    created_by: str
    target_student: Optional[str] = None
    deadline: Optional[datetime] = None


class NotificationResponse(BaseModel):
    id: str
    title: str
    message: str
    notification_type: str
    created_by: str
    target_student: Optional[str] = None
    deadline: Optional[datetime] = None
    is_read: bool = False

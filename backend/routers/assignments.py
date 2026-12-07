
from fastapi import APIRouter, HTTPException
from pydantic import BaseModel, Field
from datetime import datetime, timezone
from typing import List

from database import db
from notification_service import create_bulk_notifications

router = APIRouter(
    prefix="/assignments",
    tags=["Assignments"]
)

assignments_collection = db["assignments"]


class AssignmentCreate(BaseModel):
    teacher_id: str = Field(min_length=1, max_length=100)
    title: str = Field(min_length=3, max_length=100)
    description: str = Field(min_length=5, max_length=1000)
    student_ids: List[str] = Field(min_length=1)
    deadline: datetime


@router.post("/")
def create_assignment(data: AssignmentCreate):

    assignment = {
        "teacher_id": data.teacher_id,
        "title": data.title,
        "description": data.description,
        "student_ids": data.student_ids,
        "deadline": data.deadline,
        "created_at": datetime.now(timezone.utc)
    }

    result = assignments_collection.insert_one(assignment)

    assignment_id = str(result.inserted_id)

    notification_count = create_bulk_notifications(
        student_ids=data.student_ids,
        title="New Assignment",
        message=f"{data.title} - Deadline: {data.deadline.isoformat()}",
        notification_type="assignment",
        related_id=assignment_id,
        sender_id=data.teacher_id,
        sender_role="teacher"
    )

    return {
        "success": True,
        "message": "Assignment created successfully",
        "assignment_id": assignment_id,
        "notifications_sent": notification_count
    }

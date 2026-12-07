
from fastapi import APIRouter, HTTPException
from pydantic import BaseModel, Field
from datetime import datetime, timezone
from bson import ObjectId
from typing import List

from database import notifications_collection

router = APIRouter(
    prefix="/notifications",
    tags=["Smart Notifications"]
)


# Notification Create Model
class NotificationCreate(BaseModel):
    student_id: str = Field(min_length=1, max_length=100)
    title: str = Field(min_length=3, max_length=100)
    message: str = Field(min_length=5, max_length=500)
    notification_type: str = Field(default="general", min_length=1)
    related_id: str = Field(default="", max_length=100)


# Teacher / Mentor Announcement Model
class AnnouncementCreate(BaseModel):
    sender_id: str = Field(min_length=1, max_length=100)
    sender_role: str = Field(min_length=1)
    title: str = Field(min_length=3, max_length=100)
    message: str = Field(min_length=5, max_length=500)
    notification_type: str = Field(default="announcement", min_length=1)
    student_ids: List[str] = Field(min_length=1)


# Create Single Notification
@router.post("/")
def create_notification(data: NotificationCreate):

    notification = {
        "student_id": data.student_id,
        "title": data.title,
        "message": data.message,
        "notification_type": data.notification_type,
        "related_id": data.related_id,
        "is_read": False,
        "created_at": datetime.now(timezone.utc)
    }

    result = notifications_collection.insert_one(notification)

    return {
        "success": True,
        "message": "Notification created successfully",
        "notification_id": str(result.inserted_id)
    }


# Teacher / Mentor sends notification to students
@router.post("/announcement")
def send_announcement(data: AnnouncementCreate):

    if data.sender_role.lower() not in ["teacher", "mentor"]:
        raise HTTPException(
            status_code=403,
            detail="Only teachers and mentors can send announcements"
        )

    if not data.student_ids:
        raise HTTPException(
            status_code=400,
            detail="At least one student is required"
        )

    notifications = []

    for student_id in data.student_ids:
        notifications.append({
            "student_id": student_id,
            "sender_id": data.sender_id,
            "sender_role": data.sender_role.lower(),
            "title": data.title,
            "message": data.message,
            "notification_type": data.notification_type,
            "is_read": False,
            "created_at": datetime.now(timezone.utc)
        })

    result = notifications_collection.insert_many(notifications)

    return {
        "success": True,
        "message": "Announcement sent successfully",
        "total_notifications": len(result.inserted_ids)
    }


# Get Student Notifications
@router.get("/{student_id}")
def get_notifications(student_id: str):

    notifications = list(
        notifications_collection.find(
            {"student_id": student_id}
        ).sort("created_at", -1)
    )

    for item in notifications:
        item["_id"] = str(item["_id"])

    unread_count = sum(
        1 for item in notifications if not item["is_read"]
    )

    return {
        "success": True,
        "unread_count": unread_count,
        "notifications": notifications
    }


# Mark Notification as Read
@router.patch("/{notification_id}/read")
def mark_as_read(notification_id: str):

    if not ObjectId.is_valid(notification_id):
        raise HTTPException(
            status_code=400,
            detail="Invalid notification ID"
        )

    result = notifications_collection.update_one(
        {"_id": ObjectId(notification_id)},
        {"$set": {"is_read": True}}
    )

    if result.matched_count == 0:
        raise HTTPException(
            status_code=404,
            detail="Notification not found"
        )

    return {
        "success": True,
        "message": "Notification marked as read"
    }


# Mentor Meeting and Task Reminder Model
class MentorReminderCreate(BaseModel):
    mentor_id: str = Field(min_length=1, max_length=100)
    title: str = Field(min_length=3, max_length=100)
    message: str = Field(min_length=5, max_length=500)
    reminder_type: str = Field(min_length=1)
    student_ids: List[str] = Field(min_length=1)
    related_id: str = Field(default="", max_length=100)



# Send Mentor Reminder to Students
@router.post("/mentor-reminder")
def send_mentor_reminder(data: MentorReminderCreate):

    if not data.student_ids:
        raise HTTPException(
            status_code=400,
            detail="At least one student is required"
        )

    if data.reminder_type not in ["meeting", "task", "deadline"]:
        raise HTTPException(
            status_code=400,
            detail="Invalid reminder type"
        )

    notifications = []

    for student_id in data.student_ids:
        notifications.append({
            "student_id": student_id,
            "sender_id": data.mentor_id,
            "sender_role": "mentor",
            "title": data.title,
            "message": data.message,
            "notification_type": data.reminder_type,
            "related_id": data.related_id,
            "is_read": False,
            "created_at": datetime.now(timezone.utc)
        })

    result = notifications_collection.insert_many(notifications)

    return {
        "success": True,
        "message": "Mentor reminder sent successfully",
        "total_notifications": len(result.inserted_ids)
    }

# Mark All Notifications as Read
@router.patch("/{student_id}/read-all")
def mark_all_as_read(student_id: str):

    result = notifications_collection.update_many(
        {
            "student_id": student_id,
            "is_read": False
        },
        {
            "$set": {"is_read": True}
        }
    )

    return {
        "success": True,
        "message": "All notifications marked as read",
        "updated_count": result.modified_count
    }

# Delete Notification
@router.delete("/{notification_id}")
def delete_notification(notification_id: str):

    if not ObjectId.is_valid(notification_id):
        raise HTTPException(
            status_code=400,
            detail="Invalid notification ID"
        )

    result = notifications_collection.delete_one({
        "_id": ObjectId(notification_id)
    })

    if result.deleted_count == 0:
        raise HTTPException(
            status_code=404,
            detail="Notification not found"
        )

    return {
        "success": True,
        "message": "Notification deleted successfully"
    }

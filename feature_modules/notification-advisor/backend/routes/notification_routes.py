
from fastapi import APIRouter, HTTPException
from bson import ObjectId
from datetime import datetime

from database import notifications_collection
from models.notification import NotificationCreate

router = APIRouter(
    prefix="/notifications",
    tags=["Notifications"]
)


# 1. Create a new notification
@router.post("/")
def create_notification(notification: NotificationCreate):

    notification_data = notification.model_dump()

    notification_data["is_read"] = False
    notification_data["created_at"] = datetime.utcnow()

    result = notifications_collection.insert_one(notification_data)

    return {
        "message": "Notification created successfully",
        "notification_id": str(result.inserted_id)
    }


# 2. Get notifications for a student
@router.get("/{student_id}")
def get_student_notifications(student_id: str):

    notifications = list(
        notifications_collection.find({
            "$or": [
                {"target_student": student_id},
                {"target_student": None}
            ]
        }).sort("created_at", -1)
    )

    for notification in notifications:
        notification["id"] = str(notification["_id"])
        del notification["_id"]

    return notifications


# 3. Mark notification as read
@router.patch("/{notification_id}/read")
def mark_notification_as_read(notification_id: str):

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
        "message": "Notification marked as read"
    }

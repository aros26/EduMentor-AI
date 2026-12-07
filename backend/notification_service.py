
from datetime import datetime, timezone

from database import notifications_collection


def create_bulk_notifications(
    student_ids: list,
    title: str,
    message: str,
    notification_type: str,
    related_id: str = "",
    sender_id: str = "",
    sender_role: str = ""
):
    if not student_ids:
        return 0

    notifications = []

    for student_id in student_ids:
        notifications.append({
            "student_id": student_id,
            "title": title,
            "message": message,
            "notification_type": notification_type,
            "related_id": related_id,
            "sender_id": sender_id,
            "sender_role": sender_role,
            "is_read": False,
            "created_at": datetime.now(timezone.utc)
        })

    result = notifications_collection.insert_many(notifications)

    return len(result.inserted_ids)

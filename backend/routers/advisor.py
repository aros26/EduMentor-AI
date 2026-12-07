
from fastapi import APIRouter, HTTPException
from pydantic import BaseModel, Field
from datetime import datetime, timezone
from typing import List, Optional

from database import advisor_history_collection
from ai_service import get_department_recommendation

router = APIRouter(
    prefix="/advisor",
    tags=["AI Department Advisor"]
)


class AdvisorRequest(BaseModel):
    student_id: str = Field(min_length=1, max_length=100)

    current_department: str = Field(
        default="Undecided",
        max_length=100
    )

    skills: List[str] = Field(min_length=1)
    interests: List[str] = Field(min_length=1)

    academic_background: str = Field(
        min_length=1,
        max_length=1000
    )

    career_goal: str = Field(
        min_length=1,
        max_length=300
    )

    favorite_subjects: Optional[List[str]] = []
    preferred_work_type: Optional[str] = "Not specified"


@router.post("/recommend")
def recommend_department(data: AdvisorRequest):

    try:
        recommendation = get_department_recommendation(
            current_department=data.current_department,
            skills=data.skills,
            interests=data.interests,
            academic_background=data.academic_background,
            career_goal=data.career_goal,
            favorite_subjects=data.favorite_subjects,
            preferred_work_type=data.preferred_work_type
        )

        history = {
            "student_id": data.student_id,
            "current_department": data.current_department,
            "skills": data.skills,
            "interests": data.interests,
            "academic_background": data.academic_background,
            "career_goal": data.career_goal,
            "favorite_subjects": data.favorite_subjects,
            "preferred_work_type": data.preferred_work_type,
            "recommendation": recommendation,
            "created_at": datetime.now(timezone.utc)
        }

        result = advisor_history_collection.insert_one(history)

        return {
            "success": True,
            "message": "AI Major Recommendations Generated Successfully",
            "history_id": str(result.inserted_id),
            "recommendation": recommendation
        }

    except Exception as e:
        raise HTTPException(
            status_code=500,
            detail=str(e)
        )


@router.get("/history/{student_id}")
def get_advisor_history(student_id: str):

    history = list(
        advisor_history_collection.find(
            {"student_id": student_id}
        ).sort("created_at", -1)
    )

    for item in history:
        item["_id"] = str(item["_id"])

    return {
        "success": True,
        "total": len(history),
        "history": history
    }

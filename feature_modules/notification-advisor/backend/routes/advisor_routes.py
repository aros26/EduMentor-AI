
from fastapi import APIRouter, HTTPException
from datetime import datetime

from models.advisor import AdvisorRequest
from services.ai_service import get_department_recommendation
from database import advisor_history_collection

router = APIRouter(
    prefix="/advisor",
    tags=["AI Department Advisor"]
)


@router.post("/recommend")
def recommend_department(student: AdvisorRequest):

    try:
        # Convert student data into dictionary
        student_data = student.model_dump()

        # Get recommendation from Gemini AI
        recommendation = get_department_recommendation(
            student_data
        )

        # Save recommendation in MongoDB
        history_data = {
            "student_name": student.student_name,
            "student_data": student_data,
            "recommendation": recommendation,
            "created_at": datetime.utcnow()
        }

        result = advisor_history_collection.insert_one(
            history_data
        )

        return {
            "message": "AI Recommendation generated successfully",
            "history_id": str(result.inserted_id),
            "recommendation": recommendation
        }

    except ValueError as e:
        raise HTTPException(
            status_code=400,
            detail=str(e)
        )

    except Exception as e:
        raise HTTPException(
            status_code=500,
            detail=str(e)
        )


@router.get("/history")
def get_advisor_history():

    try:
        history = list(
            advisor_history_collection.find().sort(
                "created_at", -1
            ).limit(50)
        )

        for item in history:
            item["id"] = str(item["_id"])
            del item["_id"]

        return history

    except Exception as e:
        raise HTTPException(
            status_code=500,
            detail=str(e)
        )

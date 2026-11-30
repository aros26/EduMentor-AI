
from pydantic import BaseModel, Field
from typing import List


class AdvisorRequest(BaseModel):
    student_name: str
    academic_background: str
    results: str
    interests: List[str]
    skills: List[str]
    favorite_subjects: List[str]
    career_goal: str


class AdvisorResponse(BaseModel):
    recommended_department: str
    recommended_major: str
    explanation: str
    career_opportunities: List[str]
    improvement_suggestions: List[str]

from pydantic import BaseModel, EmailStr, Field
from typing import Literal, Optional


class RegisterIn(BaseModel):
    name: str = Field(min_length=2, max_length=120)
    email: EmailStr
    password: str = Field(min_length=8, max_length=128)
    role: Literal["student", "teacher"] = "student"


class LoginIn(BaseModel):
    email: EmailStr
    password: str


class ThesisIn(BaseModel):
    title: str = Field(min_length=2, max_length=220)
    topic: str = ""
    status: str = "Planning"
    progress: int = Field(default=0, ge=0, le=100)


class EntryIn(BaseModel):
    kind: Literal["meeting", "task", "note"]
    title: str = Field(min_length=1, max_length=220)
    content: str = ""
    due_date: str = ""
    completed: bool = False


# ─── Academic Portal & Course Schemas ────────────────────────────────────────

class CourseIn(BaseModel):
    code: str = Field(min_length=2, max_length=30)
    title: str = Field(min_length=2, max_length=220)
    description: str = ""
    semester: str = ""


class NoticeIn(BaseModel):
    title: str = Field(min_length=2, max_length=220)
    content: str = ""
    priority: Literal["normal", "urgent"] = "normal"
    course_id: Optional[int] = None


class AssignmentIn(BaseModel):
    title: str = Field(min_length=2, max_length=220)
    description: str = ""
    due_date: str = ""
    course_id: Optional[int] = None


class SubmissionGradeIn(BaseModel):
    grade: str = Field(min_length=1, max_length=20)
    feedback: str = ""


# ─── Project & Skill Development Schemas ─────────────────────────────────────

class ProjectCategoryIn(BaseModel):
    name: str = Field(min_length=2, max_length=100)
    description: str = ""


class ProjectIdeaIn(BaseModel):
    title: str = Field(min_length=2, max_length=220)
    description: str = ""
    requirements: str = ""
    difficulty: Literal["Beginner", "Intermediate", "Advanced"] = "Beginner"
    category_id: Optional[int] = None
    recommended_skills: str = ""
    estimated_hours: int = Field(default=20, ge=1, le=500)


class ProjectAssignmentIn(BaseModel):
    title: str = Field(min_length=2, max_length=220)
    description: str = ""
    requirements: str = ""
    difficulty: Literal["Beginner", "Intermediate", "Advanced"] = "Intermediate"
    category_id: Optional[int] = None
    course_id: Optional[int] = None
    deadline: str = ""
    assigned_student_id: Optional[int] = None


class StudentProjectIn(BaseModel):
    title: str = Field(min_length=2, max_length=220)
    description: str = ""
    requirements: str = ""
    difficulty: Literal["Beginner", "Intermediate", "Advanced"] = "Beginner"
    category_id: Optional[int] = None
    assignment_id: Optional[int] = None
    idea_id: Optional[int] = None
    status: Literal["Planning", "In Progress", "Submitted", "Under Review", "Completed"] = "Planning"
    progress: int = Field(default=0, ge=0, le=100)
    deadline: str = ""
    repo_url: str = ""
    live_url: str = ""


class StudentProjectUpdateIn(BaseModel):
    title: Optional[str] = Field(default=None, min_length=2, max_length=220)
    description: Optional[str] = None
    requirements: Optional[str] = None
    status: Optional[Literal["Planning", "In Progress", "Submitted", "Under Review", "Completed"]] = None
    progress: Optional[int] = Field(default=None, ge=0, le=100)
    deadline: Optional[str] = None
    repo_url: Optional[str] = None
    live_url: Optional[str] = None


class ProjectEvaluateIn(BaseModel):
    score: int = Field(ge=0, le=100)
    grade: str = Field(default="", max_length=20)
    teacher_feedback: str = ""
    status: Literal["Under Review", "Completed", "In Progress"] = "Completed"


class SkillIn(BaseModel):
    name: str = Field(min_length=1, max_length=120)
    category: str = Field(default="Technical", max_length=80)
    description: str = ""
    difficulty: Literal["Beginner", "Intermediate", "Advanced"] = "Beginner"


class LearningResourceIn(BaseModel):
    skill_id: int
    title: str = Field(min_length=2, max_length=220)
    resource_type: Literal["Article", "Video", "Course", "Documentation", "Practice"] = "Article"
    url: str = ""
    description: str = ""


class UserSkillUpdateIn(BaseModel):
    status: Literal["Not Started", "Learning", "Completed"] = "Learning"
    progress: int = Field(default=0, ge=0, le=100)
    notes: str = ""


class LearningProfileIn(BaseModel):
    interests: str = ""
    skill_level: Literal["Beginner", "Intermediate", "Advanced"] = "Beginner"
    target_role: str = ""


class AdminUserUpdateIn(BaseModel):
    role: Optional[Literal["student", "teacher", "admin"]] = None
    is_active: Optional[bool] = None

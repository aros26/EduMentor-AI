from datetime import datetime, timezone
from typing import Optional
from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel, Field
from sqlalchemy import String, Integer, Text, DateTime, ForeignKey, select
from sqlalchemy.orm import Mapped, mapped_column, Session
from ..database import Base, get_db
from ..models import User, Course, CourseEnrollment, Thesis, Notice, CourseMaterial
from ..deps import current_user, require_teacher
from ..services.gemini_service import generate_specialized_ai

router = APIRouter(prefix="/api/hub", tags=["Digital Student Hub"])

class HubMeeting(Base):
    __tablename__ = "hub_meetings"
    id: Mapped[int] = mapped_column(primary_key=True)
    title: Mapped[str] = mapped_column(String(220))
    agenda: Mapped[str] = mapped_column(Text, default="")
    meeting_at: Mapped[str] = mapped_column(String(40), default="")
    meeting_url: Mapped[str] = mapped_column(String(500), default="")
    audience: Mapped[str] = mapped_column(String(30), default="all")
    created_by: Mapped[int] = mapped_column(ForeignKey("users.id"))
    created_by_name: Mapped[str] = mapped_column(String(120), default="")
    created_at: Mapped[datetime] = mapped_column(DateTime, default=lambda: datetime.now(timezone.utc))

class HubReminder(Base):
    __tablename__ = "hub_reminders"
    id: Mapped[int] = mapped_column(primary_key=True)
    owner_id: Mapped[int] = mapped_column(ForeignKey("users.id"), index=True)
    title: Mapped[str] = mapped_column(String(220))
    details: Mapped[str] = mapped_column(Text, default="")
    due_at: Mapped[str] = mapped_column(String(40), default="")
    status: Mapped[str] = mapped_column(String(20), default="pending")
    created_at: Mapped[datetime] = mapped_column(DateTime, default=lambda: datetime.now(timezone.utc))

class HubResource(Base):
    __tablename__ = "hub_resources"
    id: Mapped[int] = mapped_column(primary_key=True)
    title: Mapped[str] = mapped_column(String(220))
    description: Mapped[str] = mapped_column(Text, default="")
    resource_type: Mapped[str] = mapped_column(String(30), default="Link")
    url: Mapped[str] = mapped_column(String(800), default="")
    course_code: Mapped[str] = mapped_column(String(40), default="")
    created_by: Mapped[int] = mapped_column(ForeignKey("users.id"))
    created_by_name: Mapped[str] = mapped_column(String(120), default="")
    created_at: Mapped[datetime] = mapped_column(DateTime, default=lambda: datetime.now(timezone.utc))

class MeetingIn(BaseModel):
    title: str = Field(min_length=2, max_length=220)
    agenda: str = ""
    meeting_at: str = ""
    meeting_url: str = ""
    audience: str = "all"

class ReminderIn(BaseModel):
    title: str = Field(min_length=2, max_length=220)
    details: str = ""
    due_at: str = ""

class ResourceIn(BaseModel):
    title: str = Field(min_length=2, max_length=220)
    description: str = ""
    resource_type: str = "Link"
    url: str = ""
    course_code: str = ""

class AIHelpIn(BaseModel):
    question: str = Field(min_length=3, max_length=5000)
    area: str = "General academic support"

class CourseMatchIn(BaseModel):
    goals: str = ""
    completed_courses: str = ""
    preferred_level: str = "Beginner"

def meeting_out(x):
    return {"id":x.id,"title":x.title,"agenda":x.agenda,"meeting_at":x.meeting_at,
            "meeting_url":x.meeting_url,"audience":x.audience,"created_by_name":x.created_by_name}
def reminder_out(x):
    return {"id":x.id,"title":x.title,"details":x.details,"due_at":x.due_at,"status":x.status}
def resource_out(x):
    return {"id":x.id,"title":x.title,"description":x.description,"resource_type":x.resource_type,
            "url":x.url,"course_code":x.course_code,"created_by_name":x.created_by_name}

@router.get("/overview")
def overview(db: Session=Depends(get_db), u: User=Depends(current_user)):
    meetings = db.scalars(select(HubMeeting).order_by(HubMeeting.meeting_at.asc())).all()
    meetings = [m for m in meetings if m.audience == "all" or m.audience == u.role]
    reminders = db.scalars(select(HubReminder).where(HubReminder.owner_id==u.id).order_by(HubReminder.due_at.asc())).all()
    resources = db.scalars(select(HubResource).order_by(HubResource.created_at.desc())).all()
    theses = db.scalars(select(Thesis).where(Thesis.owner_id==u.id)).all() if u.role=="student" else []
    return {"meetings":[meeting_out(x) for x in meetings],
            "reminders":[reminder_out(x) for x in reminders],
            "resources":[resource_out(x) for x in resources],
            "theses":[{"id":t.id,"title":t.title,"topic":t.topic,"status":t.status,"progress":t.progress} for t in theses]}

@router.post("/meetings")
def create_meeting(data: MeetingIn, db: Session=Depends(get_db), u: User=Depends(current_user)):
    require_teacher(u)
    x=HubMeeting(**data.model_dump(), created_by=u.id, created_by_name=u.name)
    db.add(x); db.commit(); db.refresh(x); return meeting_out(x)

@router.delete("/meetings/{meeting_id}")
def delete_meeting(meeting_id:int, db:Session=Depends(get_db), u:User=Depends(current_user)):
    x=db.get(HubMeeting,meeting_id)
    if not x: raise HTTPException(404,"Meeting not found")
    if u.role!="admin" and x.created_by!=u.id: raise HTTPException(403,"Not allowed")
    db.delete(x); db.commit(); return {"ok":True}

@router.post("/reminders")
def create_reminder(data:ReminderIn, db:Session=Depends(get_db), u:User=Depends(current_user)):
    x=HubReminder(owner_id=u.id, **data.model_dump()); db.add(x); db.commit(); db.refresh(x); return reminder_out(x)

@router.patch("/reminders/{reminder_id}")
def toggle_reminder(reminder_id:int, db:Session=Depends(get_db), u:User=Depends(current_user)):
    x=db.get(HubReminder,reminder_id)
    if not x or x.owner_id!=u.id: raise HTTPException(404,"Reminder not found")
    x.status="done" if x.status=="pending" else "pending"; db.commit(); return reminder_out(x)

@router.delete("/reminders/{reminder_id}")
def delete_reminder(reminder_id:int, db:Session=Depends(get_db), u:User=Depends(current_user)):
    x=db.get(HubReminder,reminder_id)
    if not x or x.owner_id!=u.id: raise HTTPException(404,"Reminder not found")
    db.delete(x); db.commit(); return {"ok":True}

@router.post("/resources")
def create_resource(data:ResourceIn, db:Session=Depends(get_db), u:User=Depends(current_user)):
    require_teacher(u)
    if data.url and not data.url.startswith(("https://","http://")):
        raise HTTPException(400,"Resource URL must start with http:// or https://")
    x=HubResource(**data.model_dump(),created_by=u.id,created_by_name=u.name)
    db.add(x); db.commit(); db.refresh(x); return resource_out(x)

@router.delete("/resources/{resource_id}")
def delete_resource(resource_id:int, db:Session=Depends(get_db), u:User=Depends(current_user)):
    x=db.get(HubResource,resource_id)
    if not x: raise HTTPException(404,"Resource not found")
    if u.role!="admin" and x.created_by!=u.id: raise HTTPException(403,"Not allowed")
    db.delete(x); db.commit(); return {"ok":True}

@router.post("/ai-help")
def ai_help(data:AIHelpIn, db:Session=Depends(get_db), u:User=Depends(current_user)):
    theses=db.scalars(select(Thesis).where(Thesis.owner_id==u.id)).all() if u.role=="student" else []
    reminders=db.scalars(select(HubReminder).where(HubReminder.owner_id==u.id,HubReminder.status=="pending")).all()
    enrolled=db.scalars(select(CourseEnrollment).where(CourseEnrollment.student_id==u.id)).all() if u.role=="student" else []
    course_ids=[e.course_id for e in enrolled]
    courses=db.scalars(select(Course).where(Course.id.in_(course_ids))).all() if course_ids else []
    notices=db.scalars(select(Notice).order_by(Notice.created_at.desc()).limit(8)).all()
    materials=db.scalars(select(CourseMaterial).order_by(CourseMaterial.created_at.desc()).limit(8)).all()
    context=f"Student/user: {u.name}; role: {u.role}; interests: {u.interests}; target role: {u.target_role}; skill level: {u.skill_level}; thesis: {[t.title+' ('+t.status+')' for t in theses]}; enrolled courses: {[c.code+' '+c.title for c in courses]}; pending reminders: {[r.title+' due '+r.due_at for r in reminders]}; latest academic notices: {[n.title+': '+n.content[:240] for n in notices]}; available learning materials: {[m.title+' ('+m.content_type+')' for m in materials]}"
    fallback=("I can help you make a practical plan.\n\n1. Break the problem into one small task.\n2. Identify what you already know and what is missing.\n3. Try one solution and test it.\n4. Record the result and next action.\n\nFor a personalized Gemini answer, add GEMINI_API_KEY to backend/.env.\n\nYour question: "+data.question)
    prompt=f"You are EduMentor AI, an evidence-conscious academic and project mentor. Give a practical step-by-step solution, examples, checks, and next actions. Ask for missing details instead of inventing. For thesis work, support research planning and writing but never fabricate sources or results.\nUSER CONTEXT: {context}\nAREA: {data.area}\nQUESTION: {data.question}"
    answer,mode=generate_specialized_ai(prompt,fallback)
    return {"answer":answer,"mode":mode}

@router.post("/course-match")
def course_match(data:CourseMatchIn, db:Session=Depends(get_db), u:User=Depends(current_user)):
    courses=db.scalars(select(Course).order_by(Course.code)).all()
    enrolled_ids={e.course_id for e in db.scalars(select(CourseEnrollment).where(CourseEnrollment.student_id==u.id)).all()}
    options=[{"id":c.id,"code":c.code,"title":c.title,"description":c.description,"semester":c.semester,"already_enrolled":c.id in enrolled_ids} for c in courses]
    fallback="Review the available course descriptions against your target role and current level. Prioritize prerequisite courses first, then courses that build one portfolio-ready skill. Confirm registration rules with your department."
    prompt=f"Recommend course registration from ONLY this course catalogue. Do not invent courses, prerequisites, credit counts, or availability. Explain why each recommendation fits and identify gaps to verify with an academic adviser. Student goals: {data.goals}; completed courses: {data.completed_courses}; level: {data.preferred_level}. Catalogue: {options}"
    answer,mode=generate_specialized_ai(prompt,fallback)
    return {"recommendation":answer,"catalogue":options,"mode":mode}

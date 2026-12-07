from dotenv import load_dotenv
load_dotenv()

import os
from datetime import datetime, timezone
from fastapi import FastAPI, Depends, HTTPException, UploadFile, File, Form
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles
from sqlalchemy.orm import Session
from sqlalchemy import select
from .database import Base, engine, get_db, ensure_schema_updates, seed_initial_data
from .models import (
    User, Thesis, Entry, Resource, Course, CourseEnrollment,
    Notice, CourseMaterial, Assignment, Submission,
    StudentProject, ProjectAssignment, UserSkill, Skill
)
from .schemas import (
    RegisterIn, LoginIn, ThesisIn, EntryIn, NoticeIn, AssignmentIn,
    SubmissionGradeIn, LearningProfileIn
)
from .security import hash_password, verify_password, make_token
from .services.gemini_service import generate_answer, generate_specialized_ai
from .deps import current_user, require_teacher, require_student, save_upload, UPLOAD
from .routers import courses, projects_skills, ai_features, student_hub, mongo_data
from .services.mongo_service import mongo_status

app = FastAPI(title="EduMentor-AI API", version="4.0.0")

app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "http://localhost:5173",
        "http://127.0.0.1:5173",
        "http://localhost:5500",
        "http://127.0.0.1:5500",
    ],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

Base.metadata.create_all(bind=engine)
ensure_schema_updates()
seed_initial_data()

app.mount("/uploads", StaticFiles(directory=str(UPLOAD)), name="uploads")

app.include_router(courses.router)
app.include_router(projects_skills.router)
app.include_router(ai_features.router)
app.include_router(student_hub.router)
app.include_router(mongo_data.router)


# ─── Serializers ──────────────────────────────────────────────────────────────

def user_dict(u: User):
    return {
        "id": u.id,
        "name": u.name,
        "email": u.email,
        "role": u.role,
        "is_active": getattr(u, "is_active", True),
        "interests": getattr(u, "interests", "") or "",
        "skill_level": getattr(u, "skill_level", "Beginner") or "Beginner",
        "target_role": getattr(u, "target_role", "") or "",
    }


def entry_dict(e: Entry):
    return {
        "id": e.id, "kind": e.kind, "title": e.title,
        "content": e.content, "due_date": e.due_date,
        "completed": e.completed, "created_at": e.created_at.isoformat()
    }


def _course_map(db: Session) -> dict[int, str]:
    return {c.id: f"{c.code} · {c.title}" for c in db.scalars(select(Course)).all()}


def notice_dict(n: Notice, cmap: dict[int, str] | None = None):
    return {
        "id": n.id, "title": n.title, "content": n.content,
        "priority": n.priority, "course_id": n.course_id,
        "course_name": cmap.get(n.course_id, "All Courses") if (cmap and n.course_id) else "All Courses",
        "attachment": n.attachment or "",
        "attachment_url": f"/uploads/{n.attachment}" if n.attachment else "",
        "teacher_id": n.teacher_id,
        "teacher_name": n.teacher_name,
        "created_at": n.created_at.isoformat()
    }


def material_dict(m: CourseMaterial, cmap: dict[int, str] | None = None):
    return {
        "id": m.id, "title": m.title, "description": m.description,
        "filename": m.filename, "content_type": m.content_type,
        "course_id": m.course_id,
        "course_name": cmap.get(m.course_id, "General") if (cmap and m.course_id) else "General",
        "teacher_id": m.teacher_id,
        "teacher_name": m.teacher_name, "url": f"/uploads/{m.filename}",
        "created_at": m.created_at.isoformat()
    }


def submission_dict(s: Submission):
    return {
        "id": s.id, "student_id": s.student_id, "student_name": s.student_name,
        "filename": s.filename, "url": f"/uploads/{s.filename}",
        "grade": s.grade or "", "feedback": s.feedback or "",
        "evaluated_at": s.evaluated_at.isoformat() if s.evaluated_at else None,
        "submitted_at": s.submitted_at.isoformat()
    }


def assignment_dict(a: Assignment, my_sub_map: dict[int, Submission] | None = None, cmap: dict[int, str] | None = None):
    my_sub = my_sub_map.get(a.id) if my_sub_map is not None else None
    return {
        "id": a.id, "title": a.title, "description": a.description,
        "due_date": a.due_date, "course_id": a.course_id,
        "course_name": cmap.get(a.course_id, "General") if (cmap and a.course_id) else "General",
        "teacher_id": a.teacher_id, "teacher_name": a.teacher_name,
        "created_at": a.created_at.isoformat(),
        "submission_count": len(a.submissions),
        "submitted": (my_sub is not None) if my_sub_map is not None else None,
        "my_submission": submission_dict(my_sub) if my_sub else None,
    }


# ─── Health ───────────────────────────────────────────────────────────────────

@app.get("/api/health")
def health():
    return {"status": "ok", "service": "EduMentor-AI", "version": "4.0.0",
            "relational_database": "Supabase PostgreSQL" if os.getenv("SUPABASE_DB_URL") else "DATABASE_URL (local SQLite by default)",
            "mongodb": mongo_status()}


# ─── Auth & Profile ───────────────────────────────────────────────────────────

@app.post("/api/auth/register")
def register(data: RegisterIn, db: Session = Depends(get_db)):
    if db.scalar(select(User).where(User.email == data.email.lower())):
        raise HTTPException(409, "Email already registered")
    u = User(
        name=data.name.strip(),
        email=data.email.lower(),
        password_hash=hash_password(data.password),
        role=data.role,
        is_active=True,
    )
    db.add(u)
    db.commit()
    db.refresh(u)
    return {"access_token": make_token(u.id), "token_type": "bearer", "user": user_dict(u)}


@app.post("/api/auth/login")
def login(data: LoginIn, db: Session = Depends(get_db)):
    u = db.scalar(select(User).where(User.email == data.email.lower()))
    if not u or not verify_password(data.password, u.password_hash):
        raise HTTPException(401, "Invalid email or password")
    if not getattr(u, "is_active", True):
        raise HTTPException(403, "Account is deactivated. Contact an administrator.")
    return {"access_token": make_token(u.id), "token_type": "bearer", "user": user_dict(u)}


@app.get("/api/auth/me")
def me(u: User = Depends(current_user)):
    return user_dict(u)


@app.put("/api/auth/profile")
def update_profile(data: LearningProfileIn, u: User = Depends(current_user), db: Session = Depends(get_db)):
    u.interests = data.interests.strip()
    u.skill_level = data.skill_level
    u.target_role = data.target_role.strip()
    db.commit()
    db.refresh(u)
    return user_dict(u)


# ─── Dashboard ────────────────────────────────────────────────────────────────

@app.get("/api/dashboard")
def dashboard(u: User = Depends(current_user), db: Session = Depends(get_db)):
    notices = db.scalars(select(Notice)).all()
    materials = db.scalars(select(CourseMaterial)).all()
    assignments = db.scalars(select(Assignment)).all()

    if u.role == "admin":
        users = db.scalars(select(User)).all()
        projects = db.scalars(select(StudentProject)).all()
        courses_list = db.scalars(select(Course)).all()
        return {
            "role": "admin",
            "total_users": len(users),
            "total_courses": len(courses_list),
            "total_projects": len(projects),
            "total_notices": len(notices),
        }

    if u.role == "teacher":
        my_notices = [n for n in notices if n.teacher_id == u.id]
        my_materials = [m for m in materials if m.teacher_id == u.id]
        my_assignments = [a for a in assignments if a.teacher_id == u.id]
        my_courses = db.scalars(select(Course).where(Course.teacher_id == u.id)).all()
        my_proj_assigns = db.scalars(select(ProjectAssignment).where(ProjectAssignment.teacher_id == u.id)).all()
        total_submissions = sum(len(a.submissions) for a in my_assignments)
        return {
            "role": "teacher",
            "courses_count": len(my_courses),
            "notices_posted": len(my_notices),
            "materials_uploaded": len(my_materials),
            "assignments_created": len(my_assignments),
            "total_submissions": total_submissions,
            "project_assignments": len(my_proj_assigns),
        }

    theses = db.scalars(select(Thesis).where(Thesis.owner_id == u.id)).all()
    entries = db.scalars(select(Entry).where(Entry.owner_id == u.id)).all()
    my_submissions = db.scalars(select(Submission).where(Submission.student_id == u.id)).all()
    submitted_ids = {s.assignment_id for s in my_submissions}
    pending_assignments = sum(1 for a in assignments if a.id not in submitted_ids)
    my_projects = db.scalars(select(StudentProject).where(StudentProject.student_id == u.id)).all()
    my_skills = db.scalars(select(UserSkill).where(UserSkill.user_id == u.id, UserSkill.status == "Completed")).all()
    enrolled_courses = db.scalars(select(CourseEnrollment).where(CourseEnrollment.student_id == u.id)).all()

    return {
        "role": "student",
        "total_notices": len(notices),
        "total_materials": len(materials),
        "pending_assignments": pending_assignments,
        "thesis_count": len(theses),
        "enrolled_courses": len(enrolled_courses),
        "projects_count": len(my_projects),
        "completed_skills": len(my_skills),
        "pending_tasks": sum(e.kind == "task" and not e.completed for e in entries),
        "recent_theses": [
            {"id": t.id, "title": t.title, "status": t.status, "progress": t.progress}
            for t in theses[-4:]
        ],
        "recent_projects": [
            {"id": p.id, "title": p.title, "status": p.status, "progress": p.progress}
            for p in my_projects[-4:]
        ],
    }


# ─── Notices ──────────────────────────────────────────────────────────────────

@app.get("/api/notices")
def list_notices(course_id: int | None = None, db: Session = Depends(get_db), u: User = Depends(current_user)):
    q = select(Notice).order_by(Notice.created_at.desc())
    if course_id:
        q = q.where(Notice.course_id == course_id)
    rows = db.scalars(q).all()
    cmap = _course_map(db)
    return [notice_dict(n, cmap) for n in rows]


@app.post("/api/notices")
def create_notice(data: NoticeIn, u: User = Depends(current_user), db: Session = Depends(get_db)):
    require_teacher(u)
    n = Notice(**data.model_dump(), teacher_id=u.id, teacher_name=u.name)
    db.add(n)
    db.commit()
    db.refresh(n)
    return notice_dict(n, _course_map(db))


@app.delete("/api/notices/{nid}")
def delete_notice(nid: int, u: User = Depends(current_user), db: Session = Depends(get_db)):
    require_teacher(u)
    n = db.get(Notice, nid)
    if not n:
        raise HTTPException(404, "Notice not found")
    if u.role != "admin" and n.teacher_id != u.id:
        raise HTTPException(403, "You can only delete your own notices")
    db.delete(n)
    db.commit()
    return {"message": "Notice deleted"}


@app.post("/api/notices/{nid}/ai-summarize")
def ai_summarize_notice(nid: int, u: User = Depends(current_user), db: Session = Depends(get_db)):
    n = db.get(Notice, nid)
    if not n:
        raise HTTPException(404, "Notice not found")
    prompt = (
        f"Summarize this academic notice into 3 concise bullet points and clear student action items.\n\n"
        f"Priority: {n.priority}\nTitle: {n.title}\nContent: {n.content}"
    )
    fallback = (
        f"AI Summary of '{n.title}' ({n.priority.upper()}):\n"
        f"• Key Announcement: {n.content[:220] if n.content else n.title}\n"
        f"• Posted By: {n.teacher_name}\n"
        f"• Action Item: Review the full notice details and note any mentioned deadlines or course requirements."
    )
    summary, mode = generate_specialized_ai(prompt, fallback)
    return {"summary": summary, "mode": mode}


# ─── Course Materials ─────────────────────────────────────────────────────────

@app.get("/api/materials")
def list_materials(course_id: int | None = None, db: Session = Depends(get_db), u: User = Depends(current_user)):
    q = select(CourseMaterial).order_by(CourseMaterial.created_at.desc())
    if course_id:
        q = q.where(CourseMaterial.course_id == course_id)
    rows = db.scalars(q).all()
    cmap = _course_map(db)
    return [material_dict(m, cmap) for m in rows]


@app.post("/api/materials")
def upload_material(
    title: str = Form(...),
    description: str = Form(""),
    course_id: int | None = Form(None),
    file: UploadFile = File(...),
    u: User = Depends(current_user),
    db: Session = Depends(get_db)
):
    require_teacher(u)
    safe = save_upload(file, f"mat{u.id}")
    m = CourseMaterial(
        title=title.strip(),
        description=description.strip(),
        filename=safe,
        content_type=file.content_type or "application/octet-stream",
        course_id=course_id,
        teacher_id=u.id,
        teacher_name=u.name
    )
    db.add(m)
    db.commit()
    db.refresh(m)
    return material_dict(m, _course_map(db))


@app.delete("/api/materials/{mid}")
def delete_material(mid: int, u: User = Depends(current_user), db: Session = Depends(get_db)):
    require_teacher(u)
    m = db.get(CourseMaterial, mid)
    if not m:
        raise HTTPException(404, "Material not found")
    if u.role != "admin" and m.teacher_id != u.id:
        raise HTTPException(403, "You can only delete your own materials")
    dest = UPLOAD / m.filename
    if dest.exists():
        dest.unlink()
    db.delete(m)
    db.commit()
    return {"message": "Material deleted"}


@app.post("/api/materials/{mid}/ai-study")
def ai_study_material(mid: int, u: User = Depends(current_user), db: Session = Depends(get_db)):
    m = db.get(CourseMaterial, mid)
    if not m:
        raise HTTPException(404, "Material not found")
    prompt = (
        f"Create a concise study guide and 3 self-check review questions for this course material:\n"
        f"Title: {m.title}\nDescription: {m.description}\nFilename: {m.filename}"
    )
    fallback = (
        f"Study Guide for '{m.title}':\n"
        f"1. Overview: Focus on the core concepts outlined in '{m.description or m.title}'.\n"
        f"2. Self-Check Questions:\n"
        f"   - What are the main principles covered in {m.title}?\n"
        f"   - How can you apply these concepts to a practical assignment or project?\n"
        f"   - Which areas need further clarification from your instructor?"
    )
    guide, mode = generate_specialized_ai(prompt, fallback)
    return {"study_guide": guide, "mode": mode}


# ─── Assignments ──────────────────────────────────────────────────────────────

@app.get("/api/assignments")
def list_assignments(course_id: int | None = None, u: User = Depends(current_user), db: Session = Depends(get_db)):
    q = select(Assignment).order_by(Assignment.created_at.desc())
    if course_id:
        q = q.where(Assignment.course_id == course_id)
    rows = db.scalars(q).all()
    cmap = _course_map(db)
    if u.role == "student":
        my_subs = db.scalars(select(Submission).where(Submission.student_id == u.id)).all()
        sub_map = {s.assignment_id: s for s in my_subs}
        return [assignment_dict(a, sub_map, cmap) for a in rows]
    return [assignment_dict(a, None, cmap) for a in rows]


@app.post("/api/assignments")
def create_assignment(data: AssignmentIn, u: User = Depends(current_user), db: Session = Depends(get_db)):
    require_teacher(u)
    a = Assignment(**data.model_dump(), teacher_id=u.id, teacher_name=u.name)
    db.add(a)
    db.commit()
    db.refresh(a)
    return assignment_dict(a, None, _course_map(db))


@app.delete("/api/assignments/{aid}")
def delete_assignment(aid: int, u: User = Depends(current_user), db: Session = Depends(get_db)):
    require_teacher(u)
    a = db.get(Assignment, aid)
    if not a:
        raise HTTPException(404, "Assignment not found")
    if u.role != "admin" and a.teacher_id != u.id:
        raise HTTPException(403, "You can only delete your own assignments")
    db.delete(a)
    db.commit()
    return {"message": "Assignment deleted"}


@app.get("/api/assignments/{aid}/submissions")
def get_submissions(aid: int, u: User = Depends(current_user), db: Session = Depends(get_db)):
    require_teacher(u)
    a = db.get(Assignment, aid)
    if not a:
        raise HTTPException(404, "Assignment not found")
    if u.role != "admin" and a.teacher_id != u.id:
        raise HTTPException(403, "Not authorized to view these submissions")
    return [submission_dict(s) for s in a.submissions]


@app.post("/api/assignments/{aid}/submit")
def submit_assignment(
    aid: int,
    file: UploadFile = File(...),
    u: User = Depends(current_user),
    db: Session = Depends(get_db)
):
    require_student(u)
    a = db.get(Assignment, aid)
    if not a:
        raise HTTPException(404, "Assignment not found")
    existing = db.scalar(
        select(Submission).where(Submission.assignment_id == aid, Submission.student_id == u.id)
    )
    if existing:
        raise HTTPException(409, "You already submitted this assignment. Delete the previous one to resubmit.")
    safe = save_upload(file, f"sub{u.id}")
    s = Submission(
        assignment_id=aid, student_id=u.id, student_name=u.name,
        filename=safe, content_type=file.content_type or "application/octet-stream"
    )
    db.add(s)
    db.commit()
    db.refresh(s)
    return submission_dict(s)


@app.patch("/api/submissions/{sid}/grade")
def grade_submission(sid: int, data: SubmissionGradeIn, u: User = Depends(current_user), db: Session = Depends(get_db)):
    require_teacher(u)
    s = db.get(Submission, sid)
    if not s:
        raise HTTPException(404, "Submission not found")
    if u.role != "admin" and s.assignment.teacher_id != u.id:
        raise HTTPException(403, "Not authorized to grade this submission")
    s.grade = data.grade.strip()
    s.feedback = data.feedback.strip()
    s.evaluated_at = datetime.now(timezone.utc)
    db.commit()
    db.refresh(s)
    return submission_dict(s)


@app.delete("/api/submissions/{sid}")
def delete_submission(sid: int, u: User = Depends(current_user), db: Session = Depends(get_db)):
    require_student(u)
    s = db.scalar(select(Submission).where(Submission.id == sid, Submission.student_id == u.id))
    if not s:
        raise HTTPException(404, "Submission not found")
    dest = UPLOAD / s.filename
    if dest.exists():
        dest.unlink()
    db.delete(s)
    db.commit()
    return {"message": "Submission deleted"}


# ─── Student: Thesis, Entries, Resources ──────────────────────────────────────

@app.get("/api/theses")
def list_theses(u: User = Depends(current_user), db: Session = Depends(get_db)):
    return [
        {"id": t.id, "title": t.title, "topic": t.topic, "status": t.status, "progress": t.progress}
        for t in db.scalars(select(Thesis).where(Thesis.owner_id == u.id)).all()
    ]


@app.post("/api/theses")
def create_thesis(data: ThesisIn, u: User = Depends(current_user), db: Session = Depends(get_db)):
    t = Thesis(**data.model_dump(), owner_id=u.id)
    db.add(t)
    db.commit()
    db.refresh(t)
    return {"id": t.id, "title": t.title, "topic": t.topic, "status": t.status, "progress": t.progress}


@app.put("/api/theses/{tid}")
def update_thesis(tid: int, data: ThesisIn, u: User = Depends(current_user), db: Session = Depends(get_db)):
    t = db.scalar(select(Thesis).where(Thesis.id == tid, Thesis.owner_id == u.id))
    if not t:
        raise HTTPException(404, "Thesis not found")
    for k, v in data.model_dump().items():
        setattr(t, k, v)
    db.commit()
    return {"message": "Thesis updated"}


@app.delete("/api/theses/{tid}")
def delete_thesis(tid: int, u: User = Depends(current_user), db: Session = Depends(get_db)):
    t = db.scalar(select(Thesis).where(Thesis.id == tid, Thesis.owner_id == u.id))
    if not t:
        raise HTTPException(404, "Thesis not found")
    db.delete(t)
    db.commit()
    return {"message": "Deleted"}


@app.get("/api/entries")
def list_entries(kind: str | None = None, u: User = Depends(current_user), db: Session = Depends(get_db)):
    q = select(Entry).where(Entry.owner_id == u.id)
    if kind:
        q = q.where(Entry.kind == kind)
    return [entry_dict(e) for e in db.scalars(q.order_by(Entry.created_at.desc())).all()]


@app.post("/api/entries")
def create_entry(data: EntryIn, u: User = Depends(current_user), db: Session = Depends(get_db)):
    e = Entry(**data.model_dump(), owner_id=u.id)
    db.add(e)
    db.commit()
    db.refresh(e)
    return entry_dict(e)


@app.patch("/api/entries/{eid}/complete")
def complete_entry(eid: int, u: User = Depends(current_user), db: Session = Depends(get_db)):
    e = db.scalar(select(Entry).where(Entry.id == eid, Entry.owner_id == u.id))
    if not e:
        raise HTTPException(404, "Item not found")
    e.completed = not e.completed
    db.commit()
    return entry_dict(e)


@app.delete("/api/entries/{eid}")
def delete_entry(eid: int, u: User = Depends(current_user), db: Session = Depends(get_db)):
    e = db.scalar(select(Entry).where(Entry.id == eid, Entry.owner_id == u.id))
    if not e:
        raise HTTPException(404, "Item not found")
    db.delete(e)
    db.commit()
    return {"message": "Deleted"}


@app.get("/api/resources")
def list_resources(u: User = Depends(current_user), db: Session = Depends(get_db)):
    return [
        {"id": r.id, "title": r.title, "filename": r.filename,
         "content_type": r.content_type, "url": f"/uploads/{r.filename}"}
        for r in db.scalars(select(Resource).where(Resource.owner_id == u.id)).all()
    ]


@app.post("/api/resources")
def upload_resource(
    title: str = Form(...),
    file: UploadFile = File(...),
    u: User = Depends(current_user),
    db: Session = Depends(get_db)
):
    safe = save_upload(file, f"res{u.id}")
    r = Resource(
        title=title.strip(), filename=safe,
        content_type=file.content_type or "application/octet-stream",
        owner_id=u.id
    )
    db.add(r)
    db.commit()
    db.refresh(r)
    return {"id": r.id, "title": r.title, "filename": r.filename, "url": f"/uploads/{safe}"}


@app.delete("/api/resources/{rid}")
def delete_resource(rid: int, u: User = Depends(current_user), db: Session = Depends(get_db)):
    r = db.scalar(select(Resource).where(Resource.id == rid, Resource.owner_id == u.id))
    if not r:
        raise HTTPException(404, "Resource not found")
    dest = UPLOAD / r.filename
    if dest.exists():
        dest.unlink()
    db.delete(r)
    db.commit()
    return {"message": "Deleted"}


# ─── AI Assistant & Co-Pilot ──────────────────────────────────────────────────

@app.post("/api/ai/ask")
def ai_ask(
    question: str = Form(...),
    u: User = Depends(current_user),
    db: Session = Depends(get_db)
):
    if not question.strip():
        raise HTTPException(400, "Please enter a question.")
    if len(question) > 10000:
        raise HTTPException(400, "Question is too long.")

    context_parts = []

    if u.role in ("teacher", "admin"):
        notices = db.scalars(select(Notice).where(Notice.teacher_id == u.id).limit(10)).all()
        assignments = db.scalars(select(Assignment).where(Assignment.teacher_id == u.id).limit(10)).all()
        courses_list = db.scalars(select(Course).where(Course.teacher_id == u.id).limit(10)).all()
        for c in courses_list:
            context_parts.append(f"Course: {c.code} - {c.title} ({c.semester})")
        for n in notices:
            context_parts.append(f"Notice: {n.title}\n{n.content}")
        for a in assignments:
            context_parts.append(f"Assignment: {a.title}\nDue: {a.due_date}\n{a.description}")
    else:
        entries = db.scalars(
            select(Entry).where(Entry.owner_id == u.id)
            .order_by(Entry.created_at.desc()).limit(15)
        ).all()
        theses = db.scalars(select(Thesis).where(Thesis.owner_id == u.id).limit(10)).all()
        projects = db.scalars(select(StudentProject).where(StudentProject.student_id == u.id).limit(10)).all()
        skills = db.scalars(select(UserSkill).where(UserSkill.user_id == u.id)).all()
        skill_names = {s.id: s.name for s in db.scalars(select(Skill)).all()}
        for t in theses:
            context_parts.append(f"Thesis: {t.title}\nTopic: {t.topic}\nStatus: {t.status}\nProgress: {t.progress}%")
        for p in projects:
            context_parts.append(f"Project: {p.title}\nDifficulty: {p.difficulty}\nStatus: {p.status} ({p.progress}%)")
        for us in skills:
            if us.skill_id in skill_names:
                context_parts.append(f"Skill: {skill_names[us.skill_id]} - {us.status} ({us.progress}%)")
        for e in entries:
            context_parts.append(f"{e.kind}: {e.title}\nDetails: {e.content}\nDue: {e.due_date}\nDone: {e.completed}")

    context = "\n\n".join(context_parts)

    try:
        answer = generate_answer(question, context)
        return {
            "answer": answer,
            "mode": "gemini-generative",
            "user_role": u.role
        }
    except Exception as ex:
        print("Gemini API Error:", str(ex))
        raise HTTPException(502, "AI service failed. Check your GEMINI_API_KEY configuration.")


@app.post("/api/ai/teacher-draft")
def ai_teacher_draft(
    topic: str = Form(...),
    draft_type: str = Form("notice"),
    u: User = Depends(current_user),
):
    require_teacher(u)
    if not topic.strip():
        raise HTTPException(400, "Please enter a topic.")
    prompt = (
        f"You are an academic assistant helping a university instructor.\n"
        f"Draft a clear, professional {draft_type} about: {topic.strip()}\n"
        f"Include a concise title/heading and structured body."
    )
    fallback = (
        f"Draft {draft_type.title()}: {topic.strip()}\n\n"
        f"Dear Students,\nPlease review the requirements for {topic.strip()}. "
        f"Ensure you check the course materials and submit your work before the scheduled deadline.\n\nBest regards,\n{u.name}"
    )
    draft, mode = generate_specialized_ai(prompt, fallback)
    return {"draft": draft, "mode": mode}

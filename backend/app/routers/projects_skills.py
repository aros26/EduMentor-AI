from datetime import datetime, timezone
from fastapi import APIRouter, Depends, HTTPException, UploadFile, File, Form
from sqlalchemy.orm import Session
from sqlalchemy import select
from ..database import get_db
from ..models import (
    User, ProjectCategory, ProjectIdea, ProjectAssignment,
    StudentProject, ProjectFile, ProjectHistory,
    Skill, LearningResource, UserSkill
)
from ..schemas import (
    ProjectCategoryIn, ProjectIdeaIn, ProjectAssignmentIn,
    StudentProjectIn, StudentProjectUpdateIn, ProjectEvaluateIn,
    SkillIn, LearningResourceIn, UserSkillUpdateIn, AdminUserUpdateIn
)
from ..deps import current_user, require_teacher, require_student, require_admin, save_upload, UPLOAD
from ..services.gemini_service import generate_specialized_ai

router = APIRouter(tags=["projects-skills"])


# ─── Serializers ──────────────────────────────────────────────────────────────

def category_dict(c: ProjectCategory):
    return {"id": c.id, "name": c.name, "description": c.description}


def idea_dict(i: ProjectIdea, cat_map: dict[int, str]):
    return {
        "id": i.id,
        "title": i.title,
        "description": i.description,
        "requirements": i.requirements,
        "difficulty": i.difficulty,
        "category_id": i.category_id,
        "category_name": cat_map.get(i.category_id, "General"),
        "recommended_skills": i.recommended_skills,
        "estimated_hours": i.estimated_hours,
        "created_at": i.created_at.isoformat(),
    }


def project_assignment_dict(pa: ProjectAssignment, cat_map: dict[int, str], student_map: dict[int, str]):
    return {
        "id": pa.id,
        "title": pa.title,
        "description": pa.description,
        "requirements": pa.requirements,
        "difficulty": pa.difficulty,
        "category_id": pa.category_id,
        "category_name": cat_map.get(pa.category_id, "General"),
        "course_id": pa.course_id,
        "deadline": pa.deadline,
        "teacher_id": pa.teacher_id,
        "teacher_name": pa.teacher_name,
        "assigned_student_id": pa.assigned_student_id,
        "assigned_student_name": student_map.get(pa.assigned_student_id, "All Students") if pa.assigned_student_id else "All Students",
        "created_at": pa.created_at.isoformat(),
    }


def student_project_dict(p: StudentProject, cat_map: dict[int, str], include_details: bool = False):
    data = {
        "id": p.id,
        "title": p.title,
        "description": p.description,
        "requirements": p.requirements,
        "difficulty": p.difficulty,
        "category_id": p.category_id,
        "category_name": cat_map.get(p.category_id, "General"),
        "assignment_id": p.assignment_id,
        "idea_id": p.idea_id,
        "student_id": p.student_id,
        "student_name": p.student_name,
        "status": p.status,
        "progress": p.progress,
        "deadline": p.deadline,
        "repo_url": p.repo_url,
        "live_url": p.live_url,
        "teacher_feedback": p.teacher_feedback,
        "score": p.score,
        "grade": p.grade,
        "evaluated_at": p.evaluated_at.isoformat() if p.evaluated_at else None,
        "file_count": len(p.files),
        "created_at": p.created_at.isoformat(),
        "updated_at": p.updated_at.isoformat(),
    }
    if include_details:
        data["files"] = [
            {
                "id": f.id,
                "title": f.title,
                "filename": f.filename,
                "url": f"/uploads/{f.filename}",
                "uploaded_at": f.uploaded_at.isoformat(),
            }
            for f in p.files
        ]
        data["history"] = [
            {
                "id": h.id,
                "actor_name": h.actor_name,
                "action": h.action,
                "details": h.details,
                "created_at": h.created_at.isoformat(),
            }
            for h in sorted(p.history, key=lambda x: x.created_at, reverse=True)
        ]
    return data


def _log_history(db: Session, project_id: int, actor: User, action: str, details: str = ""):
    db.add(ProjectHistory(
        project_id=project_id,
        actor_id=actor.id,
        actor_name=actor.name,
        action=action,
        details=details,
    ))


def _cat_map(db: Session) -> dict[int, str]:
    return {c.id: c.name for c in db.scalars(select(ProjectCategory)).all()}


# ─── Project Categories ───────────────────────────────────────────────────────

@router.get("/api/project-categories")
def list_categories(u: User = Depends(current_user), db: Session = Depends(get_db)):
    rows = db.scalars(select(ProjectCategory).order_by(ProjectCategory.name)).all()
    return [category_dict(c) for c in rows]


@router.post("/api/project-categories")
def create_category(data: ProjectCategoryIn, u: User = Depends(current_user), db: Session = Depends(get_db)):
    require_admin(u)
    if db.scalar(select(ProjectCategory).where(ProjectCategory.name == data.name.strip())):
        raise HTTPException(409, "Category already exists")
    c = ProjectCategory(name=data.name.strip(), description=data.description.strip())
    db.add(c)
    db.commit()
    db.refresh(c)
    return category_dict(c)


@router.delete("/api/project-categories/{cid}")
def delete_category(cid: int, u: User = Depends(current_user), db: Session = Depends(get_db)):
    require_admin(u)
    c = db.get(ProjectCategory, cid)
    if not c:
        raise HTTPException(404, "Category not found")
    db.delete(c)
    db.commit()
    return {"message": "Category deleted"}


# ─── Project Ideas ────────────────────────────────────────────────────────────

@router.get("/api/project-ideas")
def list_project_ideas(
    difficulty: str | None = None,
    category_id: int | None = None,
    u: User = Depends(current_user),
    db: Session = Depends(get_db),
):
    q = select(ProjectIdea)
    if difficulty:
        q = q.where(ProjectIdea.difficulty == difficulty)
    if category_id:
        q = q.where(ProjectIdea.category_id == category_id)
    rows = db.scalars(q.order_by(ProjectIdea.created_at.desc())).all()
    cmap = _cat_map(db)
    return [idea_dict(i, cmap) for i in rows]


@router.post("/api/project-ideas")
def create_project_idea(data: ProjectIdeaIn, u: User = Depends(current_user), db: Session = Depends(get_db)):
    require_teacher(u)
    idea = ProjectIdea(**data.model_dump(), created_by=u.id)
    db.add(idea)
    db.commit()
    db.refresh(idea)
    return idea_dict(idea, _cat_map(db))


@router.delete("/api/project-ideas/{iid}")
def delete_project_idea(iid: int, u: User = Depends(current_user), db: Session = Depends(get_db)):
    require_teacher(u)
    idea = db.get(ProjectIdea, iid)
    if not idea:
        raise HTTPException(404, "Project idea not found")
    if u.role != "admin" and idea.created_by != u.id:
        raise HTTPException(403, "Not authorized to delete this project idea")
    db.delete(idea)
    db.commit()
    return {"message": "Project idea deleted"}


# ─── Teacher Project Assignments ──────────────────────────────────────────────

@router.get("/api/project-assignments")
def list_project_assignments(u: User = Depends(current_user), db: Session = Depends(get_db)):
    q = select(ProjectAssignment).order_by(ProjectAssignment.created_at.desc())
    if u.role == "teacher":
        q = q.where(ProjectAssignment.teacher_id == u.id)
    elif u.role == "student":
        q = q.where(
            (ProjectAssignment.assigned_student_id.is_(None)) |
            (ProjectAssignment.assigned_student_id == u.id)
        )
    rows = db.scalars(q).all()
    cmap = _cat_map(db)
    smap = {s.id: s.name for s in db.scalars(select(User).where(User.role == "student")).all()}
    return [project_assignment_dict(pa, cmap, smap) for pa in rows]


@router.post("/api/project-assignments")
def create_project_assignment(data: ProjectAssignmentIn, u: User = Depends(current_user), db: Session = Depends(get_db)):
    require_teacher(u)
    if data.assigned_student_id:
        st = db.get(User, data.assigned_student_id)
        if not st or st.role != "student":
            raise HTTPException(404, "Target student not found")
    pa = ProjectAssignment(**data.model_dump(), teacher_id=u.id, teacher_name=u.name)
    db.add(pa)
    db.commit()
    db.refresh(pa)
    cmap = _cat_map(db)
    smap = {s.id: s.name for s in db.scalars(select(User).where(User.role == "student")).all()}
    return project_assignment_dict(pa, cmap, smap)


@router.delete("/api/project-assignments/{paid}")
def delete_project_assignment(paid: int, u: User = Depends(current_user), db: Session = Depends(get_db)):
    require_teacher(u)
    pa = db.get(ProjectAssignment, paid)
    if not pa:
        raise HTTPException(404, "Project assignment not found")
    if u.role != "admin" and pa.teacher_id != u.id:
        raise HTTPException(403, "You can only delete your own project assignments")
    db.delete(pa)
    db.commit()
    return {"message": "Project assignment deleted"}


# ─── Student Projects & Evaluation ────────────────────────────────────────────

@router.get("/api/projects")
def list_projects(u: User = Depends(current_user), db: Session = Depends(get_db)):
    q = select(StudentProject).order_by(StudentProject.updated_at.desc())
    if u.role == "student":
        q = q.where(StudentProject.student_id == u.id)
    elif u.role == "teacher":
        # Teachers see projects linked to their project assignments, or submitted/under-review projects
        my_pa_ids = [
            pa.id for pa in db.scalars(select(ProjectAssignment).where(ProjectAssignment.teacher_id == u.id)).all()
        ]
        if my_pa_ids:
            q = q.where(
                (StudentProject.assignment_id.in_(my_pa_ids)) |
                (StudentProject.status.in_(["Submitted", "Under Review", "Completed"]))
            )
        else:
            q = q.where(StudentProject.status.in_(["Submitted", "Under Review", "Completed"]))
    rows = db.scalars(q).all()
    cmap = _cat_map(db)
    return [student_project_dict(p, cmap, include_details=True) for p in rows]


@router.post("/api/projects")
def create_project(data: StudentProjectIn, u: User = Depends(current_user), db: Session = Depends(get_db)):
    require_student(u)
    p = StudentProject(
        **data.model_dump(),
        student_id=u.id,
        student_name=u.name,
    )
    db.add(p)
    db.commit()
    db.refresh(p)
    _log_history(db, p.id, u, "Created", f"Project created with status '{p.status}' ({p.progress}%)")
    db.commit()
    db.refresh(p)
    return student_project_dict(p, _cat_map(db), include_details=True)


@router.get("/api/projects/{pid}")
def get_project(pid: int, u: User = Depends(current_user), db: Session = Depends(get_db)):
    p = db.get(StudentProject, pid)
    if not p:
        raise HTTPException(404, "Project not found")
    if u.role == "student" and p.student_id != u.id:
        raise HTTPException(403, "You can only view your own projects")
    return student_project_dict(p, _cat_map(db), include_details=True)


@router.put("/api/projects/{pid}")
def update_project(pid: int, data: StudentProjectUpdateIn, u: User = Depends(current_user), db: Session = Depends(get_db)):
    p = db.get(StudentProject, pid)
    if not p:
        raise HTTPException(404, "Project not found")
    if u.role == "student" and p.student_id != u.id:
        raise HTTPException(403, "You can only update your own projects")
    if u.role not in ("student", "admin"):
        raise HTTPException(403, "Teachers use the evaluation endpoint to review projects")

    changes = []
    for k, v in data.model_dump(exclude_unset=True).items():
        if v is not None and getattr(p, k) != v:
            changes.append(f"{k}: {getattr(p, k)} -> {v}")
            setattr(p, k, v)
    p.updated_at = datetime.now(timezone.utc)
    if changes:
        action = "Submitted" if data.status == "Submitted" else "Updated"
        _log_history(db, p.id, u, action, "; ".join(changes))
    db.commit()
    db.refresh(p)
    return student_project_dict(p, _cat_map(db), include_details=True)


@router.delete("/api/projects/{pid}")
def delete_project(pid: int, u: User = Depends(current_user), db: Session = Depends(get_db)):
    p = db.get(StudentProject, pid)
    if not p:
        raise HTTPException(404, "Project not found")
    if u.role != "admin" and p.student_id != u.id:
        raise HTTPException(403, "Not authorized to delete this project")
    for pf in p.files:
        dest = UPLOAD / pf.filename
        if dest.exists():
            dest.unlink()
    db.delete(p)
    db.commit()
    return {"message": "Project deleted"}


@router.post("/api/projects/{pid}/files")
def upload_project_file(
    pid: int,
    title: str = Form(...),
    file: UploadFile = File(...),
    u: User = Depends(current_user),
    db: Session = Depends(get_db),
):
    p = db.get(StudentProject, pid)
    if not p:
        raise HTTPException(404, "Project not found")
    if u.role == "student" and p.student_id != u.id:
        raise HTTPException(403, "You can only upload files to your own project")
    safe = save_upload(file, f"proj{pid}_{u.id}")
    pf = ProjectFile(
        project_id=pid,
        uploader_id=u.id,
        title=title.strip() or file.filename or "Document",
        filename=safe,
        content_type=file.content_type or "application/octet-stream",
    )
    p.updated_at = datetime.now(timezone.utc)
    db.add(pf)
    _log_history(db, p.id, u, "File Uploaded", f"Uploaded '{pf.title}' ({file.filename})")
    db.commit()
    db.refresh(p)
    return student_project_dict(p, _cat_map(db), include_details=True)


@router.delete("/api/projects/{pid}/files/{fid}")
def delete_project_file(pid: int, fid: int, u: User = Depends(current_user), db: Session = Depends(get_db)):
    p = db.get(StudentProject, pid)
    if not p:
        raise HTTPException(404, "Project not found")
    if u.role != "admin" and p.student_id != u.id:
        raise HTTPException(403, "Not authorized to delete this file")
    pf = db.scalar(select(ProjectFile).where(ProjectFile.id == fid, ProjectFile.project_id == pid))
    if not pf:
        raise HTTPException(404, "Project file not found")
    dest = UPLOAD / pf.filename
    if dest.exists():
        dest.unlink()
    db.delete(pf)
    _log_history(db, p.id, u, "File Removed", f"Removed '{pf.title}'")
    db.commit()
    return {"message": "Project file deleted"}


@router.post("/api/projects/{pid}/evaluate")
def evaluate_project(pid: int, data: ProjectEvaluateIn, u: User = Depends(current_user), db: Session = Depends(get_db)):
    require_teacher(u)
    p = db.get(StudentProject, pid)
    if not p:
        raise HTTPException(404, "Project not found")
    p.score = data.score
    p.grade = data.grade.strip() or (
        "A+" if data.score >= 90 else "A" if data.score >= 80 else "B" if data.score >= 70 else "C" if data.score >= 60 else "D"
    )
    p.teacher_feedback = data.teacher_feedback.strip()
    p.status = data.status
    p.evaluated_by = u.id
    p.evaluated_at = datetime.now(timezone.utc)
    p.updated_at = datetime.now(timezone.utc)
    _log_history(db, p.id, u, "Evaluated", f"Score: {p.score}/100 ({p.grade}) · Status: {p.status}")
    db.commit()
    db.refresh(p)
    return student_project_dict(p, _cat_map(db), include_details=True)


@router.post("/api/projects/{pid}/ai-mentor")
def ai_project_mentor(pid: int, u: User = Depends(current_user), db: Session = Depends(get_db)):
    p = db.get(StudentProject, pid)
    if not p:
        raise HTTPException(404, "Project not found")
    if u.role == "student" and p.student_id != u.id:
        raise HTTPException(403, "Not authorized")

    prompt = (
        f"You are EduMentor-AI Project Mentor. Analyze this {p.difficulty} student project and provide:\n"
        f"1. Recommended 4-step milestone plan\n"
        f"2. Key technical architecture & best practices\n"
        f"3. Common pitfalls to avoid\n\n"
        f"Title: {p.title}\nDescription: {p.description}\nRequirements: {p.requirements}\n"
        f"Current Status: {p.status} ({p.progress}%)"
    )
    fallback = (
        f"AI Project Mentor Plan for '{p.title}' ({p.difficulty}):\n"
        f"1. Milestone Plan: (a) Finalize requirements & schema, (b) Build core backend/API, "
        f"(c) Build responsive UI & validation, (d) Write tests & documentation.\n"
        f"2. Architecture Tips: Separate data models, API routes, and UI components cleanly. "
        f"Validate all inputs and handle loading/error states.\n"
        f"3. Next Step: Since progress is {p.progress}%, focus on completing the next core deliverable and uploading documentation."
    )
    advice, mode = generate_specialized_ai(prompt, fallback)
    return {"advice": advice, "mode": mode}


# ─── Skills & Learning Resources ──────────────────────────────────────────────

@router.get("/api/skills")
def list_skills(u: User = Depends(current_user), db: Session = Depends(get_db)):
    skills = db.scalars(select(Skill).order_by(Skill.category, Skill.name)).all()
    user_skills = {
        us.skill_id: us
        for us in db.scalars(select(UserSkill).where(UserSkill.user_id == u.id)).all()
    }
    result = []
    for s in skills:
        us = user_skills.get(s.id)
        result.append({
            "id": s.id,
            "name": s.name,
            "category": s.category,
            "description": s.description,
            "difficulty": s.difficulty,
            "user_status": us.status if us else "Not Started",
            "user_progress": us.progress if us else 0,
            "user_notes": us.notes if us else "",
            "resources": [
                {
                    "id": r.id,
                    "title": r.title,
                    "resource_type": r.resource_type,
                    "url": r.url,
                    "description": r.description,
                }
                for r in s.resources
            ],
        })
    return result


@router.post("/api/skills")
def create_skill(data: SkillIn, u: User = Depends(current_user), db: Session = Depends(get_db)):
    require_admin(u)
    if db.scalar(select(Skill).where(Skill.name == data.name.strip())):
        raise HTTPException(409, "Skill already exists")
    s = Skill(
        name=data.name.strip(),
        category=data.category.strip(),
        description=data.description.strip(),
        difficulty=data.difficulty,
    )
    db.add(s)
    db.commit()
    db.refresh(s)
    return {"id": s.id, "name": s.name, "category": s.category, "description": s.description, "difficulty": s.difficulty, "resources": []}


@router.delete("/api/skills/{sid}")
def delete_skill(sid: int, u: User = Depends(current_user), db: Session = Depends(get_db)):
    require_admin(u)
    s = db.get(Skill, sid)
    if not s:
        raise HTTPException(404, "Skill not found")
    db.delete(s)
    db.commit()
    return {"message": "Skill deleted"}


@router.post("/api/skills/resources")
def add_learning_resource(data: LearningResourceIn, u: User = Depends(current_user), db: Session = Depends(get_db)):
    require_teacher(u)
    if not db.get(Skill, data.skill_id):
        raise HTTPException(404, "Skill not found")
    lr = LearningResource(**data.model_dump())
    db.add(lr)
    db.commit()
    db.refresh(lr)
    return {
        "id": lr.id, "skill_id": lr.skill_id, "title": lr.title,
        "resource_type": lr.resource_type, "url": lr.url, "description": lr.description
    }


@router.delete("/api/skills/resources/{rid}")
def delete_learning_resource(rid: int, u: User = Depends(current_user), db: Session = Depends(get_db)):
    require_admin(u)
    lr = db.get(LearningResource, rid)
    if not lr:
        raise HTTPException(404, "Learning resource not found")
    db.delete(lr)
    db.commit()
    return {"message": "Learning resource deleted"}


@router.put("/api/skills/{sid}/progress")
def update_skill_progress(sid: int, data: UserSkillUpdateIn, u: User = Depends(current_user), db: Session = Depends(get_db)):
    s = db.get(Skill, sid)
    if not s:
        raise HTTPException(404, "Skill not found")
    us = db.scalar(select(UserSkill).where(UserSkill.user_id == u.id, UserSkill.skill_id == sid))
    progress = 100 if data.status == "Completed" else data.progress
    if not us:
        us = UserSkill(user_id=u.id, skill_id=sid, status=data.status, progress=progress, notes=data.notes)
        db.add(us)
    else:
        us.status = data.status
        us.progress = progress
        us.notes = data.notes
        us.updated_at = datetime.now(timezone.utc)
    db.commit()
    return {"skill_id": sid, "status": us.status, "progress": us.progress, "notes": us.notes}


# ─── Personalized Learning & AI Roadmap ───────────────────────────────────────

@router.get("/api/learning/recommendations")
def get_learning_recommendations(u: User = Depends(current_user), db: Session = Depends(get_db)):
    all_skills = db.scalars(select(Skill)).all()
    user_skills = db.scalars(select(UserSkill).where(UserSkill.user_id == u.id)).all()
    us_map = {us.skill_id: us for us in user_skills}

    completed_skills = [s for s in all_skills if us_map.get(s.id) and us_map[s.id].status == "Completed"]
    in_progress_skills = [s for s in all_skills if us_map.get(s.id) and us_map[s.id].status == "Learning"]
    not_started_skills = [s for s in all_skills if not us_map.get(s.id) or us_map[s.id].status == "Not Started"]

    interests_text = (u.interests or "").lower()
    interest_tokens = [t.strip() for t in interests_text.replace(",", " ").split() if len(t.strip()) > 1]

    def skill_score(s: Skill) -> int:
        hay = f"{s.name} {s.category} {s.description}".lower()
        score = sum(3 for tok in interest_tokens if tok in hay)
        if s.difficulty == (u.skill_level or "Beginner"):
            score += 2
        return score

    recommended_skills = sorted(not_started_skills, key=skill_score, reverse=True)[:4]

    # Recommend projects matching user's skill level & completed skills
    all_ideas = db.scalars(select(ProjectIdea)).all()
    cmap = _cat_map(db)
    completed_names = {s.name.lower() for s in completed_skills}

    def idea_score(idea: ProjectIdea) -> int:
        score = 3 if idea.difficulty == (u.skill_level or "Beginner") else 1
        rec_low = (idea.recommended_skills or "").lower()
        score += sum(2 for cname in completed_names if cname in rec_low)
        score += sum(2 for tok in interest_tokens if tok in f"{idea.title} {idea.description} {rec_low}".lower())
        return score

    recommended_projects = sorted(all_ideas, key=idea_score, reverse=True)[:4]

    total_skills = len(all_skills) or 1
    overall_progress = round(
        sum(us_map[s.id].progress if s.id in us_map else 0 for s in all_skills) / total_skills
    )

    if in_progress_skills:
        nxt = in_progress_skills[0]
        next_activity = f"Continue learning '{nxt.name}' (currently {us_map[nxt.id].progress}% complete) and practice with a mini-project."
    elif recommended_skills:
        nxt = recommended_skills[0]
        next_activity = f"Start learning '{nxt.name}' ({nxt.difficulty}) to build momentum toward your {u.target_role or 'academic'} goals."
    else:
        next_activity = "Great job! Pick an Advanced project idea and submit it for teacher evaluation."

    return {
        "profile": {
            "interests": u.interests or "",
            "skill_level": u.skill_level or "Beginner",
            "target_role": u.target_role or "",
        },
        "stats": {
            "total_skills": len(all_skills),
            "completed_skills": len(completed_skills),
            "in_progress_skills": len(in_progress_skills),
            "overall_progress": overall_progress,
        },
        "recommended_skills": [
            {"id": s.id, "name": s.name, "category": s.category, "difficulty": s.difficulty, "description": s.description}
            for s in recommended_skills
        ],
        "recommended_projects": [idea_dict(i, cmap) for i in recommended_projects],
        "next_activity": next_activity,
    }


@router.post("/api/learning/ai-roadmap")
def generate_ai_roadmap(u: User = Depends(current_user), db: Session = Depends(get_db)):
    user_skills = db.scalars(select(UserSkill).where(UserSkill.user_id == u.id)).all()
    skill_map = {s.id: s.name for s in db.scalars(select(Skill)).all()}
    completed = [skill_map[us.skill_id] for us in user_skills if us.status == "Completed" and us.skill_id in skill_map]
    learning = [skill_map[us.skill_id] for us in user_skills if us.status == "Learning" and us.skill_id in skill_map]

    prompt = (
        f"Create a clear, structured 4-phase personalized learning roadmap for a university student.\n"
        f"Interests: {u.interests or 'General Software & AI'}\n"
        f"Current Skill Level: {u.skill_level or 'Beginner'}\n"
        f"Target Role: {u.target_role or 'Software / AI Engineer'}\n"
        f"Completed Skills: {', '.join(completed) if completed else 'None yet'}\n"
        f"Currently Learning: {', '.join(learning) if learning else 'None yet'}\n\n"
        f"Include: Phase 1-4 milestones, specific skills to master, recommended project type per phase, and weekly study tip."
    )
    fallback = (
        f"Personalized Learning Roadmap ({u.skill_level or 'Beginner'} -> {u.target_role or 'Software Engineer'}):\n"
        f"• Phase 1 (Foundations): Strengthen core programming (Python/JavaScript) and Problem Solving.\n"
        f"• Phase 2 (Core Stack): Master Web Development & Database Management; build 1 Beginner project.\n"
        f"• Phase 3 (Specialization): Explore Artificial Intelligence / App Development based on your interests ({u.interests or 'Software'}).\n"
        f"• Phase 4 (Capstone): Build an Intermediate/Advanced project, upload documentation, and request teacher evaluation."
    )
    roadmap, mode = generate_specialized_ai(prompt, fallback)
    return {"roadmap": roadmap, "mode": mode}


# ─── Admin Management & Activity Monitoring ───────────────────────────────────

@router.get("/api/students")
def list_students_for_assignment(u: User = Depends(current_user), db: Session = Depends(get_db)):
    require_teacher(u)
    students = db.scalars(select(User).where(User.role == "student").order_by(User.name)).all()
    return [{"id": s.id, "name": s.name, "email": s.email} for s in students]


@router.get("/api/admin/overview")
def admin_overview(u: User = Depends(current_user), db: Session = Depends(get_db)):
    require_admin(u)
    users = db.scalars(select(User)).all()
    projects = db.scalars(select(StudentProject)).all()
    skills = db.scalars(select(Skill)).all()
    categories = db.scalars(select(ProjectCategory)).all()
    assignments = db.scalars(select(ProjectAssignment)).all()
    activities = db.scalars(select(ProjectHistory).order_by(ProjectHistory.created_at.desc()).limit(15)).all()

    return {
        "students_count": sum(1 for x in users if x.role == "student"),
        "teachers_count": sum(1 for x in users if x.role == "teacher"),
        "admins_count": sum(1 for x in users if x.role == "admin"),
        "projects_count": len(projects),
        "completed_projects_count": sum(1 for p in projects if p.status == "Completed"),
        "skills_count": len(skills),
        "categories_count": len(categories),
        "project_assignments_count": len(assignments),
        "recent_activities": [
            {
                "id": a.id,
                "project_id": a.project_id,
                "actor_name": a.actor_name,
                "action": a.action,
                "details": a.details,
                "created_at": a.created_at.isoformat(),
            }
            for a in activities
        ],
    }


@router.get("/api/admin/users")
def admin_list_users(role: str | None = None, u: User = Depends(current_user), db: Session = Depends(get_db)):
    require_admin(u)
    q = select(User).order_by(User.created_at.desc())
    if role:
        q = q.where(User.role == role)
    users = db.scalars(q).all()
    return [
        {
            "id": x.id,
            "name": x.name,
            "email": x.email,
            "role": x.role,
            "is_active": getattr(x, "is_active", True),
            "skill_level": getattr(x, "skill_level", "Beginner"),
            "created_at": x.created_at.isoformat(),
        }
        for x in users
    ]


@router.patch("/api/admin/users/{uid}")
def admin_update_user(uid: int, data: AdminUserUpdateIn, u: User = Depends(current_user), db: Session = Depends(get_db)):
    require_admin(u)
    target = db.get(User, uid)
    if not target:
        raise HTTPException(404, "User not found")
    if target.id == u.id:
        if data.is_active is False:
            raise HTTPException(400, "You cannot deactivate your own admin account")
        if data.role and data.role != "admin":
            raise HTTPException(400, "You cannot demote your own admin account")
    if data.role is not None:
        target.role = data.role
    if data.is_active is not None:
        target.is_active = data.is_active
    db.commit()
    db.refresh(target)
    return {
        "id": target.id, "name": target.name, "email": target.email,
        "role": target.role, "is_active": target.is_active
    }


@router.get("/api/admin/activities")
def admin_activities(u: User = Depends(current_user), db: Session = Depends(get_db)):
    require_admin(u)
    rows = db.scalars(select(ProjectHistory).order_by(ProjectHistory.created_at.desc()).limit(50)).all()
    return [
        {
            "id": a.id, "project_id": a.project_id, "actor_name": a.actor_name,
            "action": a.action, "details": a.details, "created_at": a.created_at.isoformat()
        }
        for a in rows
    ]

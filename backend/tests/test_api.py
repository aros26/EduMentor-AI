import os
import tempfile
from pathlib import Path

# Use an isolated temporary database and upload folder for tests
_tmp_dir = tempfile.mkdtemp(prefix="edumentor_test_")
os.environ["DATABASE_URL"] = f"sqlite:///{Path(_tmp_dir) / 'test.db'}"
os.environ["UPLOAD_DIR"] = str(Path(_tmp_dir) / "uploads")
os.environ["SECRET_KEY"] = "test-secret-key-for-automated-suite"
os.environ["GEMINI_API_KEY"] = ""

from fastapi.testclient import TestClient  # noqa: E402
from app.main import app  # noqa: E402
from app.database import SessionLocal  # noqa: E402
from app.models import User  # noqa: E402
from app.security import hash_password  # noqa: E402

client = TestClient(app)


def _auth_header(token: str):
    return {"Authorization": f"Bearer {token}"}


def run_all_tests():
    # 1. Health
    r = client.get("/api/health")
    assert r.status_code == 200, r.text
    assert r.json()["status"] == "ok"

    # 2. Register Student & Teacher
    r = client.post("/api/auth/register", json={
        "name": "Alice Student", "email": "alice@example.com", "password": "Password123!", "role": "student"
    })
    assert r.status_code == 200, r.text
    student_token = r.json()["access_token"]
    student_id = r.json()["user"]["id"]

    r = client.post("/api/auth/register", json={
        "name": "Prof Bob", "email": "bob@example.com", "password": "Password123!", "role": "teacher"
    })
    assert r.status_code == 200, r.text
    teacher_token = r.json()["access_token"]

    # Create Admin directly in DB (no hardcoded creds in app code)
    db = SessionLocal()
    try:
        admin_user = User(
            name="Admin Carol", email="carol@example.com",
            password_hash=hash_password("AdminPass123!"), role="admin", is_active=True
        )
        db.add(admin_user)
        db.commit()
    finally:
        db.close()

    r = client.post("/api/auth/login", json={"email": "carol@example.com", "password": "AdminPass123!"})
    assert r.status_code == 200, r.text
    admin_token = r.json()["access_token"]

    # 3. RBAC Checks
    assert client.post("/api/courses", json={"code": "CS101", "title": "Intro"}, headers=_auth_header(student_token)).status_code == 403
    assert client.get("/api/admin/overview", headers=_auth_header(student_token)).status_code == 403
    assert client.get("/api/admin/overview", headers=_auth_header(teacher_token)).status_code == 403
    assert client.post("/api/project-categories", json={"name": "Robotics"}, headers=_auth_header(teacher_token)).status_code == 403

    # 4. Courses & Enrollments
    r = client.post("/api/courses", json={
        "code": "CSE-301", "title": "Software Engineering", "semester": "Fall 2026", "description": "Core SE"
    }, headers=_auth_header(teacher_token))
    assert r.status_code == 200, r.text
    course_id = r.json()["id"]

    r = client.post(f"/api/courses/{course_id}/enroll", headers=_auth_header(student_token))
    assert r.status_code == 200, r.text

    courses = client.get("/api/courses", headers=_auth_header(student_token)).json()
    assert any(c["id"] == course_id and c["enrolled"] is True for c in courses)

    # 5. Notices, Materials, Assignments & AI Helpers
    r = client.post("/api/notices", json={
        "title": "Midterm Exam Notice", "content": "Exam on Friday at 10 AM.", "priority": "urgent", "course_id": course_id
    }, headers=_auth_header(teacher_token))
    assert r.status_code == 200, r.text
    notice_id = r.json()["id"]

    r = client.post(f"/api/notices/{notice_id}/ai-summarize", headers=_auth_header(student_token))
    assert r.status_code == 200, r.text
    assert "summary" in r.json()

    r = client.post(
        "/api/materials",
        data={"title": "Week 1 Slides", "description": "Architecture intro", "course_id": str(course_id)},
        files={"file": ("slides.txt", b"Software architecture basics", "text/plain")},
        headers=_auth_header(teacher_token),
    )
    assert r.status_code == 200, r.text
    mat_id = r.json()["id"]

    r = client.post(f"/api/materials/{mat_id}/ai-study", headers=_auth_header(student_token))
    assert r.status_code == 200, r.text
    assert "study_guide" in r.json()

    r = client.post("/api/assignments", json={
        "title": "Lab 1", "description": "Submit UML diagram", "due_date": "2026-12-10", "course_id": course_id
    }, headers=_auth_header(teacher_token))
    assert r.status_code == 200, r.text
    assign_id = r.json()["id"]

    r = client.post(
        f"/api/assignments/{assign_id}/submit",
        files={"file": ("lab1.txt", b"UML Diagram Notes", "text/plain")},
        headers=_auth_header(student_token),
    )
    assert r.status_code == 200, r.text
    sub_id = r.json()["id"]

    r = client.patch(f"/api/submissions/{sub_id}/grade", json={
        "grade": "A+", "feedback": "Well structured!"
    }, headers=_auth_header(teacher_token))
    assert r.status_code == 200, r.text
    assert r.json()["grade"] == "A+"

    # 6. Project & Skill Development Module
    ideas = client.get("/api/project-ideas", headers=_auth_header(student_token)).json()
    assert len(ideas) >= 6

    r = client.post("/api/project-assignments", json={
        "title": "Capstone API", "description": "Build FastAPI service", "difficulty": "Intermediate",
        "deadline": "2026-12-20", "assigned_student_id": student_id
    }, headers=_auth_header(teacher_token))
    assert r.status_code == 200, r.text
    pa_id = r.json()["id"]

    r = client.post("/api/projects", json={
        "title": "Capstone API Implementation", "description": "FastAPI + SQL", "difficulty": "Intermediate",
        "assignment_id": pa_id, "status": "In Progress", "progress": 40
    }, headers=_auth_header(student_token))
    assert r.status_code == 200, r.text
    proj_id = r.json()["id"]

    r = client.post(
        f"/api/projects/{proj_id}/files",
        data={"title": "Design Doc"},
        files={"file": ("design.txt", b"System design", "text/plain")},
        headers=_auth_header(student_token),
    )
    assert r.status_code == 200, r.text
    assert len(r.json()["files"]) == 1

    r = client.put(f"/api/projects/{proj_id}", json={"status": "Submitted", "progress": 100}, headers=_auth_header(student_token))
    assert r.status_code == 200, r.text
    assert r.json()["status"] == "Submitted"

    r = client.post(f"/api/projects/{proj_id}/ai-mentor", headers=_auth_header(student_token))
    assert r.status_code == 200, r.text
    assert "advice" in r.json()

    r = client.post(f"/api/projects/{proj_id}/evaluate", json={
        "score": 94, "grade": "A+", "teacher_feedback": "Excellent architecture", "status": "Completed"
    }, headers=_auth_header(teacher_token))
    assert r.status_code == 200, r.text
    assert r.json()["score"] == 94

    # Skills & Personalized Learning
    skills = client.get("/api/skills", headers=_auth_header(student_token)).json()
    assert len(skills) >= 13
    py_skill = next(s for s in skills if s["name"] == "Python")

    r = client.put(f"/api/skills/{py_skill['id']}/progress", json={
        "status": "Completed", "progress": 100, "notes": "Mastered FastAPI"
    }, headers=_auth_header(student_token))
    assert r.status_code == 200, r.text

    r = client.put("/api/auth/profile", json={
        "interests": "Python, Artificial Intelligence, Web Development",
        "skill_level": "Intermediate",
        "target_role": "AI Engineer"
    }, headers=_auth_header(student_token))
    assert r.status_code == 200, r.text

    recs = client.get("/api/learning/recommendations", headers=_auth_header(student_token)).json()
    assert recs["stats"]["completed_skills"] == 1
    assert len(recs["recommended_skills"]) > 0
    assert len(recs["recommended_projects"]) > 0

    rm = client.post("/api/learning/ai-roadmap", headers=_auth_header(student_token))
    assert rm.status_code == 200, rm.text
    assert "roadmap" in rm.json()

    # 7. Admin Dashboard
    ov = client.get("/api/admin/overview", headers=_auth_header(admin_token)).json()
    assert ov["students_count"] == 1
    assert ov["teachers_count"] == 1
    assert ov["projects_count"] == 1

    r = client.post("/api/project-categories", json={"name": "Cloud & DevOps", "description": "Containers & CI/CD"}, headers=_auth_header(admin_token))
    assert r.status_code == 200, r.text

    r = client.post("/api/skills", json={"name": "Docker", "category": "Engineering Practices", "difficulty": "Intermediate"}, headers=_auth_header(admin_token))
    assert r.status_code == 200, r.text

    print("ALL BACKEND TESTS PASSED!")


if __name__ == "__main__":
    run_all_tests()

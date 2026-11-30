# EduMentor-AI — Smart Academic, Project & Skill Platform

A full-stack university learning, project management, and AI-powered skill development platform with **Student**, **Teacher**, and **Admin** portals.

## 🚀 Key Features

### 🧑‍🏫 Teacher Portal
- **Courses**: Create and manage academic courses with enrollment tracking.
- **Notice Board**: Post course-specific or general announcements (`Normal` / `Urgent`) with **AI Draft Content**.
- **Course Materials**: Upload lecture slides, PDFs, and study files for students.
- **Assignments & Grading**: Create assignments with deadlines, review student submissions, and assign grades & feedback.
- **Project Assignments & Evaluation**: Assign structured projects to all students or individuals, review deliverables, and evaluate with scores, grades, and feedback.

### 🎓 Student Portal
- **Courses**: Browse and enroll in courses.
- **Notices & Materials**: Read teacher notices with **AI Summarize**, download course materials, and generate **AI Study Guides**.
- **Assignments**: Submit assignment files and view teacher grades & feedback.
- **Project Management**: Browse Beginner/Intermediate/Advanced project ideas, accept teacher project assignments, create personal projects, upload project documents, track progress, and view project history & **AI Project Mentor** advice.
- **Skill Development & Personalized Learning**: Explore 13+ technical & professional skills (Java, Python, C, C++, JavaScript, Web Dev, App Dev, Database Management, AI, Machine Learning, Software Engineering, Communication Skills, Problem Solving), track progress, receive personalized recommendations, and generate an **AI Learning Roadmap**.
- **Thesis Roadmap, Meeting Notes, Deadlines & Resource Library**.

### 🛡️ Admin Portal
- Manage users (Students, Teachers, Admins) and account access.
- Manage project categories, skills catalog, and learning resources.
- Moderate project assignments and monitor platform-wide project activity.

### 🤖 AI Assistant (Google Gemini)
- Context-aware AI Assistant using your courses, projects, skills, notices, and assignments.
- Specialized AI tools: Notice Summarizer, Material Study Guide, AI Learning Roadmap, AI Project Mentor, and Teacher AI Draft Co-Pilot.

---

## ⚙️ Setup & Run

### 1. Backend Setup
```bash
cd backend
python -m venv .venv
.venv\Scripts\activate
pip install -r requirements.txt
copy .env.example .env
# Edit .env and add your GEMINI_API_KEY and SECRET_KEY
uvicorn app.main:app --reload
```
Backend runs at: `http://127.0.0.1:8000` (API docs at `/docs`).

### 2. Frontend Setup
```bash
cd frontend
npm install
npm run dev
```
Frontend runs at: `http://localhost:5173`.

### 3. Database & Migrations
- Default local database: SQLite (`edumentor.db`) with safe automatic schema upgrades on startup.
- PostgreSQL / Supabase migration scripts are located in `backend/migrations/001_upgrade_modules.sql` and `backend/migrations/002_seed_skills_and_projects.sql`.


## Digital Student Success Hub (Pro upgrade)

The upgraded app adds a unified Student Success Hub with:
- **AI Live Problem Solver:** Gemini-powered step-by-step help using the signed-in user's profile, thesis workspaces, enrolled courses and pending reminders as context. A transparent guided fallback is shown when Gemini is not configured.
- **Meeting notices:** teachers/admins can publish sessions for all users, students or teachers.
- **Personal deadlines:** users create, complete and delete reminders in their own account.
- **Digital resource library:** teachers/admins publish links to PDF, PPT, DOC, video, documentation and other resources.
- **Thesis roadmap:** seven practical phases from research-area selection to defense, with the student's saved thesis progress.
- **AI course planner:** Gemini compares a student's goals with the actual course catalogue; it does not silently enroll the student.

### Run locally (Windows PowerShell)

Terminal 1:
```powershell
cd backend
python -m venv .venv
.\\.venv\\Scripts\\Activate.ps1
pip install -r requirements.txt
Copy-Item .env.example .env
# Edit .env and add GEMINI_API_KEY=your_real_key (optional but required for Gemini answers)
python -m uvicorn app.main:app --reload --host 127.0.0.1 --port 8000
```

Terminal 2:
```powershell
cd frontend
npm install
npm run dev
```
Open the Vite URL (normally http://localhost:5173). API docs: http://127.0.0.1:8000/docs

### Important production checklist
This is a development-ready upgrade, not a fully hosted commercial SaaS deployment. Before selling or opening it publicly: configure PostgreSQL (not the included local SQLite DB), HTTPS, secure secret management, email verification/password reset, rate limiting, audit logs, backups, file scanning and private file storage, privacy/retention policy, accessibility review, automated tests, monitoring, and a real reminder delivery provider (email/push). Course registration recommendations are advisory only; official enrollment rules remain authoritative. The resource hub currently publishes secure external URLs; it does not upload files directly.

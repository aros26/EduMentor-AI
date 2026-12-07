# 🎓 EduMentor-AI v4.0 — AI-Powered Smart Academic Platform

> **Fully digital, AI-driven university platform** where every student problem has an AI solution. Powered by Google Gemini.

[![GitHub](https://img.shields.io/badge/GitHub-EduMentor--AI-blue)](https://github.com/aros26/EduMentor-AI)
[![Version](https://img.shields.io/badge/version-4.0.0-green)]()
[![AI](https://img.shields.io/badge/AI-Google%20Gemini-orange)]()
[![Stack](https://img.shields.io/badge/Stack-FastAPI%20%2B%20React%20%2B%20Supabase%20%2B%20MongoDB-purple)]()

---

## 🚀 What's New in v4.0

### 🔴 1. Meeting Live Problem Solver
Students can raise **live academic problems** during supervisor/group meetings and get instant AI solutions:
- **Root cause analysis** of the problem
- **Step-by-step solution** with actionable guidance
- **Resources to consult** (books, tools, references)
- **Next steps** and prevention tips
- Save solutions directly as **meeting notes**
- Full **AI Chat** mode with multi-turn memory
- Quick problem shortcuts (common meeting scenarios)

### ⏰ 2. Smart Deadline / Digital Reminder System
AI analyzes all deadlines and gives **personalized priority advice**:
- 🚨 Urgency classification (overdue / critical / soon / normal)
- 📊 AI deadline analysis with today's focus recommendation
- 🔔 **AI-generated personalized reminder texts** per task
- Filter by status (pending/done)
- Real-time urgency badges with days remaining

### 📂 3. Digital Resources (AI-Powered)
Complete digital resource library with AI intelligence:
- 🔍 **AI Resource Finder**: Enter any topic → AI recommends PPT, PDF, Docs, Videos, Tools
- Grid/List view toggle with search and type filters
- **AI Study Guide** generation for every uploaded file
- Star/favorite your best resources
- Supports PDF, PPT, DOCX, TXT, ZIP, PNG, JPG

### 🗺️ 4. Digital Thesis Roadmap (AI-Powered)
AI guides students through their entire research journey:
- 📅 **Full thesis roadmap** with week-by-week milestones
- 📄 **AI Chapter Outlines** for every thesis chapter
- Phase progress overview (Planning → Literature → Methodology → Development → Writing → Completed)
- Progress tracker with visual phase indicators
- Current phase focus with immediate action items

### 📚 5. Course Outline — AI Registration + Digital Syllabus
- 🎯 **AI Course Registration Advisor**: Based on interests, career goals, and skill level, AI recommends which courses to enroll in
- 📋 **AI Course Syllabus Generator**: Auto-generate complete 16-week professional syllabi with learning outcomes, assessment structure, and weekly schedule
- Courses shown as enrolled / available with one-click AI syllabus view

### 🛠️ 6. Project & Skill Development (Enhanced)
- 🚀 **AI Project Plan**: Full sprint plan, tech stack recommendation, task breakdown
- 🎯 **AI Career Skill Roadmap**: Month-by-month learning plan for target roles
- Portfolio project suggestions, certification guidance

### 🤖 7. AI Assistant Upgrade
- **Multi-turn conversation** with 6-message memory
- **Context modes**: general | thesis | projects | deadlines
- Personalized suggestions based on student role and data

---

## 🏗️ Tech Stack

| Layer | Technology |
|-------|-----------|
| **Backend** | FastAPI (Python) + SQLAlchemy |
| **Relational DB** | Supabase PostgreSQL (SQLite local fallback) |
| **Document DB** | MongoDB Atlas + PyMongo |
| **AI Engine** | Google Gemini API (`gemini-2.0-flash`) |
| **Frontend** | React + Vite + Lucide Icons |
| **Auth** | JWT Bearer Tokens + bcrypt |
| **Storage** | Local file storage (uploads/) |

---

## 📁 Project Structure

```
EduMentor-AI-Pro/
├── backend/
│   ├── app/
│   │   ├── main.py              # FastAPI app + all core APIs
│   │   ├── models.py            # SQLAlchemy models
│   │   ├── schemas.py           # Pydantic schemas
│   │   ├── database.py          # Supabase/PostgreSQL (SQLite local fallback)
│   │   ├── services/mongo_service.py # MongoDB connection + indexes
│   │   ├── routers/mongo_data.py # MongoDB document APIs
│   │   ├── security.py          # JWT + bcrypt
│   │   ├── deps.py              # Dependencies
│   │   ├── services/
│   │   │   └── gemini_service.py  # Google Gemini AI
│   │   └── routers/
│   │       ├── courses.py        # Course management
│   │       ├── projects_skills.py # Projects & skills
│   │       └── ai_features.py    # 🆕 All AI endpoints
│   ├── requirements.txt
│   └── uploads/
└── frontend/
    ├── src/
    │   ├── App.jsx              # Main app + all components
    │   ├── api.js               # API client
    │   ├── style.css            # Core styles
    │   ├── style-extra.css      # 🆕 New feature styles
    │   └── components/
    │       ├── CoursesModule.jsx      # 🆕 AI registration + syllabus
    │       ├── MeetingModule.jsx      # 🆕 Live problem solver + chat
    │       ├── DeadlineModule.jsx     # 🆕 Smart deadlines + reminders
    │       ├── ResourcesModule.jsx    # 🆕 Digital resources library
    │       ├── ThesisModule.jsx       # 🆕 AI thesis roadmap
    │       ├── ProjectsModule.jsx     # Projects & ideas
    │       ├── SkillsLearningModule.jsx # Skills & AI paths
    │       └── AdminModule.jsx        # Admin console
    ├── package.json
    └── vite.config.js
```

---

## ⚙️ Setup & Run

### 1. Backend
```bash
cd backend
pip install -r requirements.txt
# Edit .env and add your GEMINI_API_KEY
python -m uvicorn app.main:app --reload --port 8000
```

### 2. Frontend
```bash
cd frontend
npm install
npm run dev
# Opens at http://localhost:5173
```

### 3. Environment Variables (backend/.env)
```env
GEMINI_API_KEY=your_key_here
GEMINI_MODEL=gemini-2.0-flash
SECRET_KEY=your_secret_key_here
```

---

## 🔑 New AI API Endpoints (v4.0)

| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | `/api/ai/meeting/solve` | 🆕 Live meeting problem solver |
| POST | `/api/ai/deadline/analyze` | 🆕 Smart deadline AI analysis |
| POST | `/api/ai/deadline/reminder-text` | 🆕 AI reminder generator |
| POST | `/api/ai/resources/recommend` | 🆕 Digital resource finder |
| POST | `/api/ai/resources/summarize-material` | 🆕 AI study pack generator |
| POST | `/api/ai/thesis/roadmap` | 🆕 Full thesis roadmap |
| POST | `/api/ai/thesis/chapter-outline` | 🆕 Chapter outline generator |
| POST | `/api/ai/course/recommend-registration` | 🆕 AI course advisor |
| POST | `/api/ai/course/generate-syllabus` | 🆕 AI syllabus generator |
| POST | `/api/ai/skill/career-roadmap` | 🆕 Career skill roadmap |
| POST | `/api/ai/project/ai-plan` | 🆕 AI project execution plan |
| POST | `/api/ai/chat` | 🆕 Multi-turn AI chat |

---

## 👥 User Roles

| Role | Capabilities |
|------|-------------|
| **Student** | Meeting solver, deadlines, thesis roadmap, resources, AI registration, projects, skills |
| **Teacher** | Course management, AI syllabus, notice board, assignments, grade management |
| **Admin** | Full platform control, user management, all features |

---

## 🎯 All Student Problems Solved

| Problem | Solution in EduMentor-AI |
|---------|--------------------------|
| Confused in a meeting | Live Problem Solver → instant AI solution |
| Missing deadlines | Smart Deadline Analyzer → today's priority |
| Need study resources | AI Resource Finder → PPT, PDF, Videos, Tools |
| Thesis feels overwhelming | AI Thesis Roadmap → week-by-week plan |
| Don't know which course to take | AI Course Registration Advisor |
| Course has no syllabus | AI Syllabus Generator → full 16-week plan |
| Career skills unclear | AI Career Roadmap → month-by-month plan |
| Project planning stuck | AI Project Plan → sprint plan + tech stack |
| General academic questions | AI Assistant → multi-turn Gemini chat |

---

## 📄 License
MIT License — EduMentor-AI v4.0 © 2026


## Dual Database Architecture (Supabase + MongoDB)

EduMentor-AI uses two databases with separate responsibilities:

- **Supabase PostgreSQL (system of record):** users, authentication-related profile data, courses, enrollments, notices, assignments, submissions, thesis records, projects, skills, reminders, and other relational records. Existing SQLAlchemy models and relational APIs continue to use this database.
- **MongoDB Atlas (document store):** AI conversation transcripts, meeting notes/transcripts, and knowledge-document source text/chunks. These records are user-scoped and accessed through authenticated `/api/mongo/*` endpoints.

### Configure Supabase PostgreSQL

1. Open the Supabase project dashboard and select **Connect**.
2. Copy the PostgreSQL connection URI for SQLAlchemy/your Python backend. Use the database password; URL-encode special characters in it.
3. Put it in `backend/.env` as `SUPABASE_DB_URL=postgresql+psycopg://...`. Do not use the Supabase project HTTPS URL or anon key as a SQLAlchemy database URL.
4. Keep `DATABASE_URL=sqlite:///./edumentor.db` only as a local fallback. When `SUPABASE_DB_URL` is set, it takes priority.
5. Apply the SQL scripts in `backend/migrations/` to the Supabase database if those migrations are needed for your deployed schema. Back up existing data before applying migrations.

### Configure MongoDB Atlas

1. Create a MongoDB Atlas cluster and a database user.
2. In **Network Access**, allow the IP address of the machine/server running the backend. Avoid opening access to everyone for production.
3. Select **Connect > Drivers > Python**, copy the connection URI, and set `MONGODB_URI` in `backend/.env`.
4. Set `MONGODB_DATABASE=edumentor_ai`. The backend creates required indexes automatically.

### Install and run

```powershell
cd backend
.\.venv\Scripts\Activate.ps1
pip install -r requirements.txt
# Copy .env.example to .env and configure both database URLs
python -m uvicorn app.main:app --reload --host 127.0.0.1 --port 8000
```

Check `GET /api/health` to see whether MongoDB is configured and connected. The app can still start without MongoDB, but MongoDB endpoints return HTTP 503 until `MONGODB_URI` is configured. Existing SQLite records are not copied automatically into Supabase; export/import or a dedicated migration is required if you need to preserve local data.

### MongoDB API endpoints

- `POST/GET/DELETE /api/mongo/conversations` — save, list, and delete the signed-in user's AI conversation history.
- `POST/GET/DELETE /api/mongo/meeting-notes` — save and list meeting summaries, action items, and transcripts.
- `POST/GET/DELETE /api/mongo/knowledge-documents` — store knowledge document metadata and split source text into chunks.

All endpoints require the existing bearer token. A user can only access their own MongoDB documents. Knowledge chunks are stored for a future RAG retrieval step; **vector embeddings and semantic/vector search are not enabled by this database integration alone**.

### Important security notes

- Never commit `backend/.env`, database passwords, MongoDB URIs, or API keys.
- Keep `.env.example` limited to blank placeholders.
- Do not store passwords or authentication tokens in MongoDB conversation messages.
- Use TLS-enabled Atlas/Supabase connections and restrict database network access in production.

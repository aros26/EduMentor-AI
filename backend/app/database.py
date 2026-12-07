import os
from sqlalchemy import create_engine, inspect, text
from sqlalchemy.orm import sessionmaker, DeclarativeBase

# Supabase is the relational system of record. Use the PostgreSQL connection
# string from Supabase Dashboard > Connect, not the project HTTPS URL.
DATABASE_URL = os.getenv("SUPABASE_DB_URL") or os.getenv("DATABASE_URL", "sqlite:///./edumentor.db")
connect_args = {"check_same_thread": False} if DATABASE_URL.startswith("sqlite") else {}
engine = create_engine(DATABASE_URL, connect_args=connect_args)
SessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)


class Base(DeclarativeBase):
    pass


def get_db():
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()


def ensure_schema_updates():
    """Safely add new columns to existing tables without overwriting data."""
    insp = inspect(engine)
    existing_tables = set(insp.get_table_names())

    column_migrations = {
        "users": [
            ("is_active", "BOOLEAN DEFAULT TRUE"),
            ("interests", "TEXT DEFAULT ''"),
            ("skill_level", "VARCHAR(30) DEFAULT 'Beginner'"),
            ("target_role", "VARCHAR(120) DEFAULT ''"),
        ],
        "notices": [
            ("course_id", "INTEGER"),
            ("attachment", "VARCHAR(255) DEFAULT ''"),
        ],
        "course_materials": [
            ("course_id", "INTEGER"),
        ],
        "assignments": [
            ("course_id", "INTEGER"),
        ],
        "submissions": [
            ("grade", "VARCHAR(20) DEFAULT ''"),
            ("feedback", "TEXT DEFAULT ''"),
            ("evaluated_at", "DATETIME"),
        ],
    }

    with engine.begin() as conn:
        for table, cols in column_migrations.items():
            if table not in existing_tables:
                continue
            existing_cols = {c["name"] for c in insp.get_columns(table)}
            for col_name, col_def in cols:
                if col_name not in existing_cols:
                    conn.execute(text(f"ALTER TABLE {table} ADD COLUMN {col_name} {col_def}"))


def seed_initial_data():
    """Seed default categories, skills, learning resources, and project ideas if empty."""
    from .models import ProjectCategory, Skill, LearningResource, ProjectIdea

    db = SessionLocal()
    try:
        if db.query(ProjectCategory).count() == 0:
            categories = [
                ProjectCategory(name="Web Development", description="Full-stack, frontend, and backend web applications"),
                ProjectCategory(name="App Development", description="Android, iOS, and cross-platform mobile apps"),
                ProjectCategory(name="Artificial Intelligence & ML", description="Machine learning, NLP, computer vision, and AI agents"),
                ProjectCategory(name="Database & Systems", description="Database design, distributed systems, and backend engineering"),
                ProjectCategory(name="Software Engineering", description="Architecture, testing, DevOps, and enterprise tooling"),
            ]
            db.add_all(categories)
            db.commit()

        if db.query(Skill).count() == 0:
            skills_data = [
                ("Java", "Programming Languages", "Object-oriented programming, data structures, and backend services with Java.", "Beginner"),
                ("Python", "Programming Languages", "Versatile programming for web backends, automation, data science, and AI.", "Beginner"),
                ("C", "Programming Languages", "Systems programming, memory management, and algorithmic foundations.", "Beginner"),
                ("C++", "Programming Languages", "High-performance computing, STL, competitive programming, and OOP.", "Intermediate"),
                ("JavaScript", "Programming Languages", "Modern ES6+ programming for interactive web apps and Node.js.", "Beginner"),
                ("Web Development", "Technical Domains", "HTML5, CSS3, React, REST APIs, and responsive full-stack architecture.", "Beginner"),
                ("App Development", "Technical Domains", "Cross-platform mobile application design, state management, and APIs.", "Intermediate"),
                ("Database Management", "Technical Domains", "Relational modeling, SQL optimization, indexing, and PostgreSQL/Supabase.", "Intermediate"),
                ("Artificial Intelligence", "AI & Data", "LLM integration, prompt engineering, RAG, and intelligent agents.", "Intermediate"),
                ("Machine Learning", "AI & Data", "Supervised/unsupervised learning, feature engineering, and model evaluation.", "Advanced"),
                ("Software Engineering", "Engineering Practices", "SDLC, Git workflows, clean architecture, unit testing, and CI/CD.", "Intermediate"),
                ("Communication Skills", "Professional Skills", "Technical writing, presentations, documentation, and team collaboration.", "Beginner"),
                ("Problem Solving", "Professional Skills", "Algorithmic thinking, debugging strategies, and analytical decomposition.", "Beginner"),
            ]
            skill_objs = [Skill(name=n, category=c, description=d, difficulty=diff) for n, c, d, diff in skills_data]
            db.add_all(skill_objs)
            db.commit()

            # Add starter learning resources for key skills
            skill_map = {s.name: s.id for s in db.query(Skill).all()}
            resources = [
                LearningResource(skill_id=skill_map["Python"], title="Official Python Tutorial", resource_type="Documentation", url="https://docs.python.org/3/tutorial/", description="Core Python syntax, data structures, and modules."),
                LearningResource(skill_id=skill_map["JavaScript"], title="MDN JavaScript Guide", resource_type="Documentation", url="https://developer.mozilla.org/en-US/docs/Web/JavaScript/Guide", description="Comprehensive modern JavaScript reference."),
                LearningResource(skill_id=skill_map["Web Development"], title="FastAPI + React Full-Stack Guide", resource_type="Article", url="https://fastapi.tiangolo.com/tutorial/", description="Building fast REST APIs with FastAPI."),
                LearningResource(skill_id=skill_map["Database Management"], title="PostgreSQL & SQL Indexing Essentials", resource_type="Course", url="https://www.postgresql.org/docs/current/tutorial.html", description="Relational schema design and query optimization."),
                LearningResource(skill_id=skill_map["Artificial Intelligence"], title="Google Gemini API Developer Guide", resource_type="Documentation", url="https://ai.google.dev/gemini-api/docs", description="Prompting, structured outputs, and AI integration."),
                LearningResource(skill_id=skill_map["Machine Learning"], title="Scikit-Learn User Guide", resource_type="Documentation", url="https://scikit-learn.org/stable/user_guide.html", description="Classification, regression, and model validation."),
                LearningResource(skill_id=skill_map["Problem Solving"], title="Algorithmic Problem Solving Patterns", resource_type="Practice", url="https://neetcode.io/roadmap", description="Step-by-step data structures and algorithms roadmap."),
            ]
            db.add_all(resources)
            db.commit()

        if db.query(ProjectIdea).count() == 0:
            cats = {c.name: c.id for c in db.query(ProjectCategory).all()}
            ideas = [
                ProjectIdea(
                    title="Personal Study Planner & Pomodoro Tracker",
                    description="Build a responsive task manager with study timers, priority tags, and daily progress analytics.",
                    requirements="User authentication, CRUD for tasks, timer state persistence, and responsive layout.",
                    difficulty="Beginner",
                    category_id=cats.get("Web Development"),
                    recommended_skills="JavaScript, Web Development, Database Management",
                    estimated_hours=15,
                ),
                ProjectIdea(
                    title="Student Grade & GPA Analytics CLI + Web Tool",
                    description="Create a GPA calculator and semester grade predictor with CSV export.",
                    requirements="Input validation, GPA calculation logic, clean UI, and exportable summary.",
                    difficulty="Beginner",
                    category_id=cats.get("Software Engineering"),
                    recommended_skills="Python, Problem Solving, Communication Skills",
                    estimated_hours=12,
                ),
                ProjectIdea(
                    title="AI Lecture Note Summarizer & Quiz Generator",
                    description="Upload lecture notes or text and use an LLM to generate concise summaries and practice MCQs.",
                    requirements="File upload/text extraction, Gemini AI integration, interactive quiz UI, and score tracking.",
                    difficulty="Intermediate",
                    category_id=cats.get("Artificial Intelligence & ML"),
                    recommended_skills="Python, Artificial Intelligence, Web Development",
                    estimated_hours=30,
                ),
                ProjectIdea(
                    title="Campus Event & Club Management Mobile App",
                    description="Design a cross-platform app for event RSVPs, schedules, and push reminders.",
                    requirements="Event feed, RSVP system, role-based organizer view, and calendar sync.",
                    difficulty="Intermediate",
                    category_id=cats.get("App Development"),
                    recommended_skills="App Development, JavaScript, Database Management",
                    estimated_hours=35,
                ),
                ProjectIdea(
                    title="Real-Time Collaborative Code Review & Mentoring Platform",
                    description="A full-stack platform with inline code comments, AI bug detection, and rubric grading.",
                    requirements="Role-based auth, real-time or polling updates, AI review assistant, and audit history.",
                    difficulty="Advanced",
                    category_id=cats.get("Software Engineering"),
                    recommended_skills="Software Engineering, Web Development, Artificial Intelligence, Database Management",
                    estimated_hours=60,
                ),
                ProjectIdea(
                    title="Predictive Student Performance & Early Warning ML System",
                    description="Train a machine learning model to identify at-risk students and recommend personalized study plans.",
                    requirements="Data preprocessing, model training & evaluation, REST API serving, and dashboard charts.",
                    difficulty="Advanced",
                    category_id=cats.get("Artificial Intelligence & ML"),
                    recommended_skills="Python, Machine Learning, Database Management, Communication Skills",
                    estimated_hours=55,
                ),
            ]
            db.add_all(ideas)
            db.commit()
    finally:
        db.close()

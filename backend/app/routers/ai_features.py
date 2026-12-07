"""
EduMentor-AI — Advanced AI Feature Routers
Meeting Live Problem Solver, Smart Deadlines, Digital Resources,
Thesis Roadmap AI, AI-based Course Registration & Syllabus
"""
from fastapi import APIRouter, Depends, HTTPException, Form
from sqlalchemy.orm import Session
from sqlalchemy import select
from datetime import datetime, timezone
from ..database import get_db
from ..deps import current_user
from ..models import (
    User, Thesis, Entry, Assignment, Submission, Course,
    CourseEnrollment, StudentProject
)
from ..services.gemini_service import generate_specialized_ai

router = APIRouter(prefix="/api/ai", tags=["AI Features"])


# ─── 1. MEETING LIVE PROBLEM SOLVER ──────────────────────────────────────────

@router.post("/meeting/solve")
def meeting_live_solver(
    problem: str = Form(...),
    meeting_title: str = Form(""),
    u: User = Depends(current_user),
    db: Session = Depends(get_db)
):
    """AI solves a student's live problem raised in a meeting/thesis session."""
    if not problem.strip():
        raise HTTPException(400, "Please describe your problem.")

    # Build context from student's existing meetings & thesis
    theses = db.scalars(select(Thesis).where(Thesis.owner_id == u.id).limit(5)).all()
    entries = db.scalars(
        select(Entry).where(Entry.owner_id == u.id, Entry.kind == "meeting").limit(5)
    ).all()

    context = ""
    if theses:
        context += "Student's thesis topics: " + "; ".join(t.title for t in theses) + "\n"
    if entries:
        context += "Recent meeting notes: " + "; ".join(e.title for e in entries) + "\n"

    prompt = f"""You are EduMentor-AI, an expert academic mentor for university students.

A student named {u.name} has raised a live problem during a meeting session titled: "{meeting_title or 'Academic Discussion'}".

Student Context:
{context if context else "New student, no prior context."}

LIVE PROBLEM:
{problem}

Please provide:
1. 🔍 **Root Cause Analysis** – What is the core issue?
2. ✅ **Immediate Solution** – Step-by-step fix or action plan
3. 📚 **Resources to Consult** – Books, tools, or references
4. 🚀 **Next Steps** – What the student should do after this meeting
5. 💡 **Prevention Tip** – How to avoid this problem in future

Be specific, practical, and encouraging. Format with clear headings."""

    fallback = f"""Meeting Problem Solution for: {problem[:100]}

1. 🔍 Root Cause: Identify the specific gap in understanding or process.
2. ✅ Immediate Solution: Break the problem into smaller parts and tackle each one methodically.
3. 📚 Resources: Consult your course textbook, online documentation, and ask your supervisor.
4. 🚀 Next Steps: Schedule a follow-up meeting and document your progress.
5. 💡 Prevention: Keep a problem log and review it before each meeting."""

    solution, mode = generate_specialized_ai(prompt, fallback)
    return {
        "solution": solution,
        "mode": mode,
        "meeting_title": meeting_title,
        "problem_summary": problem[:200]
    }


# ─── 2. SMART DEADLINE / REMINDER AI ────────────────────────────────────────

@router.post("/deadline/analyze")
def deadline_ai_analysis(
    u: User = Depends(current_user),
    db: Session = Depends(get_db)
):
    """AI analyzes all upcoming deadlines and gives personalized priority advice."""
    tasks = db.scalars(
        select(Entry).where(
            Entry.owner_id == u.id,
            Entry.kind == "task",
            Entry.completed == False
        ).order_by(Entry.created_at.desc())
    ).all()

    assignments = db.scalars(select(Assignment)).all()
    submitted_ids = {
        s.assignment_id for s in db.scalars(
            select(Submission).where(Submission.student_id == u.id)
        ).all()
    }
    pending_assignments = [a for a in assignments if a.id not in submitted_ids]

    if not tasks and not pending_assignments:
        return {
            "analysis": "🎉 You have no pending deadlines! Great job staying on top of your work.",
            "priority_list": [],
            "total_pending": 0,
            "mode": "smart-fallback"
        }

    today = datetime.now(timezone.utc).date()
    items_text = ""
    priority_list = []

    for t in tasks:
        due = ""
        urgency = "normal"
        if t.due_date:
            try:
                due_dt = datetime.strptime(t.due_date, "%Y-%m-%d").date()
                days_left = (due_dt - today).days
                due = f"Due in {days_left} days ({t.due_date})"
                urgency = "urgent" if days_left <= 2 else "soon" if days_left <= 7 else "normal"
            except Exception:
                due = t.due_date
        priority_list.append({
            "type": "task",
            "title": t.title,
            "due": due,
            "urgency": urgency,
            "content": t.content
        })
        items_text += f"- Task: {t.title} | {due} | {t.content[:80]}\n"

    for a in pending_assignments:
        if a.due_date:
            try:
                due_dt = datetime.strptime(a.due_date, "%Y-%m-%d").date()
                days_left = (due_dt - today).days
                urgency = "urgent" if days_left <= 2 else "soon" if days_left <= 7 else "normal"
                priority_list.append({
                    "type": "assignment",
                    "title": a.title,
                    "due": f"Due in {days_left} days ({a.due_date})",
                    "urgency": urgency,
                    "content": a.description[:80]
                })
                items_text += f"- Assignment: {a.title} | Due {days_left} days | {a.description[:80]}\n"
            except Exception:
                pass

    prompt = f"""You are EduMentor-AI, a smart academic deadline manager.

Today's date: {today}
Student: {u.name}

PENDING DEADLINES:
{items_text if items_text else "No items found."}

Provide:
1. 🚨 **Urgent (0-2 days)** – Items needing immediate attention
2. ⚡ **This Week (3-7 days)** – Plan these now
3. 📅 **Upcoming (7+ days)** – Schedule ahead
4. 💡 **Study Strategy** – Time management tip for this student
5. 🎯 **Today's Focus** – The ONE most important thing to do today

Keep it motivating and actionable."""

    fallback = f"""Deadline Analysis for {u.name}:

You have {len(priority_list)} pending items. Focus on the nearest due dates first.
Use the Pomodoro technique (25 min work / 5 min break) for maximum productivity.
Today's focus: Start with your most urgent item and complete at least one task before moving to the next."""

    analysis, mode = generate_specialized_ai(prompt, fallback)
    return {
        "analysis": analysis,
        "priority_list": sorted(priority_list, key=lambda x: x["urgency"] == "urgent", reverse=True),
        "total_pending": len(priority_list),
        "mode": mode
    }


@router.post("/deadline/reminder-text")
def generate_reminder_text(
    task_title: str = Form(...),
    due_date: str = Form(""),
    task_type: str = Form("task"),
    u: User = Depends(current_user),
):
    """Generate a smart AI reminder message for a deadline."""
    prompt = f"""Generate a friendly but firm academic reminder for:
Task: {task_title}
Due: {due_date or 'soon'}
Type: {task_type}
Student: {u.name}

Write a 2-3 sentence motivating reminder that includes:
- The task name and due date
- A encouraging action prompt
- A brief tip

Keep it friendly and professional."""

    fallback = f"⏰ Reminder: '{task_title}' is due {due_date or 'soon'}. Stay focused, {u.name.split()[0]}! Start now and break it into small steps — you've got this! 💪"
    text, mode = generate_specialized_ai(prompt, fallback)
    return {"reminder_text": text, "mode": mode}


# ─── 3. DIGITAL RESOURCES AI ─────────────────────────────────────────────────

@router.post("/resources/recommend")
def recommend_resources(
    topic: str = Form(...),
    resource_type: str = Form("all"),  # all | ppt | pdf | docs | video | tools
    level: str = Form("undergraduate"),
    u: User = Depends(current_user),
):
    """AI recommends digital learning resources for any topic."""
    if not topic.strip():
        raise HTTPException(400, "Please enter a topic.")

    type_filter = ""
    if resource_type != "all":
        type_filter = f"Focus specifically on {resource_type.upper()} resources."

    prompt = f"""You are EduMentor-AI, a digital learning resource curator for university students.

Topic: {topic}
Level: {level}
Student: {u.name}
{type_filter}

Recommend structured digital learning resources:

📊 **PPT / Presentation Resources**
- List 3 specific slideshare/Google Slides/presentation sources

📄 **PDF / Documents**
- List 3 specific research papers, e-books, or PDF guides (with realistic URLs or sources)

📹 **Video / Online Courses**
- List 3 YouTube channels, Coursera, edX, or Udemy courses

🛠️ **Tools & Software**
- List 3 practical tools to use while studying this topic

📚 **Books & References**
- List 2-3 key textbooks or reference materials

💡 **Quick Study Tips** for {topic}

For each resource, include: Name, Source/Platform, and what it's best for.
Make resources specific and actionable, not generic."""

    fallback = f"""Digital Resources for: {topic}

📊 PPT Resources: SlideShare.net, Google Scholar presentations, ResearchGate slideshows
📄 PDF Resources: Google Scholar, Academia.edu, ResearchGate, ArXiv.org
📹 Videos: YouTube edu channels, Coursera free courses, Khan Academy, MIT OpenCourseWare
🛠️ Tools: Notion (notes), Zotero (citations), Mendeley (papers), Canva (presentations)
📚 Books: Search "{topic} textbook" on Google Books or your university library portal"""

    result, mode = generate_specialized_ai(prompt, fallback)
    return {
        "resources": result,
        "topic": topic,
        "resource_type": resource_type,
        "mode": mode
    }


@router.post("/resources/summarize-material")
def ai_summarize_uploaded_material(
    material_title: str = Form(...),
    material_description: str = Form(""),
    course_name: str = Form(""),
    u: User = Depends(current_user),
):
    """AI creates a detailed study summary and quiz for uploaded course material."""
    prompt = f"""You are EduMentor-AI creating a comprehensive study guide.

Course Material: {material_title}
Course: {course_name or 'General'}
Description: {material_description or 'No description provided'}

Create a full study pack:

📋 **Executive Summary** (3-4 sentences overview)

🎯 **Key Learning Objectives** (5 bullet points)

📖 **Core Concepts** (Explain 5 main concepts in simple terms)

🧠 **Self-Assessment Quiz** (5 MCQ questions with answers)

✍️ **Practice Exercise** (1 hands-on task to apply knowledge)

🔗 **Connection to Real World** (How does this apply in professional life?)

Format clearly with emojis and headers."""

    fallback = f"""Study Guide: {material_title}

📋 Summary: This material covers key concepts related to {material_title}.
Study it systematically and take notes on the main points.

🎯 Objectives: Understand core concepts, apply them practically, and prepare for assessment.

📖 Core Concepts: Review the material sections systematically.

🧠 Self-Quiz: 1) What is the main topic? 2) How does it apply? 3) What are the key terms?

✍️ Practice: Summarize the material in your own words."""

    guide, mode = generate_specialized_ai(prompt, fallback)
    return {"study_guide": guide, "mode": mode, "material": material_title}


# ─── 4. THESIS ROADMAP AI ────────────────────────────────────────────────────

@router.post("/thesis/roadmap")
def generate_thesis_roadmap(
    thesis_title: str = Form(...),
    research_topic: str = Form(""),
    current_status: str = Form("Planning"),
    current_progress: int = Form(0),
    u: User = Depends(current_user),
):
    """Generate a detailed AI-powered thesis roadmap with milestones."""
    prompt = f"""You are EduMentor-AI, an expert thesis advisor for university students.

Student: {u.name}
Thesis Title: {thesis_title}
Research Topic: {research_topic or thesis_title}
Current Status: {current_status}
Current Progress: {current_progress}%

Generate a comprehensive, actionable thesis roadmap:

🗺️ **THESIS ROADMAP: {thesis_title}**

📍 **Phase 1: Planning & Proposal** (Weeks 1-2)
- Key tasks and deliverables

📚 **Phase 2: Literature Review** (Weeks 3-5)
- Research strategy and key areas

🔬 **Phase 3: Research Methodology** (Weeks 6-8)
- Methods, tools, data collection

💻 **Phase 4: Development/Implementation** (Weeks 9-14)
- Building, testing, iterating

✍️ **Phase 5: Writing & Analysis** (Weeks 15-18)
- Chapter structure, writing tips

📊 **Phase 6: Review & Submission** (Weeks 19-20)
- Final checks, formatting, submission

🎯 **Current Status: {current_status} ({current_progress}%)**
- What to focus on RIGHT NOW
- Next 3 immediate action items

⚠️ **Common Pitfalls** to avoid at this stage

📌 **Weekly Milestone Tracker** (brief list)

Make it specific to the thesis topic and current phase."""

    fallback = f"""Thesis Roadmap: {thesis_title}

Phase 1 (Planning): Define research question, write proposal, get supervisor approval.
Phase 2 (Literature Review): Read 20+ papers, identify research gap, build bibliography.
Phase 3 (Methodology): Design research approach, choose tools, plan data collection.
Phase 4 (Development): Build your system/model, collect data, run experiments.
Phase 5 (Writing): Write chapters systematically, get supervisor feedback.
Phase 6 (Submission): Proofread, format, submit final thesis.

Current Focus ({current_status}): Complete current phase tasks before moving forward."""

    roadmap, mode = generate_specialized_ai(prompt, fallback)
    return {
        "roadmap": roadmap,
        "thesis_title": thesis_title,
        "current_phase": current_status,
        "progress": current_progress,
        "mode": mode
    }


@router.post("/thesis/chapter-outline")
def generate_thesis_chapter(
    thesis_title: str = Form(...),
    chapter_name: str = Form(...),
    u: User = Depends(current_user),
):
    """Generate a detailed outline for a specific thesis chapter."""
    prompt = f"""Generate a detailed chapter outline for a university thesis.

Thesis: {thesis_title}
Chapter: {chapter_name}
Student: {u.name}

Provide:
1. Chapter introduction paragraph
2. Main sections with sub-headings (5-7 sections)
3. Key arguments or analysis points for each section
4. Suggested word count per section
5. References to include
6. Writing tips specific to this chapter

Be academic, structured, and practical."""

    fallback = f"""Chapter Outline: {chapter_name}
For thesis: {thesis_title}

1. Introduction to this chapter
2. Background and context
3. Main analysis sections (3-4 subsections)
4. Discussion and findings
5. Chapter summary and link to next chapter

Suggested length: 3,000-5,000 words
Focus on academic writing style with proper citations."""

    outline, mode = generate_specialized_ai(prompt, fallback)
    return {"outline": outline, "chapter": chapter_name, "mode": mode}


# ─── 5. AI-BASED COURSE REGISTRATION ────────────────────────────────────────

@router.post("/course/recommend-registration")
def ai_course_registration_advice(
    student_interests: str = Form(""),
    target_career: str = Form(""),
    skill_level: str = Form("Beginner"),
    current_semester: str = Form(""),
    u: User = Depends(current_user),
    db: Session = Depends(get_db)
):
    """AI recommends which courses to register for based on student profile."""
    # Get available courses
    courses = db.scalars(select(Course)).all()
    enrolled_ids = {
        e.course_id for e in db.scalars(
            select(CourseEnrollment).where(CourseEnrollment.student_id == u.id)
        ).all()
    }

    available = [c for c in courses if c.id not in enrolled_ids]
    enrolled = [c for c in courses if c.id in enrolled_ids]

    course_list = "\n".join([
        f"- [{c.code}] {c.title} ({c.semester}) — {c.description[:100]}"
        for c in available
    ]) or "No courses currently available."

    enrolled_list = "\n".join([f"- [{c.code}] {c.title}" for c in enrolled]) or "None yet."

    interests = student_interests or getattr(u, "interests", "") or "General studies"
    career = target_career or getattr(u, "target_role", "") or "career development"
    level = skill_level or getattr(u, "skill_level", "Beginner")

    prompt = f"""You are EduMentor-AI, an intelligent academic course advisor.

Student Profile:
- Name: {u.name}
- Interests: {interests}
- Target Career: {career}
- Skill Level: {level}
- Current Semester: {current_semester or 'Not specified'}

Currently Enrolled:
{enrolled_list}

Available Courses to Register:
{course_list}

Provide personalized registration advice:

🎯 **Top Course Recommendations** (rank the best 3-5 courses with reasons)

📊 **Learning Path** – How these courses build on each other

⚠️ **Courses to Avoid This Semester** – If workload is too heavy or not aligned

💡 **Registration Strategy** – Tips for balancing coursework

🚀 **Career Alignment** – How these choices lead to {career}

Be specific about which course codes to pick and why."""

    fallback = f"""Course Registration Recommendations for {u.name}:

Based on your interests in {interests} and target career in {career},
focus on courses that build foundational skills first, then advance to specializations.

Registration Tips:
1. Take 4-5 courses per semester for optimal balance
2. Mix technical and soft-skill courses
3. Prioritize courses with practical projects
4. Consider prerequisite requirements carefully"""

    advice, mode = generate_specialized_ai(prompt, fallback)
    return {
        "advice": advice,
        "available_count": len(available),
        "enrolled_count": len(enrolled),
        "mode": mode
    }


# ─── 6. AI COURSE SYLLABUS GENERATOR ─────────────────────────────────────────

@router.post("/course/generate-syllabus")
def generate_ai_syllabus(
    course_title: str = Form(...),
    course_code: str = Form(""),
    semester: str = Form(""),
    description: str = Form(""),
    u: User = Depends(current_user),
):
    """Generate a complete AI-powered course syllabus."""
    if not course_title.strip():
        raise HTTPException(400, "Course title is required.")

    prompt = f"""You are EduMentor-AI, an expert curriculum designer for universities.

Generate a complete, professional course syllabus:

Course: {course_title}
Code: {course_code or 'TBD'}
Semester: {semester or 'Current Semester'}
Description: {description or 'A comprehensive university course.'}

Create:

📋 **COURSE SYLLABUS: {course_title}**

**Course Overview** (2-3 paragraphs)

🎯 **Learning Outcomes** (6-8 specific, measurable outcomes)

📅 **Weekly Schedule** (16-week plan with topics)
Week 1: Introduction...
Week 2: ...
(continue for all 16 weeks)

📊 **Assessment Structure**
- Assignments: X%
- Midterm: X%
- Project: X%
- Final: X%
- Participation: X%

📚 **Required Textbooks & Resources**

🛠️ **Tools & Software Required**

📌 **Course Policies**
- Attendance, late submissions, academic integrity

🏆 **Grading Scale**

💡 **Study Tips for Success**

Make it professional, detailed, and ready to share with students."""

    fallback = f"""Course Syllabus: {course_title} ({course_code})

Overview: This course covers fundamental and advanced concepts in {course_title}.
Students will gain both theoretical knowledge and practical skills.

Learning Outcomes: Understand core concepts, apply them in projects,
develop problem-solving skills, and prepare for professional practice.

Weekly Topics: Introduction, Core Concepts (Weeks 1-4),
Advanced Topics (Weeks 5-10), Projects (Weeks 11-14), Review (Weeks 15-16).

Assessment: Assignments 30%, Midterm 20%, Project 30%, Final 20%."""

    syllabus, mode = generate_specialized_ai(prompt, fallback)
    return {
        "syllabus": syllabus,
        "course_title": course_title,
        "course_code": course_code,
        "mode": mode
    }


# ─── 7. SKILL & PROJECT AI ADVISOR ───────────────────────────────────────────

@router.post("/skill/career-roadmap")
def generate_skill_roadmap(
    target_role: str = Form(...),
    current_skills: str = Form(""),
    timeline_months: int = Form(6),
    u: User = Depends(current_user),
):
    """Generate a personalized skill development roadmap for a career goal."""
    prompt = f"""You are EduMentor-AI, an expert career development coach.

Student: {u.name}
Target Career Role: {target_role}
Current Skills: {current_skills or 'Basic programming and academic knowledge'}
Timeline: {timeline_months} months

Create a detailed skill development roadmap:

🎯 **CAREER ROADMAP: {target_role}**

📊 **Skills Gap Analysis**
- Skills you have
- Skills you need
- Priority gaps to fill

🗓️ **Month-by-Month Learning Plan**
Month 1-2: Foundation skills...
Month 3-4: Core technical skills...
Month 5-6: Advanced + portfolio...

🛠️ **Tools & Technologies to Master** (with learning order)

📚 **Learning Resources** (specific courses, books, tutorials)

🚀 **Portfolio Projects** – 3 projects to build for your resume

💼 **Job Readiness Checklist**

🏆 **Certifications to Pursue**

💡 **Weekly Study Schedule** (hours per week recommendation)"""

    fallback = f"""Skill Roadmap for {target_role}:

Month 1-2: Learn foundational skills and tools.
Month 3-4: Build core technical competencies.
Month 5-6: Create portfolio projects and prepare for interviews.

Key Skills: Research the top skills required for {target_role} on LinkedIn Jobs.
Portfolio: Build 2-3 projects that demonstrate your abilities.
Certifications: Look for industry-recognized certifications in your field."""

    roadmap, mode = generate_specialized_ai(prompt, fallback)
    return {"roadmap": roadmap, "target_role": target_role, "timeline": timeline_months, "mode": mode}


@router.post("/project/ai-plan")
def generate_project_plan(
    project_title: str = Form(...),
    project_description: str = Form(""),
    difficulty: str = Form("Intermediate"),
    deadline: str = Form(""),
    u: User = Depends(current_user),
):
    """Generate a full AI project execution plan."""
    prompt = f"""You are EduMentor-AI, an expert software project mentor.

Student: {u.name}
Project: {project_title}
Description: {project_description or project_title}
Difficulty: {difficulty}
Deadline: {deadline or 'Open-ended'}

Generate a complete project execution plan:

🚀 **PROJECT PLAN: {project_title}**

📋 **Project Overview & Objectives**

🏗️ **System Architecture / Design** (brief technical overview)

📅 **Sprint Plan** (2-week sprints)
Sprint 1: Setup & Core Features
Sprint 2: Main Development
Sprint 3: Testing & Polish
Sprint 4: Deployment & Docs

✅ **Task Breakdown** (with time estimates)

🛠️ **Tech Stack Recommendation**

⚠️ **Potential Challenges & Solutions**

🧪 **Testing Strategy**

📦 **Deliverables Checklist**

💡 **Pro Tips for Success**"""

    fallback = f"""Project Plan: {project_title}

Phase 1 (25%): Setup, planning, architecture design
Phase 2 (50%): Core feature development, database, APIs
Phase 3 (75%): UI/UX, integration, testing
Phase 4 (100%): Deployment, documentation, final review

Time estimate: 4-8 weeks depending on complexity.
Focus on MVP first, then add features iteratively."""

    plan, mode = generate_specialized_ai(prompt, fallback)
    return {"plan": plan, "project": project_title, "mode": mode}


# ─── 8. AI CHAT HISTORY (Session-based) ─────────────────────────────────────

@router.post("/chat")
def ai_chat(
    message: str = Form(...),
    conversation_history: str = Form(""),
    context_type: str = Form("general"),
    u: User = Depends(current_user),
    db: Session = Depends(get_db)
):
    """Multi-turn AI chat with context awareness."""
    if not message.strip():
        raise HTTPException(400, "Message cannot be empty.")

    # Build rich context based on context_type
    context_parts = []

    if context_type in ("thesis", "general"):
        theses = db.scalars(select(Thesis).where(Thesis.owner_id == u.id).limit(3)).all()
        for t in theses:
            context_parts.append(f"Thesis: {t.title} | Status: {t.status} | Progress: {t.progress}%")

    if context_type in ("projects", "general"):
        projects = db.scalars(select(StudentProject).where(StudentProject.student_id == u.id).limit(3)).all()
        for p in projects:
            context_parts.append(f"Project: {p.title} | Status: {p.status} | Progress: {p.progress}%")

    if context_type in ("deadlines", "general"):
        tasks = db.scalars(
            select(Entry).where(Entry.owner_id == u.id, Entry.completed == False).limit(5)
        ).all()
        for t in tasks:
            context_parts.append(f"Pending: {t.title} | Due: {t.due_date}")

    context = "\n".join(context_parts)

    full_prompt = f"""You are EduMentor-AI, an intelligent, friendly academic assistant.

Student: {u.name} (Role: {u.role})

Student's Academic Context:
{context if context else "Fresh conversation — no prior context."}

Previous Conversation:
{conversation_history if conversation_history else "This is the start of the conversation."}

New Message from Student:
{message}

Respond in a helpful, concise, and encouraging way. Use emojis sparingly.
If asked about specific features of EduMentor-AI app, explain them helpfully."""

    fallback = (
        f"I'd be happy to help with that! For '{message[:100]}', I recommend breaking it down "
        f"into smaller steps and tackling each systematically. Your context shows active work on "
        f"{len(context_parts)} items — keep it up! 💪"
    )
    answer, mode = generate_specialized_ai(full_prompt, fallback)
    return {
        "reply": answer,
        "mode": "gemini-ai" if mode == "gemini-generative" else mode,
        "context_used": bool(context)
    }

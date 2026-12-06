-- EduMentor AI - Database Schema Migration 001
-- Compatible with PostgreSQL (Supabase) and standard SQL
-- Safe migration: Does not drop or overwrite existing tables or data.

-- 1. Extend existing users table
ALTER TABLE users ADD COLUMN IF NOT EXISTS is_active BOOLEAN DEFAULT TRUE;
ALTER TABLE users ADD COLUMN IF NOT EXISTS interests TEXT DEFAULT '';
ALTER TABLE users ADD COLUMN IF NOT EXISTS skill_level VARCHAR(30) DEFAULT 'Beginner';
ALTER TABLE users ADD COLUMN IF NOT EXISTS target_role VARCHAR(120) DEFAULT '';

-- 2. Courses & Enrollments
CREATE TABLE IF NOT EXISTS courses (
    id SERIAL PRIMARY KEY,
    code VARCHAR(30) NOT NULL,
    title VARCHAR(220) NOT NULL,
    description TEXT DEFAULT '',
    semester VARCHAR(60) DEFAULT '',
    teacher_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    teacher_name VARCHAR(120) DEFAULT '',
    created_at TIMESTAMPTZ DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_courses_teacher_id ON courses(teacher_id);
CREATE INDEX IF NOT EXISTS idx_courses_code ON courses(code);

CREATE TABLE IF NOT EXISTS course_enrollments (
    id SERIAL PRIMARY KEY,
    course_id INTEGER NOT NULL REFERENCES courses(id) ON DELETE CASCADE,
    student_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    enrolled_at TIMESTAMPTZ DEFAULT NOW(),
    UNIQUE(course_id, student_id)
);
CREATE INDEX IF NOT EXISTS idx_enrollments_course ON course_enrollments(course_id);
CREATE INDEX IF NOT EXISTS idx_enrollments_student ON course_enrollments(student_id);

-- 3. Link existing notices, materials, assignments to courses (optional) & add submission evaluation
ALTER TABLE notices ADD COLUMN IF NOT EXISTS course_id INTEGER REFERENCES courses(id) ON DELETE SET NULL;
ALTER TABLE notices ADD COLUMN IF NOT EXISTS attachment VARCHAR(255) DEFAULT '';

ALTER TABLE course_materials ADD COLUMN IF NOT EXISTS course_id INTEGER REFERENCES courses(id) ON DELETE SET NULL;

ALTER TABLE assignments ADD COLUMN IF NOT EXISTS course_id INTEGER REFERENCES courses(id) ON DELETE SET NULL;

ALTER TABLE submissions ADD COLUMN IF NOT EXISTS grade VARCHAR(20) DEFAULT '';
ALTER TABLE submissions ADD COLUMN IF NOT EXISTS feedback TEXT DEFAULT '';
ALTER TABLE submissions ADD COLUMN IF NOT EXISTS evaluated_at TIMESTAMPTZ;

-- 4. Project & Skill Development Module
CREATE TABLE IF NOT EXISTS project_categories (
    id SERIAL PRIMARY KEY,
    name VARCHAR(100) NOT NULL UNIQUE,
    description TEXT DEFAULT '',
    created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS project_ideas (
    id SERIAL PRIMARY KEY,
    title VARCHAR(220) NOT NULL,
    description TEXT DEFAULT '',
    requirements TEXT DEFAULT '',
    difficulty VARCHAR(30) DEFAULT 'Beginner',
    category_id INTEGER REFERENCES project_categories(id) ON DELETE SET NULL,
    recommended_skills TEXT DEFAULT '',
    estimated_hours INTEGER DEFAULT 20,
    created_by INTEGER REFERENCES users(id) ON DELETE SET NULL,
    created_at TIMESTAMPTZ DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_project_ideas_difficulty ON project_ideas(difficulty);
CREATE INDEX IF NOT EXISTS idx_project_ideas_category ON project_ideas(category_id);

CREATE TABLE IF NOT EXISTS project_assignments (
    id SERIAL PRIMARY KEY,
    title VARCHAR(220) NOT NULL,
    description TEXT DEFAULT '',
    requirements TEXT DEFAULT '',
    difficulty VARCHAR(30) DEFAULT 'Intermediate',
    category_id INTEGER REFERENCES project_categories(id) ON DELETE SET NULL,
    course_id INTEGER REFERENCES courses(id) ON DELETE SET NULL,
    deadline VARCHAR(30) DEFAULT '',
    teacher_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    teacher_name VARCHAR(120) DEFAULT '',
    assigned_student_id INTEGER REFERENCES users(id) ON DELETE SET NULL,
    created_at TIMESTAMPTZ DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_project_assignments_teacher ON project_assignments(teacher_id);
CREATE INDEX IF NOT EXISTS idx_project_assignments_student ON project_assignments(assigned_student_id);

CREATE TABLE IF NOT EXISTS student_projects (
    id SERIAL PRIMARY KEY,
    title VARCHAR(220) NOT NULL,
    description TEXT DEFAULT '',
    requirements TEXT DEFAULT '',
    difficulty VARCHAR(30) DEFAULT 'Beginner',
    category_id INTEGER REFERENCES project_categories(id) ON DELETE SET NULL,
    assignment_id INTEGER REFERENCES project_assignments(id) ON DELETE SET NULL,
    idea_id INTEGER REFERENCES project_ideas(id) ON DELETE SET NULL,
    student_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    student_name VARCHAR(120) DEFAULT '',
    status VARCHAR(40) DEFAULT 'Planning',
    progress INTEGER DEFAULT 0 CHECK (progress >= 0 AND progress <= 100),
    deadline VARCHAR(30) DEFAULT '',
    repo_url VARCHAR(500) DEFAULT '',
    live_url VARCHAR(500) DEFAULT '',
    teacher_feedback TEXT DEFAULT '',
    score INTEGER CHECK (score IS NULL OR (score >= 0 AND score <= 100)),
    grade VARCHAR(20) DEFAULT '',
    evaluated_by INTEGER REFERENCES users(id) ON DELETE SET NULL,
    evaluated_at TIMESTAMPTZ,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_student_projects_student ON student_projects(student_id);
CREATE INDEX IF NOT EXISTS idx_student_projects_assignment ON student_projects(assignment_id);
CREATE INDEX IF NOT EXISTS idx_student_projects_status ON student_projects(status);

CREATE TABLE IF NOT EXISTS project_files (
    id SERIAL PRIMARY KEY,
    project_id INTEGER NOT NULL REFERENCES student_projects(id) ON DELETE CASCADE,
    uploader_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    title VARCHAR(220) NOT NULL,
    filename VARCHAR(255) NOT NULL,
    content_type VARCHAR(120) DEFAULT 'application/octet-stream',
    uploaded_at TIMESTAMPTZ DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_project_files_project ON project_files(project_id);

CREATE TABLE IF NOT EXISTS project_history (
    id SERIAL PRIMARY KEY,
    project_id INTEGER NOT NULL REFERENCES student_projects(id) ON DELETE CASCADE,
    actor_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    actor_name VARCHAR(120) DEFAULT '',
    action VARCHAR(80) NOT NULL,
    details TEXT DEFAULT '',
    created_at TIMESTAMPTZ DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_project_history_project ON project_history(project_id);

-- 5. Skills & Personalized Learning
CREATE TABLE IF NOT EXISTS skills (
    id SERIAL PRIMARY KEY,
    name VARCHAR(120) NOT NULL UNIQUE,
    category VARCHAR(80) DEFAULT 'Technical',
    description TEXT DEFAULT '',
    difficulty VARCHAR(30) DEFAULT 'Beginner',
    created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS learning_resources (
    id SERIAL PRIMARY KEY,
    skill_id INTEGER NOT NULL REFERENCES skills(id) ON DELETE CASCADE,
    title VARCHAR(220) NOT NULL,
    resource_type VARCHAR(40) DEFAULT 'Article',
    url VARCHAR(500) DEFAULT '',
    description TEXT DEFAULT '',
    created_at TIMESTAMPTZ DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_learning_resources_skill ON learning_resources(skill_id);

CREATE TABLE IF NOT EXISTS user_skills (
    id SERIAL PRIMARY KEY,
    user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    skill_id INTEGER NOT NULL REFERENCES skills(id) ON DELETE CASCADE,
    status VARCHAR(30) DEFAULT 'Not Started',
    progress INTEGER DEFAULT 0 CHECK (progress >= 0 AND progress <= 100),
    notes TEXT DEFAULT '',
    updated_at TIMESTAMPTZ DEFAULT NOW(),
    UNIQUE(user_id, skill_id)
);
CREATE INDEX IF NOT EXISTS idx_user_skills_user ON user_skills(user_id);

-- EduMentor AI - Seed Migration 002
-- Seeds default project categories, core skills, learning resources, and project ideas.

INSERT INTO project_categories (name, description) VALUES
  ('Web Development', 'Full-stack, frontend, and backend web applications'),
  ('Mobile App Development', 'Android, iOS, and cross-platform mobile apps'),
  ('Artificial Intelligence & ML', 'Machine learning, NLP, computer vision, and AI agents'),
  ('Database & Systems', 'Database design, distributed systems, and backend engineering'),
  ('Software Engineering', 'Architecture, testing, DevOps, and enterprise tooling')
ON CONFLICT (name) DO NOTHING;

INSERT INTO skills (name, category, description, difficulty) VALUES
  ('Java', 'Programming Languages', 'Object-oriented programming, data structures, and backend services with Java.', 'Beginner'),
  ('Python', 'Programming Languages', 'Versatile programming for web backends, automation, data science, and AI.', 'Beginner'),
  ('C', 'Programming Languages', 'Systems programming, memory management, and algorithmic foundations.', 'Beginner'),
  ('C++', 'Programming Languages', 'High-performance computing, STL, competitive programming, and OOP.', 'Intermediate'),
  ('JavaScript', 'Programming Languages', 'Modern ES6+ programming for interactive web apps and Node.js.', 'Beginner'),
  ('Web Development', 'Technical Domains', 'HTML5, CSS3, React, REST APIs, and responsive full-stack architecture.', 'Beginner'),
  ('App Development', 'Technical Domains', 'Cross-platform mobile application design, state management, and APIs.', 'Intermediate'),
  ('Database Management', 'Technical Domains', 'Relational modeling, SQL optimization, indexing, and PostgreSQL/Supabase.', 'Intermediate'),
  ('Artificial Intelligence', 'AI & Data', 'LLM integration, prompt engineering, RAG, and intelligent agents.', 'Intermediate'),
  ('Machine Learning', 'AI & Data', 'Supervised/unsupervised learning, feature engineering, and model evaluation.', 'Advanced'),
  ('Software Engineering', 'Engineering Practices', 'SDLC, Git workflows, clean architecture, unit testing, and CI/CD.', 'Intermediate'),
  ('Communication Skills', 'Professional Skills', 'Technical writing, presentations, documentation, and team collaboration.', 'Beginner'),
  ('Problem Solving', 'Professional Skills', 'Algorithmic thinking, debugging strategies, and analytical decomposition.', 'Beginner')
ON CONFLICT (name) DO NOTHING;

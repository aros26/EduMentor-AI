# EduMentor-AI Dual Database Design

```text
React Frontend
      |
      v
FastAPI Backend + JWT authorization
      |                              |
      v                              v
Supabase PostgreSQL              MongoDB Atlas
(SQLAlchemy relational data)     (PyMongo document data)
      |                              |
users, courses, enrollments,      AI conversation documents,
notices, assignments, thesis,     meeting notes/transcripts,
projects, skills, reminders       knowledge documents + chunks
```

## Ownership rules

1. Supabase PostgreSQL is the canonical source for users, roles, academic relationships, transactional records, and IDs referenced by the rest of the application.
2. MongoDB stores flexible, potentially large document payloads that do not need relational joins: AI conversation messages, meeting transcripts/notes, and knowledge-base source text/chunks.
3. Every MongoDB document includes the authenticated SQL user ID in `user_id`. The API always filters by that ID; clients cannot select another user's records.
4. MongoDB documents do not duplicate passwords, JWTs, or the canonical user profile.
5. MongoDB document chunks are groundwork for RAG ingestion. Embedding generation, vector indexing, semantic retrieval, and grounding Gemini answers are not part of this database connection change.

## Configuration

- `SUPABASE_DB_URL`: SQLAlchemy PostgreSQL URL using the `psycopg` driver.
- `DATABASE_URL`: optional local SQLite fallback; ignored when `SUPABASE_DB_URL` is set.
- `MONGODB_URI`: MongoDB Atlas driver URI.
- `MONGODB_DATABASE`: database name (defaults to `edumentor_ai`).

Keep all credentials in `backend/.env`; never commit them.


## Existing SQLite data

Changing `SUPABASE_DB_URL` makes the backend create/use the Supabase schema; it does not copy existing rows from a local `edumentor.db`. Export/import or a separate migration script is needed to preserve local records. Back up the SQLite file before attempting a data migration.

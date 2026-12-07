"""MongoDB document store for EduMentor-AI's flexible data.

Supabase/PostgreSQL remains the relational source of truth. MongoDB stores
large or evolving documents such as AI conversations, meeting notes and
knowledge-base text chunks. No credentials are hard-coded.
"""
from __future__ import annotations

import os
from functools import lru_cache
from pymongo import MongoClient, DESCENDING
from pymongo.errors import PyMongoError


class MongoNotConfigured(RuntimeError):
    pass


@lru_cache(maxsize=1)
def get_mongo_client() -> MongoClient:
    uri = os.getenv("MONGODB_URI", "").strip()
    if not uri:
        raise MongoNotConfigured("MongoDB is not configured. Set MONGODB_URI in backend/.env.")
    client = MongoClient(uri, serverSelectionTimeoutMS=4000, connectTimeoutMS=4000)
    # Force connection now so configuration errors are reported clearly.
    client.admin.command("ping")
    return client


def get_mongo_db():
    name = os.getenv("MONGODB_DATABASE", "edumentor_ai").strip() or "edumentor_ai"
    db = get_mongo_client()[name]
    # Indexes are idempotent and scoped to each collection.
    db.ai_conversations.create_index([("user_id", 1), ("updated_at", DESCENDING)])
    db.meeting_notes.create_index([("user_id", 1), ("created_at", DESCENDING)])
    db.knowledge_documents.create_index([("user_id", 1), ("created_at", DESCENDING)])
    db.knowledge_chunks.create_index([("document_id", 1), ("chunk_index", 1)], unique=True)
    return db


def mongo_status() -> dict:
    if not os.getenv("MONGODB_URI", "").strip():
        return {"configured": False, "connected": False, "message": "MONGODB_URI is not set"}
    try:
        get_mongo_client().admin.command("ping")
        return {"configured": True, "connected": True, "message": "MongoDB connected"}
    except (PyMongoError, MongoNotConfigured) as exc:
        return {"configured": True, "connected": False, "message": str(exc)}


def close_mongo_client() -> None:
    if get_mongo_client.cache_info().currsize:
        get_mongo_client().close()
        get_mongo_client.cache_clear()

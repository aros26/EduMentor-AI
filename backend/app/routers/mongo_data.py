"""Authenticated APIs for MongoDB-backed document data."""
from datetime import datetime, timezone
from bson import ObjectId
from bson.errors import InvalidId
from fastapi import APIRouter, Depends, HTTPException, Query
from pydantic import BaseModel, Field
from pymongo.errors import PyMongoError

from ..deps import current_user
from ..models import User
from ..services.mongo_service import get_mongo_db, MongoNotConfigured

router = APIRouter(prefix="/api/mongo", tags=["MongoDB Document Data"])


def _db():
    try:
        return get_mongo_db()
    except MongoNotConfigured as exc:
        raise HTTPException(503, str(exc)) from exc
    except PyMongoError as exc:
        raise HTTPException(503, "MongoDB is unavailable. Check MONGODB_URI and Atlas network access.") from exc


def _id(value: str) -> ObjectId:
    try:
        return ObjectId(value)
    except (InvalidId, TypeError):
        raise HTTPException(400, "Invalid MongoDB document id")


class ConversationIn(BaseModel):
    title: str = Field(default="New conversation", max_length=180)
    messages: list[dict] = Field(min_length=1, max_length=100)


class MeetingNoteIn(BaseModel):
    meeting_title: str = Field(min_length=2, max_length=220)
    meeting_date: str = Field(default="", max_length=50)
    summary: str = Field(default="", max_length=12000)
    action_items: list[str] = Field(default_factory=list, max_length=100)
    transcript: str = Field(default="", max_length=50000)


class KnowledgeDocumentIn(BaseModel):
    title: str = Field(min_length=2, max_length=220)
    source_type: str = Field(default="text", max_length=30)
    source_name: str = Field(default="", max_length=255)
    content: str = Field(min_length=20, max_length=100000)
    course_code: str = Field(default="", max_length=40)


def _public(doc: dict) -> dict:
    doc["id"] = str(doc.pop("_id"))
    return doc


@router.post("/conversations")
def save_conversation(data: ConversationIn, u: User = Depends(current_user)):
    now = datetime.now(timezone.utc)
    doc = {"user_id": u.id, "title": data.title, "messages": data.messages,
           "created_at": now, "updated_at": now}
    result = _db().ai_conversations.insert_one(doc)
    doc["_id"] = result.inserted_id
    return _public(doc)


@router.get("/conversations")
def list_conversations(limit: int = Query(default=20, ge=1, le=100), u: User = Depends(current_user)):
    docs = _db().ai_conversations.find({"user_id": u.id}).sort("updated_at", -1).limit(limit)
    return [_public(d) for d in docs]


@router.delete("/conversations/{conversation_id}")
def delete_conversation(conversation_id: str, u: User = Depends(current_user)):
    result = _db().ai_conversations.delete_one({"_id": _id(conversation_id), "user_id": u.id})
    if not result.deleted_count:
        raise HTTPException(404, "Conversation not found")
    return {"message": "Conversation deleted"}


@router.post("/meeting-notes")
def create_meeting_note(data: MeetingNoteIn, u: User = Depends(current_user)):
    doc = {**data.model_dump(), "user_id": u.id, "created_by": u.name,
           "created_at": datetime.now(timezone.utc)}
    result = _db().meeting_notes.insert_one(doc)
    doc["_id"] = result.inserted_id
    return _public(doc)


@router.get("/meeting-notes")
def list_meeting_notes(limit: int = Query(default=20, ge=1, le=100), u: User = Depends(current_user)):
    docs = _db().meeting_notes.find({"user_id": u.id}).sort("created_at", -1).limit(limit)
    return [_public(d) for d in docs]


@router.delete("/meeting-notes/{note_id}")
def delete_meeting_note(note_id: str, u: User = Depends(current_user)):
    result = _db().meeting_notes.delete_one({"_id": _id(note_id), "user_id": u.id})
    if not result.deleted_count:
        raise HTTPException(404, "Meeting note not found")
    return {"message": "Meeting note deleted"}


@router.post("/knowledge-documents")
def create_knowledge_document(data: KnowledgeDocumentIn, u: User = Depends(current_user)):
    """Store source text and chunks. Embeddings/vector search are a separate RAG phase."""
    content = data.content.strip()
    chunk_size = 1200
    chunks = [content[i:i + chunk_size] for i in range(0, len(content), chunk_size)]
    now = datetime.now(timezone.utc)
    db = _db()
    doc = {**data.model_dump(exclude={"content"}), "user_id": u.id,
           "created_at": now, "chunk_count": len(chunks), "status": "stored"}
    result = db.knowledge_documents.insert_one(doc)
    document_id = result.inserted_id
    try:
        db.knowledge_chunks.insert_many([
            {"document_id": document_id, "user_id": u.id, "chunk_index": i,
             "text": chunk, "created_at": now}
            for i, chunk in enumerate(chunks)
        ])
    except Exception:
        db.knowledge_documents.delete_one({"_id": document_id, "user_id": u.id})
        raise
    doc["_id"] = document_id
    return _public(doc)


@router.get("/knowledge-documents")
def list_knowledge_documents(limit: int = Query(default=20, ge=1, le=100), u: User = Depends(current_user)):
    docs = _db().knowledge_documents.find({"user_id": u.id}).sort("created_at", -1).limit(limit)
    return [_public(d) for d in docs]


@router.delete("/knowledge-documents/{document_id}")
def delete_knowledge_document(document_id: str, u: User = Depends(current_user)):
    oid = _id(document_id)
    db = _db()
    result = db.knowledge_documents.delete_one({"_id": oid, "user_id": u.id})
    if not result.deleted_count:
        raise HTTPException(404, "Knowledge document not found")
    db.knowledge_chunks.delete_many({"document_id": oid, "user_id": u.id})
    return {"message": "Knowledge document and its chunks deleted"}

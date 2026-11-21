"""Chat / RAG endpoints for the conversational assistant."""
from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from app.database import get_db
from app.models.user import User
from app.schemas.user import UserResponse
from app.services.auth import get_current_user
from app.services.rag import rag_service

router = APIRouter(prefix="/chat", tags=["chat"])


@router.post("/ask")
async def ask_question(
    question: str,
    lang: str = "fr",
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """Ask a question to the orientation assistant (RAG)."""
    if not question or not question.strip():
        raise HTTPException(status_code=400, detail="Question vide")

    # Build user profile for context
    user_profile = {
        "current_program": current_user.current_program,
        "academic_level": current_user.academic_level,
        "interests": current_user.interests,
        "city": current_user.city,
        "notes_gpa": current_user.notes_gpa,
    }

    result = await rag_service.answer(
        question=question.strip(),
        user_profile=user_profile,
        lang=lang,
        limit=8,
    )

    return {
        "answer": result["answer"],
        "sources": result["sources"],
        "cited_sources": result["cited_sources"],
    }


from pydantic import BaseModel

class AskAnonymousRequest(BaseModel):
    question: str
    lang: str = "fr"
    current_program: str | None = None
    academic_level: str | None = None
    interests: str | None = None
    city: str | None = None
    notes_gpa: str | None = None


@router.post("/ask-anonymous")
async def ask_anonymous(request: AskAnonymousRequest):
    """Ask a question without authentication (limited context)."""
    if not request.question or not request.question.strip():
        raise HTTPException(status_code=400, detail="Question vide")

    user_profile = {
        "current_program": request.current_program,
        "academic_level": request.academic_level,
        "interests": request.interests,
        "city": request.city,
        "notes_gpa": request.notes_gpa,
    }

    result = await rag_service.answer(
        question=request.question.strip(),
        user_profile=user_profile,
        lang=request.lang,
        limit=8,
    )

    return {
        "answer": result["answer"],
        "sources": result["sources"],
        "cited_sources": result["cited_sources"],
    }
"""Compatibility scoring endpoints."""
from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session

from app.database import get_db
from app.models.program import Program
from app.models.user import User
from app.services.auth import get_current_user
from app.services.compatibility import compute_compatibility, compute_batch_compatibility

router = APIRouter(prefix="/compatibility", tags=["compatibility"])


@router.get("/program/{program_id}")
def get_program_compatibility(
    program_id: int,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """Get compatibility score for a specific program."""
    program = db.query(Program).filter(Program.id == program_id, Program.is_active == True).first()
    if not program:
        return {"error": "Programme non trouvé"}

    result = compute_compatibility(current_user, program, db)
    return {
        "program_id": result.program_id,
        "score": result.score,
        "level": result.level,
        "factors": result.factors,
        "explanation": result.explanation,
        "disclaimer": "⚠️ Cet indicateur est indicatif et ne garantit pas l'admission. Consultez les sites officiels.",
    }


@router.get("/batch")
def get_batch_compatibility(
    program_ids: str,  # comma-separated
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """Get compatibility scores for multiple programs."""
    try:
        ids = [int(x.strip()) for x in program_ids.split(",") if x.strip()]
    except ValueError:
        return {"results": []}

    programs = db.query(Program).filter(Program.id.in_(ids), Program.is_active == True).all()
    if not programs:
        return {"results": []}

    results = compute_batch_compatibility(current_user, programs, db)
    return {
        "results": [
            {
                "program_id": r.program_id,
                "score": r.score,
                "level": r.level,
                "factors": r.factors,
                "explanation": r.explanation,
            }
            for r in results
        ],
        "disclaimer": "⚠️ Cet indicateur est indicatif et ne garantit pas l'admission. Consultez les sites officiels.",
    }


@router.get("/top-recommendations")
def get_top_recommendations(
    limit: int = 10,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """Get top program recommendations based on compatibility."""
    # Get programs not already favorited
    from app.models.user_program import UserProgram
    fav_ids = [
        f.program_id
        for f in db.query(UserProgram).filter(UserProgram.user_id == current_user.id).all()
    ]

    query = db.query(Program).filter(Program.is_active == True)
    if fav_ids:
        query = query.filter(~Program.id.in_(fav_ids))

    # Score a reasonable pool
    candidate_programs = query.limit(50).all()
    if not candidate_programs:
        return {"recommendations": []}

    results = compute_batch_compatibility(current_user, candidate_programs, db)
    top = results[:limit]

    return {
        "recommendations": [
            {
                "program_id": r.program_id,
                "score": r.score,
                "level": r.level,
                "explanation": r.explanation,
            }
            for r in top
        ],
        "disclaimer": "⚠️ Cet indicateur est indicatif et ne garantit pas l'admission. Consultez les sites officiels.",
    }
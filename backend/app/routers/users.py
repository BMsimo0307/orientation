"""User profile and dashboard endpoints."""
from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session

from app.database import get_db
from app.models.user import User
from app.models.user_program import UserProgram
from app.schemas.program import ProgramResponse
from app.schemas.user import UserProfile
from app.schemas.user_program import UserProgramResponse
from app.services.auth import get_current_user
from app.services.compatibility import compute_batch_compatibility

router = APIRouter(prefix="/users", tags=["users"])


@router.get("/dashboard", response_model=dict)
def get_dashboard(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """Get user dashboard data: profile, favorites, recommendations."""
    # Get favorites with full program info
    favs = (
        db.query(UserProgram)
        .filter(UserProgram.user_id == current_user.id)
        .join(UserProgram.program)
        .join(UserProgram.program.property.mapper.class_.institution)
        .all()
    )

    favorite_programs = []
    for f in favs:
        p = f.program
        favorite_programs.append(
            {
                "id": p.id,
                "name": p.name,
                "domain": p.domain,
                "level": p.level,
                "degree": p.degree,
                "duration_years": p.duration_years,
                "language": p.language,
                "admission_type": p.admission_type,
                "institution_name": p.institution.name if p.institution else "",
                "institution_city": p.institution.city if p.institution else "",
                "compatibility": None,  # will be computed below
            }
        )

    # Compute compatibility for favorites
    if favorite_programs:
        program_ids = [fp["id"] for fp in favorite_programs]
        programs = db.query(UserProgram.program.property.mapper.class_).filter(
            UserProgram.program.property.mapper.class_.id.in_(program_ids)
        ).all()
        # Actually simpler: re-query
        from app.models.program import Program
        programs = db.query(Program).filter(Program.id.in_(program_ids)).all()
        compat_results = compute_batch_compatibility(current_user, programs, db)
        compat_map = {r.program_id: r for r in compat_results}
        for fp in favorite_programs:
            cr = compat_map.get(fp["id"])
            if cr:
                fp["compatibility"] = {
                    "score": cr.score,
                    "level": cr.level,
                    "explanation": cr.explanation,
                }

    # Get top recommendations (excluding favorites)
    fav_ids = [fp["id"] for fp in favorite_programs]
    query = db.query(Program).filter(Program.is_active == True)
    if fav_ids:
        query = query.filter(~Program.id.in_(fav_ids))
    # Limit to a reasonable set for scoring
    candidate_programs = query.limit(30).all()
    if candidate_programs:
        rec_results = compute_batch_compatibility(current_user, candidate_programs, db)
        top_recommendations = []
        for r in rec_results[:10]:
            p = next(p for p in candidate_programs if p.id == r.program_id)
            top_recommendations.append(
                {
                    "id": p.id,
                    "name": p.name,
                    "domain": p.domain,
                    "level": p.level,
                    "degree": p.degree,
                    "duration_years": p.duration_years,
                    "language": p.language,
                    "admission_type": p.admission_type,
                    "institution_name": p.institution.name if p.institution else "",
                    "institution_city": p.institution.city if p.institution else "",
                    "compatibility": {
                        "score": r.score,
                        "level": r.level,
                        "explanation": r.explanation,
                    },
                }
            )
    else:
        top_recommendations = []

    return {
        "profile": UserProfile.model_validate(current_user).model_dump(),
        "favorites": favorite_programs,
        "recommendations": top_recommendations,
        "stats": {
            "favorites_count": len(favorite_programs),
            "recommendations_count": len(top_recommendations),
        },
    }


@router.get("/compare", response_model=list[dict])
def compare_programs(
    program_ids: str,  # comma-separated
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """Compare multiple programs side by side with compatibility scores."""
    try:
        ids = [int(x.strip()) for x in program_ids.split(",") if x.strip()]
    except ValueError:
        return []

    programs = db.query(Program).filter(Program.id.in_(ids), Program.is_active == True).all()
    if not programs:
        return []

    compat_results = compute_batch_compatibility(current_user, programs, db)
    compat_map = {r.program_id: r for r in compat_results}

    comparison = []
    for p in programs:
        cr = compat_map.get(p.id)
        comparison.append(
            {
                "id": p.id,
                "name": p.name,
                "domain": p.domain,
                "level": p.level,
                "degree": p.degree,
                "duration_years": p.duration_years,
                "language": p.language,
                "admission_type": p.admission_type,
                "description": p.description,
                "career_prospects": p.career_prospects,
                "skills_interest": p.skills_interest,
                "admission_criteria": p.admission_criteria,
                "tuition_fees": p.tuition_fees,
                "website": p.website,
                "institution": {
                    "name": p.institution.name if p.institution else "",
                    "city": p.institution.city if p.institution else "",
                    "country": p.institution.country if p.institution else "",
                    "type": p.institution.type if p.institution else "",
                    "website": p.institution.website if p.institution else "",
                },
                "compatibility": {
                    "score": cr.score if cr else 0,
                    "level": cr.level if cr else "inconnu",
                    "explanation": cr.explanation if cr else "",
                    "factors": cr.factors if cr else {},
                },
            }
        )

    return comparison
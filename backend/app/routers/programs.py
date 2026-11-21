"""Programs endpoints: search, list, detail, favorites."""
from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy.orm import Session
from sqlalchemy import or_

from app.database import get_db
from app.models.institution import Institution
from app.models.program import Program
from app.models.user import User
from app.models.user_program import UserProgram
from app.schemas.institution import InstitutionResponse
from app.schemas.program import ProgramResponse, ProgramSearch
from app.schemas.user_program import UserProgramResponse
from app.services.auth import get_current_user
from app.services.embeddings import embedding_service

router = APIRouter(prefix="/programs", tags=["programs"])


def _program_to_response(p: Program) -> ProgramResponse:
    """Convert Program ORM to response schema with institution info."""
    return ProgramResponse(
        id=p.id,
        name=p.name,
        domain=p.domain,
        level=p.level,
        degree=p.degree,
        duration_years=p.duration_years,
        language=p.language,
        admission_type=p.admission_type,
        description=p.description,
        career_prospects=p.career_prospects,
        skills_interest=p.skills_interest,
        admission_criteria=p.admission_criteria,
        tuition_fees=p.tuition_fees,
        website=p.website,
        keywords=p.keywords,
        institution_id=p.institution_id,
        institution_name=p.institution.name if p.institution else "",
        institution_city=p.institution.city if p.institution else "",
        is_active=p.is_active,
    )


@router.get("", response_model=list[ProgramResponse])
def search_programs(
    q: str | None = Query(None, description="Recherche textuelle (nom, domaine, description)"),
    domain: str | None = Query(None, description="Filtrer par domaine"),
    level: str | None = Query(None, description="Filtrer par niveau (licence, master, ingenieur, etc.)"),
    city: str | None = Query(None, description="Filtrer par ville de l'établissement"),
    language: str | None = Query(None, description="Filtrer par langue d'enseignement"),
    admission_type: str | None = Query(None, description="Filtrer par type d'admission"),
    limit: int = Query(50, le=200),
    offset: int = 0,
    db: Session = Depends(get_db),
):
    """Search programs with filters. Uses semantic search if q is provided."""
    if q:
        # Semantic search via Qdrant
        results = embedding_service.search(q, limit=limit)
        program_ids = [r["program_id"] for r in results if r["program_id"]]
        if not program_ids:
            return []
        # Preserve semantic search order
        programs = db.query(Program).filter(Program.id.in_(program_ids)).all()
        programs.sort(key=lambda p: program_ids.index(p.id))
    else:
        # Filter-based search
        query = db.query(Program).filter(Program.is_active == True)
        if domain:
            query = query.filter(Program.domain.ilike(f"%{domain}%"))
        if level:
            query = query.filter(Program.level == level)
        if language:
            query = query.filter(Program.language.ilike(f"%{language}%"))
        if admission_type:
            query = query.filter(Program.admission_type == admission_type)
        if city:
            query = query.join(Institution).filter(Institution.city.ilike(f"%{city}%"))
        programs = query.offset(offset).limit(limit).all()

    return [_program_to_response(p) for p in programs]


@router.get("/domains", response_model=list[str])
def list_domains(db: Session = Depends(get_db)):
    """Get list of unique program domains."""
    domains = db.query(Program.domain).distinct().all()
    return [d[0] for d in domains if d[0]]


@router.get("/levels", response_model=list[str])
def list_levels(db: Session = Depends(get_db)):
    """Get list of unique program levels."""
    levels = db.query(Program.level).distinct().all()
    return [l[0] for l in levels if l[0]]


@router.get("/cities", response_model=list[str])
def list_cities(db: Session = Depends(get_db)):
    """Get list of unique institution cities."""
    cities = db.query(Institution.city).distinct().all()
    return [c[0] for c in cities if c[0]]


@router.get("/{program_id}", response_model=ProgramResponse)
def get_program(program_id: int, db: Session = Depends(get_db)):
    """Get program detail by ID."""
    program = db.query(Program).filter(Program.id == program_id, Program.is_active == True).first()
    if not program:
        raise HTTPException(status_code=404, detail="Programme non trouvé")
    return _program_to_response(program)


# Favorites endpoints
@router.post("/{program_id}/favorite", response_model=UserProgramResponse, status_code=status.HTTP_201_CREATED)
def add_favorite(
    program_id: int,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """Add a program to user's favorites."""
    program = db.query(Program).filter(Program.id == program_id).first()
    if not program:
        raise HTTPException(status_code=404, detail="Programme non trouvé")

    existing = (
        db.query(UserProgram)
        .filter(UserProgram.user_id == current_user.id, UserProgram.program_id == program_id)
        .first()
    )
    if existing:
        raise HTTPException(status_code=400, detail="Déjà dans les favoris")

    fav = UserProgram(user_id=current_user.id, program_id=program_id)
    db.add(fav)
    db.commit()
    db.refresh(fav)
    return UserProgramResponse(
        id=fav.id,
        user_id=fav.user_id,
        program_id=fav.program_id,
        program_name=program.name,
        institution_name=program.institution.name if program.institution else "",
    )


@router.delete("/{program_id}/favorite", status_code=status.HTTP_204_NO_CONTENT)
def remove_favorite(
    program_id: int,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """Remove a program from user's favorites."""
    fav = (
        db.query(UserProgram)
        .filter(UserProgram.user_id == current_user.id, UserProgram.program_id == program_id)
        .first()
    )
    if not fav:
        raise HTTPException(status_code=404, detail="Non trouvé dans les favoris")
    db.delete(fav)
    db.commit()


@router.get("/favorites/me", response_model=list[UserProgramResponse])
def get_my_favorites(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """Get current user's favorite programs."""
    favs = (
        db.query(UserProgram)
        .filter(UserProgram.user_id == current_user.id)
        .join(Program)
        .join(Institution)
        .all()
    )
    return [
        UserProgramResponse(
            id=f.id,
            user_id=f.user_id,
            program_id=f.program_id,
            program_name=f.program.name,
            institution_name=f.program.institution.name if f.program.institution else "",
        )
        for f in favs
    ]
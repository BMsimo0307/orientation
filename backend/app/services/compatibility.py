"""Compatibility scoring service: compute indicative match between student profile and program criteria."""
import re
from dataclasses import dataclass
from typing import Any

from sqlalchemy.orm import Session

from app.models.program import Program
from app.models.user import User


@dataclass
class CompatibilityResult:
    program_id: int
    score: float  # 0.0 - 1.0
    level: str  # "élevé" | "moyen" | "faible"
    factors: dict[str, Any]
    explanation: str


def parse_gpa(notes_gpa: str | None) -> float | None:
    """Extract numeric GPA from string like '16/20' or '3.5/4'."""
    if not notes_gpa:
        return None
    match = re.search(r"(\d+(?:[.,]\d+)?)\s*/\s*(\d+(?:[.,]\d+)?)", notes_gpa.replace(",", "."))
    if match:
        val = float(match.group(1))
        max_val = float(match.group(2))
        if max_val > 0:
            return val / max_val
    # Try plain number 0-20
    try:
        val = float(notes_gpa.replace(",", "."))
        if 0 <= val <= 20:
            return val / 20.0
    except ValueError:
        pass
    return None


def parse_level(level_str: str | None) -> str | None:
    """Normalize academic level."""
    if not level_str:
        return None
    l = level_str.lower().strip()
    if l in ("licence", "bachelor", "l3", "bac+3"):
        return "licence"
    if l in ("master", "m1", "m2", "bac+5", "bac+4"):
        return "master"
    if l in ("doctorat", "phd", "thèse", "bac+8"):
        return "doctorat"
    if l in ("ingenieur", "ingénieur", "grande ecole", "grande_ecole", "bac+5 ing"):
        return "ingenieur"
    if l in ("bts", "dut", "bac+2"):
        return "bts_dut"
    return l


def compute_compatibility(user: User, program: Program, db: Session | None = None) -> CompatibilityResult:
    """Compute compatibility score between a user profile and a program.

    Factors:
    - Academic level match (exact = 1.0, adjacent = 0.6, mismatch = 0.2)
    - GPA vs typical admission threshold (heuristic based on admission_type)
    - Domain/interest overlap (keyword matching)
    - City preference match
    - Language match
    - Admission type feasibility (concours requires prep classes)
    """
    factors = {}
    explanations = []

    # 1. Academic level compatibility (weight: 0.30)
    user_level = parse_level(user.academic_level)
    prog_level = program.level
    level_score = 0.2  # default low
    if user_level and prog_level:
        if user_level == prog_level:
            level_score = 1.0
            explanations.append("Niveau d'études parfaitement adapté")
        elif (user_level == "licence" and prog_level == "master") or (
            user_level == "master" and prog_level == "doctorat"
        ):
            level_score = 0.7
            explanations.append("Niveau supérieur visé (progression naturelle)")
        elif (user_level == "master" and prog_level == "licence") or (
            user_level == "licence" and prog_level in ("bts_dut", "ingenieur")
        ):
            level_score = 0.5
            explanations.append("Niveau inférieur ou admission parallèle possible")
        elif user_level == "ingenieur" and prog_level == "master":
            level_score = 0.8
            explanations.append("Diplôme d'ingénieur compatible avec Master")
        else:
            level_score = 0.3
            explanations.append("Niveau d'études partiellement compatible")
    factors["level_match"] = level_score

    # 2. GPA / academic strength (weight: 0.25)
    gpa_normalized = parse_gpa(user.notes_gpa)
    gpa_score = 0.5  # neutral default
    if gpa_normalized is not None:
        # Heuristic thresholds by admission type
        if program.admission_type == "concours":
            # Concours: very competitive, need high GPA
            if gpa_normalized >= 0.85:  # ~17/20
                gpa_score = 1.0
            elif gpa_normalized >= 0.75:  # ~15/20
                gpa_score = 0.7
            elif gpa_normalized >= 0.65:  # ~13/20
                gpa_score = 0.5
            else:
                gpa_score = 0.3
        elif program.admission_type == "parcours_choisi":
            # Parcoursup-style: competitive but holistic
            if gpa_normalized >= 0.8:
                gpa_score = 1.0
            elif gpa_normalized >= 0.7:
                gpa_score = 0.8
            elif gpa_normalized >= 0.6:
                gpa_score = 0.6
            else:
                gpa_score = 0.4
        else:  # sur_candidature
            # Dossier: more accessible
            if gpa_normalized >= 0.7:
                gpa_score = 1.0
            elif gpa_normalized >= 0.6:
                gpa_score = 0.8
            elif gpa_normalized >= 0.5:
                gpa_score = 0.6
            else:
                gpa_score = 0.4
        explanations.append(f"Dossier académique: {gpa_normalized:.0%} (seuil estimé selon {program.admission_type})")
    else:
        explanations.append("Notes non fournies — estimation neutre")
    factors["gpa_score"] = gpa_score

    # 3. Interest / domain overlap (weight: 0.20)
    interest_score = 0.4
    if user.interests and program.skills_interest:
        user_interests = [i.strip().lower() for i in user.interests.split(",")]
        prog_keywords = (program.keywords or []) + [program.domain.lower()]
        prog_skills = [s.strip().lower() for s in (program.skills_interest or "").split(",")]
        all_prog_terms = set(prog_keywords + prog_skills)

        matches = sum(1 for ui in user_interests if any(ui in pt for pt in all_prog_terms))
        if matches >= 3:
            interest_score = 1.0
        elif matches >= 2:
            interest_score = 0.8
        elif matches >= 1:
            interest_score = 0.6
        else:
            interest_score = 0.3
        explanations.append(f"Centres d'intérêt: {matches} correspondance(s) avec le programme")
    else:
        explanations.append("Centres d'intérêt non renseignés")
    factors["interest_match"] = interest_score

    # 4. City preference (weight: 0.10)
    city_score = 0.5
    if user.city and program.institution:
        if user.city.lower() == program.institution.city.lower():
            city_score = 1.0
            explanations.append(f"Ville souhaitée ({user.city}) = ville de l'établissement")
        elif user.city.lower() in program.institution.city.lower() or program.institution.city.lower() in user.city.lower():
            city_score = 0.7
            explanations.append(f"Ville proche de la préférence")
        else:
            city_score = 0.3
            explanations.append(f"Ville différente de la préférence ({program.institution.city})")
    else:
        explanations.append("Ville non spécifiée ou établissement sans ville")
    factors["city_match"] = city_score

    # 5. Language match (weight: 0.10)
    lang_score = 0.5
    user_lang = (user.language or "fr").lower()
    prog_lang = (program.language or "Français").lower()
    lang_map = {"fr": "français", "ar": "arabe", "en": "anglais", "bilingue": "bilingue"}
    user_lang_full = lang_map.get(user_lang, user_lang)
    if user_lang_full in prog_lang or prog_lang in user_lang_full or prog_lang == "bilingue":
        lang_score = 1.0
        explanations.append(f"Langue d'enseignement ({program.language}) compatible")
    else:
        lang_score = 0.4
        explanations.append(f"Langue d'enseignement ({program.language}) potentiellement difficile")
    factors["language_match"] = lang_score

    # 6. Admission type feasibility (weight: 0.05) - small weight, informational
    adm_score = 0.7
    if program.admission_type == "concours":
        adm_score = 0.5
        explanations.append("Admission sur concours (classes préparatoires requises)")
    elif program.admission_type == "parcours_choisi":
        adm_score = 0.6
        explanations.append("Admission type Parcoursup (sélective, dossier + vœux)")
    else:
        adm_score = 0.8
        explanations.append("Admission sur candidature (dossier)")
    factors["admission_feasibility"] = adm_score

    # Weighted total
    weights = {
        "level_match": 0.30,
        "gpa_score": 0.25,
        "interest_match": 0.20,
        "city_match": 0.10,
        "language_match": 0.10,
        "admission_feasibility": 0.05,
    }
    total_score = sum(factors[k] * weights[k] for k in weights)

    # Determine level label
    if total_score >= 0.75:
        level = "élevé"
    elif total_score >= 0.50:
        level = "moyen"
    else:
        level = "faible"

    explanation = " | ".join(explanations)

    return CompatibilityResult(
        program_id=program.id,
        score=round(total_score, 3),
        level=level,
        factors={k: round(v, 3) for k, v in factors.items()},
        explanation=explanation,
    )


def compute_batch_compatibility(user: User, programs: list[Program], db: Session | None = None) -> list[CompatibilityResult]:
    """Compute compatibility for multiple programs, sorted by score descending."""
    results = [compute_compatibility(user, p, db) for p in programs]
    results.sort(key=lambda r: r.score, reverse=True)
    return results
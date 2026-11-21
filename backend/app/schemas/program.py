from pydantic import BaseModel, ConfigDict, Field


class ProgramBase(BaseModel):
    name: str
    domain: str
    level: str
    degree: str
    duration_years: float = 3.0
    language: str = "Français"
    admission_type: str = "sur_candidature"
    description: str | None = None
    career_prospects: str | None = None
    skills_interest: str | None = None
    admission_criteria: str | None = None
    tuition_fees: str | None = None
    website: str | None = None
    keywords: list[str] | None = None


class ProgramCreate(ProgramBase):
    institution_id: int


class ProgramResponse(ProgramBase):
    id: int
    institution_id: int
    institution_name: str = ""
    institution_city: str = ""
    is_active: bool = True

    model_config = ConfigDict(from_attributes=True)


class ProgramSearch(BaseModel):
    """Query params for program search."""
    q: str | None = None
    domain: str | None = None
    level: str | None = None
    city: str | None = None
    language: str | None = None
    admission_type: str | None = None
    limit: int = Field(default=50, le=200)
    offset: int = 0
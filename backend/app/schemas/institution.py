from pydantic import BaseModel, ConfigDict


class InstitutionBase(BaseModel):
    name: str
    city: str
    country: str = "Maroc"
    type: str
    website: str | None = None
    description: str | None = None
    logo_url: str | None = None


class InstitutionResponse(InstitutionBase):
    id: int

    model_config = ConfigDict(from_attributes=True)
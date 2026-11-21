from pydantic import BaseModel, ConfigDict, field_validator


class UserBase(BaseModel):
    email: str
    full_name: str | None = None

    @field_validator("email")
    @classmethod
    def validate_email(cls, v: str) -> str:
        if "@" not in v or "." not in v.split("@")[-1]:
            raise ValueError("Format d'email invalide")
        return v.strip().lower()


class UserCreate(UserBase):
    password: str

    @field_validator("password")
    @classmethod
    def password_strength(cls, v: str) -> str:
        if len(v) < 6:
            raise ValueError("Le mot de passe doit contenir au moins 6 caractères")
        return v


class UserLogin(BaseModel):
    email: str
    password: str

    @field_validator("email")
    @classmethod
    def validate_email(cls, v: str) -> str:
        if "@" not in v or "." not in v.split("@")[-1]:
            raise ValueError("Format d'email invalide")
        return v.strip().lower()


class UserUpdate(BaseModel):
    current_program: str | None = None
    academic_level: str | None = None
    interests: str | None = None
    city: str | None = None
    notes_gpa: str | None = None
    language: str | None = None


class UserResponse(BaseModel):
    id: int
    email: str
    full_name: str | None = None
    current_program: str | None = None
    academic_level: str | None = None
    interests: str | None = None
    city: str | None = None
    notes_gpa: str | None = None
    language: str | None = None

    model_config = ConfigDict(from_attributes=True)


class UserProfile(UserResponse):
    favorites_count: int = 0
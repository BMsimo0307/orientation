"""Program (filière) ORM model."""
from sqlalchemy import (
    Column,
    Integer,
    String,
    Text,
    Float,
    Boolean,
    JSON,
    ForeignKey,
)
from sqlalchemy.orm import relationship

from app.database import Base


class Program(Base):
    __tablename__ = "programs"

    id = Column(Integer, primary_key=True, index=True)
    name = Column(String, nullable=False, index=True)
    domain = Column(String, nullable=False, index=True)
    level = Column(String, nullable=False, index=True)  # licence | master | doctorat | ingenieur | BTS/DUT
    degree = Column(String, nullable=False)
    duration_years = Column(Float, nullable=False, default=3.0)
    language = Column(String, nullable=False, default="Français")  # Français | Arabe | Anglais | Bilingue
    admission_type = Column(String, nullable=False, index=True)  # sur_candidature | concours | parcours_choisi
    description = Column(Text, nullable=True)
    career_prospects = Column(Text, nullable=True)
    skills_interest = Column(Text, nullable=True)
    admission_criteria = Column(Text, nullable=True)
    tuition_fees = Column(Text, nullable=True)
    website = Column(String, nullable=True)
    is_active = Column(Boolean, default=True)
    # Searchable keywords for RAG (comma separated / list)
    keywords = Column(JSON, nullable=True)

    institution_id = Column(Integer, ForeignKey("institutions.id"), nullable=False)
    institution = relationship("Institution", backref="programs")
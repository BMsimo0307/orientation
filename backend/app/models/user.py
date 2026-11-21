"""User ORM model with simple password hashing."""
from sqlalchemy import Boolean, Column, Integer, String, Text
from sqlalchemy.orm import relationship

from app.database import Base


class User(Base):
    __tablename__ = "users"

    id = Column(Integer, primary_key=True, index=True)
    email = Column(String, unique=True, index=True, nullable=False)
    hashed_password = Column(String, nullable=False)
    full_name = Column(String, nullable=True)
    current_program = Column(String, nullable=True)  # filière actuelle
    academic_level = Column(String, nullable=True)  # licence/master/etc.
    interests = Column(Text, nullable=True)  # centres d'intérêt séparés par des virgules
    city = Column(String, nullable=True)  # ville souhaitée
    notes_gpa = Column(String, nullable=True)  # ex: "16/20"
    language = Column(String, default="fr")  # fr | ar | en
    is_active = Column(Boolean, default=True)

    favorites = relationship("UserProgram", back_populates="user", cascade="all, delete-orphan")
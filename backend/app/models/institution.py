"""Institution (university, Grande école, centre) ORM model."""
from sqlalchemy import Column, Integer, String, Text

from app.database import Base


class Institution(Base):
    __tablename__ = "institutions"

    id = Column(Integer, primary_key=True, index=True)
    name = Column(String, nullable=False, index=True)
    city = Column(String, nullable=False, index=True)
    country = Column(String, nullable=False, default="Maroc")
    type = Column(String, nullable=False)  # universite | grande_ecole | centre
    website = Column(String, nullable=True)
    description = Column(Text, nullable=True)
    logo_url = Column(String, nullable=True)
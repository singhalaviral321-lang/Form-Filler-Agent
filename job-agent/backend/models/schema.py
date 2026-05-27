from sqlalchemy import create_engine, Column, Integer, String, Boolean, Text, JSON, DateTime
from sqlalchemy.orm import declarative_base, sessionmaker, Session
from datetime import datetime
from typing import Generator
import os

DATABASE_URL = os.getenv("DATABASE_URL", "sqlite:///./data/profile.db")
# Ensure data directory exists
os.makedirs("./data", exist_ok=True)

engine = create_engine(DATABASE_URL, connect_args={"check_same_thread": False})
SessionLocal = sessionmaker(bind=engine, autocommit=False, autoflush=False)
Base = declarative_base()

def get_db() -> Generator:
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()

class UserProfile(Base):
    __tablename__ = "user_profile"
    id = Column(Integer, primary_key=True, index=True)
    name = Column(String, default="")
    email = Column(String, default="")
    phone = Column(String, default="")
    location = Column(String, default="")
    linkedin_url = Column(String, default="")
    github_url = Column(String, default="")
    portfolio_url = Column(String, default="")
    summary = Column(Text, default="")
    current_role = Column(String, default="")
    current_company = Column(String, default="")
    years_experience = Column(String, default="")
    notice_period = Column(String, default="")
    expected_salary_range = Column(String, default="")
    work_experience = Column(JSON, default=[])
    education = Column(JSON, default=[])
    skills = Column(JSON, default=[])
    projects = Column(JSON, default=[])
    custom_fields = Column(JSON, default={})  # Free-form key-value pairs
    voice_guidelines = Column(Text, default="")
    writing_guidelines = Column(JSON, default={})
    created_at = Column(DateTime, default=datetime.utcnow)
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)

class Application(Base):
    __tablename__ = "applications"
    id = Column(Integer, primary_key=True, index=True)
    company = Column(String, default="")
    job_title = Column(String, default="")
    url = Column(String, default="")
    status = Column(String, default="applied")
    applied_date = Column(String, default="")
    resume_used = Column(String, default="")
    notes = Column(Text, default="")

class Settings(Base):
    __tablename__ = "settings"
    id = Column(Integer, primary_key=True)
    key = Column(String, unique=True)
    value = Column(Text, default="")

Base.metadata.create_all(bind=engine)

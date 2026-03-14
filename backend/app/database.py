"""
Database configuration and models
"""

from sqlalchemy.ext.asyncio import create_async_engine, AsyncSession, async_sessionmaker
from sqlalchemy.orm import DeclarativeBase
from sqlalchemy import Column, Integer, String, Text, Float, DateTime, JSON, ForeignKey
from sqlalchemy.orm import relationship
from datetime import datetime
import os
from dotenv import load_dotenv

# Load environment variables
load_dotenv()

# Get DATABASE_URL and ensure it uses async driver
_db_url = os.getenv("DATABASE_URL", "sqlite:///../interview_bot.db")
if _db_url.startswith("sqlite:///") and "aiosqlite" not in _db_url:
    DATABASE_URL = _db_url.replace("sqlite:///", "sqlite+aiosqlite:///")
elif _db_url.startswith("mysql://") and "aiomysql" not in _db_url:
    DATABASE_URL = _db_url.replace("mysql://", "mysql+aiomysql://")
elif _db_url.startswith("mysql+pymysql://"):
    DATABASE_URL = _db_url.replace("mysql+pymysql://", "mysql+aiomysql://")
else:
    DATABASE_URL = _db_url

engine = create_async_engine(DATABASE_URL, echo=True)
async_session = async_sessionmaker(engine, class_=AsyncSession, expire_on_commit=False)


class Base(DeclarativeBase):
    pass


class User(Base):
    __tablename__ = "users"

    id = Column(Integer, primary_key=True, index=True)
    full_name = Column(String(100))
    email = Column(String(100), unique=True, index=True)
    hashed_password = Column(String(255))
    created_at = Column(DateTime, default=datetime.utcnow)


class Interview(Base):
    __tablename__ = "interviews"

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id"), nullable=True) # Optional for now to keep existing data compatible
    session_id = Column(String(50), unique=True, index=True)
    candidate_name = Column(String(100))
    email = Column(String(100))
    resume_text = Column(Text)
    resume_data = Column(JSON)  # Parsed resume data
    questions = Column(JSON)  # Generated questions
    answers = Column(JSON)  # User answers
    confidence_scores = Column(JSON)  # Per-question confidence scores
    overall_confidence = Column(Float)  # Average confidence score
    analysis_report = Column(JSON)  # Final analysis report
    created_at = Column(DateTime, default=datetime.utcnow)
    completed_at = Column(DateTime, nullable=True)
    status = Column(String(20), default="pending")  # pending, in_progress, completed


async def init_db():
    async with engine.begin() as conn:
        await conn.run_sync(Base.metadata.create_all)


async def get_db():
    async with async_session() as session:
        try:
            yield session
        finally:
            await session.close()

from datetime import datetime
from sqlalchemy import Column, Integer, String, Float, Date, DateTime, ForeignKey, Boolean
from sqlalchemy.orm import relationship
from app.db.session import Base


class ExamProfile(Base):
    __tablename__ = "exam_profiles"

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id", ondelete="CASCADE"), nullable=True)  # Null ise hazır sistem şablonu
    title = Column(String(150), nullable=False)
    is_template = Column(Boolean, default=False)
    target_score = Column(Float, nullable=False, default=70.0)
    max_score = Column(Float, nullable=False, default=100.0)
    duration_minutes = Column(Integer, nullable=False, default=180)
    penalty_ratio = Column(Float, nullable=False, default=0.0)  # 0.0 (götürmez) veya 0.25 (4 yanlış 1 doğru)
    exam_date = Column(Date, nullable=True)
    created_at = Column(DateTime, default=datetime.utcnow)

    user = relationship("User", back_populates="exam_profiles")
    topics = relationship("ExamTopic", back_populates="exam_profile", cascade="all, delete-orphan")
    attempts = relationship("ExamAttempt", back_populates="exam_profile", cascade="all, delete-orphan")


class ExamTopic(Base):
    __tablename__ = "exam_topics"

    id = Column(Integer, primary_key=True, index=True)
    exam_profile_id = Column(Integer, ForeignKey("exam_profiles.id", ondelete="CASCADE"), nullable=False)
    name = Column(String(120), nullable=False)
    question_count = Column(Integer, nullable=False, default=10)

    exam_profile = relationship("ExamProfile", back_populates="topics")
    breakdowns = relationship("AttemptBreakdown", back_populates="topic", cascade="all, delete-orphan")
    review_cards = relationship("ReviewCard", back_populates="topic", cascade="all, delete-orphan")
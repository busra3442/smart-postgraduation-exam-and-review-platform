from datetime import datetime
from sqlalchemy import Column, Integer, Float, DateTime, ForeignKey
from sqlalchemy.orm import relationship
from app.db.session import Base


class ExamAttempt(Base):
    __tablename__ = "exam_attempts"

    id = Column(Integer, primary_key=True, index=True)
    exam_profile_id = Column(Integer, ForeignKey("exam_profiles.id", ondelete="CASCADE"), nullable=False)
    attempt_date = Column(DateTime, default=datetime.utcnow)
    total_correct = Column(Integer, nullable=False, default=0)
    total_wrong = Column(Integer, nullable=False, default=0)
    total_empty = Column(Integer, nullable=False, default=0)
    total_net = Column(Float, nullable=False, default=0.0)
    estimated_score = Column(Float, nullable=False, default=0.0)
    duration_used_minutes = Column(Integer, nullable=True)

    exam_profile = relationship("ExamProfile", back_populates="attempts")
    breakdowns = relationship("AttemptBreakdown", back_populates="attempt", cascade="all, delete-orphan")


class AttemptBreakdown(Base):
    __tablename__ = "attempt_breakdowns"

    id = Column(Integer, primary_key=True, index=True)
    attempt_id = Column(Integer, ForeignKey("exam_attempts.id", ondelete="CASCADE"), nullable=False)
    topic_id = Column(Integer, ForeignKey("exam_topics.id", ondelete="CASCADE"), nullable=False)
    correct_count = Column(Integer, nullable=False, default=0)
    wrong_count = Column(Integer, nullable=False, default=0)
    empty_count = Column(Integer, nullable=False, default=0)
    time_spent_minutes = Column(Float, nullable=True)

    attempt = relationship("ExamAttempt", back_populates="breakdowns")
    topic = relationship("ExamTopic", back_populates="breakdowns")
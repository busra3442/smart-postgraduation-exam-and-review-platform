from datetime import date, datetime
from pydantic import BaseModel, Field


class TopicCreate(BaseModel):
    name: str = Field(..., min_length=1, max_length=120)
    question_count: int = Field(..., ge=1)


class TopicResponse(TopicCreate):
    id: int

    class Config:
        from_attributes = True


class ExamProfileCreate(BaseModel):
    title: str = Field(..., min_length=2, max_length=150)
    target_score: float = Field(default=70.0, ge=0)
    max_score: float = Field(default=100.0, gt=0)
    duration_minutes: int = Field(default=180, ge=1)
    penalty_ratio: float = Field(default=0.0, ge=0.0, le=1.0)
    exam_date: date | None = None
    topics: list[TopicCreate] = Field(..., min_length=1)


class ExamProfileResponse(BaseModel):
    id: int
    title: str
    is_template: bool
    target_score: float
    max_score: float
    duration_minutes: int
    penalty_ratio: float
    exam_date: date | None
    topics: list[TopicResponse]

    class Config:
        from_attributes = True


class BreakdownInput(BaseModel):
    topic_id: int
    correct_count: int = Field(..., ge=0)
    wrong_count: int = Field(..., ge=0)
    empty_count: int = Field(default=0, ge=0)
    time_spent_minutes: float | None = Field(default=None, ge=0)


class AttemptCreate(BaseModel):
    exam_profile_id: int
    duration_used_minutes: int | None = Field(default=None, ge=1)
    breakdowns: list[BreakdownInput] = Field(..., min_length=1)


class AttemptBreakdownResponse(BaseModel):
    topic_id: int
    correct_count: int
    wrong_count: int
    empty_count: int
    time_spent_minutes: float | None = None

    class Config:
        from_attributes = True


class AttemptResponse(BaseModel):
    id: int
    exam_profile_id: int
    attempt_date: datetime
    total_correct: int
    total_wrong: int
    total_empty: int
    total_net: float
    estimated_score: float
    duration_used_minutes: int | None
    breakdowns: list[AttemptBreakdownResponse] = []

    class Config:
        from_attributes = True


class ReviewCardCreate(BaseModel):
    topic_id: int
    front_content: str = Field(..., min_length=1)
    back_content: str = Field(..., min_length=1)
    error_reason: str | None = Field(default=None, max_length=80)


class ReviewCardGrade(BaseModel):
    quality: int = Field(..., ge=0, le=5, description="0: Unuttum, 3: Zorlandım, 4: İyi, 5: Çok Kolay")


class ReviewCardResponse(BaseModel):
    id: int
    topic_id: int
    front_content: str
    back_content: str
    error_reason: str | None
    easiness_factor: float
    interval_days: int
    repetitions: int
    next_review_date: date

    class Config:
        from_attributes = True

class ReviewCardUpdate(BaseModel):
    topic_id: int | None = None
    front_content: str | None = Field(default=None, min_length=1)
    back_content: str | None = Field(default=None, min_length=1)
    error_reason: str | None = Field(default=None, max_length=80)
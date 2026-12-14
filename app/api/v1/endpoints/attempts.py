from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy import select
from sqlalchemy.orm import selectinload
from sqlalchemy.ext.asyncio import AsyncSession
from app.db.session import get_db
from app.core.redis import get_redis
from app.models.user import User
from app.models.exam import ExamProfile
from app.models.attempt import ExamAttempt, AttemptBreakdown
from app.schemas.exam import AttemptCreate, AttemptResponse
from app.services.scoring_strategy import get_scoring_strategy
from app.api.deps import get_current_user

router = APIRouter()


@router.post("/", response_model=AttemptResponse, status_code=status.HTTP_201_CREATED)
async def submit_exam_attempt(
    attempt_in: AttemptCreate,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    result = await db.execute(
        select(ExamProfile)
        .options(selectinload(ExamProfile.topics))
        .where(ExamProfile.id == attempt_in.exam_profile_id, ExamProfile.user_id == current_user.id)
    )
    profile = result.scalars().first()
    if not profile:
        raise HTTPException(status_code=404, detail="Sınav profili bulunamadı.")

    valid_topic_ids = {t.id for t in profile.topics}
    total_questions = sum(t.question_count for t in profile.topics)

    total_correct = sum(b.correct_count for b in attempt_in.breakdowns)
    total_wrong = sum(b.wrong_count for b in attempt_in.breakdowns)
    total_empty = sum(b.empty_count for b in attempt_in.breakdowns)

    strategy = get_scoring_strategy(profile.penalty_ratio)
    total_net = strategy.calculate_net(total_correct, total_wrong)
    estimated_score = strategy.calculate_score(total_net, total_questions, profile.max_score)

    attempt = ExamAttempt(
        exam_profile_id=profile.id,
        total_correct=total_correct,
        total_wrong=total_wrong,
        total_empty=total_empty,
        total_net=total_net,
        estimated_score=estimated_score,
        duration_used_minutes=attempt_in.duration_used_minutes,
    )
    db.add(attempt)
    await db.flush()

    for b in attempt_in.breakdowns:
        if b.topic_id not in valid_topic_ids:
            raise HTTPException(status_code=400, detail=f"Geçersiz konu ID: {b.topic_id}")
        db.add(
            AttemptBreakdown(
                attempt_id=attempt.id,
                topic_id=b.topic_id,
                correct_count=b.correct_count,
                wrong_count=b.wrong_count,
                empty_count=b.empty_count,
                time_spent_minutes=b.time_spent_minutes,
            )
        )

    await db.commit()

    # Yeni deneme eklendiği için Redis'teki analitik önbelleğini temizle
    r = await get_redis()
    await r.delete(f"analytics:user:{current_user.id}:profile:{profile.id}")

    # Oluşturulan denemeyi konu detaylarıyla (breakdowns) birlikte tekrar yükleyip döndür
    created_result = await db.execute(
        select(ExamAttempt)
        .options(selectinload(ExamAttempt.breakdowns))
        .where(ExamAttempt.id == attempt.id)
    )
    return created_result.scalars().first()


@router.get("/{exam_profile_id}", response_model=list[AttemptResponse])
async def list_attempts_for_exam(
    exam_profile_id: int,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    result = await db.execute(
        select(ExamAttempt)
        .options(selectinload(ExamAttempt.breakdowns))
        .join(ExamProfile)
        .where(ExamAttempt.exam_profile_id == exam_profile_id, ExamProfile.user_id == current_user.id)
        .order_by(ExamAttempt.attempt_date.asc())
    )
    return result.scalars().all()
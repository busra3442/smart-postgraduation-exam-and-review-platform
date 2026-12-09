import json
from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy import select, func
from sqlalchemy.ext.asyncio import AsyncSession
from app.db.session import get_db
from app.core.redis import get_redis
from app.models.user import User
from app.models.exam import ExamProfile, ExamTopic
from app.models.attempt import ExamAttempt, AttemptBreakdown
from app.api.deps import get_current_user

router = APIRouter()


@router.get("/exam/{exam_profile_id}")
async def get_exam_analytics(
    exam_profile_id: int,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    cache_key = f"analytics:user:{current_user.id}:profile:{exam_profile_id}"
    r = await get_redis()
    cached_data = await r.get(cache_key)
    if cached_data:
        payload = json.loads(cached_data)
        payload["source"] = "redis_cache"
        return payload

    profile_res = await db.execute(
        select(ExamProfile).where(ExamProfile.id == exam_profile_id, ExamProfile.user_id == current_user.id)
    )
    profile = profile_res.scalars().first()
    if not profile:
        raise HTTPException(status_code=404, detail="Sınav profili bulunamadı.")

    attempts_res = await db.execute(
        select(ExamAttempt)
        .where(ExamAttempt.exam_profile_id == exam_profile_id)
        .order_by(ExamAttempt.attempt_date.asc())
    )
    attempts = attempts_res.scalars().all()

    topic_stats_res = await db.execute(
        select(
            ExamTopic.id,
            ExamTopic.name,
            func.coalesce(func.sum(AttemptBreakdown.correct_count), 0).label("correct"),
            func.coalesce(func.sum(AttemptBreakdown.wrong_count), 0).label("wrong"),
            func.coalesce(func.sum(AttemptBreakdown.empty_count), 0).label("empty"),
        )
        .outerjoin(AttemptBreakdown, AttemptBreakdown.topic_id == ExamTopic.id)
        .where(ExamTopic.exam_profile_id == exam_profile_id)
        .group_by(ExamTopic.id, ExamTopic.name)
    )

    topic_performance = []
    for row in topic_stats_res.all():
        total_answered = row.correct + row.wrong + row.empty
        accuracy = round((row.correct / total_answered) * 100, 1) if total_answered > 0 else 0.0
        topic_performance.append(
            {
                "topic_id": row.id,
                "topic_name": row.name,
                "correct": row.correct,
                "wrong": row.wrong,
                "empty": row.empty,
                "accuracy_percent": accuracy,
            }
        )

    # Doğruluk oranı en düşük (en zayıf) konulardan en güçlüye sırala
    topic_performance.sort(key=lambda x: x["accuracy_percent"])

    latest_score = attempts[-1].estimated_score if attempts else 0.0
    score_gap = round(profile.target_score - latest_score, 2)

    response_payload = {
        "source": "postgresql_computed",
        "exam_title": profile.title,
        "target_score": profile.target_score,
        "latest_score": latest_score,
        "points_needed_for_target": max(0.0, score_gap),
        "total_attempts": len(attempts),
        "score_history": [
            {
                "attempt_id": a.id,
                "date": a.attempt_date.strftime("%Y-%m-%d"),
                "net": a.total_net,
                "score": a.estimated_score,
            }
            for a in attempts
        ],
        "weakest_topics_priority": topic_performance,
    }

    await r.setex(cache_key, 300, json.dumps(response_payload))
    return response_payload
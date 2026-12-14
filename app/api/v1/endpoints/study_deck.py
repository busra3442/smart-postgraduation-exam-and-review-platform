from datetime import date
from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession
from app.db.session import get_db
from app.models.user import User
from app.models.exam import ExamTopic, ExamProfile
from app.models.review_card import ReviewCard
from app.schemas.exam import ReviewCardCreate, ReviewCardUpdate, ReviewCardGrade, ReviewCardResponse
from app.services.sm2_algorithm import calculate_sm2
from app.api.deps import get_current_user

router = APIRouter()


@router.post("/cards", response_model=ReviewCardResponse, status_code=status.HTTP_201_CREATED)
async def create_review_card(
    card_in: ReviewCardCreate,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    topic_res = await db.execute(
        select(ExamTopic).join(ExamProfile).where(ExamTopic.id == card_in.topic_id, ExamProfile.user_id == current_user.id)
    )
    if not topic_res.scalars().first():
        raise HTTPException(status_code=404, detail="Konu bulunamadı veya bu kullanıcıya ait değil.")

    card = ReviewCard(
        user_id=current_user.id,
        topic_id=card_in.topic_id,
        front_content=card_in.front_content,
        back_content=card_in.back_content,
        error_reason=card_in.error_reason,
    )
    db.add(card)
    await db.commit()
    await db.refresh(card)
    return card


@router.get("/cards", response_model=list[ReviewCardResponse])
async def get_all_cards(
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Tarih sınırı olmadan kullanıcının tüm tekrar kartlarını döndürür."""
    result = await db.execute(
        select(ReviewCard)
        .where(ReviewCard.user_id == current_user.id)
        .order_by(ReviewCard.id.desc())
    )
    return result.scalars().all()


@router.get("/due", response_model=list[ReviewCardResponse])
async def get_due_cards(
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """SM-2 takvimine göre bugün tekrar zamanı gelen kartları döndürür."""
    result = await db.execute(
        select(ReviewCard)
        .where(ReviewCard.user_id == current_user.id, ReviewCard.next_review_date <= date.today())
        .order_by(ReviewCard.next_review_date.asc())
    )
    return result.scalars().all()


@router.patch("/cards/{card_id}", response_model=ReviewCardResponse)
async def update_review_card(
    card_id: int,
    card_in: ReviewCardUpdate,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Kullanıcının mevcut bir tekrar kartının içeriğini veya konusunu düzenlemesini sağlar."""
    result = await db.execute(
        select(ReviewCard).where(ReviewCard.id == card_id, ReviewCard.user_id == current_user.id)
    )
    card = result.scalars().first()
    if not card:
        raise HTTPException(status_code=404, detail="Tekrar kartı bulunamadı.")

    if card_in.topic_id is not None:
        topic_res = await db.execute(
            select(ExamTopic).join(ExamProfile).where(ExamTopic.id == card_in.topic_id, ExamProfile.user_id == current_user.id)
        )
        if not topic_res.scalars().first():
            raise HTTPException(status_code=404, detail="Geçersiz konu ID.")
        card.topic_id = card_in.topic_id

    if card_in.front_content is not None:
        card.front_content = card_in.front_content
    if card_in.back_content is not None:
        card.back_content = card_in.back_content
    if card_in.error_reason is not None:
        card.error_reason = card_in.error_reason

    await db.commit()
    await db.refresh(card)
    return card


@router.post("/cards/{card_id}/review", response_model=ReviewCardResponse)
async def grade_review_card(
    card_id: int,
    grade_in: ReviewCardGrade,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    result = await db.execute(
        select(ReviewCard).where(ReviewCard.id == card_id, ReviewCard.user_id == current_user.id)
    )
    card = result.scalars().first()
    if not card:
        raise HTTPException(status_code=404, detail="Tekrar kartı bulunamadı.")

    sm2_out = calculate_sm2(
        quality=grade_in.quality,
        repetitions=card.repetitions,
        easiness_factor=card.easiness_factor,
        interval_days=card.interval_days,
    )
    card.easiness_factor = sm2_out.easiness_factor
    card.interval_days = sm2_out.interval_days
    card.repetitions = sm2_out.repetitions
    card.next_review_date = sm2_out.next_review_date

    await db.commit()
    await db.refresh(card)
    return card


@router.delete("/cards/{card_id}", status_code=status.HTTP_204_NO_CONTENT)
async def delete_review_card(
    card_id: int,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Kullanıcının kendi tekrar kartını silmesini sağlar."""
    result = await db.execute(
        select(ReviewCard).where(ReviewCard.id == card_id, ReviewCard.user_id == current_user.id)
    )
    card = result.scalars().first()
    if not card:
        raise HTTPException(status_code=404, detail="Tekrar kartı bulunamadı.")

    await db.delete(card)
    await db.commit()
    return None


@router.delete("/cards", status_code=status.HTTP_204_NO_CONTENT)
async def delete_all_review_cards(
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Kullanıcının tüm tekrar kartlarını tek seferde sıfırlar."""
    result = await db.execute(select(ReviewCard).where(ReviewCard.user_id == current_user.id))
    cards = result.scalars().all()
    for card in cards:
        await db.delete(card)
    await db.commit()
    return None
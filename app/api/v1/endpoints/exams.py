from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy import select
from sqlalchemy.orm import selectinload
from sqlalchemy.ext.asyncio import AsyncSession
from app.db.session import get_db
from app.models.user import User
from app.models.exam import ExamProfile, ExamTopic
from app.schemas.exam import ExamProfileCreate, ExamProfileResponse
from app.api.deps import get_current_user

router = APIRouter()

YOKDIL_TOPICS_TEMPLATE = [
    ("Kelime Bilgisi (Vocabulary)", 6),
    ("Dil Bilgisi (Grammar)", 14),
    ("Cloze Test (Boşluk Doldurma)", 10),
    ("Cümle Tamamlama", 11),
    ("İngilizce - Türkçe Çeviri", 6),
    ("Türkçe - İngilizce Çeviri", 6),
    ("Paragraf Tamamlama", 6),
    ("Anlam Bütünlüğünü Bozan Cümle", 6),
    ("Okuma Parçaları (Paragraf)", 15),
]


async def ensure_yokdil_template_exists(db: AsyncSession) -> None:
    """Veritabanında bağımsız YÖKDİL şablonu yoksa 80 soruluk gerçek dağılımla otomatik oluşturur."""
    res = await db.execute(
        select(ExamProfile).where(
            ExamProfile.is_template == True,
            ExamProfile.title == "YÖKDİL Hazır Şablonu",
        )
    )
    if res.scalars().first():
        return

    yokdil_tpl = ExamProfile(
        title="YÖKDİL Hazır Şablonu",
        is_template=True,
        target_score=80.0,
        max_score=100.0,
        duration_minutes=180,
        penalty_ratio=0.0,
    )
    db.add(yokdil_tpl)
    await db.flush()

    for t_name, q_count in YOKDIL_TOPICS_TEMPLATE:
        db.add(
            ExamTopic(
                exam_profile_id=yokdil_tpl.id,
                name=t_name,
                question_count=q_count,
            )
        )
    await db.commit()


@router.get("/templates", response_model=list[ExamProfileResponse])
async def list_exam_templates(db: AsyncSession = Depends(get_db)):
    await ensure_yokdil_template_exists(db)
    result = await db.execute(
        select(ExamProfile)
        .options(selectinload(ExamProfile.topics))
        .where(ExamProfile.is_template == True)
    )
    return result.scalars().all()


@router.post("/templates/{template_id}/clone", response_model=ExamProfileResponse, status_code=status.HTTP_201_CREATED)
async def clone_template_to_user(
    template_id: int,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    result = await db.execute(
        select(ExamProfile)
        .options(selectinload(ExamProfile.topics))
        .where(ExamProfile.id == template_id, ExamProfile.is_template == True)
    )
    template = result.scalars().first()
    if not template:
        raise HTTPException(status_code=404, detail="Sınav şablonu bulunamadı.")

    cloned_profile = ExamProfile(
        user_id=current_user.id,
        title=template.title.replace(" Hazır Şablonu", ""),
        is_template=False,
        target_score=template.target_score,
        max_score=template.max_score,
        duration_minutes=template.duration_minutes,
        penalty_ratio=template.penalty_ratio,
    )
    db.add(cloned_profile)
    await db.flush()

    for topic in template.topics:
        db.add(ExamTopic(exam_profile_id=cloned_profile.id, name=topic.name, question_count=topic.question_count))

    await db.commit()

    refreshed = await db.execute(
        select(ExamProfile).options(selectinload(ExamProfile.topics)).where(ExamProfile.id == cloned_profile.id)
    )
    return refreshed.scalars().first()


@router.post("/", response_model=ExamProfileResponse, status_code=status.HTTP_201_CREATED)
async def create_custom_exam(
    exam_in: ExamProfileCreate,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    profile = ExamProfile(
        user_id=current_user.id,
        title=exam_in.title,
        is_template=False,
        target_score=exam_in.target_score,
        max_score=exam_in.max_score,
        duration_minutes=exam_in.duration_minutes,
        penalty_ratio=exam_in.penalty_ratio,
        exam_date=exam_in.exam_date,
    )
    db.add(profile)
    await db.flush()

    for t in exam_in.topics:
        db.add(ExamTopic(exam_profile_id=profile.id, name=t.name, question_count=t.question_count))

    await db.commit()

    refreshed = await db.execute(
        select(ExamProfile).options(selectinload(ExamProfile.topics)).where(ExamProfile.id == profile.id)
    )
    return refreshed.scalars().first()


@router.get("/", response_model=list[ExamProfileResponse])
async def list_my_exams(
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    result = await db.execute(
        select(ExamProfile)
        .options(selectinload(ExamProfile.topics))
        .where(ExamProfile.user_id == current_user.id)
    )
    return result.scalars().all()
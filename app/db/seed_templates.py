from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession
from app.models.exam import ExamProfile, ExamTopic


DEFAULT_TEMPLATES = [
    {
        "title": "YDS / YÖKDİL Hazır Şablonu",
        "target_score": 75.0,
        "max_score": 100.0,
        "duration_minutes": 180,
        "penalty_ratio": 0.0,
        "topics": [
            ("Kelime Bilgisi (Vocabulary)", 6),
            ("Dilbilgisi (Grammar)", 10),
            ("Cloze Test", 10),
            ("Cümle Tamamlama", 10),
            ("İngilizce - Türkçe Çeviri", 3),
            ("Türkçe - İngilizce Çeviri", 3),
            ("Paragraf Soruları", 20),
            ("Diyalog Tamamlama", 5),
            ("Anlamca En Yakın Cümle (Restatement)", 4),
            ("Paragraf Tamamlama", 4),
            ("Anlam Bütünlüğünü Bozan Cümle", 5),
        ],
    },
    {
        "title": "ALES Genel Hazır Şablonu",
        "target_score": 85.0,
        "max_score": 100.0,
        "duration_minutes": 150,
        "penalty_ratio": 0.25,
        "topics": [
            ("Temel Kavramlar ve Cebir", 15),
            ("Problemler", 18),
            ("Geometri", 7),
            ("Sayısal Mantık", 10),
            ("Sözcükte ve Cümlede Anlam", 12),
            ("Paragraf", 26),
            ("Sözel Mantık", 12),
        ],
    },
]


async def seed_exam_templates(db: AsyncSession) -> None:
    result = await db.execute(select(ExamProfile).where(ExamProfile.is_template == True))
    if result.scalars().first():
        return

    for tpl in DEFAULT_TEMPLATES:
        profile = ExamProfile(
            user_id=None,
            title=tpl["title"],
            is_template=True,
            target_score=tpl["target_score"],
            max_score=tpl["max_score"],
            duration_minutes=tpl["duration_minutes"],
            penalty_ratio=tpl["penalty_ratio"],
        )
        db.add(profile)
        await db.flush()

        for topic_name, q_count in tpl["topics"]:
            db.add(ExamTopic(exam_profile_id=profile.id, name=topic_name, question_count=q_count))

    await db.commit()
from fastapi import APIRouter
from app.api.v1.endpoints import auth, exams, attempts, study_deck, analytics

api_router = APIRouter()
api_router.include_router(auth.router, prefix="/auth", tags=["Kimlik Doğrulama"])
api_router.include_router(exams.router, prefix="/exams", tags=["Sınav Profilleri & Şablonlar"])
api_router.include_router(attempts.router, prefix="/attempts", tags=["Deneme Sonuçları"])
api_router.include_router(study_deck.router, prefix="/study-deck", tags=["SM-2 Akıllı Tekrar Kartları"])
api_router.include_router(analytics.router, prefix="/analytics", tags=["Performans Analitiği"])
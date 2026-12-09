from contextlib import asynccontextmanager
from fastapi import FastAPI, Depends
from fastapi.middleware.cors import CORSMiddleware
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import text
from app.core.config import settings
from app.db.session import get_db, engine, Base, AsyncSessionLocal
from app.db.seed_templates import seed_exam_templates
from app.core.redis import get_redis
from app.api.v1.api import api_router
from app.models import user, exam, attempt, review_card


@asynccontextmanager
async def lifespan(app: FastAPI):
    async with engine.begin() as conn:
        await conn.run_sync(Base.metadata.create_all)
    async with AsyncSessionLocal() as session:
        await seed_exam_templates(session)
    yield


app = FastAPI(
    title=settings.PROJECT_NAME,
    description="Dinamik Sınav Analitiği ve Akıllı Tekrar Motoru API",
    version="1.0.0",
    lifespan=lifespan,
)

# Bir sonraki adımda kuracağımız Next.js arayüzünün (localhost:3000) bağlanabilmesi için CORS
app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:3000", "http://127.0.0.1:3000"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(api_router, prefix="/api/v1")


@app.get("/health", tags=["Sistem"])
async def health_check(db: AsyncSession = Depends(get_db)):
    await db.execute(text("SELECT 1"))
    r = await get_redis()
    await r.ping()
    return {
        "status": "ok",
        "database": "connected",
        "redis": "connected",
    }
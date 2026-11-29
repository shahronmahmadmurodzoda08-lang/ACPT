from datetime import datetime, timezone
from fastapi import Depends, FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from sqlalchemy import text
from sqlalchemy.orm import Session
from app.config import settings
from app.database import get_db
from app.models import RiskIndicator
from app.schemas import RiskIndicatorCreate, RiskIndicatorRead

app = FastAPI(title=settings.app_name, description="API-и ACPT барои таҳлил ва мониторинги нишонаҳои эҳтимолии хавф.", version=settings.app_version)
app.add_middleware(CORSMiddleware, allow_origins=settings.cors_origins, allow_credentials=True, allow_methods=["GET", "POST"], allow_headers=["Authorization", "Content-Type"])

@app.get("/")
def root():
    return {"name": settings.app_name, "version": settings.app_version, "status": "running", "website": "https://acpt.tj"}

@app.get("/api/health")
def health(db: Session = Depends(get_db)):
    try:
        db.execute(text("SELECT 1"))
    except Exception as exc:
        raise HTTPException(status_code=503, detail="Database unavailable") from exc
    return {"status": "ok", "database": "connected", "timestamp": datetime.now(timezone.utc).isoformat()}

@app.get("/api/v1/modules")
def get_modules():
    return [
        {"id":"tenders","name":"Таҳлили тендерҳо"},
        {"id":"companies","name":"Таҳлили ширкатҳо"},
        {"id":"finance","name":"Таҳлили молиявӣ"},
        {"id":"documents","name":"Таҳлили ҳуҷҷатҳо"},
        {"id":"cases","name":"Идоракунии парвандаҳо"},
        {"id":"analytics","name":"Харитаи хавфҳо"},
    ]

@app.post("/api/v1/indicators", response_model=RiskIndicatorRead, status_code=201)
def create_indicator(payload: RiskIndicatorCreate, db: Session = Depends(get_db)):
    item = RiskIndicator(**payload.model_dump())
    db.add(item)
    db.commit()
    db.refresh(item)
    return item

@app.get("/api/v1/indicators", response_model=list[RiskIndicatorRead])
def list_indicators(limit: int = 50, db: Session = Depends(get_db)):
    if not 1 <= limit <= 200:
        raise HTTPException(status_code=422, detail="limit must be between 1 and 200")
    return db.query(RiskIndicator).order_by(RiskIndicator.created_at.desc()).limit(limit).all()

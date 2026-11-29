from datetime import datetime, timezone
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, Field

app = FastAPI(
    title="ACPT API",
    description="API-и намоишии платформа барои таҳлили нишонаҳои эҳтимолии хавф.",
    version="0.1.0",
)

# Дар марҳилаи истеҳсолӣ рӯйхати origin-ҳо бояд маҳдуд карда шавад.
app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:5173", "http://127.0.0.1:5173"],
    allow_credentials=True,
    allow_methods=["GET", "POST"],
    allow_headers=["*"],
)

class RiskIndicator(BaseModel):
    title: str = Field(min_length=3, max_length=160)
    category: str = Field(min_length=2, max_length=80)
    description: str = Field(min_length=5, max_length=1000)
    source_reference: str = Field(min_length=2, max_length=300)
    risk_level: str = Field(pattern="^(low|medium|high)$")

@app.get("/")
def root():
    return {
        "name": "ACPT API",
        "version": "0.1.0",
        "status": "demo",
        "message": "API фаъол аст. Ин муҳити намоишӣ мебошад.",
    }

@app.get("/api/health")
def health():
    return {"status": "ok", "timestamp": datetime.now(timezone.utc).isoformat()}

@app.get("/api/v1/modules")
def get_modules():
    return [
        {"id": "tenders", "name": "Таҳлили тендерҳо"},
        {"id": "companies", "name": "Таҳлили ширкатҳо"},
        {"id": "finance", "name": "Таҳлили молиявӣ"},
        {"id": "documents", "name": "Таҳлили ҳуҷҷатҳо"},
        {"id": "cases", "name": "Идоракунии парвандаҳо"},
        {"id": "analytics", "name": "Харитаи хавфҳо"},
    ]

@app.post("/api/v1/demo/indicators", status_code=201)
def create_demo_indicator(indicator: RiskIndicator):
    # Ҳоло маълумот дар база нигоҳ дошта намешавад; ин танҳо endpoint-и намоишист.
    return {
        "accepted": True,
        "demo_only": True,
        "indicator": indicator.model_dump(),
        "created_at": datetime.now(timezone.utc).isoformat(),
        "notice": "Нишонаи хавф далели коррупсия нест ва бояд аз ҷониби инсон санҷида шавад.",
    }

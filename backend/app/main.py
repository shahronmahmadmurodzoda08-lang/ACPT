from datetime import datetime, timezone
from fastapi import Depends, FastAPI, HTTPException, status
from fastapi.middleware.cors import CORSMiddleware
from fastapi.security import OAuth2PasswordRequestForm
from sqlalchemy import text
from sqlalchemy.orm import Session
from app.config import settings
from app.database import get_db
from app.models import AuditEvent, Evidence, ReviewCase, RiskIndicator, User
from app.schemas import RiskIndicatorCreate, RiskIndicatorRead
from app.auth import get_current_user, require_roles
from app.auth_schemas import RegisterRequest, TokenResponse, UserRead
from app.case_schemas import CaseCreate, CaseRead, EvidenceCreate, EvidenceRead
from app.security import create_access_token, hash_password, verify_password

app = FastAPI(title=settings.app_name, description="API-и ACPT барои таҳлил ва мониторинги нишонаҳои эҳтимолии хавф.", version=settings.app_version)
app.add_middleware(CORSMiddleware, allow_origins=settings.cors_origins, allow_credentials=True, allow_methods=["GET", "POST", "PATCH"], allow_headers=["Authorization", "Content-Type"])

def audit(db: Session, actor_id: int | None, action: str, entity_type: str, entity_id: str, details: str = ""):
    db.add(AuditEvent(actor_id=actor_id, action=action, entity_type=entity_type, entity_id=entity_id, details=details))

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

@app.post("/api/v1/auth/register", response_model=UserRead, status_code=201)
def register(payload: RegisterRequest, db: Session = Depends(get_db)):
    if db.query(User).filter(User.username == payload.username).first():
        raise HTTPException(status_code=409, detail="Username already exists")
    # Public self-registration is disabled: newly created accounts remain inactive.
    user = User(username=payload.username, password_hash=hash_password(payload.password), role="viewer", is_active=False)
    db.add(user)
    db.flush()
    audit(db, user.id, "account_registration_requested", "user", str(user.id), "Account requires administrator activation")
    db.commit()
    db.refresh(user)
    return user

@app.post("/api/v1/auth/token", response_model=TokenResponse)
def login(form: OAuth2PasswordRequestForm = Depends(), db: Session = Depends(get_db)):
    user = db.query(User).filter(User.username == form.username).first()
    if not user or not verify_password(form.password, user.password_hash) or not user.is_active:
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Incorrect username or password", headers={"WWW-Authenticate":"Bearer"})
    token = create_access_token(str(user.id), user.role)
    audit(db, user.id, "login", "user", str(user.id))
    db.commit()
    return TokenResponse(access_token=token, expires_in=settings.access_token_minutes * 60)

@app.get("/api/v1/auth/me", response_model=UserRead)
def me(user: User = Depends(get_current_user)):
    return user

@app.post("/api/v1/admin/users/{user_id}/activate", response_model=UserRead)
def activate_user(user_id: int, db: Session = Depends(get_db), admin: User = Depends(require_roles("admin"))):
    user = db.get(User, user_id)
    if not user:
        raise HTTPException(status_code=404, detail="User not found")
    user.is_active = True
    audit(db, admin.id, "activate_user", "user", str(user.id))
    db.commit()
    db.refresh(user)
    return user

@app.post("/api/v1/indicators", response_model=RiskIndicatorRead, status_code=201)
def create_indicator(payload: RiskIndicatorCreate, db: Session = Depends(get_db), user: User = Depends(require_roles("admin", "analyst"))):
    item = RiskIndicator(**payload.model_dump())
    db.add(item)
    db.flush()
    audit(db, user.id, "create_indicator", "risk_indicator", str(item.id), item.title)
    db.commit()
    db.refresh(item)
    return item

@app.get("/api/v1/indicators", response_model=list[RiskIndicatorRead])
def list_indicators(limit: int = 50, db: Session = Depends(get_db), user: User = Depends(get_current_user)):
    if not 1 <= limit <= 200:
        raise HTTPException(status_code=422, detail="limit must be between 1 and 200")
    return db.query(RiskIndicator).order_by(RiskIndicator.created_at.desc()).limit(limit).all()

@app.post("/api/v1/cases", response_model=CaseRead, status_code=201)
def create_case(payload: CaseCreate, db: Session = Depends(get_db), user: User = Depends(require_roles("admin", "analyst", "investigator"))):
    case = ReviewCase(**payload.model_dump(), created_by=user.id)
    db.add(case)
    db.flush()
    audit(db, user.id, "create_case", "review_case", str(case.id), case.title)
    db.commit()
    db.refresh(case)
    return case

@app.get("/api/v1/cases", response_model=list[CaseRead])
def list_cases(db: Session = Depends(get_db), user: User = Depends(require_roles("admin", "analyst", "investigator"))):
    return db.query(ReviewCase).order_by(ReviewCase.created_at.desc()).limit(200).all()

@app.post("/api/v1/cases/{case_id}/evidence", response_model=EvidenceRead, status_code=201)
def add_evidence(case_id: int, payload: EvidenceCreate, db: Session = Depends(get_db), user: User = Depends(require_roles("admin", "investigator"))):
    case = db.get(ReviewCase, case_id)
    if not case:
        raise HTTPException(status_code=404, detail="Case not found")
    evidence = Evidence(case_id=case.id, added_by=user.id, **payload.model_dump())
    db.add(evidence)
    db.flush()
    audit(db, user.id, "add_evidence", "evidence", str(evidence.id), f"case={case.id}; source={payload.source_reference}")
    db.commit()
    db.refresh(evidence)
    return evidence

@app.get("/api/v1/cases/{case_id}/evidence", response_model=list[EvidenceRead])
def list_evidence(case_id: int, db: Session = Depends(get_db), user: User = Depends(require_roles("admin", "analyst", "investigator"))):
    if not db.get(ReviewCase, case_id):
        raise HTTPException(status_code=404, detail="Case not found")
    return db.query(Evidence).filter(Evidence.case_id == case_id).order_by(Evidence.created_at.asc()).all()

@app.get("/api/v1/audit")
def list_audit_events(limit: int = 100, db: Session = Depends(get_db), user: User = Depends(require_roles("admin"))):
    if not 1 <= limit <= 500:
        raise HTTPException(status_code=422, detail="limit must be between 1 and 500")
    rows = db.query(AuditEvent).order_by(AuditEvent.created_at.desc()).limit(limit).all()
    return [{"id":x.id,"actor_id":x.actor_id,"action":x.action,"entity_type":x.entity_type,"entity_id":x.entity_id,"details":x.details,"created_at":x.created_at} for x in rows]

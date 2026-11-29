from datetime import datetime, timezone
from fastapi import Depends, FastAPI, File, HTTPException, UploadFile, status
from fastapi.middleware.cors import CORSMiddleware
from fastapi.security import OAuth2PasswordRequestForm
from sqlalchemy import text, or_
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session
from app.config import settings
from app.database import get_db
from app.models import AuditEvent, Evidence, ReviewCase, RiskIndicator, Tender, User
from app.schemas import RiskIndicatorCreate, RiskIndicatorRead
from app.auth import get_current_user, require_roles
from app.auth_schemas import RegisterRequest, TokenResponse, UserRead
from app.case_schemas import CaseCreate, CaseRead, CaseUpdate, EvidenceCreate, EvidenceRead, UserAdminRead
from app.security import create_access_token, hash_password, verify_password
from app.tender_schemas import TenderCreate, TenderRead
from app.tender_analysis import analyze_tender
from app.company_analysis import summarize_company_activity
from app.company_schemas import CompanyActivityRead
from app.financial_analysis import analyze_recorded_prices
from app.document_analysis import analyze_document_text, extract_pdf_text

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

@app.get("/api/v1/admin/users", response_model=list[UserAdminRead])
def list_users(db: Session = Depends(get_db), admin: User = Depends(require_roles("admin"))):
    return db.query(User).order_by(User.created_at.desc()).limit(200).all()

@app.patch("/api/v1/admin/users/{user_id}", response_model=UserAdminRead)
def update_user_role(user_id: int, role: str, db: Session = Depends(get_db), admin: User = Depends(require_roles("admin"))):
    allowed_roles = {"admin", "analyst", "investigator", "viewer"}
    if role not in allowed_roles:
        raise HTTPException(status_code=422, detail="Invalid role")
    user = db.get(User, user_id)
    if not user:
        raise HTTPException(status_code=404, detail="User not found")
    if user.id == admin.id and role != "admin":
        raise HTTPException(status_code=400, detail="You cannot remove your own administrator role")
    user.role = role
    audit(db, admin.id, "change_user_role", "user", str(user.id), f"role={role}")
    db.commit()
    db.refresh(user)
    return user

@app.patch("/api/v1/cases/{case_id}", response_model=CaseRead)
def update_case(case_id: int, payload: CaseUpdate, db: Session = Depends(get_db), user: User = Depends(require_roles("admin", "investigator"))):
    case = db.get(ReviewCase, case_id)
    if not case:
        raise HTTPException(status_code=404, detail="Case not found")
    changes = payload.model_dump(exclude_unset=True)
    if "assigned_to" in changes and changes["assigned_to"] is not None:
        assignee = db.get(User, changes["assigned_to"])
        if not assignee or not assignee.is_active or assignee.role not in {"admin", "investigator"}:
            raise HTTPException(status_code=422, detail="Assignee must be an active administrator or investigator")
    for key, value in changes.items():
        setattr(case, key, value)
    audit(db, user.id, "update_case", "review_case", str(case.id), str(changes))
    db.commit()
    db.refresh(case)
    return case


@app.post("/api/v1/tenders", response_model=TenderRead, status_code=201)
def create_tender(payload: TenderCreate, db: Session = Depends(get_db), user: User = Depends(require_roles("admin", "analyst"))):
    if db.query(Tender).filter(Tender.external_id == payload.external_id).first():
        raise HTTPException(status_code=409, detail="Tender external_id already exists")
    data = payload.model_dump()
    data["source_url"] = str(payload.source_url)
    try:
        result = analyze_tender(data)
    except ValueError as exc:
        raise HTTPException(status_code=422, detail=str(exc)) from exc
    tender = Tender(
        **data,
        risk_score=result["risk_score"],
        risk_level=result["risk_level"],
        analysis=result["findings"],
        analyzed_at=datetime.now(timezone.utc),
    )
    db.add(tender)
    try:
        db.flush()
        audit(db, user.id, "create_and_analyze_tender", "tender", str(tender.id), f"external_id={tender.external_id}; score={tender.risk_score}")
        db.commit()
    except IntegrityError as exc:
        db.rollback()
        raise HTTPException(status_code=409, detail="Tender external_id already exists") from exc
    db.refresh(tender)
    return tender



@app.get("/api/v1/finance/price-comparisons")
def price_comparisons(limit: int = 2000, db: Session = Depends(get_db), user: User = Depends(require_roles("admin", "analyst", "investigator"))):
    if not 1 <= limit <= 5000:
        raise HTTPException(status_code=422, detail="limit must be between 1 and 5000")
    rows = db.query(Tender).filter(Tender.estimated_value.isnot(None)).order_by(Tender.created_at.desc()).limit(limit).all()
    records = [{
        "external_id": row.external_id,
        "title": row.title,
        "procuring_entity": row.procuring_entity,
        "estimated_value": row.estimated_value,
        "currency": row.currency,
        "source_url": row.source_url,
    } for row in rows]
    return analyze_recorded_prices(records)

@app.get("/api/v1/companies/activity", response_model=list[CompanyActivityRead])
def company_activity(limit: int = 1000, db: Session = Depends(get_db), user: User = Depends(require_roles("admin", "analyst", "investigator"))):
    if not 1 <= limit <= 5000:
        raise HTTPException(status_code=422, detail="limit must be between 1 and 5000")
    rows = db.query(Tender).filter(Tender.winner_company_name.isnot(None)).order_by(Tender.created_at.desc()).limit(limit).all()
    records = [{
        "external_id": row.external_id,
        "winner_company_name": row.winner_company_name,
        "title": row.title,
        "procuring_entity": row.procuring_entity,
        "estimated_value": row.estimated_value,
        "currency": row.currency,
        "source_url": row.source_url,
    } for row in rows]
    return summarize_company_activity(records)

@app.get("/api/v1/tenders", response_model=list[TenderRead])
def list_tenders(limit: int = 50, db: Session = Depends(get_db), user: User = Depends(get_current_user)):
    if not 1 <= limit <= 200:
        raise HTTPException(status_code=422, detail="limit must be between 1 and 200")
    return db.query(Tender).order_by(Tender.created_at.desc()).limit(limit).all()

@app.get("/api/v1/tenders/{tender_id}", response_model=TenderRead)
def get_tender(tender_id: int, db: Session = Depends(get_db), user: User = Depends(get_current_user)):
    tender = db.get(Tender, tender_id)
    if not tender:
        raise HTTPException(status_code=404, detail="Tender not found")
    return tender

@app.post("/api/v1/tenders/{tender_id}/analyze", response_model=TenderRead)
def reanalyze_tender(tender_id: int, db: Session = Depends(get_db), user: User = Depends(require_roles("admin", "analyst"))):
    tender = db.get(Tender, tender_id)
    if not tender:
        raise HTTPException(status_code=404, detail="Tender not found")
    result = analyze_tender({
        "published_at": tender.published_at,
        "deadline_at": tender.deadline_at,
        "bidder_count": tender.bidder_count,
        "requirements_text": tender.requirements_text,
    })
    tender.risk_score = result["risk_score"]
    tender.risk_level = result["risk_level"]
    tender.analysis = result["findings"]
    tender.analyzed_at = datetime.now(timezone.utc)
    audit(db, user.id, "reanalyze_tender", "tender", str(tender.id), f"score={tender.risk_score}")
    db.commit()
    db.refresh(tender)
    return tender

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


@app.post("/api/v1/documents/analyze")
async def analyze_document(file: UploadFile = File(...), user: User = Depends(require_roles("admin", "analyst", "investigator")), db: Session = Depends(get_db)):
    if file.content_type not in {"application/pdf", "application/octet-stream"} and not (file.filename or "").lower().endswith(".pdf"):
        raise HTTPException(status_code=415, detail="Танҳо файли PDF иҷозат аст.")
    content = await file.read(10 * 1024 * 1024 + 1)
    try:
        extracted_text, page_count = extract_pdf_text(content)
    except ValueError as exc:
        raise HTTPException(status_code=422, detail=str(exc)) from exc
    findings = analyze_document_text(extracted_text)
    audit(db, user.id, "analyze_document", "document", file.filename or "document.pdf", f"pages={page_count}; findings={len(findings)}")
    db.commit()
    return {
        "filename": (file.filename or "document.pdf")[:180],
        "page_count": page_count,
        "character_count": len(extracted_text),
        "findings": findings,
        "disclaimer": "Натиҷаҳо танҳо нишонаҳои матнӣ мебошанд. Онҳо далели қонуншиканӣ ё коррупсия нестанд ва санҷиши инсонӣ ҳатмист.",
    }


@app.get("/api/v1/analytics/overview")
def analytics_overview(db: Session = Depends(get_db), user: User = Depends(get_current_user)):
    tenders = db.query(Tender).order_by(Tender.created_at.desc()).limit(5000).all()
    indicators = db.query(RiskIndicator).order_by(RiskIndicator.created_at.desc()).limit(5000).all()
    cases = db.query(ReviewCase).order_by(ReviewCase.created_at.desc()).limit(5000).all()

    tender_levels = {"high": 0, "medium": 0, "low": 0, "unrated": 0}
    institution_stats = {}
    for tender in tenders:
        level = tender.risk_level if tender.risk_level in {"high", "medium", "low"} else "unrated"
        tender_levels[level] += 1
        name = "Муассисаи номаълум"
        if tender.procuring_entity and tender.procuring_entity.strip():
            name = tender.procuring_entity.strip()
        item = institution_stats.setdefault(name, {"institution": name, "tender_count": 0, "high": 0, "medium": 0, "low": 0, "unrated": 0})
        item["tender_count"] += 1
        item[level] += 1

    indicator_levels = {"high": 0, "medium": 0, "low": 0}
    category_stats = {}
    for indicator in indicators:
        level = indicator.risk_level if indicator.risk_level in indicator_levels else None
        if level:
            indicator_levels[level] += 1
        category = indicator.category or "Бекатегория"
        category_stats[category] = category_stats.get(category, 0) + 1

    case_statuses = {}
    for case in cases:
        case_statuses[case.status] = case_statuses.get(case.status, 0) + 1

    institutions = sorted(institution_stats.values(), key=lambda x: (-x["high"], -x["tender_count"], x["institution"]))[:20]
    categories = [{"category": key, "count": value} for key, value in sorted(category_stats.items(), key=lambda x: (-x[1], x[0]))]
    return {
        "totals": {"tenders": len(tenders), "indicators": len(indicators), "cases": len(cases)},
        "tender_risk_levels": tender_levels,
        "indicator_risk_levels": indicator_levels,
        "case_statuses": case_statuses,
        "institutions": institutions,
        "indicator_categories": categories,
        "geography_available": False,
        "geography_note": "Дар сабтҳои ҷорӣ майдони минтақа ё координата вуҷуд надорад. Харитаи ҷуғрофӣ танҳо баъди ворид кардани ҷойгиршавии тасдиқшуда фаъол мешавад.",
        "disclaimer": "Омор танҳо сабтҳои воридшудаи ACPT-ро ҷамъбаст мекунад. Рейтинг далели қонуншиканӣ ё коррупсия нест.",
    }


@app.get("/api/v1/cases/{case_id}/history")
def case_history(case_id: int, db: Session = Depends(get_db), user: User = Depends(require_roles("admin", "analyst", "investigator"))):
    case = db.get(ReviewCase, case_id)
    if not case:
        raise HTTPException(status_code=404, detail="Case not found")
    rows = db.query(AuditEvent).filter(
        or_(
            (AuditEvent.entity_type == "review_case") & (AuditEvent.entity_id == str(case_id)),
            (AuditEvent.entity_type == "evidence") & (AuditEvent.details.like(f"case={case_id};%")),
        )
    ).order_by(AuditEvent.created_at.desc()).limit(100).all()
    return [{
        "id": row.id,
        "action": row.action,
        "entity_type": row.entity_type,
        "entity_id": row.entity_id,
        "details": row.details,
        "actor_id": row.actor_id,
        "created_at": row.created_at,
    } for row in rows]

@app.get("/api/v1/audit")
def list_audit_events(limit: int = 100, db: Session = Depends(get_db), user: User = Depends(require_roles("admin"))):
    if not 1 <= limit <= 500:
        raise HTTPException(status_code=422, detail="limit must be between 1 and 500")
    rows = db.query(AuditEvent).order_by(AuditEvent.created_at.desc()).limit(limit).all()
    return [{"id":x.id,"actor_id":x.actor_id,"action":x.action,"entity_type":x.entity_type,"entity_id":x.entity_id,"details":x.details,"created_at":x.created_at} for x in rows]

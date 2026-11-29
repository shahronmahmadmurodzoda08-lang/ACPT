import sys
from pathlib import Path
import pytest
from pydantic import ValidationError

BACKEND = Path(__file__).resolve().parents[1] / "backend"
sys.path.insert(0, str(BACKEND))

from app.schemas import RiskIndicatorCreate


def test_valid_indicator_payload():
    item = RiskIndicatorCreate(
        title="Мӯҳлати ғайриодии тендер",
        category="tender",
        description="Муҳлати пешниҳод хеле кӯтоҳ аст.",
        source_reference="DEMO-TENDER-001",
        risk_level="medium",
    )
    assert item.risk_level == "medium"


def test_invalid_risk_level_is_rejected():
    with pytest.raises(ValidationError):
        RiskIndicatorCreate(
            title="Нишонаи санҷишӣ",
            category="tender",
            description="Тавсифи кофӣ барои санҷиши валидация.",
            source_reference="DEMO-002",
            risk_level="critical",
        )


from app.case_schemas import CaseCreate, CaseUpdate, EvidenceCreate


def test_case_create_accepts_valid_values():
    case = CaseCreate(
        title="Санҷиши парвандаи намунавӣ",
        description="Ин парванда барои санҷиши интерфейс ва API сохта шудааст.",
        severity="high",
    )
    assert case.severity == "high"


def test_case_update_rejects_unknown_status():
    with pytest.raises(ValidationError):
        CaseUpdate(status="guilty")


def test_case_update_allows_assignment_removal():
    patch = CaseUpdate(assigned_to=None)
    assert "assigned_to" in patch.model_dump(exclude_unset=True)
    assert patch.assigned_to is None


def test_evidence_requires_source_reference():
    with pytest.raises(ValidationError):
        EvidenceCreate(title="Ҳуҷҷат", source_reference="x", note="Шарҳи кофӣ барои далел")

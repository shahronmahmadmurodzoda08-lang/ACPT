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

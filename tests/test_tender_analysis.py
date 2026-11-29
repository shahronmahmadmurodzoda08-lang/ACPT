import sys
from datetime import datetime, timedelta, timezone
from pathlib import Path

BACKEND = Path(__file__).resolve().parents[1] / "backend"
sys.path.insert(0, str(BACKEND))

import pytest
from app.tender_analysis import analyze_tender


def sample(**overrides):
    now = datetime(2026, 11, 1, 10, 0, tzinfo=timezone.utc)
    data = {
        "published_at": now,
        "deadline_at": now + timedelta(days=10),
        "bidder_count": 5,
        "requirements_text": "Талаботи умумӣ ва кушода",
    }
    data.update(overrides)
    return data


def test_no_flags_returns_zero_low_risk():
    result = analyze_tender(sample())
    assert result["risk_score"] == 0
    assert result["risk_level"] == "low"
    assert result["findings"] == []


def test_very_short_deadline_and_single_bidder_are_explained():
    data = sample(
        deadline_at=datetime(2026, 11, 2, 10, 0, tzinfo=timezone.utc),
        bidder_count=1,
    )
    result = analyze_tender(data)
    assert result["risk_score"] == 55
    assert result["risk_level"] == "medium"
    assert {item["code"] for item in result["findings"]} == {
        "VERY_SHORT_DEADLINE", "SINGLE_BIDDER"
    }


def test_restrictive_term_is_flagged_without_accusation():
    result = analyze_tender(sample(requirements_text="Only one manufacturer may participate"))
    assert result["risk_score"] == 20
    assert result["findings"][0]["code"] == "POTENTIALLY_RESTRICTIVE_REQUIREMENT"
    assert "гунаҳкорӣ нест" in result["disclaimer"]


def test_combined_findings_raise_score_and_risk_level():
    data = sample(
        deadline_at=datetime(2026, 11, 1, 11, 0, tzinfo=timezone.utc),
        bidder_count=1,
        requirements_text="Only one manufacturer",
    )
    result = analyze_tender(data)
    assert result["risk_score"] == 75
    assert result["risk_level"] == "high"


def test_naive_datetime_is_rejected():
    data = sample(published_at=datetime(2026, 11, 1), deadline_at=datetime(2026, 11, 2))
    with pytest.raises(ValueError, match="timezone"):
        analyze_tender(data)


def test_deadline_before_publication_is_rejected():
    now = datetime(2026, 11, 1, tzinfo=timezone.utc)
    with pytest.raises(ValueError, match="later"):
        analyze_tender(sample(published_at=now, deadline_at=now))

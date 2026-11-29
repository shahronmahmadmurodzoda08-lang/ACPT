import sys
from pathlib import Path
from decimal import Decimal

BACKEND = Path(__file__).resolve().parents[1] / "backend"
sys.path.insert(0, str(BACKEND))

from app.company_analysis import normalize_company_name, summarize_company_activity


def tender(external_id, company, value="100.00", currency="TJS"):
    return {
        "external_id": external_id,
        "winner_company_name": company,
        "title": f"Тендери {external_id}",
        "procuring_entity": "Муассисаи намунавӣ",
        "estimated_value": Decimal(value) if value is not None else None,
        "currency": currency,
        "source_url": f"https://example.org/{external_id}",
    }


def test_normalization_only_ignores_case_and_whitespace():
    assert normalize_company_name("  ACME   LTD ") == "acme ltd"


def test_same_exact_name_is_aggregated():
    result = summarize_company_activity([
        tender("T-1", "ACME LTD", "100"),
        tender("T-2", " acme   ltd ", "250"),
    ])
    assert len(result) == 1
    assert result[0]["tender_count"] == 2
    assert result[0]["total_recorded_value"] == "350.00"
    assert len(result[0]["tenders"]) == 2
    assert "далел" in result[0]["interpretation"]


def test_different_names_are_not_fuzzy_merged():
    result = summarize_company_activity([
        tender("T-1", "ACME LTD"),
        tender("T-2", "ACME Limited"),
    ])
    assert len(result) == 2


def test_mixed_currency_does_not_sum_values():
    result = summarize_company_activity([
        tender("T-1", "ACME LTD", "100", "TJS"),
        tender("T-2", "ACME LTD", "100", "USD"),
    ])
    assert result[0]["currency_consistent"] is False
    assert result[0]["total_recorded_value"] is None


def test_missing_winner_is_ignored():
    result = summarize_company_activity([tender("T-1", "  ")])
    assert result == []

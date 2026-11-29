import sys
from pathlib import Path
from decimal import Decimal

BACKEND = Path(__file__).resolve().parents[1] / "backend"
sys.path.insert(0, str(BACKEND))

from app.financial_analysis import analyze_recorded_prices


def row(code, amount, title="Хариди таҷҳизот", currency="TJS"):
    return {
        "external_id": code,
        "title": title,
        "procuring_entity": "Муассисаи намунавӣ",
        "estimated_value": Decimal(amount),
        "currency": currency,
        "source_url": f"https://example.org/{code}",
    }


def test_requires_at_least_three_comparable_records():
    assert analyze_recorded_prices([row("A", "100"), row("B", "100")]) == []


def test_detects_large_deviation_from_group_median():
    results = analyze_recorded_prices([
        row("A", "100"),
        row("B", "100"),
        row("C", "200"),
    ])
    assert len(results) == 1
    assert results[0]["external_id"] == "C"
    assert results[0]["deviation_percent"] == 100.0
    assert "далели" in results[0]["disclaimer"]


def test_different_currencies_are_not_compared():
    results = analyze_recorded_prices([
        row("A", "100", currency="TJS"),
        row("B", "100", currency="USD"),
        row("C", "100", currency="EUR"),
    ])
    assert results == []


def test_different_titles_are_not_compared():
    results = analyze_recorded_prices([
        row("A", "100", title="Компютер"),
        row("B", "100", title="Принтер"),
        row("C", "500", title="Телефон"),
    ])
    assert results == []

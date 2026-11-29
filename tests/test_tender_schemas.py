import sys
from datetime import datetime, timedelta, timezone
from pathlib import Path

import pytest
from pydantic import ValidationError

BACKEND = Path(__file__).resolve().parents[1] / "backend"
sys.path.insert(0, str(BACKEND))

from app.tender_schemas import TenderCreate


def valid_payload(**changes):
    now = datetime.now(timezone.utc)
    data = {
        "external_id": "DEMO-2026-001",
        "title": "Хариди таҷҳизоти компютерӣ",
        "procuring_entity": "Муассисаи намунавӣ",
        "published_at": now,
        "deadline_at": now + timedelta(days=8),
        "estimated_value": "12000.00",
        "currency": "TJS",
        "source_url": "https://example.org/tenders/DEMO-2026-001",
        "requirements_text": "Талаботи умумӣ",
        "bidder_count": 4,
        "winner_company_name": "Ширкати намунавӣ",
    }
    data.update(changes)
    return data


def test_valid_tender_payload():
    tender = TenderCreate(**valid_payload())
    assert tender.external_id == "DEMO-2026-001"
    assert tender.currency == "TJS"


def test_negative_bidder_count_is_rejected():
    with pytest.raises(ValidationError):
        TenderCreate(**valid_payload(bidder_count=-1))


def test_invalid_currency_is_rejected():
    with pytest.raises(ValidationError):
        TenderCreate(**valid_payload(currency="Tajik somoni"))


def test_invalid_source_url_is_rejected():
    with pytest.raises(ValidationError):
        TenderCreate(**valid_payload(source_url="not-a-url"))

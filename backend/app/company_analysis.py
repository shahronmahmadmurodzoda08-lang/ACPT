"""Company activity summaries based only on exact recorded tender winner names.

Name matching is deliberately conservative: whitespace and letter case are
normalized, but distinct legal names are never merged automatically.
"""
from collections import defaultdict
from decimal import Decimal
from typing import Any


def normalize_company_name(name: str) -> str:
    return " ".join(name.casefold().split())


def summarize_company_activity(tenders: list[dict[str, Any]]) -> list[dict[str, Any]]:
    grouped: dict[str, dict[str, Any]] = {}
    for tender in tenders:
        raw_name = tender.get("winner_company_name")
        if not raw_name or not raw_name.strip():
            continue
        key = normalize_company_name(raw_name)
        if key not in grouped:
            grouped[key] = {
                "company_name": " ".join(raw_name.split()),
                "tender_count": 0,
                "total_recorded_value": Decimal("0"),
                "currency": tender.get("currency") or "TJS",
                "currency_consistent": True,
                "tenders": [],
            }
        item = grouped[key]
        item["tender_count"] += 1
        value = tender.get("estimated_value")
        currency = tender.get("currency") or "TJS"
        if currency != item["currency"]:
            item["currency_consistent"] = False
        if value is not None and currency == item["currency"]:
            item["total_recorded_value"] += Decimal(str(value))
        item["tenders"].append({
            "external_id": tender["external_id"],
            "title": tender["title"],
            "procuring_entity": tender["procuring_entity"],
            "estimated_value": str(value) if value is not None else None,
            "currency": currency,
            "source_url": tender["source_url"],
        })

    results = []
    for item in grouped.values():
        results.append({
            **item,
            "total_recorded_value": format(item["total_recorded_value"].quantize(Decimal("0.01")), ".2f") if item["currency_consistent"] else None,
            "value_note": (
                "Ҷамъ танҳо аз арзишҳои сабтшуда бо асъори якхела ҳисоб шудааст."
                if item["currency_consistent"]
                else "Асъорҳо гуногунанд; ҷамъбасти молиявӣ нишон дода намешавад."
            ),
            "interpretation": (
                "Такрори ғолибият танҳо фаъолияти сабтшуда дар тендерҳои воридшударо нишон медиҳад. "
                "Ин худ аз худ далели робита, қонуншиканӣ ё коррупсия нест."
            ),
        })
    return sorted(results, key=lambda x: (-x["tender_count"], x["company_name"].casefold()))

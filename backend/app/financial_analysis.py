"""Conservative price outlier screening for comparable recorded tenders."""
from collections import defaultdict
from decimal import Decimal
from statistics import median
from typing import Any


def normalize_title(value: str) -> str:
    return " ".join(value.casefold().split())


def analyze_recorded_prices(tenders: list[dict[str, Any]]) -> list[dict[str, Any]]:
    groups: dict[tuple[str, str], list[dict[str, Any]]] = defaultdict(list)
    for row in tenders:
        value = row.get("estimated_value")
        if value is None:
            continue
        amount = Decimal(str(value))
        if amount <= 0:
            continue
        currency = row.get("currency") or "TJS"
        groups[(normalize_title(row["title"]), currency)].append({**row, "amount": amount})

    results = []
    for (_, currency), rows in groups.items():
        if len(rows) < 3:
            continue
        reference = Decimal(str(median([float(x["amount"]) for x in rows])))
        if reference <= 0:
            continue
        for row in rows:
            deviation = (row["amount"] - reference) / reference * Decimal("100")
            if abs(deviation) < Decimal("50"):
                continue
            results.append({
                "external_id": row["external_id"],
                "title": row["title"],
                "procuring_entity": row["procuring_entity"],
                "amount": str(row["amount"]),
                "currency": currency,
                "group_size": len(rows),
                "group_median": str(reference),
                "deviation_percent": round(float(deviation), 2),
                "source_url": row["source_url"],
                "reason": (
                    f"Арзиши сабтшуда аз медианаи {len(rows)} тендери дорои номи якхела "
                    f"ба {abs(float(deviation)):.1f}% {'зиёд' if deviation > 0 else 'кам'} аст."
                ),
                "disclaimer": (
                    "Ин танҳо фарқияти оморӣ дар маълумоти воридшуда аст. "
                    "Тафовути ҳаҷм, сифат, минтақа, сана ва шартҳои шартнома метавонад онро шарҳ диҳад; "
                    "ин далели нархи ғайриқонунӣ ё коррупсия нест."
                ),
            })
    return sorted(results, key=lambda x: abs(x["deviation_percent"]), reverse=True)

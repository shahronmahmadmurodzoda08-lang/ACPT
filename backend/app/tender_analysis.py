"""Explainable screening rules for procurement risk indicators.

This module identifies patterns that may merit human review. It does not
determine whether corruption occurred or whether any party is guilty.
"""
from datetime import datetime
from typing import Any

RESTRICTIVE_TERMS = (
    "танҳо як истеҳсолкунанда",
    "танҳо маҳсулоти ширкати",
    "only one manufacturer",
    "brand name only",
    "exclusive distributor",
    "authorized dealer only",
)

def analyze_tender(data: dict[str, Any]) -> dict[str, Any]:
    published_at = data["published_at"]
    deadline_at = data["deadline_at"]
    if published_at.tzinfo is None or deadline_at.tzinfo is None:
        raise ValueError("published_at and deadline_at must include timezone")
    if deadline_at <= published_at:
        raise ValueError("deadline_at must be later than published_at")

    findings: list[dict[str, Any]] = []
    days_open = (deadline_at - published_at).total_seconds() / 86400

    if days_open < 3:
        findings.append({
            "code": "VERY_SHORT_DEADLINE",
            "points": 30,
            "reason": f"Муҳлати пешниҳод тақрибан {days_open:.1f} рӯз аст (камтар аз 3 рӯз).",
        })
    elif days_open < 5:
        findings.append({
            "code": "SHORT_DEADLINE",
            "points": 20,
            "reason": f"Муҳлати пешниҳод тақрибан {days_open:.1f} рӯз аст (камтар аз 5 рӯз).",
        })

    bidder_count = data.get("bidder_count")
    if bidder_count == 1:
        findings.append({
            "code": "SINGLE_BIDDER",
            "points": 25,
            "reason": "Дар маълумоти воридшуда танҳо як иштирокчӣ нишон дода шудааст.",
        })
    elif bidder_count == 2:
        findings.append({
            "code": "LOW_BIDDER_COUNT",
            "points": 10,
            "reason": "Дар маълумоти воридшуда танҳо ду иштирокчӣ нишон дода шудаанд.",
        })

    requirements = (data.get("requirements_text") or "").casefold()
    matched_terms = [term for term in RESTRICTIVE_TERMS if term in requirements]
    if matched_terms:
        findings.append({
            "code": "POTENTIALLY_RESTRICTIVE_REQUIREMENT",
            "points": 20,
            "reason": "Матни талабот ибораи эҳтимолан маҳдудкунанда дорад: " + ", ".join(matched_terms[:3]),
        })

    score = min(100, sum(item["points"] for item in findings))
    level = "high" if score >= 60 else "medium" if score >= 30 else "low"
    return {
        "risk_score": score,
        "risk_level": level,
        "findings": findings,
        "days_open": round(days_open, 2),
        "disclaimer": "Нишонаи эҳтимолии хавф аст; далели коррупсия ё гунаҳкорӣ нест. Санҷиши инсонӣ ҳатмист.",
    }

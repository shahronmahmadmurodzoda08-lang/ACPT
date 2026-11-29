import sys
from pathlib import Path
BACKEND = Path(__file__).resolve().parents[1] / "backend"
sys.path.insert(0, str(BACKEND))

from app.document_analysis import analyze_document_text, extract_pdf_text

def test_flags_only_terms_that_are_present():
    results = analyze_document_text("Дар шартнома хариди аз як манбаъ зикр шудааст.")
    assert len(results) == 1
    assert results[0]["code"] == "single_source"
    assert results[0]["review_required"] is True

def test_does_not_infer_findings_without_terms():
    assert analyze_document_text("Матни одии шартнома.") == []

def test_rejects_non_pdf():
    try:
        extract_pdf_text(b"not a pdf")
    except ValueError as exc:
        assert "PDF" in str(exc)
    else:
        raise AssertionError("Expected invalid PDF to be rejected")

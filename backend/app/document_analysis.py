from io import BytesIO
from pypdf import PdfReader

MAX_DOCUMENT_BYTES = 10 * 1024 * 1024

RISK_TERMS = {
    "single_source": ("хариди аз як манбаъ", "single source", "бе озмун"),
    "restrictive_requirements": ("танҳо як истеҳсолкунанда", "only one manufacturer", "талаботи маҳдудкунанда"),
    "short_deadline": ("муҳлати кӯтоҳ", "short deadline", "24 соат"),
    "conflict_of_interest": ("бархӯрди манфиатҳо", "conflict of interest", "манфиати шахсӣ"),
    "related_parties": ("шахсони вобаста", "related parties", "алоқаи вобастагӣ"),
}

def extract_pdf_text(content: bytes) -> tuple[str, int]:
    if not content.startswith(b"%PDF-"):
        raise ValueError("Файл сохтори дурусти PDF надорад.")
    if len(content) > MAX_DOCUMENT_BYTES:
        raise ValueError("Ҳаҷми файл аз 10 MB зиёд аст.")
    try:
        reader = PdfReader(BytesIO(content), strict=True)
        if reader.is_encrypted:
            raise ValueError("PDF-и рамзгузоришуда дастгирӣ намешавад.")
        pages = []
        for page in reader.pages[:100]:
            pages.append(page.extract_text() or "")
        text = "\n".join(pages).strip()
    except ValueError:
        raise
    except Exception as exc:
        raise ValueError("Хондани PDF имкон надорад ё файл осеб дидааст.") from exc
    if not text:
        raise ValueError("Дар PDF матни интихобшаванда ёфт нашуд. Барои ҳуҷҷати сканшуда OCR лозим мешавад.")
    return text[:200_000], min(len(reader.pages), 100)

def analyze_document_text(text: str) -> list[dict]:
    normalized = " ".join(text.casefold().split())
    findings = []
    for code, terms in RISK_TERMS.items():
        matches = [term for term in terms if term.casefold() in normalized]
        if matches:
            findings.append({
                "code": code,
                "matched_terms": matches,
                "reason": f"Ибораи марбут ба {code} дар матни ҳуҷҷат ёфт шуд.",
                "review_required": True,
            })
    return findings

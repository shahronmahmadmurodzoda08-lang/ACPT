from pydantic import BaseModel

class CompanyTenderReference(BaseModel):
    external_id: str
    title: str
    procuring_entity: str
    estimated_value: str | None
    currency: str
    source_url: str

class CompanyActivityRead(BaseModel):
    company_name: str
    tender_count: int
    total_recorded_value: str | None
    currency: str
    currency_consistent: bool
    tenders: list[CompanyTenderReference]
    value_note: str
    interpretation: str

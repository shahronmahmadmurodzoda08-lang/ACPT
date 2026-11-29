from datetime import datetime
from decimal import Decimal
from pydantic import BaseModel, ConfigDict, Field, HttpUrl

class TenderCreate(BaseModel):
    external_id: str = Field(min_length=2, max_length=80)
    title: str = Field(min_length=5, max_length=240)
    procuring_entity: str = Field(min_length=2, max_length=180)
    published_at: datetime
    deadline_at: datetime
    estimated_value: Decimal | None = Field(default=None, ge=0, max_digits=16, decimal_places=2)
    currency: str = Field(default="TJS", pattern="^[A-Z]{3}$")
    source_url: HttpUrl
    requirements_text: str = Field(default="", max_length=12000)
    bidder_count: int | None = Field(default=None, ge=0, le=10000)
    winner_company_name: str | None = Field(default=None, max_length=180)

class TenderRead(BaseModel):
    id: int
    external_id: str
    title: str
    procuring_entity: str
    published_at: datetime
    deadline_at: datetime
    estimated_value: Decimal | None
    currency: str
    source_url: str
    requirements_text: str
    bidder_count: int | None
    winner_company_name: str | None
    risk_score: int | None
    risk_level: str | None
    analysis: list[dict] | None
    analyzed_at: datetime | None
    created_at: datetime
    model_config = ConfigDict(from_attributes=True)

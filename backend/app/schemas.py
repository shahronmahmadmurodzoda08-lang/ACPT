from datetime import datetime
from pydantic import BaseModel, ConfigDict, Field

class RiskIndicatorCreate(BaseModel):
    title: str = Field(min_length=3, max_length=160)
    category: str = Field(min_length=2, max_length=80)
    description: str = Field(min_length=5, max_length=3000)
    source_reference: str = Field(min_length=2, max_length=300)
    risk_level: str = Field(pattern="^(low|medium|high)$")

class RiskIndicatorRead(RiskIndicatorCreate):
    id: int
    status: str
    created_at: datetime
    model_config = ConfigDict(from_attributes=True)

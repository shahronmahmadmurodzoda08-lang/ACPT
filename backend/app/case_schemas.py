from datetime import datetime
from pydantic import BaseModel, ConfigDict, Field

class CaseCreate(BaseModel):
    title: str = Field(min_length=4, max_length=180)
    description: str = Field(min_length=10, max_length=5000)
    severity: str = Field(pattern="^(low|medium|high)$")

class CaseRead(CaseCreate):
    id: int
    status: str
    created_by: int
    assigned_to: int | None
    created_at: datetime
    model_config = ConfigDict(from_attributes=True)

class EvidenceCreate(BaseModel):
    title: str = Field(min_length=3, max_length=180)
    source_reference: str = Field(min_length=5, max_length=500)
    note: str = Field(min_length=5, max_length=5000)

class EvidenceRead(EvidenceCreate):
    id: int
    case_id: int
    added_by: int
    created_at: datetime
    model_config = ConfigDict(from_attributes=True)


class CaseUpdate(BaseModel):
    status: str | None = Field(default=None, pattern="^(open|in_review|resolved|closed)$")
    assigned_to: int | None = None

class UserAdminRead(BaseModel):
    id: int
    username: str
    role: str
    is_active: bool
    created_at: datetime
    model_config = ConfigDict(from_attributes=True)

from datetime import datetime
from pydantic import BaseModel, ConfigDict, Field

class RegisterRequest(BaseModel):
    username: str = Field(min_length=4, max_length=60, pattern="^[a-zA-Z0-9_.-]+$")
    password: str = Field(min_length=12, max_length=128)

class UserRead(BaseModel):
    id: int
    username: str
    role: str
    is_active: bool
    created_at: datetime
    model_config = ConfigDict(from_attributes=True)

class TokenResponse(BaseModel):
    access_token: str
    token_type: str = "bearer"
    expires_in: int

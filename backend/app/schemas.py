import re
from datetime import datetime
from typing import Literal, Optional
from decimal import Decimal
from pydantic import BaseModel, EmailStr, Field, field_validator


class UserLogin(BaseModel):
    email: EmailStr
    password: str


# Output utente (mai includere password_hash)
class UserOut(BaseModel):
    id: int
    email: EmailStr
    nickname: str
    is_demo: bool
    created_at: datetime

    class Config:
        from_attributes = True


class Token(BaseModel):
    access_token: str
    token_type: str = "bearer"


class NicknameUpdate(BaseModel):
    nickname: str = Field(min_length=1, max_length=30)


class NicknameOut(BaseModel):
    nickname: str


class ConfigOut(BaseModel):
    tmdb_token: str


class MediaBase(BaseModel):
    title: str = Field(min_length=1)
    type: Literal["film", "serie", "anime", "standup"]
    status: str
    year: Optional[int] = None
    rating: Optional[Decimal] = Field(None, ge=1, le=10, max_digits=4, decimal_places=2)
    notes: Optional[str] = None
    visto_il: Optional[str] = None

    @field_validator("visto_il")
    @classmethod
    def validate_visto_il(cls, v):
        if v is None:
            return v
        if not re.match(r"^\d{4}(-\d{2}(-\d{2})?)?$", v):
            raise ValueError("visto_il deve essere YYYY, YYYY-MM o YYYY-MM-DD")
        return v


class MediaCreate(MediaBase):
    pass


class MediaUpdate(BaseModel):
    title: Optional[str] = None
    type: Optional[Literal["film", "serie", "anime", "standup"]] = None
    status: Optional[str] = None
    year: Optional[int] = None
    rating: Optional[Decimal] = Field(None, ge=1, le=10, max_digits=4, decimal_places=2)
    notes: Optional[str] = None
    visto_il: Optional[str] = None

    @field_validator("visto_il")
    @classmethod
    def validate_visto_il(cls, v):
        if v is None:
            return v
        if not re.match(r"^\d{4}(-\d{2}(-\d{2})?)?$", v):
            raise ValueError("visto_il deve essere YYYY, YYYY-MM o YYYY-MM-DD")
        return v


class MediaOut(MediaBase):
    id: int
    created_at: datetime
    updated_at: datetime

    class Config:
        from_attributes = True

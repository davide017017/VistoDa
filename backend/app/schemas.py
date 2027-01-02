import re
from datetime import datetime
from typing import Literal, Optional
from decimal import Decimal
from pydantic import BaseModel, EmailStr, Field, field_validator, model_validator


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


# L'id TMDB da solo non basta: film e serie usano gli stessi numeri
class TmdbPairCheck(BaseModel):
    @model_validator(mode="after")
    def check_tmdb_pair(self):
        if (self.tmdb_id is None) != (self.tmdb_type is None):
            raise ValueError("tmdb_id e tmdb_type vanno indicati insieme")
        return self


class MediaBase(BaseModel):
    title: str = Field(min_length=1)
    type: Literal["film", "serie", "anime", "standup"]
    status: str
    year: Optional[int] = None
    rating: Optional[Decimal] = Field(None, ge=1, le=10, max_digits=4, decimal_places=2)
    notes: Optional[str] = None
    visto_il: Optional[str] = None
    tmdb_id: Optional[int] = Field(None, gt=0, lt=2**31)
    tmdb_type: Optional[Literal["movie", "tv"]] = None

    @field_validator("visto_il")
    @classmethod
    def validate_visto_il(cls, v):
        if v is None:
            return v
        if not re.match(r"^\d{4}(-\d{2}(-\d{2})?)?$", v):
            raise ValueError("visto_il deve essere YYYY, YYYY-MM o YYYY-MM-DD")
        return v


class MediaCreate(MediaBase, TmdbPairCheck):
    pass


class MediaUpdate(TmdbPairCheck):
    title: Optional[str] = None
    type: Optional[Literal["film", "serie", "anime", "standup"]] = None
    status: Optional[str] = None
    year: Optional[int] = None
    rating: Optional[Decimal] = Field(None, ge=1, le=10, max_digits=4, decimal_places=2)
    notes: Optional[str] = None
    visto_il: Optional[str] = None
    tmdb_id: Optional[int] = Field(None, gt=0, lt=2**31)
    tmdb_type: Optional[Literal["movie", "tv"]] = None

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

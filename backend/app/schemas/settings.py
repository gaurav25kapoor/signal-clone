from datetime import datetime
from typing import Optional

from pydantic import BaseModel, Field


class UserSettingsBase(BaseModel):
    theme: str = Field(default="system", pattern="^(light|dark|system)$")
    read_receipts: bool = True
    screen_lock: bool = False
    desktop_notifications: bool = False
    notification_sounds: bool = True
    disappearing_messages_seconds: Optional[int] = Field(default=None, ge=0)


class UserSettingsUpdate(BaseModel):
    theme: Optional[str] = Field(default=None, pattern="^(light|dark|system)$")
    read_receipts: Optional[bool] = None
    screen_lock: Optional[bool] = None
    desktop_notifications: Optional[bool] = None
    notification_sounds: Optional[bool] = None
    disappearing_messages_seconds: Optional[int] = Field(default=None, ge=0)


class UserSettingsResponse(UserSettingsBase):
    user_id: int
    created_at: datetime
    updated_at: datetime

    class Config:
        from_attributes = True

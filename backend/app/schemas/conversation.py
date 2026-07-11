from pydantic import BaseModel
from typing import List, Optional
from datetime import datetime
from app.schemas.user import UserResponse
from app.schemas.message import MessageResponse

class ConversationBase(BaseModel):
    name: Optional[str] = None
    is_group: bool = False
    avatar_url: Optional[str] = None

class ConversationCreate(ConversationBase):
    member_ids: List[int]
    description: Optional[str] = None

class ConversationMemberResponse(BaseModel):
    conversation_id: int
    user_id: int
    is_admin: bool
    is_pinned: bool = False
    joined_at: datetime
    user: UserResponse

    class Config:
        from_attributes = True

class ConversationResponse(BaseModel):
    id: int
    name: Optional[str] = None
    is_group: bool
    avatar_url: Optional[str] = None
    description: Optional[str] = None
    created_at: datetime
    members: List[ConversationMemberResponse] = []
    last_message: Optional[MessageResponse] = None
    unread_count: int = 0

    class Config:
        from_attributes = True

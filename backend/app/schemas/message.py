from pydantic import BaseModel
from typing import List, Optional
from datetime import datetime
from app.schemas.user import UserResponse

class MessageBase(BaseModel):
    content: str

class MessageCreate(MessageBase):
    conversation_id: int
    reply_to_message_id: Optional[int] = None
    attachment_url: Optional[str] = None
    attachment_name: Optional[str] = None
    attachment_mime_type: Optional[str] = None
    attachment_size: Optional[int] = None
    disappears_in_seconds: Optional[int] = None

class MessageStatusResponse(BaseModel):
    user_id: int
    status: str
    updated_at: datetime

    class Config:
        from_attributes = True

class AttachmentResponse(BaseModel):
    id: int
    file_name: str
    file_url: str
    mime_type: str
    file_size: int
    created_at: datetime

    class Config:
        from_attributes = True

class MessageReactionResponse(BaseModel):
    id: int
    user_id: int
    emoji: str
    created_at: datetime
    user: Optional[UserResponse] = None

    class Config:
        from_attributes = True

class ReplyResponse(BaseModel):
    id: int
    message_id: int
    reply_to_message_id: int
    created_at: datetime

    class Config:
        from_attributes = True

class QuotedMessageResponse(BaseModel):
    id: int
    sender_id: int
    content: str
    created_at: datetime
    sender: UserResponse

    class Config:
        from_attributes = True

class MessageResponse(BaseModel):
    id: int
    conversation_id: int
    sender_id: int
    content: str
    message_type: str = "text"
    is_deleted: bool = False
    disappears_at: Optional[datetime] = None
    created_at: datetime
    sender: UserResponse
    statuses: List[MessageStatusResponse] = []
    attachments: List[AttachmentResponse] = []
    reactions: List[MessageReactionResponse] = []
    reply: Optional[ReplyResponse] = None
    reply_to_message: Optional[QuotedMessageResponse] = None

    class Config:
        from_attributes = True

class ReactionCreate(BaseModel):
    emoji: str

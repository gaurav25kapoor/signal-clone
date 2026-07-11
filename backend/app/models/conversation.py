import datetime
from sqlalchemy import Column, Integer, String, Boolean, DateTime, CheckConstraint, Index
from sqlalchemy.orm import relationship
from app.db.database import Base

class Conversation(Base):
    __tablename__ = "conversations"

    id = Column(Integer, primary_key=True, index=True)
    name = Column(String, nullable=True) # group name, null for 1-to-1
    is_group = Column(Boolean, default=False)
    avatar_url = Column(String, nullable=True)
    description = Column(String, nullable=True)
    created_at = Column(DateTime, default=datetime.datetime.utcnow)
    updated_at = Column(DateTime, default=datetime.datetime.utcnow, onupdate=datetime.datetime.utcnow)

    # Relationships
    members = relationship("ConversationMember", back_populates="conversation", cascade="all, delete-orphan")
    messages = relationship("Message", back_populates="conversation", cascade="all, delete-orphan")
    group = relationship("Group", back_populates="conversation", uselist=False, cascade="all, delete-orphan")

    __table_args__ = (
        CheckConstraint("(is_group = 0 AND name IS NULL) OR (is_group = 1)", name="ck_direct_conversations_have_no_name"),
        Index("ix_conversations_group_updated", "is_group", "updated_at"),
    )

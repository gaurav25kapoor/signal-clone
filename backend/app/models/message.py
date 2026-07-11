import datetime
from sqlalchemy import Column, Integer, ForeignKey, Text, DateTime, String, Boolean, CheckConstraint, Index
from sqlalchemy.orm import relationship
from app.db.database import Base

class Message(Base):
    __tablename__ = "messages"

    id = Column(Integer, primary_key=True, index=True)
    conversation_id = Column(Integer, ForeignKey("conversations.id", ondelete="CASCADE"), nullable=False)
    sender_id = Column(Integer, ForeignKey("users.id", ondelete="CASCADE"), nullable=False)
    content = Column(Text, nullable=False)
    message_type = Column(String, default="text", nullable=False)
    is_deleted = Column(Boolean, default=False)
    disappears_at = Column(DateTime, nullable=True)
    created_at = Column(DateTime, default=datetime.datetime.utcnow)
    updated_at = Column(DateTime, default=datetime.datetime.utcnow, onupdate=datetime.datetime.utcnow)

    # Relationships
    sender = relationship("User", back_populates="messages_sent")
    conversation = relationship("Conversation", back_populates="messages")
    statuses = relationship("MessageStatus", back_populates="message", cascade="all, delete-orphan")
    attachments = relationship("Attachment", back_populates="message", cascade="all, delete-orphan")
    reactions = relationship("MessageReaction", back_populates="message", cascade="all, delete-orphan")
    reply = relationship("Reply", back_populates="message", foreign_keys="Reply.message_id", uselist=False, cascade="all, delete-orphan")
    replies_to_this = relationship("Reply", back_populates="reply_to_message", foreign_keys="Reply.reply_to_message_id", cascade="all, delete-orphan")
    reply_to_message = relationship(
        "Message",
        secondary="replies",
        primaryjoin="Message.id == Reply.message_id",
        secondaryjoin="Message.id == Reply.reply_to_message_id",
        uselist=False,
        viewonly=True,
    )

    __table_args__ = (
        CheckConstraint("message_type IN ('text', 'attachment', 'system')", name="ck_messages_type"),
        Index("ix_messages_conversation_created", "conversation_id", "created_at"),
        Index("ix_messages_sender_created", "sender_id", "created_at"),
    )

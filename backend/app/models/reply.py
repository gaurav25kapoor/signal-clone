import datetime
from sqlalchemy import Column, Integer, ForeignKey, DateTime, UniqueConstraint, Index
from sqlalchemy.orm import relationship
from app.db.database import Base


class Reply(Base):
    __tablename__ = "replies"

    id = Column(Integer, primary_key=True, index=True)
    message_id = Column(Integer, ForeignKey("messages.id", ondelete="CASCADE"), nullable=False)
    reply_to_message_id = Column(Integer, ForeignKey("messages.id", ondelete="CASCADE"), nullable=False)
    created_at = Column(DateTime, default=datetime.datetime.utcnow)
    updated_at = Column(DateTime, default=datetime.datetime.utcnow, onupdate=datetime.datetime.utcnow)

    message = relationship("Message", foreign_keys=[message_id], back_populates="reply")
    reply_to_message = relationship("Message", foreign_keys=[reply_to_message_id], back_populates="replies_to_this")

    __table_args__ = (
        UniqueConstraint("message_id", name="uq_reply_message"),
        Index("ix_replies_reply_to_message", "reply_to_message_id"),
    )

import datetime
from sqlalchemy import Column, Integer, ForeignKey, String, DateTime, UniqueConstraint, CheckConstraint, Index
from sqlalchemy.orm import relationship
from app.db.database import Base

class MessageStatus(Base):
    __tablename__ = "message_statuses"

    id = Column(Integer, primary_key=True, index=True)
    message_id = Column(Integer, ForeignKey("messages.id", ondelete="CASCADE"), nullable=False)
    user_id = Column(Integer, ForeignKey("users.id", ondelete="CASCADE"), nullable=False)
    status = Column(String, default="sent")  # sent, delivered, read
    updated_at = Column(DateTime, default=datetime.datetime.utcnow, onupdate=datetime.datetime.utcnow)

    # Relationships
    message = relationship("Message", back_populates="statuses")
    user = relationship("User", back_populates="message_statuses")

    __table_args__ = (
        UniqueConstraint("message_id", "user_id", name="uq_message_user_status"),
        CheckConstraint("status IN ('sent', 'delivered', 'read')", name="ck_message_status_value"),
        Index("ix_message_status_user_status", "user_id", "status"),
    )

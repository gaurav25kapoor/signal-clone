import datetime
from sqlalchemy import Column, Integer, ForeignKey, String, DateTime, CheckConstraint, Index
from sqlalchemy.orm import relationship
from app.db.database import Base


class Attachment(Base):
    __tablename__ = "attachments"

    id = Column(Integer, primary_key=True, index=True)
    message_id = Column(Integer, ForeignKey("messages.id", ondelete="CASCADE"), nullable=False)
    file_name = Column(String, nullable=False)
    file_url = Column(String, nullable=False)
    mime_type = Column(String, nullable=False)
    file_size = Column(Integer, nullable=False, default=0)
    created_at = Column(DateTime, default=datetime.datetime.utcnow)
    updated_at = Column(DateTime, default=datetime.datetime.utcnow, onupdate=datetime.datetime.utcnow)

    message = relationship("Message", back_populates="attachments")

    __table_args__ = (
        CheckConstraint("file_size >= 0", name="ck_attachments_file_size"),
        Index("ix_attachments_message", "message_id"),
    )

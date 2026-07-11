import datetime
from sqlalchemy import Column, Integer, ForeignKey, String, Boolean, DateTime, CheckConstraint
from sqlalchemy.orm import relationship
from app.db.database import Base


class UserSettings(Base):
    __tablename__ = "user_settings"

    user_id = Column(Integer, ForeignKey("users.id", ondelete="CASCADE"), primary_key=True)
    theme = Column(String, default="system", nullable=False)
    read_receipts = Column(Boolean, default=True)
    screen_lock = Column(Boolean, default=False)
    typing_indicators = Column(Boolean, default=True)
    desktop_notifications = Column(Boolean, default=False)
    notification_sounds = Column(Boolean, default=True)
    disappearing_messages_seconds = Column(Integer, nullable=True)
    created_at = Column(DateTime, default=datetime.datetime.utcnow)
    updated_at = Column(DateTime, default=datetime.datetime.utcnow, onupdate=datetime.datetime.utcnow)

    user = relationship("User", back_populates="settings")

    __table_args__ = (
        CheckConstraint("theme IN ('light', 'dark', 'system')", name="ck_user_settings_theme"),
        CheckConstraint("disappearing_messages_seconds IS NULL OR disappearing_messages_seconds >= 0", name="ck_user_settings_disappearing"),
    )

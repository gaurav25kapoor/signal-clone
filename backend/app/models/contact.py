import datetime
from sqlalchemy import Column, Integer, ForeignKey, DateTime, UniqueConstraint
from app.db.database import Base

class Contact(Base):
    __tablename__ = "contacts"

    user_id = Column(Integer, ForeignKey("users.id", ondelete="CASCADE"), primary_key=True)
    contact_id = Column(Integer, ForeignKey("users.id", ondelete="CASCADE"), primary_key=True)
    created_at = Column(DateTime, default=datetime.datetime.utcnow)

    __table_args__ = (
        UniqueConstraint("user_id", "contact_id", name="uq_user_contact"),
    )

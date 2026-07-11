from sqlalchemy.orm import Session
import datetime
from app.models.message import Message
from app.models.message_status import MessageStatus
from app.models.message_reaction import MessageReaction

class MessageRepository:
    @staticmethod
    def active_message_filter():
        now = datetime.datetime.utcnow()
        return (Message.disappears_at.is_(None)) | (Message.disappears_at > now)

    @staticmethod
    def create(db: Session, message: Message) -> Message:
        db.add(message)
        db.commit()
        db.refresh(message)
        return message

    @staticmethod
    def get_by_id(db: Session, message_id: int) -> Message:
        return db.query(Message).filter(
            Message.id == message_id,
            MessageRepository.active_message_filter()
        ).first()

    @staticmethod
    def get_conversation_messages(db: Session, conversation_id: int, limit: int = 50, offset: int = 0):
        return db.query(Message).filter(
            Message.conversation_id == conversation_id,
            MessageRepository.active_message_filter()
        ).order_by(Message.created_at.desc()).offset(offset).limit(limit).all()

    @staticmethod
    def create_status(db: Session, status: MessageStatus) -> MessageStatus:
        db.add(status)
        db.commit()
        db.refresh(status)
        return status

    @staticmethod
    def update_status(db: Session, message_id: int, user_id: int, new_status: str) -> MessageStatus:
        status_obj = db.query(MessageStatus).filter(
            MessageStatus.message_id == message_id,
            MessageStatus.user_id == user_id
        ).first()
        
        if status_obj:
            # Only upgrade status (sent -> delivered -> read)
            status_order = {"sent": 1, "delivered": 2, "read": 3}
            if status_order.get(new_status, 0) > status_order.get(status_obj.status, 0):
                status_obj.status = new_status
                db.commit()
                db.refresh(status_obj)
        return status_obj

    @staticmethod
    def get_unread_count(db: Session, user_id: int, conversation_id: int) -> int:
        return db.query(MessageStatus).join(Message).filter(
            Message.conversation_id == conversation_id,
            MessageRepository.active_message_filter(),
            MessageStatus.user_id == user_id,
            MessageStatus.status != "read"
        ).count()

    @staticmethod
    def mark_conversation_as_read(db: Session, conversation_id: int, user_id: int):
        statuses = db.query(MessageStatus).join(Message).filter(
            Message.conversation_id == conversation_id,
            MessageRepository.active_message_filter(),
            MessageStatus.user_id == user_id,
            MessageStatus.status != "read"
        ).all()
        
        for status in statuses:
            status.status = "read"
        
        db.commit()
        return len(statuses)

    @staticmethod
    def get_reaction(db: Session, message_id: int, user_id: int, emoji: str):
        return db.query(MessageReaction).filter(
            MessageReaction.message_id == message_id,
            MessageReaction.user_id == user_id,
            MessageReaction.emoji == emoji
        ).first()

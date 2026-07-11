from sqlalchemy.orm import Session
from fastapi import HTTPException, status
import datetime
from typing import List, Optional
from app.models.message import Message
from app.models.message_status import MessageStatus
from app.models.attachment import Attachment
from app.models.reply import Reply
from app.models.message_reaction import MessageReaction
from app.models.notification import Notification
from app.repositories.message_repository import MessageRepository
from app.repositories.conversation_repository import ConversationRepository

class MessageService:
    @staticmethod
    def create_message(
        db: Session,
        sender_id: int,
        conversation_id: int,
        content: str,
        reply_to_message_id: Optional[int] = None,
        attachment_url: Optional[str] = None,
        attachment_name: Optional[str] = None,
        attachment_mime_type: Optional[str] = None,
        attachment_size: Optional[int] = None,
        disappears_in_seconds: Optional[int] = None,
    ) -> Message:
        # Check membership
        member = ConversationRepository.get_member(db, conversation_id, sender_id)
        if not member:
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail="You are not a member of this conversation"
            )

        disappears_at = None
        if disappears_in_seconds and disappears_in_seconds > 0:
            disappears_at = datetime.datetime.utcnow() + datetime.timedelta(seconds=disappears_in_seconds)

        db_message = Message(
            conversation_id=conversation_id,
            sender_id=sender_id,
            content=content,
            message_type="attachment" if attachment_url else "text",
            disappears_at=disappears_at,
        )
        message = MessageRepository.create(db, db_message)

        if reply_to_message_id:
            parent = MessageRepository.get_by_id(db, reply_to_message_id)
            if not parent or parent.conversation_id != conversation_id:
                raise HTTPException(
                    status_code=status.HTTP_400_BAD_REQUEST,
                    detail="Reply target must be a message in the same conversation"
                )
            reply = Reply(message_id=message.id, reply_to_message_id=reply_to_message_id)
            db.add(reply)
            message.reply = reply
            message.reply_to_message = parent

        if attachment_url:
            db.add(Attachment(
                message_id=message.id,
                file_name=attachment_name or "Attachment",
                file_url=attachment_url,
                mime_type=attachment_mime_type or "application/octet-stream",
                file_size=attachment_size or 0,
            ))

        # Create message statuses for other members
        members = ConversationRepository.get_members(db, conversation_id)
        for m in members:
            if m.user_id == sender_id:
                continue
            status_obj = MessageStatus(
                message_id=message.id,
                user_id=m.user_id,
                status="sent"
            )
            MessageRepository.create_status(db, status_obj)
            db.add(Notification(
                user_id=m.user_id,
                conversation_id=conversation_id,
                message_id=message.id,
                title="New message",
                body=content[:140],
            ))

        db.commit()
        db.refresh(message)
        return message

    @staticmethod
    def get_conversation_messages(db: Session, conversation_id: int, user_id: int, limit: int = 50, offset: int = 0) -> List[Message]:
        # Check membership
        member = ConversationRepository.get_member(db, conversation_id, user_id)
        if not member:
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail="You are not a member of this conversation"
            )
        
        # Fetch messages (returns descending)
        messages = MessageRepository.get_conversation_messages(db, conversation_id, limit, offset)
        # Reverse to return in chronological order
        messages.reverse()
        return messages

    @staticmethod
    def mark_conversation_as_read(db: Session, conversation_id: int, user_id: int):
        # Check membership
        member = ConversationRepository.get_member(db, conversation_id, user_id)
        if not member:
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail="You are not a member of this conversation"
            )
        
        # Mark as read
        updated_count = MessageRepository.mark_conversation_as_read(db, conversation_id, user_id)
        return updated_count

    @staticmethod
    def react_to_message(db: Session, message_id: int, user_id: int, emoji: str) -> Message:
        message = MessageRepository.get_by_id(db, message_id)
        if not message:
            raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Message not found")

        member = ConversationRepository.get_member(db, message.conversation_id, user_id)
        if not member:
            raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="You are not a member of this conversation")

        existing = MessageRepository.get_reaction(db, message_id, user_id, emoji)
        if existing:
            db.delete(existing)
        else:
            db.add(MessageReaction(message_id=message_id, user_id=user_id, emoji=emoji))

        db.commit()
        db.refresh(message)
        return message

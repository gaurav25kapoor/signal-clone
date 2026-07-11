import datetime
import json
from typing import Dict, List
from fastapi import WebSocket
from sqlalchemy.orm import Session

from app.repositories.user_repository import UserRepository
from app.repositories.contact_repository import ContactRepository
from app.repositories.conversation_repository import ConversationRepository
from app.repositories.message_repository import MessageRepository
from app.models.message_status import MessageStatus

class ConnectionManager:
    def __init__(self):
        # Maps user_id -> list of active WebSocket connections
        self.active_connections: Dict[int, List[WebSocket]] = {}

    async def connect(self, user_id: int, websocket: WebSocket, db: Session):
        await websocket.accept()
        if user_id not in self.active_connections:
            self.active_connections[user_id] = []
        self.active_connections[user_id].append(websocket)

        # 1. Update user online status in database
        user = UserRepository.get_by_id(db, user_id)
        if user:
            user.is_online = True
            UserRepository.update(db, user)

            # 2. Broadcast online status to contacts
            await self.broadcast_user_status(user_id, is_online=True, db=db)

        # 3. Mark messages sent to this user as DELIVERED
        await self.mark_pending_messages_as_delivered(user_id, db)

    async def disconnect(self, user_id: int, websocket: WebSocket, db: Session):
        if user_id in self.active_connections:
            if websocket in self.active_connections[user_id]:
                self.active_connections[user_id].remove(websocket)
            if not self.active_connections[user_id]:
                del self.active_connections[user_id]

                # Update database online status to False
                user = UserRepository.get_by_id(db, user_id)
                if user:
                    user.is_online = False
                    user.last_seen = datetime.datetime.utcnow()
                    UserRepository.update(db, user)

                    # Broadcast offline status to contacts
                    await self.broadcast_user_status(user_id, is_online=False, db=db)

    async def send_personal_message(self, message: dict, websocket: WebSocket):
        try:
            await websocket.send_text(json.dumps(message, default=str))
        except Exception:
            pass

    async def send_to_user(self, user_id: int, message: dict):
        if user_id in self.active_connections:
            for connection in self.active_connections[user_id]:
                try:
                    await connection.send_text(json.dumps(message, default=str))
                except Exception:
                    pass

    async def broadcast_to_conversation(self, conversation_id: int, message: dict, db: Session, exclude_user_id: int = None):
        members = ConversationRepository.get_members(db, conversation_id)
        for member in members:
            if exclude_user_id and member.user_id == exclude_user_id:
                continue
            await self.send_to_user(member.user_id, message)

    async def broadcast_user_status(self, user_id: int, is_online: bool, db: Session):
        # Find contacts of this user
        contacts = UserRepository.get_contacts(db, user_id)
        status_event = {
            "type": "online_status",
            "user_id": user_id,
            "is_online": is_online,
            "last_seen": str(datetime.datetime.utcnow()) if not is_online else None
        }
        for contact in contacts:
            await self.send_to_user(contact.id, status_event)

    async def mark_pending_messages_as_delivered(self, user_id: int, db: Session):
        # Find all "sent" message statuses for user_id and change them to "delivered"
        pending_statuses = db.query(MessageStatus).filter(
            MessageStatus.user_id == user_id,
            MessageStatus.status == "sent"
        ).all()

        for status in pending_statuses:
            status.status = "delivered"
            db.commit()

            # Notify the sender of the message that it was delivered
            message = MessageRepository.get_by_id(db, status.message_id)
            if message:
                delivery_receipt = {
                    "type": "delivery_receipt",
                    "message_id": message.id,
                    "conversation_id": message.conversation_id,
                    "user_id": user_id,
                    "status": "delivered",
                    "updated_at": str(datetime.datetime.utcnow())
                }
                await self.send_to_user(message.sender_id, delivery_receipt)

    def is_user_online(self, user_id: int) -> bool:
        return user_id in self.active_connections and len(self.active_connections[user_id]) > 0

manager = ConnectionManager()

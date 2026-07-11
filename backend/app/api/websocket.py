from fastapi import APIRouter, WebSocket, WebSocketDisconnect, Depends, Query
from sqlalchemy.orm import Session
from jose import jwt, JWTError
import json
import logging
import datetime
import hashlib

from app.db.database import get_db
from app.core.config import settings
from app.websocket.connection_manager import manager
from app.services.message_service import MessageService
from app.services.conversation_service import ConversationService
from app.repositories.user_repository import UserRepository
from app.repositories.message_repository import MessageRepository
from app.repositories.conversation_repository import ConversationRepository
from app.schemas.message import MessageResponse
from app.models.session import Session as UserSession

router = APIRouter()

logger = logging.getLogger(__name__)

@router.websocket("/ws")
async def websocket_endpoint(
    websocket: WebSocket,
    token: str = Query(...),
    db: Session = Depends(get_db)
):
    # 1. Validate JWT Token from query params
    try:
        payload = jwt.decode(token, settings.SECRET_KEY, algorithms=[settings.ALGORITHM])
        user_id_str = payload.get("sub")
        if user_id_str is None:
            await websocket.close(code=1008)
            return
        user_id = int(user_id_str)
    except (JWTError, ValueError):
        await websocket.close(code=1008)
        return

    # Check user existence
    user = UserRepository.get_by_id(db, user_id)
    if not user:
        await websocket.close(code=1008)
        return
    token_hash = hashlib.sha256(token.encode("utf-8")).hexdigest()
    active_session = db.query(UserSession).filter(
        UserSession.user_id == user_id,
        UserSession.token_hash == token_hash,
        UserSession.is_active == True,
        UserSession.expires_at > datetime.datetime.utcnow(),
    ).first()
    if not active_session:
        await websocket.close(code=1008)
        return

    # 2. Add connection
    await manager.connect(user_id, websocket, db)

    try:
        while True:
            # 3. Read incoming text message
            data = await websocket.receive_text()
            try:
                event = json.loads(data)
            except json.JSONDecodeError:
                continue

            event_type = event.get("type")

            if event_type == "typing":
                conversation_id = event.get("conversation_id")
                is_typing = event.get("is_typing", False)
                if conversation_id:
                    # Broadcast typing state to other conversation members
                    typing_broadcast = {
                        "type": "typing",
                        "conversation_id": conversation_id,
                        "user_id": user_id,
                        "is_typing": is_typing
                    }
                    await manager.broadcast_to_conversation(
                        conversation_id=conversation_id,
                        message=typing_broadcast,
                        db=db,
                        exclude_user_id=user_id
                    )

            elif event_type == "read":
                conversation_id = event.get("conversation_id")
                if conversation_id:
                    # Mark messages as read in DB
                    MessageService.mark_conversation_as_read(db, conversation_id, user_id)
                    
                    # Broadcast read receipt to conversation members
                    read_broadcast = {
                        "type": "read_receipt",
                        "conversation_id": conversation_id,
                        "user_id": user_id
                    }
                    await manager.broadcast_to_conversation(
                        conversation_id=conversation_id,
                        message=read_broadcast,
                        db=db,
                        exclude_user_id=user_id
                    )

            elif event_type == "message":
                conversation_id = event.get("conversation_id")
                content = event.get("content")
                if conversation_id and content:
                    # Create message
                    message = MessageService.create_message(
                        db=db,
                        sender_id=user_id,
                        conversation_id=conversation_id,
                        content=content,
                        reply_to_message_id=event.get("reply_to_message_id"),
                        attachment_url=event.get("attachment_url"),
                        attachment_name=event.get("attachment_name"),
                        attachment_mime_type=event.get("attachment_mime_type"),
                        attachment_size=event.get("attachment_size"),
                        disappears_in_seconds=event.get("disappears_in_seconds"),
                    )
                    
                    # Convert to schema
                    message_response = MessageResponse.model_validate(message)
                    
                    # Broadcast message to all members
                    message_payload = {
                        "type": "message",
                        "message": message_response.model_dump()
                    }
                    
                    # Send to everyone
                    members = ConversationRepository.get_members(db, conversation_id)
                    for m in members:
                        # Send the message
                        await manager.send_to_user(m.user_id, message_payload)
                        
                        # If recipient is online, mark it as delivered immediately
                        if m.user_id != user_id:
                            if manager.is_user_online(m.user_id):
                                MessageRepository.update_status(db, message.id, m.user_id, "delivered")
                                # Send delivery receipt back to sender
                                delivery_payload = {
                                    "type": "delivery_receipt",
                                    "message_id": message.id,
                                    "conversation_id": conversation_id,
                                    "user_id": m.user_id,
                                    "status": "delivered"
                                }
                                await manager.send_to_user(user_id, delivery_payload)

            elif event_type == "reaction":
                message_id = event.get("message_id")
                emoji = event.get("emoji")
                if message_id and emoji:
                    message = MessageService.react_to_message(db, message_id, user_id, emoji)
                    message_response = MessageResponse.model_validate(message)
                    await manager.broadcast_to_conversation(
                        conversation_id=message.conversation_id,
                        message={
                            "type": "message_reaction",
                            "message": message_response.model_dump()
                        },
                        db=db
                    )

    except WebSocketDisconnect:
        await manager.disconnect(user_id, websocket, db)
    except Exception as e:
        logger.error(f"Error in websocket loop: {e}")
        await manager.disconnect(user_id, websocket, db)

from fastapi import APIRouter, Depends, File, UploadFile, status
from sqlalchemy.orm import Session
from typing import List
from pathlib import Path
from uuid import uuid4
import shutil

from app.db.database import get_db
from app.schemas.message import MessageResponse, MessageCreate, ReactionCreate
from app.services.message_service import MessageService
from app.services.auth_service import get_current_user
from app.models.user import User

router = APIRouter()
UPLOAD_DIR = Path(__file__).resolve().parents[2] / "uploads"
UPLOAD_DIR.mkdir(exist_ok=True)

@router.get("/{conversation_id}", response_model=List[MessageResponse])
def get_conversation_messages(
    conversation_id: int,
    limit: int = 50,
    offset: int = 0,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    return MessageService.get_conversation_messages(db, conversation_id, current_user.id, limit, offset)

@router.post("/send", response_model=MessageResponse, status_code=status.HTTP_201_CREATED)
def send_message(
    message_in: MessageCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    return MessageService.create_message(
        db,
        current_user.id,
        message_in.conversation_id,
        message_in.content,
        message_in.reply_to_message_id,
        message_in.attachment_url,
        message_in.attachment_name,
        message_in.attachment_mime_type,
        message_in.attachment_size,
        message_in.disappears_in_seconds,
    )

@router.post("/upload", status_code=status.HTTP_201_CREATED)
def upload_attachment(
    file: UploadFile = File(...),
    current_user: User = Depends(get_current_user)
):
    safe_name = Path(file.filename or "attachment").name
    stored_name = f"{current_user.id}-{uuid4().hex}-{safe_name}"
    destination = UPLOAD_DIR / stored_name
    with destination.open("wb") as buffer:
        shutil.copyfileobj(file.file, buffer)

    return {
        "file_url": f"/uploads/{stored_name}",
        "file_name": safe_name,
        "mime_type": file.content_type or "application/octet-stream",
        "file_size": destination.stat().st_size,
    }

@router.post("/read/{conversation_id}", status_code=status.HTTP_200_OK)
def mark_as_read(
    conversation_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    updated_count = MessageService.mark_conversation_as_read(db, conversation_id, current_user.id)
    return {"message": "Messages marked as read", "updated_count": updated_count}

@router.post("/{message_id}/reactions", response_model=MessageResponse)
def react_to_message(
    message_id: int,
    reaction_in: ReactionCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    return MessageService.react_to_message(db, message_id, current_user.id, reaction_in.emoji)

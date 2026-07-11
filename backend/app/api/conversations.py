from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
from typing import List

from app.db.database import get_db
from app.schemas.conversation import ConversationResponse, ConversationCreate
from app.services.conversation_service import ConversationService
from app.services.auth_service import get_current_user
from app.models.user import User

router = APIRouter()

@router.get("", response_model=List[ConversationResponse])
def get_conversations(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    return ConversationService.get_user_conversations_with_metadata(db, current_user.id)

@router.post("/direct/{user_id}", response_model=ConversationResponse)
def get_or_create_direct_chat(
    user_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    conv = ConversationService.get_or_create_direct_conversation(db, current_user.id, user_id)
    return ConversationService.get_conversation_detail(db, conv.id, current_user.id)

@router.post("/group", response_model=ConversationResponse, status_code=status.HTTP_201_CREATED)
def create_group(
    conv_in: ConversationCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    conv = ConversationService.create_group_conversation(
        db, current_user.id, conv_in.name, conv_in.member_ids, conv_in.avatar_url, conv_in.description
    )
    return ConversationService.get_conversation_detail(db, conv.id, current_user.id)

@router.get("/{conversation_id}", response_model=ConversationResponse)
def get_conversation_detail(
    conversation_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    return ConversationService.get_conversation_detail(db, conversation_id, current_user.id)

@router.post("/{conversation_id}/members/add", status_code=status.HTTP_200_OK)
def add_group_member(
    conversation_id: int,
    user_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    ConversationService.add_group_member(db, conversation_id, user_id, current_user.id)
    return {"message": "Member added successfully"}

@router.post("/{conversation_id}/members/remove", status_code=status.HTTP_200_OK)
def remove_group_member(
    conversation_id: int,
    user_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    ConversationService.remove_group_member(db, conversation_id, user_id, current_user.id)
    return {"message": "Member removed successfully"}

@router.post("/{conversation_id}/leave", status_code=status.HTTP_200_OK)
def leave_group(
    conversation_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    ConversationService.remove_group_member(db, conversation_id, current_user.id, current_user.id)
    return {"message": "Left group successfully"}

@router.put("/{conversation_id}/rename", response_model=ConversationResponse)
async def rename_group(
    conversation_id: int,
    name: str,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    conv = ConversationService.rename_group_conversation(db, conversation_id, name, current_user.id)
    
    # Broadcast the rename to all conversation members
    from app.websocket.connection_manager import manager
    await manager.broadcast_to_conversation(
        conversation_id=conversation_id,
        message={
            "type": "group_rename",
            "conversation_id": conversation_id,
            "name": name
        },
        db=db
    )
    
    return ConversationService.get_conversation_detail(db, conv.id, current_user.id)


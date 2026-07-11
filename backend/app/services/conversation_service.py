from sqlalchemy.orm import Session
from fastapi import HTTPException, status
from typing import List
from app.models.conversation import Conversation
from app.models.conversation_member import ConversationMember
from app.models.group import Group
from app.models.group_member import GroupMember
from app.repositories.conversation_repository import ConversationRepository
from app.repositories.user_repository import UserRepository
from app.repositories.message_repository import MessageRepository
from app.schemas.conversation import ConversationCreate

class ConversationService:
    @staticmethod
    def get_or_create_direct_conversation(db: Session, user1_id: int, user2_id: int) -> Conversation:
        # Check if conversation already exists
        existing = ConversationRepository.find_direct_conversation(db, user1_id, user2_id)
        if existing:
            return existing

        # Validate that user2 exists
        user2 = UserRepository.get_by_id(db, user2_id)
        if not user2:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="Recipient user not found"
            )

        # Create new conversation
        conv = Conversation(is_group=False)
        ConversationRepository.create(db, conv)

        # Add members
        member1 = ConversationMember(conversation_id=conv.id, user_id=user1_id, is_admin=True)
        member2 = ConversationMember(conversation_id=conv.id, user_id=user2_id, is_admin=True)
        ConversationRepository.add_member(db, member1)
        ConversationRepository.add_member(db, member2)

        return ConversationRepository.get_by_id(db, conv.id)

    @staticmethod
    def create_group_conversation(db: Session, creator_id: int, name: str, member_ids: List[int], avatar_url: str = None, description: str = None) -> Conversation:
        # Create group
        conv = Conversation(name=name, is_group=True, avatar_url=avatar_url, description=description)
        ConversationRepository.create(db, conv)
        group = Group(
            conversation_id=conv.id,
            owner_id=creator_id,
            name=name,
            description=description,
            avatar_url=avatar_url,
        )
        db.add(group)
        db.commit()
        db.refresh(group)

        # Add creator as admin
        creator_member = ConversationMember(conversation_id=conv.id, user_id=creator_id, is_admin=True)
        ConversationRepository.add_member(db, creator_member)
        db.add(GroupMember(group_id=group.id, user_id=creator_id, is_admin=True))

        # Add other members
        for user_id in member_ids:
            if user_id == creator_id:
                continue
            # Validate user exists
            user = UserRepository.get_by_id(db, user_id)
            if user:
                member = ConversationMember(conversation_id=conv.id, user_id=user_id, is_admin=False)
                ConversationRepository.add_member(db, member)
                db.add(GroupMember(group_id=group.id, user_id=user_id, is_admin=False))

        db.commit()

        return ConversationRepository.get_by_id(db, conv.id)

    @staticmethod
    def get_user_conversations_with_metadata(db: Session, user_id: int):
        conversations = ConversationRepository.get_user_conversations(db, user_id)
        
        for conv in conversations:
            # 1. Fetch last message
            messages = MessageRepository.get_conversation_messages(db, conv.id, limit=1)
            conv.last_message = messages[0] if messages else None
            
            # 2. Fetch unread count
            conv.unread_count = MessageRepository.get_unread_count(db, user_id, conv.id)

        # Sort conversations by last message timestamp (or creation timestamp if no messages exist)
        conversations.sort(
            key=lambda c: c.last_message.created_at if c.last_message else c.created_at,
            reverse=True
        )
        return conversations

    @staticmethod
    def add_group_member(db: Session, conversation_id: int, user_id: int, requester_id: int) -> ConversationMember:
        # Check if requester is admin
        requester_member = ConversationRepository.get_member(db, conversation_id, requester_id)
        if not requester_member or not requester_member.is_admin:
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail="Only group admins can add members"
            )

        # Check if already member
        existing = ConversationRepository.get_member(db, conversation_id, user_id)
        if existing:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="User is already a member of this conversation"
            )

        # Add member
        member = ConversationMember(conversation_id=conversation_id, user_id=user_id, is_admin=False)
        created_member = ConversationRepository.add_member(db, member)
        if created_member.conversation.group:
            db.add(GroupMember(group_id=created_member.conversation.group.id, user_id=user_id, is_admin=False))
            db.commit()
        return created_member

    @staticmethod
    def remove_group_member(db: Session, conversation_id: int, user_id: int, requester_id: int) -> bool:
        # Check if requester is admin
        requester_member = ConversationRepository.get_member(db, conversation_id, requester_id)
        if not requester_member or not requester_member.is_admin:
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail="Only group admins can remove members"
            )

        # Cannot remove oneself if it's the last admin
        if user_id == requester_id:
            members = ConversationRepository.get_members(db, conversation_id)
            admins = [m for m in members if m.is_admin]
            if len(admins) == 1:
                raise HTTPException(
                    status_code=status.HTTP_400_BAD_REQUEST,
                    detail="Cannot leave group. You are the only admin"
                )

        conv = ConversationRepository.get_by_id(db, conversation_id)
        if conv and conv.group:
            group_member = db.query(GroupMember).filter(
                GroupMember.group_id == conv.group.id,
                GroupMember.user_id == user_id,
            ).first()
            if group_member:
                db.delete(group_member)
                db.commit()
        return ConversationRepository.remove_member(db, conversation_id, user_id)

    @staticmethod
    def get_conversation_detail(db: Session, conversation_id: int, user_id: int) -> Conversation:
        # Check if user is member
        member = ConversationRepository.get_member(db, conversation_id, user_id)
        if not member:
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail="You are not a member of this conversation"
            )
        conv = ConversationRepository.get_by_id(db, conversation_id)
        
        # Populate unread count and last message
        messages = MessageRepository.get_conversation_messages(db, conv.id, limit=1)
        conv.last_message = messages[0] if messages else None
        conv.unread_count = MessageRepository.get_unread_count(db, user_id, conv.id)
        
        return conv

    @staticmethod
    def rename_group_conversation(db: Session, conversation_id: int, new_name: str, requester_id: int) -> Conversation:
        # Check if requester is admin
        requester_member = ConversationRepository.get_member(db, conversation_id, requester_id)
        if not requester_member or not requester_member.is_admin:
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail="Only group admins can rename the group"
            )
        
        conv = ConversationRepository.get_by_id(db, conversation_id)
        if not conv or not conv.is_group:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Invalid group conversation"
            )
            
        conv.name = new_name
        if conv.group:
            conv.group.name = new_name
        db.commit()
        db.refresh(conv)
        return conv

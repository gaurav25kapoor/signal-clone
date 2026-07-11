from sqlalchemy.orm import Session
from sqlalchemy import func
from app.models.conversation import Conversation
from app.models.conversation_member import ConversationMember

class ConversationRepository:
    @staticmethod
    def create(db: Session, conversation: Conversation) -> Conversation:
        db.add(conversation)
        db.commit()
        db.refresh(conversation)
        return conversation

    @staticmethod
    def get_by_id(db: Session, conversation_id: int) -> Conversation:
        return db.query(Conversation).filter(Conversation.id == conversation_id).first()

    @staticmethod
    def get_user_conversations(db: Session, user_id: int):
        # Returns all conversations where user_id is a member
        return db.query(Conversation).join(
            ConversationMember, ConversationMember.conversation_id == Conversation.id
        ).filter(
            ConversationMember.user_id == user_id
        ).all()

    @staticmethod
    def find_direct_conversation(db: Session, user1_id: int, user2_id: int) -> Conversation:
        # Finds a 1-to-1 conversation that contains both user1_id and user2_id as members
        subquery = db.query(ConversationMember.conversation_id)\
            .join(Conversation, Conversation.id == ConversationMember.conversation_id)\
            .filter(Conversation.is_group == False)\
            .filter(ConversationMember.user_id.in_([user1_id, user2_id]))\
            .group_by(ConversationMember.conversation_id)\
            .having(func.count(ConversationMember.conversation_id) == 2)\
            .subquery()
            
        return db.query(Conversation).filter(Conversation.id.in_(subquery)).first()

    @staticmethod
    def add_member(db: Session, member: ConversationMember) -> ConversationMember:
        db.add(member)
        db.commit()
        db.refresh(member)
        return member

    @staticmethod
    def remove_member(db: Session, conversation_id: int, user_id: int) -> bool:
        member = db.query(ConversationMember).filter(
            ConversationMember.conversation_id == conversation_id,
            ConversationMember.user_id == user_id
        ).first()
        if member:
            db.delete(member)
            db.commit()
            return True
        return False

    @staticmethod
    def get_member(db: Session, conversation_id: int, user_id: int) -> ConversationMember:
        return db.query(ConversationMember).filter(
            ConversationMember.conversation_id == conversation_id,
            ConversationMember.user_id == user_id
        ).first()

    @staticmethod
    def get_members(db: Session, conversation_id: int):
        return db.query(ConversationMember).filter(
            ConversationMember.conversation_id == conversation_id
        ).all()

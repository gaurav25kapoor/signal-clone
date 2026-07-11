from sqlalchemy.orm import Session
from fastapi import HTTPException, status
from app.models.user import User
from app.repositories.user_repository import UserRepository
from app.repositories.contact_repository import ContactRepository
from app.schemas.contact import ContactAdd

class ContactService:
    @staticmethod
    def add_contact(db: Session, current_user_id: int, contact_in: ContactAdd) -> User:
        contact_user = None
        if contact_in.phone_number:
            contact_user = UserRepository.get_by_phone(db, contact_in.phone_number)
        elif contact_in.username:
            contact_user = UserRepository.get_by_username(db, contact_in.username)

        if not contact_user:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="User not found"
            )

        if contact_user.id == current_user_id:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Cannot add yourself as a contact"
            )

        if ContactRepository.is_contact(db, current_user_id, contact_user.id):
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="User is already in your contacts"
            )

        # Add contact
        ContactRepository.add_contact(db, current_user_id, contact_user.id)
        
        # In Signal, contacts are mutual. So add contact back
        ContactRepository.add_contact(db, contact_user.id, current_user_id)
        
        return contact_user

    @staticmethod
    def delete_contact(db: Session, current_user_id: int, contact_id: int) -> bool:
        # Delete contact (both directions)
        deleted = ContactRepository.delete_contact(db, current_user_id, contact_id)
        ContactRepository.delete_contact(db, contact_id, current_user_id)
        return deleted

    @staticmethod
    def get_contacts(db: Session, current_user_id: int):
        return UserRepository.get_contacts(db, current_user_id)

    @staticmethod
    def search_non_contacts(db: Session, query: str, current_user_id: int):
        # Search all users that match query
        all_matches = UserRepository.search_users(db, query, current_user_id)
        
        # Get existing contact IDs
        contacts = UserRepository.get_contacts(db, current_user_id)
        contact_ids = {c.id for c in contacts}
        
        # Filter matches that are not contacts
        return [user for user in all_matches if user.id not in contact_ids]

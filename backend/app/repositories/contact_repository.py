from sqlalchemy.orm import Session
from app.models.contact import Contact

class ContactRepository:
    @staticmethod
    def add_contact(db: Session, user_id: int, contact_id: int) -> Contact:
        # Check if already contact
        existing = db.query(Contact).filter(
            Contact.user_id == user_id,
            Contact.contact_id == contact_id
        ).first()
        if existing:
            return existing
        
        contact = Contact(user_id=user_id, contact_id=contact_id)
        db.add(contact)
        db.commit()
        return contact

    @staticmethod
    def delete_contact(db: Session, user_id: int, contact_id: int) -> bool:
        contact = db.query(Contact).filter(
            Contact.user_id == user_id,
            Contact.contact_id == contact_id
        ).first()
        if contact:
            db.delete(contact)
            db.commit()
            return True
        return False

    @staticmethod
    def is_contact(db: Session, user_id: int, contact_id: int) -> bool:
        return db.query(Contact).filter(
            Contact.user_id == user_id,
            Contact.contact_id == contact_id
        ).first() is not None

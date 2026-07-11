from sqlalchemy.orm import Session
from sqlalchemy import or_
from app.models.user import User
from app.models.contact import Contact

class UserRepository:
    @staticmethod
    def get_by_id(db: Session, user_id: int) -> User:
        return db.query(User).filter(User.id == user_id).first()

    @staticmethod
    def get_by_phone(db: Session, phone_number: str) -> User:
        return db.query(User).filter(User.phone_number == phone_number).first()

    @staticmethod
    def get_by_username(db: Session, username: str) -> User:
        return db.query(User).filter(User.username == username).first()

    @staticmethod
    def create(db: Session, user: User) -> User:
        db.add(user)
        db.commit()
        db.refresh(user)
        return user

    @staticmethod
    def update(db: Session, user: User) -> User:
        db.commit()
        db.refresh(user)
        return user

    @staticmethod
    def search_users(db: Session, query: str, current_user_id: int):
        # Search by phone number, username, or display name
        search_query = f"%{query}%"
        return db.query(User).filter(
            User.id != current_user_id,
            or_(
                User.phone_number.like(search_query),
                User.username.like(search_query),
                User.display_name.like(search_query)
            )
        ).all()

    @staticmethod
    def get_contacts(db: Session, user_id: int):
        # Return all User objects that are contacts of user_id
        contact_ids = db.query(Contact.contact_id).filter(Contact.user_id == user_id).all()
        ids = [c[0] for c in contact_ids]
        return db.query(User).filter(User.id.in_(ids)).all()

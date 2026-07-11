from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
from typing import List

from app.db.database import get_db
from app.schemas.user import UserResponse
from app.schemas.contact import ContactAdd
from app.services.contact_service import ContactService
from app.services.auth_service import get_current_user
from app.models.user import User

router = APIRouter()

@router.get("", response_model=List[UserResponse])
def get_contacts(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    return ContactService.get_contacts(db, current_user.id)

@router.post("/add", response_model=UserResponse)
def add_contact(
    contact_in: ContactAdd,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    return ContactService.add_contact(db, current_user.id, contact_in)

@router.delete("/delete/{contact_id}", status_code=status.HTTP_200_OK)
def delete_contact(
    contact_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    deleted = ContactService.delete_contact(db, current_user.id, contact_id)
    if not deleted:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Contact not found"
        )
    return {"message": "Contact deleted successfully"}

@router.get("/search", response_model=List[UserResponse])
def search_non_contacts(
    q: str,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    return ContactService.search_non_contacts(db, q, current_user.id)

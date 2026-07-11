from fastapi import APIRouter, Depends, HTTPException, status
from fastapi import Request
from fastapi.security import OAuth2PasswordRequestForm
from sqlalchemy.orm import Session
from datetime import timedelta
import datetime
import hashlib

from app.db.database import get_db
from app.core.config import settings
from app.core.security import create_access_token
from app.schemas.user import UserCreate, UserResponse, UserUpdate
from app.schemas.token import Token, OTPVerification
from app.services.auth_service import AuthService, get_current_user, oauth2_scheme
from app.models.user import User
from app.models.session import Session as UserSession

router = APIRouter()

@router.post("/register", response_model=UserResponse, status_code=status.HTTP_201_CREATED)
def register(user_in: UserCreate, db: Session = Depends(get_db)):
    return AuthService.register_user(db, user_in)

@router.post("/login", response_model=Token)
def login(
    request: Request,
    phone_number: str,
    password: str,
    db: Session = Depends(get_db)
):
    user = AuthService.authenticate_user(db, phone_number, password)
    access_token_expires = timedelta(minutes=settings.ACCESS_TOKEN_EXPIRE_MINUTES)
    access_token = create_access_token(
        subject=user.id, expires_delta=access_token_expires
    )
    token_hash = hashlib.sha256(access_token.encode("utf-8")).hexdigest()
    db.add(UserSession(
        user_id=user.id,
        token_hash=token_hash,
        device_name="Signal Desktop",
        ip_address=request.client.host if request.client else None,
        user_agent=request.headers.get("user-agent"),
        expires_at=datetime.datetime.utcnow() + access_token_expires,
        is_active=True,
    ))
    db.commit()
    return {"access_token": access_token, "token_type": "bearer"}

@router.post("/login/form", response_model=Token)
def login_form(
    request: Request,
    form_data: OAuth2PasswordRequestForm = Depends(),
    db: Session = Depends(get_db)
):
    return login(request, form_data.username, form_data.password, db)

@router.post("/logout", status_code=status.HTTP_200_OK)
def logout(
    token: str = Depends(oauth2_scheme),
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    token_hash = hashlib.sha256(token.encode("utf-8")).hexdigest()
    session = db.query(UserSession).filter(
        UserSession.user_id == current_user.id,
        UserSession.token_hash == token_hash,
        UserSession.is_active == True,
    ).first()
    if session:
        session.is_active = False
        session.revoked_at = datetime.datetime.utcnow()
        db.commit()
    return {"message": "Logged out successfully"}

@router.post("/verify-otp")
def verify_otp(otp_in: OTPVerification):
    # Fixed OTP verification as specified in requirements
    if otp_in.otp != settings.MOCK_OTP:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Invalid OTP code. Use 123456."
        )
    return {"message": "OTP verified successfully"}

@router.get("/me", response_model=UserResponse)
def read_current_user(current_user: User = Depends(get_current_user)):
    return current_user

@router.put("/me", response_model=UserResponse)
def update_profile(
    user_update: UserUpdate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    return AuthService.update_user_profile(db, current_user, user_update)

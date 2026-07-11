from fastapi import Depends, HTTPException, status
from fastapi.security import OAuth2PasswordBearer
from sqlalchemy.orm import Session
from jose import jwt, JWTError
import datetime
import hashlib
from app.core.config import settings
from app.core.security import verify_password, get_password_hash, create_access_token
from app.db.database import get_db
from app.models.user import User
from app.models.session import Session as UserSession
from app.models.user_settings import UserSettings
from app.repositories.user_repository import UserRepository
from app.schemas.user import UserCreate, UserUpdate
from app.schemas.token import TokenData

oauth2_scheme = OAuth2PasswordBearer(tokenUrl="api/auth/login")

class AuthService:
    @staticmethod
    def register_user(db: Session, user_in: UserCreate) -> User:
        # Check if phone number already exists
        existing_phone = UserRepository.get_by_phone(db, user_in.phone_number)
        if existing_phone:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Phone number already registered"
            )
        
        # Check if username exists
        if user_in.username:
            existing_username = UserRepository.get_by_username(db, user_in.username)
            if existing_username:
                raise HTTPException(
                    status_code=status.HTTP_400_BAD_REQUEST,
                    detail="Username already taken"
                )

        hashed_password = get_password_hash(user_in.password)
        db_user = User(
            phone_number=user_in.phone_number,
            username=user_in.username,
            display_name=user_in.display_name,
            avatar_url=user_in.avatar_url,
            hashed_password=hashed_password
        )
        user = UserRepository.create(db, db_user)
        db.add(UserSettings(user_id=user.id))
        db.commit()
        db.refresh(user)
        return user

    @staticmethod
    def authenticate_user(db: Session, phone_number: str, password: str) -> User:
        user = UserRepository.get_by_phone(db, phone_number)
        if not user:
            user = UserRepository.get_by_username(db, phone_number)
        if not user:
            raise HTTPException(
                status_code=status.HTTP_401_UNAUTHORIZED,
                detail="Invalid phone number, username, or password"
            )
        if not verify_password(password, user.hashed_password):
            raise HTTPException(
                status_code=status.HTTP_401_UNAUTHORIZED,
                detail="Invalid phone number, username, or password"
            )
        return user

    @staticmethod
    def update_user_profile(db: Session, user: User, user_update: UserUpdate) -> User:
        if user_update.display_name is not None:
            user.display_name = user_update.display_name
        if user_update.avatar_url is not None:
            user.avatar_url = user_update.avatar_url
        if user_update.username is not None:
            if user_update.username != user.username:
                existing = UserRepository.get_by_username(db, user_update.username)
                if existing:
                    raise HTTPException(
                        status_code=status.HTTP_400_BAD_REQUEST,
                        detail="Username already taken"
                    )
                user.username = user_update.username
        
        return UserRepository.update(db, user)

def get_current_user(
    db: Session = Depends(get_db), token: str = Depends(oauth2_scheme)
) -> User:
    credentials_exception = HTTPException(
        status_code=status.HTTP_401_UNAUTHORIZED,
        detail="Could not validate credentials",
        headers={"WWW-Authenticate": "Bearer"},
    )
    try:
        payload = jwt.decode(
            token, settings.SECRET_KEY, algorithms=[settings.ALGORITHM]
        )
        user_id_str: str = payload.get("sub")
        if user_id_str is None:
            raise credentials_exception
        token_data = TokenData(user_id=int(user_id_str))
    except (JWTError, ValueError):
        raise credentials_exception
        
    user = UserRepository.get_by_id(db, user_id=token_data.user_id)
    if user is None:
        raise credentials_exception

    token_hash = hashlib.sha256(token.encode("utf-8")).hexdigest()
    active_session = db.query(UserSession).filter(
        UserSession.user_id == user.id,
        UserSession.token_hash == token_hash,
        UserSession.is_active == True,
        UserSession.expires_at > datetime.datetime.utcnow(),
    ).first()
    if active_session is None:
        raise credentials_exception
    return user

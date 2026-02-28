from fastapi import APIRouter, Depends, HTTPException, status
from fastapi.security import HTTPBearer
from pydantic import BaseModel
from core.auth import create_access_token
from typing import Optional
from passlib.context import CryptContext
from models.user import User  # Assuming you have a User model
from schemas.user import UserCreate, UserResponse  # Assuming you have user schemas
from sqlalchemy.orm import Session
from core.database import get_db
import logging


router = APIRouter()

# Password hashing
pwd_context = CryptContext(schemes=["bcrypt"], deprecated="auto")

# HTTPBearer for token authentication
token_auth_scheme = HTTPBearer()


def validate_password_length(password: str) -> str:
    """
    Validates and truncates password if it exceeds bcrypt's 72-byte limit.
    """
    # Convert to bytes to properly measure length
    password_bytes = password.encode('utf-8')
    
    if len(password_bytes) > 72:
        # Truncate to 72 bytes and decode back to string
        truncated_bytes = password_bytes[:72]
        truncated_password = truncated_bytes.decode('utf-8', errors='ignore')
        
        # Log a warning about truncation
        logging.warning("Password was too long and has been truncated to 72 bytes.")
        return truncated_password
    
    return password


class LoginRequest(BaseModel):
    username: str
    password: str


class LoginResponse(BaseModel):
    access_token: str
    token_type: str


@router.post("/register", response_model=UserResponse)
@router.post("/signup", response_model=UserResponse)  # Alias for /register
async def register(user_data: UserCreate, db: Session = Depends(get_db)):
    # Check if user already exists
    existing_user = db.query(User).filter(User.email == user_data.email).first()
    if existing_user:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="User with this email already exists"
        )

    # Validate and potentially truncate the password
    validated_password = validate_password_length(user_data.password)

    # Hash the password
    hashed_password = pwd_context.hash(validated_password)

    # Create new user
    user = User(
        name=user_data.name,
        email=user_data.email,
        hashed_password=hashed_password
    )

    db.add(user)
    db.commit()
    db.refresh(user)

    # Create a token for the newly registered user
    access_token = create_access_token(data={"sub": str(user.id)})

    return {
        "id": user.id,
        "name": user.name,
        "email": user.email,
        "access_token": access_token,
        "token_type": "bearer"
    }


@router.post("/login", response_model=LoginResponse)
async def login(login_request: LoginRequest, db: Session = Depends(get_db)):
    # Find user by email/username
    user = db.query(User).filter(User.email == login_request.username).first()

    # Validate and potentially truncate the password for comparison
    validated_password = validate_password_length(login_request.password)

    if not user or not pwd_context.verify(validated_password, user.hashed_password):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Incorrect email or password",
            headers={"WWW-Authenticate": "Bearer"},
        )

    # Create a token for the user
    access_token = create_access_token(data={"sub": str(user.id)})

    return {
        "access_token": access_token,
        "token_type": "bearer"
    }


def get_current_user(token: str = Depends(token_auth_scheme), db: Session = Depends(get_db)):
    """
    Extract and validate user from authentication token.
    """
    from core.auth import get_current_user_from_token
    user_id = get_current_user_from_token(token.credentials)
    
    if user_id is None:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Could not validate credentials",
            headers={"WWW-Authenticate": "Bearer"},
        )
    
    user = db.query(User).filter(User.id == user_id).first()
    if user is None:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="User not found",
            headers={"WWW-Authenticate": "Bearer"},
        )
    
    return user


@router.get("/protected")
async def protected_route(current_user: User = Depends(get_current_user)):
    """
    A protected route that requires authentication.
    """
    return {
        "message": f"Hello {current_user.name}, you have access to this protected route!",
        "user": {
            "id": current_user.id,
            "name": current_user.name,
            "email": current_user.email
        }
    }
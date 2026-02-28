from sqlmodel import SQLModel, Field, Relationship

from datetime import datetime
from typing import Optional

# SQLModel Specification ke mutabiq
class Message(SQLModel, table=True):
    id: Optional[int] = Field(default=None, primary_key=True)
    user_id: str = Field(index=True)
    conversation_id: int = Field(foreign_key="conversation.id")
    role: str  # "user" ya "assistant"
    content: str
    created_at: datetime = Field(default_factory=datetime.utcnow)

# Pydantic models validation ke liye (OpenAI ChatKit sync)
class MessageCreate(SQLModel):
    user_id: str
    conversation_id: int
    role: str
    content: str

class MessageRead(MessageCreate):
    id: int
    created_at: datetime
from sqlmodel import SQLModel, Field
from datetime import datetime
from typing import Optional, List
from enum import Enum
import json

# Category Enum definition
class CategoryEnum(str, Enum):
    Income = "Income"
    Expense = "Expense"
    Savings = "Savings"
    Investment = "Investment"
    Bill = "Bill"
    Debt = "Debt"
    Education = "Education"
    Health = "Health"
    Entertainment = "Entertainment"

# Priority Enum definition
class PriorityEnum(str, Enum):
    LOW = "LOW"
    MEDIUM = "MEDIUM"
    HIGH = "HIGH"
    URGENT = "URGENT"

# Recurrence Pattern Enum definition
class RecurrencePatternEnum(str, Enum):
    NONE = "none"
    DAILY = "daily"
    WEEKLY = "weekly"
    MONTHLY = "monthly"
    YEARLY = "yearly"

# SQLModel database table design
class FinanceTask(SQLModel, table=True):
    __tablename__ = "finance_task"

    id: Optional[int] = Field(default=None, primary_key=True)
    user_id: str = Field(index=True)
    title: str = Field(nullable=False)
    description: Optional[str] = Field(default=None)
    category: CategoryEnum = Field(nullable=False)
    amount: Optional[float] = Field(default=None)
    
    # Advanced Features
    priority: PriorityEnum = Field(default=PriorityEnum.MEDIUM)
    tags: Optional[str] = Field(default=None)  # JSON string of tags array
    due_date: Optional[datetime] = Field(default=None)
    remind_at: Optional[datetime] = Field(default=None)  # When to send reminder
    recurrence_pattern: RecurrencePatternEnum = Field(default=RecurrencePatternEnum.NONE)
    recurrence_parent_id: Optional[int] = Field(default=None, foreign_key="finance_task.id")  # For recurring tasks
    status: str = Field(default="pending")  # pending, in_progress, completed
    completed: bool = Field(default=False)
    created_at: datetime = Field(default_factory=datetime.utcnow)
    updated_at: datetime = Field(default_factory=datetime.utcnow)

    # Helper methods for tags
    def get_tags(self) -> List[str]:
        if self.tags:
            return json.loads(self.tags)
        return []

    def set_tags(self, tags_list: List[str]):
        self.tags = json.dumps(tags_list)

# API Validation Models
class FinanceTaskCreate(SQLModel):
    user_id: str
    title: str
    category: CategoryEnum
    description: Optional[str] = None
    amount: Optional[float] = None
    priority: Optional[PriorityEnum] = PriorityEnum.MEDIUM
    tags: Optional[List[str]] = []  # List of tags
    due_date: Optional[datetime] = None
    remind_at: Optional[datetime] = None
    recurrence_pattern: Optional[RecurrencePatternEnum] = RecurrencePatternEnum.NONE

class FinanceTaskUpdate(SQLModel):
    title: Optional[str] = None
    description: Optional[str] = None
    category: Optional[CategoryEnum] = None
    amount: Optional[float] = None
    priority: Optional[PriorityEnum] = None
    tags: Optional[List[str]] = None
    due_date: Optional[datetime] = None
    remind_at: Optional[datetime] = None
    recurrence_pattern: Optional[RecurrencePatternEnum] = None
    status: Optional[str] = None
    completed: Optional[bool] = None

class FinanceTaskRead(FinanceTaskCreate):
    id: int
    status: str
    completed: bool
    created_at: datetime
    updated_at: datetime
    recurrence_parent_id: Optional[int] = None
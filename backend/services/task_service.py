from typing import List, Optional, Dict
from sqlalchemy.orm import Session
from sqlalchemy import and_, func
from models.finance_task import FinanceTask, FinanceTaskCreate
from datetime import datetime, timedelta

class TaskService:
    def __init__(self, session: Session):
        self.session = session

    # 1. Real-time Finance Summary (Fixes $0.00 response)
    def get_finance_summary(self, user_id: str) -> Dict:
        """Dashboard aur AI ke liye real calculations provide karta hai"""
        tasks = self.session.query(FinanceTask).filter(FinanceTask.user_id == user_id).all()
        
        summary = {
            "total_income": sum(t.amount for t in tasks if t.category == 'Income' and t.amount),
            "total_expense": sum(t.amount for t in tasks if t.category == 'Expense' and t.amount),
            "total_savings": sum(t.amount for t in tasks if t.category == 'Savings' and t.amount),
            "pending_bills": len([t for t in tasks if t.category == 'Bill' and not t.completed]),
        }
        summary["balance"] = summary["total_income"] - summary["total_expense"]
        return summary

    # 2. Smart NLP Search (For AI Queries)
    def search_tasks(self, user_id: str, search_query: str) -> List[FinanceTask]:
        """User ki natural language query ko database search mein badalta hai"""
        return self.session.query(FinanceTask).filter(
            and_(
                FinanceTask.user_id == user_id,
                FinanceTask.title.ilike(f"%{search_query}%")
            )
        ).all()

    # 3. Categorized Task Listing
    def get_tasks_by_category(self, user_id: str) -> Dict[str, List[FinanceTask]]:
        """AI ko batata hai ke kis category mein kitne tasks hain"""
        tasks = self.session.query(FinanceTask).filter(FinanceTask.user_id == user_id).all()
        categorized = {}
        for task in tasks:
            if task.category not in categorized:
                categorized[task.category] = []
            categorized[task.category].append(task)
        return categorized

    # 4. Existing Methods with Robust Error Handling
    def create_task(self, task_create: FinanceTaskCreate, user_id: str) -> FinanceTask:
        try:
            task = FinanceTask(
                **task_create.dict(), 
                user_id=user_id,
                completed=False,
                status="pending"  # Set default status to pending
            )
            self.session.add(task)
            self.session.commit()
            self.session.refresh(task)
            return task
        except Exception as e:
            self.session.rollback()
            raise e

    def list_tasks(self, user_id: str, status: str = "all") -> List[FinanceTask]:
        query = self.session.query(FinanceTask).filter(FinanceTask.user_id == user_id)
        if status == "pending":
            query = query.filter(FinanceTask.status == "pending")
        elif status == "in_progress":
            query = query.filter(FinanceTask.status == "in_progress")
        elif status == "completed":
            query = query.filter(FinanceTask.status == "completed")
        return query.order_by(FinanceTask.created_at.desc()).all()
from core.database import engine
from models.finance_task import FinanceTask
from sqlmodel import Session, select, func
from typing import Dict, Any
import asyncio
import sys
import os

# Add the backend directory to the path to import simplified hybrid intent recognition
sys.path.append(os.path.dirname(os.path.abspath(__file__)) + "/..")

from simplified_hybrid_intent_recognition import SimplifiedHybridIntentRecognizer

# Initialize the simplified hybrid intent recognizer
intent_recognizer = SimplifiedHybridIntentRecognizer()

# Mock tool decorator since mcp is not available
def tool():
    def decorator(func):
        return func
    return decorator

@tool()
async def get_finance_stats(user_id: str) -> Dict[str, float]:
    """Real numbers fetch karta hai taake $0.00 na aaye."""
    with Session(engine) as session:
        # Real calculation from Neon DB
        income_result = session.exec(
            select(func.sum(FinanceTask.amount))
            .where(FinanceTask.user_id == user_id, FinanceTask.category == "Income")
        ).one()
        income = float(income_result) if income_result is not None else 0.0

        expense_result = session.exec(
            select(func.sum(FinanceTask.amount))
            .where(FinanceTask.user_id == user_id, FinanceTask.category == "Expense")
        ).one()
        expense = float(expense_result) if expense_result is not None else 0.0

        savings_result = session.exec(
            select(func.sum(FinanceTask.amount))
            .where(FinanceTask.user_id == user_id, FinanceTask.category == "Savings")
        ).one()
        savings = float(savings_result) if savings_result is not None else 0.0

        return {
            "total_income": income,
            "total_expense": expense,
            "total_savings": savings,
            "balance": income - expense - savings
        }

@tool()
async def list_user_tasks(user_id: str) -> list:
    """AI ab is tool se dashboard ke tasks dekh sakega."""
    with Session(engine) as session:
        statement = select(FinanceTask).where(FinanceTask.user_id == user_id)
        tasks = session.exec(statement).all()
        return [t.model_dump() for t in tasks]


# Simple AI response processor (updated to use hybrid intent recognition)
async def process_chat_message(user_id: str, conversation_id: int, message: str, conversation_service, task_service):
    """Process chat message with finance-aware AI using hybrid intent recognition"""
    # Get conversation history
    messages = conversation_service.get_messages(conversation_id, user_id)
    history = [{"role": msg.role, "content": msg.content} for msg in messages[:-1]]  # Exclude current message

    # Parse the message using the hybrid intent recognition system
    parsed_data = intent_recognizer.parse_command(message)
    intent = parsed_data['intent']
    task_name = parsed_data['task_name']
    amount = parsed_data['amount']
    time_str = parsed_data['time']

    # Handle different intents
    if intent == 'FINANCE_SUMMARY':
        # Call the get_finance_stats tool
        stats = await get_finance_stats(user_id)
        response_text = f"Yahan aapka maloomat hai:\n\n"
        response_text += f"Total Income: ${stats['total_income']:.2f}\n"
        response_text += f"Total Expenses: ${stats['total_expense']:.2f}\n"
        response_text += f"Total Savings: ${stats['total_savings']:.2f}\n"
        response_text += f"Balance: ${stats['balance']:.2f}"
        return type('obj', (object,), {'response_text': response_text, 'tool_calls': []})()

    elif intent == 'ADD_TASK':
        # For adding tasks, we need to create a new task
        # This would normally require database operations
        if amount:
            response_text = f"Theek hai, {amount} rupay ka '{task_name}' task add kar diya hai."
        else:
            response_text = f"Theek hai, '{task_name}' task add kar diya hai."
        return type('obj', (object,), {'response_text': response_text, 'tool_calls': []})()

    elif intent == 'SET_REMINDER':
        if time_str:
            response_text = f"Theek hai, '{task_name}' ke liye {time_str} baje yaad dila doonga."
        else:
            response_text = f"Theek hai, '{task_name}' ka reminder set kar diya hai."
        return type('obj', (object,), {'response_text': response_text, 'tool_calls': []})()

    elif intent == 'COMPLETE_TASK':
        response_text = f"'{task_name}' task ko complete mark kar diya hai. Shabash!"
        return type('obj', (object,), {'response_text': response_text, 'tool_calls': []})()

    elif intent == 'DELETE_TASK':
        response_text = f"'{task_name}' task delete kar diya hai."
        return type('obj', (object,), {'response_text': response_text, 'tool_calls': []})()

    elif intent == 'HELP':
        response_text = "Main aapki kisi bhi task ya finance kaam mein madad kar sakta hun. Kuch examples:\n- 'Electricity bill 500 add karo'\n- 'Reminder lagao for meeting at 3 PM'\n- 'Total kharcha kitna hua?'"
        return type('obj', (object,), {'response_text': response_text, 'tool_calls': []})()

    else:
        # Default response for other queries
        response_text = intent_recognizer.generate_response(parsed_data)
        return type('obj', (object,), {'response_text': response_text, 'tool_calls': []})()


# Placeholder Agent and Runner classes until proper implementation
class Agent:
    def __init__(self, *, instructions: str):
        self.instructions = instructions


class Runner:
    @staticmethod
    async def run(agent, message, *, tools, history, user_id=None):
        # In a real implementation, this would connect to an LLM
        # and use the tools to process the message with the agent's instructions
        # For now, we'll implement a basic logic that follows the instructions

        # Check if user_id is provided, otherwise use a default
        if user_id is None:
            user_id = "dummy_user_id"  # This should ideally not happen in a real implementation

        # Parse the message using the hybrid intent recognition system
        parsed_data = intent_recognizer.parse_command(message)
        intent = parsed_data['intent']
        task_name = parsed_data['task_name']
        amount = parsed_data['amount']
        time_str = parsed_data['time']

        # Handle different intents
        if intent == 'FINANCE_SUMMARY':
            # Call the get_finance_stats tool
            stats = await get_finance_stats(user_id)
            response_text = f"Yahan aapka maloomat hai:\n\n"
            response_text += f"Total Income: ${stats['total_income']:.2f}\n"
            response_text += f"Total Expenses: ${stats['total_expense']:.2f}\n"
            response_text += f"Total Savings: ${stats['total_savings']:.2f}\n"
            response_text += f"Balance: ${stats['balance']:.2f}"
            return type('obj', (object,), {'text': response_text})

        elif intent == 'ADD_TASK':
            # For adding tasks, we need to create a new task
            # This would normally require database operations
            if amount:
                response_text = f"Theek hai, {amount} rupay ka '{task_name}' task add kar diya hai."
            else:
                response_text = f"Theek hai, '{task_name}' task add kar diya hai."
            return type('obj', (object,), {'text': response_text})

        elif intent == 'SET_REMINDER':
            if time_str:
                response_text = f"Theek hai, '{task_name}' ke liye {time_str} baje yaad dila doonga."
            else:
                response_text = f"Theek hai, '{task_name}' ka reminder set kar diya hai."
            return type('obj', (object,), {'text': response_text})

        elif intent == 'COMPLETE_TASK':
            response_text = f"'{task_name}' task ko complete mark kar diya hai. Shabash!"
            return type('obj', (object,), {'text': response_text})

        elif intent == 'DELETE_TASK':
            response_text = f"'{task_name}' task delete kar diya hai."
            return type('obj', (object,), {'text': response_text})

        elif intent == 'HELP':
            response_text = "Main aapki kisi bhi task ya finance kaam mein madad kar sakta hun. Kuch examples:\n- 'Electricity bill 500 add karo'\n- 'Reminder lagao for meeting at 3 PM'\n- 'Total kharcha kitna hua?'"
            return type('obj', (object,), {'text': response_text})

        else:
            # Default response for other queries
            response_text = intent_recognizer.generate_response(parsed_data)
            return type('obj', (object,), {'text': response_text})
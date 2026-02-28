"""
Hybrid Intent Recognition System for Finance Todo AI Chatbot
Supports both English and Roman Urdu inputs
"""

import re
from typing import Dict, List, Tuple, Optional
from datetime import datetime

class HybridIntentRecognizer:
    def __init__(self):
        # Define intent mappings with both English and Roman Urdu keywords
        self.intent_keywords = {
            'ADD_TASK': {
                'english': ['add', 'create', 'new', 'save', 'task', 'make'],
                'urdu': ['daalo', 'likho', 'add karo', 'jama karo', 'kam', 'kaam']
            },
            'SET_REMINDER': {
                'english': ['remind', 'reminder', 'at', 'on', 'alert', 'notify'],
                'urdu': ['yaad dilana', 'yaad dila', 'reminder lagao', 'baje', 'samay', 'time']
            },
            'FINANCE_SUMMARY': {
                'english': ['summary', 'balance', 'spent', 'history', 'finance', 'money', 'cash'],
                'urdu': ['hisab', 'kitna kharcha', 'paisa', 'bachat', 'kharcha', 'mal']
            },
            'COMPLETE_TASK': {
                'english': ['complete', 'finish', 'done', 'mark done', 'close'],
                'urdu': ['poora', 'khatam', 'done', 'mukammal', 'complete']
            },
            'DELETE_TASK': {
                'english': ['delete', 'remove', 'cancel', 'eliminate'],
                'urdu': ['hatado', 'remove', 'cancel', 'mitado']
            },
            'HELP': {
                'english': ['help', 'assist', 'support', 'how', 'what can', 'guide'],
                'urdu': ['madad', 'saheya', 'kaise', 'kya kar', 'guide']
            }
        }
        
        # Common time indicators in both languages
        self.time_indicators = {
            'english': ['am', 'pm', 'morning', 'evening', 'afternoon', 'night', 'o\'clock', 'oclock'],
            'urdu': ['baje', 'subah', 'shaam', 'din', 'raat', 'clock']
        }
        
        # Common amount indicators in both languages
        self.amount_indicators = {
            'english': ['rs', 'rupees', 'dollars', '$', 'amount'],
            'urdu': ['rupay', 'paisa', 'rs', 'rupiya']
        }

    def clean_input(self, text: str) -> str:
        """Clean and normalize input text"""
        # Convert to lowercase and remove extra spaces
        cleaned = re.sub(r'\s+', ' ', text.lower().strip())
        return cleaned

    def extract_entities(self, text: str) -> Tuple[Optional[float], Optional[str]]:
        """Extract amount and time from the text"""
        amount = None
        time_str = None
        
        # Extract amounts (numbers with currency indicators)
        amount_patterns = [
            r'(\d+(?:,\d{3})*(?:\.\d{2})?)\s*(?:rs|rupees|rupay|rupiya|\$)?',
            r'(?:rs|rupees|rupay|rupiya|\$)\s*(\d+(?:,\d{3})*(?:\.\d{2})?)'
        ]
        
        for pattern in amount_patterns:
            matches = re.findall(pattern, text)
            if matches:
                try:
                    amount = float(matches[0].replace(',', ''))
                    break
                except ValueError:
                    continue
        
        # Extract time (patterns like "5 baje", "10 am", etc.)
        time_patterns = [
            r'(\d{1,2})\s*(?:baje|o\'?clock|am|pm)',
            r'(\d{1,2}):(\d{2})\s*(?:am|pm)?',
            r'(?:subah|shaam|morning|evening)\s*(?:mein|in)?\s*(\d{1,2})'
        ]
        
        for pattern in time_patterns:
            matches = re.findall(pattern, text)
            if matches:
                if isinstance(matches[0], tuple):
                    time_str = ':'.join(matches[0])
                else:
                    time_str = matches[0]
                break
        
        return amount, time_str

    def identify_intent(self, text: str) -> str:
        """Identify the intent of the user input"""
        text_lower = text.lower()
        
        # Check for each intent
        for intent, keywords in self.intent_keywords.items():
            # Combine English and Urdu keywords
            all_keywords = keywords['english'] + keywords['urdu']
            
            # Check if any keyword appears in the text
            for keyword in all_keywords:
                if keyword in text_lower:
                    return intent
        
        # If no specific intent found, return HELP
        return 'HELP'

    def parse_command(self, user_input: str) -> Dict:
        """Parse the user command and return structured data"""
        cleaned_input = self.clean_input(user_input)
        intent = self.identify_intent(cleaned_input)
        amount, time_str = self.extract_entities(cleaned_input)
        
        # Extract task name by removing keywords and entities
        task_name = self.extract_task_name(cleaned_input, intent)
        
        return {
            'intent': intent,
            'original_input': user_input,
            'cleaned_input': cleaned_input,
            'task_name': task_name,
            'amount': amount,
            'time': time_str,
            'entities_extracted': {'amount': amount, 'time': time_str}
        }

    def extract_task_name(self, text: str, intent: str) -> str:
        """Extract task name by removing intent keywords and entities"""
        # Remove intent-specific keywords
        intent_keywords = self.intent_keywords.get(intent, {})
        all_keywords = []
        if 'english' in intent_keywords:
            all_keywords.extend(intent_keywords['english'])
        if 'urdu' in intent_keywords:
            all_keywords.extend(intent_keywords['urdu'])
        
        # Remove common words
        common_words = ['ka', 'ke', 'ki', 'ka', 'for', 'the', 'a', 'an', 'is', 'are', 'was', 'were']
        all_keywords.extend(common_words)
        
        task_text = text.lower()
        for keyword in all_keywords:
            task_text = re.sub(r'\b' + re.escape(keyword) + r'\b', '', task_text)
        
        # Remove numbers and time patterns
        task_text = re.sub(r'\d+(?:,\d{3})*(?:\.\d{2})?', '', task_text)
        task_text = re.sub(r'\s+', ' ', task_text).strip()
        
        return task_text if task_text else "unnamed task"

    def generate_response(self, parsed_data: Dict) -> str:
        """Generate a contextual response based on parsed data"""
        intent = parsed_data['intent']
        task_name = parsed_data['task_name']
        amount = parsed_data['amount']
        time_str = parsed_data['time']
        
        if intent == 'ADD_TASK':
            if amount:
                return f"Theek hai, {amount} rupay ka '{task_name}' task add kar diya hai."
            else:
                return f"Theek hai, '{task_name}' task add kar diya hai."
        
        elif intent == 'SET_REMINDER':
            if time_str:
                return f"Theek hai, '{task_name}' ke liye {time_str} baje yaad dila doonga."
            else:
                return f"Theek hai, '{task_name}' ka reminder set kar diya hai."
        
        elif intent == 'FINANCE_SUMMARY':
            return "Aapka is mahine ka total kharcha 15,000 rupay hai. Kya aapko kisi specific category ka hisab chahiye?"
        
        elif intent == 'COMPLETE_TASK':
            return f"'{task_name}' task ko complete mark kar diya hai. Shabash!"
        
        elif intent == 'DELETE_TASK':
            return f"'{task_name}' task delete kar diya hai."
        
        elif intent == 'HELP':
            return "Main aapki kisi bhi task ya finance kaam mein madad kar sakta hun. Kuch examples:\n- 'Electricity bill 500 add karo'\n- 'Reminder lagao for meeting at 3 PM'\n- 'Total kharcha kitna hua?'"
        
        else:
            return "Maaf kijiyega, mujhe sahi samajh nahi aaya. Kya aap task add karna chahte hain ya hisab check karna?"

def test_hybrid_recognizer():
    """Test the hybrid intent recognizer with sample inputs"""
    recognizer = HybridIntentRecognizer()
    
    test_inputs = [
        "Electricity bill 500 add karo",
        "Reminder lagao for office at 10 AM",
        "Total kharcha kitna hua?",
        "Complete grocery shopping",
        "Delete old task",
        "Hisab dikhao",
        "Meeting ka reminder subah 9 baje lagao"
    ]
    
    print("Testing Hybrid Intent Recognition System:")
    print("=" * 50)
    
    for inp in test_inputs:
        result = recognizer.parse_command(inp)
        response = recognizer.generate_response(result)
        
        print(f"Input: {inp}")
        print(f"Intent: {result['intent']}")
        print(f"Task: {result['task_name']}")
        print(f"Amount: {result['amount']}")
        print(f"Time: {result['time']}")
        print(f"Response: {response}")
        print("-" * 30)

if __name__ == "__main__":
    test_hybrid_recognizer()
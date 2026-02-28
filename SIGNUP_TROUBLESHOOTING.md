# 🔧 Signup Troubleshooting Guide

## 🚨 Problem
Signup ni ho raha hai.

---

## ✅ Quick Fixes

### 1. Backend Running Hai?
```bash
cd backend
venv\Scripts\activate
python -m uvicorn main:app --reload --port 8001
```

**Expected Output:**
```
INFO:     Uvicorn running on http://127.0.0.1:8001
INFO:     Application startup complete.
```

### 2. Test Signup Directly
```bash
.\test-backend-signup.bat
```

Ya manually:
```bash
curl -X POST "http://localhost:8001/auth/register" ^
  -H "Content-Type: application/json" ^
  -d "{\"name\":\"Test User\",\"email\":\"test@example.com\",\"password\":\"testpass123\"}"
```

**Expected Response:**
```json
{
  "id": 1,
  "name": "Test User",
  "email": "test@example.com",
  "access_token": "eyJ...",
  "token_type": "bearer"
}
```

### 3. Frontend Running Hai?
```bash
cd frontend
npm run dev
```

**Expected Output:**
```
ready - started server on 0.0.0.0:3000
```

---

## 🔍 Common Issues

### Issue 1: Database File Missing
**Error:** `no such table: users`

**Fix:**
```bash
cd backend
python -c "from core.database import Base, engine; Base.metadata.create_all(bind=engine)"
```

### Issue 2: Password Too Long
**Error:** `Password was too long and has been truncated`

**Fix:** Use password under 72 characters (bcrypt limit)

### Issue 3: Email Already Exists
**Error:** `User with this email already exists`

**Fix:** Use different email or delete database:
```bash
del backend\finance_todo_dev.db
```

### Issue 4: CORS Error
**Error:** `Access to fetch at... has been blocked by CORS policy`

**Fix:** Backend mein CORS add karein:
```python
from fastapi.middleware.cors import CORSMiddleware

app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:3000"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)
```

### Issue 5: Dapr Sidecar Not Connected
**Warning:** `Cannot connect to Dapr sidecar`

**Fix:** Yeh warning hai, error nahi. Signup kaam karega bina Dapr ke bhi.

---

## 📝 Step-by-Step Testing

### Step 1: Backend Test
```bash
# Terminal 1
cd backend
venv\Scripts\activate
python -m uvicorn main:app --reload --port 8001
```

### Step 2: Direct API Test
```bash
# Terminal 2
curl -X POST "http://localhost:8001/auth/register" ^
  -H "Content-Type: application/json" ^
  -d "{\"name\":\"John Doe\",\"email\":\"john@example.com\",\"password\":\"password123\"}"
```

### Step 3: Frontend Test
```bash
# Terminal 3
cd frontend
npm run dev

# Browser mein jao: http://localhost:3000/signup
# Form bharo aur submit karo
```

---

## ✅ Success Indicators

### Backend Logs Mein:
```
INFO: sqlalchemy.engine.Engine INSERT INTO users (name, email, hashed_password) VALUES (?, ?, ?)
```

### Frontend Mein:
- Redirect to `/dashboard`
- User logged in

### Database Mein:
```bash
cd backend
python -c "from core.database import SessionLocal; from models.user import User; db = SessionLocal(); print(db.query(User).all())"
```

**Expected:**
```
[<User(id=1, email='test@example.com')>]
```

---

## 🛠️ Manual Database Setup

Agar database create nahi ho raha:

```bash
cd backend
python

# Python shell mein:
>>> from core.database import Base, engine
>>> Base.metadata.create_all(bind=engine)
>>> exit()
```

---

## 📞 Quick Commands

### Check Database
```bash
dir backend\finance_todo_dev.db
```

### Delete Database (Reset)
```bash
del backend\finance_todo_dev.db
```

### Create Tables
```bash
cd backend
python -c "from core.database import Base, engine; Base.metadata.create_all(bind=engine)"
```

### Test Backend Directly
```bash
.\test-backend-signup.bat
```

### Test Frontend API
```bash
.\backend\test-signup.bat
```

---

## 🎯 Expected Flow

1. **Frontend:** User fills signup form
2. **Frontend:** Calls `/api/auth/signup`
3. **API Route:** Proxies to backend `/auth/register`
4. **Backend:** Creates user in database
5. **Backend:** Returns user data + token
6. **Frontend:** Redirects to dashboard

---

**Status:** Use test scripts to debug  
**Date:** February 18, 2026

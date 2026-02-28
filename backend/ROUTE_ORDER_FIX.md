# 🚨 URGENT FIX NEEDED - Route Ordering

## Problem:
Search/Filter/Sort routes are defined AFTER `/tasks/{task_id}` route.

## Current Order (WRONG):
```python
Line 95:  @app.get("/tasks")
Line 99:  @app.get("/tasks/{task_id}")     ← This catches "search", "filter", "sort"
Line 253: @app.get("/tasks/search")        ← Never reached!
Line 274: @app.get("/tasks/filter")        ← Never reached!
Line 305: @app.get("/tasks/sort")          ← Never reached!
```

## Solution:
Move search/filter/sort routes to be BEFORE `/tasks/{task_id}`

## Fixed Order (CORRECT):
```python
@app.get("/tasks")              # Line 95
@app.get("/tasks/search")       # Line 98  ← MOVE UP
@app.get("/tasks/filter")       # Line 101 ← MOVE UP
@app.get("/tasks/sort")         # Line 104 ← MOVE UP
@app.get("/tasks/{task_id}")    # Line 107 ← Keep after
@app.post("/tasks")             # Line 111
...
```

## Quick Fix Steps:

1. Open `backend/main.py`
2. Cut lines 253-268 (search endpoint)
3. Paste after line 96 (after `/tasks` endpoint)
4. Cut lines 274-302 (filter endpoint)
5. Paste after search endpoint
6. Cut lines 305-335 (sort endpoint)
7. Paste after filter endpoint
8. Save and restart backend

## Test After Fix:
```bash
curl "http://localhost:8001/tasks/search?query=Setup"
```

**Expected:**
```json
{
  "tasks": [...],
  "count": 1,
  "query": "Setup"
}
```

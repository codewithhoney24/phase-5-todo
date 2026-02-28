from fastapi import FastAPI, WebSocket, WebSocketDisconnect
from fastapi.responses import JSONResponse
import asyncio
import json
from typing import Dict, List
from datetime import datetime
import uuid

app = FastAPI(title="WebSocket Service", version="1.0.0")

# Connection manager to handle WebSocket connections
class ConnectionManager:
    def __init__(self):
        self.active_connections: Dict[str, List[WebSocket]] = {}  # user_id -> [connections]
        self.user_rooms: Dict[str, set] = {}  # user_id -> {room_ids}

    async def connect(self, websocket: WebSocket, user_id: str):
        await websocket.accept()
        if user_id not in self.active_connections:
            self.active_connections[user_id] = []
        self.active_connections[user_id].append(websocket)
        print(f"User {user_id} connected. Total connections: {len(self.active_connections[user_id])}")

    def disconnect(self, websocket: WebSocket, user_id: str):
        if user_id in self.active_connections:
            self.active_connections[user_id].remove(websocket)
            if not self.active_connections[user_id]:
                del self.active_connections[user_id]
        print(f"User {user_id} disconnected.")

    async def broadcast_to_user(self, user_id: str, message: dict):
        """Broadcast message to all connections of a specific user"""
        if user_id in self.active_connections:
            disconnected = []
            for connection in self.active_connections[user_id]:
                try:
                    await connection.send_text(json.dumps(message))
                except WebSocketDisconnect:
                    disconnected.append(connection)
            
            # Remove disconnected connections
            for conn in disconnected:
                self.active_connections[user_id].remove(conn)
                if not self.active_connections[user_id]:
                    del self.active_connections[user_id]

    async def broadcast_to_all(self, message: dict):
        """Broadcast message to all connected users"""
        disconnected_users = []
        for user_id, connections in self.active_connections.items():
            disconnected = []
            for connection in connections:
                try:
                    await connection.send_text(json.dumps(message))
                except WebSocketDisconnect:
                    disconnected.append(connection)
            
            # Remove disconnected connections
            for conn in disconnected:
                connections.remove(conn)
            
            # If no connections left for user, remove user
            if not connections:
                disconnected_users.append(user_id)
        
        # Remove users with no connections
        for user_id in disconnected_users:
            del self.active_connections[user_id]

manager = ConnectionManager()

# Dapr subscription endpoint for consuming task-update events
@app.post("/dapr/subscribe/task-updates")
async def handle_task_update_subscription(event: dict):
    """Handle task update events from Kafka via Dapr pub/sub for real-time sync"""
    try:
        operation = event.get("data", {}).get("operation")
        task_data = event.get("data", {}).get("task_data", {})
        user_id = event.get("data", {}).get("user_id")
        task_id = event.get("data", {}).get("task_id")
        
        if not user_id or not task_data:
            return {"error": "Missing user_id or task_data"}
        
        # Create sync message to broadcast to connected clients
        sync_message = {
            "type": "task_update",
            "operation": operation,  # 'create', 'update', 'delete', 'complete'
            "task": task_data,
            "timestamp": datetime.now().isoformat()
        }
        
        # Broadcast to the specific user
        await manager.broadcast_to_user(user_id, sync_message)
        
        return {
            "status": "SUCCESS",
            "message": f"Task update broadcasted to user {user_id}",
            "operation": operation,
            "task_id": task_id
        }
    except Exception as e:
        print(f"Error handling task update subscription: {str(e)}")
        return {"status": "ERROR", "message": str(e)}

# WebSocket endpoint for real-time synchronization
@app.websocket("/ws/{user_id}")
async def websocket_endpoint(websocket: WebSocket, user_id: str):
    """WebSocket endpoint for real-time task synchronization"""
    await manager.connect(websocket, user_id)
    
    try:
        # Send welcome message
        await websocket.send_text(json.dumps({
            "type": "connection_established",
            "message": f"Connected to real-time sync service for user {user_id}",
            "timestamp": datetime.now().isoformat()
        }))
        
        # Keep connection alive and listen for messages
        while True:
            # Receive message from client (if needed for future features)
            data = await websocket.receive_text()
            
            # Parse the received data
            try:
                message = json.loads(data)
                message_type = message.get("type")
                
                if message_type == "ping":
                    # Respond to ping to keep connection alive
                    await websocket.send_text(json.dumps({
                        "type": "pong",
                        "timestamp": datetime.now().isoformat()
                    }))
                else:
                    # Unknown message type, just acknowledge
                    await websocket.send_text(json.dumps({
                        "type": "acknowledged",
                        "message": "Message received",
                        "timestamp": datetime.now().isoformat()
                    }))
            except json.JSONDecodeError:
                # If not JSON, send error message
                await websocket.send_text(json.dumps({
                    "type": "error",
                    "message": "Invalid JSON format",
                    "timestamp": datetime.now().isoformat()
                }))
                
    except WebSocketDisconnect:
        manager.disconnect(websocket, user_id)
        print(f"WebSocket connection for user {user_id} closed")

# API endpoint to get connection status
@app.get("/api/status/connections")
async def get_connection_status():
    """Get current WebSocket connection status"""
    total_users = len(manager.active_connections)
    total_connections = sum(len(connections) for connections in manager.active_connections.values())
    
    return {
        "total_connected_users": total_users,
        "total_connections": total_connections,
        "active_users": list(manager.active_connections.keys())
    }

# API endpoint to force disconnect a user (admin feature)
@app.delete("/api/users/{user_id}/disconnect")
async def force_disconnect_user(user_id: str):
    """Force disconnect all WebSocket connections for a user"""
    if user_id in manager.active_connections:
        connections = manager.active_connections[user_id]
        for conn in connections:
            try:
                await conn.close(code=1000, reason="Admin forced disconnect")
            except:
                pass  # Connection might already be closed
        del manager.active_connections[user_id]
        return {"status": "SUCCESS", "message": f"Disconnected {len(connections)} connections for user {user_id}"}
    
    return {"status": "NOT_FOUND", "message": f"No connections found for user {user_id}"}

# Health check endpoint
@app.get("/health")
def health_check():
    total_users = len(manager.active_connections)
    total_connections = sum(len(connections) for connections in manager.active_connections.values())
    
    return {
        "status": "healthy", 
        "service": "websocket-service",
        "connected_users": total_users,
        "total_connections": total_connections
    }

if __name__ == "__main__":
    import uvicorn
    uvicorn.run(app, host="0.0.0.0", port=8004)
from http.server import HTTPServer, SimpleHTTPRequestHandler
import json
import urllib.parse
from pathlib import Path
import re

class MockBackendHandler(SimpleHTTPRequestHandler):
    def do_GET(self):
        parsed_path = urllib.parse.urlparse(self.path)
        path_parts = parsed_path.path.strip('/').split('/')
        
        if path_parts[0] == 'health':
            self.send_response(200)
            self.send_header('Content-type', 'application/json')
            self.send_header('Access-Control-Allow-Origin', '*')
            self.send_header('Access-Control-Allow-Methods', 'GET, POST, OPTIONS')
            self.send_header('Access-Control-Allow-Headers', 'Content-Type')
            self.end_headers()
            self.wfile.write(json.dumps({"status": "healthy", "message": "Mock backend is running"}).encode())
        elif path_parts[0] == '':
            self.send_response(200)
            self.send_header('Content-type', 'application/json')
            self.send_header('Access-Control-Allow-Origin', '*')
            self.send_header('Access-Control-Allow-Methods', 'GET, POST, OPTIONS')
            self.send_header('Access-Control-Allow-Headers', 'Content-Type')
            self.end_headers()
            self.wfile.write(json.dumps({"message": "Welcome to Finance Todo AI Chatbot API (Mock Backend)"}).encode())
        elif '/api/' in self.path:
            # Handle API requests
            self.send_response(200)
            self.send_header('Content-type', 'application/json')
            self.send_header('Access-Control-Allow-Origin', '*')
            self.send_header('Access-Control-Allow-Methods', 'GET, POST, OPTIONS')
            self.send_header('Access-Control-Allow-Headers', 'Content-Type')
            self.end_headers()
            self.wfile.write(json.dumps({"message": "API endpoint accessed", "path": self.path}).encode())
        else:
            self.send_response(404)
            self.send_header('Content-type', 'application/json')
            self.send_header('Access-Control-Allow-Origin', '*')
            self.send_header('Access-Control-Allow-Methods', 'GET, POST, OPTIONS')
            self.send_header('Access-Control-Allow-Headers', 'Content-Type')
            self.end_headers()
            self.wfile.write(json.dumps({"error": "Not Found"}).encode())
    
    def do_POST(self):
        parsed_path = urllib.parse.urlparse(self.path)
        path_parts = parsed_path.path.strip('/').split('/')
        
        content_length = int(self.headers['Content-Length'])
        post_data = self.rfile.read(content_length)
        
        if '/api/' in self.path:
            # Handle API requests
            self.send_response(200)
            self.send_header('Content-type', 'application/json')
            self.send_header('Access-Control-Allow-Origin', '*')
            self.send_header('Access-Control-Allow-Methods', 'GET, POST, OPTIONS')
            self.send_header('Access-Control-Allow-Headers', 'Content-Type')
            self.end_headers()
            
            # Determine response based on path
            if 'chat' in self.path.lower():
                response = {
                    "response": "This is a mock response from the backend. In a full implementation, this would connect to the AI model.",
                    "timestamp": "2026-02-09T12:30:00Z",
                    "success": True,
                    "type": "chat"
                }
            elif 'voice' in self.path.lower():
                response = {
                    "response": "Voice processing completed successfully",
                    "timestamp": "2026-02-09T12:30:00Z",
                    "success": True,
                    "type": "voice"
                }
            elif 'auth' in self.path.lower():
                response = {
                    "token": "mock_token_12345",
                    "user": {"id": "mock_user_123", "name": "Mock User"},
                    "success": True,
                    "type": "auth"
                }
            else:
                response = {
                    "response": "Request processed successfully",
                    "timestamp": "2026-02-09T12:30:00Z",
                    "success": True,
                    "type": "general"
                }
            
            self.wfile.write(json.dumps(response).encode())
        else:
            self.send_response(404)
            self.send_header('Content-type', 'application/json')
            self.send_header('Access-Control-Allow-Origin', '*')
            self.send_header('Access-Control-Allow-Methods', 'GET, POST, OPTIONS')
            self.send_header('Access-Control-Allow-Headers', 'Content-Type')
            self.end_headers()
            self.wfile.write(json.dumps({"error": "Not Found"}).encode())
    
    def do_OPTIONS(self):
        # Handle preflight requests for CORS
        self.send_response(200)
        self.send_header('Access-Control-Allow-Origin', '*')
        self.send_header('Access-Control-Allow-Methods', 'GET, POST, OPTIONS')
        self.send_header('Access-Control-Allow-Headers', 'Content-Type')
        self.end_headers()

if __name__ == "__main__":
    server_address = ('localhost', 8001)
    httpd = HTTPServer(server_address, MockBackendHandler)
    print(f"Starting enhanced mock backend server on {server_address}")
    httpd.serve_forever()
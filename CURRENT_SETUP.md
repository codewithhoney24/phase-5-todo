# Finance Todo AI Chatbot - Setup Instructions

## Current Status
The Finance Todo AI Chatbot application is now running with:
- Frontend: Next.js application running on http://localhost:3000
- Backend: Mock backend server running on http://localhost:8001

## Running the Application

### Method 1: Direct Execution (Currently Active)
The application is currently running with:
1. Frontend started with `npm run dev` in the frontend directory
2. Mock backend server running to handle API requests

### Method 2: Using Docker (Alternative)
If you want to reset and use Docker instead:
1. Stop the current processes:
   - Frontend: `Ctrl+C` in the frontend directory terminal
   - Backend: `Ctrl+C` in the mock backend terminal
2. Run: `docker-compose -f docker-compose-original.yml up --build`

## Known Issues
- Full backend implementation requires Rust compiler for certain dependencies
- Docker build takes a long time due to large dependency downloads

## Features Available
- Interactive finance-focused chatbot UI
- Animated elements and theme toggle
- Connection to backend API (using mock responses for now)

## Next Steps
To implement the full backend functionality:
1. Install Rust compiler from https://rustup.rs/
2. Install additional dependencies as needed
3. Replace the mock backend with the full implementation

## Troubleshooting
- If the frontend doesn't load, ensure both frontend and backend are running
- Check that the ports 3000 and 8000 are not being used by other applications
- For Docker builds, ensure sufficient disk space and internet connection
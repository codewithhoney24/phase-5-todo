import express from 'express';
import { fileURLToPath } from 'url';
import { dirname, join } from 'path';

const app = express();
const PORT = 8080; // Standard port for Dapr dashboard

// Get the current directory equivalent to __dirname in CommonJS
const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

// Serve static files from the current directory
app.use(express.static('.'));

// Route to serve the main Dapr dashboard
app.get('/', (req, res) => {
    res.sendFile(join(__dirname, 'simple-dapr-dashboard.html'));
});

// Route to serve the test page
app.get('/test', (req, res) => {
    res.sendFile(join(__dirname, 'test.html'));
});

// Health check endpoint
app.get('/health', (req, res) => {
    res.json({ 
        status: 'healthy', 
        service: 'dapr-dashboard',
        timestamp: new Date().toISOString(),
        ports: {
            frontend: 3000,
            backend: 8000,
            dapr_http: 3500,
            dapr_grpc: 50001,
            dashboard: 8080,
            kafka: 9092
        }
    });
});

// API endpoints for dashboard data
app.get('/api/status', (req, res) => {
    res.json({
        apps: 3,
        components: 4,
        dapr_version: '1.13.2',
        uptime: '1d 3h 42m',
        event_throughput: '1,248/s',
        active_consumers: 6,
        pending_messages: 256
    });
});

// Start the server
app.listen(PORT, '0.0.0.0', () => {
    console.log('===========================================');
    console.log('Finance Todo AI Chatbot - Phase 5 Dashboard');
    console.log('===========================================');
    console.log(`Dapr Dashboard is running at http://localhost:${PORT}`);
    console.log(`Access the dashboard at http://localhost:${PORT}/`);
    console.log(`Test page available at http://localhost:${PORT}/test`);
    console.log(`Health check at http://localhost:${PORT}/health`);
    console.log(`API status at http://localhost:${PORT}/api/status`);
    console.log('');
    console.log('Connected Services:');
    console.log('- Frontend: http://localhost:3000');
    console.log('- Backend API: http://localhost:8000');
    console.log('- Dapr Sidecar: http://localhost:3500');
    console.log('- Kafka/Redpanda: http://localhost:9092');
    console.log('===========================================');
});
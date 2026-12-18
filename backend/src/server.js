import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import dotenv from 'dotenv';
import path from 'path';
import { fileURLToPath } from 'url';

import authRoutes from './routes/authRoutes.js';
import widgetRoutes from './routes/widgetRoutes.js';
import submissionRoutes from './routes/submissionRoutes.js';
import publicWidgetRoutes from './routes/publicWidgetRoutes.js';
import analyticsRoutes from './routes/analyticsRoutes.js';

import {
    startJobWorker,
    stopJobWorker
} from './jobs/jobWorker.js';

// Resolve project paths
const __filename = fileURLToPath(
    import.meta.url);
const __dirname = path.dirname(__filename);

// Load root .env file
dotenv.config({
    path: path.resolve(__dirname, '../../.env')
});

// Import database after loading environment variables
const { testDatabaseConnection } = await
import ('./config/db.js');

const app = express();
const PORT = process.env.PORT || 5000;

// Security middleware
app.use(helmet());

// CORS configuration

// CORS configuration
const allowedOrigins = [
    'http://localhost:5173',
    'http://localhost:5174',
    'http://localhost:5175',
    'https://widgetflow-public-widget.onrender.com',
    'https://flyrank-capstone-widget-platform-tif8.onrender.com',
    process.env.FRONTEND_URL,
    process.env.CUSTOMER_SITE_URL
].filter(Boolean);

app.use(cors({
    origin: (origin, callback) => {
        if (!origin || allowedOrigins.includes(origin)) {
            return callback(null, true);
        }

        console.error(`CORS blocked origin: ${origin}`);
        return callback(new Error(`CORS blocked: ${origin}`));
    },
    methods: [
        'GET',
        'POST',
        'PUT',
        'PATCH',
        'DELETE',
        'OPTIONS'
    ],
    allowedHeaders: [
        'Content-Type',
        'Authorization'
    ],
    credentials: true
}));


// JSON middleware
app.use(express.json({ limit: '1mb' }));

// Welcome route
app.get('/', (req, res) => {
    res.status(200).json({
        success: true,
        message: 'Widget Platform API is running!'
    });
});

// Health check
app.get('/health', async(req, res) => {
    try {
        const database = await testDatabaseConnection();

        return res.status(200).json({
            success: true,
            message: 'API and database are healthy',
            database: 'connected',
            timestamp: database.current_time
        });

    } catch (error) {
        console.error('Health check failed:', error.message);

        return res.status(503).json({
            success: false,
            message: 'Database connection failed',
            database: 'disconnected'
        });
    }
});

// API routes
app.use('/api/auth', authRoutes);
app.use('/api/widgets', widgetRoutes);
app.use('/api/submissions', submissionRoutes);
app.use('/api/public/widgets', publicWidgetRoutes);
app.use('/api/analytics', analyticsRoutes);

// Handle unknown routes
app.use((req, res) => {
    return res.status(404).json({
        success: false,
        message: 'Route not found'
    });
});

// Global error handler
app.use((error, req, res, next) => {
    console.error('Server error:', error.message);

    if (error.message.startsWith('CORS blocked:')) {
        return res.status(403).json({
            success: false,
            message: 'Origin not allowed by CORS'
        });
    }

    return res.status(500).json({
        success: false,
        message: 'Internal server error'
    });
});

// Start API server
const server = app.listen(PORT, () => {
    console.log(`Server running at http://localhost:${PORT}`);
    console.log('Environment variables loaded from root .env');
    console.log('Allowed frontend origins:', allowedOrigins);

    // Start background job worker
    startJobWorker().catch(error => {
        console.error('Background worker stopped:', error.message);
    });
});

// Graceful shutdown
function shutdown(signal) {
    console.log(`${signal} received. Shutting down...`);

    stopJobWorker();

    server.close(() => {
        console.log('HTTP server closed.');
        process.exit(0);
    });
}

process.on('SIGINT', () => shutdown('SIGINT'));
process.on('SIGTERM', () => shutdown('SIGTERM'));
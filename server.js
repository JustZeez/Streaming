require('dotenv').config();
const connectDB = require('./config/database');
const express = require('express');
const cors = require('cors');
const sportsRoutes = require('./routes/sports');
const streamsRoutes = require('./routes/streams');
const constants = require('./config/constants');

const app = express();

// Connect to database
connectDB();

// Middleware
app.use(cors());
app.use(express.json());

// Routes
app.use('/api/sports', sportsRoutes);
app.use('/api/streams', streamsRoutes);

// Health check route
app.get('/health', (req, res) => {
    res.json({
        status: 'OK',
        message: 'Streaming backend is running',
        timestamp: new Date().toISOString()
    });
});

// Root route
app.get('/', (req, res) => {
    res.json({
        message: 'Sports Streaming API',
        version: '1.0.0',
        endpoints: {
            sports: '/api/sports',
            streams: '/api/streams',
            health: '/health'
        }
    });
});

// Error handling middleware
app.use((error, req, res, next) => {
    console.error('Error:', error);
    res.status(500).json({
        success: false,
        error: 'Internal server error'
    });
});

// 404 handler
app.use((req, res) => {
    res.status(404).json({
        success: false,
        error: 'Endpoint not found'
    });
});

const PORT = constants.SERVER.PORT;

app.listen(PORT, () => {
    console.log(`🚀 Server running on port ${PORT}`);
    console.log(`📊 Environment: ${constants.SERVER.NODE_ENV}`);
    console.log(`🔗 Health check: http://localhost:${PORT}/health`);
});
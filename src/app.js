import express from 'express';
import routes from './routes/index.js';

const app = express();

// Middleware to parse JSON request bodies
app.use(express.json());

// Main API routes
app.use('/api', routes);

// Health check route
app.get('/health', (req, res) => {
    res.status(200).json({
        status: 'success',
        message: 'MamaMed API is running'
    });
});

export default app;
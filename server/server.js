const express = require('express');
const cors = require('cors');
const dotenv = require('dotenv');
const { connectDB, getDBStatus } = require('./config/db');
const noteRoutes = require('./routes/noteRoutes');
const dashboardRoutes = require('./routes/dashboardRoutes');
const {
  requireDBConnection,
  notFound,
  errorHandler,
} = require('./middleware/errorMiddleware');

// Load environment variables from server/.env
dotenv.config();

const app = express();
const PORT = process.env.PORT || 5000;
const CLIENT_ORIGIN = process.env.CLIENT_ORIGIN || 'http://localhost:5173';

// Hide Express fingerprint and set baseline security headers
app.disable('x-powered-by');
app.use((req, res, next) => {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('X-Frame-Options', 'DENY');
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
  next();
});

// Security & request parsing middleware
app.use(
  cors({
    origin: CLIENT_ORIGIN,
    methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE'],
  })
);
// Cap incoming JSON body size to prevent oversized payloads
app.use(express.json({ limit: '1mb' }));

// Health check route (available even if MongoDB is temporarily disconnected)
app.get('/api/health', (req, res) => {
  const dbStatus = getDBStatus();
  res.status(200).json({
    success: true,
    message: 'NoteNest API is running',
    database: dbStatus,
    timestamp: new Date().toISOString(),
  });
});

// Core NoteNest API routes (require live MongoDB connection)
app.use('/api/notes', requireDBConnection, noteRoutes);
app.use('/api/dashboard', requireDBConnection, dashboardRoutes);

// 404 handler and centralized error handler (must be registered last)
app.use(notFound);
app.use(errorHandler);

const startServer = async () => {
  await connectDB();

  app.listen(PORT, () => {
    console.log(`[Server] NoteNest API listening on http://localhost:${PORT}`);
    console.log(`[Server] Allowed frontend origin: ${CLIENT_ORIGIN}`);
  });
};

if (require.main === module) {
  startServer();
}

module.exports = { app, startServer };

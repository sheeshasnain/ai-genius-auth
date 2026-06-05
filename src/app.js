const express = require('express');
const cookieParser = require('cookie-parser');
const cors = require('cors');

const authRoutes = require('./routes/authRoutes');
const aiRoutes = require('./routes/aiRoutes');
const globalErrorHandler = require('./middleware/errorHandler');
const AppError = require('./utils/AppError');

const app = express();

// ─── MIDDLEWARE ───────────────────────────────────────────────
app.use(cors({
  origin: 'http://localhost:3000',
  credentials: true,
}));

app.use(express.json({ limit: '10kb' }));
app.use(express.urlencoded({ extended: true }));
app.use(cookieParser());

// Request logger for development
if (process.env.NODE_ENV === 'development') {
  app.use((req, res, next) => {
    console.log(`📨 ${req.method} ${req.originalUrl}`);
    next();
  });
}

// ─── ROUTES ───────────────────────────────────────────────────
app.get('/api/health', (req, res) => {
  res.status(200).json({
    success: true,
    message: '🚀 AI-Genius API is running!',
    data: {
      status: 'healthy',
      environment: process.env.NODE_ENV,
      timestamp: new Date().toISOString(),
    },
  });
});

app.use('/api/auth', authRoutes);
app.use('/api/ai', aiRoutes);

// ─── 404 HANDLER ─────────────────────────────────────────────
// Fixed for Express 5 compatibility - use /{*path} instead of *
app.all('/{*path}', (req, res, next) => {
  next(new AppError(`Endpoint '${req.originalUrl}' not found.`, 404));
});

// ─── GLOBAL ERROR HANDLER ─────────────────────────────────────
app.use(globalErrorHandler);

module.exports = app;
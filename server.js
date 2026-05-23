require('dotenv').config();
const express = require('express');
const helmet = require('helmet');
const cors = require('cors');
const cookieParser = require('cookie-parser');
const rateLimit = require('express-rate-limit');
const path = require('path');
const { initDb } = require('./database/db');

const authRoutes = require('./routes/auth');
const moviesRoutes = require('./routes/movies');

const app = express();
const PORT = process.env.PORT || 3000;

// Initialize database
initDb();

// Security middleware
app.use(
  helmet({
    contentSecurityPolicy: {
      directives: {
        defaultSrc: ["'self'"],
        styleSrc: ["'self'", "'unsafe-inline'", 'https://fonts.googleapis.com'],
        fontSrc: ["'self'", 'https://fonts.gstatic.com'],
        imgSrc: ["'self'", 'data:', 'https://image.tmdb.org', 'https://placehold.co', 'https:'],
        // 'unsafe-inline' removed — inline event handlers replaced with addEventListener
        scriptSrc: ["'self'", 'https://www.google.com', 'https://www.gstatic.com'],
        connectSrc: ["'self'", 'https://www.google.com'],
        // Blocks plugin-based XXE vectors (Flash, Silverlight, etc.)
        objectSrc: ["'none'"],
        frameSrc: ["'none'"],
        baseUri: ["'self'"],
        formAction: ["'self'"],
      },
    },
    referrerPolicy: { policy: 'strict-origin-when-cross-origin' },
  })
);

// Global API rate limiter — DoS protection
const globalLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 200,
  message: { error: 'Too many requests from this IP. Please try again later.' },
  standardHeaders: true,
  legacyHeaders: false,
});
app.use('/api/', globalLimiter);

// CORS — restrictive: only same origin in production
app.use(
  cors({
    origin: process.env.NODE_ENV === 'production' ? false : `http://localhost:${PORT}`,
    credentials: true,
    methods: ['GET', 'POST', 'PUT', 'DELETE'],
    allowedHeaders: ['Content-Type'],
  })
);

// Body parsers
app.use(express.json({ limit: '10kb' }));
app.use(express.urlencoded({ extended: false, limit: '10kb' }));
app.use(cookieParser());

// Static files
app.use(express.static(path.join(__dirname, 'public')));

// Redirect root to login
app.get('/', (req, res) => {
  res.redirect('/login.html');
});

// Public config endpoint — exposes only non-sensitive values
app.get('/api/config', (req, res) => {
  res.json({ recaptchaSiteKey: process.env.RECAPTCHA_SITE_KEY || null });
});

// API routes
app.use('/api/auth', authRoutes);
app.use('/api/movies', moviesRoutes);

// 404 handler for API routes
app.use('/api/*', (req, res) => {
  res.status(404).json({ error: 'API endpoint not found.' });
});

// 404 handler for all other routes
app.use((req, res) => {
  res.status(404).sendFile(path.join(__dirname, 'public', 'login.html'));
});

// Global error handler
app.use((err, req, res, next) => {
  console.error('[Server] Unhandled error:', err);
  res.status(500).json({ error: 'Internal server error.' });
});

app.listen(PORT, () => {
  console.log(`\n  Cinema Pro is running at http://localhost:${PORT}`);
  console.log(`  Default credentials: admin / Admin123!\n`);
});

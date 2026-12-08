// app.js
// Builds the Express app. It does not start a server, so tests can
// create an app with a test database and call it directly.
import cors from 'cors';
import express from 'express';
import rateLimit from 'express-rate-limit';
import helmet from 'helmet';
import { errorHandler, notFoundHandler, sendError } from './errors.js';
import { healthRouter } from './routes/health.js';
import { hubsRouter } from './routes/hubs.js';
import { quoteRouter } from './routes/quote.js';
import { shipmentsRouter } from './routes/shipments.js';

// Logs method, route, status and time taken. Never the body or query string.
function requestLogger(req, res, next) {
  const started = process.hrtime.bigint();
  res.on('finish', () => {
    const ms = Number(process.hrtime.bigint() - started) / 1e6;
    const path = req.originalUrl.split('?')[0].replace(/PP-[A-Z0-9]+/gi, ':code');
    console.log(`${req.method} ${path} ${res.statusCode} ${ms.toFixed(1)}ms`);
  });
  next();
}

export function createApp({ pool, cache, config, logRequests = true }) {
  const app = express();
  app.disable('x-powered-by');
  if (config.trustProxy) app.set('trust proxy', 1);

  app.use(helmet());
  app.use(
    cors({
      // An empty list means "no cross-origin browsers allowed".
      origin: config.corsOrigins.length > 0 ? config.corsOrigins : false,
      methods: ['GET', 'POST'],
      allowedHeaders: ['Content-Type', 'X-Staff-Key'],
    }),
  );
  app.use(express.json({ limit: '10kb' }));
  if (logRequests) app.use(requestLogger);

  const bookingLimiter = rateLimit({
    windowMs: config.rateLimitWindowMs,
    limit: config.rateLimitMax,
    standardHeaders: 'draft-8',
    legacyHeaders: false,
    handler: (req, res) =>
      sendError(
        res,
        429,
        'RATE_LIMITED',
        'Too many shipments booked from this address. Please wait and try again.',
      ),
  });

  app.use('/api/health', healthRouter({ pool, cache, appVersion: config.appVersion }));
  app.use('/api/hubs', hubsRouter({ pool, cache }));
  app.use('/api/quote', quoteRouter({ pool, cache }));
  app.use(
    '/api/shipments',
    shipmentsRouter({ pool, bookingLimiter, staffApiKey: config.staffApiKey }),
  );

  app.use(notFoundHandler);
  app.use(errorHandler);
  return app;
}

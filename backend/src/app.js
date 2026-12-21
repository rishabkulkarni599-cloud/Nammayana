import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import morgan from 'morgan';
import { env } from './config/env.js';
import { checkDatabaseConnection } from './config/prisma.js';
import {
  DATA_STATUS_BADGES,
  EMERGENCY_HELPLINES,
  SUPPORTED_LANGUAGES,
} from './utils/constants.js';
import placesRoutes from './routes/placesRoutes.js';
import routesRoutes from './routes/routesRoutes.js';
import transitRoutes from './routes/transitRoutes.js';
import environmentRoutes from './routes/environmentRoutes.js';
import userRoutes from './routes/userRoutes.js';
import aiRoutes from './routes/aiRoutes.js';

export function createApp() {
  const app = express();

  app.use(helmet());

  // Enable CORS cleanly for frontend apps
  const allowAllOrigins = env.corsOrigins.includes('*');
  app.use(
    cors({
      origin: allowAllOrigins
        ? true
        : (origin, callback) => {
            if (!origin || env.corsOrigins.includes(origin)) {
              return callback(null, true);
            }
            return callback(new Error(`Origin ${origin} not allowed by CORS`));
          },
      credentials: true,
    })
  );

  app.use(express.json({ limit: '1mb' }));
  app.use(morgan(env.nodeEnv === 'production' ? 'combined' : 'dev'));

  // Root info
  app.get('/', (req, res) => {
    res.json({
      service: 'NammaYana (ನಮ್ಮ ಬೆಂಗಳೂರು) Smart Mobility & Environment Backend',
      version: '1.0.0',
      health: '/health',
      apiBase: '/api',
    });
  });

  // Health endpoint (verifies Express + Postgres/Supabase connectivity)
  const healthHandler = async (req, res) => {
    const start = Date.now();
    try {
      await checkDatabaseConnection();
      res.status(200).json({
        status: 'ok',
        service: 'nammayana-backend',
        database: 'connected',
        latencyMs: Date.now() - start,
        timestamp: new Date().toISOString(),
        uptimeSeconds: Math.round(process.uptime()),
      });
    } catch (err) {
      res.status(503).json({
        status: 'degraded',
        service: 'nammayana-backend',
        database: 'disconnected',
        error: err.message,
        latencyMs: Date.now() - start,
        timestamp: new Date().toISOString(),
      });
    }
  };

  app.get('/health', healthHandler);
  app.get('/api/health', healthHandler);

  // Platform metadata (branding, 8 languages, badges, helplines)
  app.get('/api/meta', (req, res) => {
    res.json({
      brand: 'NammaYana (ನಮ್ಮ ಬೆಂಗಳೂರು Smart Mobility & Environment Platform)',
      tagline: 'Namma Mobility / Bengaluru 2.0',
      languages: SUPPORTED_LANGUAGES,
      statusBadges: DATA_STATUS_BADGES,
      emergencyHelplines: EMERGENCY_HELPLINES,
    });
  });

  // Domain API Routes
  app.use('/api/places', placesRoutes);
  app.use('/api/routes', routesRoutes);
  app.use('/api/transit', transitRoutes);
  app.use('/api/environment', environmentRoutes);
  app.use('/api/user', userRoutes);
  app.use('/api/ai', aiRoutes);

  // 404 handler
  app.use((req, res) => {
    res.status(404).json({
      error: 'Endpoint not found',
      path: req.originalUrl,
    });
  });

  // Global error handler
  app.use((err, req, res, next) => {
    console.error('[API Error]', err);
    const status = err.statusCode || 500;
    res.status(status).json({
      error: err.message || 'Internal Server Error',
    });
  });

  return app;
}

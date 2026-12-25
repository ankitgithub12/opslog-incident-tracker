import cors from 'cors';
import express from 'express';
import { env } from './config/env.js';
import { errorHandler, notFound } from './middleware/errorHandler.js';
import { authRoutes } from './routes/authRoutes.js';
import { dashboardRoutes } from './routes/dashboardRoutes.js';
import { incidentRoutes } from './routes/incidentRoutes.js';
import { notificationRoutes } from './routes/notificationRoutes.js';
import { onCallRoutes } from './routes/onCallRoutes.js';
import { profileRoutes } from './routes/profileRoutes.js';
import { serviceRoutes } from './routes/serviceRoutes.js';
import { updateRoutes } from './routes/updateRoutes.js';
import { userRoutes } from './routes/userRoutes.js';

/** Builds the app without connecting or listening, so tests can use it directly. */
export function createApp() {
  const app = express();

  app.use(cors({ origin: env.CLIENT_ORIGIN }));
  app.use(express.json());

  app.get('/api/health', (req, res) => res.json({ status: 'ok' }));
  app.use('/api/auth', authRoutes);
  app.use('/api/users', userRoutes);
  app.use('/api/services', serviceRoutes);
  app.use('/api/incidents', incidentRoutes);
  app.use('/api/dashboard', dashboardRoutes);
  app.use('/api/notifications', notificationRoutes);
  app.use('/api/profile', profileRoutes);
  app.use('/api/on-call', onCallRoutes);
  app.use('/api/updates', updateRoutes);

  app.use(notFound);
  app.use(errorHandler);

  return app;
}

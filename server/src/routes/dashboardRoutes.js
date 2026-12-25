import { Router } from 'express';
import * as dashboardController from '../controllers/dashboardController.js';
import { authenticate } from '../middleware/authenticate.js';
import { validate } from '../middleware/validate.js';
import { dashboardSchema } from '../validation/dashboard.js';

export const dashboardRoutes = Router();

dashboardRoutes.get('/', authenticate, validate({ query: dashboardSchema }), dashboardController.getDashboard);

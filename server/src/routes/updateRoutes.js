import { Router } from 'express';
import { authenticate } from '../middleware/authenticate.js';
import { getUpdates } from '../services/updateService.js';

export const updateRoutes = Router();

updateRoutes.get('/', authenticate, async (req, res) => {
  res.json(await getUpdates(req.user.id));
});

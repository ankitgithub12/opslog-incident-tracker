import { Router } from 'express';
import * as serviceController from '../controllers/serviceController.js';
import { authenticate } from '../middleware/authenticate.js';
import { requireRole } from '../middleware/requireRole.js';
import { validate } from '../middleware/validate.js';
import { idParamsSchema } from '../validation/common.js';
import { createServiceSchema, updateServiceSchema } from '../validation/service.js';

export const serviceRoutes = Router();

serviceRoutes.use(authenticate);

serviceRoutes.get('/', serviceController.listServices);
serviceRoutes.post(
  '/',
  requireRole('admin'),
  validate({ body: createServiceSchema }),
  serviceController.createService,
);
serviceRoutes.patch(
  '/:id',
  requireRole('admin'),
  validate({ params: idParamsSchema, body: updateServiceSchema }),
  serviceController.updateService,
);

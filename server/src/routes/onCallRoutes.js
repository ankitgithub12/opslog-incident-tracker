import { Router } from 'express';
import * as onCallController from '../controllers/onCallController.js';
import { authenticate } from '../middleware/authenticate.js';
import { requireRole } from '../middleware/requireRole.js';
import { validate } from '../middleware/validate.js';
import { rotaSchema, scheduleSchema, shiftParamsSchema, shiftSchema } from '../validation/onCall.js';

export const onCallRoutes = Router();

onCallRoutes.use(authenticate);
onCallRoutes.get('/', validate({ query: scheduleSchema }), onCallController.getSchedule);
onCallRoutes.put('/rota', requireRole('admin'), validate({ body: rotaSchema }), onCallController.setRota);
onCallRoutes.put(
  '/shifts/:day',
  requireRole('admin'),
  validate({ params: shiftParamsSchema, body: shiftSchema }),
  onCallController.setShift,
);

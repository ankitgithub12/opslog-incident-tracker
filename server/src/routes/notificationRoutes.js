import { Router } from 'express';
import * as notificationController from '../controllers/notificationController.js';
import { authenticate } from '../middleware/authenticate.js';
import { validate } from '../middleware/validate.js';
import { idParamsSchema } from '../validation/common.js';
import { listNotificationsSchema, markAllReadSchema } from '../validation/notification.js';

export const notificationRoutes = Router();

notificationRoutes.use(authenticate);

notificationRoutes.get('/', validate({ query: listNotificationsSchema }), notificationController.listNotifications);
notificationRoutes.get('/unread-count', notificationController.countUnread);
notificationRoutes.post('/read-all', validate({ body: markAllReadSchema }), notificationController.markAllRead);
notificationRoutes.patch('/:id/read', validate({ params: idParamsSchema }), notificationController.markRead);

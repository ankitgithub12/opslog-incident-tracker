import { Router } from 'express';
import * as profileController from '../controllers/profileController.js';
import { authenticate } from '../middleware/authenticate.js';
import { passwordLimiter } from '../middleware/passwordLimiter.js';
import { validate } from '../middleware/validate.js';
import { changePasswordSchema, updateProfileSchema } from '../validation/profile.js';

export const profileRoutes = Router();

profileRoutes.use(authenticate);
profileRoutes.get('/', profileController.getProfile);
profileRoutes.patch('/', validate({ body: updateProfileSchema }), profileController.updateProfile);
profileRoutes.post('/tour', profileController.markTourSeen);
profileRoutes.post(
  '/password',
  validate({ body: changePasswordSchema }),
  passwordLimiter,
  profileController.changePassword,
);

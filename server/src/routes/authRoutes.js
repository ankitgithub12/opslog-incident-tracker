import { Router } from 'express';
import * as authController from '../controllers/authController.js';
import { authenticate } from '../middleware/authenticate.js';
import { loginLimiter } from '../middleware/loginLimiter.js';
import { resetLimiter } from '../middleware/resetLimiter.js';
import { validate } from '../middleware/validate.js';
import {
  forgotPasswordSchema,
  googleSchema,
  loginSchema,
  registerSchema,
  resetPasswordSchema,
} from '../validation/auth.js';

export const authRoutes = Router();

authRoutes.post('/register', validate({ body: registerSchema }), authController.register);
authRoutes.post('/login', validate({ body: loginSchema }), loginLimiter, authController.login);
authRoutes.get('/google', authController.googleSettings);
authRoutes.post('/google', validate({ body: googleSchema }), authController.loginWithGoogle);
authRoutes.post(
  '/forgot-password',
  validate({ body: forgotPasswordSchema }),
  resetLimiter,
  authController.forgotPassword,
);
authRoutes.post('/reset-password', validate({ body: resetPasswordSchema }), authController.resetPassword);
authRoutes.get('/me', authenticate, authController.me);

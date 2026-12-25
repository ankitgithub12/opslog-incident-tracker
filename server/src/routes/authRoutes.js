import { Router } from 'express';
import * as authController from '../controllers/authController.js';
import { authenticate } from '../middleware/authenticate.js';
import { loginLimiter } from '../middleware/loginLimiter.js';
import { validate } from '../middleware/validate.js';
import { googleSchema, loginSchema, registerSchema } from '../validation/auth.js';

export const authRoutes = Router();

authRoutes.post('/register', validate({ body: registerSchema }), authController.register);
authRoutes.post('/login', validate({ body: loginSchema }), loginLimiter, authController.login);
authRoutes.get('/google', authController.googleSettings);
authRoutes.post('/google', validate({ body: googleSchema }), authController.loginWithGoogle);
authRoutes.get('/me', authenticate, authController.me);

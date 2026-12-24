import { Router } from 'express';
import * as userController from '../controllers/userController.js';
import { authenticate } from '../middleware/authenticate.js';

export const userRoutes = Router();

userRoutes.get('/', authenticate, userController.listUsers);

import { Router } from 'express';
import * as authController from '../controllers/auth.controller.js';
import { requireAdmin, requireAuth } from '../middleware/auth.middleware.js';
import { loginLimiter, registerLimiter } from '../middleware/rateLimit.middleware.js';

const router = Router();

router.post('/register', registerLimiter, authController.register);
router.post('/login', loginLimiter, authController.login);
router.post('/google', authController.google);
router.get('/me', requireAuth, authController.me);
router.put('/me', requireAuth, authController.updateMe);
router.get('/users', requireAuth, requireAdmin, authController.listUsers);
router.patch('/users/:id/rol', requireAuth, requireAdmin, authController.updateUserRole);

export default router;

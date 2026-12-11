import { Router } from 'express';
import * as uploadController from '../controllers/upload.controller.js';
import { requireAdmin, requireAuth } from '../middleware/auth.middleware.js';
import { uploadLimiter } from '../middleware/rateLimit.middleware.js';

const router = Router();

router.post('/', requireAuth, requireAdmin, uploadLimiter, uploadController.uploadImage);

export default router;

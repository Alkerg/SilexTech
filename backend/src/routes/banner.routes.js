import { Router } from 'express';
import * as bannerController from '../controllers/banner.controller.js';
import { requireAdmin, requireAuth } from '../middleware/auth.middleware.js';

const router = Router();

router.get('/', bannerController.list);
router.get('/admin', requireAuth, requireAdmin, bannerController.listAdmin);
router.post('/', requireAuth, requireAdmin, bannerController.create);
router.patch('/:id', requireAuth, requireAdmin, bannerController.update);
router.delete('/:id', requireAuth, requireAdmin, bannerController.remove);

export default router;

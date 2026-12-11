import { Router } from 'express';
import * as orderController from '../controllers/order.controller.js';
import { requireAuth } from '../middleware/auth.middleware.js';
import { orderLimiter } from '../middleware/rateLimit.middleware.js';

const router = Router();

router.use(requireAuth);

router.get('/', orderController.list);
router.post('/', orderLimiter, orderController.create);
router.get('/:id', orderController.getById);

export default router;

import { Router } from 'express';
import * as orderController from '../controllers/order.controller.js';
import { requireAuth } from '../middleware/auth.middleware.js';

const router = Router();

router.use(requireAuth);

router.get('/', orderController.list);
router.post('/', orderController.create);
router.get('/:id', orderController.getById);

export default router;

import { Router } from 'express';
import * as cartController from '../controllers/cart.controller.js';
import { requireAuth } from '../middleware/auth.middleware.js';

const router = Router();

router.get('/config', cartController.getConfig);

router.use(requireAuth);

router.get('/', cartController.getCart);
router.delete('/', cartController.clearCart);
router.post('/merge', cartController.mergeCart);
router.post('/items', cartController.addItem);
router.patch('/items/:productId', cartController.updateItemQuantity);
router.delete('/items/:productId', cartController.removeItem);

export default router;

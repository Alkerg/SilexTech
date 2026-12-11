import { Router } from 'express';
import * as cartController from '../controllers/cart.controller.js';
import { requireAuth } from '../middleware/auth.middleware.js';
import { cartWriteLimiter } from '../middleware/rateLimit.middleware.js';

const router = Router();

router.get('/config', cartController.getConfig);

router.use(requireAuth);

router.get('/', cartController.getCart);
router.delete('/', cartWriteLimiter, cartController.clearCart);
router.post('/merge', cartWriteLimiter, cartController.mergeCart);
router.post('/items', cartWriteLimiter, cartController.addItem);
router.patch('/items/:productId', cartWriteLimiter, cartController.updateItemQuantity);
router.delete('/items/:productId', cartWriteLimiter, cartController.removeItem);

export default router;

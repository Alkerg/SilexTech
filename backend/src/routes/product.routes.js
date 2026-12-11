import { Router } from 'express';
import * as productController from '../controllers/product.controller.js';
import { requireAdmin, requireAuth } from '../middleware/auth.middleware.js';

const router = Router();

router.get('/', productController.list);
router.get('/buscar', productController.search);
router.get('/offers', productController.offers);
router.get('/ofertas', productController.offers);

router.get('/admin', requireAuth, requireAdmin, productController.listAdmin);
router.get('/admin/:id', requireAuth, requireAdmin, productController.getByIdAdmin);
router.post('/', requireAuth, requireAdmin, productController.create);
router.patch('/:id', requireAuth, requireAdmin, productController.update);
router.patch('/:id/stock', requireAuth, requireAdmin, productController.updateStock);
router.delete('/:id', requireAuth, requireAdmin, productController.remove);

router.get('/:id', productController.getById);

export default router;

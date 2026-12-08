import { Router } from 'express';
import * as productController from '../controllers/product.controller.js';

const router = Router();

router.get('/', productController.list);
router.get('/buscar', productController.search);
router.get('/offers', productController.offers);
router.get('/ofertas', productController.offers);
router.get('/:id', productController.getById);

export default router;

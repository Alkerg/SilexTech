import { Router } from 'express';
import productRoutes from './product.routes.js';
import categoryRoutes from './category.routes.js';

const router = Router();

router.use('/productos', productRoutes);
router.use('/categorias', categoryRoutes);

export default router;

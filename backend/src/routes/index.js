import { Router } from 'express';
import authRoutes from './auth.routes.js';
import productRoutes from './product.routes.js';
import categoryRoutes from './category.routes.js';
import orderRoutes from './order.routes.js';
import cartRoutes from './cart.routes.js';

const router = Router();

router.use('/auth', authRoutes);
router.use('/productos', productRoutes);
router.use('/categorias', categoryRoutes);
router.use('/pedidos', orderRoutes);
router.use('/cart', cartRoutes);

export default router;

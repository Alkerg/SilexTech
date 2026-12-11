import { Router } from 'express';
import authRoutes from './auth.routes.js';
import productRoutes from './product.routes.js';
import categoryRoutes from './category.routes.js';
import orderRoutes from './order.routes.js';
import cartRoutes from './cart.routes.js';
import brandRoutes from './brand.routes.js';
import bannerRoutes from './banner.routes.js';
import uploadRoutes from './upload.routes.js';

const router = Router();

router.use('/auth', authRoutes);
router.use('/productos', productRoutes);
router.use('/products', productRoutes);
router.use('/categorias', categoryRoutes);
router.use('/marcas', brandRoutes);
router.use('/brands', brandRoutes);
router.use('/banners', bannerRoutes);
router.use('/uploads', uploadRoutes);
router.use('/pedidos', orderRoutes);
router.use('/cart', cartRoutes);

export default router;

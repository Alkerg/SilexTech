import { Router } from 'express';
import * as brandController from '../controllers/brand.controller.js';

const router = Router();

router.get('/', brandController.list);

export default router;

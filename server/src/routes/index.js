import { Router } from 'express';
import applicationRoutes from './applicationRoutes.js';
import authRoutes from './authRoutes.js';

const router = Router();

router.use('/auth', authRoutes);
router.use('/applications', applicationRoutes);

export default router;

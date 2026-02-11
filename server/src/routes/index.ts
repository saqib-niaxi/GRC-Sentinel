import { Router } from 'express';
import authRoutes from './auth.routes.js';
import userRoutes from './user.routes.js';
import riskRoutes from './risk.routes.js';
import auditRoutes from './audit.routes.js';

const router = Router();

// Mount routes
router.use('/auth', authRoutes);
router.use('/users', userRoutes);
router.use('/risks', riskRoutes);
router.use('/audit', auditRoutes);

// API info endpoint
router.get('/', (_req, res) => {
  res.json({
    success: true,
    data: {
      name: 'GRC Sentinel API',
      version: '1.0.0',
      endpoints: {
        auth: '/api/auth',
        users: '/api/users',
        risks: '/api/risks',
      },
    },
  });
});

export default router;

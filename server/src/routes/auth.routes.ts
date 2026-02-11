import { Router } from 'express';
import { authController } from '../controllers/auth.controller.js';
import { loginLimiter, registrationLimiter } from '../middleware/rateLimiter.middleware.js';
import { authMiddleware } from '../middleware/auth.middleware.js';
import { validateRequest } from '../middleware/validator.middleware.js';
import { registerValidator, loginValidator } from '../validators/auth.validator.js';

const router = Router();

// POST /api/auth/register - Create new account
router.post(
  '/register',
  registrationLimiter,
  registerValidator,
  validateRequest,
  authController.register
);

// POST /api/auth/login - Login and get tokens
router.post(
  '/login',
  loginLimiter,
  loginValidator,
  validateRequest,
  authController.login
);

// POST /api/auth/refresh - Refresh access token
router.post('/refresh', authController.refresh);

// POST /api/auth/logout - Invalidate refresh token
router.post('/logout', authMiddleware, authController.logout);

// GET /api/auth/me - Get current user
router.get('/me', authMiddleware, authController.getCurrentUser);

export default router;

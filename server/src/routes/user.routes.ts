import { Router } from 'express';
import { userController } from '../controllers/user.controller.js';
import { authMiddleware } from '../middleware/auth.middleware.js';
import { requireRole } from '../middleware/rbac.middleware.js';

const router = Router();

// All user routes require authentication
router.use(authMiddleware);

// GET /api/users - List all users (admin only)
router.get('/', requireRole(['admin']), userController.getAllUsers);

// GET /api/users/:id - Get user by ID (admin only)
router.get('/:id', requireRole(['admin']), userController.getUserById);

// PUT /api/users/:id - Update user (admin only)
router.put('/:id', requireRole(['admin']), userController.updateUser);

// DELETE /api/users/:id - Delete user (admin only)
router.delete('/:id', requireRole(['admin']), userController.deleteUser);

// PUT /api/users/:id/role - Update user role (admin only)
router.put('/:id/role', requireRole(['admin']), userController.updateUserRole);

export default router;

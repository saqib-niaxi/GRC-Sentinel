import { Router } from 'express';
import { auditController } from '../controllers/audit.controller.js';
import { authMiddleware } from '../middleware/auth.middleware.js';
import { requireRole } from '../middleware/rbac.middleware.js';

const router = Router();

// All audit routes require authentication and admin/manager role
router.use(authMiddleware);
router.use(requireRole(['admin', 'manager']));

// GET /api/audit - Get recent audit logs
router.get('/', auditController.getRecentLogs);

// GET /api/audit/security - Get security-related logs
router.get('/security', auditController.getSecurityLogs);

// GET /api/audit/user/:userId - Get logs for specific user
router.get('/user/:userId', auditController.getLogsForUser);

export default router;

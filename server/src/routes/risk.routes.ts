import { Router } from 'express';
import { riskController } from '../controllers/risk.controller.js';
import { authMiddleware } from '../middleware/auth.middleware.js';
import { requireRole, checkResourceOwnership } from '../middleware/rbac.middleware.js';
import { validateRequest } from '../middleware/validator.middleware.js';
import { createRiskValidator, updateRiskValidator } from '../validators/risk.validator.js';

const router = Router();

// All risk routes require authentication
router.use(authMiddleware);

// GET /api/risks - List risks (paginated, filtered)
router.get('/', riskController.getAllRisks);

// GET /api/risks/export - Export to JSON/CSV
router.get('/export', riskController.exportRisks);

// POST /api/risks/import - Import from Excel
router.post(
  '/import',
  requireRole(['admin', 'manager', 'analyst']),
  riskController.importRisks
);

// GET /api/risks/:id - Get single risk
router.get('/:id', checkResourceOwnership, riskController.getRiskById);

// POST /api/risks - Create risk
router.post(
  '/',
  requireRole(['admin', 'manager', 'analyst']),
  createRiskValidator,
  validateRequest,
  riskController.createRisk
);

// PUT /api/risks/:id - Update risk
router.put(
  '/:id',
  checkResourceOwnership,
  updateRiskValidator,
  validateRequest,
  riskController.updateRisk
);

// DELETE /api/risks/:id - Delete risk
router.delete(
  '/:id',
  requireRole(['admin', 'manager']),
  riskController.deleteRisk
);

export default router;

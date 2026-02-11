import { Request, Response, NextFunction } from 'express';
import { auditService } from '../services/audit.service.js';

export const auditController = {
  /**
   * GET /api/audit
   * Get recent audit logs (admin/manager only)
   */
  async getRecentLogs(req: Request, res: Response, next: NextFunction) {
    try {
      const page = parseInt(req.query.page as string) || 1;
      const limit = Math.min(parseInt(req.query.limit as string) || 50, 100);

      const result = await auditService.getRecentLogs({ page, limit });

      res.set('X-Total-Count', result.pagination.total.toString());
      res.set('X-Total-Pages', result.pagination.totalPages.toString());

      res.json({
        success: true,
        data: result.logs,
        pagination: result.pagination,
      });
    } catch (error) {
      next(error);
    }
  },

  /**
   * GET /api/audit/security
   * Get security-related logs (failed logins, permission denied)
   */
  async getSecurityLogs(req: Request, res: Response, next: NextFunction) {
    try {
      const page = parseInt(req.query.page as string) || 1;
      const limit = Math.min(parseInt(req.query.limit as string) || 50, 100);

      const result = await auditService.getSecurityLogs({ page, limit });

      res.set('X-Total-Count', result.pagination.total.toString());
      res.set('X-Total-Pages', result.pagination.totalPages.toString());

      res.json({
        success: true,
        data: result.logs,
        pagination: result.pagination,
      });
    } catch (error) {
      next(error);
    }
  },

  /**
   * GET /api/audit/user/:userId
   * Get audit logs for a specific user
   */
  async getLogsForUser(req: Request, res: Response, next: NextFunction) {
    try {
      const page = parseInt(req.query.page as string) || 1;
      const limit = Math.min(parseInt(req.query.limit as string) || 50, 100);

      const mongoose = await import('mongoose');
      if (!mongoose.default.isValidObjectId(req.params.userId)) {
        return res.status(400).json({
          success: false,
          error: 'Invalid user ID',
        });
      }

      const result = await auditService.getLogsForUser(
        new mongoose.default.Types.ObjectId(req.params.userId),
        { page, limit }
      );

      res.set('X-Total-Count', result.pagination.total.toString());
      res.set('X-Total-Pages', result.pagination.totalPages.toString());

      res.json({
        success: true,
        data: result.logs,
        pagination: result.pagination,
      });
    } catch (error) {
      next(error);
    }
  },
};

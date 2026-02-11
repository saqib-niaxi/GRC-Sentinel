import mongoose from 'mongoose';
import { AuditLog, type AuditAction } from '../models/AuditLog.js';
import { logger } from '../utils/logger.js';

interface LogActionData {
  userId?: mongoose.Types.ObjectId;
  action: AuditAction;
  resource: string;
  resourceId?: mongoose.Types.ObjectId;
  changes?: Record<string, unknown>;
  ipAddress: string;
  userAgent: string;
}

export const auditService = {
  /**
   * Log an action to the audit log
   */
  async logAction(data: LogActionData): Promise<void> {
    try {
      await AuditLog.log(data);
    } catch (error) {
      // Don't throw - audit logging should not break the main flow
      logger.error('Failed to create audit log:', error);
    }
  },

  /**
   * Get audit logs for a specific user
   */
  async getLogsForUser(
    userId: mongoose.Types.ObjectId,
    options: { page?: number; limit?: number } = {}
  ) {
    const { page = 1, limit = 50 } = options;
    const skip = (page - 1) * limit;

    const [logs, total] = await Promise.all([
      AuditLog.findByUser(userId, { skip, limit }),
      AuditLog.countDocuments({ userId }),
    ]);

    return {
      logs,
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit),
      },
    };
  },

  /**
   * Get audit logs for a specific resource
   */
  async getLogsForResource(
    resource: string,
    resourceId?: mongoose.Types.ObjectId
  ) {
    return AuditLog.findByResource(resource, resourceId);
  },

  /**
   * Get recent audit logs (for admin dashboard)
   */
  async getRecentLogs(options: { page?: number; limit?: number } = {}) {
    const { page = 1, limit = 50 } = options;
    const skip = (page - 1) * limit;

    const [logs, total] = await Promise.all([
      AuditLog.find()
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limit)
        .populate('userId', 'name email'),
      AuditLog.countDocuments(),
    ]);

    return {
      logs,
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit),
      },
    };
  },

  /**
   * Get logs by action type
   */
  async getLogsByAction(
    action: AuditAction,
    options: { page?: number; limit?: number } = {}
  ) {
    const { page = 1, limit = 50 } = options;
    const skip = (page - 1) * limit;

    const [logs, total] = await Promise.all([
      AuditLog.find({ action })
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limit)
        .populate('userId', 'name email'),
      AuditLog.countDocuments({ action }),
    ]);

    return {
      logs,
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit),
      },
    };
  },

  /**
   * Get security-related logs (failed logins, permission denied)
   */
  async getSecurityLogs(options: { page?: number; limit?: number } = {}) {
    const { page = 1, limit = 50 } = options;
    const skip = (page - 1) * limit;

    const securityActions: AuditAction[] = ['LOGIN_FAILED', 'PERMISSION_DENIED'];

    const [logs, total] = await Promise.all([
      AuditLog.find({ action: { $in: securityActions } })
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limit)
        .populate('userId', 'name email'),
      AuditLog.countDocuments({ action: { $in: securityActions } }),
    ]);

    return {
      logs,
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit),
      },
    };
  },
};

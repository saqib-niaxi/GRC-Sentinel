import { Request, Response, NextFunction } from 'express';
import mongoose from 'mongoose';
import { createError } from './errorHandler.middleware.js';
import { auditService } from '../services/audit.service.js';
import { RiskRecord } from '../models/RiskRecord.js';
import type { UserRole } from '@grc-sentinel/shared';

// Permission matrix
const permissions: Record<string, Record<string, UserRole[]>> = {
  risks: {
    create: ['admin', 'manager', 'analyst'],
    read: ['admin', 'manager', 'analyst', 'viewer'],
    readAll: ['admin', 'manager'],
    update: ['admin', 'manager', 'analyst'],
    delete: ['admin', 'manager'],
    import: ['admin', 'manager', 'analyst'],
    export: ['admin', 'manager', 'analyst', 'viewer'],
  },
  users: {
    read: ['admin'],
    create: ['admin'],
    update: ['admin'],
    delete: ['admin'],
  },
  audit: {
    read: ['admin', 'manager'],
  },
};

// Helper to get client info for audit logging
const getClientInfo = (req: Request) => ({
  ipAddress: req.ip || req.socket.remoteAddress || 'unknown',
  userAgent: req.get('User-Agent') || 'unknown',
});

/**
 * Check if user has required role(s)
 */
export function requireRole(allowedRoles: UserRole[]) {
  return async (
    req: Request,
    _res: Response,
    next: NextFunction
  ): Promise<void> => {
    try {
      const user = req.user;
      if (!user) {
        throw createError('Authentication required', 401);
      }

      if (!allowedRoles.includes(user.role)) {
        // Log permission denied
        await auditService.logAction({
          userId: user._id,
          action: 'PERMISSION_DENIED',
          resource: req.baseUrl + req.path,
          ipAddress: getClientInfo(req).ipAddress,
          userAgent: getClientInfo(req).userAgent,
          changes: {
            requiredRoles: allowedRoles,
            userRole: user.role,
            method: req.method,
          },
        });

        throw createError(
          'You do not have permission to perform this action',
          403
        );
      }

      next();
    } catch (error) {
      next(error);
    }
  };
}

/**
 * Check if user has permission for a specific action on a resource
 */
export function requirePermission(resource: string, action: string) {
  return async (
    req: Request,
    res: Response,
    next: NextFunction
  ): Promise<void> => {
    const allowedRoles = permissions[resource]?.[action];
    if (!allowedRoles) {
      return next(createError('Unknown permission', 500));
    }

    return requireRole(allowedRoles)(req, res, next);
  };
}

/**
 * Check resource ownership for analyst/viewer roles
 * Admins and managers can access all resources
 * Analysts can only access/modify their own resources
 * Viewers can only read their own resources
 */
export async function checkResourceOwnership(
  req: Request,
  _res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const user = req.user;
    if (!user) {
      throw createError('Authentication required', 401);
    }

    // Admins and managers can access all resources
    if (user.role === 'admin' || user.role === 'manager') {
      return next();
    }

    const resourceId = req.params.id;
    if (!resourceId || !mongoose.isValidObjectId(resourceId)) {
      throw createError('Invalid resource ID', 400);
    }

    // For analysts and viewers, check ownership
    const risk = await RiskRecord.findById(resourceId);
    if (!risk) {
      throw createError('Resource not found', 404);
    }

    if (risk.userId.toString() !== user._id.toString()) {
      // Log permission denied
      await auditService.logAction({
        userId: user._id,
        action: 'PERMISSION_DENIED',
        resource: 'RiskRecord',
        resourceId: risk._id,
        ipAddress: getClientInfo(req).ipAddress,
        userAgent: getClientInfo(req).userAgent,
        changes: {
          reason: 'Not resource owner',
          resourceOwner: risk.userId.toString(),
        },
      });

      throw createError('You can only access your own resources', 403);
    }

    // For viewers, only allow read operations
    if (user.role === 'viewer' && req.method !== 'GET') {
      await auditService.logAction({
        userId: user._id,
        action: 'PERMISSION_DENIED',
        resource: 'RiskRecord',
        resourceId: risk._id,
        ipAddress: getClientInfo(req).ipAddress,
        userAgent: getClientInfo(req).userAgent,
        changes: {
          reason: 'Viewers cannot modify resources',
          method: req.method,
        },
      });

      throw createError('Viewers cannot modify resources', 403);
    }

    next();
  } catch (error) {
    next(error);
  }
}

/**
 * Check if user can perform action on risk
 */
export function canPerformAction(
  userRole: UserRole,
  action: 'create' | 'read' | 'update' | 'delete',
  isOwner: boolean
): boolean {
  switch (userRole) {
    case 'admin':
    case 'manager':
      return true;
    case 'analyst':
      if (action === 'delete') return false;
      if (action === 'create') return true;
      return isOwner; // Can only read/update own resources
    case 'viewer':
      return action === 'read' && isOwner;
    default:
      return false;
  }
}

import { Request, Response, NextFunction } from 'express';
import mongoose from 'mongoose';
import { User } from '../models/User.js';
import { createError } from '../middleware/errorHandler.middleware.js';
import { auditService } from '../services/audit.service.js';
import type { UserRole } from '@grc-sentinel/shared';

// Helper to get client info
const getClientInfo = (req: Request) => ({
  ipAddress: req.ip || req.socket.remoteAddress || 'unknown',
  userAgent: req.get('User-Agent') || 'unknown',
});

export const userController = {
  /**
   * GET /api/users
   * List all users (admin only)
   */
  async getAllUsers(req: Request, res: Response, next: NextFunction) {
    try {
      const page = parseInt(req.query.page as string) || 1;
      const limit = Math.min(parseInt(req.query.limit as string) || 20, 100);
      const skip = (page - 1) * limit;

      const [users, total] = await Promise.all([
        User.find()
          .select('-passwordHash')
          .sort({ createdAt: -1 })
          .skip(skip)
          .limit(limit),
        User.countDocuments(),
      ]);

      res.set('X-Total-Count', total.toString());
      res.set('X-Total-Pages', Math.ceil(total / limit).toString());

      res.json({
        success: true,
        data: users.map((u) => u.toResponse()),
        pagination: {
          page,
          limit,
          total,
          totalPages: Math.ceil(total / limit),
        },
      });
    } catch (error) {
      next(error);
    }
  },

  /**
   * GET /api/users/:id
   * Get user by ID (admin only)
   */
  async getUserById(req: Request, res: Response, next: NextFunction) {
    try {
      if (!mongoose.isValidObjectId(req.params.id)) {
        return next(createError('Invalid user ID', 400));
      }

      const user = await User.findById(req.params.id);
      if (!user) {
        return next(createError('User not found', 404));
      }

      res.json({
        success: true,
        data: user.toResponse(),
      });
    } catch (error) {
      next(error);
    }
  },

  /**
   * PUT /api/users/:id
   * Update user (admin only)
   */
  async updateUser(req: Request, res: Response, next: NextFunction) {
    try {
      const adminUser = req.user!;
      const clientInfo = getClientInfo(req);

      if (!mongoose.isValidObjectId(req.params.id)) {
        return next(createError('Invalid user ID', 400));
      }

      const { name, email, isActive } = req.body;

      const user = await User.findById(req.params.id);
      if (!user) {
        return next(createError('User not found', 404));
      }

      // Check if email is being changed to one that already exists
      if (email && email !== user.email) {
        const existingUser = await User.findByEmail(email);
        if (existingUser) {
          return next(createError('Email already in use', 409));
        }
      }

      const updates: Record<string, unknown> = {};
      if (name !== undefined) {
        user.name = name;
        updates.name = name;
      }
      if (email !== undefined) {
        user.email = email;
        updates.email = email;
      }
      if (isActive !== undefined) {
        user.isActive = isActive;
        updates.isActive = isActive;
      }

      await user.save();

      // Audit log
      await auditService.logAction({
        userId: adminUser._id,
        action: 'UPDATE',
        resource: 'User',
        resourceId: user._id,
        changes: updates,
        ipAddress: clientInfo.ipAddress,
        userAgent: clientInfo.userAgent,
      });

      res.json({
        success: true,
        data: user.toResponse(),
        message: 'User updated successfully',
      });
    } catch (error) {
      next(error);
    }
  },

  /**
   * DELETE /api/users/:id
   * Delete user (admin only)
   */
  async deleteUser(req: Request, res: Response, next: NextFunction) {
    try {
      const adminUser = req.user!;
      const clientInfo = getClientInfo(req);

      if (!mongoose.isValidObjectId(req.params.id)) {
        return next(createError('Invalid user ID', 400));
      }

      // Prevent self-deletion
      if (req.params.id === adminUser._id.toString()) {
        return next(createError('Cannot delete your own account', 400));
      }

      const user = await User.findByIdAndDelete(req.params.id);
      if (!user) {
        return next(createError('User not found', 404));
      }

      // Audit log
      await auditService.logAction({
        userId: adminUser._id,
        action: 'DELETE',
        resource: 'User',
        resourceId: user._id,
        changes: { deletedEmail: user.email },
        ipAddress: clientInfo.ipAddress,
        userAgent: clientInfo.userAgent,
      });

      res.json({
        success: true,
        message: 'User deleted successfully',
      });
    } catch (error) {
      next(error);
    }
  },

  /**
   * PUT /api/users/:id/role
   * Update user role (admin only)
   */
  async updateUserRole(req: Request, res: Response, next: NextFunction) {
    try {
      const adminUser = req.user!;
      const clientInfo = getClientInfo(req);

      if (!mongoose.isValidObjectId(req.params.id)) {
        return next(createError('Invalid user ID', 400));
      }

      const { role } = req.body;
      const validRoles: UserRole[] = ['admin', 'manager', 'analyst', 'viewer'];

      if (!role || !validRoles.includes(role)) {
        return next(
          createError(
            `Invalid role. Must be one of: ${validRoles.join(', ')}`,
            400
          )
        );
      }

      // Prevent changing own role
      if (req.params.id === adminUser._id.toString()) {
        return next(createError('Cannot change your own role', 400));
      }

      const user = await User.findById(req.params.id);
      if (!user) {
        return next(createError('User not found', 404));
      }

      const previousRole = user.role;
      user.role = role;
      await user.save();

      // Audit log
      await auditService.logAction({
        userId: adminUser._id,
        action: 'UPDATE',
        resource: 'User',
        resourceId: user._id,
        changes: { role: { from: previousRole, to: role } },
        ipAddress: clientInfo.ipAddress,
        userAgent: clientInfo.userAgent,
      });

      res.json({
        success: true,
        data: user.toResponse(),
        message: `User role changed from ${previousRole} to ${role}`,
      });
    } catch (error) {
      next(error);
    }
  },
};

import { Request, Response, NextFunction } from 'express';
import { tokenService } from '../services/token.service.js';
import { User, type IUserDocument } from '../models/User.js';
import { createError } from './errorHandler.middleware.js';

// Extend Express Request type to include user
declare global {
  namespace Express {
    interface Request {
      user?: IUserDocument;
      tokenPayload?: {
        userId: string;
        email: string;
        role: string;
      };
    }
  }
}

/**
 * Authentication middleware
 * Verifies JWT access token and attaches user to request
 */
export async function authMiddleware(
  req: Request,
  _res: Response,
  next: NextFunction
): Promise<void> {
  try {
    // Get token from Authorization header
    const authHeader = req.headers.authorization;
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      throw createError('No access token provided', 401);
    }

    const token = authHeader.split(' ')[1];
    if (!token) {
      throw createError('No access token provided', 401);
    }

    // Verify token
    const payload = tokenService.verifyAccessToken(token);
    if (!payload) {
      throw createError('Invalid or expired access token', 401);
    }

    // Get user from database
    const user = await User.findById(payload.userId);
    if (!user) {
      throw createError('User not found', 401);
    }

    if (!user.isActive) {
      throw createError('User account is deactivated', 403);
    }

    // Attach user and token payload to request
    req.user = user;
    req.tokenPayload = payload;

    next();
  } catch (error) {
    next(error);
  }
}

/**
 * Optional authentication middleware
 * Attaches user if token is valid, but doesn't require it
 */
export async function optionalAuthMiddleware(
  req: Request,
  _res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const authHeader = req.headers.authorization;
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return next();
    }

    const token = authHeader.split(' ')[1];
    if (!token) {
      return next();
    }

    const payload = tokenService.verifyAccessToken(token);
    if (!payload) {
      return next();
    }

    const user = await User.findById(payload.userId);
    if (user && user.isActive) {
      req.user = user;
      req.tokenPayload = payload;
    }

    next();
  } catch {
    // Silently continue without auth for optional middleware
    next();
  }
}

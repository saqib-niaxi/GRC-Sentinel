import { Request, Response, NextFunction } from 'express';
import { authService } from '../services/auth.service.js';
import { createError } from '../middleware/errorHandler.middleware.js';
import { config } from '../config/env.js';
import { parseMs } from '../utils/helpers.js';

// Helper to get client info
const getClientInfo = (req: Request) => ({
  ipAddress: req.ip || req.socket.remoteAddress || 'unknown',
  userAgent: req.get('User-Agent') || 'unknown',
});

// Cookie options for refresh token
const getRefreshCookieOptions = () => ({
  httpOnly: true,
  secure: config.nodeEnv === 'production',
  sameSite: 'strict' as const,
  maxAge: parseMs(config.jwt.refreshExpiry),
  path: '/api/auth',
});

export const authController = {
  /**
   * POST /api/auth/register
   * Register a new user account
   */
  async register(req: Request, res: Response, next: NextFunction) {
    try {
      const { email, password, name } = req.body;
      const clientInfo = getClientInfo(req);

      const user = await authService.register(
        { email, password, name },
        clientInfo
      );

      res.status(201).json({
        success: true,
        data: {
          user: user.toResponse(),
        },
        message: 'Registration successful. Please login.',
      });
    } catch (error) {
      if (error instanceof Error) {
        if (error.message === 'Email already registered') {
          return next(createError(error.message, 409));
        }
      }
      next(error);
    }
  },

  /**
   * POST /api/auth/login
   * Login and get access & refresh tokens
   */
  async login(req: Request, res: Response, next: NextFunction) {
    try {
      const { email, password } = req.body;
      const clientInfo = getClientInfo(req);

      const { user, accessToken, refreshToken } = await authService.login(
        email,
        password,
        clientInfo
      );

      // Set refresh token in HTTP-only cookie
      res.cookie('refreshToken', refreshToken, getRefreshCookieOptions());

      res.json({
        success: true,
        data: {
          user: user.toResponse(),
          tokens: {
            accessToken,
            refreshToken, // Also include in body for non-cookie clients
          },
        },
      });
    } catch (error) {
      if (error instanceof Error) {
        if (error.message === 'Invalid credentials') {
          return next(createError(error.message, 401));
        }
      }
      next(error);
    }
  },

  /**
   * POST /api/auth/refresh
   * Refresh access token using refresh token
   */
  async refresh(req: Request, res: Response, next: NextFunction) {
    try {
      // Get refresh token from cookie or body
      const refreshToken =
        req.cookies?.refreshToken || req.body?.refreshToken;

      if (!refreshToken) {
        return next(createError('Refresh token required', 401));
      }

      const clientInfo = getClientInfo(req);
      const { accessToken, refreshToken: newRefreshToken } =
        await authService.refresh(refreshToken, clientInfo);

      // Set new refresh token in cookie
      res.cookie('refreshToken', newRefreshToken, getRefreshCookieOptions());

      res.json({
        success: true,
        data: {
          tokens: {
            accessToken,
            refreshToken: newRefreshToken,
          },
        },
      });
    } catch (error) {
      if (error instanceof Error) {
        if (
          error.message === 'Invalid or expired refresh token' ||
          error.message === 'User not found or inactive' ||
          error.message === 'Token rotation failed'
        ) {
          // Clear invalid cookie
          res.clearCookie('refreshToken', { path: '/api/auth' });
          return next(createError(error.message, 401));
        }
      }
      next(error);
    }
  },

  /**
   * POST /api/auth/logout
   * Invalidate refresh token and logout
   */
  async logout(req: Request, res: Response, next: NextFunction) {
    try {
      const refreshToken =
        req.cookies?.refreshToken || req.body?.refreshToken;
      const userId = req.user!._id;
      const clientInfo = getClientInfo(req);

      if (refreshToken) {
        await authService.logout(refreshToken, userId, clientInfo);
      }

      // Clear refresh token cookie
      res.clearCookie('refreshToken', { path: '/api/auth' });

      res.json({
        success: true,
        message: 'Logged out successfully',
      });
    } catch (error) {
      next(error);
    }
  },

  /**
   * GET /api/auth/me
   * Get current authenticated user
   */
  async getCurrentUser(req: Request, res: Response, next: NextFunction) {
    try {
      const user = req.user;
      if (!user) {
        return next(createError('Not authenticated', 401));
      }

      res.json({
        success: true,
        data: {
          user: user.toResponse(),
        },
      });
    } catch (error) {
      next(error);
    }
  },
};

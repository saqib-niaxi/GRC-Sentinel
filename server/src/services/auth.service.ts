import mongoose from 'mongoose';
import { User, type IUserDocument } from '../models/User.js';
import { tokenService } from './token.service.js';
import { auditService } from './audit.service.js';
import type { UserRole } from '@grc-sentinel/shared';

interface RegisterData {
  email: string;
  password: string;
  name: string;
  role?: UserRole;
}

interface LoginResult {
  user: IUserDocument;
  accessToken: string;
  refreshToken: string;
}

interface RefreshResult {
  accessToken: string;
  refreshToken: string;
}

export const authService = {
  /**
   * Register a new user
   */
  async register(
    data: RegisterData,
    requestInfo: { ipAddress: string; userAgent: string }
  ): Promise<IUserDocument> {
    const existingUser = await User.findByEmail(data.email);
    if (existingUser) {
      throw new Error('Email already registered');
    }

    const user = await User.create({
      email: data.email.toLowerCase(),
      passwordHash: data.password,
      name: data.name,
      role: data.role || 'analyst',
    });

    // Log registration
    await auditService.logAction({
      userId: user._id,
      action: 'CREATE',
      resource: 'User',
      resourceId: user._id,
      ipAddress: requestInfo.ipAddress,
      userAgent: requestInfo.userAgent,
    });

    return user;
  },

  /**
   * Login user and return tokens
   */
  async login(
    email: string,
    password: string,
    requestInfo: { ipAddress: string; userAgent: string }
  ): Promise<LoginResult> {
    const user = await User.findByEmail(email);

    if (!user || !user.isActive) {
      // Log failed attempt
      await auditService.logAction({
        action: 'LOGIN_FAILED',
        resource: 'Auth',
        ipAddress: requestInfo.ipAddress,
        userAgent: requestInfo.userAgent,
        changes: { email, reason: 'User not found or inactive' },
      });
      throw new Error('Invalid credentials');
    }

    const isValidPassword = await user.comparePassword(password);
    if (!isValidPassword) {
      // Log failed attempt
      await auditService.logAction({
        userId: user._id,
        action: 'LOGIN_FAILED',
        resource: 'Auth',
        ipAddress: requestInfo.ipAddress,
        userAgent: requestInfo.userAgent,
        changes: { reason: 'Invalid password' },
      });
      throw new Error('Invalid credentials');
    }

    // Update last login
    user.lastLogin = new Date();
    await user.save();

    // Generate tokens
    const accessToken = tokenService.generateAccessToken({
      userId: user._id.toString(),
      email: user.email,
      role: user.role,
    });
    const refreshToken = await tokenService.generateRefreshToken(user._id);

    // Log successful login
    await auditService.logAction({
      userId: user._id,
      action: 'LOGIN',
      resource: 'Auth',
      ipAddress: requestInfo.ipAddress,
      userAgent: requestInfo.userAgent,
    });

    return { user, accessToken, refreshToken };
  },

  /**
   * Refresh access token using refresh token
   */
  async refresh(
    refreshToken: string,
    requestInfo: { ipAddress: string; userAgent: string }
  ): Promise<RefreshResult> {
    const tokenData = await tokenService.verifyRefreshToken(refreshToken);
    if (!tokenData) {
      throw new Error('Invalid or expired refresh token');
    }

    const user = await User.findById(tokenData.userId);
    if (!user || !user.isActive) {
      // Invalidate all tokens if user is inactive
      await tokenService.invalidateAllUserTokens(tokenData.userId);
      throw new Error('User not found or inactive');
    }

    // Rotate refresh token (security best practice)
    const newRefreshToken = await tokenService.rotateRefreshToken(
      refreshToken,
      user._id
    );
    if (!newRefreshToken) {
      throw new Error('Token rotation failed');
    }

    // Generate new access token
    const newAccessToken = tokenService.generateAccessToken({
      userId: user._id.toString(),
      email: user.email,
      role: user.role,
    });

    return {
      accessToken: newAccessToken,
      refreshToken: newRefreshToken,
    };
  },

  /**
   * Logout user (invalidate refresh token)
   */
  async logout(
    refreshToken: string,
    userId: mongoose.Types.ObjectId,
    requestInfo: { ipAddress: string; userAgent: string }
  ): Promise<void> {
    await tokenService.invalidateRefreshToken(refreshToken);

    // Log logout
    await auditService.logAction({
      userId,
      action: 'LOGOUT',
      resource: 'Auth',
      ipAddress: requestInfo.ipAddress,
      userAgent: requestInfo.userAgent,
    });
  },

  /**
   * Get user by ID
   */
  async getUserById(userId: string): Promise<IUserDocument | null> {
    if (!mongoose.isValidObjectId(userId)) {
      return null;
    }
    return User.findById(userId);
  },
};

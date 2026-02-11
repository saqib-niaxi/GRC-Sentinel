import jwt from 'jsonwebtoken';
import crypto from 'crypto';
import mongoose from 'mongoose';
import { config } from '../config/env.js';
import { RefreshToken } from '../models/RefreshToken.js';
import { parseMs } from '../utils/helpers.js';
import type { TokenPayload } from '@grc-sentinel/shared';

export const tokenService = {
  /**
   * Generate JWT access token
   */
  generateAccessToken(payload: Omit<TokenPayload, 'iat' | 'exp'>): string {
    return jwt.sign(payload, config.jwt.secret, {
      expiresIn: config.jwt.accessExpiry,
    });
  },

  /**
   * Generate a secure refresh token and store it in DB
   */
  async generateRefreshToken(userId: mongoose.Types.ObjectId): Promise<string> {
    const token = crypto.randomBytes(64).toString('hex');
    const expiresAt = new Date(Date.now() + parseMs(config.jwt.refreshExpiry));

    await RefreshToken.create({
      token,
      userId,
      expiresAt,
    });

    return token;
  },

  /**
   * Verify JWT access token
   */
  verifyAccessToken(token: string): TokenPayload | null {
    try {
      return jwt.verify(token, config.jwt.secret) as TokenPayload;
    } catch {
      return null;
    }
  },

  /**
   * Verify refresh token and return associated data
   */
  async verifyRefreshToken(
    token: string
  ): Promise<{ userId: mongoose.Types.ObjectId } | null> {
    const refreshToken = await RefreshToken.findByToken(token);
    if (!refreshToken) {
      return null;
    }
    return { userId: refreshToken.userId };
  },

  /**
   * Rotate refresh token (delete old, create new)
   * This implements refresh token rotation for security
   */
  async rotateRefreshToken(
    oldToken: string,
    userId: mongoose.Types.ObjectId
  ): Promise<string | null> {
    // Delete old token
    const deleted = await RefreshToken.deleteOne({ token: oldToken });
    if (deleted.deletedCount === 0) {
      return null;
    }

    // Generate new token
    return this.generateRefreshToken(userId);
  },

  /**
   * Invalidate a specific refresh token
   */
  async invalidateRefreshToken(token: string): Promise<boolean> {
    const result = await RefreshToken.deleteOne({ token });
    return result.deletedCount > 0;
  },

  /**
   * Invalidate all refresh tokens for a user (logout from all devices)
   */
  async invalidateAllUserTokens(
    userId: mongoose.Types.ObjectId
  ): Promise<void> {
    await RefreshToken.removeForUser(userId);
  },

  /**
   * Clean up expired tokens (can be run periodically)
   */
  async cleanupExpiredTokens(): Promise<void> {
    await RefreshToken.removeExpired();
  },
};

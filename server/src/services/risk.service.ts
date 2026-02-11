import mongoose from 'mongoose';
import { RiskRecord, type IRiskRecordDocument } from '../models/RiskRecord.js';
import { auditService } from './audit.service.js';
import { calculateRiskScore, determineRiskLevel } from '../utils/helpers.js';
import type { IRiskRecordCreate, IRiskRecordUpdate, IAsset } from '@grc-sentinel/shared';

interface QueryOptions {
  page?: number;
  limit?: number;
  sort?: string;
  search?: string;
  riskLevel?: 'Low' | 'Medium' | 'High';
  owner?: string;
}

interface RequestInfo {
  ipAddress: string;
  userAgent: string;
}

export const riskService = {
  /**
   * Get all risks with pagination and filtering
   */
  async getAllRisks(
    userId: mongoose.Types.ObjectId,
    userRole: string,
    options: QueryOptions = {}
  ) {
    const {
      page = 1,
      limit = 20,
      sort = '-updatedAt',
      search,
      riskLevel,
      owner,
    } = options;

    const skip = (page - 1) * limit;

    // Build query
    const query: Record<string, unknown> = {};

    // Analysts and viewers can only see their own risks
    if (userRole === 'analyst' || userRole === 'viewer') {
      query.userId = userId;
    }

    // Text search
    if (search) {
      query.$text = { $search: search };
    }

    // Filter by owner
    if (owner) {
      query.owner = { $regex: owner, $options: 'i' };
    }

    // Filter by risk level (in any threat)
    if (riskLevel) {
      query['assets.threats.analysis.riskLevel'] = riskLevel;
    }

    // Parse sort field
    const sortObj: Record<string, 1 | -1> = {};
    if (sort.startsWith('-')) {
      sortObj[sort.slice(1)] = -1;
    } else {
      sortObj[sort] = 1;
    }

    const [risks, total] = await Promise.all([
      RiskRecord.find(query).sort(sortObj).skip(skip).limit(limit),
      RiskRecord.countDocuments(query),
    ]);

    return {
      risks: risks.map((r) => r.toResponse()),
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit),
      },
    };
  },

  /**
   * Get risk by ID
   */
  async getRiskById(riskId: string): Promise<IRiskRecordDocument | null> {
    if (!mongoose.isValidObjectId(riskId)) {
      return null;
    }
    return RiskRecord.findById(riskId);
  },

  /**
   * Create a new risk record
   */
  async createRisk(
    userId: mongoose.Types.ObjectId,
    data: IRiskRecordCreate,
    requestInfo: RequestInfo
  ): Promise<IRiskRecordDocument> {
    // Calculate risk scores for all threats
    const processedAssets = this.processAssets(data.assets);

    const risk = await RiskRecord.create({
      riskId: data.riskId,
      userId,
      owner: data.owner,
      assets: processedAssets,
    });

    // Audit log
    await auditService.logAction({
      userId,
      action: 'CREATE',
      resource: 'RiskRecord',
      resourceId: risk._id,
      ipAddress: requestInfo.ipAddress,
      userAgent: requestInfo.userAgent,
    });

    return risk;
  },

  /**
   * Update a risk record
   */
  async updateRisk(
    riskId: string,
    userId: mongoose.Types.ObjectId,
    data: IRiskRecordUpdate,
    requestInfo: RequestInfo
  ): Promise<IRiskRecordDocument | null> {
    if (!mongoose.isValidObjectId(riskId)) {
      return null;
    }

    const updateData: Partial<IRiskRecordUpdate> = {};

    if (data.riskId !== undefined) updateData.riskId = data.riskId;
    if (data.owner !== undefined) updateData.owner = data.owner;
    if (data.assets !== undefined) {
      updateData.assets = this.processAssets(data.assets);
    }

    const risk = await RiskRecord.findByIdAndUpdate(
      riskId,
      { $set: updateData },
      { new: true, runValidators: true }
    );

    if (risk) {
      // Audit log
      await auditService.logAction({
        userId,
        action: 'UPDATE',
        resource: 'RiskRecord',
        resourceId: risk._id,
        changes: updateData,
        ipAddress: requestInfo.ipAddress,
        userAgent: requestInfo.userAgent,
      });
    }

    return risk;
  },

  /**
   * Delete a risk record
   */
  async deleteRisk(
    riskId: string,
    userId: mongoose.Types.ObjectId,
    requestInfo: RequestInfo
  ): Promise<boolean> {
    if (!mongoose.isValidObjectId(riskId)) {
      return false;
    }

    const risk = await RiskRecord.findByIdAndDelete(riskId);

    if (risk) {
      // Audit log
      await auditService.logAction({
        userId,
        action: 'DELETE',
        resource: 'RiskRecord',
        resourceId: new mongoose.Types.ObjectId(riskId),
        changes: { deletedRiskId: risk.riskId },
        ipAddress: requestInfo.ipAddress,
        userAgent: requestInfo.userAgent,
      });
      return true;
    }

    return false;
  },

  /**
   * Import multiple risk records
   */
  async importRisks(
    userId: mongoose.Types.ObjectId,
    records: IRiskRecordCreate[],
    requestInfo: RequestInfo
  ): Promise<{ imported: number; failed: number }> {
    let imported = 0;
    let failed = 0;

    for (const record of records) {
      try {
        await this.createRisk(userId, record, requestInfo);
        imported++;
      } catch {
        failed++;
      }
    }

    return { imported, failed };
  },

  /**
   * Export risks for a user
   */
  async exportRisks(
    userId: mongoose.Types.ObjectId,
    userRole: string,
    requestInfo: RequestInfo
  ) {
    const query: Record<string, unknown> = {};

    // Analysts and viewers can only export their own risks
    if (userRole === 'analyst' || userRole === 'viewer') {
      query.userId = userId;
    }

    const risks = await RiskRecord.find(query).sort({ updatedAt: -1 });

    // Audit log
    await auditService.logAction({
      userId,
      action: 'EXPORT',
      resource: 'RiskRecord',
      changes: { count: risks.length },
      ipAddress: requestInfo.ipAddress,
      userAgent: requestInfo.userAgent,
    });

    return risks.map((r) => r.toResponse());
  },

  /**
   * Process assets to calculate risk scores
   */
  processAssets(assets: IAsset[]): IAsset[] {
    return assets.map((asset) => ({
      ...asset,
      threats: asset.threats.map((threat) => {
        // Calculate analysis risk score
        const analysisScore = calculateRiskScore(
          threat.analysis.assetCriticality,
          threat.analysis.likelihood,
          threat.analysis.impact
        );

        // Calculate review residual risk
        const residualRisk = calculateRiskScore(
          threat.review.assetCriticality,
          threat.review.postLikelihood,
          threat.review.postImpact
        );

        return {
          ...threat,
          analysis: {
            ...threat.analysis,
            riskScore: analysisScore,
            riskLevel: determineRiskLevel(analysisScore),
          },
          review: {
            ...threat.review,
            residualRisk,
            postRiskLevel: determineRiskLevel(residualRisk),
          },
        };
      }),
    }));
  },
};

import mongoose, { Document, Schema, Model } from 'mongoose';
import type {
  RiskLevel,
  TreatmentOption,
  IThreat,
  IAsset,
} from '@grc-sentinel/shared';

export interface IRiskRecordDocument extends Document {
  _id: mongoose.Types.ObjectId;
  riskId: string;
  userId: mongoose.Types.ObjectId;
  owner: string;
  assets: IAsset[];
  createdAt: Date;
  updatedAt: Date;
  toResponse(): {
    id: string;
    riskId: string;
    userId: string;
    owner: string;
    assets: IAsset[];
    createdAt: string;
    updatedAt: string;
  };
}

interface IRiskRecordModel extends Model<IRiskRecordDocument> {
  findByUserId(userId: mongoose.Types.ObjectId): Promise<IRiskRecordDocument[]>;
}

// Threat Analysis sub-schema
const threatAnalysisSchema = new Schema(
  {
    assetCriticality: { type: Number, default: 1, min: 1, max: 27 },
    likelihood: { type: Number, default: 1, min: 1, max: 27 },
    impact: { type: Number, default: 1, min: 1, max: 3 },
    existingControls: { type: String, default: '' },
    riskScore: { type: Number, default: 1 },
    riskLevel: {
      type: String,
      enum: ['Low', 'Medium', 'High'] as RiskLevel[],
      default: 'Low',
    },
  },
  { _id: false }
);

// Threat Treatment sub-schema
const threatTreatmentSchema = new Schema(
  {
    option: {
      type: String,
      enum: ['Accept', 'Mitigate', 'Transfer', 'Avoid', 'Share'] as TreatmentOption[],
      default: 'Accept',
    },
    controlDescription: { type: String, default: '' },
    annexAReference: [{ type: String }],
  },
  { _id: false }
);

// Threat Review sub-schema
const threatReviewSchema = new Schema(
  {
    assetCriticality: { type: Number, default: 1, min: 1, max: 27 },
    postLikelihood: { type: Number, default: 1, min: 1, max: 27 },
    postImpact: { type: Number, default: 1, min: 1, max: 3 },
    residualRisk: { type: Number, default: 1 },
    postRiskLevel: {
      type: String,
      enum: ['Low', 'Medium', 'High'] as RiskLevel[],
      default: 'Low',
    },
  },
  { _id: false }
);

// Threat sub-schema
const threatSchema = new Schema<IThreat>(
  {
    description: { type: String, default: '' },
    vulnerabilities: [{ type: String }],
    assessment: { type: String, default: '' },
    owner: { type: String, default: '' },
    analysis: { type: threatAnalysisSchema, default: () => ({}) },
    treatment: { type: threatTreatmentSchema, default: () => ({}) },
    review: { type: threatReviewSchema, default: () => ({}) },
  },
  { _id: true }
);

// Asset sub-schema
const assetSchema = new Schema<IAsset>(
  {
    name: { type: String, required: true },
    threats: [threatSchema],
  },
  { _id: true }
);

// Main Risk Record schema
const riskRecordSchema = new Schema<IRiskRecordDocument>(
  {
    riskId: {
      type: String,
      required: [true, 'Risk ID is required'],
      index: true,
    },
    userId: {
      type: Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    owner: {
      type: String,
      default: '',
    },
    assets: [assetSchema],
  },
  {
    timestamps: true,
  }
);

// Indexes for common queries
riskRecordSchema.index({ userId: 1, riskId: 1 });
riskRecordSchema.index({ userId: 1, createdAt: -1 });
riskRecordSchema.index({ 'assets.threats.analysis.riskLevel': 1 });
riskRecordSchema.index({ owner: 1 });

// Text index for search
riskRecordSchema.index(
  {
    riskId: 'text',
    owner: 'text',
    'assets.name': 'text',
    'assets.threats.description': 'text',
  },
  {
    weights: {
      riskId: 10,
      owner: 5,
      'assets.name': 3,
      'assets.threats.description': 1,
    },
  }
);

// Convert to response object
riskRecordSchema.methods.toResponse = function () {
  return {
    id: this._id.toString(),
    riskId: this.riskId,
    userId: this.userId.toString(),
    owner: this.owner,
    assets: this.assets,
    createdAt: this.createdAt.toISOString(),
    updatedAt: this.updatedAt.toISOString(),
  };
};

// Static method to find by user ID
riskRecordSchema.statics.findByUserId = function (
  userId: mongoose.Types.ObjectId
) {
  return this.find({ userId }).sort({ updatedAt: -1 });
};

export const RiskRecord = mongoose.model<IRiskRecordDocument, IRiskRecordModel>(
  'RiskRecord',
  riskRecordSchema
);

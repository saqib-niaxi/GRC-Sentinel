import mongoose, { Document, Schema, Model } from 'mongoose';

export type AuditAction =
  | 'CREATE'
  | 'UPDATE'
  | 'DELETE'
  | 'LOGIN'
  | 'LOGOUT'
  | 'LOGIN_FAILED'
  | 'PERMISSION_DENIED'
  | 'EXPORT';

export interface IAuditLogDocument extends Document {
  _id: mongoose.Types.ObjectId;
  userId?: mongoose.Types.ObjectId;
  action: AuditAction;
  resource: string;
  resourceId?: mongoose.Types.ObjectId;
  changes?: Record<string, unknown>;
  ipAddress: string;
  userAgent: string;
  createdAt: Date;
}

interface IAuditLogModel extends Model<IAuditLogDocument> {
  log(data: {
    userId?: mongoose.Types.ObjectId;
    action: AuditAction;
    resource: string;
    resourceId?: mongoose.Types.ObjectId;
    changes?: Record<string, unknown>;
    ipAddress: string;
    userAgent: string;
  }): Promise<IAuditLogDocument>;
  findByUser(
    userId: mongoose.Types.ObjectId,
    options?: { limit?: number; skip?: number }
  ): Promise<IAuditLogDocument[]>;
  findByResource(
    resource: string,
    resourceId?: mongoose.Types.ObjectId
  ): Promise<IAuditLogDocument[]>;
}

const auditLogSchema = new Schema<IAuditLogDocument>(
  {
    userId: {
      type: Schema.Types.ObjectId,
      ref: 'User',
      index: true,
    },
    action: {
      type: String,
      enum: [
        'CREATE',
        'UPDATE',
        'DELETE',
        'LOGIN',
        'LOGOUT',
        'LOGIN_FAILED',
        'PERMISSION_DENIED',
        'EXPORT',
      ] as AuditAction[],
      required: true,
      index: true,
    },
    resource: {
      type: String,
      required: true,
      index: true,
    },
    resourceId: {
      type: Schema.Types.ObjectId,
      index: true,
    },
    changes: {
      type: Schema.Types.Mixed,
    },
    ipAddress: {
      type: String,
      required: true,
    },
    userAgent: {
      type: String,
      required: true,
    },
  },
  {
    timestamps: { createdAt: true, updatedAt: false },
  }
);

// Indexes for common queries
auditLogSchema.index({ createdAt: -1 });
auditLogSchema.index({ userId: 1, createdAt: -1 });
auditLogSchema.index({ resource: 1, resourceId: 1 });
auditLogSchema.index({ action: 1, createdAt: -1 });

// TTL index to automatically delete old logs (90 days retention)
auditLogSchema.index(
  { createdAt: 1 },
  { expireAfterSeconds: 90 * 24 * 60 * 60 }
);

// Static method to create audit log entry
auditLogSchema.statics.log = async function (data: {
  userId?: mongoose.Types.ObjectId;
  action: AuditAction;
  resource: string;
  resourceId?: mongoose.Types.ObjectId;
  changes?: Record<string, unknown>;
  ipAddress: string;
  userAgent: string;
}) {
  return this.create(data);
};

// Static method to find logs by user
auditLogSchema.statics.findByUser = function (
  userId: mongoose.Types.ObjectId,
  options: { limit?: number; skip?: number } = {}
) {
  const { limit = 100, skip = 0 } = options;
  return this.find({ userId })
    .sort({ createdAt: -1 })
    .skip(skip)
    .limit(limit)
    .populate('userId', 'name email');
};

// Static method to find logs by resource
auditLogSchema.statics.findByResource = function (
  resource: string,
  resourceId?: mongoose.Types.ObjectId
) {
  const query: Record<string, unknown> = { resource };
  if (resourceId) {
    query.resourceId = resourceId;
  }
  return this.find(query)
    .sort({ createdAt: -1 })
    .limit(100)
    .populate('userId', 'name email');
};

export const AuditLog = mongoose.model<IAuditLogDocument, IAuditLogModel>(
  'AuditLog',
  auditLogSchema
);

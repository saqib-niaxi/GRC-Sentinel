import mongoose, { Document, Schema, Model } from 'mongoose';

export interface IRefreshTokenDocument extends Document {
  _id: mongoose.Types.ObjectId;
  token: string;
  userId: mongoose.Types.ObjectId;
  expiresAt: Date;
  createdAt: Date;
}

interface IRefreshTokenModel extends Model<IRefreshTokenDocument> {
  findByToken(token: string): Promise<IRefreshTokenDocument | null>;
  removeExpired(): Promise<void>;
  removeForUser(userId: mongoose.Types.ObjectId): Promise<void>;
}

const refreshTokenSchema = new Schema<IRefreshTokenDocument>(
  {
    token: {
      type: String,
      required: true,
      unique: true,
      index: true,
    },
    userId: {
      type: Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    expiresAt: {
      type: Date,
      required: true,
      index: true,
    },
  },
  {
    timestamps: { createdAt: true, updatedAt: false },
  }
);

// Compound index for token lookup with expiry check
refreshTokenSchema.index({ token: 1, expiresAt: 1 });

// TTL index to automatically delete expired tokens
refreshTokenSchema.index({ expiresAt: 1 }, { expireAfterSeconds: 0 });

// Static method to find by token (only if not expired)
refreshTokenSchema.statics.findByToken = function (token: string) {
  return this.findOne({
    token,
    expiresAt: { $gt: new Date() },
  });
};

// Static method to remove expired tokens
refreshTokenSchema.statics.removeExpired = async function () {
  await this.deleteMany({
    expiresAt: { $lt: new Date() },
  });
};

// Static method to remove all tokens for a user (logout from all devices)
refreshTokenSchema.statics.removeForUser = async function (
  userId: mongoose.Types.ObjectId
) {
  await this.deleteMany({ userId });
};

export const RefreshToken = mongoose.model<
  IRefreshTokenDocument,
  IRefreshTokenModel
>('RefreshToken', refreshTokenSchema);

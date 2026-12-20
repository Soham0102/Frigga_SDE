import mongoose from 'mongoose';

/**
 * One document per user and month, holding every category limit. Keeping the limits
 * together lets a transfer between two categories be a single atomic update, without
 * needing a multi-document transaction (and therefore a replica set).
 */
const budgetSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    month: { type: String, required: true },
    allocations: [
      {
        _id: false,
        category: { type: mongoose.Schema.Types.ObjectId, ref: 'Category', required: true },
        limit: { type: Number, required: true, min: 0, validate: Number.isInteger },
      },
    ],
  },
  { timestamps: true },
);

budgetSchema.index({ user: 1, month: 1 }, { unique: true });

export const Budget = mongoose.model('Budget', budgetSchema);

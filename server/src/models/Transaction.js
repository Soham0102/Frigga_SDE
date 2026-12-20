import mongoose from 'mongoose';
import { formatDay } from '../utils/dates.js';

const transactionSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    category: { type: mongoose.Schema.Types.ObjectId, ref: 'Category', required: true },
    // Copied from the category so totals can be computed without a join.
    type: { type: String, enum: ['income', 'expense'], required: true },
    description: { type: String, required: true, trim: true, maxlength: 120 },
    // Integer minor units (paise, cents). Floats would drift: 0.1 + 0.2 !== 0.3.
    amount: { type: Number, required: true, min: 1, validate: Number.isInteger },
    date: { type: Date, required: true },
    status: { type: String, enum: ['completed', 'pending'], default: 'completed' },
    note: { type: String, trim: true, maxlength: 300, default: '' },
  },
  { timestamps: true },
);

transactionSchema.index({ user: 1, date: -1 });
transactionSchema.index({ user: 1, category: 1, date: -1 });

/** Expects `category` to be populated. */
transactionSchema.methods.toPublic = function toPublic() {
  return {
    id: this.id,
    type: this.type,
    description: this.description,
    amount: this.amount,
    date: formatDay(this.date),
    status: this.status,
    note: this.note,
    category: { id: this.category.id, name: this.category.name, color: this.category.color },
  };
};

export const Transaction = mongoose.model('Transaction', transactionSchema);

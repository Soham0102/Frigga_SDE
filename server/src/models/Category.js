import mongoose from 'mongoose';
import { CATEGORY_COLORS } from '../constants.js';

const categorySchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    name: { type: String, required: true, trim: true, maxlength: 40 },
    type: { type: String, enum: ['income', 'expense'], required: true },
    spendType: { type: String, enum: ['variable', 'fixed'], default: 'variable' },
    color: { type: String, enum: CATEGORY_COLORS, default: 'slate' },
  },
  { timestamps: true },
);

// One name per user and type; strength 2 ignores case, so "food" and "Food" collide.
categorySchema.index(
  { user: 1, type: 1, name: 1 },
  { unique: true, collation: { locale: 'en', strength: 2 } },
);

categorySchema.methods.toPublic = function toPublic() {
  return {
    id: this.id,
    name: this.name,
    type: this.type,
    spendType: this.spendType,
    color: this.color,
  };
};

export const Category = mongoose.model('Category', categorySchema);

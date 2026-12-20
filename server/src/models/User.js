import bcrypt from 'bcryptjs';
import mongoose from 'mongoose';
import { CURRENCIES } from '../constants.js';

const userSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true, maxlength: 60 },
    email: { type: String, required: true, unique: true, lowercase: true, trim: true },
    // select: false keeps the hash out of every query that does not ask for it.
    passwordHash: { type: String, required: true, select: false },
    currency: { type: String, enum: CURRENCIES, default: 'INR' },
  },
  { timestamps: true },
);

userSchema.statics.hashPassword = (password) => bcrypt.hash(password, 10);

userSchema.methods.verifyPassword = function verifyPassword(password) {
  return bcrypt.compare(password, this.passwordHash);
};

userSchema.methods.toPublic = function toPublic() {
  return { id: this.id, name: this.name, email: this.email, currency: this.currency };
};

export const User = mongoose.model('User', userSchema);

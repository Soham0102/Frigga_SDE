import { DEFAULT_CATEGORIES } from '../constants.js';
import { endSession, startSession } from '../middleware/auth.js';
import { Category } from '../models/Category.js';
import { User } from '../models/User.js';
import { ApiError } from '../utils/ApiError.js';

export async function register(req, res) {
  const { password, ...profile } = req.valid.body;
  if (await User.exists({ email: profile.email })) {
    throw ApiError.conflict('An account with this email already exists', { email: 'Already registered' });
  }

  const user = await User.create({ ...profile, passwordHash: await User.hashPassword(password) });
  try {
    await Category.insertMany(DEFAULT_CATEGORIES.map((category) => ({ ...category, user: user._id })));
  } catch (error) {
    // Do not leave an account behind that has no categories to work with.
    await Promise.all([User.deleteOne({ _id: user._id }), Category.deleteMany({ user: user._id })]);
    throw error;
  }

  startSession(res, user);
  res.status(201).json({ user: user.toPublic() });
}

export async function login(req, res) {
  const { email, password } = req.valid.body;
  const user = await User.findOne({ email }).select('+passwordHash');
  // Same message for both cases, so the form does not reveal which emails are registered.
  if (!user || !(await user.verifyPassword(password))) {
    throw ApiError.unauthorized('Email or password is incorrect');
  }
  startSession(res, user);
  res.json({ user: user.toPublic() });
}

export function logout(req, res) {
  endSession(res);
  res.status(204).end();
}

export function getProfile(req, res) {
  res.json({ user: req.user.toPublic() });
}

export async function updateProfile(req, res) {
  req.user.set(req.valid.body);
  await req.user.save();
  res.json({ user: req.user.toPublic() });
}

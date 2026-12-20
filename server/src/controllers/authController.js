import jwt from 'jsonwebtoken';
import env from '../config/env.js';
import User from '../models/User.js';
import AppError from '../utils/AppError.js';

const signToken = (user) => jwt.sign({ sub: user.id }, env.jwtSecret, { expiresIn: env.jwtExpiresIn });

export async function register(req, res) {
  const { name, email, password } = req.validated.body;

  if (await User.exists({ email })) {
    throw new AppError(409, 'An account with this email already exists');
  }

  const user = await User.create({ name, email, password });
  res.status(201).json({ success: true, data: { user, token: signToken(user) } });
}

export async function login(req, res) {
  const { email, password } = req.validated.body;

  const user = await User.findOne({ email }).select('+password');
  if (!user || !(await user.comparePassword(password))) {
    // Same message for both cases so the API does not reveal which emails are registered.
    throw new AppError(401, 'Invalid email or password');
  }

  res.json({ success: true, data: { user, token: signToken(user) } });
}

export function me(req, res) {
  res.json({ success: true, data: { user: req.user } });
}

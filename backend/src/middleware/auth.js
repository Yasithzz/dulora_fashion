import jwt from 'jsonwebtoken';
import { env } from '../config/env.js';
import { User } from '../models/User.js';
import { HttpError } from './error.js';

export const signToken = (user) => jwt.sign({ sub: user.id, v: user.tokenVersion || 0 }, env.jwtSecret, { expiresIn: '7d' });

export async function requireAuth(req, res, next) {
  const [scheme, token] = (req.headers.authorization || '').split(' ');
  if (scheme !== 'Bearer' || !token) throw new HttpError(401, 'Please log in.');
  let payload;
  try {
    payload = jwt.verify(token, env.jwtSecret, { algorithms: ['HS256'] });
  } catch {
    throw new HttpError(401, 'Your session has ended. Please log in again.');
  }
  // The role is read from the database, so removing an admin takes effect at once.
  req.user = await User.findById(payload.sub);
  if (!req.user) throw new HttpError(401, 'Please log in.');
  if ((payload.v || 0) !== (req.user.tokenVersion || 0)) throw new HttpError(401, 'Your login details were changed. Please log in again.');
  next();
}

export function requireAdmin(req, res, next) {
  if (req.user?.role !== 'admin') throw new HttpError(403, 'Admins only.');
  next();
}

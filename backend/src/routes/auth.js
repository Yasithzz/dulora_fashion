import bcrypt from 'bcryptjs';
import { Router } from 'express';
import { rateLimit } from 'express-rate-limit';
import { z } from 'zod';
import { requireAuth, signToken } from '../middleware/auth.js';
import { HttpError } from '../middleware/error.js';
import { User, publicUser } from '../models/User.js';

const router = Router();

const limiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 30,
  standardHeaders: true,
  legacyHeaders: false,
  message: { message: 'Too many attempts. Please try again in 15 minutes.' },
});

const email = z.string().trim().toLowerCase().pipe(z.email('Enter a valid email address.'));

const newPassword = z
  .string()
  .min(8, 'Use at least 8 characters for the password.')
  // bcrypt ignores everything after 72 bytes
  .refine((value) => Buffer.byteLength(value) <= 72, 'That password is too long.');

const registerBody = z.object({
  name: z.string().trim().min(2, 'Enter your name.').max(80),
  email,
  password: newPassword,
});

const loginBody = z.object({ email, password: z.string().min(1, 'Enter your password.') });

router.post('/register', limiter, async (req, res) => {
  const body = registerBody.parse(req.body);
  try {
    const user = await User.create({
      name: body.name,
      email: body.email,
      passwordHash: await bcrypt.hash(body.password, 12),
    });
    res.status(201).json({ token: signToken(user), user: publicUser(user) });
  } catch (error) {
    if (error.code === 11000) throw new HttpError(409, 'An account with this email already exists.');
    throw error;
  }
});

router.post('/login', limiter, async (req, res) => {
  const body = loginBody.parse(req.body);
  const user = await User.findOne({ email: body.email }).select('+passwordHash');
  if (!user || !(await bcrypt.compare(body.password, user.passwordHash))) {
    throw new HttpError(401, 'Email or password is incorrect.');
  }
  res.json({ token: signToken(user), user: publicUser(user) });
});

const accountBody = z.object({
  currentPassword: z.string().min(1, 'Enter your current password.'),
  email,
  newPassword: newPassword.optional(),
});

// Changes the login email and password. Other devices are logged out; this one gets a new token.
router.put('/account', limiter, requireAuth, async (req, res) => {
  const body = accountBody.parse(req.body);
  const user = await User.findById(req.user.id).select('+passwordHash');
  // 400, not 401: the session is fine, only the typed password is wrong.
  if (!(await bcrypt.compare(body.currentPassword, user.passwordHash))) {
    throw new HttpError(400, 'The current password is incorrect.');
  }
  user.email = body.email;
  if (body.newPassword) user.passwordHash = await bcrypt.hash(body.newPassword, 12);
  user.tokenVersion = (user.tokenVersion || 0) + 1;
  try {
    await user.save();
  } catch (error) {
    if (error.code === 11000) throw new HttpError(409, 'An account with this email already exists.');
    throw error;
  }
  res.json({ token: signToken(user), user: publicUser(user) });
});

router.get('/me', requireAuth, (req, res) => res.json({ user: publicUser(req.user) }));

export default router;

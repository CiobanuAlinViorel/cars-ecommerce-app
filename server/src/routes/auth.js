import { Router } from 'express';
import jwt from 'jsonwebtoken';
import User from '../models/User.js';
import { authenticateToken } from '../middleware/auth.js';
import { badRequest, requireFields } from '../middleware/validate.js';

const router = Router();

function signToken(user) {
  return jwt.sign({ sub: user._id.toString(), role: user.role }, process.env.JWT_SECRET, {
    expiresIn: process.env.JWT_EXPIRES_IN || '1d',
  });
}

// POST /api/auth/register { name, email, password } -> 201 { user, token }
router.post('/register', async (req, res, next) => {
  try {
    const missing = requireFields(req.body, ['name', 'email', 'password']);
    if (missing.length) return badRequest(res, `Missing fields: ${missing.join(', ')}`);

    const { name, email, password } = req.body;
    if (typeof password !== 'string' || password.length < 6)
      return badRequest(res, 'Password must be at least 6 characters');
    if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email))
      return badRequest(res, 'Invalid email address');

    if (await User.findOne({ email: email.toLowerCase() }))
      return res.status(409).json({ success: false, message: 'Email already registered' });

    const user = new User({ name, email });
    await user.setPassword(password);
    await user.save();
    res.status(201).json({ success: true, user: user.toSafeJSON(), token: signToken(user) });
  } catch (err) {
    next(err);
  }
});

// POST /api/auth/login { email, password } -> 200 { user, token }
router.post('/login', async (req, res, next) => {
  try {
    const { email, password } = req.body;
    if (!email || !password) return badRequest(res, 'email and password are required');

    const user = await User.findOne({ email: String(email).toLowerCase() });
    if (!user || !(await user.checkPassword(password)))
      return res.status(401).json({ success: false, message: 'Invalid email or password' });

    res.json({ success: true, user: user.toSafeJSON(), token: signToken(user) });
  } catch (err) {
    next(err);
  }
});

// GET /api/auth/me -> current user (used by Next.js to hydrate AuthContext)
router.get('/me', authenticateToken, (req, res) => {
  res.json({ success: true, user: req.user.toSafeJSON() });
});

export default router;

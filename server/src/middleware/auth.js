import jwt from 'jsonwebtoken';
import User from '../models/User.js';

// Reads the JWT from the Authorization: Bearer <token> header (forwarded by the
// Next.js proxy/route handlers) or directly from a `token` cookie.
export async function authenticateToken(req, res, next) {
  try {
    const header = req.headers.authorization || '';
    const cookieToken = req.headers.cookie
      ?.split(';')
      .map((c) => c.trim())
      .find((c) => c.startsWith('token='))
      ?.split('=')[1];
    const token = header.startsWith('Bearer ') ? header.slice(7) : cookieToken;

    if (!token) {
      return res.status(401).json({ success: false, message: 'Not authenticated' });
    }

    const payload = jwt.verify(token, process.env.JWT_SECRET);
    const user = await User.findById(payload.sub);
    if (!user) {
      return res.status(401).json({ success: false, message: 'Invalid token' });
    }
    req.user = user;
    next();
  } catch {
    return res.status(401).json({ success: false, message: 'Invalid or expired token' });
  }
}

// Role check. Roles are enforced on the server (403), not just hidden in the UI.
export function requireAdmin(req, res, next) {
  if (req.user?.role !== 'admin') {
    return res.status(403).json({ success: false, message: 'Admin role required' });
  }
  next();
}

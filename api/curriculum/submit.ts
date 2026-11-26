import jwt from 'jsonwebtoken';
import { db } from '../../server/db';

const JWT_SECRET = process.env.JWT_SECRET || 'pandaspeak_super_secret_jwt_key_2026';

export default function handler(req: any, res: any) {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization');
  if (req.method === 'OPTIONS') return res.status(200).end();

  const authHeader = req.headers?.authorization;
  if (!authHeader?.startsWith('Bearer ')) return res.status(401).json({ error: 'Unauthorized' });

  let user = null;
  try {
    const decoded = jwt.verify(authHeader.split(' ')[1], JWT_SECRET) as { id: string };
    user = db.findUserById(decoded.id) || null;
  } catch {
    return res.status(401).json({ error: 'Unauthorized' });
  }
  if (!user) return res.status(401).json({ error: 'Unauthorized' });

  const { lessonId, score = 100, accuracy = 90, xp = 20 } = req.body || {};
  db.saveProgress(user.id, lessonId, score, accuracy);
  const updatedUser = db.recordUserActivity(user.id, xp);
  const { passwordHash: _, ...userSafe } = updatedUser!;

  res.json({
    success: true,
    user: userSafe,
    xpAwarded: xp,
    streakCount: userSafe.streakCount,
  });
}

import jwt from 'jsonwebtoken';
import { db } from '../../server/db';

const JWT_SECRET = process.env.JWT_SECRET || 'pandaspeak_super_secret_jwt_key_2026';

export default function handler(req: any, res: any) {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'PUT, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization');
  if (req.method === 'OPTIONS') return res.status(200).end();

  const authHeader = req.headers?.authorization;
  if (!authHeader?.startsWith('Bearer ')) return res.status(401).json({ error: 'Unauthorized' });

  try {
    const decoded = jwt.verify(authHeader.split(' ')[1], JWT_SECRET) as { id: string };
    const user = db.findUserById(decoded.id);
    if (!user) return res.status(401).json({ error: 'Unauthorized' });

    const { languageMode, avatar, name } = req.body || {};
    const updated = db.updateUser(user.id, {
      ...(languageMode ? { languageMode } : {}),
      ...(avatar ? { avatar } : {}),
      ...(name ? { name } : {}),
    });

    const { passwordHash: _, ...userSafe } = updated!;
    res.json({ user: userSafe });
  } catch {
    res.status(401).json({ error: 'Unauthorized' });
  }
}

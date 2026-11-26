import jwt from 'jsonwebtoken';
import { db, User } from '../../server/db';
import dotenv from 'dotenv';
dotenv.config();

const JWT_SECRET = process.env.JWT_SECRET || 'pandaspeak_super_secret_jwt_key_2026';

export default function handler(req: any, res: any) {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization');
  if (req.method === 'OPTIONS') return res.status(200).end();

  const guestId = `guest-${Date.now()}-${Math.random().toString(36).substr(2, 5)}`;
  const guestUser: User = {
    id: guestId,
    name: 'Explorer Panda',
    email: `${guestId}@pandaspeak.local`,
    passwordHash: '',
    avatar: 'panda_explorer',
    languageMode: 'hinglish',
    xp: 100,
    gems: 120,
    streakCount: 3,
    lastActiveDate: new Date().toISOString().split('T')[0],
    streakFreeze: 1,
    hearts: 5,
    maxHearts: 5,
    level: 1,
    league: 'Bronze',
    createdAt: new Date().toISOString(),
  };

  db.createUser(guestUser);
  const token = jwt.sign({ id: guestUser.id }, JWT_SECRET, { expiresIn: '30d' });
  const { passwordHash: _, ...userSafe } = guestUser;
  res.json({ user: userSafe, token });
}

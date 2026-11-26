import bcrypt from 'bcryptjs';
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

  const { name, email, password, languageMode = 'hinglish' } = req.body || {};
  if (!email || !password) return res.status(400).json({ error: 'Email and password are required' });

  const existing = db.findUserByEmail(email);
  if (existing) return res.status(409).json({ error: 'Email already registered' });

  const salt = bcrypt.genSaltSync(10);
  const passwordHash = bcrypt.hashSync(password, salt);

  const newUser: User = {
    id: `user-${Date.now()}-${Math.random().toString(36).substr(2, 5)}`,
    name: name || 'Panda Learner',
    email,
    passwordHash,
    avatar: 'panda_student',
    languageMode: languageMode || 'hinglish',
    xp: 50,
    gems: 100,
    streakCount: 1,
    lastActiveDate: new Date().toISOString().split('T')[0],
    streakFreeze: 1,
    hearts: 5,
    maxHearts: 5,
    level: 1,
    league: 'Bronze',
    createdAt: new Date().toISOString(),
  };

  db.createUser(newUser);
  const token = jwt.sign({ id: newUser.id }, JWT_SECRET, { expiresIn: '30d' });
  const { passwordHash: _, ...userSafe } = newUser;
  res.json({ user: userSafe, token });
}

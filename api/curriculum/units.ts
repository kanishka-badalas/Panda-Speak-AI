import jwt from 'jsonwebtoken';
import { db } from '../../server/db';
import { CURRICULUM_DATA } from '../../server/curriculum';

const JWT_SECRET = process.env.JWT_SECRET || 'pandaspeak_super_secret_jwt_key_2026';

export default function handler(req: any, res: any) {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization');
  if (req.method === 'OPTIONS') return res.status(200).end();

  let user = null;
  const authHeader = req.headers?.authorization;
  if (authHeader?.startsWith('Bearer ')) {
    try {
      const decoded = jwt.verify(authHeader.split(' ')[1], JWT_SECRET) as { id: string };
      user = db.findUserById(decoded.id) || null;
    } catch {
      user = null;
    }
  }

  const userProgress = user ? db.getProgress(user.id) : [];
  const completedSet = new Set(userProgress.filter((p) => p.completed).map((p) => p.lessonId));

  const unitsWithStatus = CURRICULUM_DATA.map((unit) => ({
    ...unit,
    lessons: unit.lessons.map((lesson) => ({
      ...lesson,
      isCompleted: completedSet.has(lesson.id),
      isUnlocked: true,
    })),
  }));

  res.json({ units: unitsWithStatus });
}

import { db } from '../../server/db';

export default function handler(req: any, res: any) {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization');
  if (req.method === 'OPTIONS') return res.status(200).end();

  const users = db.getUsers();
  const sorted = users
    .map(({ passwordHash: _, ...u }) => u)
    .sort((a, b) => b.xp - a.xp);

  res.json({ leaderboard: sorted });
}

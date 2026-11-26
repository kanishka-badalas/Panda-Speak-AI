import { generateTopicOpening } from '../../server/ai';
import dotenv from 'dotenv';
dotenv.config();

export default function handler(req: any, res: any) {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization');
  if (req.method === 'OPTIONS') return res.status(200).end();

  const { topic = 'General Communication', languageMode = 'english' } = req.body || {};
  const opening = generateTopicOpening(topic, languageMode);
  res.json({ topic, opening });
}

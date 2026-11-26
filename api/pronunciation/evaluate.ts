import { evaluatePronunciation } from '../../server/pronunciation';

export default function handler(req: any, res: any) {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization');
  if (req.method === 'OPTIONS') return res.status(200).end();

  const { targetSentence, spokenSentence } = req.body || {};
  if (!targetSentence || typeof targetSentence !== 'string') {
    return res.status(400).json({ error: 'targetSentence is required' });
  }

  const result = evaluatePronunciation(targetSentence, spokenSentence || '');
  res.json({ result, xpAwarded: result.accuracyScore >= 75 ? 15 : 5 });
}

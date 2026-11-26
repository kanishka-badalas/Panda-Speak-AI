import { generateAIResponse } from '../../server/ai';
import dotenv from 'dotenv';
dotenv.config();

export default async function handler(req: any, res: any) {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization');
  if (req.method === 'OPTIONS') return res.status(200).end();

  const {
    message,
    sessionId = `session-${Date.now()}`,
    scenarioId = 'free_talk',
    customTopic,
    languageMode = 'hinglish',
    chatHistory = [],
  } = req.body || {};

  if (!message || typeof message !== 'string') {
    return res.status(400).json({ error: 'Message is required' });
  }

  try {
    const aiResponse = await generateAIResponse({
      message,
      scenarioId,
      customTopic,
      languageMode,
      chatHistory,
    });

    res.json({
      response: aiResponse,
      sessionId,
      xpAwarded: 10,
    });
  } catch (err: any) {
    console.error('AI Chat Error:', err);
    res.status(500).json({ error: 'Failed to generate AI response' });
  }
}

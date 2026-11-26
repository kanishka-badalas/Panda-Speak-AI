import dotenv from 'dotenv';
dotenv.config();

export default function handler(req: any, res: any) {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.json({
    status: 'ok',
    app: 'PandaSpeak AI Server (Vercel)',
    geminiEnabled: Boolean(process.env.GEMINI_API_KEY?.trim()),
    timestamp: new Date().toISOString(),
  });
}

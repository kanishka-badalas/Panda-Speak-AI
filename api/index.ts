import dotenv from 'dotenv';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { db, User } from '../server/db';
import { CURRICULUM_DATA } from '../server/curriculum';
import { generateAIResponse, generateTopicOpening, ROLEPLAY_SCENARIOS } from '../server/ai';
import { evaluatePronunciation } from '../server/pronunciation';

dotenv.config();

const JWT_SECRET = process.env.JWT_SECRET || 'pandaspeak_super_secret_jwt_key_2026';

function getAuthenticatedUser(req: any): User | null {
  const authHeader = req.headers?.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) return null;
  try {
    const token = authHeader.split(' ')[1];
    const decoded = jwt.verify(token, JWT_SECRET) as { id: string };
    return db.findUserById(decoded.id) || null;
  } catch {
    return null;
  }
}

function extractApiPath(req: any): string {
  const rawUrl = req.url || '/';
  const parsed = new URL(rawUrl, 'http://localhost');
  const rewrittenRoute = req.query?.__route || parsed.searchParams.get('__route');
  if (rewrittenRoute) {
    const clean = Array.isArray(rewrittenRoute) ? rewrittenRoute.join('/') : String(rewrittenRoute);
    return `/api/${clean.replace(/^\/+/, '')}`;
  }
  return parsed.pathname.replace(/\/+$/, '') || '/';
}

export default async function handler(req: any, res: any) {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, PUT, DELETE, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization');
  if (req.method === 'OPTIONS') return res.status(200).end();

  const method = (req.method || 'GET').toUpperCase();
  const route = extractApiPath(req);
  let body: any = {};
  if (typeof req.body === 'string') {
    try {
      body = JSON.parse(req.body || '{}');
    } catch {
      body = {};
    }
  } else if (req.body && typeof req.body === 'object') {
    body = req.body;
  }

  try {
    // 1. Health
    if (method === 'GET' && route === '/api/health') {
      return res.json({
        status: 'ok',
        app: 'PandaSpeak AI Server (Vercel Unified API)',
        geminiEnabled: Boolean(process.env.GEMINI_API_KEY?.trim()),
        timestamp: new Date().toISOString(),
      });
    }

    // 2. Auth
    if (method === 'POST' && route === '/api/auth/register') {
      const { name, email, password, languageMode = 'hinglish' } = body;
      if (!email || !password) {
        return res.status(400).json({ error: 'Email and password are required' });
      }
      if (db.findUserByEmail(email)) {
        return res.status(409).json({ error: 'Email already registered' });
      }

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
      return res.json({ user: userSafe, token });
    }

    if (method === 'POST' && route === '/api/auth/login') {
      const { email, password } = body;
      if (!email || !password) {
        return res.status(400).json({ error: 'Email and password required' });
      }
      const user = db.findUserByEmail(email);
      if (!user || !user.passwordHash || !bcrypt.compareSync(password, user.passwordHash)) {
        return res.status(401).json({ error: 'Invalid email or password' });
      }

      db.recordUserActivity(user.id, 0);
      const token = jwt.sign({ id: user.id }, JWT_SECRET, { expiresIn: '30d' });
      const { passwordHash: _, ...userSafe } = user;
      return res.json({ user: userSafe, token });
    }

    if (method === 'POST' && route === '/api/auth/guest') {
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
      return res.json({ user: userSafe, token });
    }

    if (method === 'GET' && route === '/api/auth/me') {
      const user = getAuthenticatedUser(req);
      if (!user) return res.status(401).json({ error: 'Unauthorized' });
      const { passwordHash: _, ...userSafe } = user;
      return res.json({ user: userSafe });
    }

    if (method === 'PUT' && route === '/api/auth/profile') {
      const user = getAuthenticatedUser(req);
      if (!user) return res.status(401).json({ error: 'Unauthorized' });
      const { languageMode, avatar, name } = body;
      const updated = db.updateUser(user.id, {
        ...(languageMode ? { languageMode } : {}),
        ...(avatar ? { avatar } : {}),
        ...(name ? { name } : {}),
      });
      const { passwordHash: _, ...userSafe } = updated!;
      return res.json({ user: userSafe });
    }

    // 3. Curriculum
    if (method === 'GET' && route === '/api/curriculum/units') {
      const user = getAuthenticatedUser(req);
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
      return res.json({ units: unitsWithStatus });
    }

    if (method === 'GET' && route.startsWith('/api/curriculum/lesson/')) {
      const id = route.slice('/api/curriculum/lesson/'.length);
      for (const unit of CURRICULUM_DATA) {
        const found = unit.lessons.find((l) => l.id === id);
        if (found) return res.json({ lesson: found });
      }
      return res.status(404).json({ error: 'Lesson not found' });
    }

    if (method === 'POST' && route === '/api/curriculum/submit') {
      const user = getAuthenticatedUser(req);
      if (!user) return res.status(401).json({ error: 'Unauthorized' });
      const { lessonId, score = 100, accuracy = 90, xp = 20 } = body;
      db.saveProgress(user.id, lessonId, score, accuracy);
      const updatedUser = db.recordUserActivity(user.id, xp);
      const { passwordHash: _, ...userSafe } = updatedUser!;
      return res.json({
        success: true,
        user: userSafe,
        xpAwarded: xp,
        streakCount: userSafe.streakCount,
      });
    }

    // 4. AI Coach
    if (method === 'GET' && route === '/api/ai/scenarios') {
      return res.json({ scenarios: ROLEPLAY_SCENARIOS });
    }

    if (method === 'POST' && route === '/api/ai/start-topic') {
      const user = getAuthenticatedUser(req);
      const { topic = 'General Communication', languageMode = user?.languageMode || 'english' } = body;
      const opening = generateTopicOpening(topic, languageMode);
      return res.json({ topic, opening });
    }

    if (method === 'POST' && route === '/api/ai/chat') {
      const user = getAuthenticatedUser(req);
      const {
        message,
        sessionId = `session-${Date.now()}`,
        scenarioId = 'free_talk',
        customTopic,
        languageMode = user?.languageMode || 'hinglish',
        chatHistory = [],
      } = body;

      if (!message || typeof message !== 'string') {
        return res.status(400).json({ error: 'Message is required' });
      }

      const aiResponse = await generateAIResponse({
        message,
        scenarioId,
        customTopic,
        languageMode,
        chatHistory,
      });

      let updatedUser: User | undefined;
      if (user) {
        updatedUser = db.recordUserActivity(user.id, 10);
      }

      return res.json({
        response: aiResponse,
        sessionId,
        xpAwarded: 10,
        user: updatedUser ? { xp: updatedUser.xp, streakCount: updatedUser.streakCount } : undefined,
      });
    }

    // 5. Pronunciation
    if (method === 'POST' && route === '/api/pronunciation/evaluate') {
      const user = getAuthenticatedUser(req);
      const { targetSentence, spokenSentence, micConfidence } = body;
      if (!targetSentence || typeof targetSentence !== 'string') {
        return res.status(400).json({ error: 'targetSentence is required' });
      }

      const result = evaluatePronunciation(targetSentence, spokenSentence || '', micConfidence);
      const xpReward = result.accuracyScore >= 75 ? 15 : 5;
      if (user) {
        db.recordUserActivity(user.id, xpReward);
        db.savePronunciation({
          id: `pr-${Date.now()}`,
          userId: user.id,
          targetSentence,
          spokenSentence: spokenSentence || '',
          accuracyScore: result.accuracyScore,
          phoneticFeedback: result.feedbackHinglish,
          wordFeedback: result.words,
          timestamp: new Date().toISOString(),
        });
      }
      return res.json({ result, xpAwarded: xpReward });
    }

    if (method === 'GET' && route === '/api/pronunciation/history') {
      const user = getAuthenticatedUser(req);
      if (!user) return res.status(401).json({ error: 'Unauthorized' });
      return res.json({ history: db.getPronunciations(user.id) });
    }

    // 6. Gamification
    if (method === 'GET' && route === '/api/gamification/leaderboard') {
      const sorted = db
        .getUsers()
        .map(({ passwordHash: _, ...u }) => u)
        .sort((a, b) => b.xp - a.xp);
      return res.json({ leaderboard: sorted });
    }

    if (method === 'POST' && route === '/api/gamification/refill-hearts') {
      const user = getAuthenticatedUser(req);
      if (!user) return res.status(401).json({ error: 'Unauthorized' });
      if (user.gems < 50) {
        return res.status(400).json({ error: 'Need at least 50 gems to refill hearts' });
      }
      const updated = db.updateUser(user.id, { hearts: 5, gems: user.gems - 50 });
      const { passwordHash: _, ...userSafe } = updated!;
      return res.json({ user: userSafe });
    }

    return res.status(404).json({ error: `API route not found: ${method} ${route}` });
  } catch (err: any) {
    console.error('Unified API Error:', err);
    return res.status(500).json({ error: 'Internal server error' });
  }
}

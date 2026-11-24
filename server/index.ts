import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import path from 'path';
import fs from 'fs';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { db, User } from './db';
import { CURRICULUM_DATA } from './curriculum';
import { generateAIResponse, generateTopicOpening, ROLEPLAY_SCENARIOS } from './ai';
import { evaluatePronunciation } from './pronunciation';

dotenv.config();

const app = express();
const PORT = process.env.PORT || 3001;
const JWT_SECRET = process.env.JWT_SECRET || 'pandaspeak_super_secret_jwt_key_2026';

app.use(cors());
app.use(express.json());

// Helper: Extract JWT user
function getAuthenticatedUser(req: express.Request): User | null {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) return null;

  try {
    const token = authHeader.split(' ')[1];
    const decoded = jwt.verify(token, JWT_SECRET) as { id: string };
    return db.findUserById(decoded.id) || null;
  } catch (err) {
    return null;
  }
}

// 1. Health Endpoint
app.get('/api/health', (req, res) => {
  res.json({
    status: 'ok',
    app: 'PandaSpeak AI Server',
    geminiEnabled: Boolean(process.env.GEMINI_API_KEY?.trim()),
    timestamp: new Date().toISOString(),
  });
});

// 2. Auth Endpoints
app.post('/api/auth/register', (req, res) => {
  const { name, email, password, languageMode = 'hinglish' } = req.body;

  if (!email || !password) {
    return res.status(400).json({ error: 'Email and password are required' });
  }

  const existing = db.findUserByEmail(email);
  if (existing) {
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
  res.json({ user: userSafe, token });
});

app.post('/api/auth/login', (req, res) => {
  const { email, password } = req.body;

  if (!email || !password) {
    return res.status(400).json({ error: 'Email and password required' });
  }

  const user = db.findUserByEmail(email);
  if (!user || !user.passwordHash) {
    return res.status(401).json({ error: 'Invalid email or password' });
  }

  const valid = bcrypt.compareSync(password, user.passwordHash);
  if (!valid) {
    return res.status(401).json({ error: 'Invalid email or password' });
  }

  // Activity check
  db.recordUserActivity(user.id, 0);

  const token = jwt.sign({ id: user.id }, JWT_SECRET, { expiresIn: '30d' });
  const { passwordHash: _, ...userSafe } = user;
  res.json({ user: userSafe, token });
});

app.post('/api/auth/guest', (req, res) => {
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
});

app.get('/api/auth/me', (req, res) => {
  const user = getAuthenticatedUser(req);
  if (!user) {
    return res.status(401).json({ error: 'Unauthorized' });
  }

  const { passwordHash: _, ...userSafe } = user;
  res.json({ user: userSafe });
});

app.put('/api/auth/profile', (req, res) => {
  const user = getAuthenticatedUser(req);
  if (!user) {
    return res.status(401).json({ error: 'Unauthorized' });
  }

  const { languageMode, avatar, name } = req.body;
  const updated = db.updateUser(user.id, {
    ...(languageMode ? { languageMode } : {}),
    ...(avatar ? { avatar } : {}),
    ...(name ? { name } : {}),
  });

  const { passwordHash: _, ...userSafe } = updated!;
  res.json({ user: userSafe });
});

// 3. Curriculum Endpoints
app.get('/api/curriculum/units', (req, res) => {
  const user = getAuthenticatedUser(req);
  const userProgress = user ? db.getProgress(user.id) : [];

  const completedSet = new Set(
    userProgress.filter((p) => p.completed).map((p) => p.lessonId)
  );

  const unitsWithStatus = CURRICULUM_DATA.map((unit, unitIdx) => {
    let allPriorLessonsDone = unitIdx === 0;

    const lessonsWithStatus = unit.lessons.map((lesson, lessonIdx) => {
      const isCompleted = completedSet.has(lesson.id);
      const isUnlocked = allPriorLessonsDone || lessonIdx === 0 || completedSet.has(unit.lessons[lessonIdx - 1]?.id);

      if (!isCompleted) {
        allPriorLessonsDone = false;
      }

      return {
        ...lesson,
        isCompleted,
        isUnlocked: true, // Let learners explore freely or sequential
      };
    });

    return {
      ...unit,
      lessons: lessonsWithStatus,
    };
  });

  res.json({ units: unitsWithStatus });
});

app.get('/api/curriculum/lesson/:id', (req, res) => {
  const { id } = req.params;

  for (const unit of CURRICULUM_DATA) {
    const found = unit.lessons.find((l) => l.id === id);
    if (found) {
      return res.json({ lesson: found });
    }
  }

  res.status(404).json({ error: 'Lesson not found' });
});

app.post('/api/curriculum/submit', (req, res) => {
  const user = getAuthenticatedUser(req);
  if (!user) return res.status(401).json({ error: 'Unauthorized' });

  const { lessonId, score = 100, accuracy = 90, xp = 20 } = req.body;

  db.saveProgress(user.id, lessonId, score, accuracy);
  const updatedUser = db.recordUserActivity(user.id, xp);

  const { passwordHash: _, ...userSafe } = updatedUser!;
  res.json({
    success: true,
    user: userSafe,
    xpAwarded: xp,
    streakCount: userSafe.streakCount,
  });
});

// 4. AI Conversation Endpoints
app.get('/api/ai/scenarios', (req, res) => {
  res.json({ scenarios: ROLEPLAY_SCENARIOS });
});

app.post('/api/ai/start-topic', (req, res) => {
  const user = getAuthenticatedUser(req);
  const { topic = 'General Communication', languageMode = user?.languageMode || 'english' } = req.body;
  const opening = generateTopicOpening(topic, languageMode);
  res.json({
    topic,
    opening,
  });
});

app.post('/api/ai/chat', async (req, res) => {
  const user = getAuthenticatedUser(req);
  const {
    message,
    sessionId = `session-${Date.now()}`,
    scenarioId = 'free_talk',
    customTopic,
    languageMode = user?.languageMode || 'hinglish',
    chatHistory = [],
  } = req.body;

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

    // Record user activity (+10 XP per conversation turn)
    let updatedUser: User | undefined;
    if (user) {
      updatedUser = db.recordUserActivity(user.id, 10);
    }

    res.json({
      response: aiResponse,
      sessionId,
      xpAwarded: 10,
      user: updatedUser ? { xp: updatedUser.xp, streakCount: updatedUser.streakCount } : undefined,
    });
  } catch (err: any) {
    console.error('AI Chat Error:', err);
    res.status(500).json({ error: 'Failed to generate AI response' });
  }
});

// 5. Pronunciation Practice Endpoints
app.post('/api/pronunciation/evaluate', (req, res) => {
  const user = getAuthenticatedUser(req);
  const { targetSentence, spokenSentence } = req.body;

  if (!targetSentence || typeof targetSentence !== 'string') {
    return res.status(400).json({ error: 'targetSentence is required' });
  }

  const result = evaluatePronunciation(targetSentence, spokenSentence || '');

  // Record practice in DB
  if (user) {
    const xpReward = result.accuracyScore >= 75 ? 15 : 5;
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

  res.json({
    result,
    xpAwarded: result.accuracyScore >= 75 ? 15 : 5,
  });
});

app.get('/api/pronunciation/history', (req, res) => {
  const user = getAuthenticatedUser(req);
  if (!user) return res.status(401).json({ error: 'Unauthorized' });

  const history = db.getPronunciations(user.id);
  res.json({ history });
});

// 6. Gamification & Leaderboard
app.get('/api/gamification/leaderboard', (req, res) => {
  const users = db.getUsers();
  const sorted = users
    .map(({ passwordHash: _, ...u }) => u)
    .sort((a, b) => b.xp - a.xp);

  res.json({ leaderboard: sorted });
});

app.post('/api/gamification/refill-hearts', (req, res) => {
  const user = getAuthenticatedUser(req);
  if (!user) return res.status(401).json({ error: 'Unauthorized' });

  if (user.gems < 50) {
    return res.status(400).json({ error: 'Need at least 50 gems to refill hearts' });
  }

  const updated = db.updateUser(user.id, {
    hearts: 5,
    gems: user.gems - 50,
  });

  const { passwordHash: _, ...userSafe } = updated!;
  res.json({ user: userSafe });
});

// Serve Frontend Static Assets if built
const DIST_PATH = path.resolve(process.cwd(), 'dist');
if (fs.existsSync(DIST_PATH)) {
  app.use(express.static(DIST_PATH));
  app.get('*', (req, res, next) => {
    if (req.path.startsWith('/api')) return next();
    res.sendFile(path.join(DIST_PATH, 'index.html'));
  });
}

const server = app.listen(Number(PORT), '127.0.0.1', () => {
  console.log(`🐼 PandaSpeak AI Server running at http://localhost:${PORT}`);
  console.log(`✨ AI Coach Ready: English & Hinglish Bilingual Support`);
  console.log(`🔑 Gemini API status: ${process.env.GEMINI_API_KEY ? 'Active' : 'Using intelligent local engine'}`);
});

server.on('error', (err: any) => {
  if (err.code === 'EADDRINUSE') {
    const fallbackPort = Number(PORT) + 1;
    console.warn(`Port ${PORT} in use, automatically switching to port ${fallbackPort}...`);
    app.listen(fallbackPort, '127.0.0.1', () => {
      console.log(`🐼 PandaSpeak AI Server running at http://localhost:${fallbackPort}`);
    });
  } else {
    console.error('Server error:', err);
  }
});

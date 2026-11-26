import fs from 'fs';
import path from 'path';

export interface User {
  id: string;
  name: string;
  email: string;
  passwordHash: string;
  avatar: string;
  languageMode: 'hinglish' | 'english' | 'hindi';
  xp: number;
  gems: number;
  streakCount: number;
  lastActiveDate: string; // YYYY-MM-DD
  streakFreeze: number;
  hearts: number;
  maxHearts: number;
  level: number;
  league: 'Bronze' | 'Silver' | 'Gold' | 'Diamond';
  createdAt: string;
}

export interface UserProgress {
  userId: string;
  lessonId: string;
  completed: boolean;
  score: number;
  accuracy: number;
  attempts: number;
  updatedAt: string;
}

export interface ChatMessageRecord {
  id: string;
  sessionId: string;
  sender: 'user' | 'ai';
  text: string;
  speechText?: string;
  grammarTip?: {
    original: string;
    correction: string;
    explanationInHinglish: string;
  };
  betterAlternative?: string;
  vocabulary?: Array<{
    word: string;
    meaningInRomanHindi: string;
    example: string;
  }>;
  baoEmotion?: 'happy' | 'thinking' | 'encouraging' | 'celebrating' | 'curious';
  timestamp: string;
}

export interface ChatSessionRecord {
  id: string;
  userId: string;
  scenarioId: string;
  title: string;
  messages: ChatMessageRecord[];
  createdAt: string;
  updatedAt: string;
}

export interface PronunciationRecord {
  id: string;
  userId: string;
  targetSentence: string;
  spokenSentence: string;
  accuracyScore: number;
  phoneticFeedback: string;
  wordFeedback: Array<{
    word: string;
    status: 'correct' | 'minor_error' | 'mispronounced' | 'missing';
    tip?: string;
  }>;
  timestamp: string;
}

export interface DatabaseSchema {
  users: User[];
  progress: UserProgress[];
  sessions: ChatSessionRecord[];
  pronunciations: PronunciationRecord[];
}

const SEED_DB_FILE = path.resolve(process.cwd(), 'server/data/database.json');
const DB_DIR = process.env.VERCEL
  ? '/tmp/pandaspeak-data'
  : path.resolve(process.cwd(), 'server/data');
const DB_FILE = path.join(DB_DIR, 'database.json');

const INITIAL_DB: DatabaseSchema = {
  users: [
    {
      id: 'demo-user-1',
      name: 'Rohan Sharma',
      email: 'rohan@example.com',
      passwordHash: '$2a$10$wT8K4eLqJ9P0N5QyWfGgXe5kK7Xv9B6U1m2Z3a4b5c6d7e8f9g0h', // 'password123'
      avatar: 'panda_student',
      languageMode: 'hinglish',
      xp: 420,
      gems: 150,
      streakCount: 5,
      lastActiveDate: new Date().toISOString().split('T')[0],
      streakFreeze: 1,
      hearts: 5,
      maxHearts: 5,
      level: 3,
      league: 'Silver',
      createdAt: new Date().toISOString(),
    },
    {
      id: 'demo-user-2',
      name: 'Priya Patel',
      email: 'priya@example.com',
      passwordHash: '',
      avatar: 'panda_runner',
      languageMode: 'hinglish',
      xp: 780,
      gems: 320,
      streakCount: 14,
      lastActiveDate: new Date().toISOString().split('T')[0],
      streakFreeze: 2,
      hearts: 5,
      maxHearts: 5,
      level: 5,
      league: 'Gold',
      createdAt: new Date().toISOString(),
    },
    {
      id: 'demo-user-3',
      name: 'Amit Verma',
      email: 'amit@example.com',
      passwordHash: '',
      avatar: 'panda_pilot',
      languageMode: 'hinglish',
      xp: 290,
      gems: 80,
      streakCount: 3,
      lastActiveDate: new Date().toISOString().split('T')[0],
      streakFreeze: 0,
      hearts: 4,
      maxHearts: 5,
      level: 2,
      league: 'Bronze',
      createdAt: new Date().toISOString(),
    },
  ],
  progress: [
    {
      userId: 'demo-user-1',
      lessonId: 'u1-l1',
      completed: true,
      score: 100,
      accuracy: 95,
      attempts: 1,
      updatedAt: new Date().toISOString(),
    },
    {
      userId: 'demo-user-1',
      lessonId: 'u1-l2',
      completed: true,
      score: 90,
      accuracy: 88,
      attempts: 2,
      updatedAt: new Date().toISOString(),
    },
  ],
  sessions: [],
  pronunciations: [],
};

class PersistentDatabase {
  private data: DatabaseSchema;

  constructor() {
    this.data = this.load();
  }

  private load(): DatabaseSchema {
    try {
      if (!fs.existsSync(DB_DIR)) {
        fs.mkdirSync(DB_DIR, { recursive: true });
      }
      if (fs.existsSync(DB_FILE)) {
        const raw = fs.readFileSync(DB_FILE, 'utf-8');
        return JSON.parse(raw);
      }
      if (process.env.VERCEL && fs.existsSync(SEED_DB_FILE)) {
        const raw = fs.readFileSync(SEED_DB_FILE, 'utf-8');
        const parsed = JSON.parse(raw);
        this.save(parsed);
        return parsed;
      }
    } catch (err) {
      console.warn('Failed to read database file, initializing fresh:', err);
    }

    this.save(INITIAL_DB);
    return INITIAL_DB;
  }

  private save(dataToSave: DatabaseSchema) {
    try {
      if (!fs.existsSync(DB_DIR)) {
        fs.mkdirSync(DB_DIR, { recursive: true });
      }
      fs.writeFileSync(DB_FILE, JSON.stringify(dataToSave, null, 2), 'utf-8');
    } catch (err) {
      console.error('Failed to save database file:', err);
    }
  }

  // --- User Operations ---
  public getUsers(): User[] {
    return this.data.users;
  }

  public findUserById(id: string): User | undefined {
    return this.data.users.find((u) => u.id === id);
  }

  public findUserByEmail(email: string): User | undefined {
    return this.data.users.find(
      (u) => u.email.toLowerCase() === email.toLowerCase()
    );
  }

  public createUser(user: User): User {
    this.data.users.push(user);
    this.save(this.data);
    return user;
  }

  public updateUser(id: string, updates: Partial<User>): User | undefined {
    const user = this.findUserById(id);
    if (!user) return undefined;

    Object.assign(user, updates);
    this.save(this.data);
    return user;
  }

  // --- Gamification & Streak Check ---
  public recordUserActivity(userId: string, xpEarned: number): User | undefined {
    const user = this.findUserById(userId);
    if (!user) return undefined;

    const today = new Date().toISOString().split('T')[0];
    const lastActive = user.lastActiveDate;

    if (lastActive !== today) {
      const yesterday = new Date();
      yesterday.setDate(yesterday.getDate() - 1);
      const yesterdayStr = yesterday.toISOString().split('T')[0];

      if (lastActive === yesterdayStr) {
        user.streakCount += 1;
      } else if (user.streakFreeze > 0 && lastActive !== today) {
        user.streakFreeze -= 1; // Used freeze to protect streak!
      } else {
        user.streakCount = 1;
      }
      user.lastActiveDate = today;
    }

    user.xp += xpEarned;
    user.gems += Math.floor(xpEarned / 10);
    user.level = Math.floor(user.xp / 150) + 1;

    // League update
    if (user.xp > 1000) user.league = 'Diamond';
    else if (user.xp > 600) user.league = 'Gold';
    else if (user.xp > 300) user.league = 'Silver';
    else user.league = 'Bronze';

    this.save(this.data);
    return user;
  }

  // --- Progress Operations ---
  public getProgress(userId: string): UserProgress[] {
    return this.data.progress.filter((p) => p.userId === userId);
  }

  public saveProgress(
    userId: string,
    lessonId: string,
    score: number,
    accuracy: number
  ): UserProgress {
    let prog = this.data.progress.find(
      (p) => p.userId === userId && p.lessonId === lessonId
    );

    if (prog) {
      prog.completed = true;
      prog.score = Math.max(prog.score, score);
      prog.accuracy = Math.max(prog.accuracy, accuracy);
      prog.attempts += 1;
      prog.updatedAt = new Date().toISOString();
    } else {
      prog = {
        userId,
        lessonId,
        completed: true,
        score,
        accuracy,
        attempts: 1,
        updatedAt: new Date().toISOString(),
      };
      this.data.progress.push(prog);
    }

    this.save(this.data);
    return prog;
  }

  // --- Chat Sessions ---
  public getSession(sessionId: string): ChatSessionRecord | undefined {
    return this.data.sessions.find((s) => s.id === sessionId);
  }

  public getSessionsByUser(userId: string): ChatSessionRecord[] {
    return this.data.sessions.filter((s) => s.userId === userId);
  }

  public saveSession(session: ChatSessionRecord): ChatSessionRecord {
    const idx = this.data.sessions.findIndex((s) => s.id === session.id);
    if (idx >= 0) {
      this.data.sessions[idx] = session;
    } else {
      this.data.sessions.push(session);
    }
    this.save(this.data);
    return session;
  }

  // --- Pronunciation Records ---
  public savePronunciation(record: PronunciationRecord): PronunciationRecord {
    this.data.pronunciations.unshift(record);
    if (this.data.pronunciations.length > 100) {
      this.data.pronunciations = this.data.pronunciations.slice(0, 100);
    }
    this.save(this.data);
    return record;
  }

  public getPronunciations(userId: string): PronunciationRecord[] {
    return this.data.pronunciations.filter((p) => p.userId === userId);
  }
}

export const db = new PersistentDatabase();


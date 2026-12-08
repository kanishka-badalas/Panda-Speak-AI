export type LanguageMode = 'hinglish' | 'english' | 'hindi';

export interface User {
  id: string;
  name: string;
  email: string;
  avatar: string;
  languageMode: LanguageMode;
  xp: number;
  gems: number;
  streakCount: number;
  lastActiveDate: string;
  streakFreeze: number;
  hearts: number;
  maxHearts: number;
  level: number;
  league: 'Bronze' | 'Silver' | 'Gold' | 'Diamond';
  createdAt: string;
}

export interface Exercise {
  id: string;
  type: 'SPEAK_SENTENCE' | 'TRANSLATE_HINGLISH' | 'LISTEN_REPEAT' | 'FILL_BLANK' | 'REORDER_SENTENCE';
  prompt: string;
  promptHinglish: string;
  targetSentence: string;
  options?: string[];
  phoneticGuide?: string;
  grammarTip?: string;
  audioHint?: string;
}

export interface Lesson {
  id: string;
  unitId: string;
  title: string;
  titleHinglish: string;
  description: string;
  descriptionHinglish: string;
  xpReward: number;
  order: number;
  exercises: Exercise[];
  isCompleted?: boolean;
  isUnlocked?: boolean;
}

export interface Unit {
  id: string;
  title: string;
  titleHinglish: string;
  description: string;
  descriptionHinglish: string;
  badge: string;
  order: number;
  lessons: Lesson[];
}

export interface GrammarTip {
  hasMistake?: boolean;
  original: string;
  correction: string;
  explanationInRomanHindi: string;
}

export interface VocabularyItem {
  word: string;
  meaningInRomanHindi: string;
  example: string;
}

export interface WritingOutput {
  type: 'email' | 'rewrite' | 'correction' | 'letter' | 'speech' | 'application' | 'general';
  title: string;
  content: string; // The complete, ready-to-copy final output
  subject?: string;
  originalText?: string;
  correctedVersion?: string;
  improvedVersion?: string;
  structureImprovements?: string[];
}

export interface GDEvaluation {
  clarityRating: 'Strong' | 'Average' | 'Needs Improvement';
  reasoningRating: 'Strong' | 'Average' | 'Needs Improvement';
  strongPoints: string[];
  weakPoints: string[];
  counterArgument: string;
  howToExpressBetter: string;
}

export interface GDParticipantMessage {
  name: string;
  role: string; // e.g. 'Challenger', 'Moderator', 'Analyst'
  avatar: string;
  text: string;
}

export interface SpeakingEvaluation {
  fluencyScore: number;       // 0-100
  vocabularyScore: number;    // 0-100
  grammarScore: number;       // 0-100
  pronunciationScore: number; // 0-100
  overallScore: number;       // 0-100
  polishedAnswer?: string;    // Natural, polished version of the user's answer
  feedbackSummary: string;
}

export interface ChatMessage {
  id: string;
  sender: 'user' | 'ai';
  text: string;
  speechText?: string;
  grammarTip?: GrammarTip;
  betterAlternative?: string;
  communicationTip?: string;
  vocabulary?: VocabularyItem[];
  writingOutput?: WritingOutput;
  gdEvaluation?: GDEvaluation;
  gdParticipants?: GDParticipantMessage[];
  speakingEvaluation?: SpeakingEvaluation;
  baoEmotion?: 'happy' | 'thinking' | 'encouraging' | 'celebrating' | 'curious';
  suggestedQuickReplies?: string[];
  timestamp: string;
}

export interface Scenario {
  id: string;
  title: string;
  titleHinglish: string;
  description: string;
  initialMessage: string;
  initialSpeech: string;
  icon: string;
}

export interface WordFeedback {
  word: string;
  spokenWord?: string;
  status: 'correct' | 'minor_error' | 'mispronounced' | 'missing';
  tip?: string;
}

export interface PronunciationResult {
  accuracyScore: number;
  pronunciationScore: number;
  fluencyScore: number;
  grade: 'EXCELLENT' | 'GOOD' | 'NEEDS_PRACTICE';
  feedbackHinglish: string;
  fluencyFeedback: string;
  phoneticTips: string[];
  words: WordFeedback[];
}


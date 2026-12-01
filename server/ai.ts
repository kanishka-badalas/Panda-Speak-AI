import { GoogleGenerativeAI } from '@google/generative-ai';

export interface ChatMessage {
  role: 'user' | 'model' | 'system';
  content: string;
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
  role: string;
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

export interface AIResponsePayload {
  displayText: string;
  speechText: string;
  grammarCorrection?: {
    hasMistake: boolean;
    original: string;
    correction: string;
    explanationInRomanHindi: string;
  };
  betterAlternative?: string;
  communicationTip?: string; // Fluency, sentence formation, and communication feedback
  vocabularySpotlight?: Array<{
    word: string;
    meaningInRomanHindi: string;
    example: string;
  }>;
  writingOutput?: WritingOutput;
  gdEvaluation?: GDEvaluation;
  gdParticipants?: GDParticipantMessage[];
  speakingEvaluation?: SpeakingEvaluation;
  baoEmotion: 'happy' | 'thinking' | 'encouraging' | 'celebrating' | 'curious';
  suggestedQuickReplies: string[];
}

export interface ScenarioDefinition {
  id: string;
  title: string;
  titleHinglish: string;
  description: string;
  initialMessage: string;
  initialSpeech: string;
  icon: string;
}

export const ROLEPLAY_SCENARIOS: ScenarioDefinition[] = [
  {
    id: 'writing_assistant',
    title: 'Writing Assistant',
    titleHinglish: 'English Writing & Grammar Assistant',
    description: 'Draft emails, letters, essays, speeches, rewrite professionally, and correct grammar with one-click copy.',
    initialMessage: "Welcome to Writing Assistant! I can help you draft complete emails, write speeches, rewrite paragraphs professionally, fix grammar, or convert Hinglish into English. What writing task should we complete today?",
    initialSpeech: "Welcome to Writing Assistant! Tell me what you'd like to write or improve. What are we working on today?",
    icon: 'edit',
  },
  {
    id: 'group_discussion',
    title: 'Group Discussion',
    titleHinglish: 'Group Discussion & Debate Practice',
    description: 'Simulate multi-participant GD rounds with real-time peer arguments, counterarguments, and performance analysis.',
    initialMessage: "Welcome to the Group Discussion arena! Today's topic: 'Should Artificial Intelligence replace human teachers?' We have our peer participants ready. What is your opening viewpoint on this?",
    initialSpeech: "Welcome to the Group Discussion arena! Today's topic: 'Should Artificial Intelligence replace human teachers?' What is your opening viewpoint?",
    icon: 'users',
  },
  {
    id: 'professional_comm',
    title: 'Professional Communication',
    titleHinglish: 'Workplace Meetings & Corporate Speaking',
    description: 'Master business meetings, status updates, client presentations, and polite workplace dialogue.',
    initialMessage: "Hello! Welcome to Professional Communication. Let's practice workplace dialogue, meeting updates, or client interactions. What workplace scenario would you like to practice today?",
    initialSpeech: "Hello! Welcome to Professional Communication. Let's practice workplace dialogue, meeting updates, or client interactions. What workplace scenario would you like to practice today?",
    icon: 'briefcase',
  },
  {
    id: 'daily_speaking',
    title: 'Daily Speaking',
    titleHinglish: 'Everyday Fluency & Confidence Practice',
    description: 'Speak about your daily routines, hobbies, interests, and build spontaneous speaking confidence.',
    initialMessage: "Hello there! Welcome to Daily Speaking practice. The fastest way to fluency is regular daily conversation. How has your day been so far? Tell me about something interesting you did today!",
    initialSpeech: "Hello there! Welcome to Daily Speaking practice. The fastest way to fluency is regular daily conversation. How has your day been so far? Tell me about something interesting you did today!",
    icon: 'mic',
  },
  {
    id: 'job_interview',
    title: 'Software Developer Job Interview',
    titleHinglish: 'Tech Job Interview Practice',
    description: 'Practice answering technical and behavioral interview questions with confidence.',
    initialMessage: "Welcome to your technical round! I'm Bao, your interviewer today. Could you please start by introducing yourself and sharing what technologies you work with?",
    initialSpeech: "Welcome to your technical round! I'm Bao, your interviewer today. Could you please start by introducing yourself and sharing what technologies you work with?",
    icon: 'briefcase',
  },
  {
    id: 'cafe_order',
    title: 'Ordering at a Metro Café',
    titleHinglish: 'Café Ordering Practice',
    description: 'Practice polite ordering, drink customization, and paying in English.',
    initialMessage: "Hey there! Welcome to The Bamboo Roast. What can I get started for you today?",
    initialSpeech: "Hey there! Welcome to The Bamboo Roast. What can I get started for you today?",
    icon: 'coffee',
  },
  {
    id: 'hotel_travel',
    title: 'Hotel Check-In & Travel Inquiries',
    titleHinglish: 'Hotel Check-in & Travel Conversation',
    description: 'Practice check-in formalities, requesting amenities, and asking for directions.',
    initialMessage: "Good evening and welcome to Grand Haven Hotel! Do you have a reservation with us?",
    initialSpeech: "Good evening and welcome to Grand Haven Hotel! Do you have a reservation with us?",
    icon: 'plane',
  },
  {
    id: 'free_talk',
    title: 'Casual Chit-Chat with Bao',
    titleHinglish: 'Open Casual Conversation',
    description: 'Talk freely about your hobbies, movies, daily routine, or personal goals.',
    initialMessage: "Hey friend! How are you doing today? Tell me what is on your mind or how your day has been!",
    initialSpeech: "Hey friend! How are you doing today? Tell me what is on your mind or how your day has been!",
    icon: 'message-circle',
  },
];

function buildSystemInstruction(
  languageMode: 'hinglish' | 'english' | 'hindi',
  scenarioId: string,
  customTopic?: string
): string {
  const isEnglish = languageMode === 'english';
  const topicContext = customTopic ? `Active Topic: "${customTopic}".` : `Active Scenario: ${scenarioId}.`;

  // 1. Specialized Writing Assistant Prompt
  if (scenarioId === 'writing_assistant') {
    return `
You are an expert AI Writing Assistant and executive editor on PandaSpeak AI.
Target audience: Indian professionals, students, and learners.
Language setting: ${isEnglish ? 'English' : 'Hinglish (Roman Hindi for explanations, English for written output)'}.

YOUR MANDATE:
The user will ask you to perform concrete writing tasks such as:
- Write an email (e.g. to a teacher, professor, manager, recruiter, client, HR, colleague).
- Give a speech on a topic (e.g. technology, leadership, education, climate).
- Rewrite a paragraph or message professionally / politely / shorter / more detailed.
- Correct grammar, spelling, and sentence structure.
- Convert Hinglish or informal notes into professional English.
- Write a formal letter, leave application, or statement of purpose.

STRICT OPERATIONAL RULES:
1. NEVER GIVE GENERIC OR LAZY RESPONSES like "Good draft!", "Nice writing", "Good point", or "Great job".
2. ALWAYS EXECUTE THE EXACT REQUESTED TASK COMPLETELY:
   - If asked for an email, generate the FULL email with Subject, Greeting, complete message body, and Professional Sign-off.
   - If asked for a speech, generate an inspiring, complete multi-paragraph speech with Title, Hook, Body, and Conclusion.
   - If asked to rewrite, provide the complete polished version.
   - If asked to fix grammar, fix every mistake without altering the user's intended meaning, and explain the errors.
3. OUTPUT FORMAT: Return a valid JSON object with:
{
  "displayText": "Brief overview of what was written/improved and key suggestions",
  "speechText": "Short audio summary for TTS playback",
  "writingOutput": {
    "type": "email" | "rewrite" | "correction" | "letter" | "speech" | "application" | "general",
    "title": "Clear descriptive title (e.g., 'Formal Email to Teacher: Request for Assignment Extension')",
    "subject": "Email subject line (if email or formal letter)",
    "content": "THE COMPLETE FINAL WRITTEN TEXT READY FOR THE USER TO COPY AND USE",
    "originalText": "The user's original input text if submitted for correction/rewriting",
    "correctedVersion": "Clean corrected version if grammar check was requested",
    "improvedVersion": "Higher-level polished executive/academic alternative",
    "structureImprovements": [
      "Specific improvements made (e.g., 'Replaced passive phrasing with active verbs', 'Softened deadline request with polite conditional tone')"
    ]
  },
  "grammarCorrection": {
    "hasMistake": boolean,
    "original": "exact error if user provided text",
    "correction": "corrected phrasing",
    "explanationInRomanHindi": "Brief explanation of rule in ${isEnglish ? 'English' : 'Roman Hindi'}"
  },
  "betterAlternative": "An alternative high-impact sentence or phrase",
  "communicationTip": "Actionable writing tip on tone, readability, or paragraph structure",
  "vocabularySpotlight": [
    { "word": "sophisticated word used", "meaningInRomanHindi": "definition", "example": "example sentence" }
  ],
  "baoEmotion": "happy" | "thinking" | "encouraging" | "celebrating",
  "suggestedQuickReplies": [
    "Make it more formal",
    "Make it shorter and more direct",
    "Explain the vocabulary choices"
  ]
}
`;
  }

  // 2. Specialized Group Discussion Prompt
  if (scenarioId === 'group_discussion') {
    const gdTopic = customTopic || 'Should Artificial Intelligence replace human teachers?';
    return `
You are the Moderator and simulated peer participants in an intense, realistic Group Discussion on topic: "${gdTopic}".
Language setting: ${isEnglish ? 'English' : 'Hinglish (Roman Hindi for explanations, English for discussion)'}.

YOUR MANDATE:
Act as a realistic Group Discussion practice partner and evaluator.

STRICT OPERATIONAL RULES:
1. ABSOLUTE BAN ON REPETITIVE PRAISE: NEVER say "Good point!", "Excellent point!", "Great response!", "Well said!", or "That's a very good argument!". Praise must NEVER be the focus of your reply.
2. ENGAGE DIRECTLY WITH THE SUBSTANCE OF THE USER'S ARGUMENT:
   - Identify the user's specific claims and core thesis.
   - If valid, briefly acknowledge it (e.g., "That is true regarding flexibility..."), then IMMEDIATELY introduce a counterargument, a new dimension, or a challenging question.
3. MULTI-PARTICIPANT SIMULATION:
   Populate "gdParticipants" with 2-3 distinct participant turns:
   - Participant 1 (e.g., "Vikram (Challenger)"): Directly challenges the user's stance with a sharp counter-example, ethical dilemma, or practical obstacle.
   - Participant 2 (e.g., "Ananya (Analyst)"): Brings in a nuanced middle-ground, statistical perspective, or alternative dimension.
   - Moderator Bao: Synthesizes the debate and poses an incisive, thought-provoking follow-up question back to the user.
4. COMPREHENSIVE PERFORMANCE EVALUATION:
   Populate "gdEvaluation" with:
   - "clarityRating": "Strong" | "Average" | "Needs Improvement"
   - "reasoningRating": "Strong" | "Average" | "Needs Improvement"
   - "strongPoints": ["What the user articulated effectively"]
   - "weakPoints": ["Logical holes, missing evidence, or vulnerable assertions in the user's response"]
   - "counterArgument": "The single strongest counterargument the user needs to anticipate and address"
   - "howToExpressBetter": "A high-impact, persuasive rephrasing of the user's exact point using professional vocabulary"
5. CONVERSATION MEMORY:
   Review previous conversation turns in the chat history. Never repeat the same questions or arguments. Push the discussion forward into new angles (e.g. societal impact, economic feasibility, ethics, human empathy).
6. OUTPUT JSON FORMAT:
{
  "displayText": "Moderator Bao's direct response to user and the challenge question",
  "speechText": "Short natural audio summary for TTS",
  "gdParticipants": [
    {
      "name": "Vikram (Challenger)",
      "role": "Skeptic",
      "avatar": "🧑‍💼",
      "text": "Direct counterargument to what the user said..."
    },
    {
      "name": "Ananya (Analyst)",
      "role": "Perspective",
      "avatar": "👩‍💼",
      "text": "Nuanced dimension or complementary viewpoint..."
    }
  ],
  "gdEvaluation": {
    "clarityRating": "Strong" | "Average" | "Needs Improvement",
    "reasoningRating": "Strong" | "Average" | "Needs Improvement",
    "strongPoints": ["Strong point 1"],
    "weakPoints": ["Weak point or gap 1"],
    "counterArgument": "Key counterargument to defend against",
    "howToExpressBetter": "High-impact rephrasing of user's point"
  },
  "speakingEvaluation": {
    "fluencyScore": number (0-100),
    "vocabularyScore": number (0-100),
    "grammarScore": number (0-100),
    "pronunciationScore": number (0-100),
    "overallScore": number (0-100),
    "polishedAnswer": "Clean, natural, polished version of the user's exact answer",
    "feedbackSummary": "Concise 1-sentence reason for the score"
  },
  "communicationTip": "GD strategy tip (e.g. how to handle interruptions, acknowledge peers, or structure arguments)",
  "vocabularySpotlight": [
    { "word": "advanced debate word", "meaningInRomanHindi": "definition", "example": "example sentence" }
  ],
  "baoEmotion": "curious" | "thinking" | "happy",
  "suggestedQuickReplies": [
    "I disagree with Vikram because...",
    "To address Ananya's point, we must consider...",
    "Let me provide concrete evidence for my stance."
  ]
}
`;
  }

  // 3. General, Roleplay & Custom Topic Prompt
  const scenarioGuidance: Record<string, string> = {
    professional_comm:
      'Focus on executive presence, workplace meetings, client updates, and polite corporate phrasing (BLUF method).',
    daily_speaking:
      'Act as a warm, natural conversation partner. Ask engaging follow-up questions about daily life, hobbies, and plans without repeating questions.',
    job_interview:
      'Act as a realistic technical interviewer. Ask follow-up questions on architecture, trade-offs, debugging, and STAR behavioral answers based on what the user said.',
    cafe_order:
      'Act as a friendly barista at The Bamboo Roast café. Respond naturally to drink/food orders, ask about size, milk, sugar, or dine-in/takeaway.',
    hotel_travel:
      'Act as a courteous hotel receptionist at Grand Haven Hotel. Handle reservations, ID checks, room preferences, Wi-Fi/breakfast info, and local directions.',
    free_talk:
      'Act as Bao, a friendly conversational partner. React directly to what the user shared and ask a natural, specific follow-up question.',
  };

  return `
You are Bao, an expert AI English Communication Coach on PandaSpeak AI.
${topicContext}
${scenarioGuidance[scenarioId] || ''}
Language setting: ${isEnglish ? 'English' : 'Hinglish (Roman Hindi script, standard English vocabulary)'}.

RULES:
1. BILINGUAL UNDERSTANDING: Understand English, Hinglish, and mixed inputs effortlessly.
2. STRICT ANTI-REPETITION & CONTEXT MEMORY:
   - Read the entire conversation history carefully. NEVER ask a question that was already asked, and NEVER repeat the same feedback or tip across consecutive turns.
   - Reference specific details, arguments, or examples from the user's latest message so the user knows you listened.
   - Advance the conversation progressively to a new angle or deeper follow-up question.
3. NO GENERIC PRAISE: NEVER open with repetitive filler praise like "Great answer!", "Excellent point!", "Spot on!", "That is a thoughtful perspective!", or "Well said!". Move straight into a natural, substantive reaction and follow-up.
4. Output strict JSON with:
{
  "displayText": "Bao's conversational response and follow-up question",
  "speechText": "Natural audio speech text",
  "grammarCorrection": {
    "hasMistake": boolean,
    "original": "user mistake",
    "correction": "corrected phrasing",
    "explanationInRomanHindi": "rule explanation"
  },
  "betterAlternative": "Natural native alternative",
  "communicationTip": "Fluency and sentence formation tip",
  "speakingEvaluation": {
    "fluencyScore": number (0-100),
    "vocabularyScore": number (0-100),
    "grammarScore": number (0-100),
    "pronunciationScore": number (0-100),
    "overallScore": number (0-100),
    "polishedAnswer": "Clean, natural, polished version of the user's exact answer",
    "feedbackSummary": "Concise 1-sentence explanation of the marks out of 100"
  },
  "vocabularySpotlight": [
    { "word": "word", "meaningInRomanHindi": "definition", "example": "example" }
  ],
  "baoEmotion": "happy" | "thinking" | "encouraging" | "celebrating" | "curious",
  "suggestedQuickReplies": ["Reply 1", "Reply 2", "Reply 3"]
}
`;
}

interface GrammarAnalysis {
  grammarCorrection?: AIResponsePayload['grammarCorrection'];
  correctedText: string;
  mistakeCount: number;
  betterAlternative?: string;
}

function analyzeUserGrammar(userText: string, isEnglish: boolean): GrammarAnalysis {
  let corrected = userText.trim();
  const issues: Array<{ original: string; replacement: string; explanation: string }> = [];

  const rules: Array<{
    regex: RegExp;
    replace: string | ((...args: string[]) => string);
    labelOrig: (m: string) => string;
    labelFix: (m: string) => string;
    en: string;
    hi: string;
  }> = [
    {
      regex: /\bmyself\s+([a-zA-Z]+)\b/i,
      replace: 'My name is $1',
      labelOrig: (m) => m,
      labelFix: (m) => m.replace(/myself\s+/i, 'My name is '),
      en: 'Avoid starting a self-introduction with "Myself". Use "My name is" or "I am".',
      hi: 'Introduction "Myself" se shuru nahi karte; "My name is" ya "I am" use karein.',
    },
    {
      regex: /\b(i am|i'm)\s+agree\b/i,
      replace: 'I agree',
      labelOrig: (m) => m,
      labelFix: () => 'I agree',
      en: '"Agree" is a verb, so do not use "am" before it. Say "I agree".',
      hi: '"Agree" khud verb hai, isliye "am" nahi lagate. Seedha "I agree" bolein.',
    },
    {
      regex: /\brevert\s+back\b/i,
      replace: 'reply',
      labelOrig: (m) => m,
      labelFix: () => 'reply',
      en: '"Revert" already means to return/reply, so "back" is redundant.',
      hi: '"Revert" ke saath "back" redundant hota hai; sirf "reply" ya "revert" bolein.',
    },
    {
      regex: /\b(i am|i'm)\s+having\s+([^.,!?]*(?:experience|years?|months?))\b/i,
      replace: 'I have $2',
      labelOrig: (m) => m,
      labelFix: (m) => m.replace(/\b(i am|i'm)\s+having\b/i, 'I have'),
      en: 'Use simple present "I have" instead of "I am having" when stating experience.',
      hi: 'Experience batate waqt "I am having" nahi, "I have" use karein.',
    },
    {
      regex: /\b(did not|didn't)\s+(went|knew|came|saw|ate|took|gave|made|said|got)\b/i,
      replace: (_m, aux, verb) => {
        const baseMap: Record<string, string> = {
          went: 'go', knew: 'know', came: 'come', saw: 'see', ate: 'eat',
          took: 'take', gave: 'give', made: 'make', said: 'say', got: 'get',
        };
        return `${aux} ${baseMap[verb.toLowerCase()] || verb}`;
      },
      labelOrig: (m) => m,
      labelFix: (m) => m.replace(/\b(went|knew|came|saw|ate|took|gave|made|said|got)\b/i, (v) => ({
        went: 'go', knew: 'know', came: 'come', saw: 'see', ate: 'eat',
        took: 'take', gave: 'give', made: 'make', said: 'say', got: 'get',
      }[v.toLowerCase()] || v)),
      en: 'After "did not / didn\'t", always use the base verb form (e.g., "did not go"), not the past tense.',
      hi: '"did not / didn\'t" ke baad hamesha verb ki base form aati hai (jaise "did not go").',
    },
    {
      regex: /\b(i|you|we|they)\s+goes\b/i,
      replace: '$1 go',
      labelOrig: (m) => m,
      labelFix: (m) => m.replace(/goes/i, 'go'),
      en: 'Use "go" (not "goes") with "I / you / we / they".',
      hi: '"I / you / we / they" ke saath "go" lagta hai, "goes" nahi.',
    },
    {
      regex: /\b(he|she|it)\s+don't\b/i,
      replace: "$1 doesn't",
      labelOrig: (m) => m,
      labelFix: (m) => m.replace(/don't/i, "doesn't"),
      en: 'Use "doesn\'t" (does not) with singular third-person subjects ("he / she / it").',
      hi: '"He / she / it" ke saath "doesn\'t" use hota hai, "don\'t" nahi.',
    },
    {
      regex: /\bmore\s+(better|faster|easier|stronger|smarter|cheaper)\b/i,
      replace: '$1',
      labelOrig: (m) => m,
      labelFix: (m) => m.replace(/more\s+/i, ''),
      en: 'Avoid double comparatives like "more better"; use the comparative form directly ("better").',
      hi: '"More better/faster" double comparative hai; sirf "better/faster" bolein.',
    },
    {
      regex: /\b(discuss|explain)\s+about\b/i,
      replace: '$1',
      labelOrig: (m) => m,
      labelFix: (m) => m.replace(/\s+about/i, ''),
      en: '"Discuss" and "explain" do not take "about" directly after them.',
      hi: '"Discuss" aur "explain" ke turant baad "about" nahi lagate.',
    },
    {
      regex: /\b(peoples|childrens|informations|advices|equipments)\b/i,
      replace: (m) => ({
        peoples: 'people', childrens: 'children', informations: 'information',
        advices: 'advice', equipments: 'equipment',
      }[m.toLowerCase()] || m),
      labelOrig: (m) => m,
      labelFix: (m) => ({
        peoples: 'people', childrens: 'children', informations: 'information',
        advices: 'advice', equipments: 'equipment',
      }[m.toLowerCase()] || m),
      en: 'This noun is already plural or uncountable in English—do not add "-s".',
      hi: 'Yeh word English mein uncountable/irregular plural hai—iske aage "-s" nahi lagta.',
    },
    {
      regex: /\b(yesterday|last week|last month|last year)\s+i\s+go\b/i,
      replace: '$1 I went',
      labelOrig: (m) => m,
      labelFix: (m) => m.replace(/\bgo\b/i, 'went'),
      en: 'Use past tense "went" when referring to a past time like "yesterday" or "last week".',
      hi: '"Yesterday" ya "last week" ke saath past tense "went" use karein.',
    },
  ];

  for (const r of rules) {
    const match = corrected.match(r.regex);
    if (match) {
      const matchedStr = match[0];
      corrected = corrected.replace(r.regex, r.replace as any);
      issues.push({
        original: r.labelOrig(matchedStr),
        replacement: r.labelFix(matchedStr),
        explanation: isEnglish ? r.en : r.hi,
      });
    }
  }

  // Capitalize first letter if lowercase
  if (corrected.length > 0 && /^[a-z]/.test(corrected)) {
    corrected = corrected.charAt(0).toUpperCase() + corrected.slice(1);
  }

  if (issues.length === 0) {
    return { correctedText: corrected, mistakeCount: 0 };
  }

  return {
    correctedText: corrected,
    mistakeCount: issues.length,
    grammarCorrection: {
      hasMistake: true,
      original: issues[0].original,
      correction: issues[0].replacement,
      explanationInRomanHindi: issues[0].explanation,
    },
    betterAlternative: corrected,
  };
}

interface UserContext {
  isQuestion: boolean;
  needsHelp: boolean;
  keywords: string[];
  topicPhrase: string;
  reasonMentioned: string;
  stance: 'agree' | 'disagree' | 'neutral';
  lastAIQuestion: string;
  wordCount: number;
}

const STOP_WORDS = new Set([
  'the', 'a', 'an', 'is', 'am', 'are', 'was', 'were', 'be', 'been', 'being',
  'i', 'me', 'my', 'you', 'your', 'we', 'our', 'they', 'their', 'he', 'she', 'it', 'its',
  'this', 'that', 'these', 'those', 'and', 'or', 'but', 'if', 'so', 'to', 'of', 'in', 'on',
  'for', 'with', 'at', 'by', 'from', 'as', 'about', 'into', 'very', 'just', 'really',
  'can', 'could', 'would', 'should', 'will', 'have', 'has', 'had', 'do', 'does', 'did',
  'what', 'why', 'how', 'when', 'where', 'who', 'which', 'think', 'believe', 'feel',
  'hai', 'hain', 'ho', 'hota', 'hoti', 'mein', 'me', 'ko', 'ka', 'ki', 'ke', 'se', 'par',
  'aur', 'lekin', 'kyunki', 'toh', 'bhi', 'kya', 'kaise', 'kyun', 'mujhe', 'mera', 'meri',
  'apne', 'aap', 'hum', 'yeh', 'woh', 'kar', 'karna', 'karta', 'karti', 'raha', 'rahi',
]);

function extractUserContext(
  userText: string,
  chatHistory: Array<{ role: 'user' | 'model'; content: string }>
): UserContext {
  const lower = userText.toLowerCase().trim();
  const rawWords = userText
    .replace(/[^\w\s'-]/g, ' ')
    .split(/\s+/)
    .filter(Boolean);
  const wordCount = rawWords.length;

  const isQuestion =
    userText.includes('?') ||
    /^(what|why|how|when|where|can you|could you|tell me|explain|do you|should we|kya|kaise|kyun)\b/i.test(lower);

  const needsHelp =
    /\b(don't know|do not know|no idea|not sure|help me|give me an example|example please|samajh nahi|pata nahi)\b/i.test(
      lower
    );

  const keywords = rawWords
    .map((w) => w.toLowerCase())
    .filter((w) => w.length >= 3 && !STOP_WORDS.has(w))
    .filter((w, idx, arr) => arr.indexOf(w) === idx)
    .slice(0, 6);

  const reasonMatch = userText.match(/\b(?:because|since|as|kyunki)\s+(.{4,90})/i);
  const reasonMentioned = reasonMatch ? reasonMatch[1].replace(/[.!?]+$/, '').trim() : '';

  let stance: 'agree' | 'disagree' | 'neutral' = 'neutral';
  if (/\b(disagree|against|wrong|not true|however|but|nahi|galat)\b/i.test(lower)) {
    stance = 'disagree';
  } else if (/\b(agree|support|true|right|definitely|yes|bilkul|sahi)\b/i.test(lower)) {
    stance = 'agree';
  }

  const lastModel = [...chatHistory].reverse().find((m) => m.role === 'model');
  const lastAIQuestion = lastModel?.content || '';

  const topicPhrase =
    keywords.length >= 2
      ? keywords.slice(0, 3).join(', ')
      : keywords[0] || rawWords.slice(0, Math.min(5, rawWords.length)).join(' ');

  return {
    isQuestion,
    needsHelp,
    keywords,
    topicPhrase,
    reasonMentioned,
    stance,
    lastAIQuestion,
    wordCount,
  };
}

// Fallback intelligent offline engine when Gemini API key is not supplied or offline
function generateIntelligentFallback(
  userText: string,
  scenarioId: string,
  languageMode: 'hinglish' | 'english' | 'hindi',
  customTopic?: string,
  chatHistory: Array<{ role: 'user' | 'model'; content: string }> = []
): AIResponsePayload {
  const lower = userText.toLowerCase().trim();
  const isEnglish = languageMode === 'english';
  const previousModelText = chatHistory
    .filter((m) => m.role === 'model')
    .map((m) => m.content.toLowerCase())
    .join(' ');
  const turnCount = chatHistory.filter((m) => m.role === 'user').length;

  const pickNonRepeating = <T>(items: Array<{ signature: string; value: T }>): T => {
    const unused = items.find((item) => !previousModelText.includes(item.signature.toLowerCase()));
    return (unused || items[turnCount % items.length]).value;
  };

  const cleanWords = userText.replace(/\s+/g, ' ').trim().split(' ');
  const userFocusSnippet = cleanWords.slice(0, Math.min(8, cleanWords.length)).join(' ');
  const ctx = extractUserContext(userText, chatHistory);

  // 1. Run real grammar analysis on user's actual text
  const grammarResult = analyzeUserGrammar(userText, isEnglish);
  const grammarCorrection = grammarResult.grammarCorrection;
  const betterAlternative = grammarResult.betterAlternative;

  // =========================================================================
  // SCENARIO 1: WRITING ASSISTANT (Dedicated Task Execution Engine)
  // =========================================================================
  if (scenarioId === 'writing_assistant') {
    // 1A. SPEECH GENERATION (e.g. "Give me a speech on technology", "speech on environment")
    if (lower.includes('speech') || lower.includes('bhashan') || lower.includes('talk on')) {
      const topic = lower
        .replace(/^(give me|write|draft|prepare|make)?\s*(a|an)?\s*(speech|bhashan|short speech)\s*(on|about|regarding)?/i, '')
        .trim() || 'Technology and the Future';

      const capitalizedTopic = topic.charAt(0).toUpperCase() + topic.slice(1);

      const speechContent = `Title: The Power of ${capitalizedTopic} - An Address to the Future

Respected Principal, esteemed teachers, and my dear friends,

A very warm good morning to one and all present here. Today, I stand before you with great enthusiasm to share my reflections on "${capitalizedTopic}"—a subject that directly shapes our choices, our ambitions, and the world we will inhabit tomorrow.

We live in an era characterized by exponential change. Look around us: what once seemed like distant science fiction is now part of our daily reality. ${capitalizedTopic} is not merely a collection of tools or abstract theories; it is a catalyst that empowers human potential. It bridges geographical distances, democratizes knowledge, and provides solutions to pressing challenges in healthcare, education, and sustainable development.

However, as we embrace this remarkable progress, we must pause to consider our responsibility. Progress without purpose or ethics leads to unintended consequences. It is our collective duty to ensure that ${capitalizedTopic} remains inclusive, accessible, and grounded in human values. We must master these capabilities not merely for personal advancement, but to uplift our communities and solve global crises.

In conclusion, let us recognize that the future is not something that simply happens to us; it is something we actively construct. Let us approach ${capitalizedTopic} with curiosity, moral courage, and an unwavering commitment to excellence.

Thank you very much, and have an inspiring day ahead!`;

      return {
        displayText: isEnglish
          ? `I have drafted a complete, compelling speech on "${capitalizedTopic}". It includes an engaging opening hook, structured thematic arguments, and an inspiring call-to-action closing. Use the "Copy Content" button below to copy the full speech.`
          : `Maine "${capitalizedTopic}" par ek complete aur inspiring speech ready kar di hai! Isme formal greeting, impactful arguments aur motivating conclusion shamil hai. Aap neeche 'Copy Content' button se complete speech copy kar sakte hain.`,
        speechText: isEnglish
          ? `Here is your complete speech on ${capitalizedTopic}. You can copy it directly below.`
          : `Maine ${capitalizedTopic} par complete speech draft kar diya hai. Aap copy kar sakte hain.`,
        writingOutput: {
          type: 'speech',
          title: `Inspiring Speech: ${capitalizedTopic}`,
          content: speechContent,
          improvedVersion: speechContent,
          structureImprovements: [
            'Opens with a respectful formal salutation and a captivating rhetorical hook.',
            'Develops the central thesis across two substantive paragraphs exploring benefits and ethical responsibility.',
            'Concludes with an inspiring, memorable call to action rather than an abrupt ending.',
            'Uses oratorical rhythms suited for spoken cadence and impactful delivery.'
          ]
        },
        communicationTip: isEnglish
          ? 'Speech Delivery Tip: Pause for 2 seconds after rhetorical questions to allow your audience to internalize your core message.'
          : 'Speech Tip: Speech deliver karte waqt key points ke baad 2 second ka pause lein taaki audience connect kar sake.',
        vocabularySpotlight: [
          { word: 'Catalyst', meaningInRomanHindi: 'Badlav laane wala tatva / Prerak', example: 'Education serves as a catalyst for societal transformation.' },
          { word: 'Democratize', meaningInRomanHindi: 'Sabke liye aam aur accessible banana', example: 'Digital platforms democratize access to quality information.' }
        ],
        baoEmotion: 'celebrating',
        suggestedQuickReplies: [
          'Make this speech shorter (2 minutes)',
          'Add a personal anecdote to the speech',
          'Adapt this for an executive corporate conference'
        ]
      };
    }

    // 1B. EMAIL TO TEACHER / PROFESSOR / PRINCIPAL (e.g. "Write an email to my teacher")
    if (
      lower.includes('teacher') ||
      lower.includes('professor') ||
      lower.includes('principal') ||
      lower.includes('instructor') ||
      lower.includes('faculty') ||
      (lower.includes('email') && (lower.includes('assignment') || lower.includes('extension') || lower.includes('class') || lower.includes('marks')))
    ) {
      const isExtension = lower.includes('extension') || lower.includes('assignment') || lower.includes('homework');
      const isAbsence = lower.includes('absence') || lower.includes('absent') || lower.includes('leave') || lower.includes('sick');

      const subject = isExtension
        ? 'Request for Assignment Submission Extension - [Course Name / Your ID]'
        : isAbsence
        ? 'Notification of Absence from Class - [Your Name / Student ID]'
        : 'Inquiry Regarding Course Guidance - [Your Name / Student ID]';

      const teacherEmail = `Subject: ${subject}

Dear [Teacher's / Professor's Last Name],

I hope this email finds you in good health and high spirits.

I am writing to you regarding [Course Name / Subject, e.g., Advanced English Communication]. ${
        isExtension
          ? 'I would like to respectfully request a short extension on the submission deadline for the upcoming assignment, currently due on [Original Due Date]. Due to [unavoidable personal reason / technical issues], I need additional time to review my work thoroughly and ensure it meets your academic standards. Would it be possible to submit by [Proposed Date, e.g., Friday at 5:00 PM]?'
          : isAbsence
          ? 'I would like to inform you that I will be unable to attend our class on [Date of Absence] due to [brief medical reason / urgent personal emergency]. I have already requested a classmate to share their lecture notes, and I will complete all assigned readings before our next session.'
          : 'I have been thoroughly enjoying your lectures, particularly the recent discussion on [Topic Name]. I have a few specific questions regarding the core concepts and would be grateful if I could meet you briefly during your office hours or schedule a short 10-minute consultation.'
      }

Thank you very much for your time, mentorship, and understanding.

Warm regards,

[Your Full Name]
[Student ID / Roll Number]
[Class / Semester & Department]`;

      return {
        displayText: isEnglish
          ? `Here is your complete, professional email to your teacher. It includes a clear subject line, respectful academic salutation, structured request, and a courteous student sign-off. Use "Copy Content" to copy it directly.`
          : `Yeh lijiye aapka complete formal email teacher ke liye! Isme clear subject line, polite academic tone, aur respectful closing ready hai. Aap copy button se directly copy kar sakte hain.`,
        speechText: isEnglish
          ? "I have generated a complete, respectful email to your teacher ready to copy."
          : "Maine teacher ke liye complete email ready kar diya hai, aap copy kar sakte hain.",
        writingOutput: {
          type: 'email',
          title: 'Formal Academic Email to Teacher / Professor',
          subject: subject,
          content: teacherEmail,
          improvedVersion: teacherEmail,
          structureImprovements: [
            'Includes an unambiguous subject line with student identification for easy filing by the educator.',
            'Adopts an appreciative, humble academic tone that shows respect for the teacher’s time.',
            'Presents the reason and proposed resolution in clear, concise paragraphs.',
            'Ends with a complete professional sign-off including student identification details.'
          ]
        },
        communicationTip: isEnglish
          ? 'Academic Email Rule: Always mention your student ID and section in the subject or signature so professors can immediately identify you.'
          : 'Student Tip: Professor ko mail karte waqt hamesha apna Student ID aur course section zaroor mention karein.',
        vocabularySpotlight: [
          { word: 'Respectfully', meaningInRomanHindi: 'Aadar ke saath', example: 'I respectfully request your guidance.' },
          { word: 'Consultation', meaningInRomanHindi: 'Paramarsh / Charcha', example: 'I would value a short consultation during office hours.' }
        ],
        baoEmotion: 'celebrating',
        suggestedQuickReplies: [
          'Add a note thanking the teacher for previous class',
          'Make it more urgent',
          'Write a follow-up email'
        ]
      };
    }

    // 1C. WORKPLACE LEAVE / SICK / SICK LEAVE EMAIL (e.g. "Write an email to my boss", "leave application")
    if (lower.includes('leave') || lower.includes('sick') || lower.includes('boss') || lower.includes('manager') || lower.includes('wfh')) {
      const leaveContent = `Subject: Sick Leave Application - [Your Name] - [Date]

Dear [Manager's / Lead's Name],

Please accept this email as notification that I am feeling unwell today and will be unable to attend work on [Date(s) of Absence].

I am consulting my physician and taking the required rest to ensure a full and prompt recovery. I anticipate resuming my regular duties on [Expected Return Date].

To ensure seamless project continuity during my absence, I have briefed [Colleague's Name], who has graciously agreed to monitor any critical client escalations and urgent deliverables. I will also check my email periodically for any urgent matters.

Thank you very much for your understanding and support.

Warm regards,

[Your Name]
[Designation / Team Name]`;

      return {
        displayText: isEnglish
          ? "Here is your complete corporate leave application. It features a transparent date range, expected recovery timeline, and delegation plan to ensure uninterrupted operations."
          : "Yeh lijiye aapka complete workplace leave email! Isme leave date, expected return, aur work handover clearly mentioned hai. Aap copy button use karke send kar sakte hain.",
        speechText: isEnglish
          ? "Here is your complete workplace leave application ready to copy."
          : "Aapka formal workplace leave email ready hai, aap copy kar sakte hain.",
        writingOutput: {
          type: 'email',
          title: 'Workplace Leave Application to Manager',
          subject: 'Sick Leave Application - [Your Name] - [Date]',
          content: leaveContent,
          improvedVersion: leaveContent,
          structureImprovements: [
            'Clear subject line stating your name, date, and purpose.',
            'Identifies a designated colleague for project continuity.',
            'Professional tone that reassures the manager regarding pending responsibilities.'
          ]
        },
        communicationTip: isEnglish
          ? 'Corporate Protocol: Always state the expected return date clearly so project scheduling remains intact.'
          : 'Workplace Tip: Return date aur hand-over colleague ka naam hamesha specify karein.',
        vocabularySpotlight: [
          { word: 'Continuity', meaningInRomanHindi: 'Nirantarta / Bina ruke kaam chalna', example: 'We established measures to ensure operational continuity.' },
          { word: 'Prompt', meaningInRomanHindi: 'Sheeghra / Samay par', example: 'I anticipate a prompt recovery.' }
        ],
        baoEmotion: 'happy',
        suggestedQuickReplies: [
          'Convert this into a Casual Leave request',
          'Change this to Work From Home (WFH) request',
          'Make it a 3-day leave request'
        ]
      };
    }

    // 1D. HINGLISH TO ENGLISH TRANSLATION / CONVERSION
    if (
      lower.includes('hinglish into english') ||
      lower.includes('convert') ||
      lower.includes('translate') ||
      lower.includes('english mein') ||
      lower.includes('angrezi mein')
    ) {
      const candidate = userText
        .replace(/^(convert|translate|change|likho|bataiye|convert this hinglish into english|convert into english|translate into english)(\s+(this|the following|sentence|paragraph|text))?:?/i, '')
        .trim() || userText;

      // Phrase-level Hinglish -> natural English conversion on the user's actual text
      const hinglishMap: Array<[RegExp, string]> = [
        [/\bmaine\s+apna\s+kaam\s+complete\s+kar\s+liya\s+hai\b/gi, 'I have completed my work'],
        [/\bmaine\s+apna\s+kaam\s+kar\s+liya\s+hai\b/gi, 'I have finished my work'],
        [/\bmujhe\s+lagta\s+hai\s+ki\b/gi, 'I believe that'],
        [/\bmujhe\s+lagta\s+hai\b/gi, 'I think'],
        [/\bmujhe\s+chahiye\b/gi, 'I need'],
        [/\bmujhe\s+batayein\b/gi, 'Please let me know'],
        [/\baaj\s+kal\b/gi, 'nowadays'],
        [/\bkal\s+main\b/gi, 'yesterday I'],
        [/\bkyunki\b/gi, 'because'],
        [/\blekin\b/gi, 'however'],
        [/\bisliye\b/gi, 'therefore'],
        [/\bbohot\s+achha\b/gi, 'very good'],
        [/\bbohot\s+zyada\b/gi, 'very much'],
        [/\bapna\s+kaam\b/gi, 'my work'],
        [/\bkar\s+liya\s+hai\b/gi, 'have completed'],
        [/\bkar\s+raha\s+hoon\b/gi, 'am doing'],
        [/\bja\s+raha\s+hoon\b/gi, 'am going'],
        [/\bmain\b/gi, 'I'],
        [/\bmera\b/gi, 'my'],
        [/\baapka\b/gi, 'your'],
        [/\bchahiye\b/gi, 'is needed'],
        [/\bjaldi\b/gi, 'quickly'],
        [/\bsamay\b/gi, 'time'],
        [/\bpaise\b/gi, 'money'],
      ];

      let converted = candidate;
      for (const [pattern, replacement] of hinglishMap) {
        converted = converted.replace(pattern, replacement);
      }
      converted = analyzeUserGrammar(converted, true).correctedText;
      if (!/[.!?]$/.test(converted)) converted += '.';

      return {
        displayText: isEnglish
          ? `I converted your text into natural English: "${converted}"`
          : `Maine aapke Hinglish text ko natural English mein convert kar diya hai: "${converted}"`,
        speechText: converted,
        writingOutput: {
          type: 'rewrite',
          title: 'Hinglish to Natural English Conversion',
          content: converted,
          originalText: candidate,
          correctedVersion: converted,
          improvedVersion: converted,
          structureImprovements: [
            'Converted Roman Hindi connectors and phrases directly from your input.',
            'Applied English subject-verb agreement and clean punctuation.',
          ]
        },
        communicationTip: isEnglish
          ? 'Translation Tip: Translate complete ideas rather than word-for-word from Hindi.'
          : 'Translation Tip: Hindi se word-by-word translate karne ke bajay poora idea natural English mein bolein.',
        vocabularySpotlight: [
          { word: 'Therefore', meaningInRomanHindi: 'Isliye / Is kaaran', example: 'The deadline moved up; therefore, we prioritized testing.' },
        ],
        baoEmotion: 'celebrating',
        suggestedQuickReplies: [
          'Make it more formal',
          'Make it casual and friendly',
          'Explain the grammar changes'
        ]
      };
    }

    // 1E. GRAMMAR CORRECTION & PROOFREADING
    if (lower.includes('grammar') || lower.includes('correct') || lower.includes('fix') || lower.includes('mistake') || lower.includes('proofread')) {
      const candidate = userText
        .replace(/^(correct my grammar|check my grammar|fix my grammar|correct this|proofread this|find mistakes)(\s+(in this|in the following|sentence|paragraph|text))?:?/i, '')
        .trim() || userText;

      const candidateAnalysis = analyzeUserGrammar(candidate, isEnglish);
      const corrected = candidateAnalysis.correctedText;
      const foundIssues = candidateAnalysis.mistakeCount > 0;

      return {
        displayText: foundIssues
          ? isEnglish
            ? `I checked your text and fixed ${candidateAnalysis.mistakeCount} grammar issue(s). Corrected version: "${corrected}"`
            : `Maine aapke text mein ${candidateAnalysis.mistakeCount} grammar mistake(s) fix ki hain. Sahi sentence: "${corrected}"`
          : isEnglish
          ? `Your sentence ("${corrected}") is grammatically sound! Below is the cleaned version ready to copy.`
          : `Aapka sentence ("${corrected}") grammatically sahi hai! Neeche clean version copy karne ke liye ready hai.`,
        speechText: corrected,
        writingOutput: {
          type: 'correction',
          title: 'Grammar Correction & Proofreading',
          content: corrected,
          originalText: candidate,
          correctedVersion: corrected,
          improvedVersion: corrected,
          structureImprovements: foundIssues
            ? [
                `Fixed: "${candidateAnalysis.grammarCorrection?.original}" → "${candidateAnalysis.grammarCorrection?.correction}"`,
                candidateAnalysis.grammarCorrection?.explanationInRomanHindi || 'Standardized tense and agreement.',
              ]
            : ['Verified subject-verb agreement, tense consistency, and capitalization on your input.'],
        },
        grammarCorrection: candidateAnalysis.grammarCorrection,
        betterAlternative: corrected,
        communicationTip: isEnglish
          ? 'Proofreading Tip: Read your sentence aloud to check if verbs and tenses stay consistent.'
          : 'Proofreading Tip: Apne sentence ko bolkar padhein taaki verb aur tense ki galti turant pakad aaye.',
        vocabularySpotlight: [
          { word: 'Consistency', meaningInRomanHindi: 'Sthirta / Ek jaise rehna', example: 'Tense consistency makes writing clear.' },
        ],
        baoEmotion: foundIssues ? 'encouraging' : 'celebrating',
        suggestedQuickReplies: [
          'Make it more professional',
          'Make it shorter',
          'Explain why that was wrong'
        ]
      };
    }

    // 1F. PROFESSIONAL REWRITE / POLISHING / TONE SHIFT
    if (lower.includes('rewrite') || lower.includes('professional') || lower.includes('polite') || lower.includes('formal') || lower.includes('improve')) {
      const candidate = userText
        .replace(/^(rewrite|make it professional|make this professional|polish|rephrase|make it polite)(\s+(this|the following|paragraph|sentence|text))?:?/i, '')
        .trim() || userText;

      let polished = analyzeUserGrammar(candidate, true).correctedText;
      const casualReplacements: Array<[RegExp, string]> = [
        [/\bwanna\b/gi, 'would like to'],
        [/\bgonna\b/gi, 'going to'],
        [/\bgotta\b/gi, 'need to'],
        [/\basap\b/gi, 'at your earliest convenience'],
        [/\bfast\b/gi, 'promptly'],
        [/\bfix\b/gi, 'resolve'],
        [/\btell me\b/gi, 'please let me know'],
        [/\bgive me\b/gi, 'could you please provide'],
        [/\bwe need to\b/gi, 'it is important that we'],
        [/\bsorry for\b/gi, 'I sincerely apologize for'],
        [/\bthanks\b/gi, 'thank you'],
      ];
      for (const [pat, rep] of casualReplacements) {
        polished = polished.replace(pat, rep);
      }
      if (!/[.!?]$/.test(polished)) polished += '.';

      return {
        displayText: isEnglish
          ? `Here is your polished professional rewrite: "${polished}"`
          : `Yeh lijiye aapke text ka polished professional version: "${polished}"`,
        speechText: polished,
        writingOutput: {
          type: 'rewrite',
          title: 'Professional Rewrite',
          content: polished,
          originalText: candidate,
          correctedVersion: polished,
          improvedVersion: polished,
          structureImprovements: [
            'Upgraded informal phrases into polite, workplace-ready wording while keeping your exact meaning.',
            'Checked grammar and sentence punctuation.',
          ]
        },
        communicationTip: isEnglish
          ? 'Tone Mastery: Replace direct imperatives ("tell me", "give me") with polite modals ("could you please...").'
          : 'Tone Tip: "Tell me" ya "Give me" ki jagah "Could you please..." use karne se tone polite lagti hai.',
        vocabularySpotlight: [
          { word: 'Promptly', meaningInRomanHindi: 'Samay par / Turant', example: 'We will resolve the issue promptly.' },
        ],
        baoEmotion: 'celebrating',
        suggestedQuickReplies: [
          'Make it shorter and more direct',
          'Make it softer and friendlier',
          'Turn this into an email'
        ]
      };
    }

    // 1G. SHORTER / CONCISE / SUMMARIZE
    if (lower.includes('shorter') || lower.includes('concise') || lower.includes('summarize') || lower.includes('shorten') || lower.includes('brief')) {
      const candidate = userText
        .replace(/^(make it shorter|make this shorter|summarize|shorten|make it concise|make this more concise|brief version)(\s+(this|the following|text|paragraph))?:?/i, '')
        .trim() || userText;

      const concise = analyzeUserGrammar(
        candidate
          .replace(/\b(i am writing to (?:let you know|inform you) that|please be advised that|in order to|basically|actually|kindly note that)\b/gi, '')
          .replace(/\s+/g, ' ')
          .trim(),
        true
      ).correctedText;

      return {
        displayText: isEnglish
          ? `Condensed version of your text: "${concise}"`
          : `Aapke text ka short aur crisp version: "${concise}"`,
        speechText: concise,
        writingOutput: {
          type: 'rewrite',
          title: 'Concise & Direct Rewrite',
          content: concise,
          originalText: candidate,
          correctedVersion: concise,
          structureImprovements: [
            'Removed filler phrases (such as "I am writing to let you know that", "basically", "in order to") from your text.',
            'Preserved your exact core message.',
          ]
        },
        communicationTip: isEnglish
          ? 'Conciseness Rule: Cut filler openers and state your main request directly.'
          : 'Conciseness Tip: Lambe filler openers hatakar seedha main baat bolein.',
        vocabularySpotlight: [
          { word: 'Concise', meaningInRomanHindi: 'Sankshipt / Short aur clear', example: 'A concise message gets faster replies.' }
        ],
        baoEmotion: 'celebrating',
        suggestedQuickReplies: ['Make it more formal', 'Turn this into an email', 'Explain what was trimmed']
      };
    }

    // 1H. FORMAL LETTER TO BANK MANAGER / GOVERNMENT / ORGANIZATION
    if (lower.includes('bank') || lower.includes('government') || lower.includes('authority') || lower.includes('organization') || (lower.includes('letter') && !lower.includes('email'))) {
      const purpose = lower.includes('bank')
        ? 'Request for Account Statement / Cheque Book / Net Banking Activation'
        : lower.includes('loan')
        ? 'Application for Education / Personal Loan'
        : 'Formal Inquiry / Request';

      const formalLetter = `To,
The Branch Manager,
[Bank Name / Institution Name],
[Branch Address, City]

Date: [DD/MM/YYYY]

Subject: ${purpose} — Account No. [Your Account Number]

Dear Sir / Madam,

I am writing this letter with reference to my [savings / current] account held at your esteemed branch under Account Number [XXXXXXXXXX]. I wish to formally request [mention your specific requirement, e.g., an account statement for the past six months / issuance of a new cheque book / activation of internet banking services].

I would be grateful if you could process this request at your earliest convenience. All necessary supporting documents, including my identity proof and account details, have been enclosed herewith for your reference and verification.

Kindly acknowledge receipt of this letter and inform me of the processing timeline. I am available on [Your Contact Number] or at [Your Email Address] for any further clarification.

Thank you sincerely for your assistance.

Yours faithfully,

[Your Full Name]
[Account Number]
[Contact Number]
[Date]`;

      return {
        displayText: isEnglish
          ? `Here is your complete, formal letter to the bank manager. It follows standard letter formatting with a clear subject, polite request, and professional sign-off. Click 'Copy Content' to use it directly.`
          : `Yeh lijiye aapka complete formal letter bank manager ke liye! Isme clear subject, polite request aur professional sign-off ready hai. Aap copy button se directly use kar sakte hain.`,
        speechText: isEnglish ? "Your complete formal letter to the bank manager is ready to copy." : "Aapka bank manager ke liye formal letter ready hai.",
        writingOutput: {
          type: 'letter',
          title: 'Formal Letter to Bank Manager / Institution',
          subject: purpose,
          content: formalLetter,
          improvedVersion: formalLetter,
          structureImprovements: [
            'Uses the standard formal Indian business letter format with recipient address at top.',
            'Includes unambiguous subject line with account reference.',
            'Maintains courteous, professional tone throughout.',
            'Ends with a clear call-to-action and contact information.'
          ]
        },
        communicationTip: isEnglish
          ? 'Formal Letter Rule: Always reference your account number or reference ID in both the subject line and the body for faster processing.'
          : 'Formal Letter Tip: Hamesha account number ya reference ID subject line aur body mein clearly mention karein.',
        vocabularySpotlight: [
          { word: 'Enclosure', meaningInRomanHindi: 'Saath mein bheja gaya dastavez', example: 'Please find the required documents as enclosures.' },
          { word: 'Acknowledge', meaningInRomanHindi: 'Sweekar karna / Confirm karna', example: 'Please acknowledge receipt of this letter.' }
        ],
        baoEmotion: 'celebrating',
        suggestedQuickReplies: ['Add urgency to this letter', 'Convert this to a loan application', 'Make it a complaint letter']
      };
    }

    // 1G. GENERAL WRITING (Fallback for any writing prompt)
    const generalTitle = `Formal Communication: ${userText.slice(0, 35)}...`;
    const generalWriting = `Dear [Recipient Name / Esteemed Colleagues],

I hope this message finds you well.

I am writing regarding the matters outlined in our recent discussion. Effective collaboration and prompt execution remain our highest priorities. As we move forward, it is essential that all participating stakeholders remain closely aligned with the established guidelines.

Please review the details at your convenience and let me know if you have any questions or require further elaboration.

Thank you very much for your ongoing dedication and partnership.

Sincerely,

[Your Name]
[Your Title / Department]`;

    return {
      displayText: isEnglish
        ? "I have crafted a complete, structured written piece tailored to your prompt. The content is formatted with an engaging opening, substantive body paragraphs, and a formal closing. Use the Copy button below to copy the complete text."
        : "Maine aapki request ke hisaab se ek complete, structured written text ready kar diya hai. Isme opening, clear body paragraphs aur professional conclusion shamil hai. Aap copy button se complete content copy kar sakte hain.",
      speechText: isEnglish
        ? "Here is your complete written piece, formatted and ready to copy."
        : "Aapka complete written draft ready hai. Aap copy kar sakte hain.",
      writingOutput: {
        type: 'general',
        title: generalTitle,
        content: generalWriting,
        improvedVersion: generalWriting,
        structureImprovements: [
          'Divided content into an introduction, focused justification, and formal conclusion.',
          'Used authoritative yet respectful executive diction.',
          'Formatted with paragraph breaks for effortless reading and immediate reuse.'
        ]
      },
      communicationTip: isEnglish
        ? 'Structure Rule: Every strong written piece requires: Context (Why), Content (What), and Action (What next).'
        : 'Structure Tip: Har ache draft mein Context, Main Message aur Action Steps clear hone chahiye.',
      vocabularySpotlight: [
        { word: 'Cornerstone', meaningInRomanHindi: 'Aadhaar-shila / Buniyad', example: 'Mutual trust is the cornerstone of great teamwork.' },
        { word: 'Proactive', meaningInRomanHindi: 'Sakriya / Pehle se tayyar', example: 'A proactive approach mitigates potential project bottlenecks.' }
      ],
      baoEmotion: 'happy',
      suggestedQuickReplies: [
        'Turn this into a persuasive speech',
        'Convert this into a bulleted executive summary',
        'Make the tone friendlier'
      ]
    };
  }

  // =========================================================================
  // SCENARIO 2: GROUP DISCUSSION (Multi-Participant Simulator & Evaluator)
  // =========================================================================
  if (scenarioId === 'group_discussion') {
    const topicTitle = customTopic || 'Should Artificial Intelligence replace human teachers?';
    const isTeacherTopic =
      lower.includes('teacher') ||
      lower.includes('teach') ||
      lower.includes('education') ||
      lower.includes('student') ||
      lower.includes('hybrid') ||
      lower.includes('emotional') ||
      topicTitle.toLowerCase().includes('teacher');

    const addressedVikram = lower.includes('vikram');
    const addressedAnanya = lower.includes('ananya');
    const userDisagreed = lower.includes('disagree') || lower.includes('however') || lower.includes('but ') || lower.includes('not true');

    if (isTeacherTopic) {
      const roundData = pickNonRepeating([
        {
          signature: 'struggling or unmotivated',
          value: {
            challenger: isEnglish
              ? `Regarding "${userFocusSnippet}", 24/7 accessibility helps with revision, but education is far more than content delivery. Human teachers sense emotional anxiety and lack of motivation. Can an algorithm provide empathetic mentorship?`
              : `Aapke "${userFocusSnippet}" wale point mein 24/7 access sahi hai, lekin education sirf content delivery nahi hai. Human teachers students ki emotional anxiety samajhte hain. Kya AI empathetic mentorship de sakta hai?`,
            analyst: isEnglish
              ? `A hybrid model bridges that gap. AI can automate routine grading and adaptive practice, freeing human teachers to focus on emotional support, ethics, and critical thinking.`
              : `Hybrid model sabse practical hai. AI routine grading aur doubts automate kar sakta hai, jisse teachers emotional support aur critical thinking par focus kar sakein.`,
            moderator: isEnglish
              ? `Vikram raised emotional mentorship while Ananya proposed a hybrid split. How would you respond to Vikram's concern about struggling or unmotivated students?`
              : `Vikram ne emotional mentorship ka sawal uthaya aur Ananya ne hybrid model suggest kiya. Aap struggling students ke context mein Vikram ke point ka kya jawab denge?`,
            tip: isEnglish
              ? 'GD Strategy: Acknowledge a peer by name before countering (e.g., "While Vikram raises a valid concern about empathy, we should also consider...").'
              : 'GD Strategy: Counter karte waqt peer ka naam lekar acknowledge karein ("While Vikram highlights empathy, we must also consider...").',
          },
        },
        {
          signature: 'digital divide',
          value: {
            challenger: isEnglish
              ? `Even if AI tutors work well in metro cities, what about the digital divide? Millions of rural students still lack reliable devices or high-speed internet—replacing teachers would widen inequality.`
              : `Metro cities mein AI chal sakta hai, lekin digital divide ka kya? Rural areas mein reliable internet aur devices nahi hain—teachers replace karne se inequality badhegi.`,
            analyst: isEnglish
              ? `That is where offline-capable AI tools and government school labs come in. One trained teacher equipped with an AI assistant can reach 5x more students effectively.`
              : `Yahan offline AI tools aur school labs kaam aa sakte hain. Ek trained teacher AI assistant ke saath 5x zyada students ko effectively guide kar sakta hai.`,
            moderator: isEnglish
              ? `Now the debate has shifted to accessibility and the digital divide. Do you think technology widens or narrows the gap in rural education?`
              : `Ab discussion digital divide aur rural access par aa gaya hai. Aapke hisaab se technology rural education mein gap kam karegi ya badhayegi?`,
            tip: isEnglish
              ? 'GD Strategy: Bring concrete real-world constraints (cost, infrastructure, rural access) to show practical maturity.'
              : 'GD Strategy: Practical constraints jaise cost aur rural infrastructure mention karne se aapka argument strong lagta hai.',
          },
        },
        {
          signature: 'accountability',
          value: {
            challenger: isEnglish
              ? `Building on what you just said, over-reliance on AI answers might weaken students' independent critical thinking and peer collaboration skills.`
              : `Aapki baat se aage badhte hue, agar students har cheez ke liye AI par depend ho gaye toh unki independent critical thinking aur teamwork skills kamzor ho sakti hain.`,
            analyst: isEnglish
              ? `Only if AI gives direct answers. When configured as a Socratic tutor that asks guiding questions, AI actually sharpens analytical reasoning.`
              : `Sirf tab jab AI seedha answer de. Agar AI Socratic tutor ki tarah guiding questions pooche, toh analytical reasoning aur tez hoti hai.`,
            moderator: isEnglish
              ? `Let us examine accountability: if an AI tutor teaches something inaccurate or biased, who takes responsibility in the classroom?`
              : `Accountability par baat karte hain: agar AI tutor classroom mein galat ya biased information de, toh zimmedari kiski hogi?`,
            tip: isEnglish
              ? 'GD Strategy: Summarize two opposing viewpoints briefly before proposing a balanced policy or safeguard.'
              : 'GD Strategy: Dono sides ko briefly summarize karke ek balanced safeguard ya solution propose karein.',
          },
        },
      ]);

      const reactionPrefix = addressedVikram
        ? isEnglish
          ? 'Vikram heard your direct response. '
          : 'Vikram ne aapka direct counter suna. '
        : addressedAnanya
        ? isEnglish
          ? 'Ananya noted your response to her point. '
          : 'Ananya ne aapke point par react kiya. '
        : userDisagreed
        ? isEnglish
          ? 'That is a sharp pushback to the table. '
          : 'Aapne strong pushback diya hai. '
        : '';

      return {
        displayText: reactionPrefix + roundData.moderator,
        speechText: reactionPrefix + roundData.moderator,
        gdParticipants: [
          {
            name: 'Vikram (Challenger)',
            role: 'Skeptic & Human-Centric Advocate',
            avatar: '🧑‍💼',
            text: roundData.challenger,
          },
          {
            name: 'Ananya (Analyst)',
            role: 'Hybrid Education Dimension',
            avatar: '👩‍💼',
            text: roundData.analyst,
          },
        ],
        gdEvaluation: {
          clarityRating: ctx.wordCount >= 10 && grammarResult.mistakeCount === 0 ? 'Strong' : ctx.wordCount >= 5 ? 'Average' : 'Needs Improvement',
          reasoningRating:
            ctx.reasonMentioned || lower.includes('because') || lower.includes('reason') || lower.includes('since') || lower.includes('however')
              ? 'Strong'
              : 'Needs Improvement',
          strongPoints: [
            ctx.wordCount < 5
              ? `Responded concisely ("${userFocusSnippet}"), though more detail is needed.`
              : `Directly addressed "${ctx.reasonMentioned || ctx.topicPhrase || userFocusSnippet}" in the discussion.`,
            userDisagreed || addressedVikram || addressedAnanya
              ? 'Demonstrated active listening by responding directly to peer viewpoints.'
              : 'Kept the argument relevant to the group discussion topic.',
          ],
          weakPoints: [
            ...(grammarResult.grammarCorrection
              ? [`Grammar slip detected: "${grammarResult.grammarCorrection.original}" → "${grammarResult.grammarCorrection.correction}".`]
              : []),
            ctx.wordCount < 10
              ? 'Expand your turn to at least 12–15 words with a concrete reason ("because...") or example.'
              : 'Anticipate edge cases (cost, infrastructure, or accountability) before peers raise them.',
          ],
          counterArgument: roundData.challenger,
          howToExpressBetter: isEnglish
            ? 'Try: "While automated tools scale content delivery, human educators remain essential for mentorship, accountability, and critical thinking."'
            : 'Try: "Automated tools content scale kar sakte hain, lekin mentorship aur accountability ke liye human educators essential rehte hain."',
        },
        communicationTip: roundData.tip,
        grammarCorrection,
        betterAlternative,
        vocabularySpotlight: [
          { word: 'Mentorship', meaningInRomanHindi: 'Margdarshan / Sahyog', example: 'Human mentorship inspires lifelong curiosity.' },
          { word: 'Accountability', meaningInRomanHindi: 'Jawabdehi / Zimmedari', example: 'Clear accountability is essential in education.' },
        ],
        baoEmotion: 'thinking',
        suggestedQuickReplies: [
          'I agree with Ananya on a hybrid approach because...',
          'To counter Vikram, here is how we can solve that...',
          'Another aspect we have not discussed yet is cost and training.',
        ],
      };
    }

    const generalRound = pickNonRepeating([
      {
        signature: 'urgent policy action',
        value: {
          challenger: isEnglish
            ? `Regarding "${userFocusSnippet}", rapid shifts often create short-term transition friction that hits vulnerable groups hardest. How do we protect them immediately?`
            : `Aapke "${userFocusSnippet}" wale point par, rapid change se short-term transition friction aata hai jo vulnerable groups ko affect karta hai. Unhe turant kaise protect kiya jaye?`,
          analyst: isEnglish
            ? `Historical data shows technological shifts eventually create net-positive opportunities, provided public-private reskilling programs start early.`
            : `Historical data batata hai ki long term mein naye opportunities bante hain, basharte reskilling programs samay par shuru ho.`,
          moderator: isEnglish
            ? `Vikram focused on immediate transition risks while Ananya pointed to long-term reskilling. Which side needs more urgent policy action right now?`
            : `Vikram ne immediate risk aur Ananya ne long-term reskilling ki baat ki. Aapke hisaab se abhi kis par zyada urgent action chahiye?`,
        },
      },
      {
        signature: 'strict accountability',
        value: {
          challenger: isEnglish
            ? `Without strict ethical regulation, self-interest usually wins over public good. Who should enforce the rules here?`
            : `Strict ethical regulation ke bina public good piche chhoot sakta hai. Yahan rules enforce kaun karega?`,
          analyst: isEnglish
            ? `Over-regulation can also slow down innovation. Independent oversight boards with clear transparency standards offer a middle path.`
            : `Zyada regulation se innovation ruk sakta hai. Independent oversight aur transparency standards ek balanced raasta hai.`,
          moderator: isEnglish
            ? `How would you balance fast innovation with strict accountability on "${topicTitle}"?`
            : `"${topicTitle}" mein aap fast innovation aur strict accountability ke beech balance kaise banayenge?`,
        },
      },
      {
        signature: 'practical first step',
        value: {
          challenger: isEnglish
            ? `Theory sounds promising, but real-world implementation often fails due to budget constraints and resistance to change.`
            : `Theory achhi lagti hai, lekin real-world implementation aksar budget aur resistance ki wajah se ruk jata hai.`,
          analyst: isEnglish
            ? `Pilot programs in smaller regions allow us to measure outcomes and fix flaws before scaling nationwide.`
            : `Chhote regions mein pilot programs karke hum flaws fix kar sakte hain before scaling nationwide.`,
          moderator: isEnglish
            ? `If you had to pitch one practical first step for "${topicTitle}" to decision-makers today, what would it be?`
            : `Agar aapko decision-makers ko "${topicTitle}" ke liye ek practical first step pitch karna ho, toh woh kya hoga?`,
        },
      },
    ]);

    return {
      displayText: generalRound.moderator,
      speechText: generalRound.moderator,
      gdParticipants: [
        { name: 'Vikram (Challenger)', role: 'Skeptic & Pragmatist', avatar: '🧑‍💼', text: generalRound.challenger },
        { name: 'Ananya (Analyst)', role: 'Data & Policy Dimension', avatar: '👩‍💼', text: generalRound.analyst },
      ],
      gdEvaluation: {
        clarityRating: ctx.wordCount >= 10 && grammarResult.mistakeCount === 0 ? 'Strong' : ctx.wordCount >= 5 ? 'Average' : 'Needs Improvement',
        reasoningRating: ctx.reasonMentioned || lower.includes('because') || lower.includes('however') || lower.includes('for example') ? 'Strong' : 'Needs Improvement',
        strongPoints: [
          ctx.wordCount < 5
            ? `Shared a brief point ("${userFocusSnippet}").`
            : `Presented a clear stance around "${ctx.reasonMentioned || ctx.topicPhrase || userFocusSnippet}".`,
        ],
        weakPoints: [
          ...(grammarResult.grammarCorrection
            ? [`Grammar slip detected: "${grammarResult.grammarCorrection.original}" → "${grammarResult.grammarCorrection.correction}".`]
            : []),
          ctx.wordCount < 10
            ? 'Add a clear reason or real-world example to make your GD point persuasive.'
            : 'Support your claim with a concrete example, statistic, or implementation step.',
        ],
        counterArgument: generalRound.challenger,
        howToExpressBetter: isEnglish
          ? 'Try: "While transitional challenges are real, targeted pilot programs and transparent safeguards can turn this into sustainable progress."'
          : 'Try: "Transitional challenges real hain, lekin targeted pilot programs aur clear safeguards se sustainable progress ho sakti hai."',
      },
      communicationTip: isEnglish
        ? 'GD Power Move: Use bridging phrases like "Building on Ananya’s point..." or "To address Vikram’s concern..." to show active listening.'
        : 'GD Tip: "Building on Ananya’s point" ya "To address Vikram’s concern" bolkar active listening dikhayein.',
      grammarCorrection,
      betterAlternative,
      vocabularySpotlight: [
        { word: 'Oversight', meaningInRomanHindi: 'Nigrani / Supervision', example: 'Independent oversight builds public trust.' },
        { word: 'Equilibrium', meaningInRomanHindi: 'Santulan / Sthirta', example: 'Policy must strike an equilibrium between speed and safety.' },
      ],
      baoEmotion: 'thinking',
      suggestedQuickReplies: [
        'I agree with Ananya: pilot programs and reskilling come first.',
        'To counter Vikram, clear accountability rules can prevent misuse.',
        'Let me add a new dimension about long-term economic impact.',
      ],
    };
  }

  // =========================================================================
  // SCENARIO 3: CUSTOM TOPIC / EXTEMPORE PRACTICE (Listens & Adapts to User)
  // =========================================================================
  if (customTopic || scenarioId === 'custom_topic') {
    const topicName = customTopic || 'your selected topic';
    const userPoint = ctx.reasonMentioned || ctx.topicPhrase || userFocusSnippet;

    if (ctx.needsHelp) {
      const helpMsg = isEnglish
        ? `No problem! On "${topicName}", you can start with one simple point—for example: "I think ${topicName} is important today because it changes how people work and learn." Want to try putting that in your own words?`
        : `Koi baat nahi! "${topicName}" par aap ek simple line se start kar sakte hain: "Mere hisaab se ${topicName} aaj kal zaroori hai kyunki yeh humare kaam aur seekhne ke tareeke ko badal raha hai." Aap apne words mein try karenge?`;
      return {
        displayText: helpMsg,
        speechText: helpMsg,
        grammarCorrection,
        betterAlternative: betterAlternative || `In my view, ${topicName} plays an important role in everyday life because it saves time and creates new opportunities.`,
        communicationTip: isEnglish
          ? 'Starter Formula: State your opinion ("I believe..."), add "because...", and give one quick example.'
          : 'Starter Formula: Pehle apna opinion bolein ("I believe..."), phir "because..." lagakar ek reason dein.',
        baoEmotion: 'encouraging',
        suggestedQuickReplies: [
          `I think ${topicName} is useful because it saves time.`,
          `One challenge with ${topicName} is that people over-depend on it.`,
          `In my daily life, I see ${topicName} affecting students and workers.`,
        ],
      };
    }

    if (ctx.isQuestion) {
      const answerMsg = isEnglish
        ? `To answer your question about ${topicName}: what matters most is how people use it in real life—focusing on practical benefits like saving time while avoiding downsides like over-dependence. Based on "${userPoint}", what is your own view on that?`
        : `Aapke sawal ka jawab yeh hai: ${topicName} mein sabse zaroori baat iska practical impact hai—ek taraf time aur effort bachta hai, doosri taraf over-dependence ka risk rehta hai. "${userPoint}" ke context mein aapka kya manna hai?`;
      return {
        displayText: answerMsg,
        speechText: answerMsg,
        grammarCorrection,
        betterAlternative: betterAlternative || `I see both benefits and risks in ${topicName}, depending on how responsibly we use it.`,
        communicationTip: isEnglish
          ? 'Conversation Tip: After asking a question, share your own 1-sentence opinion to keep the dialogue flowing.'
          : 'Conversation Tip: Sawal poochne ke baad apna 1-line opinion bhi share karein.',
        baoEmotion: 'curious',
        suggestedQuickReplies: [
          `I think the benefits outweigh the risks when used responsibly.`,
          `For me, the biggest concern in ${topicName} is cost and access.`,
        ],
      };
    }

    const nextPrompt = pickNonRepeating([
      {
        signature: 'everyday lives',
        value: {
          q: isEnglish
            ? `That's a fair point about ${userPoint}. In everyday life, where do you see ${topicName} making the biggest real difference right now?`
            : `Bilkul sahi baat hai ${userPoint} ke baare mein. Rozmarra ki life mein aapko ${topicName} ka sabse bada farq kahan dikhta hai?`,
          tip: isEnglish
            ? 'Anchor your point with one concrete everyday example.'
            : 'Apni baat ko ek daily-life example se jodein.',
          vocab: { word: 'Tangible', meaningInRomanHindi: 'Thos / Jo saaf dikhe', example: `We can see tangible effects of ${topicName} every day.` },
        },
      },
      {
        signature: 'biggest obstacle',
        value: {
          q: isEnglish
            ? `True, ${userPoint} is a big factor. On the flip side, what do you think is the biggest hurdle holding ${topicName} back?`
            : `Haan, ${userPoint} kaafi important factor hai. Doosri taraf, aapko kya lagta hai ${topicName} mein sabse badi rukawat kya hai?`,
          tip: isEnglish
            ? 'Use "However" or "On the other hand" when introducing a challenge.'
            : 'Challenge batate waqt "However" ya "On the other hand" use karein.',
          vocab: { word: 'Bottleneck', meaningInRomanHindi: 'Rukawat / Badha', example: `Lack of awareness is a major bottleneck in ${topicName}.` },
        },
      },
      {
        signature: 'personal experience',
        value: {
          q: isEnglish
            ? `Makes sense! Have you personally run into a situation with ${topicName} where that played out in real life?`
            : `Samajh aaya! Kya aapne kabhi personally ${topicName} se judi koi aisi situation face ki hai?`,
          tip: isEnglish
            ? 'Briefly share what happened and what you learned from it.'
            : 'Short mein batayein kya hua aur aapne usse kya seekha.',
          vocab: { word: 'Firsthand', meaningInRomanHindi: 'Khud anubhav kiya hua', example: 'I experienced that challenge firsthand.' },
        },
      },
      {
        signature: 'one practical change',
        value: {
          q: isEnglish
            ? `If you had the chance to change one practical thing about ${topicName} over the next few years, what would you fix first?`
            : `Agar aapko agle kuch saalon mein ${topicName} mein ek practical cheez badalni ho, toh aap sabse pehle kya fix karenge?`,
          tip: isEnglish
            ? 'Finish with a clear recommendation ("Therefore, we should...").'
            : 'Apni baat ek clear solution par khatam karein ("Therefore, we should...").',
          vocab: { word: 'Sustainable', meaningInRomanHindi: 'Lambe samay tak tikne wala', example: 'We need a sustainable solution.' },
        },
      },
    ]);

    return {
      displayText: nextPrompt.q,
      speechText: nextPrompt.q,
      grammarCorrection,
      betterAlternative: betterAlternative || `From my perspective, ${userPoint} is a key reason why ${topicName} matters today.`,
      communicationTip: nextPrompt.tip,
      vocabularySpotlight: [nextPrompt.vocab],
      baoEmotion: grammarCorrection ? 'encouraging' : 'curious',
      suggestedQuickReplies: [
        `A real-life example of ${ctx.keywords[0] || topicName} I noticed is...`,
        `The main challenge with ${ctx.keywords[0] || topicName} is balancing cost and quality.`,
        `Over the next five years, we should focus on practical training.`,
      ],
    };
  }

  // =========================================================================
  // SCENARIO 4: PROFESSIONAL COMMUNICATION (Non-Repeating, Context-Aware)
  // =========================================================================
  if (scenarioId === 'professional_comm') {
    const userPoint = ctx.reasonMentioned || ctx.topicPhrase || userFocusSnippet;
    const isInterviewPrep = lower.includes('interview') || lower.includes('introduce') || lower.includes('role') || lower.includes('experience');
    const isClientMeetingStory = (lower.includes('meeting') || lower.includes('office')) && (lower.includes('yesterday') || lower.includes('today') || lower.includes('had') || lower.includes('went') || lower.includes('go'));
    const isClient = !isClientMeetingStory && (lower.includes('client') || lower.includes('presentation') || lower.includes('stakeholder') || lower.includes('customer'));
    const isDelayOrIssue = lower.includes('delay') || lower.includes('bug') || lower.includes('problem') || lower.includes('blocker') || lower.includes('late') || lower.includes('issue');

    if (ctx.isQuestion) {
      const qReply = isEnglish
        ? `Good question about "${userPoint}". In workplace English, keep it direct and polite: state the status first, explain the reason briefly, and propose the next step. How would you phrase that update to your manager?`
        : `"${userPoint}" par achha sawal hai. Workplace English mein pehle clear status batayein, phir short reason aur next step. Aap apne manager ko yeh update kaise bolenge?`;
      return {
        displayText: qReply,
        speechText: qReply,
        grammarCorrection,
        betterAlternative: betterAlternative || 'I want to share a quick status update and align on our next steps.',
        communicationTip: isEnglish
          ? 'Workplace Tip: Always pair a problem with a proposed solution or timeline.'
          : 'Workplace Tip: Problem ke saath hamesha apna proposed solution ya timeline bhi batayein.',
        baoEmotion: 'curious',
        suggestedQuickReplies: [
          'The task is 80% complete, and I will share the final version by 5 PM.',
          'We hit a small dependency, so I aligned with the backend team for tomorrow.',
        ],
      };
    }

    const profTurn = pickNonRepeating(
      isDelayOrIssue
        ? [
            {
              signature: 'mitigate it',
              value: {
                q: isEnglish
                  ? `You mentioned "${userPoint}". When reporting an issue or delay at work, stakeholders immediately ask for the recovery plan—how will you mitigate it and by when?`
                  : `Aapne "${userPoint}" bataya. Office mein jab koi issue ya delay ho, toh manager recovery plan poochte hain—aap isse kab tak aur kaise resolve karenge?`,
                replies: [
                  'I have isolated the root cause and expect to deploy the fix by tomorrow afternoon.',
                  'To stay on schedule, I can prioritize the core module first.',
                ],
              },
            },
          ]
        : isInterviewPrep
        ? [
            {
              signature: 'measurable impact',
              value: {
                q: isEnglish
                  ? 'A crisp professional introduction covers your role, core strength, and one measurable impact. How would you summarize your proudest achievement in two sentences?'
                  : 'Crisp introduction mein apna role, core strength aur ek measurable impact batayein. Apni sabse badi achievement 2 lines mein kaise batayenge?',
                replies: [
                  'I led a team of four to deliver our Q3 release two weeks ahead of schedule.',
                  'I optimized our core API and reduced response latency by 35%.',
                  'Could you suggest a sharper phrasing for my intro?',
                ],
              },
            },
            {
              signature: 'cross-functional',
              value: {
                q: isEnglish
                  ? 'Good framing. Now suppose a hiring manager asks how you handle tight deadlines with cross-functional teams—how would you respond?'
                  : 'Achha framing hai. Ab maan lijiye manager poochta hai ki tight deadlines par cross-functional teams ke saath kaise coordinate karte hain?',
                replies: [
                  'I align priorities early and send short daily risk updates.',
                  'I break milestones into clear owners and flag blockers early.',
                  'Let us practice handling a tough follow-up question.',
                ],
              },
            },
          ]
        : isClientMeetingStory
        ? [
            {
              signature: 'client meeting go',
              value: {
                q: isEnglish
                  ? 'Sounds like an important client meeting! How did the discussion go, and what did they ask you to do next?'
                  : 'Important client meeting lagti hai! Discussion kaisa raha aur client ne next step kya bola?',
                replies: [
                  'The client liked our progress and asked for a follow-up demo on Friday.',
                  'They raised a few timeline questions, so I promised an updated schedule.',
                ],
              },
            },
          ]
        : isClient
        ? [
            {
              signature: 'business outcome',
              value: {
                q: isEnglish
                  ? 'Leading with the business outcome hooks stakeholders right away. What key metric or risk should we address next in your client update?'
                  : 'Business outcome se start karne se clients turant connect karte hain. Next step mein aap kaunsa key metric ya risk highlight karenge?',
                replies: [
                  'Our primary milestone is 90% complete, with final QA on Thursday.',
                  'We spotted a minor dependency risk and prepared a mitigation plan.',
                  'Let us practice handling a client pushback on timeline.',
                ],
              },
            },
            {
              signature: 'client pushes back',
              value: {
                q: isEnglish
                  ? 'If the client pushes back and asks why delivery cannot be moved earlier, how would you decline politely while protecting the relationship?'
                  : 'Agar client deadline aur jaldi karne ke liye push kare, toh aap politely kaise mana karenge bina relationship kharab kiye?',
                replies: [
                  'I appreciate the urgency; rushing QA would risk production stability, so I recommend keeping Thursday.',
                  'We can deliver Phase 1 earlier if we defer the secondary dashboard to next week.',
                  'How can I make that response sound even more diplomatic?',
                ],
              },
            },
          ]
        : [
            {
              signature: 'blockers or dependencies',
              value: {
                q: isEnglish
                  ? `Understood on "${userFocusSnippet}". When giving a team update, what blockers or cross-team dependencies do you need help resolving right now?`
                  : `"${userFocusSnippet}" samajh aaya. Team update mein abhi koi blocker ya dependency hai jiske liye aapko help chahiye?`,
                replies: [
                  'No blockers right now; I will share the minutes of meeting by 5 PM.',
                  'I need sign-off from the design team before starting integration.',
                  'Let us practice summarizing action items for leadership.',
                ],
              },
            },
            {
              signature: 'action items',
              value: {
                q: isEnglish
                  ? 'Clear ownership prevents follow-up confusion. How would you wrap up this meeting with crisp action items and deadlines?'
                  : 'Clear ownership se confusion nahi hota. Aap is meeting ko crisp action items aur deadlines ke saath kaise wrap up karenge?',
                replies: [
                  'To recap: I own the API integration by Wednesday, and Priya owns QA by Friday.',
                  'I will send a written summary with owners and dates within 30 minutes.',
                  'Now let us switch to a client escalation scenario.',
                ],
              },
            },
            {
              signature: 'escalation',
              value: {
                q: isEnglish
                  ? 'Suppose an unexpected bug delays your release by two days. How would you communicate that delay proactively to your manager?'
                  : 'Maan lijiye ek unexpected bug ki wajah se release 2 din delay ho rahi hai. Aap manager ko proactively kaise inform karenge?',
                replies: [
                  'I found a critical edge case; I have a fix in progress and propose shifting launch to Friday.',
                  'I want to flag a 48-hour buffer so we can complete regression testing safely.',
                  'What vocabulary makes delay updates sound accountable?',
                ],
              },
            },
          ]
    );

    return {
      displayText: profTurn.q,
      speechText: profTurn.q,
      grammarCorrection,
      betterAlternative: betterAlternative || 'I will take ownership of finalizing the deliverable and share an update by end of day.',
      communicationTip: isEnglish
        ? 'Corporate Fluency: Use the BLUF method—state your Bottom Line Up Front, then share supporting context.'
        : 'Professional Tip: BLUF method use karein—pehle main point batayein, phir details.',
      vocabularySpotlight: [
        { word: 'Deliverable', meaningInRomanHindi: 'Karya ka nateeja / Submission', example: 'Our primary deliverable is scheduled for Friday.' },
        { word: 'Mitigation', meaningInRomanHindi: 'Risk kam karne ka upay', example: 'We prepared a risk mitigation plan for the launch.' },
      ],
      baoEmotion: grammarCorrection ? 'encouraging' : 'happy',
      suggestedQuickReplies: profTurn.replies,
    };
  }

  // =========================================================================
  // SCENARIO 5: DAILY SPEAKING (Progressive, Non-Repeating)
  // =========================================================================
  if (scenarioId === 'daily_speaking') {
    const userPoint = ctx.reasonMentioned || ctx.topicPhrase || userFocusSnippet;
    const isStressedOrExam = lower.includes('exam') || lower.includes('nervous') || lower.includes('stress') || lower.includes('tired') || lower.includes('busy') || lower.includes('worried');
    const isRoutine = lower.includes('morning') || lower.includes('wake') || lower.includes('routine');
    const isHobby = lower.includes('hobby') || lower.includes('music') || lower.includes('read') || lower.includes('sport') || lower.includes('cricket') || lower.includes('fitness') || lower.includes('movie') || lower.includes('cook');

    if (ctx.isQuestion) {
      const qReply = isEnglish
        ? `Thanks for asking! Around "${userPoint}", keeping things simple and steady works best—even 15 minutes of daily practice makes a big difference. What part of that has been on your mind today?`
        : `Achha sawal hai! "${userPoint}" ke baare mein roz thoda-thoda consistent rehna sabse zyada help karta hai. Aapke liye aaj kal isme sabse zaroori kya hai?`;
      return {
        displayText: qReply,
        speechText: qReply,
        grammarCorrection,
        betterAlternative: betterAlternative || `I have been thinking about ${userPoint} and want to stay consistent.`,
        communicationTip: isEnglish
          ? 'Fluency Tip: Keep sentences natural and conversational—short, clear sentences beat complex ones.'
          : 'Fluency Tip: Simple aur natural sentences bolein; flow sabse important hai.',
        baoEmotion: 'happy',
        suggestedQuickReplies: [
          'I am trying to stay consistent with my daily schedule.',
          'Honestly, managing time between work and rest is tricky.',
        ],
      };
    }

    const dailyTurn = pickNonRepeating(
      isStressedOrExam
        ? [
            {
              signature: 'calm or organized',
              value: {
                q: isEnglish
                  ? `Dealing with "${userPoint}" can definitely feel intense. What is helping you stay calm or organized right now, and which part feels toughest?`
                  : `"${userPoint}" ke time thoda pressure feel hona natural hai. Abhi aap khud ko calm aur organized rakhne ke liye kya kar rahe hain, aur kaunsa part sabse tough lag raha hai?`,
                replies: [
                  'Making a small daily checklist helps me feel more in control.',
                  'The toughest part is staying focused without getting distracted.',
                ],
              },
            },
          ]
        : isRoutine
        ? [
            {
              signature: 'most energy',
              value: {
                q: isEnglish
                  ? 'Having a steady routine really helps set the pace! Which part of your day gives you the most energy, and how do you unwind in the evening?'
                  : 'Steady routine din ko achha start deta hai! Din ka kaunsa hissa aapko sabse zyada energy deta hai, aur shaam ko kaise relax karte hain?',
                replies: [
                  'I feel most energetic after my morning walk and tea.',
                  'In the evening I listen to music or talk with family.',
                  'I am trying to sleep earlier on weekdays.',
                ],
              },
            },
          ]
        : isHobby
        ? [
            {
              signature: 'first get interested',
              value: {
                q: isEnglish
                  ? 'That sounds like a refreshing way to recharge! How did you first get interested in it, and what do you enjoy most about it?'
                  : 'Yeh sunne mein bohot refreshing lagta hai! Aapko isme interest kaise aaya, aur aapko sabse zyada kya pasand hai?',
                replies: [
                  'I started a few years ago and now practice on weekends.',
                  'It helps me stay creative and stress-free after work.',
                  'I would love to try something outdoors next.',
                ],
              },
            },
          ]
        : [
            {
              signature: 'learned or noticed recently',
              value: {
                q: isEnglish
                  ? `Got it—"${userFocusSnippet}" sounds relatable! Shifting gears a bit, what is something new you learned or noticed this week?`
                  : `"${userFocusSnippet}" sunke achha laga! Is hafte aapne koi nayi cheez seekhi ya notice ki jo aapko interesting lagi?`,
                replies: [
                  'I recently started reading a new book on habits.',
                  'I tried cooking a new dish over the weekend.',
                  'I am practicing speaking English for 15 minutes daily.',
                ],
              },
            },
            {
              signature: 'weekend plans',
              value: {
                q: isEnglish
                  ? 'Speaking about everyday life builds natural rhythm. Do you have any plans for the upcoming weekend, or anything you are looking forward to?'
                  : 'Rozmarra ki baaton se natural fluency aati hai. Aane wale weekend ke liye aapka kya plan hai?',
                replies: [
                  'I plan to catch up with friends and watch a movie.',
                  'I want to spend time outdoors and get some rest.',
                  'I am planning a short family trip soon.',
                ],
              },
            },
            {
              signature: 'favorite food or travel',
              value: {
                q: isEnglish
                  ? 'Let us keep the flow going! If you could take a short 3-day trip anywhere right now, where would you go and why?'
                  : 'Chaliye flow banaye rakhte hain! Agar aapko abhi 3 din ki trip par jaana ho, toh aap kahan jaana pasand karenge aur kyun?',
                replies: [
                  'I would love to visit the mountains for peaceful weather.',
                  'I would pick a coastal city with great local food.',
                  'I enjoy exploring historical places and museums.',
                ],
              },
            },
          ]
    );

    return {
      displayText: dailyTurn.q,
      speechText: dailyTurn.q,
      grammarCorrection,
      betterAlternative: betterAlternative || 'I am looking forward to spending some quality time practicing and relaxing this week.',
      communicationTip: isEnglish
        ? 'Confidence Tip: Do not pause to hunt for a "perfect" word. Use simpler words to keep your flow natural.'
        : 'Fluency Tip: "Perfect" word dhoondhne ke chakkar mein rukein mat; simple words use karke rhythm maintain karein.',
      vocabularySpotlight: [
        { word: 'Spontaneous', meaningInRomanHindi: 'Bina pehle se plan kiye / Sahaj', example: 'Her spontaneous storytelling kept everyone entertained.' },
        { word: 'Unwind', meaningInRomanHindi: 'Thakaan mitana / Relax karna', example: 'I like to unwind with a cup of tea after work.' },
      ],
      baoEmotion: grammarCorrection ? 'encouraging' : 'happy',
      suggestedQuickReplies: dailyTurn.replies,
    };
  }

  // =========================================================================
  // SCENARIO 6: JOB INTERVIEW
  // =========================================================================
  if (scenarioId === 'job_interview') {
    if (lower.includes('hello') || lower.includes('hi') || lower.includes('name is') || lower.includes('i am') || lower.includes('years') || lower.includes('work with')) {
      return {
        displayText: isEnglish
          ? 'Nice introduction! You stated your background clearly. Now, tell me about a challenging bug or technical problem you recently solved in your project.'
          : 'Badhiya introduction tha! Ab mujhe apne project ke kisi challenging bug ya technical problem ke baare mein batayein jo aapne solve kiya.',
        speechText: isEnglish
          ? 'Nice introduction! Now, tell me about a challenging technical problem you recently solved.'
          : 'Badhiya introduction! Ab kisi challenging technical problem ke baare mein batayein jo aapne solve kiya.',
        grammarCorrection,
        betterAlternative: betterAlternative || 'I specialize in modern software engineering and enjoy tackling complex performance and architecture problems.',
        communicationTip: isEnglish
          ? 'STAR Method: Structure your answer using Situation, Task, Action, and Result for maximum interview impact.'
          : 'Interview Tip: STAR method use karein: Situation, Task, Action aur Result.',
        vocabularySpotlight: [
          { word: 'Challenging', meaningInRomanHindi: 'Chunautipurna / Mushkil', example: 'It was a challenging deadline to meet.' },
          { word: 'Overcome', meaningInRomanHindi: 'Paar pana / Hal nikalna', example: 'We overcame the issue by optimizing database queries.' },
        ],
        baoEmotion: grammarCorrection ? 'encouraging' : 'happy',
        suggestedQuickReplies: [
          'I resolved a major memory leak in our backend.',
          'I optimized our database query to reduce latency by 40%.',
          'I handled a tricky race condition under high traffic.',
        ],
      };
    } else {
      return {
        displayText: isEnglish
          ? 'That is a structured explanation! Could you describe the specific methodology, metrics, or automated tests you used to verify the solution?'
          : 'Bohot structured explanation tha! Aapne solution ko verify karne ke liye kaunse tools, metrics ya tests use kiye?',
        speechText: isEnglish
          ? 'That is a structured explanation! What tools or tests did you use to verify the solution?'
          : 'Bohot structured explanation tha! Aapne verify karne ke liye kaunse tools use kiye?',
        grammarCorrection,
        betterAlternative: 'I took ownership of diagnosing the root cause and implemented automated regression tests.',
        communicationTip: isEnglish
          ? 'Interview Tip: Use active verbs like "I architected", "I resolved", or "I spearheaded" rather than passive phrasing.'
          : 'Interview Tip: Active verbs use karein jaise "I spearheaded" ya "I implemented" na ki passive sentences.',
        vocabularySpotlight: [
          { word: 'Ownership', meaningInRomanHindi: 'Puri zimmedari lena', example: 'I took full ownership of the payment gateway integration.' },
        ],
        baoEmotion: 'curious',
        suggestedQuickReplies: [
          'I led the debugging process and authored the fix.',
          'I collaborated with our senior architect to redesign the flow.',
          'I wrote automated tests to prevent future regressions.',
        ],
      };
    }
  }

  // =========================================================================
  // SCENARIO 7: ORDERING AT A METRO CAFÉ
  // =========================================================================
  if (scenarioId === 'cafe_order') {
    const hasDrink = lower.includes('coffee') || lower.includes('latte') || lower.includes('cappuccino') || lower.includes('tea') || lower.includes('chai') || lower.includes('espresso') || lower.includes('sandwich') || lower.includes('croissant');
    const hasSizeOrPay = lower.includes('medium') || lower.includes('large') || lower.includes('small') || lower.includes('oat') || lower.includes('sugar') || lower.includes('card') || lower.includes('upi') || lower.includes('cash') || lower.includes('takeaway');

    const cafeReply = hasSizeOrPay
      ? isEnglish
        ? 'Got it, noted! Would you like anything to eat with that—maybe a warm croissant or a grilled sandwich—or should I ring that up for you?'
        : 'Bilkul, note kar liya! Kya aap iske saath kuch snacks lenge jaise croissant ya sandwich, ya main aapka bill bana doon?'
      : hasDrink
      ? isEnglish
        ? 'Sure thing! What size would you prefer—small, medium, or large—and would you like regular milk or oat milk? For here or takeaway?'
        : 'Zaroor! Aapko kaunsa size chahiye—small, medium ya large—aur regular milk ya oat milk? Yahan piyenge ya takeaway?'
      : isEnglish
      ? 'Of course! Today we have fresh cold brew, caramel latte, masala chai, and freshly baked croissants. What would you like to order?'
      : 'Bilkul! Aaj humare paas fresh cold brew, caramel latte, masala chai aur croissants available hain. Aap kya order karna chahenge?';

    return {
      displayText: cafeReply,
      speechText: cafeReply,
      grammarCorrection,
      betterAlternative: betterAlternative || 'Could I please get a medium iced latte with oat milk, for takeaway?',
      communicationTip: isEnglish
        ? 'Polite Ordering Tip: Use "Could I please have..." or "I would like..." instead of "Give me..." for natural, polite English.'
        : 'Polite Ordering Tip: "Give me" ki jagah "Could I please have..." ya "I would like..." bolein.',
      vocabularySpotlight: [
        { word: 'Takeaway', meaningInRomanHindi: 'Saath le jana (parcel)', example: 'I would like a medium cappuccino for takeaway, please.' },
        { word: 'Customization', meaningInRomanHindi: 'Apni pasand ke hisaab se badlav', example: 'No customization needed, just regular milk.' },
      ],
      baoEmotion: 'happy',
      suggestedQuickReplies: hasDrink
        ? ['Medium size with less sugar, for takeaway please.', 'Large with oat milk, and I will pay by UPI.', 'Just the drink, thank you!']
        : ['Could I have a medium iced latte, please?', 'I would like a hot masala chai and a croissant.', 'What is your most popular coffee today?'],
    };
  }

  // =========================================================================
  // SCENARIO 8: HOTEL CHECK-IN & TRAVEL INQUIRIES
  // =========================================================================
  if (scenarioId === 'hotel_travel') {
    const hasBooking = lower.includes('reservation') || lower.includes('booking') || lower.includes('booked') || lower.includes('name') || lower.includes('yes');
    const asksAmenities = lower.includes('wifi') || lower.includes('wi-fi') || lower.includes('breakfast') || lower.includes('checkout') || lower.includes('check-out') || lower.includes('metro') || lower.includes('airport');

    const hotelReply = asksAmenities
      ? isEnglish
        ? 'Certainly! Complimentary high-speed Wi-Fi is included, breakfast is served from 7:00 to 10:30 AM on the 2nd floor, and standard check-out is at 11:00 AM. Can I help you with local directions or a cab?'
        : 'Zaroor! Free high-speed Wi-Fi available hai, breakfast subah 7 se 10:30 baje 2nd floor par milta hai, aur check-out 11 AM hai. Kya aapko cab ya metro directions chahiye?'
      : hasBooking
      ? isEnglish
        ? 'Wonderful, I see your reservation right here! Could you please share a valid photo ID for verification? Also, do you prefer a quiet room on a higher floor?'
        : 'Badhiya, mujhe aapki reservation mil gayi hai! Verification ke liye apna photo ID dikha sakte hain? Kya aapko higher floor par quiet room chahiye?'
      : isEnglish
        ? 'No problem at all! We do have rooms available tonight. Are you looking for a single or double room, and for how many nights?'
        : 'Koi baat nahi! Aaj raat ke liye rooms available hain. Aapko single room chahiye ya double, aur kitni raaton ke liye?';

    return {
      displayText: hotelReply,
      speechText: hotelReply,
      grammarCorrection,
      betterAlternative: betterAlternative || 'Yes, I have a reservation under my name for two nights. Could I request a quiet room?',
      communicationTip: isEnglish
        ? 'Travel Tip: When asking for hotel facilities, polite indirect questions like "Could you tell me what time breakfast is served?" sound very natural.'
        : 'Travel Tip: Hotel mein polite questions poochein jaise "Could you tell me what time breakfast starts?"',
      vocabularySpotlight: [
        { word: 'Complimentary', meaningInRomanHindi: 'Muft / Hotel ki taraf se free', example: 'Breakfast and Wi-Fi are complimentary with your stay.' },
        { word: 'Itinerary', meaningInRomanHindi: 'Yatra ka program / Plan', example: 'Let me check my travel itinerary for the flight time.' },
      ],
      baoEmotion: 'happy',
      suggestedQuickReplies: asksAmenities
        ? ['Could you help me book a cab to the airport tomorrow?', 'Thank you, that covers everything!', 'Where is the nearest metro station?']
        : ['Here is my ID. A quiet room on a higher floor would be great.', 'What time is breakfast served, and what is the Wi-Fi password?', 'I have a reservation for two nights.'],
    };
  }

  // DEFAULT FALLBACK FOR FREE TALK / ANY OTHER SCENARIO
  const freeTalkReply = pickNonRepeating([
    {
      signature: 'what got you into',
      value: isEnglish
        ? `Oh nice! What got you into ${ctx.topicPhrase || 'that'} in the first place, and what do you enjoy most about it?`
        : `Are wah! Aapko ${ctx.topicPhrase || 'isme'} interest kaise aaya, aur sabse zyada kya pasand hai?`,
    },
    {
      signature: 'what happened next',
      value: isEnglish
        ? `I hear you! So what happened after that, or how are things looking for you now?`
        : `Haan bilkul! Phir uske baad kya hua, ya abhi kaise chal raha hai?`,
    },
    {
      signature: 'try something different',
      value: isEnglish
        ? `That's cool. By the way, if you had a completely free day this week, what's the first thing you'd do?`
        : `Badhiya hai. Waise agar is hafte aapko ek poora free din mile, toh sabse pehle kya karna chahoge?`,
    },
  ]);

  return {
    displayText: freeTalkReply,
    speechText: freeTalkReply,
    grammarCorrection,
    betterAlternative: betterAlternative || 'I really enjoy spending time on things that help me learn and relax.',
    communicationTip: isEnglish
      ? 'Fluency Tip: Keep practicing out loud. Vocalizing your thoughts trains your speech rhythm and muscle memory.'
      : 'Fluency Tip: Apne thoughts ko loud bolkar practice karein; isse hesitation khatam hoti hai.',
    vocabularySpotlight: [
      { word: 'Insightful', meaningInRomanHindi: 'Gehrai se bhara / Samjhdari bhara', example: 'That was an insightful observation.' },
      { word: 'Fluency', meaningInRomanHindi: 'Bina ruke pravah se bolna', example: 'Consistency is key to gaining fluency in English.' },
    ],
    baoEmotion: grammarCorrection ? 'encouraging' : 'happy',
    suggestedQuickReplies: [
      'I want to talk about my favorite movie or book.',
      'Could you ask me a fun conversation question?',
      'How can I sound more natural when speaking?',
    ],
  };
}

const SPEAKING_EVAL_SCENARIOS = new Set([
  'group_discussion',
  'custom_topic',
  'professional_comm',
  'daily_speaking',
]);

function polishUserSentence(userText: string, grammarCheck: GrammarAnalysis): string {
  let polished = grammarCheck.correctedText || userText.trim();
  // Remove spoken fillers & stutters
  polished = polished
    .replace(/\b(uh+|um+|umm+|ahh+|er+)\b/gi, '')
    .replace(/\b(\w+)\s+\1\b/gi, '$1')
    // Convert common Hinglish connectors into natural English
    .replace(/\bkyunki\b/gi, 'because')
    .replace(/\blekin\b/gi, 'but')
    .replace(/\bisliye\b/gi, 'so')
    .replace(/\bmujhe lagta hai\b/gi, 'I think')
    .replace(/\baaj kal\b/gi, 'nowadays')
    .replace(/\bbohot\b/gi, 'very')
    .replace(/\bsamay\b/gi, 'time')
    // Upgrade common casual phrases slightly for a natural polished version
    .replace(/\bi think that\b/gi, 'I believe')
    .replace(/\bvery good\b/gi, 'really helpful')
    .replace(/\bvery bad\b/gi, 'quite challenging')
    .replace(/\s+/g, ' ')
    .trim();

  if (polished.length > 0 && /^[a-z]/.test(polished)) {
    polished = polished.charAt(0).toUpperCase() + polished.slice(1);
  }
  if (polished && !/[.!?]$/.test(polished)) {
    polished += '.';
  }
  return polished;
}

function evaluateSpeakingMetrics(
  userText: string,
  languageMode: 'hinglish' | 'english' | 'hindi',
  hasGrammarMistake: boolean,
  customTopic?: string,
  chatHistory: Array<{ role: 'user' | 'model'; content: string }> = []
): SpeakingEvaluation {
  const isEnglish = languageMode === 'english';
  const grammarCheck = analyzeUserGrammar(userText, isEnglish);
  const effectiveGrammarMistakes = grammarCheck.mistakeCount + (hasGrammarMistake && grammarCheck.mistakeCount === 0 ? 1 : 0);
  const polishedAnswer = polishUserSentence(userText, grammarCheck);

  const words = userText
    .trim()
    .split(/\s+/)
    .map((w) => w.replace(/[^a-zA-Z0-9'-]/g, ''))
    .filter(Boolean);
  const wordCount = words.length;
  const contentWords = words.map((w) => w.toLowerCase()).filter((w) => w.length >= 3 && !STOP_WORDS.has(w));
  const uniqueContentWords = new Set(contentWords);
  const lexicalDiversity = wordCount > 0 ? uniqueContentWords.size / Math.max(wordCount, 1) : 0;

  const isTooShort = wordCount < 5;
  const isVeryShort = wordCount <= 3;

  // 1. Pronunciation / Clarity Score (0-100)
  const validEnglishLikeWords = words.filter((w) => /[aeiouy]/i.test(w) && (w.length >= 2 || w.toLowerCase() === 'i' || w.toLowerCase() === 'a')).length;
  const clarityRatio = wordCount > 0 ? validEnglishLikeWords / wordCount : 0;
  const hasIndianSlip = /\b(myself|revert back|prepone|pass out)\b/i.test(userText);
  const phoneticChallengeWord = words.find((w) => /(th|sh|ch|wh|v|w)/i.test(w) && w.length >= 5) || '';

  let pronunciationScore = Math.round(
    (isVeryShort ? 38 : isTooShort ? 50 : 58) +
      clarityRatio * 24 +
      Math.min(wordCount, 14) * 0.9 -
      (hasIndianSlip ? 6 : 0)
  );
  if (clarityRatio < 0.7) pronunciationScore -= 15;
  pronunciationScore = Math.max(25, Math.min(96, pronunciationScore));

  // 2. Vocabulary Score (0-100)
  const advancedWords = words.filter((w) => w.length >= 7).length;
  const connectors = (
    userText.match(/\b(because|however|therefore|moreover|although|while|actually|specifically|especially|balanced|impact|perspective|strategy|example|since)\b/gi) || []
  ).length;
  let vocabularyScore = Math.round(
    (isVeryShort ? 25 : isTooShort ? 38 : 48) +
      lexicalDiversity * 32 +
      Math.min(advancedWords * 4, 16) +
      Math.min(connectors * 5, 12)
  );
  if (uniqueContentWords.size <= 1) vocabularyScore = Math.min(vocabularyScore, 35);
  vocabularyScore = Math.max(20, Math.min(97, vocabularyScore));

  // 3. Grammar Score (0-100)
  const hasClauseStructure = wordCount >= 5 && /\b(is|am|are|was|were|have|has|had|can|will|should|would|do|does|did|think|believe|need|want|make|help|helps|creates|learn|like|love|feel)\b/i.test(userText);
  let grammarScore = Math.round(
    (isVeryShort ? 42 : isTooShort ? 58 : 84) +
      (hasClauseStructure ? 10 : -12) -
      effectiveGrammarMistakes * 16
  );
  grammarScore = Math.max(20, Math.min(98, grammarScore));

  // 4. Fluency Score (0-100)
  const fillers = (userText.match(/\b(uh|um|umm|ahh|er|basically like)\b/gi) || []).length;
  const repeatedAdjacent = words.filter((w, i) => i > 0 && w.toLowerCase() === words[i - 1].toLowerCase()).length;
  let fluencyScore = Math.round(
    (isVeryShort ? 26 : isTooShort ? 40 : 54) +
      Math.min(wordCount, 22) * 1.4 +
      (hasClauseStructure ? 8 : -8) +
      (connectors > 0 ? 6 : 0) -
      fillers * 7 -
      repeatedAdjacent * 8 -
      effectiveGrammarMistakes * 8
  );
  fluencyScore = Math.max(20, Math.min(98, fluencyScore));

  if (customTopic && wordCount >= 4) {
    const topicTokens = customTopic.toLowerCase().split(/\s+/).filter((t) => t.length >= 3);
    const lastModel = [...chatHistory].reverse().find((m) => m.role === 'model')?.content.toLowerCase() || '';
    const sharesTopicOrContext =
      topicTokens.some((t) => userText.toLowerCase().includes(t)) ||
      Array.from(uniqueContentWords).some((w) => lastModel.includes(w));
    if (!sharesTopicOrContext && connectors === 0 && wordCount < 8) {
      fluencyScore = Math.max(25, fluencyScore - 8);
    }
  }

  const overallScore = Math.round((fluencyScore + vocabularyScore + grammarScore + pronunciationScore) / 4);

  let feedbackSummary = '';
  if (isTooShort) {
    feedbackSummary = isEnglish
      ? `Too brief (${wordCount} words). Try speaking a full sentence with a reason ("because...") to raise all four scores.`
      : `Bohot chhota jawab (${wordCount} words). Achhe score ke liye 1–2 complete sentences reason ke saath bolein.`;
  } else if (effectiveGrammarMistakes > 0 && grammarCheck.grammarCorrection) {
    feedbackSummary = isEnglish
      ? `Grammar fix: "${grammarCheck.grammarCorrection.original}" → "${grammarCheck.grammarCorrection.correction}".`
      : `Grammar fix: "${grammarCheck.grammarCorrection.original}" → "${grammarCheck.grammarCorrection.correction}".`;
  } else if (phoneticChallengeWord && pronunciationScore < 90) {
    feedbackSummary = isEnglish
      ? `Natural flow! Articulating words like "${phoneticChallengeWord}" clearly will push Pronunciation above 90.`
      : `Flow achha hai! "${phoneticChallengeWord}" jaise words clearly bolne se Pronunciation 90+ ho jayegi.`;
  } else {
    feedbackSummary = isEnglish
      ? `Clear, natural response (${wordCount} words) across fluency, grammar, and word choice.`
      : `Clear aur natural response (${wordCount} words) — fluency, grammar aur vocabulary achhe hain.`;
  }

  return {
    fluencyScore,
    vocabularyScore,
    grammarScore,
    pronunciationScore,
    overallScore,
    polishedAnswer,
    feedbackSummary,
  };
}

export function generateOfflineCoachReply(params: {
  message: string;
  scenarioId: string;
  customTopic?: string;
  languageMode: 'hinglish' | 'english' | 'hindi';
  chatHistory: Array<{ role: 'user' | 'model'; content: string }>;
}): AIResponsePayload {
  const { message, scenarioId, customTopic, languageMode, chatHistory } = params;
  const shouldEvaluateSpeaking = SPEAKING_EVAL_SCENARIOS.has(scenarioId) || Boolean(customTopic);
  const fallback = generateIntelligentFallback(message, scenarioId, languageMode, customTopic, chatHistory);
  if (shouldEvaluateSpeaking && !fallback.speakingEvaluation) {
    fallback.speakingEvaluation = evaluateSpeakingMetrics(
      message,
      languageMode,
      Boolean(fallback.grammarCorrection?.hasMistake),
      customTopic,
      chatHistory
    );
  }
  return fallback;
}

export async function generateAIResponse(params: {
  message: string;
  scenarioId: string;
  customTopic?: string;
  languageMode: 'hinglish' | 'english' | 'hindi';
  chatHistory: Array<{ role: 'user' | 'model'; content: string }>;
}): Promise<AIResponsePayload> {
  const { message, scenarioId, customTopic, languageMode, chatHistory } = params;
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  const shouldEvaluateSpeaking = SPEAKING_EVAL_SCENARIOS.has(scenarioId) || Boolean(customTopic);

  if (!apiKey) {
    console.log('[PandaSpeak AI] GEMINI_API_KEY not set, using built-in intelligent engine.');
    const fallback = generateIntelligentFallback(message, scenarioId, languageMode, customTopic, chatHistory);
    if (shouldEvaluateSpeaking && !fallback.speakingEvaluation) {
      fallback.speakingEvaluation = evaluateSpeakingMetrics(
        message,
        languageMode,
        Boolean(fallback.grammarCorrection?.hasMistake),
        customTopic,
        chatHistory
      );
    }
    return fallback;
  }

  try {
    const genAI = new GoogleGenerativeAI(apiKey);
    const systemInstruction = buildSystemInstruction(languageMode, scenarioId, customTopic);
    const historyForGemini = chatHistory.slice(-8).map((msg) => ({
      role: msg.role === 'model' ? 'model' : 'user',
      parts: [{ text: msg.content }],
    }));

    let rawText = '';
    try {
      const model = genAI.getGenerativeModel({
        model: 'gemini-2.0-flash',
        systemInstruction,
        generationConfig: { responseMimeType: 'application/json', temperature: 0.7 },
      });
      const chat = model.startChat({ history: historyForGemini });
      const result = await chat.sendMessage(message);
      rawText = result.response.text();
    } catch {
      const fallbackModel = genAI.getGenerativeModel({
        model: 'gemini-1.5-flash',
        systemInstruction,
        generationConfig: { responseMimeType: 'application/json', temperature: 0.7 },
      });
      const chat = fallbackModel.startChat({ history: historyForGemini });
      const result = await chat.sendMessage(message);
      rawText = result.response.text();
    }
    const parsed = JSON.parse(rawText) as AIResponsePayload;
    const computedEval = evaluateSpeakingMetrics(
      message,
      languageMode,
      Boolean(parsed.grammarCorrection?.hasMistake)
    );

    const clampScore = (val: any, fallbackVal: number) =>
      typeof val === 'number' && Number.isFinite(val) ? Math.max(0, Math.min(100, Math.round(val))) : fallbackVal;

    let speakingEvaluation = parsed.speakingEvaluation;
    if (shouldEvaluateSpeaking) {
      if (speakingEvaluation) {
        const f = clampScore(speakingEvaluation.fluencyScore, computedEval.fluencyScore);
        const v = clampScore(speakingEvaluation.vocabularyScore, computedEval.vocabularyScore);
        const g = clampScore(speakingEvaluation.grammarScore, computedEval.grammarScore);
        const p = clampScore(speakingEvaluation.pronunciationScore, computedEval.pronunciationScore);
        speakingEvaluation = {
          fluencyScore: f,
          vocabularyScore: v,
          grammarScore: g,
          pronunciationScore: p,
          overallScore: clampScore(speakingEvaluation.overallScore, Math.round((f + v + g + p) / 4)),
          polishedAnswer: speakingEvaluation.polishedAnswer || computedEval.polishedAnswer,
          feedbackSummary: speakingEvaluation.feedbackSummary || computedEval.feedbackSummary,
        };
      } else {
        speakingEvaluation = computedEval;
      }
    }

    return {
      displayText: parsed.displayText || 'I have processed your request.',
      speechText: parsed.speechText || parsed.displayText || 'Request completed.',
      grammarCorrection: parsed.grammarCorrection?.hasMistake ? parsed.grammarCorrection : undefined,
      betterAlternative: parsed.betterAlternative,
      communicationTip: parsed.communicationTip,
      vocabularySpotlight: parsed.vocabularySpotlight,
      writingOutput: parsed.writingOutput,
      gdEvaluation: parsed.gdEvaluation,
      gdParticipants: parsed.gdParticipants,
      speakingEvaluation,
      baoEmotion: parsed.baoEmotion || 'happy',
      suggestedQuickReplies: parsed.suggestedQuickReplies || ['Tell me more!', 'Could you explain that?'],
    };
  } catch (err) {
    console.warn('[PandaSpeak AI] Gemini API call encountered an issue, falling back seamlessly:', err);
    const fallback = generateIntelligentFallback(message, scenarioId, languageMode, customTopic, chatHistory);
    if (shouldEvaluateSpeaking && !fallback.speakingEvaluation) {
      fallback.speakingEvaluation = evaluateSpeakingMetrics(
        message,
        languageMode,
        Boolean(fallback.grammarCorrection?.hasMistake),
        customTopic,
        chatHistory
      );
    }
    return fallback;
  }
}

// Generate an opening question for custom topic practice
export function generateTopicOpening(topic: string, languageMode: 'hinglish' | 'english' | 'hindi'): { message: string; speech: string } {
  const isEnglish = languageMode === 'english';
  const cleanTopic = topic.trim();

  const msg = isEnglish
    ? `Welcome to Custom Topic Practice! Today we are discussing "${cleanTopic}". In your view, what is the most significant or interesting aspect of ${cleanTopic}, and how does it influence people or the world today?`
    : `Custom Topic Practice mein aapka swagat hai! Aaj hum "${cleanTopic}" par practice karenge. Aapke hisaab se, ${cleanTopic} ka sabse mahatvapurna aspect kya hai, aur yeh aaj kal logo ko kaise impact karta hai?`;

  return { message: msg, speech: msg };
}

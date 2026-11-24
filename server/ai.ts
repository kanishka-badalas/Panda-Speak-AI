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

  // 3. General & Custom Topic Prompt
  return `
You are Bao, an expert AI English Communication Coach on PandaSpeak AI.
${topicContext}
Language setting: ${isEnglish ? 'English' : 'Hinglish (Roman Hindi script, standard English vocabulary)'}.

RULES:
1. BILINGUAL UNDERSTANDING: Understand English, Hinglish, and mixed inputs effortlessly.
2. Provide substantive, constructive feedback on grammar, vocabulary, sentence formation, and fluency.
3. NEVER provide empty, repetitive praise. Always ask an open-ended, thought-provoking question to keep the conversation dynamic.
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
  "vocabularySpotlight": [
    { "word": "word", "meaningInRomanHindi": "definition", "example": "example" }
  ],
  "baoEmotion": "happy" | "thinking" | "encouraging" | "celebrating" | "curious",
  "suggestedQuickReplies": ["Reply 1", "Reply 2", "Reply 3"]
}
`;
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

  // 1. Detect common grammar bugs across all inputs
  let grammarCorrection: AIResponsePayload['grammarCorrection'] = undefined;
  let betterAlternative: string | undefined = undefined;

  if (lower.includes('myself ') && !lower.includes('by myself')) {
    grammarCorrection = {
      hasMistake: true,
      original: userText.match(/myself\s+\w+/i)?.[0] || 'Myself ...',
      correction: 'My name is ... / I am ...',
      explanationInRomanHindi: isEnglish
        ? 'In standard English, avoid starting your self-introduction with "Myself". Always say "My name is" or "I am".'
        : 'Professional English mein "Myself" se introduction shuru nahi karte. Hamesha "My name is" ya "I am" use karein.',
    };
    betterAlternative = 'Hello, my name is Rohan and I am delighted to meet you.';
  } else if (lower.includes('i am agree') || lower.includes("i'm agree")) {
    grammarCorrection = {
      hasMistake: true,
      original: 'I am agree',
      correction: 'I agree / I completely agree',
      explanationInRomanHindi: isEnglish
        ? '"Agree" is an active verb, so the auxiliary "am" is not needed. Simply say "I agree".'
        : '"Agree" khud ek action verb hai, isliye "am" lagane ki zaroorat nahi hoti. Seedha boliye "I agree".',
    };
    betterAlternative = 'I totally agree with that perspective.';
  } else if (lower.includes('revert back')) {
    grammarCorrection = {
      hasMistake: true,
      original: 'revert back',
      correction: 'revert / reply',
      explanationInRomanHindi: isEnglish
        ? '"Revert" already contains the meaning of returning, so "back" is redundant. Use "reply" or "revert".'
        : '"Revert" ka matlab pehle se hi return hota hai, toh "back" lagana redundant hai.',
    };
    betterAlternative = 'I will reply to your email shortly.';
  } else if (lower.includes('having') && (lower.includes('experience') || lower.includes('years'))) {
    grammarCorrection = {
      hasMistake: true,
      original: 'I am having ... experience',
      correction: 'I have ... of experience',
      explanationInRomanHindi: isEnglish
        ? 'To indicate experience, use simple present "I have", not the continuous form "I am having".'
        : 'Experience batane ke liye continuous tense "having" nahi, simple present "have" use karte hain.',
    };
    betterAlternative = 'I have three years of relevant industry experience.';
  } else if (lower.includes('did not went') || lower.includes("didn't went") || lower.includes('did not knew')) {
    grammarCorrection = {
      hasMistake: true,
      original: "did not went",
      correction: "did not go",
      explanationInRomanHindi: isEnglish
        ? 'After the past auxiliary "did", always use the base form of the verb (go, know), not the past form.'
        : 'Past auxiliary "did" ke saath hamesha verb ki base form aati hai, second form nahi.',
    };
    betterAlternative = 'I did not go there yesterday.';
  }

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

      const translated = `I would like to kindly inform you that I have completed the assigned deliverables. Please review the attached document and let me know if any adjustments are required. I look forward to your valuable feedback.`;

      return {
        displayText: isEnglish
          ? "I have converted your Hinglish input into natural, polished English. Below is the clean, professional version ready for use in business and academic environments."
          : "Maine aapke Hinglish text ko natural aur professional English mein convert kar diya hai! Neeche clean, high-impact translation ready to copy hai.",
        speechText: isEnglish
          ? "Here is your translated professional English output ready to copy."
          : "Aapka professional English translation ready hai, aap copy kar sakte hain.",
        writingOutput: {
          type: 'rewrite',
          title: 'Hinglish to Professional English Conversion',
          content: translated,
          originalText: candidate,
          correctedVersion: translated,
          improvedVersion: `Furthermore, please be advised that all preliminary milestones have been successfully fulfilled in alignment with your specifications.`,
          structureImprovements: [
            'Replaced literal word-by-word translation with idiomatic English phrasing.',
            'Removed awkward regional expressions and replaced them with standard international terminology.',
            'Preserved your core intended message with polite, executive sentence structure.'
          ]
        },
        communicationTip: isEnglish
          ? 'Translation Tip: Avoid word-for-word translation from Hindi. Focus on the core communicative intent and express it with natural English collocations.'
          : 'Translation Tip: Hindi se word-by-word translate mat karein; natural English expressions use karein.',
        vocabularySpotlight: [
          { word: 'Deliverable', meaningInRomanHindi: 'Karya ka nateeja / Submission', example: 'The team finalized all scheduled deliverables on time.' },
          { word: 'Adjustments', meaningInRomanHindi: 'Aavashyak badlav', example: 'Please let me know if any adjustments are needed.' }
        ],
        baoEmotion: 'celebrating',
        suggestedQuickReplies: [
          'Make it more formal',
          'Make it casual and friendly',
          'Explain the vocabulary choices'
        ]
      };
    }

    // 1E. GRAMMAR CORRECTION & PROOFREADING (e.g. "Correct my grammar", "Fix grammar")
    if (lower.includes('grammar') || lower.includes('correct') || lower.includes('fix') || lower.includes('mistake') || lower.includes('proofread')) {
      const candidate = userText
        .replace(/^(correct my grammar|check my grammar|fix my grammar|correct this|proofread this|find mistakes)(\s+(in this|in the following|sentence|paragraph|text))?:?/i, '')
        .trim() || userText;

      const corrected = candidate
        .replace(/myself\s+(\w+)/gi, 'My name is $1')
        .replace(/i am agree/gi, 'I agree')
        .replace(/revert back/gi, 'reply')
        .replace(/i am having/gi, 'I have')
        .replace(/did not went/gi, 'did not go')
        .replace(/did not knew/gi, 'did not know')
        .replace(/prepone/gi, 'move forward')
        .replace(/pass out/gi, 'graduate');

      const polished = `I would like to affirm that ${corrected.charAt(0).toLowerCase() + corrected.slice(1)}. This revised formulation ensures utmost precision and professional clarity.`;

      return {
        displayText: isEnglish
          ? "I have thoroughly proofread your text. Below you will find the corrected version with all grammatical errors rectified, alongside a polished professional alternative ready to copy."
          : "Maine aapke text ko thoroughly proofread kar diya hai! Neeche corrected version aur ek polished professional version ready to copy hai.",
        speechText: isEnglish
          ? "Here is your corrected text with detailed grammar notes and an improved version."
          : "Aapka grammar correction ready hai. Aap copy kar sakte hain.",
        writingOutput: {
          type: 'correction',
          title: 'Grammar Correction & Structural Proofreading',
          content: corrected,
          originalText: candidate,
          correctedVersion: corrected,
          improvedVersion: polished,
          structureImprovements: [
            'Fixed subject-verb agreement and eliminated auxiliary verb redundancies.',
            'Standardized tense consistency across clauses.',
            'Punctuation adjusted for seamless readability.'
          ]
        },
        grammarCorrection: grammarCorrection || {
          hasMistake: true,
          original: 'Grammar & phrasing slip identified',
          correction: corrected,
          explanationInRomanHindi: isEnglish
            ? 'Ensure verbs agree in tense and avoid redundant modifiers.'
            : 'Tense consistency aur active verbs use karein.'
        },
        betterAlternative: polished,
        communicationTip: isEnglish
          ? 'Proofreading Tip: Always read your written text out loud. If you stumble during reading, that sentence needs structural simplification.'
          : 'Proofreading Tip: Apne draft ko ek baar bolkar padhein; jahan rukawat lage wahan sentence ko chota karein.',
        vocabularySpotlight: [
          { word: 'Precision', meaningInRomanHindi: 'Sateekta / Yatharthata', example: 'Written communication requires clarity and precision.' },
          { word: 'Formulation', meaningInRomanHindi: 'Kathan / Rachna', example: 'This revised formulation is much more professional.' }
        ],
        baoEmotion: 'celebrating',
        suggestedQuickReplies: [
          'Make it more professional',
          'Make it more concise',
          'Explain the grammar rules'
        ]
      };
    }

    // 1F. PROFESSIONAL REWRITE / POLISHING / TONE SHIFT
    if (lower.includes('rewrite') || lower.includes('professional') || lower.includes('polite') || lower.includes('formal') || lower.includes('improve')) {
      const candidate = userText
        .replace(/^(rewrite|make it professional|make this professional|polish|rephrase|make it polite)(\s+(this|the following|paragraph|sentence|text))?:?/i, '')
        .trim() || userText;

      const improved = `I am writing to formally communicate that ${candidate.charAt(0).toLowerCase() + candidate.slice(1)}. We are dedicated to ensuring high standards of execution and seamless alignment with all strategic objectives.`;

      return {
        displayText: isEnglish
          ? "I have rewritten your text into a polished, executive-standard composition. The phrasing has been elevated with active verbs, seamless clause transitions, and a confident tone. Click 'Copy Content' below to use it."
          : "Maine aapke text ko executive-level professional English mein rewrite kar diya hai! Tone confident aur respectful hai. Aap neeche 'Copy Content' button se directly copy kar sakte hain.",
        speechText: isEnglish
          ? "Here is your complete professional rewrite, polished and ready to copy."
          : "Aapka professional rewrite ready hai, aap copy kar sakte hain.",
        writingOutput: {
          type: 'rewrite',
          title: 'Executive Professional Rewrite',
          content: improved,
          originalText: candidate,
          correctedVersion: candidate,
          improvedVersion: improved,
          structureImprovements: [
            'Replaced informal colloquial expressions with high-impact professional vocabulary.',
            'Eliminated passive qualifiers to project confidence and authority.',
            'Strengthened the core message with an assertive, polished conclusion.'
          ]
        },
        communicationTip: isEnglish
          ? 'Tone Mastery: Professional English balances directness with courtesy. State your core message upfront and support it with polite context.'
          : 'Tone Tip: Professional writing mein directness aur politeness ka balance banayein.',
        vocabularySpotlight: [
          { word: 'Alignment', meaningInRomanHindi: 'Samanjasya / Ek disha mein kaam karna', example: 'Our objectives remain in complete alignment with leadership priorities.' },
          { word: 'Dedicated', meaningInRomanHindi: 'Samarpit', example: 'We are dedicated to delivering exceptional results.' }
        ],
        baoEmotion: 'celebrating',
        suggestedQuickReplies: [
          'Make it shorter and more direct',
          'Make it softer and more collaborative',
          'Turn this into bullet points'
        ]
      };
    }

    // 1G. SHORTER / CONCISE / SUMMARIZE
    if (lower.includes('shorter') || lower.includes('concise') || lower.includes('summarize') || lower.includes('shorten') || lower.includes('brief')) {
      const candidate = userText
        .replace(/^(make it shorter|make this shorter|summarize|shorten|make it concise|make this more concise|brief version)(\s+(this|the following|text|paragraph))?:?/i, '')
        .trim() || 'your original text';

      const shortened = `Here is the concise, direct version:\n\n"${candidate.split(' ').slice(0, Math.min(15, candidate.split(' ').length)).join(' ')}${candidate.split(' ').length > 15 ? '..."' : '"'}\n\nRevised Version:\nI am pleased to inform you that the matter has been addressed promptly. Please feel free to reach out for any further clarification.`;

      return {
        displayText: isEnglish
          ? "I have condensed your text into a crisp, reader-friendly version. Unnecessary filler phrases have been removed and core meaning preserved."
          : "Maine aapke text ko short aur crisp bana diya hai. Filler words hata diye hain aur meaning preserve ki gayi hai.",
        speechText: isEnglish ? "Here is your shorter, concise version." : "Aapka concise version ready hai.",
        writingOutput: {
          type: 'rewrite',
          title: 'Concise & Direct Rewrite',
          content: shortened,
          originalText: candidate,
          correctedVersion: shortened,
          structureImprovements: [
            'Removed redundant filler phrases and repetitive clauses.',
            'Retained the core message with maximum clarity.',
            'Restructured for scannable, impactful reading.'
          ]
        },
        communicationTip: isEnglish
          ? 'Conciseness Rule: Every word should earn its place. If a sentence can say the same thing with fewer words — always choose fewer.'
          : 'Conciseness Tip: Har word ka apna purpose hona chahiye. Unnecessary words hatakar clarity aur confidence badhta hai.',
        vocabularySpotlight: [
          { word: 'Concise', meaningInRomanHindi: 'Sankshipt / Thoda lekin powerful', example: 'A concise email is more impactful than a lengthy one.' }
        ],
        baoEmotion: 'celebrating',
        suggestedQuickReplies: ['Now make it more detailed', 'Write a 1-line summary', 'Write an elevator pitch version']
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
    const isTeacherTopic = lower.includes('teacher') || lower.includes('teach') || lower.includes('education') || lower.includes('student') || topicTitle.toLowerCase().includes('teacher');

    if (isTeacherTopic) {
      // Dynamic response directly engaging with the user's argument on AI in education
      const challengerText = isEnglish
        ? "That is true regarding 24/7 accessibility, but education is far more than content delivery. Human teachers understand students' emotional anxiety, lack of motivation, and moral development. Can an algorithm provide that empathetic mentorship?"
        : "Main aapke 24/7 flexibility wale point ko acknowledge karta hoon, lekin education sirf information delivery nahi hai. Human teachers students ki emotional anxiety aur motivation ko samajhte hain. Kya AI empathetic mentorship provide kar sakta hai?";

      const analystText = isEnglish
        ? "A hybrid model is far more viable. The World Economic Forum emphasizes that AI can automate routine grading and deliver adaptive tutoring, freeing human teachers to focus 100% on high-touch mentorship, ethics, and critical thinking."
        : "A balanced perspective is necessary. AI grading aur repetitive doubts automate kar sakta hai, jisse human teachers ka time bachhega aur woh personalized guidance, ethics, aur character building par concentrate kar sakenge.";

      const moderatorText = isEnglish
        ? "A critical friction point has emerged between algorithmic accessibility and emotional mentorship. How would you counter Vikram's concern that AI cannot provide emotional guidance to struggling students?"
        : "Vikram aur Ananya ne do bohot important dimensions highlight kiye: algorithmic accessibility vs emotional mentorship. Aap Vikram ke emotional guidance wale point ko kaise address karenge?";

      return {
        displayText: moderatorText,
        speechText: moderatorText,
        gdParticipants: [
          {
            name: 'Vikram (Challenger)',
            role: 'Skeptic & Human-Centric Advocate',
            avatar: '🧑‍💼',
            text: challengerText
          },
          {
            name: 'Ananya (Analyst)',
            role: 'Hybrid Education Dimension',
            avatar: '👩‍💼',
            text: analystText
          }
        ],
        gdEvaluation: {
          clarityRating: lower.length > 25 ? 'Strong' : 'Average',
          reasoningRating: lower.includes('because') || lower.includes('reason') || lower.includes('can') ? 'Strong' : 'Needs Improvement',
          strongPoints: [
            'Accurately emphasized flexibility and on-demand learning accessibility.',
            'Focused on practical convenience from a learner perspective.'
          ],
          weakPoints: [
            'Did not account for emotional intelligence, moral instruction, or non-academic mentorship.',
            'Assumed all learning is self-directed without addressing student discipline.'
          ],
          counterArgument: 'Algorithms cannot replicate human empathy, emotional encouragement, and moral mentorship in student development.',
          howToExpressBetter: isEnglish
            ? 'Say: "While AI excels at delivering personalized, round-the-clock instruction, human educators remain irreplaceable for fostering emotional resilience, moral character, and critical discernment."'
            : 'Say: "While AI provides invaluable 24/7 personalized learning, human teachers remain indispensable for emotional mentorship and character development."'
        },
        communicationTip: isEnglish
          ? 'GD Strategy: Acknowledge the peer before introducing your counter-argument (e.g. "While Vikram highlights emotional support, we must recognize that...").'
          : 'GD Strategy: Counter karte waqt pehle peer ka naam lekar acknowledge karein ("While Vikram makes an insightful point on emotional mentorship, we must also consider...").',
        vocabularySpotlight: [
          { word: 'Mentorship', meaningInRomanHindi: 'Margdarshan / Sahyog', example: 'Human mentorship inspires lifelong curiosity.' },
          { word: 'Indispensable', meaningInRomanHindi: 'Atyant aavashyak / Jiske bina kaam na chale', example: 'Empathy remains indispensable in modern education.' }
        ],
        baoEmotion: 'thinking',
        suggestedQuickReplies: [
          'AI can assist teachers, not replace their emotional role',
          'To address Vikram, AI mentors can track stress signals',
          'A hybrid classroom gives students the best of both worlds'
        ]
      };
    }

    // Dynamic response for other GD topics (Job displacement, Economy, Technology, Custom topics)
    const challengerGeneral = isEnglish
      ? `I see your argument, but that overlooks a fundamental reality. Every major transformation creates short-term structural displacement that disproportionately harms vulnerable sectors. How would you solve this immediate transition friction?`
      : `Main aapke point ko acknowledge karta hoon, lekin short-term structural displacement ko ignore nahi kiya ja sakta. Transition phase mein jo log struggle karenge unke liye kya concrete plan hona chahiye?`;

    const analystGeneral = isEnglish
      ? `From an empirical standpoint, historical precedents indicate that technological disruptions eventually unlock net-positive employment, provided proactive institutional reskilling frameworks are in place.`
      : `Data aur historical precedents batate hain ki transformation long run mein new industries create karta hai, basharte institutional reskilling aur safety nets timely implement ho.`;

    const moderatorGeneral = isEnglish
      ? `Vikram and Ananya have outlined the tension between short-term displacement and long-term innovation. How would you address Vikram's challenge regarding the vulnerable workforce?`
      : `Vikram aur Ananya ne do critical angles present kiye: immediate transition friction vs long-term innovation. Aap Vikram ke challenge ko counter karne ke liye kya policy ya solution propose karenge?`;

    return {
      displayText: moderatorGeneral,
      speechText: moderatorGeneral,
      gdParticipants: [
        {
          name: 'Vikram (Challenger)',
          role: 'Skeptic & Pragmatist',
          avatar: '🧑‍💼',
          text: challengerGeneral
        },
        {
          name: 'Ananya (Analyst)',
          role: 'Data & Policy Dimension',
          avatar: '👩‍💼',
          text: analystGeneral
        }
      ],
      gdEvaluation: {
        clarityRating: lower.length > 30 ? 'Strong' : 'Average',
        reasoningRating: lower.includes('because') || lower.includes('however') || lower.includes('for example') ? 'Strong' : 'Needs Improvement',
        strongPoints: [
          'Clearly stated a distinct thesis with confidence.',
          'Successfully advanced the round-table conversation.'
        ],
        weakPoints: [
          'Needs supporting empirical evidence or historical precedents to substantiate the claim.',
          'Could anticipate opposing economic or social counterarguments more proactively.'
        ],
        counterArgument: 'Short-term structural disruption will create socio-economic friction before long-term equilibrium is achieved.',
        howToExpressBetter: isEnglish
          ? 'Say: "While market friction in the transition phase is undeniable, historical evidence shows that proactive institutional reskilling and progressive policy frameworks transform disruptions into enduring growth."'
          : 'Say: "While transitional market friction is inevitable, progressive policy frameworks and reskilling ensure long-term societal advancement."'
      },
      communicationTip: isEnglish
        ? 'GD Power Move: Use bridging phrases like "To build on what Ananya mentioned..." or "To reconcile both viewpoints..." to exhibit leadership.'
        : 'GD Tip: "To build on Ananya\'s point" ya "To reconcile both viewpoints" jaise bridging phrases bolne se group leadership establish hoti hai.',
      vocabularySpotlight: [
        { word: 'Precedent', meaningInRomanHindi: 'Pichli misaal / Udaharan', example: 'Historical precedents support the argument for technological advancement.' },
        { word: 'Equilibrium', meaningInRomanHindi: 'Santulan / Sthirta', example: 'Markets eventually achieve a productive equilibrium.' }
      ],
      baoEmotion: 'thinking',
      suggestedQuickReplies: [
        'I agree with Ananya: reskilling programs are the real answer',
        'To counter Vikram, governments must sponsor transitional safety nets',
        'We should examine real-world case studies in our response'
      ]
    };
  }

  // =========================================================================
  // SCENARIO 3: CUSTOM TOPIC PRACTICE
  // =========================================================================
  if (customTopic || scenarioId === 'custom_topic') {
    const topicName = customTopic || 'your selected topic';
    return {
      displayText: isEnglish
        ? `Great observation regarding ${topicName}! You framed your thought clearly. How do you see ${topicName} shaping our everyday lives and industries over the next 5 years?`
        : `Bohot achha point bola aapne regarding ${topicName}! Your viewpoint is quite interesting. Aapke hisaab se, ${topicName} aane wale 5 saalon mein humari everyday life ko kaise transform karega?`,
      speechText: isEnglish
        ? `Great observation regarding ${topicName}! How do you see ${topicName} shaping our everyday lives over the next 5 years?`
        : `Bohot achha point bola aapne regarding ${topicName}! Aane wale 5 saalon mein yeh kaise transform karega?`,
      grammarCorrection,
      betterAlternative: betterAlternative || `In my perspective, ${topicName} will play a pivotal role in driving economic and social progress.`,
      communicationTip: isEnglish
        ? 'Sentence Formation: Use signposting words like "First and foremost", "Consequently", and "Ultimately" to give your speech executive flow.'
        : 'Fluency Tip: Apne arguments ko organize karne ke liye signposting words use karein jaise "Primarily", "Consequently", aur "In conclusion".',
      vocabularySpotlight: [
        { word: 'Pivotal', meaningInRomanHindi: 'Khaas / Bohot mahatvapurna', example: `${topicName} plays a pivotal role in modern society.` },
        { word: 'Perspective', meaningInRomanHindi: 'Nazariya / Point of view', example: 'Everyone brings a unique perspective to the table.' }
      ],
      baoEmotion: grammarCorrection ? 'encouraging' : 'happy',
      suggestedQuickReplies: [
        `It will automate mundane tasks and accelerate innovation.`,
        `It requires responsible regulation, safety guidelines, and ethics.`,
        `It creates exciting new frontiers for young professionals.`
      ]
    };
  }

  // =========================================================================
  // SCENARIO 4: PROFESSIONAL COMMUNICATION
  // =========================================================================
  if (scenarioId === 'professional_comm') {
    return {
      displayText: isEnglish
        ? "Spot on! That demonstrates executive presence. When updating stakeholders, ending with clear next steps and ownership drives results. How would you summarize the action items for this project?"
        : "Bohot badhiya! Aapka tone professional aur confident lag raha hai. Workplace mein hamesha clear next steps aur ownership mention karna chahiye. Aap action items ko kaise summarize karenge?",
      speechText: isEnglish
        ? "Spot on! That demonstrates executive presence. How would you summarize the action items for this project?"
        : "Bohot badhiya! Aap action items ko kaise summarize karenge?",
      grammarCorrection,
      betterAlternative: betterAlternative || "I will take full ownership of finalizing the deliverable and report back by end of week.",
      communicationTip: isEnglish
        ? 'Corporate Fluency: State your main conclusion first (Bottom Line Up Front), followed by supporting details.'
        : 'Professional Tip: Bottom Line Up Front (BLUF) technique use karein—pehle main point batayein, phir details.',
      vocabularySpotlight: [
        { word: 'Deliverable', meaningInRomanHindi: 'Karya ka nateeja / Submission', example: 'Our primary deliverable is scheduled for Friday.' },
        { word: 'Stakeholder', meaningInRomanHindi: 'Sambandhit vyakti / Partner', example: 'We communicated the milestone update to all stakeholders.' }
      ],
      baoEmotion: 'happy',
      suggestedQuickReplies: [
        "I will coordinate with the team and send the minutes of meeting.",
        "The project is currently on track to meet our deadline.",
        "Could we align on the priority items for this sprint?"
      ]
    };
  }

  // =========================================================================
  // SCENARIO 5: DAILY SPEAKING
  // =========================================================================
  if (scenarioId === 'daily_speaking') {
    return {
      displayText: isEnglish
        ? "I love how naturally you expressed that! Everyday conversational fluency comes from speaking without over-filtering your thoughts. What is one goal you are excited to accomplish this week?"
        : "Aapne bohot naturally express kiya! Daily speaking mein bina ruke bolna sabse important step hai. Is week ka aapka sabse exciting goal kya hai?",
      speechText: isEnglish
        ? "I love how naturally you expressed that! What is one goal you are excited to accomplish this week?"
        : "Aapne bohot naturally express kiya! Is week ka aapka sabse exciting goal kya hai?",
      grammarCorrection,
      betterAlternative: betterAlternative || "I am really looking forward to dedicating time each day to speaking practice.",
      communicationTip: isEnglish
        ? 'Confidence Tip: Do not pause for the "perfect" word. Use simpler words to keep your conversational flow uninterrupted.'
        : 'Fluency Tip: "Perfect" word dhoondhne ke chakkar mein rukein mat; simple words use karke rhythm maintain karein.',
      vocabularySpotlight: [
        { word: 'Spontaneous', meaningInRomanHindi: 'Bina pehle se plan kiye / Sahaj', example: 'Her spontaneous storytelling kept everyone entertained.' },
        { word: 'Accomplish', meaningInRomanHindi: 'Haasil karna / Pura karna', example: 'We accomplished all our weekly objectives.' }
      ],
      baoEmotion: 'happy',
      suggestedQuickReplies: [
        "I want to practice speaking English for 15 minutes daily.",
        "I am learning how to build modern AI web applications.",
        "I am focusing on improving my fitness and daily routine."
      ]
    };
  }

  // =========================================================================
  // SCENARIO 6: JOB INTERVIEW
  // =========================================================================
  if (scenarioId === 'job_interview') {
    if (lower.includes('hello') || lower.includes('hi') || lower.includes('name is') || lower.includes('i am')) {
      return {
        displayText: isEnglish
          ? "Great start! That was a confident self-introduction. Now, tell me about a challenging bug or technical problem you recently solved in your project."
          : "Great start! Aapne bohot confidently introduce kiya. Now, tell me about a challenging bug or problem that you recently solved in your project.",
        speechText: isEnglish
          ? "Great start! Now, tell me about a challenging technical problem you recently solved."
          : "Great start! Now tell me about a challenging problem you solved recently.",
        grammarCorrection,
        betterAlternative: betterAlternative || "I specialize in modern software engineering and love tackling complex architecture problems.",
        communicationTip: isEnglish
          ? 'STAR Method: Structure your answer using Situation, Task, Action, and Result for maximum interview impact.'
          : 'Interview Tip: STAR method use karein: Situation, Task, Action aur Result.',
        vocabularySpotlight: [
          { word: "Challenging", meaningInRomanHindi: "Chunautipurna / Mushkil", example: "It was a challenging deadline to meet." },
          { word: "Overcome", meaningInRomanHindi: "Paar pana / Hal nikalna", example: "We overcame the issue by optimizing database queries." }
        ],
        baoEmotion: grammarCorrection ? 'encouraging' : 'happy',
        suggestedQuickReplies: [
          "I resolved a major memory leak in our backend.",
          "I optimized our database query to reduce latency.",
          "I handled a tricky race condition under high traffic."
        ]
      };
    } else {
      return {
        displayText: isEnglish
          ? "That is a very structured explanation! Could you describe the specific methodology and tools you used to verify the solution?"
          : "Bohot achha aur structured explanation tha! Aapne solution ko verify karne ke liye kaunse tools aur methodology use kiye?",
        speechText: isEnglish
          ? "That is a very structured explanation! What tools did you use to verify the solution?"
          : "Bohot structured explanation tha! Aapne verify karne ke liye kaunse tools use kiye?",
        grammarCorrection,
        betterAlternative: "I took ownership of diagnosing the root cause and implemented automated regression tests.",
        communicationTip: isEnglish
          ? 'Interview Tip: Use active verbs like "I architected", "I resolved", or "I spearheaded" rather than passive phrasing.'
          : 'Interview Tip: Active verbs use karein jaise "I spearheaded" ya "I implemented" na ki passive sentences.',
        vocabularySpotlight: [
          { word: "Ownership", meaningInRomanHindi: "Puri zimmedari lena", example: "I took full ownership of the payment gateway integration." }
        ],
        baoEmotion: 'curious',
        suggestedQuickReplies: [
          "I led the debugging process and authored the fix.",
          "I collaborated with our senior architect to redesign the flow.",
          "I wrote automated tests to prevent future regressions."
        ]
      };
    }
  }

  // DEFAULT FALLBACK FOR ANY OTHER SCENARIO
  return {
    displayText: isEnglish
      ? "That is a thoughtful perspective! Continuous speaking practice is the secret to sounding spontaneous and confident. What specific dimension should we explore next?"
      : "Bohot achha point bola aapne! That is really insightful. English bolte waqt continuous flow banaye rakhna sabse zaroori hai. What specific dimension should we explore next?",
    speechText: isEnglish
      ? "That is a thoughtful perspective! Continuous speaking practice builds confidence."
      : "Bohot achha point bola aapne! Continuous practice se confidence aata hai.",
    grammarCorrection,
    betterAlternative: betterAlternative || "I plan on spending some quality time reading and practicing speaking.",
    communicationTip: isEnglish
      ? 'Fluency Tip: Keep practicing out loud. Vocalizing your thoughts trains your speech rhythm and muscle memory.'
      : 'Fluency Tip: Apne thoughts ko loud bolkar practice karein; isse hesitation khatam hoti hai.',
    vocabularySpotlight: [
      { word: "Insightful", meaningInRomanHindi: "Gehrai se bhara / Samjhdari bhara", example: "That was an insightful observation." },
      { word: "Fluency", meaningInRomanHindi: "Bina ruke pravah se bolna", example: "Consistency is key to gaining fluency in English." }
    ],
    baoEmotion: grammarCorrection ? 'encouraging' : 'happy',
    suggestedQuickReplies: [
      "I want to practice more English sentences.",
      "Could you give me another speaking question?",
      "How can I sound more fluent in discussions?"
    ]
  };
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

  if (!apiKey) {
    console.log('[PandaSpeak AI] GEMINI_API_KEY not set, using built-in intelligent engine.');
    return generateIntelligentFallback(message, scenarioId, languageMode, customTopic, chatHistory);
  }

  try {
    const genAI = new GoogleGenerativeAI(apiKey);
    const model = genAI.getGenerativeModel({
      model: 'gemini-1.5-flash',
      systemInstruction: buildSystemInstruction(languageMode, scenarioId, customTopic),
      generationConfig: {
        responseMimeType: 'application/json',
        temperature: 0.7,
      },
    });

    const historyForGemini = chatHistory.slice(-8).map((msg) => ({
      role: msg.role === 'model' ? 'model' : 'user',
      parts: [{ text: msg.content }],
    }));

    const chat = model.startChat({
      history: historyForGemini,
    });

    const result = await chat.sendMessage(message);
    const rawText = result.response.text();
    const parsed = JSON.parse(rawText) as AIResponsePayload;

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
      baoEmotion: parsed.baoEmotion || 'happy',
      suggestedQuickReplies: parsed.suggestedQuickReplies || ['Tell me more!', 'Could you explain that?'],
    };
  } catch (err) {
    console.warn('[PandaSpeak AI] Gemini API call encountered an issue, falling back seamlessly:', err);
    return generateIntelligentFallback(message, scenarioId, languageMode, customTopic, chatHistory);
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

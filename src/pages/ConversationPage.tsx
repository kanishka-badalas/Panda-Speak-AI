import React, { useState, useEffect, useRef } from 'react';
import {
  Volume2,
  VolumeX,
  Mic,
  MicOff,
  Send,
  Sparkles,
  AlertCircle,
  BookOpen,
  RefreshCw,
  Target,
  Globe,
  Compass,
  Copy,
  Check,
  FileText,
  Users,
  CheckCircle2,
  Timer,
  Play,
  Pause,
  Square,
  SkipForward,
  ChevronDown,
  ChevronUp,
  MessageCircle,
  Briefcase,
  Coffee,
  Plane,
  Mic2,
  Edit3,
} from 'lucide-react';
import { User, ChatMessage, Scenario, LanguageMode } from '../types';
import { generateOfflineCoachReply } from '../../server/ai';
import { PandaMascot, MascotEmotion } from '../components/mascot/PandaMascot';
import { Button } from '../components/ui/Button';
import { voiceService, speechRecognitionService } from '../lib/voice';

interface ConversationPageProps {
  user: User | null;
  onAwardXP: (xp: number) => void;
}

const PRESET_TOPICS = [
  'Technology & AI',
  'Higher Education',
  'Business & Startups',
  'Sports & Fitness',
  'Job Interviews',
  'Daily Life & Habits',
  'Current Affairs',
  'Travel & Culture',
];

// Map scenario IDs to icons for the module grid
const SCENARIO_ICONS: Record<string, React.ReactNode> = {
  writing_assistant: <Edit3 className="h-5 w-5" />,
  group_discussion: <Users className="h-5 w-5" />,
  professional_comm: <Briefcase className="h-5 w-5" />,
  daily_speaking: <Mic2 className="h-5 w-5" />,
  job_interview: <Briefcase className="h-5 w-5" />,
  cafe_order: <Coffee className="h-5 w-5" />,
  hotel_travel: <Plane className="h-5 w-5" />,
  free_talk: <MessageCircle className="h-5 w-5" />,
};

const SCENARIO_COLORS: Record<string, string> = {
  writing_assistant: 'border-panda-green/60 bg-panda-green/10 text-panda-green',
  group_discussion: 'border-panda-blue/60 bg-panda-blue/10 text-panda-blue',
  professional_comm: 'border-purple-500/60 bg-purple-500/10 text-purple-400',
  daily_speaking: 'border-panda-orange/60 bg-panda-orange/10 text-panda-orange',
  job_interview: 'border-pink-500/60 bg-pink-500/10 text-pink-400',
  cafe_order: 'border-yellow-500/60 bg-yellow-500/10 text-yellow-400',
  hotel_travel: 'border-cyan-500/60 bg-cyan-500/10 text-cyan-400',
  free_talk: 'border-teal-500/60 bg-teal-500/10 text-teal-400',
};

// ── Hardcoded fallback scenarios so the tab bar ALWAYS shows even when the API is unreachable ──
const FALLBACK_SCENARIOS: Scenario[] = [
  { id: 'writing_assistant', title: 'Writing Assistant', titleHinglish: 'English Writing & Grammar Assistant', description: 'Draft emails, letters, speeches, fix grammar and rewrite professionally.', initialMessage: "Welcome to Writing Assistant! What writing task can I help you with today?", initialSpeech: "Welcome to Writing Assistant! What would you like to write or improve?", icon: 'edit' },
  { id: 'group_discussion', title: 'Group Discussion', titleHinglish: 'Group Discussion & Debate Practice', description: 'Simulate realistic multi-participant GD rounds with live peer arguments and analysis.', initialMessage: "Welcome to Group Discussion! Today's topic: 'Should AI replace human teachers?' What is your opening viewpoint?", initialSpeech: "Welcome to Group Discussion! What is your opening viewpoint on today's topic?", icon: 'users' },
  { id: 'professional_comm', title: 'Professional Communication', titleHinglish: 'Workplace Meetings & Corporate Speaking', description: 'Master business meetings, status updates, client presentations and workplace dialogue.', initialMessage: "Welcome to Professional Communication! What workplace scenario would you like to practice?", initialSpeech: "Welcome to Professional Communication. What scenario would you like to practice?", icon: 'briefcase' },
  { id: 'daily_speaking', title: 'Daily Speaking', titleHinglish: 'Everyday Fluency & Confidence Practice', description: 'Speak about daily routines, hobbies, interests and build spontaneous speaking confidence.', initialMessage: "Welcome to Daily Speaking! How has your day been? Tell me something interesting!", initialSpeech: "Welcome to Daily Speaking! How has your day been so far?", icon: 'mic' },
  { id: 'job_interview', title: 'Software Developer Job Interview', titleHinglish: 'Tech Job Interview Practice', description: 'Practice technical and behavioral interview questions with confidence.', initialMessage: "Welcome to your technical round! Could you start by introducing yourself and what technologies you work with?", initialSpeech: "Welcome to your technical round! Could you please introduce yourself?", icon: 'briefcase' },
  { id: 'cafe_order', title: 'Ordering at a Metro Café', titleHinglish: 'Café Ordering Practice', description: 'Practice polite ordering, drink customization and paying in English.', initialMessage: "Hey there! Welcome to The Bamboo Roast. What can I get started for you today?", initialSpeech: "Hey there! Welcome to The Bamboo Roast. What can I get for you?", icon: 'coffee' },
  { id: 'hotel_travel', title: 'Hotel Check-In & Travel Inquiries', titleHinglish: 'Hotel Check-in & Travel Conversation', description: 'Practice check-in formalities, requesting amenities and travel conversations.', initialMessage: "Good evening and welcome to Grand Haven Hotel! Do you have a reservation with us?", initialSpeech: "Good evening and welcome to Grand Haven Hotel! Do you have a reservation?", icon: 'plane' },
  { id: 'free_talk', title: 'Casual Chit-Chat with Bao', titleHinglish: 'Open Casual Conversation', description: 'Talk freely about hobbies, movies, daily routine or personal goals.', initialMessage: "Hey friend! How are you doing? Tell me what is on your mind!", initialSpeech: "Hey friend! How are you doing today?", icon: 'message-circle' },
];

export const ConversationPage: React.FC<ConversationPageProps> = ({ user, onAwardXP }) => {
  const [scenarios, setScenarios] = useState<Scenario[]>(FALLBACK_SCENARIOS);
  const [selectedScenarioId, setSelectedScenarioId] = useState<string>('writing_assistant');
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [inputText, setInputText] = useState<string>('');
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [isListening, setIsListening] = useState<boolean>(false);
  const [showSilenceConfirm, setShowSilenceConfirm] = useState<boolean>(false);
  const [micError, setMicError] = useState<string | null>(null);
  const [activeSpeechMessageId, setActiveSpeechMessageId] = useState<string | null>(null);
  const [activeSpokenWord, setActiveSpokenWord] = useState<string>('');
  const [mascotEmotion, setMascotEmotion] = useState<MascotEmotion>('happy');
  const [copiedMessageId, setCopiedMessageId] = useState<string | null>(null);

  // Module selector panel (expanded grid vs compact tab bar)
  const [showModuleGrid, setShowModuleGrid] = useState<boolean>(false);

  // Custom Topic Practice states
  const [isCustomTopicMode, setIsCustomTopicMode] = useState<boolean>(false);
  const [customTopicInput, setCustomTopicInput] = useState<string>('');
  const [activeCustomTopic, setActiveCustomTopic] = useState<string>('');

  // Practice Language Mode (English or Hinglish)
  const [practiceLang, setPracticeLang] = useState<LanguageMode>(user?.languageMode || 'english');

  const messagesEndRef = useRef<HTMLDivElement>(null);
  const chatContainerRef = useRef<HTMLDivElement>(null);

  // Speaking timer states
  const [timerEnabled, setTimerEnabled] = useState<boolean>(false);
  const [timerSeconds, setTimerSeconds] = useState<number>(0);
  const [timerRunning, setTimerRunning] = useState<boolean>(false);
  const [timerDuration, setTimerDuration] = useState<number>(60);
  const timerIntervalRef = useRef<ReturnType<typeof setInterval> | null>(null);

  // Sync user language preference when prop changes
  useEffect(() => {
    if (user?.languageMode) {
      setPracticeLang(user.languageMode);
    }
  }, [user?.languageMode]);

  // Speaking timer logic
  useEffect(() => {
    if (timerRunning && timerEnabled) {
      timerIntervalRef.current = setInterval(() => {
        setTimerSeconds((prev) => {
          if (prev >= timerDuration) {
            setTimerRunning(false);
            clearInterval(timerIntervalRef.current!);
            return timerDuration;
          }
          return prev + 1;
        });
      }, 1000);
    } else {
      if (timerIntervalRef.current) {
        clearInterval(timerIntervalRef.current);
        timerIntervalRef.current = null;
      }
    }
    return () => {
      if (timerIntervalRef.current) clearInterval(timerIntervalRef.current);
    };
  }, [timerRunning, timerEnabled, timerDuration]);

  const startTimer = () => { setTimerSeconds(0); setTimerRunning(true); };
  const pauseTimer = () => setTimerRunning(false);
  const resetTimer = () => { setTimerRunning(false); setTimerSeconds(0); };
  const skipTimer = () => { setTimerRunning(false); setTimerSeconds(timerDuration); };

  // Load scenarios from API — fallback list is already pre-loaded so tabs always show
  useEffect(() => {
    // Always init the first scenario immediately from the fallback list
    const initialFallback = FALLBACK_SCENARIOS.find((s) => s.id === 'writing_assistant') || FALLBACK_SCENARIOS[0];
    if (initialFallback) {
      initScenario(initialFallback, practiceLang);
    }

    // Then try to hydrate from API (may update with server-side initial messages)
    fetch('/api/ai/scenarios')
      .then((res) => res.json())
      .then((data) => {
        if (data.scenarios && data.scenarios.length > 0) {
          setScenarios(data.scenarios);
        }
      })
      .catch(() => {
        // Silently ignore — we already have FALLBACK_SCENARIOS loaded
      });
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const initScenario = (scenario: Scenario, lang: LanguageMode = practiceLang) => {
    setIsCustomTopicMode(false);
    setActiveCustomTopic('');
    setShowModuleGrid(false);

    const greetingMsg: ChatMessage = {
      id: `msg-init-${Date.now()}`,
      sender: 'ai',
      text: scenario.initialMessage,
      speechText: scenario.initialSpeech,
      baoEmotion: 'happy',
      suggestedQuickReplies:
        scenario.id === 'writing_assistant'
          ? [
              'Write an email to my professor asking for an assignment extension',
              'Give me a speech on technology and future',
              'Correct my grammar: I goes to market yesterday',
            ]
          : scenario.id === 'group_discussion'
          ? [
              'AI creates more jobs because new tech industries emerge',
              'AI will cause severe unemployment in routine sectors',
              'A balanced approach with government reskilling is required',
            ]
          : scenario.id === 'professional_comm'
          ? [
              'I want to practice a job interview introduction',
              'Help me with a client presentation opening',
              'Practice a team meeting status update',
            ]
          : scenario.id === 'daily_speaking'
          ? [
              'Tell me about your morning routine',
              'What is your favorite hobby and why?',
              "Let's talk about weekend plans",
            ]
          : scenario.id === 'job_interview'
          ? [
              'My name is Rahul and I work with React and Node.js',
              'I have 2 years of experience in software development',
              'I recently solved a performance issue in our backend',
            ]
          : [
              'Hello! I am ready to practice.',
              'Could you give me an example?',
              "Let's begin the session!",
            ],
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
    };

    setMessages([greetingMsg]);
    setMascotEmotion('happy');
    speakAIMessage(greetingMsg, lang);
  };

  const startCustomTopic = async (topicToStart: string) => {
    const trimmed = topicToStart.trim();
    if (!trimmed) return;

    voiceService.stop();
    setIsCustomTopicMode(true);
    setActiveCustomTopic(trimmed);
    setSelectedScenarioId('custom_topic');
    setCustomTopicInput('');
    setShowModuleGrid(false);
    setIsLoading(true);
    setMascotEmotion('thinking');

    try {
      const res = await fetch('/api/ai/start-topic', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...(localStorage.getItem('pandaspeak_token')
            ? { Authorization: `Bearer ${localStorage.getItem('pandaspeak_token')}` }
            : {}),
        },
        body: JSON.stringify({
          topic: trimmed,
          languageMode: practiceLang,
        }),
      });

      const data = await res.json();
      const opening = data.opening || {
        message: `Welcome to Custom Topic Practice on "${trimmed}"! What is your viewpoint on this?`,
        speech: `Welcome to Custom Topic Practice on "${trimmed}"! What is your viewpoint on this?`,
      };

      const greetingMsg: ChatMessage = {
        id: `custom-topic-init-${Date.now()}`,
        sender: 'ai',
        text: opening.message,
        speechText: opening.speech,
        baoEmotion: 'happy',
        suggestedQuickReplies: [
          `In my opinion, ${trimmed} is very important.`,
          `I would like to share my experience with ${trimmed}.`,
          `Could you ask me a specific question about ${trimmed}?`,
        ],
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      };

      setMessages([greetingMsg]);
      setMascotEmotion('happy');
      speakAIMessage(greetingMsg, practiceLang);
    } catch (err) {
      console.error('Failed to start topic:', err);
      const fallbackMsg: ChatMessage = {
        id: `fallback-topic-${Date.now()}`,
        sender: 'ai',
        text: `Welcome to practice on "${trimmed}"! What are your main thoughts on this topic?`,
        speechText: `Welcome to practice on "${trimmed}"! What are your main thoughts on this topic?`,
        baoEmotion: 'happy',
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      };
      setMessages([fallbackMsg]);
      speakAIMessage(fallbackMsg, practiceLang);
    } finally {
      setIsLoading(false);
    }
  };

  // Smart scroll: only auto-scroll when user is near bottom
  const scrollToBottom = () => {
    if (!chatContainerRef.current) return;
    const container = chatContainerRef.current;
    const isNearBottom = container.scrollHeight - container.scrollTop - container.clientHeight < 200;
    if (isNearBottom) {
      messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    }
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  const handleScenarioChange = (id: string) => {
    speechRecognitionService.stopListening();
    setIsListening(false);
    setShowSilenceConfirm(false);
    setMicError(null);

    if (id === 'custom_topic') {
      setIsCustomTopicMode(true);
      setShowModuleGrid(false);
      return;
    }

    setIsCustomTopicMode(false);
    setSelectedScenarioId(id);
    setShowModuleGrid(false);
    const chosen = scenarios.find((s) => s.id === id);
    if (chosen) {
      voiceService.stop();
      initScenario(chosen, practiceLang);
    }
  };

  const handleCopy = async (textToCopy: string, messageId: string) => {
    try {
      if (navigator.clipboard && navigator.clipboard.writeText) {
        await navigator.clipboard.writeText(textToCopy);
      } else {
        const textarea = document.createElement('textarea');
        textarea.value = textToCopy;
        textarea.style.position = 'fixed';
        textarea.style.opacity = '0';
        document.body.appendChild(textarea);
        textarea.select();
        document.execCommand('copy');
        document.body.removeChild(textarea);
      }
      setCopiedMessageId(messageId);
      setTimeout(() => {
        setCopiedMessageId((cur) => (cur === messageId ? null : cur));
      }, 2500);
    } catch (err) {
      console.error('Copy failed:', err);
    }
  };

  const speakAIMessage = (msg: ChatMessage, lang: LanguageMode = practiceLang) => {
    if (!msg.speechText && !msg.text) return;
    voiceService.stop();
    setActiveSpeechMessageId(msg.id);
    setMascotEmotion((msg.baoEmotion as MascotEmotion) || 'happy');

    voiceService.speak(msg.speechText || msg.text, {
      languageMode: lang,
      rate: 0.92,
      onWordBoundary: (_charIndex, word) => {
        setActiveSpokenWord(word);
      },
      onEnd: () => {
        setActiveSpeechMessageId(null);
        setActiveSpokenWord('');
        setMascotEmotion('idle');
      },
    });
  };

  const handleSendMessage = async (textToSend: string) => {
    const trimmed = textToSend.trim();
    if (!trimmed || isLoading) return;

    voiceService.stop();
    setInputText('');
    setMascotEmotion('thinking');

    const userMsg: ChatMessage = {
      id: `user-${Date.now()}`,
      sender: 'user',
      text: trimmed,
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
    };

    setMessages((prev) => [...prev, userMsg]);
    setIsLoading(true);

    // Scroll to bottom immediately after user message
    setTimeout(() => messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' }), 50);

    try {
      const historyPayload = messages.slice(-8).map((m) => ({
        role: (m.sender === 'ai' ? 'model' : 'user') as 'model' | 'user',
        content: m.text,
      }));

      const res = await fetch('/api/ai/chat', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...(localStorage.getItem('pandaspeak_token')
            ? { Authorization: `Bearer ${localStorage.getItem('pandaspeak_token')}` }
            : {}),
        },
        body: JSON.stringify({
          message: trimmed,
          scenarioId: selectedScenarioId,
          customTopic: activeCustomTopic || undefined,
          languageMode: practiceLang,
          chatHistory: historyPayload,
        }),
      });

      if (!res.ok) {
        throw new Error(`Server returned ${res.status}`);
      }
      const data = await res.json();
      if (data.response) {
        const aiMsg: ChatMessage = {
          id: `ai-${Date.now()}`,
          sender: 'ai',
          text: data.response.displayText,
          speechText: data.response.speechText,
          grammarTip: data.response.grammarCorrection,
          betterAlternative: data.response.betterAlternative,
          communicationTip: data.response.communicationTip,
          vocabulary: data.response.vocabularySpotlight,
          writingOutput: data.response.writingOutput,
          gdEvaluation: data.response.gdEvaluation,
          gdParticipants: data.response.gdParticipants,
          speakingEvaluation: data.response.speakingEvaluation,
          baoEmotion: data.response.baoEmotion || 'happy',
          suggestedQuickReplies: data.response.suggestedQuickReplies,
          timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        };

        setMessages((prev) => [...prev, aiMsg]);
        setMascotEmotion((aiMsg.baoEmotion as MascotEmotion) || 'happy');
        onAwardXP(10);
        speakAIMessage(aiMsg, practiceLang);
      }
    } catch (err) {
      console.warn('Chat API unavailable, using local intelligent engine:', err);
      const historyPayload = messages.slice(-8).map((m) => ({
        role: (m.sender === 'ai' ? 'model' : 'user') as 'model' | 'user',
        content: m.text,
      }));
      const local = generateOfflineCoachReply({
        message: trimmed,
        scenarioId: selectedScenarioId,
        customTopic: activeCustomTopic || undefined,
        languageMode: practiceLang,
        chatHistory: historyPayload,
      });
      const aiMsg: ChatMessage = {
        id: `ai-${Date.now()}`,
        sender: 'ai',
        text: local.displayText,
        speechText: local.speechText,
        grammarTip: local.grammarCorrection,
        betterAlternative: local.betterAlternative,
        communicationTip: local.communicationTip,
        vocabulary: local.vocabularySpotlight,
        writingOutput: local.writingOutput,
        gdEvaluation: local.gdEvaluation,
        gdParticipants: local.gdParticipants,
        speakingEvaluation: local.speakingEvaluation,
        baoEmotion: local.baoEmotion || 'happy',
        suggestedQuickReplies: local.suggestedQuickReplies,
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      };
      setMessages((prev) => [...prev, aiMsg]);
      setMascotEmotion((aiMsg.baoEmotion as MascotEmotion) || 'happy');
      onAwardXP(10);
      speakAIMessage(aiMsg, practiceLang);
    } finally {
      setIsLoading(false);
    }
  };

  // Cleanup mic & TTS on unmount
  useEffect(() => {
    return () => {
      speechRecognitionService.stopListening();
      voiceService.stop();
    };
  }, []);

  const handleToggleVoiceInput = (preserveExisting: boolean = true) => {
    setMicError(null);
    if (isListening) {
      // Stop recording and preserve accumulated text in inputText so user can review or send
      const captured = speechRecognitionService.stopListening();
      if (captured) setInputText(captured);
      setIsListening(false);
      setShowSilenceConfirm(false);
      setMascotEmotion('idle');
    } else {
      // Interrupt AI speech immediately so user can speak whenever they want (especially in GD)
      voiceService.stop();
      setActiveSpeechMessageId(null);
      setShowSilenceConfirm(false);
      setIsListening(true);
      setMascotEmotion('listening');

      const existing = preserveExisting ? inputText.trim() : '';
      const started = speechRecognitionService.startListening({
        lang: 'en-IN',
        initialTranscript: existing,
        silenceTimeoutMs: 6500,
        onResult: (transcript) => {
          setInputText(transcript);
        },
        onSilencePrompt: (snapshot) => {
          if (snapshot) setInputText(snapshot);
          setIsListening(false);
          setShowSilenceConfirm(true);
          setMascotEmotion('curious');
        },
        onError: (errMsg) => {
          setIsListening(false);
          setShowSilenceConfirm(false);
          setMascotEmotion('idle');
          setMicError(errMsg);
        },
        onEnd: () => {
          setIsListening(false);
        },
      });

      if (!started) {
        setIsListening(false);
        setMascotEmotion('idle');
      }
    }
  };

  const handleContinueSpeaking = () => {
    setShowSilenceConfirm(false);
    handleToggleVoiceInput(true);
  };

  const handleFinishAndSendSpeech = () => {
    const captured = isListening ? speechRecognitionService.stopListening() : inputText;
    const finalToSend = (captured || inputText).trim();
    setIsListening(false);
    setShowSilenceConfirm(false);
    if (finalToSend) {
      handleSendMessage(finalToSend);
    } else {
      setMascotEmotion('idle');
    }
  };

  const handleKeepAndStopSpeech = () => {
    if (isListening) {
      const captured = speechRecognitionService.stopListening();
      if (captured) setInputText(captured);
    }
    setIsListening(false);
    setShowSilenceConfirm(false);
    setMascotEmotion('idle');
  };

  const currentScenario = scenarios.find((s) => s.id === selectedScenarioId);

  return (
    <div className="flex flex-1 flex-col bg-panda-bg text-gray-100" style={{ height: 'calc(100vh - 4rem)', overflow: 'hidden' }}>

      {/* ── Top Header ── */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b-2 border-panda-border bg-panda-card/85 px-3 py-2.5 backdrop-blur-md flex-shrink-0">
        <div className="flex items-center gap-2 min-w-0">
          <div className="flex h-9 w-9 flex-shrink-0 items-center justify-center rounded-xl bg-panda-green/20 text-xl">🐼</div>
          <div className="min-w-0">
            <h2 className="text-sm font-extrabold text-white truncate">
              {isCustomTopicMode && activeCustomTopic
                ? `Topic: ${activeCustomTopic}`
                : currentScenario?.title || 'AI Coach'}
            </h2>
            <p className="text-[10px] font-medium text-gray-400 truncate hidden sm:block">
              {isCustomTopicMode && activeCustomTopic
                ? 'Custom topic practice'
                : currentScenario?.description || 'AI English communication coach'}
            </p>
          </div>
        </div>

        {/* Controls: Lang switcher + Timer toggle + Module picker toggle */}
        <div className="flex items-center gap-1.5 flex-wrap">
          {/* Language Switcher */}
          <div className="flex items-center rounded-xl border-2 border-panda-border bg-panda-bg p-0.5 text-xs font-bold">
            <span className="px-1.5 text-gray-400 flex items-center gap-1 text-[10px]">
              <Globe className="h-3 w-3 text-panda-green" />
            </span>
            <button
              onClick={() => setPracticeLang('english')}
              className={`rounded-lg px-2 py-0.5 transition-all text-[11px] ${
                practiceLang === 'english'
                  ? 'bg-panda-green text-white font-extrabold'
                  : 'text-gray-400 hover:text-white'
              }`}
            >
              EN
            </button>
            <button
              onClick={() => setPracticeLang('hinglish')}
              className={`rounded-lg px-2 py-0.5 transition-all text-[11px] ${
                practiceLang === 'hinglish'
                  ? 'bg-panda-green text-white font-extrabold'
                  : 'text-gray-400 hover:text-white'
              }`}
            >
              HI
            </button>
          </div>

          {/* Timer Toggle */}
          <button
            onClick={() => setTimerEnabled((v) => !v)}
            title={timerEnabled ? 'Disable Speaking Timer' : 'Enable Speaking Timer (optional)'}
            className={`flex items-center gap-1 rounded-xl border-2 px-2 py-0.5 text-[11px] font-bold transition-all ${
              timerEnabled
                ? 'border-panda-yellow bg-panda-yellow/20 text-panda-yellow'
                : 'border-panda-border bg-panda-bg text-gray-400 hover:border-panda-yellow/50'
            }`}
          >
            <Timer className="h-3 w-3" />
            <span className="hidden sm:inline">{timerEnabled ? 'Timer On' : 'Timer'}</span>
          </button>

          {/* Module Picker Toggle */}
          <button
            onClick={() => setShowModuleGrid((v) => !v)}
            className="flex items-center gap-1 rounded-xl border-2 border-panda-border bg-panda-bg px-2.5 py-1 text-[11px] font-bold text-gray-300 hover:border-panda-green hover:text-white transition-all"
          >
            <span>Modules</span>
            {showModuleGrid ? <ChevronUp className="h-3 w-3" /> : <ChevronDown className="h-3 w-3" />}
          </button>
        </div>
      </div>

      {/* ── Module Grid Panel (expandable) ── */}
      {showModuleGrid && (
        <div className="border-b-2 border-panda-border bg-panda-card/95 p-3 flex-shrink-0">
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-2">
            {/* Custom Topic Card */}
            <button
              onClick={() => { setIsCustomTopicMode(true); setShowModuleGrid(false); }}
              className={`flex flex-col items-start gap-1.5 rounded-2xl border-2 p-3 text-left transition-all ${
                isCustomTopicMode
                  ? 'border-panda-yellow bg-panda-yellow/20 text-panda-yellow'
                  : 'border-panda-border bg-panda-bg/70 text-gray-300 hover:border-panda-yellow/60'
              }`}
            >
              <span className="text-lg">🎯</span>
              <span className="text-xs font-black leading-tight">Custom Topic</span>
              <span className="text-[10px] text-gray-400 leading-tight">Practice any topic of your choice</span>
            </button>

            {/* Scenario Cards */}
            {scenarios.map((sc) => {
              const isSelected = !isCustomTopicMode && selectedScenarioId === sc.id;
              const colorClass = SCENARIO_COLORS[sc.id] || 'border-panda-border bg-panda-bg/70 text-gray-300';
              return (
                <button
                  key={sc.id}
                  onClick={() => handleScenarioChange(sc.id)}
                  className={`flex flex-col items-start gap-1.5 rounded-2xl border-2 p-3 text-left transition-all ${
                    isSelected
                      ? colorClass + ' shadow-duo-sm'
                      : 'border-panda-border bg-panda-bg/70 text-gray-300 hover:border-gray-500 hover:bg-panda-card/50'
                  }`}
                >
                  <span className={isSelected ? '' : 'text-gray-400'}>
                    {SCENARIO_ICONS[sc.id] || <MessageCircle className="h-5 w-5" />}
                  </span>
                  <span className="text-xs font-black leading-tight">{sc.title}</span>
                  <span className="text-[10px] text-gray-400 leading-tight line-clamp-2">{sc.description}</span>
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* ── Compact Tab Bar (always visible, scrollable) ── */}
      {!showModuleGrid && (
        <div className="flex items-center gap-1.5 overflow-x-auto border-b border-panda-border/60 bg-panda-card/50 px-3 py-1.5 flex-shrink-0 scrollbar-hide">
          {/* Custom Topic Button */}
          <button
            onClick={() => { setIsCustomTopicMode(true); }}
            className={`flex items-center gap-1 rounded-lg px-2.5 py-1 text-[11px] font-bold transition-all whitespace-nowrap flex-shrink-0 ${
              isCustomTopicMode
                ? 'border-2 border-panda-yellow bg-panda-yellow/20 text-panda-yellow'
                : 'border-2 border-panda-border bg-panda-bg text-gray-300 hover:border-panda-yellow/60'
            }`}
          >
            <Target className="h-3 w-3 text-panda-yellow" />
            <span>Custom</span>
          </button>

          {/* Standard Scenario Tabs */}
          {scenarios.map((sc) => {
            const isSelected = !isCustomTopicMode && selectedScenarioId === sc.id;
            return (
              <button
                key={sc.id}
                onClick={() => handleScenarioChange(sc.id)}
                className={`rounded-lg px-2.5 py-1 text-[11px] font-bold transition-all whitespace-nowrap flex-shrink-0 ${
                  isSelected
                    ? 'border-2 border-panda-green bg-panda-green/20 text-panda-green'
                    : 'border-2 border-panda-border bg-panda-bg text-gray-300 hover:border-gray-500'
                }`}
              >
                {sc.title}
              </button>
            );
          })}
        </div>
      )}

      {/* ── Custom Topic Input Panel ── */}
      {isCustomTopicMode && (
        <div className="border-b border-panda-border bg-panda-card/80 p-3 space-y-2 flex-shrink-0">
          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2">
            <input
              type="text"
              value={customTopicInput}
              onChange={(e) => setCustomTopicInput(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') { e.preventDefault(); startCustomTopic(customTopicInput); }
              }}
              placeholder="Enter any topic — AI, Climate, Cricket, Interviews, Business..."
              className="flex-1 rounded-xl border-2 border-panda-border bg-panda-bg px-3 py-2 text-xs font-medium text-white placeholder-gray-500 focus:border-panda-yellow focus:outline-none"
            />
            <Button
              variant="orange"
              size="sm"
              disabled={!customTopicInput.trim() || isLoading}
              onClick={() => startCustomTopic(customTopicInput)}
              className="flex items-center gap-1.5 whitespace-nowrap flex-shrink-0"
            >
              <Sparkles className="h-3.5 w-3.5" />
              <span>Start</span>
            </Button>
          </div>
          <div className="flex items-center gap-1.5 overflow-x-auto pb-0.5">
            <span className="text-[9px] font-bold uppercase tracking-wider text-gray-500 whitespace-nowrap flex-shrink-0">Popular:</span>
            {PRESET_TOPICS.map((topic, tIdx) => (
              <button
                key={tIdx}
                onClick={() => startCustomTopic(topic)}
                className="rounded-lg border border-panda-border bg-panda-bg px-2 py-0.5 text-[10px] font-semibold text-gray-300 hover:border-panda-green hover:text-white transition-colors whitespace-nowrap flex-shrink-0"
              >
                {topic}
              </button>
            ))}
          </div>
        </div>
      )}

      {/* ── Speaking Timer Panel ── */}
      {timerEnabled && (
        <div className="flex items-center gap-2 border-b border-panda-border/60 bg-panda-card/60 px-3 py-1.5 flex-shrink-0 flex-wrap">
          <Timer className="h-3.5 w-3.5 text-panda-yellow flex-shrink-0" />
          <span className="text-[11px] font-black text-panda-yellow whitespace-nowrap">Timer:</span>
          <div className="flex-1 min-w-[60px] bg-panda-bg rounded-full h-1.5 relative overflow-hidden">
            <div
              className="absolute left-0 top-0 h-1.5 rounded-full bg-panda-green transition-all duration-500"
              style={{ width: `${Math.min((timerSeconds / timerDuration) * 100, 100)}%` }}
            />
          </div>
          <span className="text-[11px] font-black tabular-nums text-white">
            {Math.floor(timerSeconds / 60).toString().padStart(2,'0')}:{(timerSeconds % 60).toString().padStart(2,'0')}
            {' / '}
            {Math.floor(timerDuration / 60).toString().padStart(2,'0')}:{(timerDuration % 60).toString().padStart(2,'0')}
          </span>
          {!timerRunning ? (
            <button onClick={startTimer} className="rounded bg-panda-green px-1.5 py-0.5 text-white hover:brightness-110">
              <Play className="h-3 w-3" />
            </button>
          ) : (
            <button onClick={pauseTimer} className="rounded bg-panda-orange px-1.5 py-0.5 text-white hover:brightness-110">
              <Pause className="h-3 w-3" />
            </button>
          )}
          <button onClick={resetTimer} className="rounded bg-panda-border px-1.5 py-0.5 text-gray-200 hover:bg-gray-600">
            <Square className="h-3 w-3" />
          </button>
          <button onClick={skipTimer} className="rounded bg-panda-border px-1.5 py-0.5 text-gray-200 hover:bg-gray-600">
            <SkipForward className="h-3 w-3" />
          </button>
          {[30, 60, 90, 120].map((sec) => (
            <button
              key={sec}
              onClick={() => { setTimerDuration(sec); resetTimer(); }}
              className={`text-[9px] font-bold rounded px-1 py-0.5 transition-all ${timerDuration === sec ? 'bg-panda-yellow text-black' : 'bg-panda-border text-gray-300'}`}
            >
              {sec}s
            </button>
          ))}
        </div>
      )}

      {/* ── Chat Messages Stream ── */}
      <div ref={chatContainerRef} className="flex-1 overflow-y-auto p-3 md:p-5 space-y-5">
        {messages.map((msg) => {
          const isAI = msg.sender === 'ai';
          const isSpeakingThis = activeSpeechMessageId === msg.id;

          return (
            <div
              key={msg.id}
              className={`flex items-start gap-2.5 max-w-3xl ${
                isAI ? 'mr-auto' : 'ml-auto flex-row-reverse'
              }`}
            >
              {/* Avatar */}
              <div
                className={`flex h-9 w-9 flex-shrink-0 items-center justify-center rounded-2xl border-2 text-base shadow-duo-sm ${
                  isAI
                    ? 'border-panda-green bg-panda-card text-panda-green'
                    : 'border-panda-blue bg-panda-blue/20 text-panda-blue'
                }`}
              >
                {isAI ? '🐼' : '👤'}
              </div>

              {/* Message Bubble Container */}
              <div className="space-y-2.5 flex-1 min-w-0">
                {/* 1. Main Conversational Bubble */}
                <div
                  className={`relative rounded-2xl border-2 p-3.5 shadow-duo-card ${
                    isAI
                      ? 'border-panda-border bg-panda-card text-gray-100'
                      : 'border-panda-blue/70 bg-panda-blue/90 text-white'
                  }`}
                >
                  {/* Text with karaoke synchronization */}
                  <div className="text-sm font-medium leading-relaxed">
                    {isAI && isSpeakingThis && activeSpokenWord ? (
                      msg.text.split(' ').map((word, wIdx) => {
                        const cleanWord = word.replace(/[.,\/#!$%\^&\*;:{}=\-_`~()?"']/g, '');
                        const cleanActive = activeSpokenWord.replace(/[.,\/#!$%\^&\*;:{}=\-_`~()?"']/g, '');
                        const isMatch = cleanWord.toLowerCase() === cleanActive.toLowerCase();

                        return (
                          <span
                            key={wIdx}
                            className={
                              isMatch
                                ? 'rounded bg-panda-green/40 px-0.5 font-bold text-panda-green underline decoration-panda-green decoration-2'
                                : ''
                            }
                          >
                            {word}{' '}
                          </span>
                        );
                      })
                    ) : (
                      msg.text
                    )}
                  </div>

                  {/* Audio Speaker Button for AI */}
                  {isAI && (
                    <div className="mt-2.5 flex items-center justify-between border-t border-panda-border/60 pt-2 text-xs text-gray-400">
                      <button
                        onClick={() =>
                          isSpeakingThis ? voiceService.stop() : speakAIMessage(msg, practiceLang)
                        }
                        className={`flex items-center gap-1 rounded-lg px-2 py-0.5 font-bold transition-colors ${
                          isSpeakingThis
                            ? 'bg-panda-green text-white animate-pulse'
                            : 'bg-panda-border/60 text-gray-300 hover:bg-panda-green hover:text-white'
                        }`}
                      >
                        {isSpeakingThis ? <VolumeX className="h-3 w-3" /> : <Volume2 className="h-3 w-3" />}
                        <span>{isSpeakingThis ? 'Stop' : 'Listen'}</span>
                      </button>
                      <span className="text-[10px]">{msg.timestamp}</span>
                    </div>
                  )}
                </div>

                {/* 2. WRITING ASSISTANT: COMPLETE GENERATED OUTPUT WITH COPY BUTTON */}
                {isAI && msg.writingOutput && (
                  <div className="rounded-2xl border-2 border-panda-green/60 bg-panda-card p-4 shadow-duo-card space-y-3 animate-fadeIn">
                    {/* Header */}
                    <div className="flex flex-wrap items-center justify-between gap-2 border-b border-panda-border/70 pb-2.5">
                      <div className="flex items-center gap-2">
                        <div className="flex h-6 w-6 items-center justify-center rounded-lg bg-panda-green/20 text-panda-green">
                          <FileText className="h-3.5 w-3.5" />
                        </div>
                        <div>
                          <span className="text-xs font-black text-white block">
                            {msg.writingOutput.title || 'Generated Writing'}
                          </span>
                          <span className="text-[9px] font-bold text-panda-green uppercase tracking-wider">
                            Ready to Copy
                          </span>
                        </div>
                      </div>
                      {/* COPY BUTTON */}
                      <button
                        type="button"
                        onClick={() => handleCopy(msg.writingOutput!.content, msg.id)}
                        className={`flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-black transition-all ${
                          copiedMessageId === msg.id
                            ? 'bg-panda-green text-white scale-105'
                            : 'border-2 border-panda-border bg-panda-bg text-gray-200 hover:border-panda-green hover:text-white active:scale-95'
                        }`}
                      >
                        {copiedMessageId === msg.id ? (
                          <><Check className="h-3.5 w-3.5" /><span>Copied!</span></>
                        ) : (
                          <><Copy className="h-3.5 w-3.5 text-panda-green" /><span>Copy Content</span></>
                        )}
                      </button>
                    </div>

                    {/* Email Subject */}
                    {msg.writingOutput.subject && (
                      <div className="rounded-xl border border-panda-blue/40 bg-panda-blue/10 px-3 py-1.5 text-xs font-bold text-panda-blue">
                        <span className="text-gray-400 font-semibold">Subject: </span>
                        {msg.writingOutput.subject}
                      </div>
                    )}

                    {/* Complete Content */}
                    <div className="rounded-xl border border-panda-border bg-panda-bg/95 p-3.5 text-xs font-medium leading-relaxed text-gray-100 whitespace-pre-wrap select-text shadow-inner">
                      {msg.writingOutput.content}
                    </div>

                    {/* Structure Notes */}
                    {msg.writingOutput.structureImprovements && msg.writingOutput.structureImprovements.length > 0 && (
                      <div className="rounded-xl border border-panda-border/60 bg-panda-bg/50 p-2.5 space-y-1">
                        <span className="text-[10px] font-extrabold uppercase tracking-wide text-panda-green flex items-center gap-1">
                          <CheckCircle2 className="h-3 w-3" /> What Makes This Effective:
                        </span>
                        <ul className="list-disc list-inside space-y-0.5 text-xs text-gray-300">
                          {msg.writingOutput.structureImprovements.map((tip, idx) => (
                            <li key={idx}>{tip}</li>
                          ))}
                        </ul>
                      </div>
                    )}
                  </div>
                )}

                {/* 3. GROUP DISCUSSION: MULTI-PARTICIPANT ARGUMENTS */}
                {isAI && msg.gdParticipants && msg.gdParticipants.length > 0 && (
                  <div className="rounded-2xl border-2 border-panda-blue/50 bg-panda-card p-3.5 shadow-duo-card space-y-2.5 animate-fadeIn">
                    <div className="flex items-center gap-2 text-xs font-black uppercase tracking-wider text-panda-blue border-b border-panda-border/60 pb-2">
                      <Users className="h-3.5 w-3.5" />
                      <span>Round-Table Perspectives</span>
                    </div>
                    <div className="space-y-2">
                      {msg.gdParticipants.map((part, pIdx) => (
                        <div key={pIdx} className="rounded-xl border border-panda-border/70 bg-panda-bg/80 p-2.5 space-y-1">
                          <div className="flex items-center gap-2">
                            <span className="text-sm">{part.avatar || '👤'}</span>
                            <span className="text-xs font-black text-white">{part.name}</span>
                            <span className="rounded-full bg-panda-blue/20 px-1.5 py-0.5 text-[9px] font-bold text-panda-blue">
                              {part.role}
                            </span>
                          </div>
                          <p className="text-xs font-medium text-gray-300 pl-5 leading-relaxed">
                            "{part.text}"
                          </p>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {/* 4. GROUP DISCUSSION: PERFORMANCE EVALUATION (hidden when 4-metric speakingEvaluation is shown) */}
                {isAI && msg.gdEvaluation && !msg.speakingEvaluation && (
                  <div className="rounded-2xl border-2 border-panda-orange/50 bg-panda-card p-3.5 shadow-duo-card space-y-2.5 animate-fadeIn">
                    <div className="flex flex-wrap items-center justify-between gap-2 border-b border-panda-border/60 pb-2">
                      <div className="flex items-center gap-2 text-xs font-black text-panda-orange">
                        <Target className="h-3.5 w-3.5" />
                        <span>GD Performance Analysis</span>
                      </div>
                      <div className="flex items-center gap-1.5 text-[10px] font-extrabold">
                        <span className="rounded-lg bg-panda-green/20 px-2 py-0.5 text-panda-green border border-panda-green/40">
                          Clarity: {msg.gdEvaluation.clarityRating}
                        </span>
                        <span className="rounded-lg bg-panda-blue/20 px-2 py-0.5 text-panda-blue border border-panda-blue/40">
                          Reasoning: {msg.gdEvaluation.reasoningRating}
                        </span>
                      </div>
                    </div>

                    {msg.gdEvaluation.strongPoints.length > 0 && (
                      <div className="space-y-1">
                        <span className="text-[10px] font-extrabold text-panda-green flex items-center gap-1">
                          <CheckCircle2 className="h-3 w-3" /> What You Did Well:
                        </span>
                        <ul className="list-disc list-inside text-xs text-gray-300 pl-1 space-y-0.5">
                          {msg.gdEvaluation.strongPoints.map((pt, idx) => <li key={idx}>{pt}</li>)}
                        </ul>
                      </div>
                    )}

                    {msg.gdEvaluation.weakPoints.length > 0 && (
                      <div className="space-y-1">
                        <span className="text-[10px] font-extrabold text-panda-orange flex items-center gap-1">
                          <AlertCircle className="h-3 w-3" /> Points to Strengthen:
                        </span>
                        <ul className="list-disc list-inside text-xs text-gray-300 pl-1 space-y-0.5">
                          {msg.gdEvaluation.weakPoints.map((pt, idx) => <li key={idx}>{pt}</li>)}
                        </ul>
                      </div>
                    )}

                    {msg.gdEvaluation.counterArgument && (
                      <div className="rounded-xl border border-red-500/30 bg-red-950/20 p-2 text-xs">
                        <span className="font-extrabold text-red-400 block mb-1">⚠️ Key Counterargument to Address:</span>
                        <p className="text-gray-300">"{msg.gdEvaluation.counterArgument}"</p>
                      </div>
                    )}

                    {msg.gdEvaluation.howToExpressBetter && (
                      <div className="rounded-xl border border-panda-green/40 bg-panda-green/10 p-2 text-xs">
                        <span className="font-extrabold text-panda-green block mb-1">💡 High-Impact Phrasing:</span>
                        <p className="text-white font-semibold">{msg.gdEvaluation.howToExpressBetter}</p>
                      </div>
                    )}
                  </div>
                )}

                {/* 4B. POLISHED VERSION + 4-METRIC SPEAKING SCORE (Fluency, Vocabulary, Grammar, Pronunciation) */}
                {isAI && msg.speakingEvaluation && (
                  <div className="rounded-2xl border-2 border-panda-green/50 bg-panda-card p-3.5 shadow-duo-card space-y-3 animate-fadeIn">
                    {/* Polished Version of User's Answer */}
                    {(msg.speakingEvaluation.polishedAnswer || msg.betterAlternative) && (
                      <div className="rounded-xl border border-panda-green/40 bg-panda-green/10 p-2.5 space-y-1">
                        <div className="flex items-center gap-1.5 text-[11px] font-black text-panda-green">
                          <Sparkles className="h-3.5 w-3.5" />
                          <span>Polished Version of Your Answer</span>
                        </div>
                        <p className="text-xs font-bold text-white leading-relaxed">
                          &ldquo;{msg.speakingEvaluation.polishedAnswer || msg.betterAlternative}&rdquo;
                        </p>
                      </div>
                    )}

                    {/* Score Header */}
                    <div className="flex flex-wrap items-center justify-between gap-2 border-b border-panda-border/60 pb-2">
                      <div className="flex items-center gap-2 text-xs font-black text-panda-green">
                        <Target className="h-3.5 w-3.5" />
                        <span>Your Score</span>
                      </div>
                      <span className="rounded-lg bg-panda-green/20 border border-panda-green/50 px-2.5 py-0.5 text-xs font-black text-panda-green">
                        Overall: {msg.speakingEvaluation.overallScore} / 100
                      </span>
                    </div>

                    {/* 4 Metrics: Fluency, Vocabulary, Grammar, Pronunciation */}
                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                      {[
                        { label: 'Fluency', score: msg.speakingEvaluation.fluencyScore, barColor: 'bg-panda-green', textColor: 'text-panda-green' },
                        { label: 'Vocabulary', score: msg.speakingEvaluation.vocabularyScore, barColor: 'bg-panda-yellow', textColor: 'text-panda-yellow' },
                        { label: 'Grammar', score: msg.speakingEvaluation.grammarScore ?? msg.speakingEvaluation.overallScore, barColor: 'bg-purple-400', textColor: 'text-purple-300' },
                        { label: 'Pronunciation', score: msg.speakingEvaluation.pronunciationScore, barColor: 'bg-panda-blue', textColor: 'text-panda-blue' },
                      ].map((metric) => (
                        <div key={metric.label} className="rounded-xl border border-panda-border/70 bg-panda-bg/80 p-2.5 space-y-1.5">
                          <div className="flex items-center justify-between text-[11px] font-extrabold">
                            <span className="text-gray-300">{metric.label}</span>
                            <span className={metric.textColor}>{metric.score}/100</span>
                          </div>
                          <div className="h-1.5 w-full rounded-full bg-panda-border overflow-hidden">
                            <div
                              className={`h-1.5 rounded-full transition-all duration-500 ${metric.barColor}`}
                              style={{ width: `${Math.min(Math.max(metric.score, 0), 100)}%` }}
                            />
                          </div>
                        </div>
                      ))}
                    </div>

                    {msg.speakingEvaluation.feedbackSummary && (
                      <p className="text-[11px] text-gray-300 leading-relaxed">
                        {msg.speakingEvaluation.feedbackSummary}
                      </p>
                    )}
                  </div>
                )}

                {/* 5. Grammar Correction (hidden when speakingEvaluation already shows Grammar score + Polished Version) */}
                {isAI && msg.grammarTip && msg.grammarTip.hasMistake && !msg.speakingEvaluation && (
                  <div className="rounded-xl border-2 border-panda-orange/50 bg-panda-orange/10 p-3 shadow-duo-sm">
                    <div className="flex items-center gap-1.5 text-xs font-extrabold text-panda-orange">
                      <AlertCircle className="h-3.5 w-3.5" />
                      <span>Grammar Fix</span>
                    </div>
                    <p className="mt-1 text-xs text-gray-300">
                      <span className="line-through text-red-400">"{msg.grammarTip.original}"</span>
                      {' → '}
                      <span className="font-bold text-panda-green">"{msg.grammarTip.correction}"</span>
                    </p>
                    <p className="mt-1 text-[11px] font-medium text-gray-400">
                      💡 {msg.grammarTip.explanationInRomanHindi}
                    </p>
                  </div>
                )}

                {/* 6. Better Alternative (shown only when speakingEvaluation card isn't already showing polishedAnswer) */}
                {isAI && msg.betterAlternative && !msg.writingOutput && !msg.speakingEvaluation && (
                  <div className="rounded-xl border-2 border-panda-green/40 bg-panda-green/10 p-3 shadow-duo-sm">
                    <div className="flex items-center gap-1.5 text-xs font-extrabold text-panda-green">
                      <Sparkles className="h-3.5 w-3.5" />
                      <span>Better Way to Say This:</span>
                    </div>
                    <p className="mt-1 text-xs font-bold text-white">"{msg.betterAlternative}"</p>
                  </div>
                )}

                {/* 7. Communication Tip (hidden in speaking-eval mode to keep responses clean & human) */}
                {isAI && msg.communicationTip && !msg.gdEvaluation && !msg.speakingEvaluation && (
                  <div className="rounded-xl border-2 border-purple-500/40 bg-purple-500/10 p-3 shadow-duo-sm">
                    <div className="flex items-center gap-1.5 text-xs font-extrabold text-purple-300">
                      <Compass className="h-3.5 w-3.5 text-purple-400" />
                      <span>Communication Tip:</span>
                    </div>
                    <p className="mt-1 text-xs text-gray-200">{msg.communicationTip}</p>
                  </div>
                )}

                {/* 8. Vocabulary Spotlight (hidden in speaking-eval mode to avoid extra clutter) */}
                {isAI && msg.vocabulary && msg.vocabulary.length > 0 && !msg.speakingEvaluation && (
                  <div className="rounded-xl border-2 border-panda-blue/40 bg-panda-blue/10 p-3 shadow-duo-sm">
                    <div className="flex items-center gap-1.5 text-xs font-extrabold text-panda-blue">
                      <BookOpen className="h-3.5 w-3.5" />
                      <span>Vocabulary Spotlight:</span>
                    </div>
                    <div className="mt-1.5 space-y-1">
                      {msg.vocabulary.map((vocab, vIdx) => (
                        <div key={vIdx} className="text-xs">
                          <span className="font-extrabold text-white">{vocab.word}</span>:
                          <span className="text-gray-300 ml-1">({vocab.meaningInRomanHindi})</span>
                          <span className="text-[11px] text-gray-400 block italic">"{vocab.example}"</span>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {/* 9. Suggested Quick Replies (hidden in speaking-eval mode so nothing extra is attached below score) */}
                {isAI && msg.suggestedQuickReplies && msg.suggestedQuickReplies.length > 0 && !msg.speakingEvaluation && (
                  <div className="flex flex-wrap gap-1.5">
                    {msg.suggestedQuickReplies.map((reply, rIdx) => (
                      <button
                        key={rIdx}
                        onClick={() => handleSendMessage(reply)}
                        className="rounded-lg border border-panda-border bg-panda-bg/70 px-2.5 py-1 text-[11px] font-semibold text-gray-300 hover:border-panda-green hover:text-white transition-colors"
                      >
                        {reply}
                      </button>
                    ))}
                  </div>
                )}
              </div>
            </div>
          );
        })}

        {/* Loading indicator */}
        {isLoading && (
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-2xl border-2 border-panda-green bg-panda-card text-panda-green animate-pulse">
              🐼
            </div>
            <div className="rounded-2xl border-2 border-panda-border bg-panda-card px-4 py-2.5 text-xs font-bold text-gray-400 flex items-center gap-2">
              <RefreshCw className="h-3.5 w-3.5 animate-spin text-panda-green" />
              <span>Bao is thinking...</span>
            </div>
          </div>
        )}

        <div ref={messagesEndRef} />
      </div>

      {/* ── Bottom Input Bar ── */}
      <div className="border-t-2 border-panda-border bg-panda-card p-3 flex-shrink-0">
        {/* Silence Confirmation Prompt (asks user permission before stopping) */}
        {showSilenceConfirm && (
          <div className="mb-2.5 flex flex-wrap items-center justify-between gap-2 rounded-xl border-2 border-panda-yellow/60 bg-panda-yellow/10 px-3 py-2 text-xs">
            <span className="font-bold text-panda-yellow">
              Paused for a moment — would you like to continue speaking or finish your turn?
            </span>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={handleContinueSpeaking}
                className="rounded-lg bg-panda-green px-3 py-1 font-extrabold text-white hover:brightness-110 transition-all"
              >
                Continue Speaking
              </button>
              <button
                type="button"
                onClick={handleFinishAndSendSpeech}
                disabled={!inputText.trim()}
                className="rounded-lg bg-panda-blue px-3 py-1 font-extrabold text-white hover:brightness-110 disabled:opacity-50 transition-all"
              >
                Finish Speaking & Send
              </button>
              <button
                type="button"
                onClick={handleKeepAndStopSpeech}
                className="rounded-lg border border-panda-border bg-panda-bg px-2.5 py-1 font-bold text-gray-300 hover:text-white transition-all"
              >
                Edit First
              </button>
            </div>
          </div>
        )}

        {/* Microphone Error Banner */}
        {micError && (
          <div className="mb-2 flex items-center justify-between gap-2 rounded-xl border border-red-500/50 bg-red-950/30 px-3 py-1.5 text-xs text-red-300">
            <span>{micError}</span>
            <button type="button" onClick={() => setMicError(null)} className="font-bold text-red-200 hover:text-white">
              Dismiss
            </button>
          </div>
        )}

        <form
          onSubmit={(e) => {
            e.preventDefault();
            if (isListening) {
              handleFinishAndSendSpeech();
            } else {
              handleSendMessage(inputText);
            }
          }}
          className="flex items-center gap-2"
        >
          {/* Mic Button */}
          <button
            type="button"
            onClick={() => handleToggleVoiceInput(true)}
            title={isListening ? 'Pause / Stop Recording (keeps your text)' : 'Speak Anytime (English / Hinglish)'}
            className={`flex h-10 w-10 flex-shrink-0 items-center justify-center rounded-2xl border-b-4 transition-all ${
              isListening
                ? 'border-red-700 bg-red-500 text-white animate-pulse'
                : 'border-panda-green-dark bg-panda-green text-white hover:brightness-110 active:border-b-0 active:translate-y-1'
            }`}
          >
            {isListening ? <MicOff className="h-5 w-5" /> : <Mic className="h-5 w-5" />}
          </button>

          {/* Text Input */}
          <input
            type="text"
            value={inputText}
            onChange={(e) => setInputText(e.target.value)}
            placeholder={
              isListening
                ? 'Listening continuously... Take your time, pauses are okay!'
                : selectedScenarioId === 'writing_assistant'
                ? 'Write an email, speech, correct grammar, rewrite professionally...'
                : selectedScenarioId === 'group_discussion'
                ? 'Jump in anytime — agree, disagree, or respond to Vikram & Ananya...'
                : selectedScenarioId === 'professional_comm'
                ? 'Practice professional speech, interviews, meetings...'
                : selectedScenarioId === 'daily_speaking'
                ? 'Talk about anything — daily life, hobbies, plans...'
                : `Type or speak in ${practiceLang === 'english' ? 'English' : 'English / Hinglish'}...`
            }
            className="flex-1 rounded-2xl border-2 border-panda-border bg-panda-bg px-3.5 py-2.5 text-sm font-medium text-white placeholder-gray-500 focus:border-panda-green focus:outline-none"
          />

          {/* Explicit Finish Speaking Button while recording */}
          {isListening && (
            <button
              type="button"
              onClick={handleFinishAndSendSpeech}
              className="flex h-10 items-center gap-1.5 rounded-2xl border-b-4 border-blue-700 bg-panda-blue px-3 text-xs font-extrabold text-white hover:brightness-110 flex-shrink-0"
            >
              <Check className="h-4 w-4" />
              <span className="hidden sm:inline">Finish Speaking</span>
            </button>
          )}

          {/* Mute/Unmute Voice Output */}
          <button
            type="button"
            title="Toggle AI voice output"
            onClick={() => { voiceService.toggleMute(); }}
            className="flex h-10 w-10 flex-shrink-0 items-center justify-center rounded-2xl border-2 border-panda-border bg-panda-bg text-gray-400 hover:border-panda-green hover:text-white transition-all"
          >
            <Volume2 className="h-4 w-4" />
          </button>

          {/* Send Button */}
          <Button
            type="submit"
            variant="green"
            size="md"
            disabled={!inputText.trim() || isLoading}
            className="flex-shrink-0 h-10"
          >
            <Send className="h-4 w-4" />
          </Button>
        </form>

        {/* Voice Listening Indicator */}
        {isListening && (
          <div className="mt-1.5 flex flex-wrap items-center justify-between gap-2 text-xs text-red-400 font-bold">
            <div className="flex items-center gap-2 animate-pulse">
              <div className="h-2 w-2 rounded-full bg-red-500" />
              <span>
                Mic active — short pauses won&apos;t stop recording. Click &quot;Finish Speaking&quot; when done.
              </span>
            </div>
            <button
              type="button"
              onClick={handleKeepAndStopSpeech}
              className="text-[11px] underline text-gray-300 hover:text-white"
            >
              Stop &amp; Edit
            </button>
          </div>
        )}
      </div>
    </div>
  );
};

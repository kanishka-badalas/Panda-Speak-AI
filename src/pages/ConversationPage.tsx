import React, { useState, useEffect, useRef, useCallback } from 'react';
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
} from 'lucide-react';
import { User, ChatMessage, Scenario, LanguageMode } from '../types';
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

export const ConversationPage: React.FC<ConversationPageProps> = ({ user, onAwardXP }) => {
  const [scenarios, setScenarios] = useState<Scenario[]>([]);
  const [selectedScenarioId, setSelectedScenarioId] = useState<string>('writing_assistant');
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [inputText, setInputText] = useState<string>('');
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [isListening, setIsListening] = useState<boolean>(false);
  const [activeSpeechMessageId, setActiveSpeechMessageId] = useState<string | null>(null);
  const [activeSpokenWord, setActiveSpokenWord] = useState<string>('');
  const [mascotEmotion, setMascotEmotion] = useState<MascotEmotion>('happy');
  const [copiedMessageId, setCopiedMessageId] = useState<string | null>(null);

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
  const [timerDuration, setTimerDuration] = useState<number>(60); // default 60s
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

  // Load scenarios from API
  useEffect(() => {
    fetch('/api/ai/scenarios')
      .then((res) => res.json())
      .then((data) => {
        if (data.scenarios && data.scenarios.length > 0) {
          setScenarios(data.scenarios);
          // Default to writing assistant or first scenario
          const initial = data.scenarios.find((s: Scenario) => s.id === 'writing_assistant') || data.scenarios[0];
          if (initial) {
            setSelectedScenarioId(initial.id);
            initScenario(initial, practiceLang);
          }
        }
      })
      .catch((err) => console.error('Failed to load scenarios:', err));
  }, []);

  const initScenario = (scenario: Scenario, lang: LanguageMode = practiceLang) => {
    setIsCustomTopicMode(false);
    setActiveCustomTopic('');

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
              'Rewrite this paragraph professionally',
              'Correct my grammar',
            ]
          : scenario.id === 'group_discussion'
          ? [
              'AI creates more jobs because new tech industries emerge',
              'AI will cause severe unemployment in routine sectors',
              'A balanced approach with government reskilling is required',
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

  const scrollToBottom = () => {
    if (!chatContainerRef.current) return;
    const container = chatContainerRef.current;
    const isNearBottom = container.scrollHeight - container.scrollTop - container.clientHeight < 180;
    if (isNearBottom) {
      messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    }
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages, activeSpokenWord]);

  const handleScenarioChange = (id: string) => {
    if (id === 'custom_topic') {
      setIsCustomTopicMode(true);
      return;
    }

    setIsCustomTopicMode(false);
    setSelectedScenarioId(id);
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
    if (!msg.text) return;
    voiceService.stop();
    setActiveSpeechMessageId(msg.id);
    setMascotEmotion(msg.baoEmotion || 'happy');

    voiceService.speak(msg.speechText || msg.text, {
      languageMode: lang,
      rate: 0.94,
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

    try {
      const historyPayload = messages.slice(-6).map((m) => ({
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
          baoEmotion: data.response.baoEmotion || 'happy',
          suggestedQuickReplies: data.response.suggestedQuickReplies,
          timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        };

        setMessages((prev) => [...prev, aiMsg]);
        setMascotEmotion(aiMsg.baoEmotion || 'happy');
        onAwardXP(10);

        // Synchronized audio playback
        speakAIMessage(aiMsg, practiceLang);
      }
    } catch (err) {
      console.error('Chat error:', err);
      setMascotEmotion('encouraging');
    } finally {
      setIsLoading(false);
    }
  };

  const handleToggleVoiceInput = () => {
    if (isListening) {
      speechRecognitionService.stopListening();
      setIsListening(false);
      setMascotEmotion('idle');
    } else {
      voiceService.stop();
      setIsListening(true);
      setMascotEmotion('listening');

      speechRecognitionService.startListening({
        lang: 'en-IN',
        onResult: (transcript, isFinal) => {
          setInputText(transcript);
          if (isFinal) {
            setIsListening(false);
            handleSendMessage(transcript);
          }
        },
        onError: () => {
          setIsListening(false);
          setMascotEmotion('idle');
        },
        onEnd: () => {
          setIsListening(false);
        },
      });
    }
  };

  const currentScenario = scenarios.find((s) => s.id === selectedScenarioId);

  return (
    <div className="flex flex-1 flex-col h-[calc(100vh-4rem)] bg-panda-bg overflow-hidden text-gray-100">
      {/* Top Header & Scenario Navigation */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b-2 border-panda-border bg-panda-card/85 px-4 py-3 backdrop-blur-md">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-panda-green/20 text-xl text-panda-green">
            🐼
          </div>
          <div>
            <h2 className="text-sm font-extrabold text-white flex items-center gap-2">
              <span>
                {isCustomTopicMode && activeCustomTopic
                  ? `Topic: ${activeCustomTopic}`
                  : currentScenario?.title || 'AI Coach'}
              </span>
            </h2>
            <p className="text-[11px] font-medium text-gray-400">
              {isCustomTopicMode && activeCustomTopic
                ? 'Interactive text & voice practice on your custom topic'
                : currentScenario?.description || 'AI English communication coach'}
            </p>
          </div>
        </div>

        {/* Practice Language Switcher (English / Hinglish) */}
        <div className="flex items-center gap-2 flex-wrap">
          <div className="flex items-center rounded-xl border-2 border-panda-border bg-panda-bg p-1 text-xs font-bold">
            <span className="px-2 text-gray-400 flex items-center gap-1 text-[11px]">
              <Globe className="h-3.5 w-3.5 text-panda-green" /> Practice In:
            </span>
            <button
              onClick={() => setPracticeLang('english')}
              className={`rounded-lg px-2.5 py-1 transition-all ${
                practiceLang === 'english'
                  ? 'bg-panda-green text-white shadow-duo-sm font-extrabold'
                  : 'text-gray-400 hover:text-white'
              }`}
            >
              English
            </button>
            <button
              onClick={() => setPracticeLang('hinglish')}
              className={`rounded-lg px-2.5 py-1 transition-all ${
                practiceLang === 'hinglish'
                  ? 'bg-panda-green text-white shadow-duo-sm font-extrabold'
                  : 'text-gray-400 hover:text-white'
              }`}
            >
              Hinglish
            </button>
          </div>

          {/* Speaking Timer Toggle */}
          <button
            onClick={() => setTimerEnabled((v) => !v)}
            title={timerEnabled ? 'Disable Speaking Timer' : 'Enable Speaking Timer (optional)'}
            className={`flex items-center gap-1.5 rounded-xl border-2 px-2.5 py-1 text-xs font-bold transition-all ${
              timerEnabled
                ? 'border-panda-yellow bg-panda-yellow/20 text-panda-yellow'
                : 'border-panda-border bg-panda-bg text-gray-400 hover:border-panda-yellow/50 hover:text-white'
            }`}
          >
            <Timer className="h-3.5 w-3.5" />
            <span className="hidden sm:inline">{timerEnabled ? 'Timer On' : 'Timer'}</span>
          </button>
        </div>
      </div>

      {/* Scenario & Custom Topic Selector Bar */}
      <div className="flex items-center gap-2 overflow-x-auto border-b border-panda-border/60 bg-panda-card/50 px-4 py-2">
        {/* Custom Topic Button */}
        <button
          onClick={() => setIsCustomTopicMode(true)}
          className={`flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-bold transition-all whitespace-nowrap ${
            isCustomTopicMode
              ? 'border-2 border-panda-yellow bg-panda-yellow/20 text-panda-yellow shadow-duo-sm'
              : 'border-2 border-panda-border bg-panda-bg text-gray-300 hover:border-panda-yellow/60'
          }`}
        >
          <Target className="h-3.5 w-3.5 text-panda-yellow" />
          <span>🎯 Custom Topic Practice</span>
        </button>

        {/* Standard Scenarios */}
        {scenarios.map((sc) => {
          const isSelected = !isCustomTopicMode && selectedScenarioId === sc.id;
          return (
            <button
              key={sc.id}
              onClick={() => handleScenarioChange(sc.id)}
              className={`rounded-xl px-3 py-1.5 text-xs font-bold transition-all whitespace-nowrap ${
                isSelected
                  ? 'border-2 border-panda-green bg-panda-green/20 text-panda-green shadow-duo-sm'
                  : 'border-2 border-panda-border bg-panda-bg text-gray-300 hover:border-gray-500'
              }`}
            >
              {sc.title}
            </button>
          );
        })}
      </div>

      {/* Custom Topic Selection Panel */}
      {isCustomTopicMode && (
        <div className="border-b-2 border-panda-border bg-panda-card/90 p-4 space-y-3">
          <div className="flex flex-col sm:flex-row items-center gap-3">
            <div className="relative flex-1 w-full">
              <input
                type="text"
                value={customTopicInput}
                onChange={(e) => setCustomTopicInput(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    e.preventDefault();
                    startCustomTopic(customTopicInput);
                  }
                }}
                placeholder="Enter any topic (e.g. Artificial Intelligence, Climate Change, Job Interviews, Cricket, Education...)"
                className="w-full rounded-2xl border-2 border-panda-border bg-panda-bg px-4 py-2.5 text-xs font-medium text-white placeholder-gray-500 focus:border-panda-yellow focus:outline-none"
              />
            </div>
            <Button
              variant="orange"
              size="sm"
              disabled={!customTopicInput.trim() || isLoading}
              onClick={() => startCustomTopic(customTopicInput)}
              className="flex items-center gap-1.5 whitespace-nowrap"
            >
              <Sparkles className="h-4 w-4" />
              <span>Start Practice</span>
            </Button>
          </div>

          {/* Quick Preset Topic Tags */}
          <div className="flex items-center gap-1.5 overflow-x-auto pb-1 text-xs">
            <span className="text-[10px] font-bold uppercase tracking-wider text-gray-400 whitespace-nowrap">
              Popular Topics:
            </span>
            {PRESET_TOPICS.map((topic, tIdx) => (
              <button
                key={tIdx}
                onClick={() => startCustomTopic(topic)}
                className="rounded-xl border border-panda-border bg-panda-bg px-2.5 py-1 text-[11px] font-semibold text-gray-300 hover:border-panda-green hover:text-white transition-colors whitespace-nowrap"
              >
                {topic}
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Optional Speaking Timer Panel */}
      {timerEnabled && (
        <div className="flex items-center gap-2 border-b border-panda-border/60 bg-panda-card/60 px-4 py-2 flex-wrap">
          <Timer className="h-4 w-4 text-panda-yellow flex-shrink-0" />
          <span className="text-xs font-black text-panda-yellow whitespace-nowrap">Speaking Timer:</span>
          <div className="flex-1 min-w-[80px] bg-panda-bg rounded-full h-2 relative overflow-hidden">
            <div
              className="absolute left-0 top-0 h-2 rounded-full bg-panda-green transition-all duration-500"
              style={{ width: `${Math.min((timerSeconds / timerDuration) * 100, 100)}%` }}
            />
          </div>
          <span className="text-xs font-black tabular-nums text-white w-16 text-center">
            {Math.floor(timerSeconds / 60).toString().padStart(2,'0')}:{(timerSeconds % 60).toString().padStart(2,'0')}
            {' / '}
            {Math.floor(timerDuration / 60).toString().padStart(2,'0')}:{(timerDuration % 60).toString().padStart(2,'0')}
          </span>
          {!timerRunning ? (
            <button onClick={startTimer} title="Start" className="rounded-lg bg-panda-green px-2 py-1 text-white hover:brightness-110 transition-all">
              <Play className="h-3.5 w-3.5" />
            </button>
          ) : (
            <button onClick={pauseTimer} title="Pause" className="rounded-lg bg-panda-orange px-2 py-1 text-white hover:brightness-110 transition-all">
              <Pause className="h-3.5 w-3.5" />
            </button>
          )}
          <button onClick={resetTimer} title="Reset" className="rounded-lg bg-panda-border/80 px-2 py-1 text-gray-200 hover:bg-gray-600 transition-all">
            <Square className="h-3.5 w-3.5" />
          </button>
          <button onClick={skipTimer} title="Skip / End" className="rounded-lg bg-panda-border/80 px-2 py-1 text-gray-200 hover:bg-gray-600 transition-all">
            <SkipForward className="h-3.5 w-3.5" />
          </button>
          {/* Duration presets */}
          <div className="flex gap-1 ml-1">
            {[30, 60, 90, 120].map((sec) => (
              <button
                key={sec}
                onClick={() => { setTimerDuration(sec); resetTimer(); }}
                className={`text-[10px] font-bold rounded px-1.5 py-0.5 transition-all ${timerDuration === sec ? 'bg-panda-yellow text-black' : 'bg-panda-border text-gray-300 hover:bg-panda-border/60'}`}
              >
                {sec}s
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Chat Messages Stream */}
      <div ref={chatContainerRef} className="flex-1 overflow-y-auto p-4 md:p-6 space-y-6">
        {messages.map((msg) => {
          const isAI = msg.sender === 'ai';
          const isSpeakingThis = activeSpeechMessageId === msg.id;

          return (
            <div
              key={msg.id}
              className={`flex items-start gap-3 max-w-3xl ${
                isAI ? 'mr-auto' : 'ml-auto flex-row-reverse'
              }`}
            >
              {/* Avatar */}
              <div
                className={`flex h-10 w-10 flex-shrink-0 items-center justify-center rounded-2xl border-2 text-lg shadow-duo-sm ${
                  isAI
                    ? 'border-panda-green bg-panda-card text-panda-green'
                    : 'border-panda-blue bg-panda-blue/20 text-panda-blue'
                }`}
              >
                {isAI ? '🐼' : '👤'}
              </div>

              {/* Message Bubble Container */}
              <div className="space-y-3 flex-1 min-w-0">
                {/* 1. Main Conversational Bubble */}
                <div
                  className={`relative rounded-2xl border-2 p-4 shadow-duo-card ${
                    isAI
                      ? 'border-panda-border bg-panda-card text-gray-100'
                      : 'border-panda-blue-dark bg-panda-blue text-white'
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
                                ? 'rounded bg-panda-green/40 px-1 font-bold text-panda-green-light underline decoration-panda-green decoration-2'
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
                    <div className="mt-3 flex items-center justify-between border-t border-panda-border/60 pt-2 text-xs text-gray-400">
                      <button
                        onClick={() =>
                          isSpeakingThis ? voiceService.stop() : speakAIMessage(msg, practiceLang)
                        }
                        className={`flex items-center gap-1.5 rounded-lg px-2 py-1 font-bold transition-colors ${
                          isSpeakingThis
                            ? 'bg-panda-green text-white animate-pulse'
                            : 'bg-panda-border/60 text-gray-300 hover:bg-panda-green hover:text-white'
                        }`}
                      >
                        {isSpeakingThis ? <VolumeX className="h-3.5 w-3.5" /> : <Volume2 className="h-3.5 w-3.5" />}
                        <span>{isSpeakingThis ? 'Pause' : 'Listen'}</span>
                      </button>
                      <span className="text-[10px]">{msg.timestamp}</span>
                    </div>
                  )}
                </div>

                {/* 2. WRITING ASSISTANT: COMPLETE GENERATED OUTPUT WITH COPY BUTTON */}
                {isAI && msg.writingOutput && (
                  <div className="rounded-2xl border-2 border-panda-green/60 bg-panda-card p-4 md:p-5 shadow-duo-card space-y-3.5 animate-fadeIn">
                    {/* Header with Title and Copy Button */}
                    <div className="flex flex-wrap items-center justify-between gap-2 border-b border-panda-border/70 pb-3">
                      <div className="flex items-center gap-2">
                        <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-panda-green/20 text-panda-green">
                          <FileText className="h-4 w-4" />
                        </div>
                        <div>
                          <span className="text-xs font-black text-white block">
                            {msg.writingOutput.title || 'Generated Writing Piece'}
                          </span>
                          <span className="text-[10px] font-bold text-panda-green uppercase tracking-wider">
                            Ready to use • Verified Formatting
                          </span>
                        </div>
                      </div>

                      {/* COPY BUTTON */}
                      <button
                        type="button"
                        onClick={() => handleCopy(msg.writingOutput!.content, msg.id)}
                        className={`flex items-center gap-1.5 rounded-xl px-3.5 py-1.5 text-xs font-black transition-all duration-150 ${
                          copiedMessageId === msg.id
                            ? 'bg-panda-green text-white shadow-duo-sm scale-105'
                            : 'border-2 border-panda-border bg-panda-bg text-gray-200 hover:border-panda-green hover:text-white active:scale-95'
                        }`}
                      >
                        {copiedMessageId === msg.id ? (
                          <>
                            <Check className="h-4 w-4 text-white" />
                            <span>Copied successfully!</span>
                          </>
                        ) : (
                          <>
                            <Copy className="h-4 w-4 text-panda-green" />
                            <span>Copy Content</span>
                          </>
                        )}
                      </button>
                    </div>

                    {/* Email Subject Line if available */}
                    {msg.writingOutput.subject && (
                      <div className="rounded-xl border border-panda-blue/40 bg-panda-blue/10 px-3.5 py-2 text-xs font-bold text-panda-blue">
                        <span className="text-gray-400 font-semibold">Subject: </span>
                        {msg.writingOutput.subject}
                      </div>
                    )}

                    {/* Complete Final Written Output */}
                    <div className="rounded-xl border border-panda-border bg-panda-bg/95 p-4 text-xs font-medium leading-relaxed text-gray-100 whitespace-pre-wrap select-text font-sans shadow-inner">
                      {msg.writingOutput.content}
                    </div>

                    {/* Structural Enhancements & Notes */}
                    {msg.writingOutput.structureImprovements &&
                      msg.writingOutput.structureImprovements.length > 0 && (
                        <div className="rounded-xl border border-panda-border/60 bg-panda-bg/50 p-3 space-y-1.5">
                          <span className="text-[11px] font-extrabold uppercase tracking-wide text-panda-green flex items-center gap-1.5">
                            <CheckCircle2 className="h-3.5 w-3.5" /> What Makes This Effective:
                          </span>
                          <ul className="list-disc list-inside space-y-1 text-xs text-gray-300">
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
                  <div className="rounded-2xl border-2 border-panda-blue/50 bg-panda-card p-4 shadow-duo-card space-y-3 animate-fadeIn">
                    <div className="flex items-center gap-2 text-xs font-black uppercase tracking-wider text-panda-blue border-b border-panda-border/60 pb-2">
                      <Users className="h-4 w-4" />
                      <span>Round-Table Participant Perspectives</span>
                    </div>
                    <div className="space-y-2.5">
                      {msg.gdParticipants.map((part, pIdx) => (
                        <div
                          key={pIdx}
                          className="rounded-xl border border-panda-border/70 bg-panda-bg/80 p-3 space-y-1"
                        >
                          <div className="flex items-center gap-2">
                            <span className="text-base">{part.avatar || '👤'}</span>
                            <span className="text-xs font-black text-white">{part.name}</span>
                            <span className="rounded-full bg-panda-blue/20 px-2 py-0.5 text-[9px] font-bold text-panda-blue">
                              {part.role}
                            </span>
                          </div>
                          <p className="text-xs font-medium text-gray-300 pl-6 leading-relaxed">
                            "{part.text}"
                          </p>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {/* 4. GROUP DISCUSSION: PERFORMANCE EVALUATION */}
                {isAI && msg.gdEvaluation && (
                  <div className="rounded-2xl border-2 border-panda-orange/50 bg-panda-card p-4 shadow-duo-card space-y-3 animate-fadeIn">
                    <div className="flex flex-wrap items-center justify-between gap-2 border-b border-panda-border/60 pb-2">
                      <div className="flex items-center gap-2 text-xs font-black text-panda-orange">
                        <Target className="h-4 w-4" />
                        <span>GD Performance & Argument Analysis</span>
                      </div>
                      <div className="flex items-center gap-2 text-[10px] font-extrabold">
                        <span className="rounded-lg bg-panda-green/20 px-2 py-0.5 text-panda-green border border-panda-green/40">
                          Clarity: {msg.gdEvaluation.clarityRating}
                        </span>
                        <span className="rounded-lg bg-panda-blue/20 px-2 py-0.5 text-panda-blue border border-panda-blue/40">
                          Reasoning: {msg.gdEvaluation.reasoningRating}
                        </span>
                      </div>
                    </div>

                    {/* Strong Points */}
                    {msg.gdEvaluation.strongPoints.length > 0 && (
                      <div className="space-y-1">
                        <span className="text-[11px] font-extrabold text-panda-green flex items-center gap-1.5">
                          <CheckCircle2 className="h-3.5 w-3.5" /> What You Did Well:
                        </span>
                        <ul className="list-disc list-inside text-xs text-gray-300 pl-1 space-y-0.5">
                          {msg.gdEvaluation.strongPoints.map((pt, idx) => (
                            <li key={idx}>{pt}</li>
                          ))}
                        </ul>
                      </div>
                    )}

                    {/* Weak Points */}
                    {msg.gdEvaluation.weakPoints.length > 0 && (
                      <div className="space-y-1">
                        <span className="text-[11px] font-extrabold text-panda-orange flex items-center gap-1.5">
                          <AlertCircle className="h-3.5 w-3.5" /> Points to Strengthen:
                        </span>
                        <ul className="list-disc list-inside text-xs text-gray-300 pl-1 space-y-0.5">
                          {msg.gdEvaluation.weakPoints.map((pt, idx) => (
                            <li key={idx}>{pt}</li>
                          ))}
                        </ul>
                      </div>
                    )}

                    {/* Counter-argument to Anticipate */}
                    {msg.gdEvaluation.counterArgument && (
                      <div className="rounded-xl border border-red-500/30 bg-red-950/20 p-2.5 text-xs">
                        <span className="font-extrabold text-red-400 block mb-1">
                          ⚠️ Key Counterargument to Address:
                        </span>
                        <p className="text-gray-300">"{msg.gdEvaluation.counterArgument}"</p>
                      </div>
                    )}

                    {/* How to Express Better */}
                    {msg.gdEvaluation.howToExpressBetter && (
                      <div className="rounded-xl border border-panda-green/40 bg-panda-green/10 p-2.5 text-xs">
                        <span className="font-extrabold text-panda-green block mb-1">
                          💡 High-Impact Phrasing (How to Express This Better):
                        </span>
                        <p className="text-white font-semibold">
                          {msg.gdEvaluation.howToExpressBetter}
                        </p>
                      </div>
                    )}
                  </div>
                )}

                {/* 5. Real-Time Feedback: Grammar & Sentence Formation */}
                {isAI && msg.grammarTip && (
                  <div className="rounded-xl border-2 border-panda-orange/50 bg-panda-orange/10 p-3 shadow-duo-sm">
                    <div className="flex items-center gap-2 text-xs font-extrabold text-panda-orange">
                      <AlertCircle className="h-4 w-4" />
                      <span>Grammar & Sentence Formation</span>
                    </div>
                    <p className="mt-1 text-xs text-gray-300">
                      <span className="line-through text-red-400">"{msg.grammarTip.original}"</span>
                      {' ➔ '}
                      <span className="font-bold text-panda-green-light">
                        "{msg.grammarTip.correction}"
                      </span>
                    </p>
                    <p className="mt-1 text-[11px] font-medium text-gray-400">
                      💡 {msg.grammarTip.explanationInRomanHindi}
                    </p>
                  </div>
                )}

                {/* 6. Real-Time Feedback: Better Alternative */}
                {isAI && msg.betterAlternative && !msg.writingOutput && (
                  <div className="rounded-xl border-2 border-panda-green/40 bg-panda-green/10 p-3 shadow-duo-sm">
                    <div className="flex items-center gap-2 text-xs font-extrabold text-panda-green">
                      <Sparkles className="h-4 w-4" />
                      <span>Better Way to Say This:</span>
                    </div>
                    <p className="mt-1 text-xs font-bold text-white">
                      "{msg.betterAlternative}"
                    </p>
                  </div>
                )}

                {/* 7. Real-Time Feedback: Fluency & Communication Tip */}
                {isAI && msg.communicationTip && !msg.gdEvaluation && (
                  <div className="rounded-xl border-2 border-purple-500/40 bg-purple-500/10 p-3 shadow-duo-sm">
                    <div className="flex items-center gap-2 text-xs font-extrabold text-purple-300">
                      <Compass className="h-4 w-4 text-purple-400" />
                      <span>Fluency & Communication Tip:</span>
                    </div>
                    <p className="mt-1 text-xs text-gray-200">{msg.communicationTip}</p>
                  </div>
                )}

                {/* 8. Real-Time Feedback: Vocabulary Spotlight */}
                {isAI && msg.vocabulary && msg.vocabulary.length > 0 && (
                  <div className="rounded-xl border-2 border-panda-blue/40 bg-panda-blue/10 p-3 shadow-duo-sm">
                    <div className="flex items-center gap-2 text-xs font-extrabold text-panda-blue">
                      <BookOpen className="h-4 w-4" />
                      <span>Vocabulary Spotlight:</span>
                    </div>
                    <div className="mt-2 space-y-1">
                      {msg.vocabulary.map((vocab, vIdx) => (
                        <div key={vIdx} className="text-xs">
                          <span className="font-extrabold text-white">{vocab.word}</span>:
                          <span className="text-gray-300 ml-1">({vocab.meaningInRomanHindi})</span>
                          <span className="text-[11px] text-gray-400 block italic">
                            "{vocab.example}"
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            </div>
          );
        })}

        {isLoading && (
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-2xl border-2 border-panda-green bg-panda-card text-panda-green animate-pulse">
              🐼
            </div>
            <div className="rounded-2xl border-2 border-panda-border bg-panda-card px-4 py-3 text-xs font-bold text-gray-400 flex items-center gap-2">
              <RefreshCw className="h-4 w-4 animate-spin text-panda-green" />
              <span>Bao is thinking...</span>
            </div>
          </div>
        )}

        <div ref={messagesEndRef} />
      </div>

      {/* Suggested Quick Replies */}
      {messages.length > 0 && (
        <div className="flex items-center gap-2 overflow-x-auto px-4 py-2 border-t border-panda-border/60 bg-panda-card/40">
          <span className="text-[10px] font-extrabold uppercase tracking-wider text-gray-400 flex-shrink-0">
            Suggested:
          </span>
          {(messages[messages.length - 1]?.suggestedQuickReplies || [
            'Yes, absolutely!',
            'Could you give me an example?',
            'How can I phrase this more naturally?',
          ]).map((reply, rIdx) => (
            <button
              key={rIdx}
              onClick={() => handleSendMessage(reply)}
              className="rounded-xl border border-panda-border bg-panda-card px-3 py-1 text-xs font-semibold text-gray-300 transition-colors hover:border-panda-green hover:text-white whitespace-nowrap"
            >
              {reply}
            </button>
          ))}
        </div>
      )}

      {/* Bottom Voice & Text Input Bar */}
      <div className="border-t-2 border-panda-border bg-panda-card p-3 md:p-4">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            handleSendMessage(inputText);
          }}
          className="flex items-center gap-2 md:gap-3"
        >
          {/* Prominent Mic Button for Voice Practice */}
          <button
            type="button"
            onClick={handleToggleVoiceInput}
            title={isListening ? 'Stop Recording' : 'Speak to Bao (Indian English / Hinglish)'}
            className={`flex h-11 w-11 md:h-12 md:w-12 flex-shrink-0 items-center justify-center rounded-2xl border-b-4 transition-all ${
              isListening
                ? 'border-red-700 bg-red-500 text-white animate-pulse'
                : 'border-panda-green-dark bg-panda-green text-white hover:brightness-110 active:border-b-0 active:translate-y-1'
            }`}
          >
            {isListening ? <MicOff className="h-5 w-5 md:h-6 md:w-6" /> : <Mic className="h-5 w-5 md:h-6 md:w-6" />}
          </button>

          {/* Text Input */}
          <input
            type="text"
            value={inputText}
            onChange={(e) => setInputText(e.target.value)}
            placeholder={
              isListening
                ? 'Listening to your voice... Speak now!'
                : selectedScenarioId === 'writing_assistant'
                ? 'Ask to write an email, speech, correct grammar, rewrite, or convert Hinglish...'
                : selectedScenarioId === 'group_discussion'
                ? 'Share your viewpoint, counterargument, or debate stance...'
                : `Type or speak in English or Hinglish (${
                    practiceLang === 'english' ? 'English mode' : 'Hinglish mode'
                  })...`
            }
            className="flex-1 rounded-2xl border-2 border-panda-border bg-panda-bg px-4 py-2.5 md:py-3 text-sm font-medium text-white placeholder-gray-500 focus:border-panda-green focus:outline-none"
          />

          {/* Mute/Unmute Voice Output */}
          <button
            type="button"
            title="Toggle AI voice on/off"
            onClick={() => {
              const muted = voiceService.toggleMute();
              if (muted) voiceService.stop();
            }}
            className="flex h-11 w-11 flex-shrink-0 items-center justify-center rounded-2xl border-2 border-panda-border bg-panda-bg text-gray-400 hover:border-panda-green hover:text-white transition-all"
          >
            <Volume2 className="h-5 w-5" />
          </button>

          {/* Send Button */}
          <Button
            type="submit"
            variant="green"
            size="md"
            disabled={!inputText.trim() || isLoading}
            className="flex-shrink-0"
          >
            <Send className="h-4 w-4" />
          </Button>
        </form>

        {/* Voice Listening Indicator */}
        {isListening && (
          <div className="mt-2 flex items-center gap-2 text-xs text-red-400 font-bold animate-pulse">
            <div className="h-2 w-2 rounded-full bg-red-500" />
            Recording... Speak in English or Hinglish. Tap mic to stop.
          </div>
        )}
      </div>
    </div>
  );
};

import React, { useState, useRef } from 'react';
import { Mic, MicOff, Volume2, RefreshCw, Star } from 'lucide-react';
import { voiceService, speechRecognitionService, AudioFluencyMetrics } from '../../lib/voice';
import { evaluatePronunciation } from '../../../server/pronunciation';
import { playSuccessSound, playBelowAverageSound } from '../../lib/soundEffects';
import { PronunciationResult } from '../../types';

export type TwisterLevel = 'Easy' | 'Medium' | 'Hard' | 'Expert';

const TONGUE_TWISTERS_BY_LEVEL: Record<TwisterLevel, string[]> = {
  Easy: [
    'Red lorry, yellow lorry, rolling rapidly down the road.',
    'Fresh fried fish, fresh fried flesh, fresh fried fish.',
    'Nine nimble noblemen nibbling nuts.',
    'Crisp crusts crackle and crunch cleanly.',
    'Good blood, bad blood, glad blood.',
  ],
  Medium: [
    'She sells shiny seashells smoothly along the seashore.',
    'Peter Piper picked a peck of pickled peppers.',
    'How much wood would a woodchuck chuck if a woodchuck could chuck wood?',
    'Fuzzy Wuzzy was a bear; Fuzzy Wuzzy had no hair.',
    'Betty Botter bought some bitter butter to make her batter better.',
  ],
  Hard: [
    'Whether the weather is warm or chilly, we verify every schedule.',
    'Thirty-three thousand thinkers thought thoroughly this Thursday.',
    'Unique New York, you know you need unique New York.',
    'Six slippery snails slid slowly seaward.',
    'Five frantic frogs fled swiftly from four fierce velvety vipers.',
  ],
  Expert: [
    'The sixth sick sheikh’s sixth sheep’s sick.',
    'Sixty-six crisp biscuits sat beside sixty-six slippery silver spoons.',
    'Pad kid poured curd pulled cod.',
    'Irish wristwatch, Swiss wristwatch, which wristwatches are Swiss wristwatches?',
    'Brisk brave brigadiers brandished broad bright blades.',
  ],
};

const TWISTER_LEVEL_STYLES: Record<TwisterLevel, string> = {
  Easy: 'border-panda-green/50 bg-panda-green/20 text-panda-green',
  Medium: 'border-panda-yellow/50 bg-panda-yellow/20 text-panda-yellow',
  Hard: 'border-orange-500/50 bg-orange-500/20 text-orange-300',
  Expert: 'border-purple-500/50 bg-purple-500/20 text-purple-300',
};

export const BaoTongueTwisterCard: React.FC = () => {
  const [level, setLevel] = useState<TwisterLevel>('Easy');
  const [twisterIdx, setTwisterIdx] = useState<number>(0);
  const [isRecording, setIsRecording] = useState<boolean>(false);
  const [rating, setRating] = useState<PronunciationResult | null>(null);
  const [heardText, setHeardText] = useState<string>('');
  const [micError, setMicError] = useState<string | null>(null);
  const listenStartRef = useRef<number | null>(null);
  const hasEvaluatedRef = useRef<boolean>(false);
  const latestHeardRef = useRef<string>('');

  const currentList = TONGUE_TWISTERS_BY_LEVEL[level];
  const currentTwister = currentList[twisterIdx % currentList.length];

  const evaluateAttempt = (transcript: string, micConf: number | null, audioMetrics: AudioFluencyMetrics | null) => {
    if (hasEvaluatedRef.current) return;
    const trimmed = (transcript || latestHeardRef.current).trim();
    const durationMs = listenStartRef.current ? Math.max(400, Date.now() - listenStartRef.current) : undefined;
    listenStartRef.current = null;
    hasEvaluatedRef.current = true;

    if (!trimmed) {
      setMicError('Nothing clear was detected — tap Speak & Rate and speak clearly.');
      playBelowAverageSound();
      return;
    }

    setMicError(null);
    const result = evaluatePronunciation(currentTwister, trimmed, micConf, durationMs, audioMetrics);
    setRating(result);
    if (result.accuracyScore >= 65) {
      playSuccessSound();
    } else {
      playBelowAverageSound();
    }
  };

  const handleToggleSpeak = () => {
    if (isRecording) {
      const micConf = speechRecognitionService.getLastConfidence();
      const audioMetrics = speechRecognitionService.getAudioMetrics();
      const captured = speechRecognitionService.stopListening();
      speechRecognitionService.clearTranscript();
      const finalSpoken = captured || latestHeardRef.current;
      if (finalSpoken) setHeardText(finalSpoken);
      setIsRecording(false);
      evaluateAttempt(finalSpoken, micConf, audioMetrics);
    } else {
      voiceService.stop();
      speechRecognitionService.clearTranscript();
      latestHeardRef.current = '';
      setHeardText('');
      setRating(null);
      setMicError(null);
      hasEvaluatedRef.current = false;
      listenStartRef.current = Date.now();

      const started = speechRecognitionService.startListening({
        lang: 'en-IN',
        initialTranscript: '',
        silenceTimeoutMs: 1800,
        onResult: (transcript) => {
          latestHeardRef.current = transcript;
          setHeardText(transcript);
        },
        onSilencePrompt: (snapshot) => {
          const micConf = speechRecognitionService.getLastConfidence();
          const audioMetrics = speechRecognitionService.getAudioMetrics();
          speechRecognitionService.stopListening();
          speechRecognitionService.clearTranscript();
          const finalSpoken = snapshot || latestHeardRef.current;
          if (finalSpoken) setHeardText(finalSpoken);
          setIsRecording(false);
          evaluateAttempt(finalSpoken, micConf, audioMetrics);
        },
        onError: (errMsg) => {
          listenStartRef.current = null;
          setIsRecording(false);
          setMicError(errMsg || 'Microphone error. Please try again.');
        },
        onEnd: () => {
          setIsRecording(false);
          if (!hasEvaluatedRef.current) {
            const micConf = speechRecognitionService.getLastConfidence();
            const audioMetrics = speechRecognitionService.getAudioMetrics();
            speechRecognitionService.clearTranscript();
            evaluateAttempt(latestHeardRef.current, micConf, audioMetrics);
          }
        },
      });
      setIsRecording(started);
      if (!started) {
        listenStartRef.current = null;
        setMicError('Could not start microphone — please allow microphone permission.');
      }
    }
  };

  const resetAttempt = () => {
    speechRecognitionService.stopListening();
    speechRecognitionService.clearTranscript();
    setIsRecording(false);
    setRating(null);
    setHeardText('');
    setMicError(null);
    latestHeardRef.current = '';
  };

  return (
    <div className="rounded-2xl border-2 border-panda-green/50 bg-panda-card p-6 shadow-duo-card space-y-3.5">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2 text-xs font-black uppercase tracking-wider text-panda-green">
          <span className="text-lg">🐼</span>
          <span>Bao&apos;s Tongue Twister</span>
        </div>
        <span className="text-[10px] font-bold text-gray-400">
          {(twisterIdx % currentList.length) + 1}/{currentList.length}
        </span>
      </div>

      {/* Tongue Twister Level Selector */}
      <div className="flex flex-wrap gap-1.5">
        {(['Easy', 'Medium', 'Hard', 'Expert'] as TwisterLevel[]).map((lvl) => (
          <button
            key={lvl}
            type="button"
            onClick={() => {
              resetAttempt();
              setLevel(lvl);
              setTwisterIdx(0);
            }}
            className={`rounded-lg border px-2.5 py-0.5 text-[10px] font-extrabold transition-all ${
              level === lvl
                ? TWISTER_LEVEL_STYLES[lvl]
                : 'border-panda-border bg-panda-bg text-gray-400 hover:text-white'
            }`}
          >
            {lvl}
          </button>
        ))}
      </div>

      <p className="text-sm font-bold text-white leading-relaxed">
        &ldquo;{currentTwister}&rdquo;
      </p>

      <div className="flex flex-wrap items-center gap-2">
        <button
          type="button"
          onClick={() => voiceService.speak(currentTwister, { languageMode: 'english', rate: 0.95 })}
          className="flex items-center gap-1.5 rounded-xl bg-panda-green/20 border border-panda-green/40 px-3 py-1.5 text-xs font-extrabold text-panda-green hover:bg-panda-green hover:text-white transition-all"
        >
          <Volume2 className="h-3.5 w-3.5" />
          <span>Listen</span>
        </button>
        <button
          type="button"
          onClick={handleToggleSpeak}
          className={`flex items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-extrabold transition-all ${
            isRecording
              ? 'border-panda-red bg-panda-red text-white animate-pulse'
              : 'border-panda-blue/50 bg-panda-blue/20 text-panda-blue hover:bg-panda-blue hover:text-white'
          }`}
        >
          {isRecording ? <MicOff className="h-3.5 w-3.5" /> : <Mic className="h-3.5 w-3.5" />}
          <span>{isRecording ? 'Listening...' : 'Speak & Rate'}</span>
        </button>
        <button
          type="button"
          onClick={() => {
            resetAttempt();
            setTwisterIdx((i) => (i + 1) % currentList.length);
          }}
          className="flex items-center gap-1.5 rounded-xl border border-panda-border bg-panda-bg px-3 py-1.5 text-xs font-extrabold text-gray-300 hover:border-panda-yellow hover:text-white transition-all"
        >
          <RefreshCw className="h-3.5 w-3.5" />
          <span>Next</span>
        </button>
      </div>

      {isRecording && (
        <p className="text-[11px] font-bold text-panda-blue animate-pulse">
          Mic ON — speak smoothly; it auto-stops when you pause and rates you out of 100!
        </p>
      )}

      {micError && (
        <p className="text-xs font-bold text-panda-red">{micError}</p>
      )}

      {rating && (
        <div
          className={`rounded-xl border-2 p-3.5 space-y-2.5 ${
            rating.accuracyScore >= 80
              ? 'border-panda-green/60 bg-panda-green/10'
              : rating.accuracyScore >= 60
              ? 'border-panda-yellow/60 bg-panda-yellow/10'
              : 'border-panda-red/60 bg-panda-red/10'
          }`}
        >
          <div className="flex items-center justify-between">
            <span className="flex items-center gap-1.5 text-sm font-black text-white">
              <Star className="h-4 w-4 text-panda-yellow fill-panda-yellow" />
              Score: {rating.accuracyScore} / 100
            </span>
            <span
              className={`text-xs font-black ${
                rating.accuracyScore >= 80
                  ? 'text-panda-green'
                  : rating.accuracyScore >= 60
                  ? 'text-panda-yellow'
                  : 'text-panda-red'
              }`}
            >
              {rating.grade}
            </span>
          </div>

          <div className="grid grid-cols-2 gap-2">
            <div className="rounded-lg border border-panda-border bg-panda-bg/80 p-2">
              <div className="flex justify-between text-[10px] font-extrabold">
                <span className="text-panda-blue uppercase">Pronunciation</span>
                <span className="text-white">{rating.pronunciationScore}/100</span>
              </div>
              <div className="mt-1 h-1.5 w-full rounded-full bg-panda-border overflow-hidden">
                <div className="h-full rounded-full bg-panda-blue" style={{ width: `${rating.pronunciationScore}%` }} />
              </div>
            </div>
            <div className="rounded-lg border border-panda-border bg-panda-bg/80 p-2">
              <div className="flex justify-between text-[10px] font-extrabold">
                <span className="text-panda-green uppercase">Fluency</span>
                <span className="text-white">{rating.fluencyScore}/100</span>
              </div>
              <div className="mt-1 h-1.5 w-full rounded-full bg-panda-border overflow-hidden">
                <div className="h-full rounded-full bg-panda-green" style={{ width: `${rating.fluencyScore}%` }} />
              </div>
            </div>
          </div>

          <div className="flex flex-wrap gap-1">
            {rating.words.map((w, idx) => {
              const cls =
                w.status === 'correct'
                  ? 'bg-panda-green/20 text-panda-green-light border-panda-green/40'
                  : w.status === 'minor_error'
                  ? 'bg-panda-yellow/20 text-panda-yellow border-panda-yellow/40'
                  : 'bg-panda-red/20 text-panda-red border-panda-red/40';
              const mark = w.status === 'correct' ? '✓' : w.status === 'minor_error' ? '~' : '✕';
              return (
                <span key={idx} title={w.tip || 'Correct'} className={`rounded border px-1.5 py-0.5 text-[10px] font-extrabold ${cls}`}>
                  {mark} {w.word}
                </span>
              );
            })}
          </div>

          <p className="text-xs text-gray-200 leading-snug">{rating.feedbackHinglish}</p>
          <p className="text-[11px] text-gray-400 leading-snug">{rating.fluencyFeedback}</p>
        </div>
      )}
    </div>
  );
};

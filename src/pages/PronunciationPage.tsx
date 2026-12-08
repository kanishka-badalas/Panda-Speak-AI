import React, { useState, useRef } from 'react';
import { Mic, MicOff, Volume2, RefreshCw, ShieldCheck, ArrowLeft } from 'lucide-react';
import { User, PronunciationResult } from '../types';
import { evaluatePronunciation } from '../../server/pronunciation';
import { PandaMascot, MascotEmotion } from '../components/mascot/PandaMascot';
import { voiceService, speechRecognitionService, AudioFluencyMetrics } from '../lib/voice';
import { playSuccessSound, playBelowAverageSound } from '../lib/soundEffects';
import { PRONUNCIATION_DRILLS, DrillLevel, PracticeItem } from '../data/pronunciationDrills';

const PRONUNCIATION_CHALLENGES: PracticeItem[] = PRONUNCIATION_DRILLS;

const LEVEL_BADGE_STYLES: Record<DrillLevel, string> = {
  Beginner: 'bg-panda-green/20 text-panda-green border-panda-green/40',
  Moderate: 'bg-panda-yellow/20 text-panda-yellow border-panda-yellow/40',
  High: 'bg-orange-500/20 text-orange-300 border-orange-500/40',
  Expert: 'bg-purple-500/20 text-purple-300 border-purple-500/40',
};

interface PronunciationPageProps {
  user: User | null;
  onAwardXP: (xp: number) => void;
  onBack?: () => void;
}

export const PronunciationPage: React.FC<PronunciationPageProps> = ({ user: _user, onAwardXP, onBack }) => {
  const [selectedLevel, setSelectedLevel] = useState<'All' | DrillLevel>('All');
  const [selectedItem, setSelectedItem] = useState<PracticeItem>(PRONUNCIATION_CHALLENGES[0]);
  const [isListening, setIsListening] = useState<boolean>(false);
  const [micError, setMicError] = useState<string | null>(null);
  const [isSpeakingReference, setIsSpeakingReference] = useState<boolean>(false);
  const [spokenTranscript, setSpokenTranscript] = useState<string>('');
  const [evaluationResult, setEvaluationResult] = useState<PronunciationResult | null>(null);
  const [isEvaluating, setIsEvaluating] = useState<boolean>(false);
  const [mascotEmotion, setMascotEmotion] = useState<MascotEmotion>('happy');
  const listenStartRef = useRef<number | null>(null);
  const hasSubmittedRef = useRef<boolean>(false);

  const visibleDrills =
    selectedLevel === 'All'
      ? PRONUNCIATION_CHALLENGES
      : PRONUNCIATION_CHALLENGES.filter((d) => d.level === selectedLevel);

  const handlePlayReference = () => {
    setIsSpeakingReference(true);
    setMascotEmotion('happy');

    voiceService.speak(selectedItem.targetSentence, {
      languageMode: 'english',
      rate: 0.88,
      onEnd: () => {
        setIsSpeakingReference(false);
        setMascotEmotion('idle');
      },
    });
  };

  const finalizeAndEvaluate = (text: string, micConf: number | null, audioMetrics: AudioFluencyMetrics | null) => {
    if (hasSubmittedRef.current) return;
    const durationMs = listenStartRef.current ? Math.max(400, Date.now() - listenStartRef.current) : undefined;
    listenStartRef.current = null;
    if (text.trim()) {
      hasSubmittedRef.current = true;
      submitForEvaluation(text.trim(), micConf, durationMs, audioMetrics);
    } else {
      setMascotEmotion('idle');
    }
  };

  const handleToggleRecord = (preserveExisting: boolean = false) => {
    setMicError(null);
    if (isListening) {
      const micConf = speechRecognitionService.getLastConfidence();
      const audioMetrics = speechRecognitionService.getAudioMetrics();
      const captured = speechRecognitionService.stopListening();
      speechRecognitionService.clearTranscript();
      if (captured) setSpokenTranscript(captured);
      setIsListening(false);
      finalizeAndEvaluate(captured, micConf, audioMetrics);
    } else {
      voiceService.stop();
      if (!preserveExisting) {
        speechRecognitionService.clearTranscript();
        setSpokenTranscript('');
        setEvaluationResult(null);
      }
      hasSubmittedRef.current = false;
      listenStartRef.current = Date.now();
      setIsListening(true);
      setMascotEmotion('listening');

      const started = speechRecognitionService.startListening({
        lang: 'en-IN',
        initialTranscript: preserveExisting ? spokenTranscript : '',
        silenceTimeoutMs: 2200,
        onResult: (transcript) => {
          setSpokenTranscript(transcript);
        },
        onSilencePrompt: (snapshot) => {
          const micConf = speechRecognitionService.getLastConfidence();
          const audioMetrics = speechRecognitionService.getAudioMetrics();
          speechRecognitionService.stopListening();
          speechRecognitionService.clearTranscript();
          if (snapshot) setSpokenTranscript(snapshot);
          setIsListening(false);
          finalizeAndEvaluate(snapshot, micConf, audioMetrics);
        },
        onError: (errMsg) => {
          listenStartRef.current = null;
          setIsListening(false);
          setMascotEmotion('encouraging');
          setMicError(errMsg);
        },
        onEnd: () => {
          setIsListening(false);
        },
      });

      if (!started) {
        listenStartRef.current = null;
        setIsListening(false);
        setMascotEmotion('idle');
      }
    }
  };

  const submitForEvaluation = async (
    transcript: string,
    micConfidence?: number | null,
    durationMs?: number,
    audioMetrics?: AudioFluencyMetrics | null
  ) => {
    setIsEvaluating(true);
    setMascotEmotion('thinking');

    try {
      const res = await fetch('/api/pronunciation/evaluate', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...(localStorage.getItem('pandaspeak_token')
            ? { Authorization: `Bearer ${localStorage.getItem('pandaspeak_token')}` }
            : {}),
        },
        body: JSON.stringify({
          targetSentence: selectedItem.targetSentence,
          spokenSentence: transcript,
          micConfidence,
          durationMs,
          audioMetrics,
        }),
      });

      if (!res.ok) throw new Error('Pronunciation API error');
      const data = await res.json();
      if (data.result) {
        setEvaluationResult(data.result);
        if (data.result.accuracyScore >= 65) {
          playSuccessSound();
        } else {
          playBelowAverageSound();
        }
        if (data.result.accuracyScore >= 80) {
          setMascotEmotion('celebrating');
          onAwardXP(15);
        } else {
          setMascotEmotion('encouraging');
          onAwardXP(5);
        }
      }
    } catch (err) {
      console.warn('Pronunciation API unavailable, using local evaluator:', err);
      const localResult = evaluatePronunciation(
        selectedItem.targetSentence,
        transcript,
        micConfidence,
        durationMs,
        audioMetrics
      );
      setEvaluationResult(localResult);
      if (localResult.accuracyScore >= 65) {
        playSuccessSound();
      } else {
        playBelowAverageSound();
      }
      setMascotEmotion(localResult.accuracyScore >= 80 ? 'celebrating' : 'encouraging');
      onAwardXP(localResult.accuracyScore >= 75 ? 15 : 5);
    } finally {
      setIsEvaluating(false);
    }
  };

  return (
    <div className="flex-1 overflow-y-auto p-4 md:p-8 space-y-6 bg-panda-bg">
      {/* Header */}
      <div className="flex flex-col sm:flex-row items-center justify-between gap-4 border-b-2 border-panda-border pb-5">
        <div>
          <div className="flex items-center gap-2 flex-wrap">
            {onBack && (
              <button
                onClick={onBack}
                className="inline-flex items-center gap-1 rounded-xl border-2 border-panda-border bg-panda-card px-2.5 py-1 text-xs font-extrabold text-gray-300 hover:border-panda-green hover:text-white transition-all"
              >
                <ArrowLeft className="h-3.5 w-3.5" />
                <span>Back</span>
              </button>
            )}
            <span className="text-xs font-extrabold uppercase tracking-widest text-panda-green">
              Speech Lab
            </span>
            <span className="inline-flex items-center gap-1 rounded-full border border-panda-green/40 bg-panda-green/10 px-2 py-0.5 text-[10px] font-bold text-panda-green">
              <ShieldCheck className="h-3 w-3" /> Noise Cancellation Enabled
            </span>
          </div>
          <h1 className="font-display text-2xl md:text-3xl font-black text-white mt-1">
            Pronunciation Clinic
          </h1>
          <p className="text-sm font-semibold text-gray-400">
            Practice Beginner, Moderate, High, and Expert pronunciation drills with live audio clarity &amp; fluency scoring.
          </p>
        </div>

        <PandaMascot size="sm" emotion={mascotEmotion} />
      </div>

      {/* Level Filter Tabs */}
      <div className="flex flex-wrap items-center gap-2">
        {(['All', 'Beginner', 'Moderate', 'High', 'Expert'] as const).map((lvl) => (
          <button
            key={lvl}
            onClick={() => {
              setSelectedLevel(lvl);
              const firstOfLevel =
                lvl === 'All'
                  ? PRONUNCIATION_CHALLENGES[0]
                  : PRONUNCIATION_CHALLENGES.find((d) => d.level === lvl);
              if (firstOfLevel) {
                setSelectedItem(firstOfLevel);
                setEvaluationResult(null);
                setSpokenTranscript('');
              }
            }}
            className={`rounded-xl border-2 px-4 py-1.5 text-xs font-black transition-all ${
              selectedLevel === lvl
                ? 'border-panda-green bg-panda-green text-white shadow-duo-sm'
                : 'border-panda-border bg-panda-card text-gray-300 hover:border-gray-500'
            }`}
          >
            {lvl === 'All'
              ? `All Levels (${PRONUNCIATION_CHALLENGES.length})`
              : `${lvl} (${PRONUNCIATION_CHALLENGES.filter((d) => d.level === lvl).length})`}
          </button>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Challenge Selection List */}
        <div className="space-y-3 max-h-[600px] overflow-y-auto pr-1">
          <h2 className="text-xs font-extrabold uppercase tracking-wider text-gray-400">
            Select Drill ({visibleDrills.length})
          </h2>
          {visibleDrills.map((item) => {
            const isSelected = selectedItem.id === item.id;
            return (
              <button
                key={item.id}
                onClick={() => {
                  speechRecognitionService.stopListening();
                  speechRecognitionService.clearTranscript();
                  setIsListening(false);
                  listenStartRef.current = null;
                  setSelectedItem(item);
                  setEvaluationResult(null);
                  setSpokenTranscript('');
                  setMascotEmotion('happy');
                }}
                className={`w-full rounded-2xl border-2 p-4 text-left transition-all ${
                  isSelected
                    ? 'border-panda-green bg-panda-card shadow-duo-green'
                    : 'border-panda-border bg-panda-card/50 hover:border-gray-500'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[10px] font-extrabold uppercase tracking-wide text-panda-green">
                    {item.category}
                  </span>
                  <span className={`rounded-md border px-1.5 py-0.5 text-[9px] font-black ${LEVEL_BADGE_STYLES[item.level]}`}>
                    {item.level}
                  </span>
                </div>
                <p className="mt-1.5 text-xs font-bold text-gray-200 line-clamp-2">
                  &ldquo;{item.targetSentence}&rdquo;
                </p>
              </button>
            );
          })}
        </div>

        {/* Practice & Recording Arena */}
        <div className="lg:col-span-2 space-y-6">
          <div className="rounded-2xl border-2 border-panda-border bg-panda-card p-6 shadow-duo-card space-y-6">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-panda-border/60 pb-3">
              <div className="flex items-center gap-2">
                <span className={`rounded-lg border px-2 py-0.5 text-[10px] font-black ${LEVEL_BADGE_STYLES[selectedItem.level]}`}>
                  {selectedItem.level}
                </span>
                <span className="text-xs font-extrabold text-panda-orange">
                  {selectedItem.category}
                </span>
              </div>
              <button
                onClick={handlePlayReference}
                className={`flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-bold transition-all ${
                  isSpeakingReference
                    ? 'bg-panda-green text-white animate-pulse'
                    : 'border-2 border-panda-border bg-panda-bg text-gray-300 hover:border-panda-green'
                }`}
              >
                <Volume2 className="h-4 w-4 text-panda-green" />
                <span>Hear Native Reference</span>
              </button>
            </div>

            {/* Target Sentence Display */}
            <div className="rounded-2xl border-2 border-panda-border/70 bg-panda-bg p-6 text-center space-y-3">
              <p className="text-xl md:text-2xl font-black text-white leading-relaxed">
                &ldquo;{selectedItem.targetSentence}&rdquo;
              </p>
              <p className="text-xs font-mono font-medium text-panda-blue">
                Phonetics: {selectedItem.phoneticGuide}
              </p>
            </div>

            {/* Bao's Articulation Advice */}
            <div className="rounded-xl border border-panda-orange/40 bg-panda-orange/10 p-4">
              <p className="text-xs font-bold text-panda-orange">
                💡 Articulation Tip:
              </p>
              <p className="mt-1 text-xs text-gray-300 leading-relaxed">
                {selectedItem.focusTipHinglish}
              </p>
            </div>

            {/* Big Recording Button */}
            <div className="flex flex-col items-center justify-center pt-4 space-y-3">
              <button
                onClick={() => handleToggleRecord(false)}
                className={`flex h-24 w-24 items-center justify-center rounded-full border-4 shadow-2xl transition-all ${
                  isListening
                    ? 'border-panda-red bg-panda-red text-white animate-pulse scale-105'
                    : 'border-panda-green bg-panda-green text-white hover:scale-105 active:scale-95 shadow-duo-green'
                }`}
              >
                {isListening ? <MicOff className="h-10 w-10" /> : <Mic className="h-10 w-10" />}
              </button>
              <span className="text-xs font-extrabold text-gray-300 text-center">
                {isListening
                  ? 'Noise Cancellation Active — Speak smoothly in one flow (auto-evaluates when you finish).'
                  : 'Tap Mic to Record — auto-evaluates fluency & pronunciation when done'}
              </span>

              {micError && (
                <p className="text-xs font-bold text-red-400 text-center">{micError}</p>
              )}
            </div>
          </div>

          {/* Real-Time Evaluation Result Card */}
          {isEvaluating && (
            <div className="flex items-center justify-center gap-3 rounded-2xl border-2 border-panda-border bg-panda-card p-6 text-sm font-bold text-gray-300">
              <RefreshCw className="h-5 w-5 animate-spin text-panda-green" />
              <span>Analyzing phoneme alignment &amp; clarity...</span>
            </div>
          )}

          {evaluationResult && (
            <div
              className={`rounded-2xl border-2 bg-panda-card p-6 shadow-duo-card space-y-6 ${
                evaluationResult.accuracyScore >= 85
                  ? 'border-panda-green/60'
                  : evaluationResult.accuracyScore >= 65
                  ? 'border-panda-yellow/60'
                  : 'border-panda-red/70'
              }`}
            >
              <div className="flex items-center justify-between border-b border-panda-border/60 pb-4">
                <div>
                  <span className="text-xs font-extrabold uppercase text-gray-400">
                    Overall Score
                  </span>
                  <div className="flex items-baseline gap-2">
                    <span
                      className={`font-display text-4xl font-black ${
                        evaluationResult.accuracyScore >= 85
                          ? 'text-panda-green'
                          : evaluationResult.accuracyScore >= 65
                          ? 'text-panda-yellow'
                          : 'text-panda-red'
                      }`}
                    >
                      {evaluationResult.accuracyScore}%
                    </span>
                    <span
                      className={`text-xs font-bold ${
                        evaluationResult.accuracyScore >= 85
                          ? 'text-panda-green-light'
                          : evaluationResult.accuracyScore >= 65
                          ? 'text-panda-yellow'
                          : 'text-panda-red'
                      }`}
                    >
                      {evaluationResult.grade}
                    </span>
                  </div>
                </div>

                <div className="rounded-xl border-2 border-panda-green bg-panda-green/10 px-4 py-2 text-center">
                  <span className="text-sm font-black text-panda-green">
                    +{evaluationResult.accuracyScore >= 75 ? 15 : 5} XP
                  </span>
                  <span className="text-[10px] block text-gray-300">Reward Added</span>
                </div>
              </div>

              {/* Pronunciation & Fluency Breakdown */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="rounded-xl border border-panda-border bg-panda-bg/80 p-3.5 space-y-2">
                  <div className="flex items-center justify-between text-xs font-extrabold">
                    <span className="uppercase tracking-wider text-panda-blue">Pronunciation</span>
                    <span className="text-white">{evaluationResult.pronunciationScore}%</span>
                  </div>
                  <div className="h-2 w-full rounded-full bg-panda-border overflow-hidden">
                    <div
                      className="h-full rounded-full bg-panda-blue transition-all duration-500"
                      style={{ width: `${evaluationResult.pronunciationScore}%` }}
                    />
                  </div>
                  <p className="text-[11px] text-gray-400">
                    Phonetic clarity, word accuracy &amp; mic confidence
                  </p>
                </div>

                <div className="rounded-xl border border-panda-border bg-panda-bg/80 p-3.5 space-y-2">
                  <div className="flex items-center justify-between text-xs font-extrabold">
                    <span className="uppercase tracking-wider text-panda-green">Fluency</span>
                    <span className="text-white">{evaluationResult.fluencyScore}%</span>
                  </div>
                  <div className="h-2 w-full rounded-full bg-panda-border overflow-hidden">
                    <div
                      className="h-full rounded-full bg-panda-green transition-all duration-500"
                      style={{ width: `${evaluationResult.fluencyScore}%` }}
                    />
                  </div>
                  <p className="text-[11px] text-gray-400">
                    {evaluationResult.fluencyFeedback}
                  </p>
                </div>
              </div>

              <div className="space-y-2">
                <span className="text-xs font-extrabold uppercase tracking-wider text-gray-400">
                  Word-by-Word Pronunciation Map:
                </span>
                <div className="flex flex-wrap gap-2 pt-2">
                  {evaluationResult.words.map((w, idx) => {
                    const statusStyles = {
                      correct: 'border-panda-green bg-panda-green/20 text-panda-green-light',
                      minor_error: 'border-panda-yellow bg-panda-yellow/20 text-panda-yellow',
                      mispronounced: 'border-panda-red bg-panda-red/20 text-panda-red',
                      missing: 'border-panda-red/50 bg-gray-800 text-red-300',
                    };
                    const marker =
                      w.status === 'correct' ? '✓' : w.status === 'minor_error' ? '~' : '✕';

                    return (
                      <div
                        key={idx}
                        title={w.tip || 'Correct pronunciation'}
                        className={`rounded-xl border-2 px-3 py-1.5 text-sm font-black flex items-center gap-1.5 ${statusStyles[w.status]}`}
                      >
                        <span className="text-xs">{marker}</span>
                        <span>{w.word}</span>
                        {w.status !== 'correct' && w.spokenWord && w.spokenWord.toLowerCase() !== w.word.toLowerCase() && (
                          <span className="text-[10px] font-bold opacity-85">({w.spokenWord})</span>
                        )}
                      </div>
                    );
                  })}
                </div>
                {evaluationResult.words.some((w) => w.status !== 'correct') && (
                  <div className="mt-2 rounded-xl border border-panda-red/30 bg-panda-red/10 p-3 space-y-1">
                    <p className="text-[11px] font-extrabold uppercase tracking-wider text-panda-red">
                      Words Needing Correction:
                    </p>
                    {evaluationResult.words
                      .filter((w) => w.status !== 'correct')
                      .slice(0, 4)
                      .map((w, i) => (
                        <p key={i} className="text-xs text-gray-200">
                          <span className="font-bold text-white">&ldquo;{w.word}&rdquo;</span>: {w.tip}
                        </p>
                      ))}
                  </div>
                )}
                <div className="flex items-center gap-4 pt-2 text-[11px] font-bold text-gray-400">
                  <span className="flex items-center gap-1.5">
                    <span className="h-2 w-2 rounded-full bg-panda-green" /> Accurate
                  </span>
                  <span className="flex items-center gap-1.5">
                    <span className="h-2 w-2 rounded-full bg-panda-yellow" /> Minor Nuance
                  </span>
                  <span className="flex items-center gap-1.5">
                    <span className="h-2 w-2 rounded-full bg-panda-red" /> Needs Repeat
                  </span>
                </div>
              </div>

              <div className="rounded-xl border border-panda-border bg-panda-bg/80 p-4">
                <p className="text-xs font-extrabold text-panda-green">
                  🐼 Coach Bao&apos;s Feedback:
                </p>
                <p className="mt-1 text-xs text-gray-200">
                  {evaluationResult.feedbackHinglish}
                </p>
                {evaluationResult.phoneticTips.length > 0 && (
                  <ul className="mt-2 list-disc list-inside text-xs text-gray-400 space-y-1">
                    {evaluationResult.phoneticTips.map((tip, tIdx) => (
                      <li key={tIdx}>{tip}</li>
                    ))}
                  </ul>
                )}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

import React, { useState } from 'react';
import { Mic, MicOff, Volume2, CheckCircle2, AlertTriangle, Sparkles, RefreshCw } from 'lucide-react';
import { User, PronunciationResult } from '../types';
import { evaluatePronunciation } from '../../server/pronunciation';
import { PandaMascot, MascotEmotion } from '../components/mascot/PandaMascot';
import { Button } from '../components/ui/Button';
import { voiceService, speechRecognitionService } from '../lib/voice';

interface PracticeItem {
  id: string;
  category: string;
  targetSentence: string;
  phoneticGuide: string;
  focusTipHinglish: string;
}

const PRONUNCIATION_CHALLENGES: PracticeItem[] = [
  {
    id: 'pr-1',
    category: 'V vs W Sound Mastery',
    targetSentence: 'We witnessed very wonderful variations in the valley.',
    phoneticGuide: 'Wee wit-nest ve-ree wun-der-ful vay-ree-ay-shunz in the va-lee.',
    focusTipHinglish: 'W (We, Wonderful) bolte waqt lips ko whistle position mein round karein; V (Very, Valley) mein upper teeth lower lip ko touch karein.',
  },
  {
    id: 'pr-2',
    category: 'TH Dental Sound',
    targetSentence: 'I think three thousand people thought thoroughly about this.',
    phoneticGuide: 'Aay think three thow-zand pee-pal thawt thuh-ruh-lee uh-bowt this.',
    focusTipHinglish: 'Think aur Three mein tongue ko teeth ke beech halka sa touch karein. Isko "Tink" ya "Tree" mat pronounce karein.',
  },
  {
    id: 'pr-3',
    category: 'S vs SH Clarity',
    targetSentence: 'She showed special skills during the presentation.',
    phoneticGuide: 'Shee showd spe-shal skilz dyoo-ring the pre-zen-tay-shun.',
    focusTipHinglish: '"She" aur "Special" mein "SH" sound smooth flow hona chahiye, "S" sound ke saath mix mat karein.',
  },
  {
    id: 'pr-4',
    category: 'Silent Letters',
    targetSentence: 'There is no doubt that the subtle receipt was honest.',
    phoneticGuide: 'Ther iz no dowt that the suh-tal ree-seet woz oh-nest.',
    focusTipHinglish: '"Doubt" aur "Subtle" mein "b" silent hota hai; "Receipt" mein "p" silent hota hai.',
  },
  {
    id: 'pr-5',
    category: 'Executive Business Diction',
    targetSentence: 'I would be delighted to collaborate on this strategic initiative.',
    phoneticGuide: 'Aay wud bee di-lai-tid to kuh-la-buh-rayt on this struh-tee-jik i-ni-shuh-tiv.',
    focusTipHinglish: 'Har word ke syllables ko clearly stress karein bina hurry kiye.',
  },
];

interface PronunciationPageProps {
  user: User | null;
  onAwardXP: (xp: number) => void;
}

export const PronunciationPage: React.FC<PronunciationPageProps> = ({ user, onAwardXP }) => {
  const [selectedItem, setSelectedItem] = useState<PracticeItem>(PRONUNCIATION_CHALLENGES[0]);
  const [isListening, setIsListening] = useState<boolean>(false);
  const [showSilenceConfirm, setShowSilenceConfirm] = useState<boolean>(false);
  const [micError, setMicError] = useState<string | null>(null);
  const [isSpeakingReference, setIsSpeakingReference] = useState<boolean>(false);
  const [spokenTranscript, setSpokenTranscript] = useState<string>('');
  const [evaluationResult, setEvaluationResult] = useState<PronunciationResult | null>(null);
  const [isEvaluating, setIsEvaluating] = useState<boolean>(false);
  const [mascotEmotion, setMascotEmotion] = useState<MascotEmotion>('happy');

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

  const handleToggleRecord = (preserveExisting: boolean = false) => {
    setMicError(null);
    if (isListening) {
      const captured = speechRecognitionService.stopListening();
      if (captured) setSpokenTranscript(captured);
      setIsListening(false);
      setShowSilenceConfirm(false);
      if (captured.trim()) {
        submitForEvaluation(captured.trim());
      } else {
        setMascotEmotion('idle');
      }
    } else {
      voiceService.stop();
      if (!preserveExisting) {
        setSpokenTranscript('');
        setEvaluationResult(null);
      }
      setShowSilenceConfirm(false);
      setIsListening(true);
      setMascotEmotion('listening');

      const started = speechRecognitionService.startListening({
        lang: 'en-IN',
        initialTranscript: preserveExisting ? spokenTranscript : '',
        silenceTimeoutMs: 6500,
        onResult: (transcript) => {
          setSpokenTranscript(transcript);
        },
        onSilencePrompt: (snapshot) => {
          if (snapshot) setSpokenTranscript(snapshot);
          setIsListening(false);
          setShowSilenceConfirm(true);
          setMascotEmotion('curious');
        },
        onError: (errMsg) => {
          setIsListening(false);
          setShowSilenceConfirm(false);
          setMascotEmotion('encouraging');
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

  const submitForEvaluation = async (transcript: string) => {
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
        }),
      });

      if (!res.ok) throw new Error('Pronunciation API error');
      const data = await res.json();
      if (data.result) {
        setEvaluationResult(data.result);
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
      const localResult = evaluatePronunciation(selectedItem.targetSentence, transcript);
      setEvaluationResult(localResult);
      setMascotEmotion(localResult.accuracyScore >= 80 ? 'celebrating' : 'encouraging');
      onAwardXP(localResult.accuracyScore >= 75 ? 15 : 5);
    } finally {
      setIsEvaluating(false);
    }
  };

  return (
    <div className="flex-1 overflow-y-auto p-4 md:p-8 space-y-8 bg-panda-bg">
      {/* Header */}
      <div className="flex flex-col sm:flex-row items-center justify-between gap-4 border-b-2 border-panda-border pb-6">
        <div>
          <span className="text-xs font-extrabold uppercase tracking-widest text-panda-green">
            Speech Lab
          </span>
          <h1 className="font-display text-2xl md:text-3xl font-black text-white">
            Pronunciation Clinic
          </h1>
          <p className="text-sm font-semibold text-gray-400">
            Train your mouth muscles and master native English phonetics with Bao.
          </p>
        </div>

        <PandaMascot size="sm" emotion={mascotEmotion} />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Challenge Selection List */}
        <div className="space-y-3">
          <h2 className="text-xs font-extrabold uppercase tracking-wider text-gray-400">
            Select Drill
          </h2>
          {PRONUNCIATION_CHALLENGES.map((item) => {
            const isSelected = selectedItem.id === item.id;
            return (
              <button
                key={item.id}
                onClick={() => {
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
                <span className="text-[10px] font-extrabold uppercase tracking-wide text-panda-green">
                  {item.category}
                </span>
                <p className="mt-1 text-xs font-bold text-gray-200 line-clamp-2">
                  "{item.targetSentence}"
                </p>
              </button>
            );
          })}
        </div>

        {/* Practice & Recording Arena */}
        <div className="lg:col-span-2 space-y-6">
          <div className="rounded-2xl border-2 border-panda-border bg-panda-card p-6 shadow-duo-card space-y-6">
            <div className="flex items-center justify-between border-b border-panda-border/60 pb-3">
              <span className="text-xs font-extrabold text-panda-orange">
                Target Challenge: {selectedItem.category}
              </span>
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
                "{selectedItem.targetSentence}"
              </p>
              <p className="text-xs font-mono font-medium text-panda-blue">
                Phonetics: {selectedItem.phoneticGuide}
              </p>
            </div>

            {/* Bao's Articulation Advice */}
            <div className="rounded-xl border border-panda-orange/40 bg-panda-orange/10 p-4">
              <p className="text-xs font-bold text-panda-orange">
                💡 Articulation Secret (Hinglish):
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
                  ? 'Listening continuously... Take your time, then tap Finish & Evaluate.'
                  : 'Tap to Record, then tap Finish when done'}
              </span>

              {isListening && (
                <button
                  type="button"
                  onClick={() => handleToggleRecord(false)}
                  className="rounded-xl bg-panda-blue px-4 py-2 text-xs font-extrabold text-white hover:brightness-110 transition-all"
                >
                  Finish Speaking &amp; Evaluate
                </button>
              )}

              {showSilenceConfirm && (
                <div className="w-full rounded-xl border-2 border-panda-yellow/60 bg-panda-yellow/10 p-3 text-center space-y-2">
                  <p className="text-xs font-bold text-panda-yellow">
                    You paused for a moment. Continue speaking or finish to evaluate?
                  </p>
                  <div className="flex items-center justify-center gap-2">
                    <button
                      type="button"
                      onClick={() => handleToggleRecord(true)}
                      className="rounded-lg bg-panda-green px-3 py-1.5 text-xs font-extrabold text-white hover:brightness-110"
                    >
                      Continue Speaking
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setShowSilenceConfirm(false);
                        if (spokenTranscript.trim()) submitForEvaluation(spokenTranscript.trim());
                      }}
                      className="rounded-lg bg-panda-blue px-3 py-1.5 text-xs font-extrabold text-white hover:brightness-110"
                    >
                      Finish Speaking
                    </button>
                  </div>
                </div>
              )}

              {micError && (
                <p className="text-xs font-bold text-red-400 text-center">{micError}</p>
              )}
            </div>

            {spokenTranscript && (
              <div className="rounded-xl border border-panda-border bg-panda-bg p-3 text-center text-xs">
                <span className="text-gray-400">Captured Audio: </span>
                <span className="font-bold text-white">"{spokenTranscript}"</span>
              </div>
            )}
          </div>

          {/* Real-Time Evaluation Result Card */}
          {isEvaluating && (
            <div className="flex items-center justify-center gap-3 rounded-2xl border-2 border-panda-border bg-panda-card p-6 text-sm font-bold text-gray-300">
              <RefreshCw className="h-5 w-5 animate-spin text-panda-green" />
              <span>Analyzing phoneme alignment & cadence...</span>
            </div>
          )}

          {evaluationResult && (
            <div className="rounded-2xl border-2 border-panda-green/60 bg-panda-card p-6 shadow-duo-card space-y-6">
              {/* Score Header */}
              <div className="flex items-center justify-between border-b border-panda-border/60 pb-4">
                <div>
                  <span className="text-xs font-extrabold uppercase text-gray-400">
                    Accuracy Score
                  </span>
                  <div className="flex items-baseline gap-2">
                    <span className="font-display text-4xl font-black text-panda-green">
                      {evaluationResult.accuracyScore}%
                    </span>
                    <span className="text-xs font-bold text-panda-green-light">
                      {evaluationResult.grade}
                    </span>
                  </div>
                </div>

                <div className="rounded-xl border-2 border-panda-green bg-panda-green/10 px-4 py-2 text-center">
                  <span className="text-sm font-black text-panda-green">+15 XP</span>
                  <span className="text-[10px] block text-gray-300">Reward Added</span>
                </div>
              </div>

              {/* Word-by-Word Color Breakdown */}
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
                      missing: 'border-gray-600 bg-gray-800 text-gray-400',
                    };

                    return (
                      <div
                        key={idx}
                        title={w.tip || 'Correct pronunciation'}
                        className={`rounded-xl border-2 px-3 py-1.5 text-sm font-black ${statusStyles[w.status]}`}
                      >
                        {w.word}
                      </div>
                    );
                  })}
                </div>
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

              {/* Bao's Coach Feedback */}
              <div className="rounded-xl border border-panda-border bg-panda-bg/80 p-4">
                <p className="text-xs font-extrabold text-panda-green">
                  🐼 Coach Bao's Feedback:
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


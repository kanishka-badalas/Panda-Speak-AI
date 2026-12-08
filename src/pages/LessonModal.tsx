import React, { useState, useEffect, useRef } from 'react';
import confetti from 'canvas-confetti';
import { X, Heart, Volume2, Mic, MicOff, CheckCircle2, AlertCircle, Sparkles } from 'lucide-react';
import { Lesson, Exercise, User, PronunciationResult } from '../types';
import { evaluatePronunciation } from '../../server/pronunciation';
import { PandaMascot, MascotEmotion } from '../components/mascot/PandaMascot';
import { Button } from '../components/ui/Button';
import { ProgressBar } from '../components/ui/ProgressBar';
import { voiceService, speechRecognitionService, AudioFluencyMetrics } from '../lib/voice';
import { playSuccessSound, playBelowAverageSound } from '../lib/soundEffects';

interface LessonModalProps {
  lesson: Lesson;
  user: User | null;
  onClose: () => void;
  onComplete: (xpEarned: number) => void;
}

export const LessonModal: React.FC<LessonModalProps> = ({
  lesson,
  user,
  onClose,
  onComplete,
}) => {
  const [currentIndex, setCurrentIndex] = useState(0);
  const [selectedOption, setSelectedOption] = useState<string | null>(null);
  const [reorderedWords, setReorderedWords] = useState<string[]>([]);
  const [spokenText, setSpokenText] = useState<string>('');
  const [speakEval, setSpeakEval] = useState<PronunciationResult | null>(null);
  const [isListening, setIsListening] = useState<boolean>(false);
  const [isSpeakingReference, setIsSpeakingReference] = useState<boolean>(false);
  const [mascotEmotion, setMascotEmotion] = useState<MascotEmotion>('idle');
  const listenStartRef = useRef<number | null>(null);
  const hasEvaluatedSpeechRef = useRef<boolean>(false);

  // Check state: 'unanswered' | 'correct' | 'wrong' | 'finished'
  const [status, setStatus] = useState<'unanswered' | 'correct' | 'wrong' | 'finished'>('unanswered');
  const [hearts, setHearts] = useState<number>(user?.hearts ?? 5);
  const [correctAnswersCount, setCorrectAnswersCount] = useState<number>(0);

  const currentExercise: Exercise | undefined = lesson.exercises[currentIndex];

  // Reset exercise state on step change
  useEffect(() => {
    setSelectedOption(null);
    setReorderedWords([]);
    setSpokenText('');
    setSpeakEval(null);
    setStatus('unanswered');
    setMascotEmotion('idle');
    listenStartRef.current = null;
    hasEvaluatedSpeechRef.current = false;
  }, [currentIndex]);

  const handleListenReference = (text: string) => {
    setIsSpeakingReference(true);
    setMascotEmotion('happy');
    voiceService.speak(text, {
      languageMode: 'english',
      rate: 0.9,
      onEnd: () => {
        setIsSpeakingReference(false);
        setMascotEmotion('idle');
      },
    });
  };

  const evaluateSpokenSentence = (transcript: string, micConf: number | null, audioMetrics: AudioFluencyMetrics | null) => {
    if (!currentExercise || hasEvaluatedSpeechRef.current) return;
    const trimmed = transcript.trim();
    const durationMs = listenStartRef.current ? Math.max(400, Date.now() - listenStartRef.current) : undefined;
    listenStartRef.current = null;
    if (!trimmed) {
      setMascotEmotion('idle');
      return;
    }

    hasEvaluatedSpeechRef.current = true;
    const result = evaluatePronunciation(currentExercise.targetSentence, trimmed, micConf, durationMs, audioMetrics);
    setSpeakEval(result);

    const passed = result.accuracyScore >= 55 && result.fluencyScore >= 50;
    if (passed) {
      playSuccessSound();
      setStatus('correct');
      setMascotEmotion('celebrating');
      setCorrectAnswersCount((prev) => prev + 1);
    } else {
      playBelowAverageSound();
      setStatus('wrong');
      setMascotEmotion('encouraging');
      setHearts((prev) => Math.max(0, prev - 1));
    }
  };

  const handleToggleMic = () => {
    if (isListening) {
      const micConf = speechRecognitionService.getLastConfidence();
      const audioMetrics = speechRecognitionService.getAudioMetrics();
      const captured = speechRecognitionService.stopListening();
      speechRecognitionService.clearTranscript();
      if (captured) setSpokenText(captured);
      setIsListening(false);
      evaluateSpokenSentence(captured, micConf, audioMetrics);
    } else {
      voiceService.stop();
      speechRecognitionService.clearTranscript();
      setSpokenText('');
      setSpeakEval(null);
      setStatus('unanswered');
      hasEvaluatedSpeechRef.current = false;
      listenStartRef.current = Date.now();
      setMascotEmotion('listening');
      const started = speechRecognitionService.startListening({
        lang: 'en-IN',
        initialTranscript: '',
        silenceTimeoutMs: 2200,
        onResult: (transcript) => {
          setSpokenText(transcript);
        },
        onSilencePrompt: (snapshot) => {
          const micConf = speechRecognitionService.getLastConfidence();
          const audioMetrics = speechRecognitionService.getAudioMetrics();
          speechRecognitionService.stopListening();
          speechRecognitionService.clearTranscript();
          if (snapshot) setSpokenText(snapshot);
          setIsListening(false);
          evaluateSpokenSentence(snapshot, micConf, audioMetrics);
        },
        onError: () => {
          listenStartRef.current = null;
          setIsListening(false);
          setMascotEmotion('encouraging');
        },
        onEnd: () => {
          setIsListening(false);
        },
      });
      setIsListening(started);
      if (!started) {
        listenStartRef.current = null;
      }
    }
  };

  const handleWordTapReorder = (word: string) => {
    if (reorderedWords.includes(word)) {
      setReorderedWords(reorderedWords.filter((w) => w !== word));
    } else {
      setReorderedWords([...reorderedWords, word]);
    }
  };

  const checkAnswer = () => {
    if (!currentExercise) return;

    let isCorrect = false;

    if (currentExercise.type === 'SPEAK_SENTENCE') {
      const cleanTarget = currentExercise.targetSentence.toLowerCase().replace(/[^a-z0-9 ]/g, '').trim();
      const cleanSpoken = spokenText.toLowerCase().replace(/[^a-z0-9 ]/g, '').trim();
      
      // Simple word match check (at least 60% words spoken)
      const targetWords = cleanTarget.split(' ');
      const spokenWords = new Set(cleanSpoken.split(' '));
      const matched = targetWords.filter(w => spokenWords.has(w)).length;
      isCorrect = (matched / targetWords.length) >= 0.6;
    } else if (currentExercise.type === 'REORDER_SENTENCE') {
      const constructed = reorderedWords.join(' ').trim();
      isCorrect = constructed.toLowerCase() === currentExercise.targetSentence.toLowerCase();
    } else {
      isCorrect = selectedOption?.trim().toLowerCase() === currentExercise.targetSentence.trim().toLowerCase();
    }

    if (isCorrect) {
      playSuccessSound();
      setStatus('correct');
      setMascotEmotion('celebrating');
      setCorrectAnswersCount((prev) => prev + 1);
    } else {
      playBelowAverageSound();
      setStatus('wrong');
      setMascotEmotion('encouraging');
      setHearts((prev) => Math.max(0, prev - 1));
    }
  };

  const handleNext = () => {
    if (currentIndex + 1 < lesson.exercises.length) {
      setCurrentIndex((prev) => prev + 1);
    } else {
      setStatus('finished');
      setMascotEmotion('celebrating');
      confetti({
        particleCount: 80,
        spread: 70,
        origin: { y: 0.6 },
      });
      onComplete(lesson.xpReward);
    }
  };

  const progressPercent = ((currentIndex + (status === 'correct' ? 1 : 0)) / lesson.exercises.length) * 100;

  return (
    <div className="fixed inset-0 z-50 flex flex-col bg-panda-bg text-white">
      {/* Top Header */}
      <div className="flex h-16 w-full items-center justify-between border-b-2 border-panda-border px-4 md:px-8">
        <button
          onClick={onClose}
          className="rounded-xl p-2 text-gray-400 hover:bg-panda-card hover:text-white"
        >
          <X className="h-6 w-6" />
        </button>

        <div className="mx-6 max-w-md flex-1">
          <ProgressBar progress={progressPercent} color="green" />
        </div>

        <div className="flex items-center gap-1.5 rounded-xl border-2 border-panda-border bg-panda-card px-3 py-1.5 shadow-duo-sm">
          <Heart className="h-5 w-5 text-panda-red fill-panda-red" />
          <span className="text-sm font-extrabold text-panda-red">{hearts}</span>
        </div>
      </div>

      {/* Main Exercise Area */}
      <div className="flex flex-1 flex-col items-center justify-center overflow-y-auto px-4 py-8">
        {status !== 'finished' && currentExercise ? (
          <div className="w-full max-w-xl space-y-6">
            {/* Bao Mascot with Prompt */}
            <div className="flex flex-col sm:flex-row items-center gap-6">
              <PandaMascot
                size="md"
                emotion={mascotEmotion}
                onSpeak={() => handleListenReference(currentExercise.targetSentence)}
                isSpeaking={isSpeakingReference}
              />
              <div className="space-y-1 text-center sm:text-left">
                <span className="text-xs font-bold uppercase tracking-wider text-panda-green">
                  {currentExercise.type.replace('_', ' ')}
                </span>
                <h2 className="text-xl font-extrabold text-white">
                  {currentExercise.prompt}
                </h2>
                <p className="text-sm font-medium text-gray-400">
                  {currentExercise.type === 'SPEAK_SENTENCE'
                    ? 'Speak the sentence smoothly in one natural flow.'
                    : currentExercise.type === 'REORDER_SENTENCE'
                    ? 'Tap the words in the right order to form a natural sentence.'
                    : 'Choose the most natural, accurate English phrasing.'}
                </p>
              </div>
            </div>

            {/* Exercise Interaction Body */}
            <div className="mt-6 rounded-2xl border-2 border-panda-border bg-panda-card p-6 shadow-duo-card">
              {/* Type 1: SPEAK_SENTENCE */}
              {currentExercise.type === 'SPEAK_SENTENCE' && (
                <div className="space-y-5 text-center">
                  <div className="rounded-xl border border-panda-border/60 bg-panda-bg/60 p-4">
                    <p className="text-lg font-bold text-panda-green-light">
                      "{currentExercise.targetSentence}"
                    </p>
                    {currentExercise.phoneticGuide && (
                      <p className="mt-2 text-xs font-mono text-panda-orange">
                        🔊 Sound: {currentExercise.phoneticGuide}
                      </p>
                    )}
                  </div>

                  {/* Mic Button */}
                  <div className="flex flex-col items-center gap-2">
                    <button
                      onClick={handleToggleMic}
                      className={`relative flex h-20 w-20 items-center justify-center rounded-full border-4 transition-all ${
                        isListening
                          ? 'border-panda-red bg-panda-red text-white animate-pulse'
                          : 'border-panda-green bg-panda-green text-white hover:scale-105 active:scale-95 shadow-duo-green'
                      }`}
                    >
                      {isListening ? <MicOff className="h-8 w-8" /> : <Mic className="h-8 w-8" />}
                    </button>
                    <span className="text-xs font-bold text-gray-400">
                      {isListening
                        ? 'Speak smoothly in one flow — auto-checks pronunciation & fluency!'
                        : 'Tap mic & speak the whole sentence (no manual finish needed)'}
                    </span>
                  </div>

                  {speakEval && (
                    <div className="rounded-xl border border-panda-border bg-panda-bg/80 p-3.5 text-left space-y-3">
                      <div className="grid grid-cols-2 gap-2.5">
                        <div className="rounded-lg border border-panda-border bg-panda-card p-2.5">
                          <div className="flex items-center justify-between text-[11px] font-extrabold">
                            <span className="text-panda-green uppercase">Fluency</span>
                            <span className="text-white">{speakEval.fluencyScore}%</span>
                          </div>
                          <div className="mt-1.5 h-1.5 w-full rounded-full bg-panda-border overflow-hidden">
                            <div
                              className="h-full rounded-full bg-panda-green"
                              style={{ width: `${speakEval.fluencyScore}%` }}
                            />
                          </div>
                        </div>
                        <div className="rounded-lg border border-panda-border bg-panda-card p-2.5">
                          <div className="flex items-center justify-between text-[11px] font-extrabold">
                            <span className="text-panda-blue uppercase">Vocab &amp; Clarity</span>
                            <span className="text-white">{speakEval.pronunciationScore}%</span>
                          </div>
                          <div className="mt-1.5 h-1.5 w-full rounded-full bg-panda-border overflow-hidden">
                            <div
                              className="h-full rounded-full bg-panda-blue"
                              style={{ width: `${speakEval.pronunciationScore}%` }}
                            />
                          </div>
                        </div>
                      </div>

                      <p className="text-xs font-semibold text-gray-200">{speakEval.fluencyFeedback}</p>
                      <p className="text-[11px] text-gray-400">{speakEval.feedbackHinglish}</p>
                    </div>
                  )}
                </div>
              )}

              {/* Type 2: Multiple Choice / Translate */}
              {(currentExercise.type === 'TRANSLATE_HINGLISH' || currentExercise.type === 'FILL_BLANK') && (
                <div className="grid grid-cols-1 gap-3">
                  {currentExercise.options?.map((option, idx) => {
                    const isSelected = selectedOption === option;
                    return (
                      <button
                        key={idx}
                        onClick={() => setSelectedOption(option)}
                        className={`flex items-center justify-between rounded-xl border-2 p-4 text-left font-bold text-sm transition-all ${
                          isSelected
                            ? 'border-panda-green bg-panda-green/20 text-panda-green shadow-duo-green'
                            : 'border-panda-border bg-panda-bg/60 text-gray-200 hover:border-gray-500'
                        }`}
                      >
                        <span>{option}</span>
                        <div
                          className={`flex h-6 w-6 items-center justify-center rounded-full border-2 ${
                            isSelected ? 'border-panda-green bg-panda-green text-white' : 'border-panda-border'
                          }`}
                        >
                          {isSelected && <span className="h-2 w-2 rounded-full bg-white" />}
                        </div>
                      </button>
                    );
                  })}
                </div>
              )}

              {/* Type 3: Sentence Reordering */}
              {currentExercise.type === 'REORDER_SENTENCE' && (
                <div className="space-y-4">
                  {/* Selected Slot */}
                  <div className="min-h-16 flex flex-wrap items-center gap-2 rounded-xl border-2 border-dashed border-panda-border bg-panda-bg/60 p-4">
                    {reorderedWords.length === 0 ? (
                      <span className="text-xs font-bold text-gray-500">
                        Tap words below to construct the sentence
                      </span>
                    ) : (
                      reorderedWords.map((word, idx) => (
                        <button
                          key={idx}
                          onClick={() => handleWordTapReorder(word)}
                          className="rounded-xl border-2 border-panda-blue bg-panda-blue/20 px-3 py-1.5 text-sm font-bold text-panda-blue shadow-duo-sm"
                        >
                          {word}
                        </button>
                      ))
                    )}
                  </div>

                  {/* Available Word Bank */}
                  <div className="flex flex-wrap gap-2 pt-2">
                    {currentExercise.options?.map((word, idx) => {
                      const isUsed = reorderedWords.includes(word);
                      return (
                        <button
                          key={idx}
                          disabled={isUsed}
                          onClick={() => handleWordTapReorder(word)}
                          className={`rounded-xl border-2 px-3 py-2 text-sm font-bold transition-all ${
                            isUsed
                              ? 'border-transparent bg-panda-card/50 text-gray-600 opacity-40'
                              : 'border-panda-border bg-panda-card text-gray-200 hover:border-panda-green shadow-duo-sm'
                          }`}
                        >
                          {word}
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>
          </div>
        ) : (
          /* Finished Screen */
          <div className="flex flex-col items-center space-y-6 text-center">
            <PandaMascot size="lg" emotion="celebrating" />
            <h2 className="font-display text-3xl font-extrabold text-panda-yellow">
              Lesson Complete!
            </h2>
            <p className="max-w-md text-sm text-gray-300">
              Shabash! You completed <span className="font-bold text-white">{lesson.title}</span> and strengthened your conversational fluency.
            </p>

            <div className="flex gap-4">
              <div className="flex flex-col items-center rounded-2xl border-2 border-panda-green bg-panda-card px-6 py-4 shadow-duo-green">
                <Sparkles className="h-6 w-6 text-panda-green" />
                <span className="text-2xl font-extrabold text-white">+{lesson.xpReward}</span>
                <span className="text-[10px] font-bold uppercase text-panda-green">XP Earned</span>
              </div>
              <div className="flex flex-col items-center rounded-2xl border-2 border-panda-orange bg-panda-card px-6 py-4 shadow-duo-orange">
                <Heart className="h-6 w-6 text-panda-orange fill-panda-orange" />
                <span className="text-2xl font-extrabold text-white">{hearts}/5</span>
                <span className="text-[10px] font-bold uppercase text-panda-orange">Hearts Remaining</span>
              </div>
            </div>

            <Button variant="green" size="lg" onClick={onClose} className="mt-4">
              Continue Learning
            </Button>
          </div>
        )}
      </div>

      {/* Bottom Action Footer */}
      {status !== 'finished' && (
        <div
          className={`flex w-full items-center justify-between border-t-2 px-6 py-5 ${
            status === 'correct'
              ? 'border-panda-green bg-emerald-950/70 text-panda-green-light'
              : status === 'wrong'
              ? 'border-panda-red bg-red-950/70 text-red-200'
              : 'border-panda-border bg-panda-card'
          }`}
        >
          {status === 'correct' && (
            <div className="flex items-center gap-3">
              <CheckCircle2 className="h-8 w-8 text-panda-green" />
              <div>
                <p className="font-extrabold text-panda-green">Nicely done! Spot on!</p>
                <p className="text-xs text-gray-300">You earned +5 XP for this exercise.</p>
              </div>
            </div>
          )}

          {status === 'wrong' && (
            <div className="flex items-start gap-3">
              <AlertCircle className="h-8 w-8 text-panda-red flex-shrink-0" />
              <div className="space-y-1">
                <p className="font-extrabold text-panda-red">Correct Answer:</p>
                <p className="text-sm font-semibold text-white">
                  {currentExercise?.targetSentence}
                </p>
                {currentExercise?.grammarTip && (
                  <p className="text-xs text-gray-300">
                    💡 Tip: {currentExercise.grammarTip}
                  </p>
                )}
              </div>
            </div>
          )}

          {status === 'unanswered' && <div />}

          <div className="flex items-center gap-3">
            {status === 'unanswered' ? (
              currentExercise?.type !== 'SPEAK_SENTENCE' && (
                <Button
                  variant="green"
                  size="md"
                  onClick={checkAnswer}
                  disabled={
                    currentExercise?.type === 'REORDER_SENTENCE'
                      ? reorderedWords.length === 0
                      : !selectedOption
                  }
                >
                  Check Answer
                </Button>
              )
            ) : (
              <Button
                variant={status === 'correct' ? 'green' : 'red'}
                size="md"
                onClick={handleNext}
              >
                Continue
              </Button>
            )}
          </div>
        </div>
      )}
    </div>
  );
};


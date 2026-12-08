export interface WordEvaluation {
  word: string;
  spokenWord?: string;
  status: 'correct' | 'minor_error' | 'mispronounced' | 'missing';
  tip?: string;
}

export interface AudioMetricsInput {
  pauseCount?: number;
  maxPauseMs?: number;
  activeSpeechRatio?: number;
  articulationClarity?: number;
  wordConfidences?: Record<string, number>;
}

export interface PronunciationResult {
  accuracyScore: number;
  pronunciationScore: number;
  fluencyScore: number;
  grade: 'EXCELLENT' | 'GOOD' | 'NEEDS_PRACTICE';
  feedbackHinglish: string;
  fluencyFeedback: string;
  phoneticTips: string[];
  words: WordEvaluation[];
}

function cleanText(text: string): string[] {
  return text
    .toLowerCase()
    .replace(/[.,\/#!$%\^&\*;:{}=\-_`~()?"']/g, '')
    .trim()
    .split(/\s+/)
    .filter(Boolean);
}

function levenshteinDistance(a: string, b: string): number {
  const matrix: number[][] = [];
  for (let i = 0; i <= b.length; i++) matrix[i] = [i];
  for (let j = 0; j <= a.length; j++) matrix[0][j] = j;

  for (let i = 1; i <= b.length; i++) {
    for (let j = 1; j <= a.length; j++) {
      if (b.charAt(i - 1) === a.charAt(j - 1)) {
        matrix[i][j] = matrix[i - 1][j - 1];
      } else {
        matrix[i][j] = Math.min(
          matrix[i - 1][j - 1] + 1,
          matrix[i][j - 1] + 1,
          matrix[i - 1][j] + 1
        );
      }
    }
  }
  return matrix[b.length][a.length];
}

const PHONETIC_COACHING_RULES: Array<{ pattern: RegExp; tip: string }> = [
  {
    pattern: /\b(w\w+)\b/i,
    tip: 'Lip shape tip: Round your lips for the "W" sound (like a gentle whistle) without touching your teeth.',
  },
  {
    pattern: /\b(v\w+)\b/i,
    tip: 'Lip shape tip: For the "V" sound, gently touch your upper teeth against your lower lip.',
  },
  {
    pattern: /\b(th\w+)\b/i,
    tip: '"TH" sound (think, through): Lightly place your tongue tip between your teeth instead of using a hard "T".',
  },
  {
    pattern: /\b(sh\w+|\w+tion)\b/i,
    tip: '"SH" sound: Let air flow smoothly over your tongue for a crisp "sh" rather than a sharp "s".',
  },
];

export function evaluatePronunciation(
  target: string,
  spoken: string,
  micConfidence?: number | null,
  durationMs?: number | null,
  audioMetrics?: AudioMetricsInput | null
): PronunciationResult {
  const targetWords = cleanText(target);
  const spokenWords = cleanText(spoken);

  if (targetWords.length === 0 || spokenWords.length === 0) {
    return {
      accuracyScore: 0,
      pronunciationScore: 0,
      fluencyScore: 0,
      grade: 'NEEDS_PRACTICE',
      feedbackHinglish: 'Nothing clear was detected. Speak clearly near your microphone in a quiet spot.',
      fluencyFeedback: 'Sentence not recorded — speak the complete sentence in one smooth flow.',
      phoneticTips: ['Tap the microphone and pronounce each word clearly.'],
      words: targetWords.map((w) => ({ word: w, status: 'missing', tip: 'This word was not captured.' })),
    };
  }

  const evaluatedWords: WordEvaluation[] = [];
  let correctCount = 0;
  let exactMatches = 0;
  let matchedWords = 0;
  let garbledSkips = 0;
  const identifiedTips = new Set<string>();

  // Match each target word against the spoken stream
  let spokenCursor = 0;
  targetWords.forEach((targetWord) => {
    PHONETIC_COACHING_RULES.forEach((rule) => {
      if (rule.pattern.test(targetWord)) identifiedTips.add(rule.tip);
    });

    const candidate = spokenWords[spokenCursor];
    const nextCandidate = spokenWords[spokenCursor + 1];

    if (!candidate) {
      evaluatedWords.push({
        word: targetWord,
        status: 'missing',
        tip: 'This word was missed.',
      });
      return;
    }

    if (targetWord === candidate) {
      const segConf = audioMetrics?.wordConfidences?.[targetWord];
      matchedWords += 1;
      spokenCursor += 1;

      if (typeof segConf === 'number' && segConf > 0 && segConf < 68) {
        correctCount += 0.35;
        evaluatedWords.push({
          word: targetWord,
          spokenWord: candidate,
          status: 'mispronounced',
          tip: `Unclear articulation (${segConf}% clarity) — pronounce "${targetWord}" more distinctly.`,
        });
      } else if (typeof segConf === 'number' && segConf >= 68 && segConf < 82) {
        correctCount += 0.7;
        evaluatedWords.push({
          word: targetWord,
          spokenWord: candidate,
          status: 'minor_error',
          tip: `Slight hesitation/softness (${segConf}% clarity) — articulate "${targetWord}" crisply.`,
        });
      } else {
        correctCount += 1;
        exactMatches += 1;
        evaluatedWords.push({ word: targetWord, spokenWord: candidate, status: 'correct' });
      }
      return;
    }

    if (nextCandidate === targetWord) {
      // Minor extra/hesitation word before matching target
      garbledSkips += 1;
      correctCount += 0.75;
      matchedWords += 1;
      spokenCursor += 2;
      evaluatedWords.push({
        word: targetWord,
        spokenWord: nextCandidate,
        status: 'correct',
      });
      return;
    }

    const dist = levenshteinDistance(targetWord, candidate);
    const maxLen = Math.max(targetWord.length, candidate.length);
    const similarity = 1 - dist / maxLen;
    spokenCursor += 1;

    if (similarity >= 0.85) {
      correctCount += 0.65;
      matchedWords += 1;
      evaluatedWords.push({
        word: targetWord,
        spokenWord: candidate,
        status: 'minor_error',
        tip: `Heard "${candidate}" — aim for the exact pronunciation "${targetWord}".`,
      });
    } else {
      evaluatedWords.push({
        word: targetWord,
        spokenWord: candidate,
        status: 'mispronounced',
        tip: `Mispronounced: heard "${candidate}" instead of "${targetWord}".`,
      });
    }
  });

  // Flag longer words if overall acoustic articulation clarity OR mic confidence was genuinely low
  const lowAcousticClarity =
    typeof audioMetrics?.articulationClarity === 'number' && audioMetrics.articulationClarity < 62;
  if ((typeof micConfidence === 'number' && Number.isFinite(micConfidence) && micConfidence > 0 && micConfidence < 60) || lowAcousticClarity) {
    const clarityVal = Math.round(audioMetrics?.articulationClarity ?? micConfidence ?? 58);
    evaluatedWords.forEach((ew) => {
      if (ew.status === 'correct' && ew.word.length >= 6) {
        ew.status = 'minor_error';
        ew.tip = `Low vocal clarity (${clarityVal}%) — pronounce "${ew.word}" more clearly.`;
      }
    });
  }

  // Detect fillers, stutters, and extra/garbled words
  const fillers = (spoken.match(/\b(uh+|um+|umm+|ahh+|er+|hmm+)\b/gi) || []).length;
  const stutters = spokenWords.filter((w, i) => i > 0 && w === spokenWords[i - 1]).length;
  const extraWords = Math.max(0, spokenWords.length - targetWords.length);
  const wordPenalty = extraWords * 4 + garbledSkips * 3 + fillers * 4;
  let wordAccuracy = (correctCount / targetWords.length) * 100 - wordPenalty;
  wordAccuracy = Math.min(100, Math.max(0, wordAccuracy));

  // Real Pronunciation Score: word accuracy + mic confidence + live acoustic articulation clarity
  let pronunciationScore = Math.round(wordAccuracy);
  const hasConf = typeof micConfidence === 'number' && Number.isFinite(micConfidence) && micConfidence > 0;
  const hasClarity = typeof audioMetrics?.articulationClarity === 'number' && Number.isFinite(audioMetrics.articulationClarity);

  if (hasConf && hasClarity) {
    const clampedConf = Math.max(20, Math.min(100, micConfidence!));
    const clampedClarity = Math.max(25, Math.min(100, audioMetrics!.articulationClarity!));
    pronunciationScore = Math.round(wordAccuracy * 0.55 + clampedConf * 0.25 + clampedClarity * 0.20);
    if (clampedConf < 60 || clampedClarity < 55) {
      pronunciationScore = Math.min(68, pronunciationScore);
    }
  } else if (hasConf) {
    const clampedConf = Math.max(20, Math.min(100, micConfidence!));
    pronunciationScore = Math.round(wordAccuracy * 0.7 + clampedConf * 0.3);
    if (clampedConf < 60) {
      pronunciationScore = Math.min(68, pronunciationScore);
    }
  } else if (hasClarity) {
    const clampedClarity = Math.max(25, Math.min(100, audioMetrics!.articulationClarity!));
    pronunciationScore = Math.round(wordAccuracy * 0.72 + clampedClarity * 0.28);
  } else {
    pronunciationScore = Math.min(exactMatches === targetWords.length ? 92 : 84, pronunciationScore);
  }
  pronunciationScore = Math.max(0, Math.min(100, pronunciationScore));

  // Real Acoustic Fluency Score: completeness, mid-speech pauses, active speech ratio, fillers & pace
  const completenessRatio = matchedWords / targetWords.length;
  const pauseCount = Math.max(0, audioMetrics?.pauseCount ?? 0);
  const maxPauseMs = Math.max(0, audioMetrics?.maxPauseMs ?? 0);
  const activeRatio = audioMetrics?.activeSpeechRatio;

  let fluencyScore =
    Math.round(completenessRatio * 98) -
    fillers * 10 -
    stutters * 12 -
    garbledSkips * 10 -
    extraWords * 5 -
    pauseCount * 12 -
    (maxPauseMs >= 900 ? 12 : 0) -
    (typeof activeRatio === 'number' && activeRatio < 0.55 ? 14 : 0);
  let fluencyFeedback = '';

  if (pauseCount >= 2 || maxPauseMs >= 900) {
    fluencyFeedback = `Detected ${pauseCount || 1} choppy pauses (up to ${(maxPauseMs / 1000).toFixed(1)}s). Speak in one continuous, steady flow without stopping.`;
  } else if (typeof durationMs === 'number' && durationMs > 600) {
    const minutes = durationMs / 60000;
    const wpm = Math.round(spokenWords.length / minutes);
    if (wpm < 55) {
      fluencyScore -= 14;
      fluencyFeedback = `Pace was choppy/slow (~${wpm} WPM). Connect words smoothly without long gaps.`;
    } else if (wpm > 225) {
      fluencyScore -= 8;
      fluencyFeedback = `Slightly rushed (~${wpm} WPM) — keep a steady, relaxed rhythm.`;
    } else {
      fluencyFeedback = `Great speaking pace (~${wpm} WPM) and smooth flow!`;
    }
  }

  if (fillers > 0 || stutters > 0) {
    fluencyFeedback = `${fillers + stutters} filler/repeated words detected. Take a breath and speak smoothly without stumbling.`;
  } else if (completenessRatio < 0.85) {
    fluencyFeedback = `Some words were missed (${matchedWords}/${targetWords.length}). Try speaking the full sentence smoothly.`;
  } else if (!fluencyFeedback) {
    fluencyFeedback = 'Smooth flow and strong continuity across the sentence.';
  }

  fluencyScore = Math.max(0, Math.min(100, fluencyScore));

  // Combined Overall Score (55% Pronunciation + 45% Fluency), capped when speech is broken/choppy
  let accuracyScore = Math.round(pronunciationScore * 0.55 + fluencyScore * 0.45);
  if (fluencyScore < 65) {
    accuracyScore = Math.min(accuracyScore, fluencyScore + 8);
  }
  accuracyScore = Math.max(0, Math.min(100, accuracyScore));

  let grade: 'EXCELLENT' | 'GOOD' | 'NEEDS_PRACTICE' = 'NEEDS_PRACTICE';
  let feedbackHinglish = '';

  if (accuracyScore >= 85 && pronunciationScore >= 82 && fluencyScore >= 80 && pauseCount < 2 && fillers + stutters === 0) {
    grade = 'EXCELLENT';
    feedbackHinglish = 'Outstanding! Your pronunciation and fluency were crisp, natural, and confident.';
  } else if (accuracyScore >= 65 && fluencyScore >= 58) {
    grade = 'GOOD';
    feedbackHinglish = 'Good attempt! Smooth out any pauses and sharpen the highlighted words to score higher.';
  } else {
    grade = 'NEEDS_PRACTICE';
    feedbackHinglish = 'Your speech sounded choppy or some words were unclear. Listen to the audio and repeat in one smooth flow.';
  }

  if (typeof micConfidence === 'number' && micConfidence > 0 && micConfidence < 72) {
    identifiedTips.add(`Speech clarity (${micConfidence}%) was low — project your voice clearly in a quiet space.`);
  }

  return {
    accuracyScore,
    pronunciationScore,
    fluencyScore,
    grade,
    feedbackHinglish,
    fluencyFeedback,
    phoneticTips: Array.from(identifiedTips).slice(0, 2),
    words: evaluatedWords,
  };
}

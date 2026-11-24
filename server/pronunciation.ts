export interface WordEvaluation {
  word: string;
  spokenWord?: string;
  status: 'correct' | 'minor_error' | 'mispronounced' | 'missing';
  tip?: string;
}

export interface PronunciationResult {
  accuracyScore: number;
  grade: 'EXCELLENT' | 'GOOD' | 'NEEDS_PRACTICE';
  feedbackHinglish: string;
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

  for (let i = 0; i <= b.length; i++) {
    matrix[i] = [i];
  }
  for (let j = 0; j <= a.length; j++) {
    matrix[0][j] = j;
  }

  for (let i = 1; i <= b.length; i++) {
    for (let j = 1; j <= a.length; j++) {
      if (b.charAt(i - 1) === a.charAt(j - 1)) {
        matrix[i][j] = matrix[i - 1][j - 1];
      } else {
        matrix[i][j] = Math.min(
          matrix[i - 1][j - 1] + 1, // substitution
          matrix[i][j - 1] + 1, // insertion
          matrix[i - 1][j] + 1 // deletion
        );
      }
    }
  }

  return matrix[b.length][a.length];
}

const INDIAN_SPEAKER_PHONETIC_RULES: Array<{
  pattern: RegExp;
  tip: string;
}> = [
  {
    pattern: /\b(w\w+)\b/i,
    tip: 'Lip shape tip: "W" sound bolte waqt lips ko circle banayein (jaise whistle karte waqt), teeth ko touch mat karein.',
  },
  {
    pattern: /\b(v\w+)\b/i,
    tip: 'Lip shape tip: "V" sound mein upar ke teeth neeche ke lip ko gently touch karne chahiye.',
  },
  {
    pattern: /\b(th\w+)\b/i,
    tip: '"TH" sound (jaise think, through): Tongue ki tip ko daanton ke beech halka sa touch karein, "T" sound jaisa hard mat boliye.',
  },
  {
    pattern: /\b(sh\w+|\w+tion)\b/i,
    tip: '"SH" aur "S" sound mein dhyan dein: "Sh" bolte waqt air ko smoothly flow hone dein.',
  },
];

export function evaluatePronunciation(
  target: string,
  spoken: string
): PronunciationResult {
  const targetWords = cleanText(target);
  const spokenWords = cleanText(spoken);

  if (targetWords.length === 0) {
    return {
      accuracyScore: 0,
      grade: 'NEEDS_PRACTICE',
      feedbackHinglish: 'Kuch sunai nahi diya. Kripya dobara bole!',
      phoneticTips: ['Mic button dabayein aur saaf aawaz mein bole.'],
      words: [],
    };
  }

  const evaluatedWords: WordEvaluation[] = [];
  let correctCount = 0;
  const identifiedTips = new Set<string>();

  targetWords.forEach((targetWord, index) => {
    const spokenWord = spokenWords[index];

    // Check specific phonetic rules for this word
    INDIAN_SPEAKER_PHONETIC_RULES.forEach((rule) => {
      if (rule.pattern.test(targetWord)) {
        identifiedTips.add(rule.tip);
      }
    });

    if (!spokenWord) {
      evaluatedWords.push({
        word: targetWord,
        status: 'missing',
        tip: 'Yeh word bolna reh gaya tha.',
      });
      return;
    }

    if (targetWord === spokenWord) {
      correctCount += 1;
      evaluatedWords.push({
        word: targetWord,
        spokenWord,
        status: 'correct',
      });
      return;
    }

    const dist = levenshteinDistance(targetWord, spokenWord);
    const maxLen = Math.max(targetWord.length, spokenWord.length);
    const similarity = 1 - dist / maxLen;

    if (similarity >= 0.75) {
      correctCount += 0.8;
      evaluatedWords.push({
        word: targetWord,
        spokenWord,
        status: 'minor_error',
        tip: `Aapne "${spokenWord}" bola, par sahi pronunciation "${targetWord}" hai.`,
      });
    } else {
      evaluatedWords.push({
        word: targetWord,
        spokenWord,
        status: 'mispronounced',
        tip: `Dhyan dein: isko "${targetWord}" pronounce karte hain.`,
      });
    }
  });

  const accuracyScore = Math.round(
    Math.min(100, Math.max(0, (correctCount / targetWords.length) * 100))
  );

  let grade: 'EXCELLENT' | 'GOOD' | 'NEEDS_PRACTICE' = 'NEEDS_PRACTICE';
  let feedbackHinglish = '';

  if (accuracyScore >= 85) {
    grade = 'EXCELLENT';
    feedbackHinglish =
      'Shaandaar! Aapka accent aur pronunciation ekdum clear aur confident tha.';
  } else if (accuracyScore >= 65) {
    grade = 'GOOD';
    feedbackHinglish =
      'Bohot achha attempt! Thoda aur rhythm aur clear ending sounds par practice karein.';
  } else {
    grade = 'NEEDS_PRACTICE';
    feedbackHinglish =
      'Koi baat nahi! Slow speed mein ek-ek word Bao ke saath repeat karein.';
  }

  return {
    accuracyScore,
    grade,
    feedbackHinglish,
    phoneticTips: Array.from(identifiedTips).slice(0, 2),
    words: evaluatedWords,
  };
}


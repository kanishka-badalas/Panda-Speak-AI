// Voice and Speech Service for PandaSpeak AI
// Supports natural Indian English/Hindi TTS, real-time boundary tracking, and Speech Recognition

export interface VoiceOptions {
  languageMode?: 'hinglish' | 'english' | 'hindi';
  rate?: number;
  pitch?: number;
  volume?: number;
  onWordBoundary?: (charIndex: number, word: string) => void;
  onStart?: () => void;
  onEnd?: () => void;
  onError?: (err: any) => void;
}

class VoiceService {
  private synth: SpeechSynthesis | null = null;
  private currentUtterance: SpeechSynthesisUtterance | null = null;
  private voices: SpeechSynthesisVoice[] = [];
  private isMuted: boolean = false;

  constructor() {
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      this.synth = window.speechSynthesis;
      this.loadVoices();
      if (this.synth.onvoiceschanged !== undefined) {
        this.synth.onvoiceschanged = () => this.loadVoices();
      }
      // Chrome/Edge require a re-fetch after a short delay
      setTimeout(() => this.loadVoices(), 500);
    }
  }

  private loadVoices() {
    if (!this.synth) return;
    this.voices = this.synth.getVoices();
  }

  public getVoices(): SpeechSynthesisVoice[] {
    if (!this.synth) return [];
    if (this.voices.length === 0) {
      this.voices = this.synth.getVoices();
    }
    return this.voices;
  }

  public findBestVoice(languageMode: 'hinglish' | 'english' | 'hindi' = 'hinglish'): SpeechSynthesisVoice | null {
    const all = this.getVoices();
    if (all.length === 0) return null;

    if (languageMode === 'hinglish' || languageMode === 'english') {
      // Priority 1: Named Indian English voices (Windows / Google / Edge)
      const preferredNames = ['Neerja', 'Heera', 'Ravi', 'Priya', 'Hemant', 'Kalpana'];
      for (const name of preferredNames) {
        const v = all.find((v) => v.name.includes(name) && v.lang.toLowerCase().includes('en'));
        if (v) return v;
      }

      // Priority 2: Any en-IN voice
      const anyIndianEn = all.find((v) => v.lang.toLowerCase() === 'en-in');
      if (anyIndianEn) return anyIndianEn;

      // Priority 3: en-IN fallback (broader match)
      const anyIndianEnBroad = all.find((v) => v.lang.toLowerCase().includes('en-in') || v.lang.toLowerCase().includes('en_in'));
      if (anyIndianEnBroad) return anyIndianEnBroad;

      // Priority 4: Google online / Natural voices for best quality
      const naturalOnline = all.find((v) =>
        (v.name.includes('Google') || v.name.includes('Microsoft') || v.name.includes('Natural') || v.name.includes('Online')) &&
        v.lang.startsWith('en')
      );
      if (naturalOnline) return naturalOnline;

      // Priority 5: Any English
      const anyEn = all.find((v) => v.lang.startsWith('en'));
      if (anyEn) return anyEn;
    } else {
      // Hindi mode: look for Hindi voices
      const hindiNames = ['Swara', 'Madhur', 'Hemant', 'Kalpana', 'Google हिन्दी', 'Microsoft'];
      for (const name of hindiNames) {
        const v = all.find((v) => v.name.includes(name));
        if (v) return v;
      }

      const hindiVoice = all.find(
        (v) =>
          v.lang.toLowerCase().startsWith('hi') ||
          v.name.toLowerCase().includes('hindi')
      );
      if (hindiVoice) return hindiVoice;

      // Fallback to Indian English if no Hindi voice
      const indEn = all.find((v) => v.lang.toLowerCase().includes('en-in'));
      if (indEn) return indEn;
    }

    return all[0] || null;
  }

  public speak(text: string, options: VoiceOptions = {}): () => void {
    if (this.isMuted || !this.synth) {
      options.onEnd?.();
      return () => {};
    }

    this.stop();

    // Clean text for speech: remove markdown/formatting symbols
    const cleanSpeech = text
      .replace(/[*_#`~\[\]]/g, '')
      .replace(/https?:\/\/\S+/g, '')
      .replace(/\n{2,}/g, '. ')
      .replace(/\n/g, ' ')
      .replace(/Subject:\s*/gi, 'Subject line: ')
      .trim();

    if (!cleanSpeech) {
      options.onEnd?.();
      return () => {};
    }

    // If text is too long for TTS, truncate to first 300 chars for audio
    const speechText = cleanSpeech.length > 400
      ? cleanSpeech.slice(0, 400) + '...'
      : cleanSpeech;

    const utterance = new SpeechSynthesisUtterance(speechText);
    this.currentUtterance = utterance;

    const voice = this.findBestVoice(options.languageMode || 'hinglish');
    if (voice) {
      utterance.voice = voice;
      utterance.lang = voice.lang;
    } else {
      utterance.lang = options.languageMode === 'hindi' ? 'hi-IN' : 'en-IN';
    }

    // Natural Indian conversational pacing
    utterance.rate = options.rate ?? 0.92;
    utterance.pitch = options.pitch ?? 1.05;
    utterance.volume = options.volume ?? 1.0;

    utterance.onstart = () => {
      options.onStart?.();
    };

    utterance.onend = () => {
      this.currentUtterance = null;
      options.onEnd?.();
    };

    utterance.onerror = (err) => {
      this.currentUtterance = null;
      options.onError?.(err);
      options.onEnd?.();
    };

    // Word boundary tracking for synchronized karaoke highlighting
    if (options.onWordBoundary) {
      utterance.onboundary = (event) => {
        if (event.name === 'word') {
          const charIndex = event.charIndex;
          const remaining = cleanSpeech.slice(charIndex);
          const nextSpace = remaining.search(/\s|[.,!?;:]/);
          const word = nextSpace === -1 ? remaining : remaining.slice(0, nextSpace);
          if (word.trim()) {
            options.onWordBoundary!(charIndex, word.trim());
          }
        }
      };
    }

    this.synth.speak(utterance);

    // Chrome bug workaround: resume if synth pauses itself unexpectedly
    const resumeInterval = setInterval(() => {
      if (this.synth && this.synth.paused) {
        this.synth.resume();
      }
      if (!this.synth?.speaking) {
        clearInterval(resumeInterval);
      }
    }, 5000);

    // Return cancel function
    return () => {
      clearInterval(resumeInterval);
      this.stop();
    };
  }

  public stop() {
    if (this.synth && (this.synth.speaking || this.synth.pending)) {
      this.synth.cancel();
    }
    this.currentUtterance = null;
  }

  public toggleMute(): boolean {
    this.isMuted = !this.isMuted;
    if (this.isMuted) this.stop();
    return this.isMuted;
  }

  public getMuted(): boolean {
    return this.isMuted;
  }
}

export const voiceService = new VoiceService();

// Speech Recognition (STT) wrapper
export interface RecognitionOptions {
  lang?: string;
  onResult: (transcript: string, isFinal: boolean) => void;
  onError?: (err: any) => void;
  onEnd?: () => void;
}

export class SpeechRecognitionService {
  private recognition: any = null;
  private isListening: boolean = false;

  constructor() {
    if (typeof window !== 'undefined') {
      const SpeechRecognition =
        (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
      if (SpeechRecognition) {
        this.recognition = new SpeechRecognition();
        this.recognition.continuous = false;
        this.recognition.interimResults = true;
        this.recognition.maxAlternatives = 3; // Try top-3 alternatives for accuracy
      }
    }
  }

  public isSupported(): boolean {
    return Boolean(this.recognition);
  }

  public startListening(options: RecognitionOptions): boolean {
    if (!this.recognition) {
      options.onError?.('Speech recognition is not supported in this browser. Please use Chrome or Edge.');
      return false;
    }

    if (this.isListening) {
      this.stopListening();
    }

    // en-IN: understands Indian English + Hinglish naturally
    this.recognition.lang = options.lang || 'en-IN';

    this.recognition.onresult = (event: any) => {
      let interimTranscript = '';
      let finalTranscript = '';

      for (let i = event.resultIndex; i < event.results.length; ++i) {
        // Pick highest-confidence alternative
        const best = Array.from({ length: event.results[i].length }, (_, k) => event.results[i][k])
          .sort((a: any, b: any) => b.confidence - a.confidence)[0];

        if (event.results[i].isFinal) {
          finalTranscript += best?.transcript || event.results[i][0].transcript;
        } else {
          interimTranscript += event.results[i][0].transcript;
        }
      }

      if (finalTranscript) {
        options.onResult(finalTranscript.trim(), true);
      } else if (interimTranscript) {
        options.onResult(interimTranscript.trim(), false);
      }
    };

    this.recognition.onerror = (err: any) => {
      this.isListening = false;
      if (err.error !== 'aborted') {
        options.onError?.(err);
      }
    };

    this.recognition.onend = () => {
      this.isListening = false;
      options.onEnd?.();
    };

    try {
      this.recognition.start();
      this.isListening = true;
      return true;
    } catch (e) {
      console.warn('Failed to start recognition:', e);
      return false;
    }
  }

  public stopListening() {
    if (this.recognition && this.isListening) {
      try {
        this.recognition.stop();
      } catch (e) {
        // ignore
      }
      this.isListening = false;
    }
  }

  public getIsListening(): boolean {
    return this.isListening;
  }
}

export const speechRecognitionService = new SpeechRecognitionService();


// Voice and Speech Service for PandaSpeak AI
// Supports natural Indian English/Hindi TTS, real-time boundary tracking,
// and continuous Speech Recognition with intelligent silence detection.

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
  private resumeInterval: ReturnType<typeof setInterval> | null = null;

  constructor() {
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      this.synth = window.speechSynthesis;
      this.loadVoices();
      if (this.synth.onvoiceschanged !== undefined) {
        this.synth.onvoiceschanged = () => this.loadVoices();
      }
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
      const preferredNames = ['Neerja', 'Heera', 'Ravi', 'Priya', 'Hemant', 'Kalpana'];
      for (const name of preferredNames) {
        const v = all.find((voice) => voice.name.includes(name) && voice.lang.toLowerCase().includes('en'));
        if (v) return v;
      }

      const anyIndianEn = all.find((v) => v.lang.toLowerCase() === 'en-in');
      if (anyIndianEn) return anyIndianEn;

      const anyIndianEnBroad = all.find(
        (v) => v.lang.toLowerCase().includes('en-in') || v.lang.toLowerCase().includes('en_in')
      );
      if (anyIndianEnBroad) return anyIndianEnBroad;

      const naturalOnline = all.find(
        (v) =>
          (v.name.includes('Google') ||
            v.name.includes('Microsoft') ||
            v.name.includes('Natural') ||
            v.name.includes('Online')) &&
          v.lang.startsWith('en')
      );
      if (naturalOnline) return naturalOnline;

      const anyEn = all.find((v) => v.lang.startsWith('en'));
      if (anyEn) return anyEn;
    } else {
      const hindiNames = ['Swara', 'Madhur', 'Hemant', 'Kalpana', 'Google हिन्दी', 'Microsoft'];
      for (const name of hindiNames) {
        const v = all.find((voice) => voice.name.includes(name));
        if (v) return v;
      }

      const hindiVoice = all.find(
        (v) => v.lang.toLowerCase().startsWith('hi') || v.name.toLowerCase().includes('hindi')
      );
      if (hindiVoice) return hindiVoice;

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

    const speechText = cleanSpeech.length > 400 ? cleanSpeech.slice(0, 400) + '...' : cleanSpeech;

    const utterance = new SpeechSynthesisUtterance(speechText);
    this.currentUtterance = utterance;

    const voice = this.findBestVoice(options.languageMode || 'hinglish');
    if (voice) {
      utterance.voice = voice;
      utterance.lang = voice.lang;
    } else {
      utterance.lang = options.languageMode === 'hindi' ? 'hi-IN' : 'en-IN';
    }

    utterance.rate = options.rate ?? 0.92;
    utterance.pitch = options.pitch ?? 1.05;
    utterance.volume = options.volume ?? 1.0;

    utterance.onstart = () => {
      options.onStart?.();
    };

    utterance.onend = () => {
      if (this.resumeInterval) {
        clearInterval(this.resumeInterval);
        this.resumeInterval = null;
      }
      this.currentUtterance = null;
      options.onEnd?.();
    };

    utterance.onerror = (err) => {
      if (this.resumeInterval) {
        clearInterval(this.resumeInterval);
        this.resumeInterval = null;
      }
      this.currentUtterance = null;
      options.onError?.(err);
      options.onEnd?.();
    };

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

    this.resumeInterval = setInterval(() => {
      if (this.synth && this.synth.paused) {
        this.synth.resume();
      }
      if (!this.synth?.speaking) {
        if (this.resumeInterval) {
          clearInterval(this.resumeInterval);
          this.resumeInterval = null;
        }
      }
    }, 5000);

    return () => {
      this.stop();
    };
  }

  public stop() {
    if (this.resumeInterval) {
      clearInterval(this.resumeInterval);
      this.resumeInterval = null;
    }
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

// ─────────────────────────────────────────────────────────────────────────────
// Continuous Speech Recognition (STT) with Intelligent Silence Detection
// ─────────────────────────────────────────────────────────────────────────────
export interface RecognitionOptions {
  lang?: string;
  initialTranscript?: string; // Preserve text when resuming
  silenceTimeoutMs?: number; // Default 6500ms after speaking (or 12000ms before first word)
  onResult: (transcript: string, isFinal: boolean) => void;
  onSilencePrompt?: (transcript: string) => void; // Called when user pauses long enough to ask confirmation
  onError?: (errMessage: string) => void;
  onEnd?: (finalTranscript: string) => void;
}

export class SpeechRecognitionService {
  private recognition: any = null;
  private isListening: boolean = false;
  private shouldKeepListening: boolean = false;
  private accumulatedTranscript: string = '';
  private currentInterim: string = '';
  private silenceTimer: ReturnType<typeof setTimeout> | null = null;
  private restartTimer: ReturnType<typeof setTimeout> | null = null;
  private activeOptions: RecognitionOptions | null = null;
  private hasSpokenInSession: boolean = false;

  constructor() {
    this.initRecognitionInstance();
  }

  private initRecognitionInstance() {
    if (typeof window === 'undefined') return;
    const SpeechRecognition =
      (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
    if (SpeechRecognition) {
      this.recognition = new SpeechRecognition();
      this.recognition.continuous = true;
      this.recognition.interimResults = true;
      this.recognition.maxAlternatives = 3;
    }
  }

  public isSupported(): boolean {
    return Boolean(this.recognition);
  }

  private clearTimers() {
    if (this.silenceTimer) {
      clearTimeout(this.silenceTimer);
      this.silenceTimer = null;
    }
    if (this.restartTimer) {
      clearTimeout(this.restartTimer);
      this.restartTimer = null;
    }
  }

  private getCombinedTranscript(): string {
    return [this.accumulatedTranscript, this.currentInterim]
      .map((s) => s.trim())
      .filter(Boolean)
      .join(' ')
      .trim();
  }

  private resetSilenceTimer() {
    if (this.silenceTimer) {
      clearTimeout(this.silenceTimer);
      this.silenceTimer = null;
    }
    if (!this.shouldKeepListening || !this.activeOptions) return;

    const baseTimeout = this.activeOptions.silenceTimeoutMs ?? 6500;
    // Give extra thinking time before the first word is spoken
    const timeoutMs = this.hasSpokenInSession ? baseTimeout : Math.max(baseTimeout, 12000);

    this.silenceTimer = setTimeout(() => {
      if (!this.shouldKeepListening || !this.activeOptions) return;

      const snapshot = this.getCombinedTranscript();
      if (this.activeOptions.onSilencePrompt) {
        // Pause recognition cleanly while preserving accumulatedTranscript, and ask user permission
        this.pauseForConfirmation();
        this.activeOptions.onSilencePrompt(snapshot);
      }
    }, timeoutMs);
  }

  private pauseForConfirmation() {
    this.shouldKeepListening = false;
    this.clearTimers();
    this.accumulatedTranscript = this.getCombinedTranscript();
    this.currentInterim = '';
    if (this.recognition && this.isListening) {
      try {
        this.recognition.stop();
      } catch {
        // ignore
      }
    }
    this.isListening = false;
  }

  private bindHandlers() {
    if (!this.recognition) return;

    this.recognition.onresult = (event: any) => {
      let sessionFinal = '';
      let sessionInterim = '';

      for (let i = event.resultIndex; i < event.results.length; ++i) {
        const resultItem = event.results[i];
        const best = Array.from({ length: resultItem.length }, (_, k) => resultItem[k])
          .sort((a: any, b: any) => (b.confidence || 0) - (a.confidence || 0))[0];
        const text = (best?.transcript || resultItem[0]?.transcript || '').trim();

        if (!text) continue;
        if (resultItem.isFinal) {
          sessionFinal += (sessionFinal ? ' ' : '') + text;
        } else {
          sessionInterim += (sessionInterim ? ' ' : '') + text;
        }
      }

      if (sessionFinal) {
        this.hasSpokenInSession = true;
        this.accumulatedTranscript = [this.accumulatedTranscript, sessionFinal]
          .map((s) => s.trim())
          .filter(Boolean)
          .join(' ');
      }

      this.currentInterim = sessionInterim;
      if (sessionFinal || sessionInterim) {
        this.hasSpokenInSession = true;
        this.resetSilenceTimer();
        // Emit live combined transcript with isFinal=false so callers NEVER auto-stop on short pauses
        this.activeOptions?.onResult(this.getCombinedTranscript(), false);
      }
    };

    this.recognition.onerror = (err: any) => {
      const errorCode = err?.error || '';
      if (errorCode === 'aborted') {
        return;
      }

      // On 'no-speech', keep listening seamlessly if user has not stopped
      if (errorCode === 'no-speech' && this.shouldKeepListening) {
        return;
      }

      if (errorCode === 'not-allowed' || errorCode === 'service-not-allowed') {
        this.shouldKeepListening = false;
        this.isListening = false;
        this.clearTimers();
        this.activeOptions?.onError?.(
          'Microphone permission was denied. Please allow microphone access in your browser settings.'
        );
        return;
      }

      if (errorCode === 'audio-capture') {
        this.shouldKeepListening = false;
        this.isListening = false;
        this.clearTimers();
        this.activeOptions?.onError?.(
          'No microphone was detected. Please check your microphone connection and try again.'
        );
        return;
      }

      if (this.shouldKeepListening && (errorCode === 'network' || errorCode === 'bad-grammar')) {
        // Transient error: preserve transcript and let onend restart if active
        return;
      }

      this.shouldKeepListening = false;
      this.isListening = false;
      this.clearTimers();
      this.activeOptions?.onError?.(`Microphone error (${errorCode || 'unknown'}). Please try again.`);
    };

    this.recognition.onend = () => {
      this.isListening = false;

      // Flush any trailing interim text into accumulatedTranscript before potential restart
      if (this.currentInterim) {
        this.accumulatedTranscript = this.getCombinedTranscript();
        this.currentInterim = '';
      }

      // If user did NOT request stop and silence confirmation did NOT pause, restart seamlessly!
      if (this.shouldKeepListening && this.recognition) {
        this.restartTimer = setTimeout(() => {
          if (!this.shouldKeepListening || !this.recognition) return;
          try {
            this.recognition.start();
            this.isListening = true;
          } catch {
            // Re-init if browser invalidated the instance
            try {
              this.initRecognitionInstance();
              if (this.recognition && this.activeOptions) {
                this.recognition.lang = this.activeOptions.lang || 'en-IN';
                this.bindHandlers();
                this.recognition.start();
                this.isListening = true;
              }
            } catch {
              this.shouldKeepListening = false;
              this.isListening = false;
              this.clearTimers();
              this.activeOptions?.onEnd?.(this.getCombinedTranscript());
            }
          }
        }, 120);
        return;
      }

      this.clearTimers();
    };
  }

  public startListening(options: RecognitionOptions): boolean {
    if (!this.recognition) {
      this.initRecognitionInstance();
    }
    if (!this.recognition) {
      options.onError?.('Speech recognition is not supported in this browser. Please use Chrome or Edge.');
      return false;
    }

    // Cleanly stop any prior session without firing stale callbacks
    this.shouldKeepListening = false;
    this.clearTimers();
    if (this.isListening) {
      try {
        this.recognition.abort();
      } catch {
        // ignore
      }
      this.isListening = false;
    }

    this.activeOptions = options;
    this.accumulatedTranscript = (options.initialTranscript || '').trim();
    this.currentInterim = '';
    this.hasSpokenInSession = Boolean(this.accumulatedTranscript);
    this.shouldKeepListening = true;

    this.recognition.lang = options.lang || 'en-IN';
    this.recognition.continuous = true;
    this.recognition.interimResults = true;
    this.bindHandlers();

    try {
      this.recognition.start();
      this.isListening = true;
      this.resetSilenceTimer();
      return true;
    } catch (e) {
      console.warn('Failed to start recognition:', e);
      this.shouldKeepListening = false;
      this.isListening = false;
      this.clearTimers();
      options.onError?.('Could not start microphone. Please try again.');
      return false;
    }
  }

  public stopListening(): string {
    this.shouldKeepListening = false;
    this.clearTimers();
    const finalText = this.getCombinedTranscript();
    this.accumulatedTranscript = finalText;
    this.currentInterim = '';

    if (this.recognition && this.isListening) {
      try {
        this.recognition.stop();
      } catch {
        // ignore
      }
    }
    this.isListening = false;
    this.activeOptions?.onEnd?.(finalText);
    return finalText;
  }

  public getAccumulatedTranscript(): string {
    return this.getCombinedTranscript();
  }

  public getIsListening(): boolean {
    return this.isListening || this.shouldKeepListening;
  }
}

export const speechRecognitionService = new SpeechRecognitionService();

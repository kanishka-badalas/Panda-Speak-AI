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

    const targetIsHindi = languageMode === 'hindi';
    const isNeural = (name: string) => /\b(natural|online|neural)\b/i.test(name);
    const isLegacyRobotic = (name: string) =>
      !isNeural(name) && /\b(david|zira|mark|hemant|kalpana|heera|ravi)\b/i.test(name);

    let bestVoice: SpeechSynthesisVoice | null = null;
    let bestScore = -Infinity;

    for (const voice of all) {
      const name = voice.name || '';
      const lang = (voice.lang || '').toLowerCase().replace('_', '-');
      let score = 0;

      // 1. Strongly prefer Neural / Online / Google voices over legacy robotic desktop voices
      if (isNeural(name)) score += 120;
      else if (/\bgoogle\b/i.test(name)) score += 80;
      if (isLegacyRobotic(name)) score -= 60;

      // 2. Language & locale matching
      if (targetIsHindi) {
        if (lang === 'hi-in' || lang.startsWith('hi')) score += 90;
        else if (lang === 'en-in') score += 35;
        else score -= 40;
      } else {
        if (lang === 'en-in') score += 85;
        else if (lang.startsWith('en')) score += 45;
        else if (lang.startsWith('hi') && languageMode === 'hinglish') score += 20;
        else score -= 40;
      }

      // 3. Preferred warm Indian voices (especially Swara, Neerja, Prabhat, Madhur)
      if (/\b(swara|neerja|prabhat|madhur|ananya|kavya)\b/i.test(name)) {
        score += 35;
      }

      if (score > bestScore) {
        bestScore = score;
        bestVoice = voice;
      }
    }

    return bestVoice || all[0] || null;
  }

  public speak(text: string, options: VoiceOptions = {}): () => void {
    if (this.isMuted || !this.synth) {
      options.onEnd?.();
      return () => {};
    }

    this.stop();

    const cleanSpeech = text
      .replace(/[\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}]/gu, '')
      .replace(/[*_#`~\[\]]/g, '')
      .replace(/https?:\/\/\S+/g, '')
      .replace(/[—–]/g, ', ')
      .replace(/\n{2,}/g, '. ')
      .replace(/\n/g, ' ')
      .replace(/Subject:\s*/gi, 'Subject line: ')
      .replace(/\s+/g, ' ')
      .trim();

    if (!cleanSpeech) {
      options.onEnd?.();
      return () => {};
    }

    const speechText = cleanSpeech.length > 420 ? cleanSpeech.slice(0, 420) + '...' : cleanSpeech;
    const hasDevanagari = /[\u0900-\u097F]/.test(speechText);
    const effectiveMode = hasDevanagari ? 'hindi' : options.languageMode || 'hinglish';

    const utterance = new SpeechSynthesisUtterance(speechText);
    this.currentUtterance = utterance;

    const voice = this.findBestVoice(effectiveMode);
    if (voice) {
      utterance.voice = voice;
      utterance.lang = voice.lang;
    } else {
      utterance.lang = effectiveMode === 'hindi' ? 'hi-IN' : 'en-IN';
    }

    // Natural conversational cadence (avoid stretched/pitched-up robotic sound)
    utterance.rate = options.rate ?? 1.0;
    utterance.pitch = options.pitch ?? 1.0;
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

export interface AudioFluencyMetrics {
  pauseCount: number;
  maxPauseMs: number;
  activeSpeechRatio: number;
  articulationClarity: number;
  wordConfidences: Record<string, number>;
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
  private confidenceSamples: number[] = [];
  private wordConfidences: Record<string, number> = {};
  private noiseCancelStream: MediaStream | null = null;
  private noiseSuppressionActive: boolean = false;
  private audioCtx: AudioContext | null = null;
  private audioSamplerTimer: ReturnType<typeof setInterval> | null = null;
  private speechStartedAudio: boolean = false;
  private totalAudioFrames: number = 0;
  private voicedAudioFrames: number = 0;
  private silentStreakMs: number = 0;
  private pauseCount: number = 0;
  private maxPauseMs: number = 0;
  private rmsSamples: number[] = [];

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

  private async enableNoiseCancellation(): Promise<void> {
    if (typeof navigator === 'undefined' || !navigator.mediaDevices?.getUserMedia) return;
    if (this.noiseCancelStream) {
      this.noiseSuppressionActive = true;
      return;
    }
    try {
      this.noiseCancelStream = await navigator.mediaDevices.getUserMedia({
        audio: {
          echoCancellation: true,
          noiseSuppression: true,
          autoGainControl: true,
        },
      });
      this.noiseSuppressionActive = true;
      this.startAudioMonitor(this.noiseCancelStream);
    } catch {
      // Non-fatal: SpeechRecognition may still run if user grants mic directly
      this.noiseSuppressionActive = false;
    }
  }

  private startAudioMonitor(stream: MediaStream): void {
    this.stopAudioMonitor();
    if (typeof window === 'undefined') return;
    const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return;

    try {
      const ctx = new AudioCtx();
      this.audioCtx = ctx;
      const source = ctx.createMediaStreamSource(stream);
      const analyser = ctx.createAnalyser();
      analyser.fftSize = 512;
      source.connect(analyser);
      const data = new Uint8Array(analyser.fftSize);

      this.audioSamplerTimer = setInterval(() => {
        analyser.getByteTimeDomainData(data);
        let sumSq = 0;
        for (let i = 0; i < data.length; i++) {
          const norm = (data[i] - 128) / 128;
          sumSq += norm * norm;
        }
        const rms = Math.sqrt(sumSq / data.length);
        const isVoiced = rms > 0.018;

        if (isVoiced) {
          if (!this.speechStartedAudio) {
            this.speechStartedAudio = true;
          } else if (this.silentStreakMs >= 320) {
            this.pauseCount += 1;
            this.maxPauseMs = Math.max(this.maxPauseMs, this.silentStreakMs);
          }
          this.silentStreakMs = 0;
          this.voicedAudioFrames += 1;
          this.totalAudioFrames += 1;
          this.rmsSamples.push(rms);
        } else if (this.speechStartedAudio) {
          this.silentStreakMs += 80;
          this.totalAudioFrames += 1;
        }
      }, 80);
    } catch {
      // Non-fatal if AudioContext cannot start
    }
  }

  private stopAudioMonitor(): void {
    if (this.audioSamplerTimer) {
      clearInterval(this.audioSamplerTimer);
      this.audioSamplerTimer = null;
    }
    if (this.audioCtx) {
      this.audioCtx.close().catch(() => {});
      this.audioCtx = null;
    }
  }

  private stopNoiseCancellationStream(): void {
    this.stopAudioMonitor();
    if (this.noiseCancelStream) {
      this.noiseCancelStream.getTracks().forEach((t) => t.stop());
      this.noiseCancelStream = null;
    }
    this.noiseSuppressionActive = false;
  }

  public isNoiseSuppressionActive(): boolean {
    return this.noiseSuppressionActive;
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
    this.stopNoiseCancellationStream();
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
      // Ignore any trailing async events after stopListening() or pauseForConfirmation()
      if (!this.shouldKeepListening) return;

      let sessionFinal = '';
      let sessionInterim = '';

      for (let i = event.resultIndex; i < event.results.length; ++i) {
        const resultItem = event.results[i];
        const best = Array.from({ length: resultItem.length }, (_, k) => resultItem[k])
          .sort((a: any, b: any) => (b.confidence || 0) - (a.confidence || 0))[0];
        const text = (best?.transcript || resultItem[0]?.transcript || '').trim();

        if (!text) continue;
        const conf = typeof best?.confidence === 'number' ? best.confidence : 0;
        // Ignore ultra-low-confidence background noise bursts on single short noise words
        if (resultItem.isFinal && conf > 0 && conf < 0.38 && text.split(/\s+/).length <= 1 && text.length <= 3) {
          continue;
        }
        if (conf > 0) {
          this.confidenceSamples.push(conf);
          if (resultItem.isFinal) {
            const confPct = Math.round(conf * 100);
            const segWords = text
              .toLowerCase()
              .replace(/[^a-z0-9'\s]/g, '')
              .split(/\s+/)
              .filter(Boolean);
            segWords.forEach((w) => {
              const prev = this.wordConfidences[w];
              this.wordConfidences[w] = prev === undefined ? confPct : Math.min(prev, confPct);
            });
          }
        }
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
    this.confidenceSamples = [];
    this.shouldKeepListening = true;

    this.recognition.lang = options.lang || 'en-IN';
    this.recognition.continuous = true;
    this.recognition.interimResults = true;
    this.bindHandlers();

    // Activate WebRTC hardware/software noise cancellation + echo cancellation in background
    void this.enableNoiseCancellation();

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
    this.stopNoiseCancellationStream();
    const finalText = this.getCombinedTranscript();
    this.accumulatedTranscript = finalText;
    this.currentInterim = '';

    if (this.recognition && this.isListening) {
      try {
        this.recognition.abort();
      } catch {
        // ignore
      }
    }
    this.isListening = false;
    this.activeOptions?.onEnd?.(finalText);
    return finalText;
  }

  public clearTranscript() {
    this.accumulatedTranscript = '';
    this.currentInterim = '';
    this.hasSpokenInSession = false;
    this.confidenceSamples = [];
    this.wordConfidences = {};
    this.speechStartedAudio = false;
    this.totalAudioFrames = 0;
    this.voicedAudioFrames = 0;
    this.silentStreakMs = 0;
    this.pauseCount = 0;
    this.maxPauseMs = 0;
    this.rmsSamples = [];
  }

  public getAudioMetrics(): AudioFluencyMetrics | null {
    const hasAudio = this.totalAudioFrames >= 3 && this.rmsSamples.length > 0;
    const hasWordConf = Object.keys(this.wordConfidences).length > 0;
    if (!hasAudio && !hasWordConf) return null;

    const activeSpeechRatio = hasAudio
      ? Math.min(1, this.voicedAudioFrames / Math.max(1, this.totalAudioFrames))
      : 0.75;

    let articulationClarity = 78;
    if (this.rmsSamples.length > 0) {
      const avgRms = this.rmsSamples.reduce((a, b) => a + b, 0) / this.rmsSamples.length;
      const variance =
        this.rmsSamples.reduce((acc, v) => acc + Math.pow(v - avgRms, 2), 0) / this.rmsSamples.length;
      const stdDev = Math.sqrt(variance);
      // Clear, well-projected articulation has healthy RMS (0.04-0.20) & dynamic consonant/vowel contrast
      const volumeScore = Math.min(1, avgRms / 0.085) * 65;
      const contrastScore = Math.min(1, stdDev / 0.035) * 35;
      articulationClarity = Math.max(30, Math.min(98, Math.round(volumeScore + contrastScore)));
    }

    return {
      pauseCount: this.pauseCount,
      maxPauseMs: this.maxPauseMs,
      activeSpeechRatio: Number(activeSpeechRatio.toFixed(2)),
      articulationClarity,
      wordConfidences: { ...this.wordConfidences },
    };
  }

  public getAccumulatedTranscript(): string {
    return this.getCombinedTranscript();
  }

  public getLastConfidence(): number | null {
    if (this.confidenceSamples.length === 0) return null;
    const avg = this.confidenceSamples.reduce((a, b) => a + b, 0) / this.confidenceSamples.length;
    return Math.round(avg * 100);
  }

  public getIsListening(): boolean {
    return this.isListening || this.shouldKeepListening;
  }
}

export const speechRecognitionService = new SpeechRecognitionService();

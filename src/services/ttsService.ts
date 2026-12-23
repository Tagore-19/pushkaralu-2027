import { SafetyTtsLanguage } from '../types';

export interface TtsSpeakOptions {
  speed?: number; // e.g. 0.82 for elderly clarity, 1.0 for normal
  voiceName?: string;
  onStart?: () => void;
  onEnd?: () => void;
  onError?: (error: any) => void;
}

class TtsService {
  private currentAudio: HTMLAudioElement | null = null;
  private isBrowserSpeaking: boolean = false;

  /**
   * Stop any ongoing speech playback (both HTML5 Audio and Web Speech API)
   */
  public stop(): void {
    if (this.currentAudio) {
      try {
        this.currentAudio.pause();
        this.currentAudio.currentTime = 0;
      } catch (e) {
        // ignore
      }
      this.currentAudio = null;
    }

    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      try {
        window.speechSynthesis.cancel();
      } catch (e) {
        // ignore
      }
    }
    this.isBrowserSpeaking = false;
  }

  /**
   * Speaks text using Gemini 3.8 Flash Lite TTS with automatic fallback to browser Web Speech API
   */
  public async speak(
    text: string,
    language: SafetyTtsLanguage = 'te',
    options: TtsSpeakOptions = {}
  ): Promise<'server_gemini' | 'browser_speech'> {
    this.stop();

    const speed = options.speed ?? 0.82; // Default slow and soothing for elderly

    // 1. Try server Gemini TTS first
    try {
      const response = await fetch('/api/tts/speak', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          text,
          language,
          voiceName: options.voiceName || 'Kore',
        }),
      });

      if (response.ok) {
        const data = await response.json();
        if (data.audioBase64) {
          return new Promise<'server_gemini' | 'browser_speech'>((resolve, reject) => {
            try {
              const audio = new Audio(`data:audio/wav;base64,${data.audioBase64}`);
              audio.playbackRate = speed;
              this.currentAudio = audio;

              audio.onplay = () => {
                options.onStart?.();
              };

              audio.onended = () => {
                this.currentAudio = null;
                options.onEnd?.();
                resolve('server_gemini');
              };

              audio.onerror = (e) => {
                console.warn('Audio playback error, falling back to Web Speech API', e);
                this.currentAudio = null;
                this.speakViaWebSpeech(text, language, options).then(resolve).catch(reject);
              };

              audio.play().catch((playErr) => {
                console.warn('Audio play() blocked, trying Web Speech API:', playErr);
                this.speakViaWebSpeech(text, language, options).then(resolve).catch(reject);
              });
            } catch (err) {
              console.warn('Audio element error, trying Web Speech API:', err);
              this.speakViaWebSpeech(text, language, options).then(resolve).catch(reject);
            }
          });
        }
      }
    } catch (serverErr) {
      console.warn('Server TTS fetch failed, switching to native Web Speech API:', serverErr);
    }

    // 2. High-reliability fallback to browser Web Speech API
    return this.speakViaWebSpeech(text, language, options);
  }

  /**
   * Native device synthesis using Web Speech API (offline & instant)
   */
  private speakViaWebSpeech(
    text: string,
    language: SafetyTtsLanguage,
    options: TtsSpeakOptions
  ): Promise<'browser_speech'> {
    return new Promise<'browser_speech'>((resolve, reject) => {
      if (typeof window === 'undefined' || !('speechSynthesis' in window)) {
        const error = new Error('Speech synthesis is not supported on this device/browser');
        options.onError?.(error);
        return reject(error);
      }

      try {
        window.speechSynthesis.cancel();

        const utterance = new SpeechSynthesisUtterance(text);
        const langMap: Record<SafetyTtsLanguage, string> = {
          te: 'te-IN',
          hi: 'hi-IN',
          mr: 'mr-IN',
          en: 'en-IN',
        };

        const targetLocale = langMap[language] || 'te-IN';
        utterance.lang = targetLocale;
        utterance.rate = options.speed ?? 0.82; // Slower rate for clear comprehension by elderly
        utterance.pitch = 1.0;
        utterance.volume = 1.0;

        // Try to match best voice
        const voices = window.speechSynthesis.getVoices();
        const matchingVoice = voices.find(
          (v) => v.lang.toLowerCase() === targetLocale.toLowerCase() || v.lang.startsWith(language)
        );
        if (matchingVoice) {
          utterance.voice = matchingVoice;
        }

        utterance.onstart = () => {
          this.isBrowserSpeaking = true;
          options.onStart?.();
        };

        utterance.onend = () => {
          this.isBrowserSpeaking = false;
          options.onEnd?.();
          resolve('browser_speech');
        };

        utterance.onerror = (e) => {
          this.isBrowserSpeaking = false;
          options.onError?.(e);
          resolve('browser_speech');
        };

        window.speechSynthesis.speak(utterance);
      } catch (err) {
        options.onError?.(err);
        reject(err);
      }
    });
  }
}

export const ttsService = new TtsService();

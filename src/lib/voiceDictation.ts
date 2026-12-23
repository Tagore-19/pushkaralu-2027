import { Language } from '../types';

export interface SpeechRecognitionAlternativeLike {
  transcript: string;
  confidence: number;
}

export interface SpeechRecognitionResultLike {
  isFinal: boolean;
  length: number;
  [index: number]: SpeechRecognitionAlternativeLike;
}

export interface SpeechRecognitionResultListLike {
  length: number;
  [index: number]: SpeechRecognitionResultLike;
}

export interface SpeechRecognitionEventLike {
  resultIndex: number;
  results: SpeechRecognitionResultListLike;
}

export interface SpeechRecognitionErrorEventLike {
  error: string;
  message?: string;
}

export interface SpeechRecognitionInstance {
  continuous: boolean;
  interimResults: boolean;
  lang: string;
  onresult: ((ev: SpeechRecognitionEventLike) => void) | null;
  onerror: ((ev: SpeechRecognitionErrorEventLike) => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
  abort: () => void;
}

type SpeechRecognitionCtor = new () => SpeechRecognitionInstance;

export function getSpeechRecognitionCtor(): SpeechRecognitionCtor | null {
  if (typeof window === 'undefined') return null;
  const win = window as unknown as {
    SpeechRecognition?: SpeechRecognitionCtor;
    webkitSpeechRecognition?: SpeechRecognitionCtor;
  };
  return win.SpeechRecognition || win.webkitSpeechRecognition || null;
}

export function getSpeechLocaleForLanguage(language: Language): string {
  switch (language) {
    case 'te':
      return 'te-IN';
    case 'hi':
      return 'hi-IN';
    case 'mr':
      return 'mr-IN';
    default:
      return 'en-IN';
  }
}

export function mergeTranscriptText(existingText: string, dictatedText: string): string {
  const base = existingText.trim();
  const addition = dictatedText.trim();
  if (!addition) return base;
  if (!base) return addition;
  const separator = /[.!?।\n]$/.test(base) ? ' ' : '. ';
  return `${base}${separator}${addition}`;
}

export function blobToDataUrl(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result || ''));
    reader.onerror = () => reject(new Error('Failed to encode audio clip.'));
    reader.readAsDataURL(blob);
  });
}

export async function transcribeAudioWithServer(params: {
  audioDataUrl: string;
  mimeType?: string;
  language: Language;
  ritualTitle?: string;
}): Promise<{ transcript: string; model: string }> {
  const response = await fetch('/api/audio/transcribe', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      audioDataUrl: params.audioDataUrl,
      mimeType: params.mimeType,
      language: params.language,
      ritualTitle: params.ritualTitle || '',
    }),
  });

  const data = await response.json().catch(() => ({}));
  if (!response.ok) {
    throw new Error(
      data?.error || `Voice transcription failed (HTTP ${response.status}).`
    );
  }

  return {
    transcript: typeof data?.transcript === 'string' ? data.transcript.trim() : '',
    model: typeof data?.model === 'string' ? data.model : 'gemini-3.5-transcribe',
  };
}

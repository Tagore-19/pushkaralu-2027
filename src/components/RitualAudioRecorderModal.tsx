import React, { useState, useEffect, useRef } from 'react';
import {
  Mic,
  Square,
  RotateCcw,
  Check,
  X,
  Upload,
  AlertTriangle,
  Volume2,
  Loader2,
  FileText,
} from 'lucide-react';
import { Language } from '../types';
import { RitualAudioReflection } from '../lib/dailyRituals';
import { transcribeAudioWithServer } from '../lib/voiceDictation';

interface RitualAudioRecorderModalProps {
  isOpen: boolean;
  ritualTitle: string;
  ghatName?: string;
  language?: Language;
  isOnline?: boolean;
  existingAudio?: RitualAudioReflection | null;
  onClose: () => void;
  onSaveAudio: (audio: RitualAudioReflection, transcript?: string) => void;
}

const MAX_DURATION_SECONDS = 60;
const MAX_UPLOAD_BYTES = 1.5 * 1024 * 1024; // 1.5 MB cap for localStorage + IndexedDB sync safety

export function formatAudioDuration(seconds: number): string {
  const safe = Math.max(0, Math.round(seconds));
  const mins = Math.floor(safe / 60);
  const secs = safe % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

export const RitualAudioRecorderModal: React.FC<RitualAudioRecorderModalProps> = ({
  isOpen,
  ritualTitle,
  ghatName,
  language = 'en',
  isOnline = true,
  existingAudio,
  onClose,
  onSaveAudio,
}) => {
  const [isRecording, setIsRecording] = useState(false);
  const [elapsedSeconds, setElapsedSeconds] = useState(0);
  const [recorderError, setRecorderError] = useState<string | null>(null);
  const [draftAudio, setDraftAudio] = useState<RitualAudioReflection | null>(null);
  const [autoTranscribe, setAutoTranscribe] = useState(true);
  const [isTranscribing, setIsTranscribing] = useState(false);

  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const chunksRef = useRef<Blob[]>([]);
  const timerRef = useRef<number | null>(null);
  const elapsedRef = useRef(0);
  const audioCtxRef = useRef<AudioContext | null>(null);
  const animFrameRef = useRef<number | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const stopVisualizer = () => {
    if (animFrameRef.current !== null) {
      cancelAnimationFrame(animFrameRef.current);
      animFrameRef.current = null;
    }
    if (audioCtxRef.current) {
      audioCtxRef.current.close().catch(() => {});
      audioCtxRef.current = null;
    }
  };

  const stopTracks = () => {
    if (timerRef.current !== null) {
      window.clearInterval(timerRef.current);
      timerRef.current = null;
    }
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((track) => track.stop());
      streamRef.current = null;
    }
    stopVisualizer();
  };

  const drawIdleCanvas = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    const { width, height } = canvas;
    ctx.clearRect(0, 0, width, height);
    ctx.fillStyle = '#0f172a';
    ctx.fillRect(0, 0, width, height);
    const bars = 32;
    const gap = 4;
    const barW = Math.max(3, Math.floor((width - gap * (bars + 1)) / bars));
    ctx.fillStyle = '#334155';
    for (let i = 0; i < bars; i++) {
      const barH = 8;
      const x = gap + i * (barW + gap);
      const y = (height - barH) / 2;
      ctx.fillRect(x, y, barW, barH);
    }
  };

  useEffect(() => {
    if (!isOpen) {
      if (mediaRecorderRef.current && mediaRecorderRef.current.state !== 'inactive') {
        try {
          mediaRecorderRef.current.stop();
        } catch {}
      }
      mediaRecorderRef.current = null;
      stopTracks();
      setIsRecording(false);
      setElapsedSeconds(0);
      return;
    }

    setRecorderError(null);
    setDraftAudio(existingAudio || null);
    setIsRecording(false);
    setIsTranscribing(false);
    setAutoTranscribe(isOnline);
    setElapsedSeconds(0);
    elapsedRef.current = 0;

    window.setTimeout(() => drawIdleCanvas(), 30);

    return () => {
      if (mediaRecorderRef.current && mediaRecorderRef.current.state !== 'inactive') {
        try {
          mediaRecorderRef.current.stop();
        } catch {}
      }
      mediaRecorderRef.current = null;
      stopTracks();
    };
  }, [isOpen, existingAudio]);

  const stopRecording = () => {
    if (mediaRecorderRef.current && mediaRecorderRef.current.state !== 'inactive') {
      try {
        mediaRecorderRef.current.stop();
      } catch {}
    }
    setIsRecording(false);
    if (timerRef.current !== null) {
      window.clearInterval(timerRef.current);
      timerRef.current = null;
    }
  };

  const startRecording = async () => {
    setRecorderError(null);
    setDraftAudio(null);

    if (
      typeof navigator === 'undefined' ||
      !navigator.mediaDevices ||
      !navigator.mediaDevices.getUserMedia ||
      typeof MediaRecorder === 'undefined'
    ) {
      setRecorderError(
        'Microphone recording is unavailable in this browser. Use "Upload Audio Clip" below to attach a short voice reflection.'
      );
      return;
    }

    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      streamRef.current = stream;
      chunksRef.current = [];

      // Choose compact supported audio mime type for efficient localStorage & IndexedDB persistence
      const candidateTypes = [
        'audio/webm;codecs=opus',
        'audio/webm',
        'audio/mp4',
        'audio/ogg;codecs=opus',
      ];
      const mimeType =
        candidateTypes.find((type) => MediaRecorder.isTypeSupported(type)) || '';

      const recorder = mimeType
        ? new MediaRecorder(stream, { mimeType, audioBitsPerSecond: 24000 })
        : new MediaRecorder(stream, { audioBitsPerSecond: 24000 });
      mediaRecorderRef.current = recorder;

      recorder.ondataavailable = (ev) => {
        if (ev.data && ev.data.size > 0) {
          chunksRef.current.push(ev.data);
        }
      };

      recorder.onstop = () => {
        const finalType = recorder.mimeType || mimeType || 'audio/webm';
        const blob = new Blob(chunksRef.current, { type: finalType });
        const recordedDuration = Math.max(1, elapsedRef.current);
        stopTracks();

        if (blob.size === 0) {
          setRecorderError('No audio signal was captured. Please try speaking closer to the microphone.');
          return;
        }
        if (blob.size > MAX_UPLOAD_BYTES) {
          setRecorderError('Recorded clip exceeded compact offline storage budget. Please record a shorter reflection (<60s).');
          return;
        }

        const reader = new FileReader();
        reader.onload = () => {
          const dataUrl = String(reader.result || '');
          if (!dataUrl) return;
          setDraftAudio({
            dataUrl,
            durationSeconds: recordedDuration,
            recordedAt: new Date().toLocaleTimeString([], {
              hour: '2-digit',
              minute: '2-digit',
            }),
            mimeType: finalType,
          });
        };
        reader.readAsDataURL(blob);
      };

      // Live level bar visualizer via Web Audio API
      try {
        const AudioContextCtor =
          window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
        if (AudioContextCtor) {
          const audioCtx = new AudioContextCtor();
          audioCtxRef.current = audioCtx;
          const source = audioCtx.createMediaStreamSource(stream);
          const analyser = audioCtx.createAnalyser();
          analyser.fftSize = 64;
          source.connect(analyser);
          const bufferLen = analyser.frequencyBinCount;
          const dataArray = new Uint8Array(bufferLen);

          const renderLoop = () => {
            const canvas = canvasRef.current;
            if (!canvas) return;
            const ctx = canvas.getContext('2d');
            if (!ctx) return;
            analyser.getByteFrequencyData(dataArray);
            const { width, height } = canvas;
            ctx.fillStyle = '#0f172a';
            ctx.fillRect(0, 0, width, height);

            const bars = 28;
            const gap = 4;
            const barW = Math.max(4, Math.floor((width - gap * (bars + 1)) / bars));
            for (let i = 0; i < bars; i++) {
              const sample = dataArray[i % bufferLen] || 0;
              const barH = Math.max(6, Math.round((sample / 255) * (height - 16)));
              const x = gap + i * (barW + gap);
              const y = (height - barH) / 2;
              ctx.fillStyle = sample > 140 ? '#ea580c' : '#2563eb';
              ctx.fillRect(x, y, barW, barH);
            }
            animFrameRef.current = requestAnimationFrame(renderLoop);
          };
          animFrameRef.current = requestAnimationFrame(renderLoop);
        }
      } catch {
        drawIdleCanvas();
      }

      elapsedRef.current = 0;
      setElapsedSeconds(0);
      setIsRecording(true);
      recorder.start(250);

      timerRef.current = window.setInterval(() => {
        elapsedRef.current += 1;
        setElapsedSeconds(elapsedRef.current);
        if (elapsedRef.current >= MAX_DURATION_SECONDS) {
          stopRecording();
        }
      }, 1000);
    } catch (err: unknown) {
      stopTracks();
      const errName = (err as { name?: string })?.name;
      if (errName === 'NotAllowedError' || errName === 'PermissionDeniedError') {
        setRecorderError(
          'Microphone permission denied. Enable microphone access in browser settings or use "Upload Audio Clip".'
        );
      } else if (errName === 'NotFoundError' || errName === 'DevicesNotFoundError') {
        setRecorderError(
          'No microphone hardware detected on this device. Use "Upload Audio Clip" below.'
        );
      } else {
        setRecorderError(
          'Unable to start microphone recording. You can upload a short voice memo below instead.'
        );
      }
    }
  };

  const handleUploadAudioFallback = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;

    if (file.size > MAX_UPLOAD_BYTES) {
      setRecorderError(
        'Selected audio file exceeds 1.5 MB limit. Please choose a shorter audio reflection (<60s).'
      );
      return;
    }

    setRecorderError(null);
    const reader = new FileReader();
    reader.onload = () => {
      const dataUrl = String(reader.result || '');
      if (!dataUrl) return;
      const tempAudio = new Audio(dataUrl);
      tempAudio.onloadedmetadata = () => {
        const durationSec = Number.isFinite(tempAudio.duration)
          ? Math.max(1, Math.min(MAX_DURATION_SECONDS, Math.round(tempAudio.duration)))
          : 15;
        setDraftAudio({
          dataUrl,
          durationSeconds: durationSec,
          recordedAt: new Date().toLocaleTimeString([], {
            hour: '2-digit',
            minute: '2-digit',
          }),
          mimeType: file.type || 'audio/mpeg',
        });
      };
      tempAudio.onerror = () => {
        setDraftAudio({
          dataUrl,
          durationSeconds: 15,
          recordedAt: new Date().toLocaleTimeString([], {
            hour: '2-digit',
            minute: '2-digit',
          }),
          mimeType: file.type || 'audio/mpeg',
        });
      };
    };
    reader.readAsDataURL(file);
  };

  const handleConfirmSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!draftAudio || isTranscribing) return;

    if (autoTranscribe && isOnline) {
      setIsTranscribing(true);
      setRecorderError(null);
      try {
        const res = await transcribeAudioWithServer({
          audioDataUrl: draftAudio.dataUrl,
          mimeType: draftAudio.mimeType,
          language,
          ritualTitle,
        });
        onSaveAudio(draftAudio, res.transcript || undefined);
        onClose();
        return;
      } catch (err: any) {
        // Still allow saving audio even if transcription fails, or show notice cleanly
        setRecorderError(
          err?.message
            ? `${err.message} Uncheck "Transcribe to Journal Text" below to save the audio clip alone.`
            : 'Voice-to-text transcription could not complete. You can uncheck transcription to attach the audio clip alone.'
        );
        return;
      } finally {
        setIsTranscribing(false);
      }
    }

    onSaveAudio(draftAudio);
    onClose();
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto">
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl max-w-md w-full shadow-2xl overflow-hidden my-6">
        {/* Header */}
        <div className="px-5 py-4 bg-slate-50 dark:bg-slate-950 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-9 h-9 rounded-xl bg-blue-700 text-white flex items-center justify-center shrink-0">
              <Mic className="w-4 h-4" />
            </div>
            <div className="min-w-0">
              <h3 className="text-sm font-bold text-slate-900 dark:text-white truncate">
                Record Ritual Audio Reflection
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400 truncate">
                {ritualTitle}
                {ghatName ? ` · ${ghatName}` : ''}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => {
              stopRecording();
              stopTracks();
              onClose();
            }}
            aria-label="Close audio recorder modal"
            className="p-2 rounded-lg text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white hover:bg-slate-200 dark:hover:bg-slate-800 cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleConfirmSave} className="p-5 space-y-4">
          {recorderError && (
            <div className="p-3 bg-amber-50 dark:bg-amber-950/60 border border-amber-300 dark:border-amber-800 rounded-xl text-xs text-amber-900 dark:text-amber-200 flex items-start gap-2">
              <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5 text-amber-600 dark:text-amber-400" />
              <span>{recorderError}</span>
            </div>
          )}

          {/* Waveform Canvas & Timer */}
          {!draftAudio ? (
            <div className="space-y-3">
              <div className="rounded-xl overflow-hidden border border-slate-300 dark:border-slate-800 bg-slate-950 p-3 space-y-2.5">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-semibold text-slate-200 flex items-center gap-1.5">
                    <Volume2 className="w-3.5 h-3.5 text-blue-400" />
                    <span>{isRecording ? 'Recording Voice Reflection...' : 'Ready to Record (Max 60s)'}</span>
                  </span>
                  <span className="font-mono tabular-nums font-bold text-orange-400">
                    {formatAudioDuration(elapsedSeconds)} / 01:00
                  </span>
                </div>

                <canvas
                  ref={canvasRef}
                  width={360}
                  height={72}
                  className="w-full h-[72px] rounded-lg bg-slate-950 block"
                />
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2">
                {!isRecording ? (
                  <button
                    type="button"
                    onClick={startRecording}
                    className="min-h-[42px] px-4 py-2 bg-orange-600 hover:bg-orange-700 text-white rounded-xl text-xs font-bold flex items-center gap-1.5 whitespace-nowrap cursor-pointer"
                  >
                    <Mic className="w-4 h-4" />
                    <span>Start Recording</span>
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={stopRecording}
                    className="min-h-[42px] px-4 py-2 bg-red-600 hover:bg-red-700 text-white rounded-xl text-xs font-bold flex items-center gap-1.5 whitespace-nowrap cursor-pointer"
                  >
                    <Square className="w-3.5 h-3.5 fill-current" />
                    <span>Stop Recording</span>
                  </button>
                )}

                <div>
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept="audio/*"
                    onChange={handleUploadAudioFallback}
                    className="hidden"
                  />
                  <button
                    type="button"
                    disabled={isRecording}
                    onClick={() => fileInputRef.current?.click()}
                    className="min-h-[42px] px-3.5 py-2 bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 hover:border-blue-500 text-slate-800 dark:text-slate-200 rounded-xl text-xs font-semibold flex items-center gap-1.5 whitespace-nowrap cursor-pointer disabled:opacity-50"
                  >
                    <Upload className="w-3.5 h-3.5" />
                    <span>Upload Audio Clip</span>
                  </button>
                </div>
              </div>
            </div>
          ) : (
            <div className="space-y-3">
              <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 space-y-2.5">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-bold text-slate-900 dark:text-white flex items-center gap-1.5">
                    <Mic className="w-3.5 h-3.5 text-blue-600 dark:text-blue-400" />
                    <span>Recorded Voice Reflection</span>
                  </span>
                  <span className="font-mono tabular-nums text-[11px] text-slate-600 dark:text-slate-400">
                    {formatAudioDuration(draftAudio.durationSeconds)} · {draftAudio.recordedAt}
                  </span>
                </div>

                <audio
                  controls
                  src={draftAudio.dataUrl}
                  className="w-full h-10"
                />

                <label className="pt-1 flex items-start gap-2 text-[11px] text-slate-700 dark:text-slate-300 cursor-pointer select-none">
                  <input
                    type="checkbox"
                    checked={autoTranscribe}
                    onChange={(e) => setAutoTranscribe(e.target.checked)}
                    disabled={!isOnline || isTranscribing}
                    className="mt-0.5 rounded border-slate-300 text-orange-600 focus:ring-orange-500"
                  />
                  <span>
                    <strong className="text-slate-900 dark:text-white inline-flex items-center gap-1">
                      <FileText className="w-3 h-3 text-blue-600 dark:text-blue-400" />
                      <span>Transcribe to Journal Text &amp; Auto-Save to Profile</span>
                    </strong>
                    {!isOnline && (
                      <span className="block text-[10px] text-amber-700 dark:text-amber-400">
                        Offline — transcription requires internet connection; audio will still be stored locally.
                      </span>
                    )}
                  </span>
                </label>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                <button
                  type="button"
                  disabled={isTranscribing}
                  onClick={() => {
                    setDraftAudio(null);
                    setRecorderError(null);
                    setElapsedSeconds(0);
                    elapsedRef.current = 0;
                    window.setTimeout(() => drawIdleCanvas(), 30);
                  }}
                  className="min-h-[40px] px-3.5 py-2 bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-800 dark:text-slate-200 border border-slate-300 dark:border-slate-700 rounded-xl text-xs font-bold flex items-center gap-1.5 whitespace-nowrap cursor-pointer disabled:opacity-50"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  <span>Re-record</span>
                </button>

                <button
                  type="submit"
                  disabled={isTranscribing}
                  className="min-h-[40px] px-4 py-2 bg-emerald-700 hover:bg-emerald-600 text-white rounded-xl text-xs font-bold flex items-center gap-1.5 whitespace-nowrap cursor-pointer disabled:opacity-60"
                >
                  {isTranscribing ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin" />
                      <span>Transcribing &amp; Saving...</span>
                    </>
                  ) : (
                    <>
                      <Check className="w-4 h-4" />
                      <span>
                        {autoTranscribe && isOnline
                          ? 'Transcribe & Save to Profile'
                          : 'Attach Audio to Journal'}
                      </span>
                    </>
                  )}
                </button>
              </div>
            </div>
          )}
        </form>
      </div>
    </div>
  );
};

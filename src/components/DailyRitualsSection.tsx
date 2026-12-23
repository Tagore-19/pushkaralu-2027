import React, { useState, useMemo, useRef, useEffect } from 'react';
import { usePushkar } from '../context/PushkarContext';
import { getLocalizedText } from '../lib/translations';
import {
  Flame,
  Sun,
  Sunrise,
  Sunset,
  CheckCircle2,
  Circle,
  Plus,
  RotateCcw,
  Trash2,
  Clock,
  Volume2,
  CalendarCheck,
  Navigation,
  Bell,
  BellRing,
  BellOff,
  Send,
  Tag,
  Camera,
  Eye,
  Download,
  X,
  BookOpen,
  PenLine,
  FileDown,
  Mic,
  Square,
  Loader2,
  AlertTriangle,
} from 'lucide-react';
import { RitualReminder } from '../types';
import { RitualMemoryCameraModal } from './RitualMemoryCameraModal';
import {
  RitualAudioRecorderModal,
  formatAudioDuration,
} from './RitualAudioRecorderModal';
import { SpiritualMoodPicker, SpiritualMoodTag } from './SpiritualMoodPicker';
import {
  collectJournalEntriesForPdf,
  exportRitualJournalPdf,
} from '../lib/ritualJournalPdf';
import {
  DailyRitualItem,
  RitualAudioReflection,
  RitualMemoryPhoto,
  RitualReflectionMood,
  getTodayDateKey,
  getJournalKey,
} from '../lib/dailyRituals';
import {
  SpeechRecognitionInstance,
  blobToDataUrl,
  getSpeechLocaleForLanguage,
  getSpeechRecognitionCtor,
  mergeTranscriptText,
  transcribeAudioWithServer,
} from '../lib/voiceDictation';

interface DailyRitualsSectionProps {
  onNavigateTab: (tab: string) => void;
  onBookSlot: () => void;
  onOpenCalendar?: () => void;
}

function parseTimeTo24HMinutes(rawTime: string, fallbackMinutes = 360): number {
  const match = rawTime.match(/(\d{1,2}):(\d{2})\s*(AM|PM)?/i);
  if (!match) return fallbackMinutes;
  let hh = parseInt(match[1], 10);
  const mm = parseInt(match[2], 10);
  const mer = match[3]?.toUpperCase();
  if (mer === 'PM' && hh < 12) hh += 12;
  if (mer === 'AM' && hh === 12) hh = 0;
  return Math.max(0, Math.min(23 * 60 + 59, hh * 60 + mm));
}

function minutesTo24HString(totalMins: number): string {
  const clamped = ((totalMins % (24 * 60)) + 24 * 60) % (24 * 60);
  const hh = Math.floor(clamped / 60);
  const mm = clamped % 60;
  return `${String(hh).padStart(2, '0')}:${String(mm).padStart(2, '0')}`;
}

function format24HToDisplay(hhmm: string): string {
  const [hStr, mStr] = hhmm.split(':');
  const h = parseInt(hStr || '6', 10);
  const m = parseInt(mStr || '0', 10);
  const suffix = h >= 12 ? 'PM' : 'AM';
  const h12 = h % 12 === 0 ? 12 : h % 12;
  return `${String(h12).padStart(2, '0')}:${String(m).padStart(2, '0')} ${suffix}`;
}

function getSankalpaRecommendedTime(ritual: DailyRitualItem, dipSlotStartMins: number): string {
  switch (ritual.id) {
    case 'ritual-sankalpa-dawn':
      return minutesTo24HString(Math.max(4 * 60 + 30, dipSlotStartMins - 20));
    case 'ritual-pavitra-snanam':
      return minutesTo24HString(dipSlotStartMins);
    case 'ritual-surya-arghyam':
      return minutesTo24HString(Math.min(11 * 60 + 30, dipSlotStartMins + 45));
    case 'ritual-temple-darshan':
      return minutesTo24HString(Math.min(12 * 60, Math.max(9 * 60 + 30, dipSlotStartMins + 150)));
    case 'ritual-annadanam-seva':
      return '12:30';
    case 'ritual-sandhya-aarti':
      return '18:00';
    default:
      return minutesTo24HString(parseTimeTo24HMinutes(ritual.timeWindow, 16 * 60 + 30));
  }
}

export const DailyRitualsSection: React.FC<DailyRitualsSectionProps> = ({
  onNavigateTab,
  onBookSlot,
  onOpenCalendar,
}) => {
  const {
    language,
    event,
    speakSafetyAlert,
    isTtsSpeaking,
    ttsActiveAlertId,
    stopTts,
    ttsLanguage,
    notificationsEnabled,
    requestNotificationPermission,
    sendLocalPushNotification,
    ritualReminders,
    upsertRitualReminder,
    upsertBatchRitualReminders,
    removeRitualReminder,
    triggerRitualReminderNow,
    sankalpaOptions,
    activeSankalpa,
    setActiveSankalpaTagId,
    selectedRitualDateKey,
    setSelectedRitualDateKey,
    dailyRitualRecord,
    dailyRitualMetrics,
    dailyRitualStorageError,
    toggleDailyRitual,
    addCustomDailyRitual,
    removeCustomDailyRitual,
    resetDailyRitualsForSankalpa,
    saveRitualMemoryPhoto,
    deleteRitualMemoryPhoto,
    saveRitualJournalEntry,
    deleteRitualJournalEntry,
    isOnline,
  } = usePushkar();

  const todayKey = getTodayDateKey();
  const activeDateKey = selectedRitualDateKey || todayKey;
  const isViewingPastDate = activeDateKey !== todayKey;

  const [phaseFilter, setPhaseFilter] = useState<'all' | 'morning' | 'midday' | 'evening'>('all');
  const [showAddForm, setShowAddForm] = useState(false);
  const [customTitle, setCustomTitle] = useState('');
  const [customTime, setCustomTime] = useState('04:30 PM');
  const [customPhase, setCustomPhase] = useState<'morning' | 'midday' | 'evening'>('evening');

  const dipSlotStartMins = useMemo(
    () => parseTimeTo24HMinutes(activeSankalpa?.slot || '06:00 AM', 360),
    [activeSankalpa?.slot]
  );

  const [editingReminderId, setEditingReminderId] = useState<string | null>(null);
  const [draftReminderTime, setDraftReminderTime] = useState('06:00');
  const [draftLeadMins, setDraftLeadMins] = useState<number>(15);
  const [reminderFeedback, setReminderFeedback] = useState<string | null>(null);
  const [isRequestingPerm, setIsRequestingPerm] = useState(false);

  // Digital Memory Camera & Lightbox States
  const [cameraTargetRitual, setCameraTargetRitual] = useState<{
    id: string;
    title: string;
    mode: 'memory' | 'journal';
  } | null>(null);
  const [lightboxMemory, setLightboxMemory] = useState<{
    ritualTitle: string;
    photo: RitualMemoryPhoto;
  } | null>(null);

  // Ritual Journal States
  const [editingJournalRitualId, setEditingJournalRitualId] = useState<string | null>(null);
  const [draftJournalText, setDraftJournalText] = useState('');
  const [draftJournalMood, setDraftJournalMood] = useState<RitualReflectionMood>('Peaceful');
  const [draftJournalPhoto, setDraftJournalPhoto] = useState<RitualMemoryPhoto | null>(null);
  const [draftJournalAudio, setDraftJournalAudio] = useState<RitualAudioReflection | null>(null);
  const [audioTargetRitual, setAudioTargetRitual] = useState<{
    id: string;
    title: string;
  } | null>(null);
  const [isExportingPdf, setIsExportingPdf] = useState(false);
  const [journalPdfNotice, setJournalPdfNotice] = useState<{
    tone: 'success' | 'error';
    text: string;
  } | null>(null);

  // Voice-to-Text Dictation State inside Ritual Journal Form
  const [dictatingRitualId, setDictatingRitualId] = useState<string | null>(null);
  const [dictationSeconds, setDictationSeconds] = useState(0);
  const [isTranscribingVoice, setIsTranscribingVoice] = useState(false);
  const [liveInterimText, setLiveInterimText] = useState('');
  const [dictationError, setDictationError] = useState<string | null>(null);
  const [autoSavedNotice, setAutoSavedNotice] = useState<{
    ritualId: string;
    timestamp: string;
    engine: 'gemini' | 'speech';
  } | null>(null);

  const dictationRecorderRef = useRef<MediaRecorder | null>(null);
  const dictationStreamRef = useRef<MediaStream | null>(null);
  const dictationChunksRef = useRef<Blob[]>([]);
  const dictationTimerRef = useRef<number | null>(null);
  const dictationSecondsRef = useRef(0);
  const dictationRecognitionRef = useRef<SpeechRecognitionInstance | null>(null);
  const dictationSpeechFinalRef = useRef('');
  const dictationBaseTextRef = useRef('');
  const dictationTargetRef = useRef<{
    ritualId: string;
    ritualTitle: string;
    sankalpaId: string;
    ghatName: string;
  } | null>(null);

  const draftMoodRef = useRef(draftJournalMood);
  draftMoodRef.current = draftJournalMood;
  const draftPhotoRef = useRef(draftJournalPhoto);
  draftPhotoRef.current = draftJournalPhoto;
  const draftAudioRef = useRef(draftJournalAudio);
  draftAudioRef.current = draftJournalAudio;

  const stopDictationResources = () => {
    if (dictationTimerRef.current !== null) {
      window.clearInterval(dictationTimerRef.current);
      dictationTimerRef.current = null;
    }
    if (dictationRecognitionRef.current) {
      try {
        dictationRecognitionRef.current.stop();
      } catch {}
      dictationRecognitionRef.current = null;
    }
    if (dictationStreamRef.current) {
      dictationStreamRef.current.getTracks().forEach((t) => t.stop());
      dictationStreamRef.current = null;
    }
    dictationChunksRef.current = [];
  };

  useEffect(() => {
    return () => {
      if (dictationRecorderRef.current && dictationRecorderRef.current.state !== 'inactive') {
        try {
          dictationRecorderRef.current.stop();
        } catch {}
      }
      stopDictationResources();
    };
  }, []);

  const {
    rituals: allRituals,
    completedMap,
    completedCount,
    percentage: completionPct,
  } = dailyRitualMetrics;

  const filteredRituals = useMemo(() => {
    if (phaseFilter === 'all') return allRituals;
    return allRituals.filter((r) => r.phase === phaseFilter);
  }, [allRituals, phaseFilter]);

  const toggleRitual = (ritualId: string) => {
    toggleDailyRitual(ritualId, activeSankalpa.id);
  };

  const handleAddCustomRitual = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = customTitle.trim();
    if (!trimmed) return;
    addCustomDailyRitual({
      phase: customPhase,
      timeWindow: customTime.trim() || 'Flexible Slot',
      title: { en: trimmed, te: trimmed, hi: trimmed, mr: trimmed },
      subtitle: {
        en: 'Personal family vow added to your daily pilgrimage checklist.',
        te: 'మీ వ్యక్తిగత కుటుంబ వ్రతం / సంకల్పం రోజువారీ జాబితాలో చేర్చబడింది.',
        hi: 'आपका व्यक्तिगत पारिवारिक संकल्प दैनिक सूची में जोड़ा गया।',
        mr: 'तुमचा वैयक्तिक कौटुंबिक संकल्प दैनंदिन यादीत जोडला आहे.',
      },
      safetyTip: {
        en: 'Keep hydrated and check ghat density before stepping into queues.',
        te: 'క్యూలో చేరే ముందు ఘాట్ రద్దీని తనిఖీ చేసి తగినంత నీరు త్రాగండి.',
        hi: 'कतार में लगने से पहले घाट भीड़ देखें और पर्याप्त पानी पिएं।',
        mr: 'रांगेत जाण्यापूर्वी घाटावरील गर्दी तपासा आणि पुरेसे पाणी प्या.',
      },
      sankalpaTagId: activeSankalpa.id,
    });
    setCustomTitle('');
    setShowAddForm(false);
  };

  const handleDeleteCustom = (ritualId: string) => {
    removeCustomDailyRitual(ritualId);
  };

  const handleResetDay = () => {
    resetDailyRitualsForSankalpa(activeSankalpa.id);
  };

  const memoryCount = useMemo(
    () => Object.keys(dailyRitualRecord.memories || {}).length,
    [dailyRitualRecord.memories]
  );

  const handleSaveMemory = (ritualId: string, dataUrl: string, caption: string) => {
    saveRitualMemoryPhoto(ritualId, dataUrl, caption, activeSankalpa.ghatName);
    showTempFeedback('Digital memory photo attached to your completed ritual.');
  };

  const handleDeleteMemory = (ritualId: string) => {
    deleteRitualMemoryPhoto(ritualId);
  };

  const sankalpaJournalEntries = useMemo(() => {
    const journals = dailyRitualRecord.journals || {};
    return allRituals
      .map((ritual) => {
        const entry = journals[getJournalKey(activeSankalpa.id, ritual.id)];
        return entry ? { ritual, entry } : null;
      })
      .filter((x): x is { ritual: (typeof allRituals)[number]; entry: NonNullable<typeof x>['entry'] } => Boolean(x));
  }, [dailyRitualRecord.journals, allRituals, activeSankalpa.id]);

  const allPastJournalEntriesCount = useMemo(
    () => collectJournalEntriesForPdf(dailyRitualRecord, undefined, language).length,
    [dailyRitualRecord, language]
  );

  const sankalpaLabelsMap = useMemo(() => {
    const map: Record<string, string> = {};
    sankalpaOptions.forEach((opt) => {
      map[opt.id] = opt.label;
    });
    return map;
  }, [sankalpaOptions]);

  const autoSaveTranscriptToProfile = (
    ritualId: string,
    ritualTitle: string,
    transcriptText: string,
    engine: 'gemini' | 'speech',
    recordedDurationSecs?: number,
    recordedAudioDataUrl?: string,
    recordedMimeType?: string
  ) => {
    const cleanText = transcriptText.trim();
    if (!cleanText) return;
    const target = dictationTargetRef.current;
    const sankalpaId = target?.sankalpaId || activeSankalpa.id;
    const ghatName = target?.ghatName || activeSankalpa.ghatName;

    // Optionally retain audio if user didn't already attach a separate clip
    const nextAudio = draftAudioRef.current;
    saveRitualJournalEntry(
      ritualId,
      cleanText,
      draftMoodRef.current,
      sankalpaId,
      ghatName,
      draftPhotoRef.current,
      nextAudio
    );

    const savedTime = new Date().toLocaleTimeString([], {
      hour: '2-digit',
      minute: '2-digit',
    });
    setAutoSavedNotice({ ritualId, timestamp: savedTime, engine });
    showTempFeedback(
      `Voice reflection transcribed (${engine === 'gemini' ? 'Gemini AI' : 'Live Speech'}) & auto-saved to your profile for "${ritualTitle}".`
    );
    void recordedDurationSecs;
    void recordedAudioDataUrl;
    void recordedMimeType;
  };

  const stopVoiceDictation = () => {
    const hasMediaRecorder =
      dictationRecorderRef.current && dictationRecorderRef.current.state !== 'inactive';
    if (dictationRecognitionRef.current) {
      try {
        dictationRecognitionRef.current.stop();
      } catch {}
      dictationRecognitionRef.current = null;
    }
    if (dictationTimerRef.current !== null) {
      window.clearInterval(dictationTimerRef.current);
      dictationTimerRef.current = null;
    }

    if (hasMediaRecorder) {
      try {
        dictationRecorderRef.current!.stop();
      } catch {
        stopDictationResources();
        setDictatingRitualId(null);
      }
      setDictatingRitualId(null);
      setLiveInterimText('');
      return;
    }

    // SpeechRecognition-only session fallback
    const target = dictationTargetRef.current;
    const speechText = dictationSpeechFinalRef.current.trim();
    stopDictationResources();
    setDictatingRitualId(null);
    setLiveInterimText('');

    if (target && speechText) {
      const merged = mergeTranscriptText(dictationBaseTextRef.current, speechText);
      setDraftJournalText(merged);
      autoSaveTranscriptToProfile(target.ritualId, target.ritualTitle, merged, 'speech');
    }
  };

  const startVoiceDictation = async (ritualId: string, ritualTitle: string) => {
    if (dictatingRitualId === ritualId) {
      stopVoiceDictation();
      return;
    }
    if (dictatingRitualId) {
      stopVoiceDictation();
    }

    setDictationError(null);
    setAutoSavedNotice(null);
    setLiveInterimText('');
    dictationSpeechFinalRef.current = '';
    dictationBaseTextRef.current = draftJournalText;
    dictationTargetRef.current = {
      ritualId,
      ritualTitle,
      sankalpaId: activeSankalpa.id,
      ghatName: activeSankalpa.ghatName,
    };

    const SpeechCtor = getSpeechRecognitionCtor();
    const canMediaRecord =
      typeof navigator !== 'undefined' &&
      Boolean(navigator.mediaDevices?.getUserMedia) &&
      typeof MediaRecorder !== 'undefined';

    if (!SpeechCtor && !canMediaRecord) {
      setDictationError(
        'Voice dictation requires microphone access in a supported browser. You can still type your reflection or upload an audio clip.'
      );
      return;
    }

    let mediaStarted = false;
    if (canMediaRecord) {
      try {
        const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
        dictationStreamRef.current = stream;
        dictationChunksRef.current = [];

        const candidateTypes = [
          'audio/webm;codecs=opus',
          'audio/webm',
          'audio/mp4',
          'audio/ogg;codecs=opus',
        ];
        const mimeType = candidateTypes.find((t) => MediaRecorder.isTypeSupported(t)) || '';
        const recorder = mimeType
          ? new MediaRecorder(stream, { mimeType, audioBitsPerSecond: 24000 })
          : new MediaRecorder(stream, { audioBitsPerSecond: 24000 });
        dictationRecorderRef.current = recorder;

        recorder.ondataavailable = (ev) => {
          if (ev.data && ev.data.size > 0) {
            dictationChunksRef.current.push(ev.data);
          }
        };

        recorder.onstop = async () => {
          const finalMime = recorder.mimeType || mimeType || 'audio/webm';
          const blob = new Blob(dictationChunksRef.current, { type: finalMime });
          const capturedSecs = Math.max(1, dictationSecondsRef.current);
          const speechFinal = dictationSpeechFinalRef.current.trim();
          const target = dictationTargetRef.current;
          stopDictationResources();
          dictationRecorderRef.current = null;

          if (!target) return;

          if (blob.size > 0 && isOnline) {
            setIsTranscribingVoice(true);
            try {
              const dataUrl = await blobToDataUrl(blob);
              const res = await transcribeAudioWithServer({
                audioDataUrl: dataUrl,
                mimeType: finalMime,
                language,
                ritualTitle: target.ritualTitle,
              });
              const chosen = res.transcript || speechFinal;
              if (chosen) {
                const merged = mergeTranscriptText(dictationBaseTextRef.current, chosen);
                setDraftJournalText(merged);
                autoSaveTranscriptToProfile(
                  target.ritualId,
                  target.ritualTitle,
                  merged,
                  res.transcript ? 'gemini' : 'speech',
                  capturedSecs,
                  dataUrl,
                  finalMime
                );
              } else {
                setDictationError(
                  'No clear speech was detected in the recording. Please speak closer to the microphone and try again.'
                );
              }
              return;
            } catch (err: any) {
              if (speechFinal) {
                const merged = mergeTranscriptText(dictationBaseTextRef.current, speechFinal);
                setDraftJournalText(merged);
                autoSaveTranscriptToProfile(
                  target.ritualId,
                  target.ritualTitle,
                  merged,
                  'speech',
                  capturedSecs
                );
                return;
              }
              setDictationError(
                err?.message ||
                  'Could not transcribe voice reflection right now. You can type or retry when online.'
              );
              return;
            } finally {
              setIsTranscribingVoice(false);
            }
          } else if (speechFinal) {
            const merged = mergeTranscriptText(dictationBaseTextRef.current, speechFinal);
            setDraftJournalText(merged);
            autoSaveTranscriptToProfile(
              target.ritualId,
              target.ritualTitle,
              merged,
              'speech',
              capturedSecs
            );
          } else if (!isOnline) {
            setDictationError(
              'Offline mode: Live browser speech recognition did not capture text. Connect to the internet for Gemini voice transcription or type manually.'
            );
          }
        };

        recorder.start(250);
        mediaStarted = true;
      } catch (err: any) {
        stopDictationResources();
        const errName = err?.name;
        if (errName === 'NotAllowedError' || errName === 'PermissionDeniedError') {
          setDictationError(
            'Microphone access was denied. Allow microphone permission in your browser settings to dictate reflections.'
          );
          return;
        }
        if (!SpeechCtor) {
          setDictationError(
            'Could not access microphone for voice dictation. Check device audio permissions or type your reflection.'
          );
          return;
        }
      }
    }

    // Start parallel browser SpeechRecognition for real-time streaming preview
    if (SpeechCtor) {
      try {
        const recognition = new SpeechCtor();
        recognition.continuous = true;
        recognition.interimResults = true;
        recognition.lang = getSpeechLocaleForLanguage(language);

        recognition.onresult = (event) => {
          let finalized = '';
          let interim = '';
          for (let i = 0; i < event.results.length; i++) {
            const res = event.results[i];
            const piece = res?.[0]?.transcript || '';
            if (res.isFinal) {
              finalized += (finalized ? ' ' : '') + piece.trim();
            } else {
              interim += (interim ? ' ' : '') + piece.trim();
            }
          }
          dictationSpeechFinalRef.current = finalized.trim();
          setLiveInterimText(interim.trim());
          if (finalized.trim()) {
            setDraftJournalText(mergeTranscriptText(dictationBaseTextRef.current, finalized));
          }
        };

        recognition.onerror = (ev) => {
          if (ev.error === 'not-allowed' && !mediaStarted) {
            setDictationError(
              'Microphone permission denied. Enable microphone access to dictate your reflection.'
            );
            stopVoiceDictation();
          }
        };

        recognition.start();
        dictationRecognitionRef.current = recognition;
      } catch {
        // Non-fatal if MediaRecorder is active
        if (!mediaStarted) {
          setDictationError('Voice dictation could not start in this browser.');
          return;
        }
      }
    }

    dictationSecondsRef.current = 0;
    setDictationSeconds(0);
    setDictatingRitualId(ritualId);
    dictationTimerRef.current = window.setInterval(() => {
      dictationSecondsRef.current += 1;
      setDictationSeconds(dictationSecondsRef.current);
      if (dictationSecondsRef.current >= 60) {
        stopVoiceDictation();
      }
    }, 1000);
  };

  const openJournalEditor = (ritualId: string) => {
    if (dictatingRitualId) {
      stopVoiceDictation();
    }
    setDictationError(null);
    setAutoSavedNotice(null);
    if (editingJournalRitualId === ritualId) {
      setEditingJournalRitualId(null);
      setDraftJournalPhoto(null);
      setDraftJournalAudio(null);
      return;
    }
    const existing = dailyRitualRecord.journals?.[getJournalKey(activeSankalpa.id, ritualId)];
    setDraftJournalText(existing?.reflection || '');
    setDraftJournalMood(existing?.mood || 'Peaceful');
    setDraftJournalPhoto(existing?.photo || null);
    setDraftJournalAudio(existing?.audio || null);
    setEditingJournalRitualId(ritualId);
  };

  const handleSaveJournal = (ritualId: string, ritualTitle: string) => {
    if (dictatingRitualId === ritualId) {
      stopVoiceDictation();
    }
    if (!draftJournalText.trim() && !draftJournalPhoto && !draftJournalAudio) return;
    saveRitualJournalEntry(
      ritualId,
      draftJournalText,
      draftJournalMood,
      activeSankalpa.id,
      activeSankalpa.ghatName,
      draftJournalPhoto,
      draftJournalAudio
    );
    setEditingJournalRitualId(null);
    setDraftJournalText('');
    setDraftJournalPhoto(null);
    setDraftJournalAudio(null);
    setAutoSavedNotice(null);
    showTempFeedback(`Ritual journal reflection saved for "${ritualTitle}" & synced to profile.`);
  };

  const handleExportJournalTxt = () => {
    if (sankalpaJournalEntries.length === 0) return;
    const lines = [
      `PILGRIM RITUAL JOURNAL — ${activeDateKey}`,
      `Active Sankalpa: ${activeSankalpa.pilgrimName} (${activeSankalpa.ghatName} · ${activeSankalpa.slot})`,
      '================================================================',
      '',
      ...sankalpaJournalEntries.flatMap(({ ritual, entry }) => [
        `Ritual: ${getLocalizedText(ritual.title, language)} (${ritual.timeWindow})`,
        `Recorded: ${entry.updatedAt}${entry.mood ? ` · Mood: ${entry.mood}` : ''}${
          entry.ghatName ? ` · ${entry.ghatName}` : ''
        }`,
        `Reflection: ${
          entry.reflection ||
          (entry.audio ? '(Audio voice reflection entry)' : '(Photo memory entry)')
        }`,
        ...(entry.photo
          ? [
              `Photo Attachment: Captured at ${entry.photo.capturedAt}${
                entry.photo.caption ? ` · "${entry.photo.caption}"` : ''
              }`,
            ]
          : []),
        ...(entry.audio
          ? [
              `Audio Reflection: Recorded at ${entry.audio.recordedAt} · Duration ${formatAudioDuration(
                entry.audio.durationSeconds
              )} (stored offline)`,
            ]
          : []),
        '',
        '----------------------------------------------------------------',
        '',
      ]),
    ];
    const blob = new Blob([lines.join('\n')], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `ritual-journal-${activeDateKey}.txt`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  const handleExportJournalPdf = async () => {
    if (isExportingPdf) return;
    setIsExportingPdf(true);
    setJournalPdfNotice(null);
    try {
      const res = await exportRitualJournalPdf({
        pilgrimName: activeSankalpa.pilgrimName,
        activeSankalpaLabel: activeSankalpa.label,
        ghatName: activeSankalpa.ghatName,
        eventLabel:
          event === 'godavari'
            ? 'Akhanda Godavari Pushkaralu 2027'
            : 'Maha Kumbh Prayagraj',
        currentRecord: dailyRitualRecord,
        sankalpaLabels: sankalpaLabelsMap,
        language,
      });
      const taggedCount = Object.entries(res.emotionalTagCounts || {})
        .filter(([tag, count]) => tag !== 'Untagged' && count > 0)
        .reduce((sum, [, count]) => sum + count, 0);
      const summaryMsg =
        res.count > 0
          ? `Compiled ${res.count} past ${
              res.count === 1 ? 'entry' : 'entries'
            } (${taggedCount} emotional ${
              taggedCount === 1 ? 'tag' : 'tags'
            }) into printable PDF: ${res.filename}`
          : `Exported printable Ritual Journal PDF (${res.filename}).`;
      setJournalPdfNotice({ tone: 'success', text: summaryMsg });
      showTempFeedback(summaryMsg);
      window.setTimeout(() => setJournalPdfNotice(null), 6000);
    } catch {
      setJournalPdfNotice({
        tone: 'error',
        text: 'Unable to export Ritual Journal PDF. Please try again.',
      });
      showTempFeedback('Unable to export Ritual Journal PDF. Please try again.');
    } finally {
      setIsExportingPdf(false);
    }
  };

  const sankalpaActiveReminders = useMemo(
    () =>
      ritualReminders.filter(
        (r) => r.sankalpaTagId === activeSankalpa.id && r.enabled
      ),
    [ritualReminders, activeSankalpa.id]
  );

  const showTempFeedback = (msg: string) => {
    setReminderFeedback(msg);
    window.setTimeout(() => setReminderFeedback(null), 4500);
  };

  const handleEnableNotifications = async () => {
    setIsRequestingPerm(true);
    const granted = await requestNotificationPermission();
    setIsRequestingPerm(false);
    if (granted) {
      showTempFeedback('Browser push notifications enabled for all Sankalpa ritual reminders.');
    } else {
      showTempFeedback(
        'In-app Alert Tray reminders are active. Allow notifications in browser settings for background OS banners.'
      );
    }
  };

  const openReminderEditor = (ritual: DailyRitualItem, existing?: RitualReminder) => {
    if (editingReminderId === ritual.id) {
      setEditingReminderId(null);
      return;
    }
    const defaultTime = getSankalpaRecommendedTime(ritual, dipSlotStartMins);
    setDraftReminderTime(existing?.reminderTime || defaultTime);
    setDraftLeadMins(existing?.leadMinutes ?? 15);
    setEditingReminderId(ritual.id);
  };

  const handleSaveReminder = async (ritual: DailyRitualItem) => {
    if (
      typeof window !== 'undefined' &&
      'Notification' in window &&
      Notification.permission === 'default'
    ) {
      await requestNotificationPermission();
    }

    const localizedTitle = getLocalizedText(ritual.title, language);
    const saved = upsertRitualReminder({
      ritualId: ritual.id,
      ritualTitle: localizedTitle,
      sankalpaTagId: activeSankalpa.id,
      sankalpaLabel: activeSankalpa.label,
      ghatId: activeSankalpa.ghatId,
      ghatName: activeSankalpa.ghatName,
      reminderTime: draftReminderTime,
      leadMinutes: draftLeadMins,
      enabled: true,
    });

    sendLocalPushNotification(
      `Reminder Set: ${localizedTitle}`,
      `Scheduled for ${format24HToDisplay(saved.reminderTime)}${
        saved.leadMinutes > 0 ? ` (${saved.leadMinutes}m advance alert)` : ''
      } · ${activeSankalpa.label}`,
      'general',
      activeSankalpa.ghatId
    );

    setEditingReminderId(null);
    showTempFeedback(
      `Reminder set for "${localizedTitle}" at ${format24HToDisplay(saved.reminderTime)}.`
    );
  };

  const handleAutoScheduleSankalpa = async () => {
    if (
      typeof window !== 'undefined' &&
      'Notification' in window &&
      Notification.permission === 'default'
    ) {
      await requestNotificationPermission();
    }

    const batch = allRituals.map((ritual) => ({
      ritualId: ritual.id,
      ritualTitle: getLocalizedText(ritual.title, language),
      sankalpaTagId: activeSankalpa.id,
      sankalpaLabel: activeSankalpa.label,
      ghatId: activeSankalpa.ghatId,
      ghatName: activeSankalpa.ghatName,
      reminderTime: getSankalpaRecommendedTime(ritual, dipSlotStartMins),
      leadMinutes: 15,
      enabled: true,
    }));

    upsertBatchRitualReminders(batch);
    sendLocalPushNotification(
      `All ${batch.length} Ritual Reminders Scheduled`,
      `Aligned to ${activeSankalpa.label} (${activeSankalpa.slot}) with 15-min advance alerts.`,
      'general',
      activeSankalpa.ghatId
    );
    showTempFeedback(
      `Scheduled ${batch.length} ritual reminders aligned to ${activeSankalpa.label} (${activeSankalpa.slot}).`
    );
  };

  const labels = {
    heading: getLocalizedText(
      {
        en: 'Daily Pilgrimage Rituals & Sankalpa Tracker',
        te: 'నిత్య పుష్కర విధులు & సంకల్ప పురోగతి',
        hi: 'दैनिक तीर्थ अनुष्ठान एवं प्रगति ट्रैकर',
        mr: 'दैनंदिन तीर्थ विधी व प्रगती ट्रॅकर',
      },
      language
    ),
    subheading: getLocalizedText(
      {
        en: 'Track your traditional Pushkaralu & Kumbh daily observance with live safety reminders.',
        te: 'సంప్రదాయ పుష్కర నిత్య విధులను భద్రతా సూచనలతో సులభంగా ట్రాక్ చేయండి.',
        hi: 'पारंपरिक दैनिक तीर्थ अनुष्ठानों को सुरक्षा मार्गदर्शन के साथ ट्रैक करें।',
        mr: 'पारंपरिक दैनंदिन तीर्थ विधी सुरक्षित मार्गदर्शनासह पूर्ण करा.',
      },
      language
    ),
    completedLabel: getLocalizedText(
      {
        en: 'Completed Today',
        te: 'నేడు పూర్తయినవి',
        hi: 'आज पूर्ण',
        mr: 'आज पूर्ण झालेले',
      },
      language
    ),
    streakLabel: getLocalizedText(
      {
        en: 'Pilgrimage Streak',
        te: 'భక్తి క్రమం',
        hi: 'नियमित दिवस',
        mr: 'सलग दिवस',
      },
      language
    ),
    addRitualBtn: getLocalizedText(
      {
        en: 'Add Personal Vow',
        te: 'స్వంత వ్రతం చేర్చండి',
        hi: 'व्यक्तिगत संकल्प जोड़ें',
        mr: 'वैयक्तिक संकल्प जोडा',
      },
      language
    ),
    resetBtn: getLocalizedText(
      {
        en: 'Reset Today',
        te: 'రీసెట్',
        hi: 'रीसेट करें',
        mr: 'रीसेट करा',
      },
      language
    ),
    allPhases: getLocalizedText(
      { en: 'All Day', te: 'రోజంతా', hi: 'पूरा दिन', mr: 'संपूर्ण दिवस' },
      language
    ),
    morning: getLocalizedText(
      { en: 'Morning', te: 'ఉదయం', hi: 'प्रातः', mr: 'सकाळ' },
      language
    ),
    midday: getLocalizedText(
      { en: 'Midday', te: 'మధ్యాహ్నం', hi: 'मध्याह्न', mr: 'दुपार' },
      language
    ),
    evening: getLocalizedText(
      { en: 'Evening', te: 'సాయంత్రం', hi: 'संध्या', mr: 'संध्याकाळ' },
      language
    ),
  };

  return (
    <section className="p-6 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl shadow-sm space-y-5">
      {isViewingPastDate && (
        <div className="p-3 rounded-xl bg-blue-50 dark:bg-blue-950/60 border border-blue-300 dark:border-blue-800 flex flex-wrap items-center justify-between gap-2 text-xs">
          <div className="font-semibold text-blue-900 dark:text-blue-200 flex items-center gap-2">
            <CalendarCheck className="w-4 h-4 shrink-0" />
            <span>
              Viewing Ritual &amp; Journal History for{' '}
              <strong className="font-mono tabular-nums">{activeDateKey}</strong>
            </span>
          </div>
          <div className="flex items-center gap-2">
            {onOpenCalendar && (
              <button
                type="button"
                onClick={onOpenCalendar}
                className="px-2.5 py-1 rounded-lg bg-white dark:bg-slate-900 border border-blue-300 dark:border-blue-700 text-blue-800 dark:text-blue-200 font-semibold cursor-pointer"
              >
                Pick Another Date
              </button>
            )}
            <button
              type="button"
              onClick={() => setSelectedRitualDateKey(todayKey)}
              className="px-3 py-1 rounded-lg bg-blue-700 hover:bg-blue-600 text-white font-bold cursor-pointer"
            >
              Return to Today ({todayKey})
            </button>
          </div>
        </div>
      )}

      {/* Header & Progress Bar */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 pb-4 border-b border-slate-200 dark:border-slate-800">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <Flame className="w-5 h-5 text-orange-600 dark:text-orange-400 shrink-0" />
            <h3 className="text-base font-bold text-slate-900 dark:text-white">
              {labels.heading}
            </h3>
            <span className="text-xs font-mono tabular-nums font-semibold text-orange-700 dark:text-orange-300">
              · {activeDateKey}
            </span>
          </div>
          <p className="text-xs text-slate-600 dark:text-slate-400 mt-1">
            {labels.subheading}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <div className="px-3 py-1.5 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-xs flex items-center gap-2">
            <CalendarCheck className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
            <span className="text-slate-600 dark:text-slate-400">{labels.streakLabel}:</span>
            <strong className="font-mono tabular-nums text-slate-900 dark:text-white">
              {dailyRitualRecord.streakDays} Days
            </strong>
          </div>

          <div className="px-3 py-1.5 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-xs flex items-center gap-2">
            <Camera className="w-4 h-4 text-orange-600 dark:text-orange-400" />
            <span className="text-slate-600 dark:text-slate-400">Memories:</span>
            <strong className="font-mono tabular-nums text-slate-900 dark:text-white">
              {memoryCount}
            </strong>
          </div>

          <div className="px-3 py-1.5 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-xs flex items-center gap-2">
            <BookOpen className="w-4 h-4 text-blue-600 dark:text-blue-400" />
            <span className="text-slate-600 dark:text-slate-400">Journal:</span>
            <strong className="font-mono tabular-nums text-slate-900 dark:text-white">
              {sankalpaJournalEntries.length}
            </strong>
          </div>

          <button
            type="button"
            onClick={() => setShowAddForm((prev) => !prev)}
            className="px-3 py-1.5 rounded-xl bg-orange-600 hover:bg-orange-700 text-white text-xs font-bold flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>{labels.addRitualBtn}</span>
          </button>

          <button
            type="button"
            onClick={handleResetDay}
            className="px-3 py-1.5 rounded-xl bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-300 border border-slate-300 dark:border-slate-700 text-xs font-semibold flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>{labels.resetBtn}</span>
          </button>
        </div>
      </div>

      {/* Sankalpa Selection & Push Notification Reminder Scheduler */}
      <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 space-y-3">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
          <div className="flex items-start gap-2.5">
            <BellRing className="w-4 h-4 text-orange-600 dark:text-orange-400 shrink-0 mt-0.5" />
            <div>
              <div className="text-xs font-bold text-slate-900 dark:text-white flex flex-wrap items-center gap-2">
                <span>Sankalpa-Synced Push Notification Reminders</span>
                <span className="font-mono tabular-nums text-[11px] font-semibold text-emerald-700 dark:text-emerald-400">
                  · {sankalpaActiveReminders.length} Active
                </span>
              </div>
              <p className="text-[11px] text-slate-600 dark:text-slate-400 mt-0.5">
                Select your saved Sankalpa tag to align ritual alert times with your assigned Ghat and Holy Dip window ({activeSankalpa.slot}).
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {!notificationsEnabled ? (
              <button
                type="button"
                onClick={handleEnableNotifications}
                disabled={isRequestingPerm}
                className="min-h-[38px] px-3 py-1.5 bg-white dark:bg-slate-900 hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-800 dark:text-slate-200 border border-slate-300 dark:border-slate-700 rounded-lg text-xs font-bold flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer"
              >
                <Bell className="w-3.5 h-3.5 text-orange-600 dark:text-orange-400" />
                <span>{isRequestingPerm ? 'Requesting...' : 'Enable Browser Push'}</span>
              </button>
            ) : (
              <span className="text-[11px] font-semibold text-emerald-700 dark:text-emerald-400 flex items-center gap-1 px-2">
                <BellRing className="w-3.5 h-3.5" />
                <span>Browser Push Active</span>
              </span>
            )}

            <button
              type="button"
              onClick={handleAutoScheduleSankalpa}
              className="min-h-[38px] px-3.5 py-1.5 bg-slate-900 hover:bg-slate-800 dark:bg-orange-600 dark:hover:bg-orange-700 text-white rounded-lg text-xs font-bold flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer"
            >
              <BellRing className="w-3.5 h-3.5" />
              <span>Schedule All for Sankalpa</span>
            </button>
          </div>
        </div>

        <div className="flex flex-col sm:flex-row sm:items-center gap-3 text-xs">
          <div className="flex items-center gap-2 flex-1 min-w-0">
            <Tag className="w-3.5 h-3.5 text-slate-500 shrink-0" />
            <label htmlFor="sankalpa-ritual-select" className="font-semibold text-slate-700 dark:text-slate-300 whitespace-nowrap">
              Active Sankalpa:
            </label>
            <select
              id="sankalpa-ritual-select"
              value={activeSankalpa.id}
              onChange={(e) => {
                setActiveSankalpaTagId(e.target.value);
                setEditingReminderId(null);
              }}
              className="flex-1 min-w-0 px-3 py-2 bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded-lg text-xs font-medium text-slate-900 dark:text-white focus:outline-none focus:border-orange-500"
            >
              {sankalpaOptions.map((opt) => (
                <option key={opt.id} value={opt.id}>
                  {opt.label} ({opt.slot})
                </option>
              ))}
            </select>
          </div>

          <div className="text-[11px] text-slate-600 dark:text-slate-400 font-mono tabular-nums whitespace-nowrap">
            Dip Anchor: <strong className="text-slate-900 dark:text-white">{format24HToDisplay(minutesTo24HString(dipSlotStartMins))}</strong>
          </div>
        </div>

        {(reminderFeedback || dailyRitualStorageError) && (
          <div className="p-2.5 rounded-lg bg-emerald-50 dark:bg-emerald-950/60 border border-emerald-300 dark:border-emerald-800 text-xs font-semibold text-emerald-800 dark:text-emerald-200">
            {dailyRitualStorageError || reminderFeedback}
          </div>
        )}
      </div>

      {/* Overall Completion Progress Meter & Phase Filter Tabs */}
      <div className="grid grid-cols-1 md:grid-cols-12 gap-4 items-center">
        <div className="md:col-span-7 p-3.5 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 space-y-2">
          <div className="flex items-center justify-between text-xs">
            <span className="font-semibold text-slate-700 dark:text-slate-300">
              {labels.completedLabel}
            </span>
            <span className="font-mono tabular-nums font-bold text-slate-900 dark:text-white">
              {completedCount} / {allRituals.length} ({completionPct}%)
            </span>
          </div>
          <div className="w-full h-2.5 bg-slate-200 dark:bg-slate-800 rounded-full overflow-hidden">
            <div
              className={`h-full transition-all duration-300 rounded-full ${
                completionPct === 100
                  ? 'bg-emerald-600'
                  : completionPct >= 50
                  ? 'bg-amber-500'
                  : 'bg-orange-600'
              }`}
              style={{ width: `${completionPct}%` }}
            />
          </div>
        </div>

        <div className="md:col-span-5 flex items-center justify-start md:justify-end">
          <div className="flex flex-wrap items-center gap-1 p-1 bg-slate-100 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl text-xs">
            {(
              [
                { id: 'all', label: labels.allPhases, icon: null },
                { id: 'morning', label: labels.morning, icon: Sunrise },
                { id: 'midday', label: labels.midday, icon: Sun },
                { id: 'evening', label: labels.evening, icon: Sunset },
              ] as const
            ).map((tab) => {
              const Icon = tab.icon;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setPhaseFilter(tab.id)}
                  className={`px-2.5 py-1.5 rounded-lg font-semibold flex items-center gap-1 whitespace-nowrap cursor-pointer transition-colors ${
                    phaseFilter === tab.id
                      ? 'bg-slate-900 text-white dark:bg-orange-600'
                      : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                  }`}
                >
                  {Icon && <Icon className="w-3.5 h-3.5 shrink-0" />}
                  <span>{tab.label}</span>
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* Add Personal Ritual Form */}
      {showAddForm && (
        <form
          onSubmit={handleAddCustomRitual}
          className="p-4 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 grid grid-cols-1 sm:grid-cols-12 gap-3 items-end text-xs"
        >
          <div className="sm:col-span-6">
            <label className="block text-[11px] font-semibold text-slate-600 dark:text-slate-400 mb-1">
              Personal Ritual / Vow Name
            </label>
            <input
              type="text"
              value={customTitle}
              onChange={(e) => setCustomTitle(e.target.value)}
              placeholder="e.g. Lalita Sahasranama Parayanam or River Pradakshina"
              className="w-full px-3 py-2 rounded-lg bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 text-slate-900 dark:text-white focus:outline-none focus:border-orange-500"
              required
            />
          </div>
          <div className="sm:col-span-2">
            <label className="block text-[11px] font-semibold text-slate-600 dark:text-slate-400 mb-1">
              Phase
            </label>
            <select
              value={customPhase}
              onChange={(e) => setCustomPhase(e.target.value as any)}
              className="w-full px-2.5 py-2 rounded-lg bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 text-slate-900 dark:text-white"
            >
              <option value="morning">Morning</option>
              <option value="midday">Midday</option>
              <option value="evening">Evening</option>
            </select>
          </div>
          <div className="sm:col-span-2">
            <label className="block text-[11px] font-semibold text-slate-600 dark:text-slate-400 mb-1">
              Preferred Time
            </label>
            <input
              type="text"
              value={customTime}
              onChange={(e) => setCustomTime(e.target.value)}
              className="w-full px-2.5 py-2 rounded-lg bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 font-mono text-slate-900 dark:text-white"
            />
          </div>
          <div className="sm:col-span-2 flex gap-2">
            <button
              type="submit"
              className="flex-1 py-2 px-3 rounded-lg bg-emerald-700 hover:bg-emerald-600 text-white font-bold cursor-pointer"
            >
              Add
            </button>
          </div>
        </form>
      )}

      {/* Rituals Checklist Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
        {filteredRituals.map((ritual) => {
          const completedTime = completedMap[ritual.id];
          const isDone = Boolean(completedTime);
          const localizedTitle = getLocalizedText(ritual.title, language);
          const localizedSubtitle = getLocalizedText(ritual.subtitle, language);
          const localizedTip = getLocalizedText(ritual.safetyTip, language);

          const activeReminder = ritualReminders.find(
            (r) => r.ritualId === ritual.id && r.sankalpaTagId === activeSankalpa.id
          );
          const isEditingThisReminder = editingReminderId === ritual.id;
          const recommendedTime24 = getSankalpaRecommendedTime(ritual, dipSlotStartMins);
          const ritualMemory = dailyRitualRecord.memories?.[ritual.id];
          const ritualJournal =
            dailyRitualRecord.journals?.[getJournalKey(activeSankalpa.id, ritual.id)];
          const isEditingThisJournal = editingJournalRitualId === ritual.id;

          return (
            <div
              key={ritual.id}
              onClick={() => toggleRitual(ritual.id)}
              role="checkbox"
              aria-checked={isDone}
              tabIndex={0}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault();
                  toggleRitual(ritual.id);
                }
              }}
              className={`p-4 rounded-xl border transition-all cursor-pointer flex flex-col justify-between gap-3 ${
                isDone
                  ? 'bg-emerald-50/70 dark:bg-emerald-950/25 border-emerald-400 dark:border-emerald-700'
                  : 'bg-slate-50 dark:bg-slate-950 border-slate-200 dark:border-slate-800 hover:border-orange-400 dark:hover:border-orange-700'
              }`}
            >
              <div className="flex items-start gap-3">
                <div className="pt-0.5 shrink-0">
                  {isDone ? (
                    <CheckCircle2 className="w-5 h-5 text-emerald-600 dark:text-emerald-400" />
                  ) : (
                    <Circle className="w-5 h-5 text-slate-400 dark:text-slate-600" />
                  )}
                </div>

                <div className="min-w-0 flex-1 space-y-1">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="font-mono tabular-nums text-[11px] font-semibold text-orange-700 dark:text-orange-400 flex items-center gap-1">
                      <Clock className="w-3 h-3 shrink-0" />
                      <span>{ritual.timeWindow}</span>
                      <span aria-hidden="true">·</span>
                      <span className="text-slate-500 dark:text-slate-400">
                        Suggested {format24HToDisplay(recommendedTime24)}
                      </span>
                    </span>
                    {isDone && (
                      <span className="text-[11px] font-mono tabular-nums font-bold text-emerald-700 dark:text-emerald-400">
                        Done · {completedTime}
                      </span>
                    )}
                  </div>

                  <h4
                    className={`text-sm font-bold leading-snug ${
                      isDone
                        ? 'text-emerald-950 dark:text-emerald-100 line-through decoration-emerald-600/60'
                        : 'text-slate-900 dark:text-white'
                    }`}
                  >
                    {localizedTitle}
                  </h4>

                  <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
                    {localizedSubtitle}
                  </p>
                </div>
              </div>

              {/* Active Reminder Status Line (Unboxed clean metadata) */}
              {activeReminder?.enabled && !isEditingThisReminder && (
                <div
                  className="px-3 py-2 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 flex flex-wrap items-center justify-between gap-2 text-[11px]"
                  onClick={(e) => e.stopPropagation()}
                >
                  <div className="flex items-center gap-1.5 text-slate-700 dark:text-slate-200 font-mono tabular-nums">
                    <BellRing className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400 shrink-0" />
                    <span>
                      Push Alert: <strong>{format24HToDisplay(activeReminder.reminderTime)}</strong>
                    </span>
                    {activeReminder.leadMinutes > 0 && (
                      <span className="text-slate-500 dark:text-slate-400">
                        · {activeReminder.leadMinutes}m early
                      </span>
                    )}
                  </div>

                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => {
                        triggerRitualReminderNow(activeReminder);
                        showTempFeedback(`Test push alert sent for "${localizedTitle}".`);
                      }}
                      className="px-2 py-1 rounded bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-800 dark:text-slate-200 font-semibold flex items-center gap-1 cursor-pointer"
                    >
                      <Send className="w-3 h-3" />
                      <span>Test</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => openReminderEditor(ritual, activeReminder)}
                      className="px-2 py-1 rounded bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-800 dark:text-slate-200 font-semibold cursor-pointer"
                    >
                      Edit
                    </button>
                    <button
                      type="button"
                      onClick={() => removeRitualReminder(activeReminder.id)}
                      className="p-1 rounded text-slate-500 hover:text-red-600 dark:hover:text-red-400 cursor-pointer"
                      aria-label="Remove reminder"
                    >
                      <BellOff className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              )}

              {/* Inline Push Notification Reminder Time Editor */}
              {isEditingThisReminder && (
                <div
                  onClick={(e) => e.stopPropagation()}
                  className="p-3 rounded-lg bg-white dark:bg-slate-900 border border-orange-300 dark:border-orange-700 space-y-2.5 text-xs"
                >
                  <div className="flex items-center justify-between">
                    <span className="font-bold text-slate-900 dark:text-white flex items-center gap-1.5">
                      <Bell className="w-3.5 h-3.5 text-orange-600 dark:text-orange-400" />
                      <span>Schedule Push Reminder</span>
                    </span>
                    <span className="text-[11px] text-slate-500 dark:text-slate-400 truncate max-w-[180px]">
                      {activeSankalpa.ghatName}
                    </span>
                  </div>

                  <div className="grid grid-cols-2 gap-2">
                    <div>
                      <label className="block text-[11px] font-semibold text-slate-600 dark:text-slate-400 mb-1">
                        Ritual Time
                      </label>
                      <input
                        type="time"
                        value={draftReminderTime}
                        onChange={(e) => setDraftReminderTime(e.target.value)}
                        className="w-full px-2.5 py-1.5 rounded-lg bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 font-mono text-slate-900 dark:text-white"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] font-semibold text-slate-600 dark:text-slate-400 mb-1">
                        Notify Me
                      </label>
                      <select
                        value={draftLeadMins}
                        onChange={(e) => setDraftLeadMins(Number(e.target.value))}
                        className="w-full px-2 py-1.5 rounded-lg bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 text-slate-900 dark:text-white"
                      >
                        <option value={0}>At ritual time</option>
                        <option value={10}>10 mins before</option>
                        <option value={15}>15 mins before</option>
                        <option value={30}>30 mins before</option>
                      </select>
                    </div>
                  </div>

                  <div className="flex items-center justify-end gap-2">
                    <button
                      type="button"
                      onClick={() => setEditingReminderId(null)}
                      className="px-3 py-1.5 rounded-lg bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 font-semibold cursor-pointer"
                    >
                      Cancel
                    </button>
                    <button
                      type="button"
                      onClick={() => handleSaveReminder(ritual)}
                      className="px-3.5 py-1.5 rounded-lg bg-emerald-700 hover:bg-emerald-600 text-white font-bold cursor-pointer"
                    >
                      Save Reminder
                    </button>
                  </div>
                </div>
              )}

              {/* Completed Ritual Digital Memory Photo Attachment */}
              {isDone && ritualMemory && (
                <div
                  onClick={(e) => e.stopPropagation()}
                  className="p-2.5 rounded-lg bg-white dark:bg-slate-900 border border-emerald-300 dark:border-emerald-800 flex items-center justify-between gap-3 text-xs"
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <button
                      type="button"
                      onClick={() =>
                        setLightboxMemory({ ritualTitle: localizedTitle, photo: ritualMemory })
                      }
                      className="w-16 h-12 rounded-lg overflow-hidden border border-slate-200 dark:border-slate-700 shrink-0 cursor-pointer"
                      title="View full-size ritual memory photo"
                    >
                      <img
                        src={ritualMemory.dataUrl}
                        alt={`Digital memory for ${localizedTitle}`}
                        className="w-full h-full object-cover"
                      />
                    </button>
                    <div className="min-w-0">
                      <div className="font-semibold text-slate-900 dark:text-white truncate">
                        {ritualMemory.caption || 'Saved Ritual Digital Memory'}
                      </div>
                      <div className="text-[11px] font-mono tabular-nums text-slate-500 dark:text-slate-400 truncate">
                        Captured {ritualMemory.capturedAt}
                        {ritualMemory.ghatName ? ` · ${ritualMemory.ghatName}` : ''}
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center gap-1 shrink-0">
                    <button
                      type="button"
                      onClick={() =>
                        setLightboxMemory({ ritualTitle: localizedTitle, photo: ritualMemory })
                      }
                      className="p-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-800 dark:text-slate-200 cursor-pointer"
                      aria-label="View memory photo"
                      title="View photo"
                    >
                      <Eye className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        setCameraTargetRitual({
                          id: ritual.id,
                          title: localizedTitle,
                          mode: 'memory',
                        })
                      }
                      className="p-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-800 dark:text-slate-200 cursor-pointer"
                      aria-label="Retake memory photo"
                      title="Retake photo"
                    >
                      <Camera className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDeleteMemory(ritual.id)}
                      className="p-1.5 rounded-lg text-slate-500 hover:text-red-600 dark:hover:text-red-400 cursor-pointer"
                      aria-label="Delete memory photo"
                      title="Remove photo"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              )}

              {/* Completed Ritual Saved Reflection Display */}
              {isDone && ritualJournal && !isEditingThisJournal && (
                <div
                  onClick={(e) => e.stopPropagation()}
                  className="p-3 rounded-lg bg-white dark:bg-slate-900 border border-blue-200 dark:border-blue-900 space-y-2 text-xs"
                >
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-1.5 text-[11px] font-semibold text-blue-700 dark:text-blue-400">
                      <BookOpen className="w-3.5 h-3.5 shrink-0" />
                      <span>Ritual Reflection</span>
                      {ritualJournal.mood && <SpiritualMoodTag mood={ritualJournal.mood} />}
                      <span className="font-mono tabular-nums text-slate-500 dark:text-slate-400 font-normal">
                        · {ritualJournal.updatedAt}
                      </span>
                    </div>

                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() =>
                          setAudioTargetRitual({
                            id: ritual.id,
                            title: localizedTitle,
                          })
                        }
                        className="px-2 py-0.5 rounded bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-800 dark:text-slate-200 text-[11px] font-semibold flex items-center gap-1 cursor-pointer"
                        title={
                          ritualJournal.audio
                            ? 'Re-record journal audio reflection'
                            : 'Record audio reflection'
                        }
                      >
                        <Mic className="w-3 h-3 text-orange-600 dark:text-orange-400" />
                        <span>{ritualJournal.audio ? 'Re-record' : 'Audio'}</span>
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          setCameraTargetRitual({
                            id: ritual.id,
                            title: localizedTitle,
                            mode: 'journal',
                          })
                        }
                        className="px-2 py-0.5 rounded bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-800 dark:text-slate-200 text-[11px] font-semibold flex items-center gap-1 cursor-pointer"
                        title={
                          ritualJournal.photo
                            ? 'Retake journal camera photo'
                            : 'Attach camera photo to journal'
                        }
                      >
                        <Camera className="w-3 h-3 text-blue-600 dark:text-blue-400" />
                        <span>{ritualJournal.photo ? 'Retake' : 'Photo'}</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => openJournalEditor(ritual.id)}
                        className="px-2 py-0.5 rounded bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-800 dark:text-slate-200 text-[11px] font-semibold cursor-pointer"
                      >
                        Edit
                      </button>
                      <button
                        type="button"
                        onClick={() => deleteRitualJournalEntry(ritual.id, activeSankalpa.id)}
                        className="p-1 rounded text-slate-500 hover:text-red-600 dark:hover:text-red-400 cursor-pointer"
                        aria-label="Delete ritual journal reflection"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>

                  {ritualJournal.reflection && (
                    <p className="text-slate-700 dark:text-slate-200 leading-relaxed whitespace-pre-wrap">
                      {ritualJournal.reflection}
                    </p>
                  )}

                  {ritualJournal.photo && (
                    <div className="pt-1.5 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between gap-2.5">
                      <div className="flex items-center gap-2.5 min-w-0">
                        <button
                          type="button"
                          onClick={() =>
                            setLightboxMemory({
                              ritualTitle: `${localizedTitle} (Journal)`,
                              photo: ritualJournal.photo!,
                            })
                          }
                          className="w-14 h-10 rounded-md overflow-hidden border border-slate-200 dark:border-slate-700 shrink-0 cursor-pointer"
                          title="View journal photo"
                        >
                          <img
                            src={ritualJournal.photo.dataUrl}
                            alt={`Journal photo for ${localizedTitle}`}
                            className="w-full h-full object-cover"
                          />
                        </button>
                        <div className="min-w-0">
                          <div className="font-semibold text-slate-800 dark:text-slate-200 truncate text-[11px]">
                            {ritualJournal.photo.caption || 'Journal Camera Memory'}
                          </div>
                          <div className="text-[10px] font-mono tabular-nums text-slate-500 dark:text-slate-400 truncate">
                            Captured {ritualJournal.photo.capturedAt} · Synced offline
                          </div>
                        </div>
                      </div>

                      <div className="flex items-center gap-1 shrink-0">
                        <button
                          type="button"
                          onClick={() =>
                            setLightboxMemory({
                              ritualTitle: `${localizedTitle} (Journal)`,
                              photo: ritualJournal.photo!,
                            })
                          }
                          className="p-1 rounded bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 cursor-pointer"
                          aria-label="View journal photo"
                        >
                          <Eye className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            saveRitualJournalEntry(
                              ritual.id,
                              ritualJournal.reflection,
                              ritualJournal.mood || 'Peaceful',
                              activeSankalpa.id,
                              ritualJournal.ghatName || activeSankalpa.ghatName,
                              null
                            )
                          }
                          className="p-1 rounded text-slate-500 hover:text-red-600 dark:hover:text-red-400 cursor-pointer"
                          aria-label="Remove journal photo"
                          title="Remove journal photo"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  )}

                  {ritualJournal.audio && (
                    <div className="pt-1.5 border-t border-slate-100 dark:border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                      <div className="flex items-center gap-2 min-w-0 flex-1">
                        <Mic className="w-3.5 h-3.5 text-orange-600 dark:text-orange-400 shrink-0" />
                        <audio
                          controls
                          src={ritualJournal.audio.dataUrl}
                          className="h-8 flex-1 min-w-[160px]"
                        />
                      </div>
                      <div className="flex items-center gap-2 shrink-0 justify-between sm:justify-end">
                        <span className="text-[10px] font-mono tabular-nums text-slate-500 dark:text-slate-400">
                          {formatAudioDuration(ritualJournal.audio.durationSeconds)} · {ritualJournal.audio.recordedAt} · Synced offline
                        </span>
                        <button
                          type="button"
                          onClick={() =>
                            saveRitualJournalEntry(
                              ritual.id,
                              ritualJournal.reflection,
                              ritualJournal.mood || 'Peaceful',
                              activeSankalpa.id,
                              ritualJournal.ghatName || activeSankalpa.ghatName,
                              undefined,
                              null
                            )
                          }
                          className="p-1 rounded text-slate-500 hover:text-red-600 dark:hover:text-red-400 cursor-pointer"
                          aria-label="Remove journal audio reflection"
                          title="Remove audio reflection"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              )}

              {/* Inline Text-Based Ritual Journal Composer */}
              {isEditingThisJournal && (
                <div
                  onClick={(e) => e.stopPropagation()}
                  className="p-3 rounded-lg bg-white dark:bg-slate-900 border border-blue-400 dark:border-blue-700 space-y-2.5 text-xs"
                >
                  <div className="space-y-2.5">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="font-bold text-slate-900 dark:text-white flex items-center gap-1.5">
                        <PenLine className="w-3.5 h-3.5 text-blue-600 dark:text-blue-400" />
                        <span>Write or Dictate Ritual Journal Reflection</span>
                      </span>

                      <button
                        type="button"
                        disabled={isTranscribingVoice && dictatingRitualId !== ritual.id}
                        onClick={() => startVoiceDictation(ritual.id, localizedTitle)}
                        className={`px-2.5 py-1.5 rounded-lg text-[11px] font-bold flex items-center gap-1.5 whitespace-nowrap cursor-pointer transition-colors ${
                          dictatingRitualId === ritual.id
                            ? 'bg-red-600 hover:bg-red-700 text-white'
                            : 'bg-orange-600 hover:bg-orange-700 text-white disabled:opacity-60'
                        }`}
                      >
                        {dictatingRitualId === ritual.id ? (
                          <>
                            <Square className="w-3 h-3 fill-current" />
                            <span>
                              Stop &amp; Save ({formatAudioDuration(dictationSeconds)})
                            </span>
                          </>
                        ) : isTranscribingVoice ? (
                          <>
                            <Loader2 className="w-3.5 h-3.5 animate-spin" />
                            <span>Transcribing...</span>
                          </>
                        ) : (
                          <>
                            <Mic className="w-3.5 h-3.5" />
                            <span>Dictate Reflection</span>
                          </>
                        )}
                      </button>
                    </div>
                    <SpiritualMoodPicker
                      value={draftJournalMood}
                      onChange={setDraftJournalMood}
                    />
                  </div>

                  {/* Live Voice-to-Text Status & Interim Speech Preview */}
                  {dictatingRitualId === ritual.id && (
                    <div className="p-2.5 rounded-lg bg-orange-50 dark:bg-orange-950/50 border border-orange-300 dark:border-orange-800 space-y-1 text-[11px]">
                      <div className="flex items-center justify-between gap-2 font-semibold text-orange-900 dark:text-orange-200">
                        <span className="flex items-center gap-1.5">
                          <Mic className="w-3.5 h-3.5 text-red-600 dark:text-red-400" />
                          <span>
                            Listening in {language.toUpperCase()} — speak calmly; transcript auto-saves to your profile when stopped
                          </span>
                        </span>
                        <span className="font-mono tabular-nums shrink-0">
                          {formatAudioDuration(dictationSeconds)} / 01:00
                        </span>
                      </div>
                      {liveInterimText && (
                        <p className="italic text-slate-700 dark:text-slate-300">
                          “{liveInterimText}...”
                        </p>
                      )}
                    </div>
                  )}

                  {isTranscribingVoice && (
                    <div className="p-2.5 rounded-lg bg-blue-50 dark:bg-blue-950/50 border border-blue-300 dark:border-blue-800 flex items-center gap-2 text-[11px] font-semibold text-blue-900 dark:text-blue-200">
                      <Loader2 className="w-3.5 h-3.5 animate-spin shrink-0" />
                      <span>Converting voice reflection to text &amp; saving to your profile...</span>
                    </div>
                  )}

                  {dictationError && (
                    <div className="p-2.5 rounded-lg bg-amber-50 dark:bg-amber-950/50 border border-amber-300 dark:border-amber-800 flex items-start gap-2 text-[11px] text-amber-900 dark:text-amber-200">
                      <AlertTriangle className="w-3.5 h-3.5 text-amber-600 dark:text-amber-400 shrink-0 mt-0.5" />
                      <span>{dictationError}</span>
                    </div>
                  )}

                  {autoSavedNotice && autoSavedNotice.ritualId === ritual.id && (
                    <div className="p-2 rounded-lg bg-emerald-50 dark:bg-emerald-950/50 border border-emerald-300 dark:border-emerald-800 flex items-center gap-1.5 text-[11px] font-semibold text-emerald-800 dark:text-emerald-200">
                      <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
                      <span>
                        Voice transcript auto-saved to profile at {autoSavedNotice.timestamp} (
                        {autoSavedNotice.engine === 'gemini' ? 'Gemini AI' : 'Browser Speech'}).
                      </span>
                    </div>
                  )}

                  <textarea
                    rows={3}
                    value={draftJournalText}
                    onChange={(e) => setDraftJournalText(e.target.value)}
                    placeholder="Type or click Dictate Reflection to speak your thoughts, prayers, and gratitude..."
                    className="w-full px-3 py-2 rounded-lg bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 text-xs text-slate-900 dark:text-white focus:outline-none focus:border-blue-500"
                  />

                  {/* Journal Camera Photo Draft Preview / Attach Trigger */}
                  {draftJournalPhoto ? (
                    <div className="p-2 rounded-lg bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 flex items-center justify-between gap-2.5">
                      <div className="flex items-center gap-2.5 min-w-0">
                        <img
                          src={draftJournalPhoto.dataUrl}
                          alt="Journal draft camera attachment"
                          className="w-14 h-10 rounded-md object-cover border border-slate-200 dark:border-slate-700 shrink-0"
                        />
                        <div className="min-w-0">
                          <div className="font-semibold text-slate-800 dark:text-slate-200 truncate text-[11px]">
                            {draftJournalPhoto.caption || 'Camera photo attached to journal'}
                          </div>
                          <div className="text-[10px] font-mono tabular-nums text-slate-500 dark:text-slate-400">
                            Captured {draftJournalPhoto.capturedAt}
                          </div>
                        </div>
                      </div>
                      <div className="flex items-center gap-1 shrink-0">
                        <button
                          type="button"
                          onClick={() =>
                            setCameraTargetRitual({
                              id: ritual.id,
                              title: localizedTitle,
                              mode: 'journal',
                            })
                          }
                          className="px-2 py-1 rounded bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-200 text-[11px] font-semibold cursor-pointer"
                        >
                          Retake
                        </button>
                        <button
                          type="button"
                          onClick={() => setDraftJournalPhoto(null)}
                          className="p-1 rounded text-slate-500 hover:text-red-600 dark:hover:text-red-400 cursor-pointer"
                          aria-label="Remove draft photo"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  ) : null}

                  {/* Journal Audio Reflection Draft Preview */}
                  {draftJournalAudio && (
                    <div className="p-2 rounded-lg bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                      <div className="flex items-center gap-2 min-w-0 flex-1">
                        <Mic className="w-3.5 h-3.5 text-orange-600 dark:text-orange-400 shrink-0" />
                        <audio
                          controls
                          src={draftJournalAudio.dataUrl}
                          className="h-8 flex-1 min-w-[150px]"
                        />
                        <span className="text-[10px] font-mono tabular-nums text-slate-500 dark:text-slate-400 shrink-0">
                          {formatAudioDuration(draftJournalAudio.durationSeconds)}
                        </span>
                      </div>
                      <div className="flex items-center gap-1 shrink-0">
                        <button
                          type="button"
                          onClick={() =>
                            setAudioTargetRitual({
                              id: ritual.id,
                              title: localizedTitle,
                            })
                          }
                          className="px-2 py-1 rounded bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-200 text-[11px] font-semibold cursor-pointer"
                        >
                          Re-record
                        </button>
                        <button
                          type="button"
                          onClick={() => setDraftJournalAudio(null)}
                          className="p-1 rounded text-slate-500 hover:text-red-600 dark:hover:text-red-400 cursor-pointer"
                          aria-label="Remove draft audio"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  )}

                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() =>
                          setCameraTargetRitual({
                            id: ritual.id,
                            title: localizedTitle,
                            mode: 'journal',
                          })
                        }
                        className="px-2.5 py-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-800 dark:text-slate-200 border border-slate-300 dark:border-slate-700 text-[11px] font-semibold flex items-center gap-1.5 cursor-pointer"
                      >
                        <Camera className="w-3.5 h-3.5 text-blue-600 dark:text-blue-400" />
                        <span>{draftJournalPhoto ? 'Replace Photo' : 'Attach Photo'}</span>
                      </button>

                      <button
                        type="button"
                        onClick={() =>
                          setAudioTargetRitual({
                            id: ritual.id,
                            title: localizedTitle,
                          })
                        }
                        className="px-2.5 py-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-800 dark:text-slate-200 border border-slate-300 dark:border-slate-700 text-[11px] font-semibold flex items-center gap-1.5 cursor-pointer"
                      >
                        <Mic className="w-3.5 h-3.5 text-orange-600 dark:text-orange-400" />
                        <span>{draftJournalAudio ? 'Re-record Audio' : 'Record Audio'}</span>
                      </button>
                    </div>

                    <div className="flex items-center gap-2 ml-auto">
                      <button
                        type="button"
                        onClick={() => {
                          if (dictatingRitualId === ritual.id) {
                            dictationTargetRef.current = null;
                            stopVoiceDictation();
                          }
                          setEditingJournalRitualId(null);
                          setDraftJournalPhoto(null);
                          setDraftJournalAudio(null);
                          setDictationError(null);
                        }}
                        className="px-3 py-1.5 rounded-lg bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 font-semibold cursor-pointer"
                      >
                        Cancel
                      </button>
                      <button
                        type="button"
                        disabled={
                          !draftJournalText.trim() && !draftJournalPhoto && !draftJournalAudio
                        }
                        onClick={() => handleSaveJournal(ritual.id, localizedTitle)}
                        className="px-3.5 py-1.5 rounded-lg bg-blue-700 hover:bg-blue-600 disabled:opacity-50 text-white font-bold cursor-pointer"
                      >
                        Save Reflection
                      </button>
                    </div>
                  </div>
                </div>
              )}

              {/* Safety Advisory + Quick Action Row */}
              <div
                className="pt-2.5 border-t border-slate-200/80 dark:border-slate-800/80 flex flex-wrap items-center justify-between gap-2 text-[11px]"
                onClick={(e) => e.stopPropagation()}
              >
                <span className="text-slate-600 dark:text-slate-400 flex-1 min-w-[160px]">
                  <strong className="text-amber-700 dark:text-amber-400">Safety:</strong> {localizedTip}
                </span>

                <div className="flex items-center gap-1.5 shrink-0">
                  {isDone && !ritualJournal && (
                    <>
                      <button
                        type="button"
                        onClick={() => openJournalEditor(ritual.id)}
                        className="px-2.5 py-1.5 rounded-lg bg-blue-700 hover:bg-blue-600 text-white font-bold flex items-center gap-1 whitespace-nowrap cursor-pointer"
                      >
                        <PenLine className="w-3.5 h-3.5" />
                        <span>Write Journal</span>
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          setAudioTargetRitual({
                            id: ritual.id,
                            title: localizedTitle,
                          })
                        }
                        className="px-2.5 py-1.5 rounded-lg bg-slate-900 hover:bg-slate-800 dark:bg-slate-800 dark:hover:bg-slate-700 text-white font-bold flex items-center gap-1 whitespace-nowrap cursor-pointer"
                      >
                        <Mic className="w-3.5 h-3.5 text-orange-400" />
                        <span>Audio Note</span>
                      </button>
                    </>
                  )}

                  {isDone && !ritualMemory && (
                    <button
                      type="button"
                      onClick={() =>
                        setCameraTargetRitual({
                          id: ritual.id,
                          title: localizedTitle,
                          mode: 'memory',
                        })
                      }
                      className="px-2.5 py-1.5 rounded-lg bg-emerald-700 hover:bg-emerald-600 text-white font-bold flex items-center gap-1 whitespace-nowrap cursor-pointer"
                    >
                      <Camera className="w-3.5 h-3.5" />
                      <span>Add Photo</span>
                    </button>
                  )}

                  {!activeReminder?.enabled && (
                    <button
                      type="button"
                      onClick={() => openReminderEditor(ritual, activeReminder)}
                      className={`px-2.5 py-1.5 rounded-lg border font-semibold flex items-center gap-1 whitespace-nowrap cursor-pointer ${
                        isEditingThisReminder
                          ? 'bg-orange-600 text-white border-orange-600'
                          : 'bg-white dark:bg-slate-900 text-slate-800 dark:text-slate-200 border-slate-300 dark:border-slate-700 hover:border-orange-500'
                      }`}
                    >
                      <Bell className="w-3.5 h-3.5 text-orange-600 dark:text-orange-400" />
                      <span>Remind</span>
                    </button>
                  )}

                  <button
                    type="button"
                    onClick={() => {
                      if (isTtsSpeaking && ttsActiveAlertId === ritual.id) {
                        stopTts();
                      } else {
                        speakSafetyAlert(
                          `${localizedTitle}. ${localizedSubtitle}. ${localizedTip}`,
                          ttsLanguage,
                          ritual.id
                        );
                      }
                    }}
                    className={`p-1.5 rounded-lg border cursor-pointer ${
                      isTtsSpeaking && ttsActiveAlertId === ritual.id
                        ? 'bg-red-600 text-white border-red-600'
                        : 'bg-white dark:bg-slate-900 text-slate-700 dark:text-amber-300 border-slate-300 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800'
                    }`}
                    title="Listen to ritual & safety guide"
                    aria-label="Listen to ritual guide"
                  >
                    <Volume2 className="w-3.5 h-3.5" />
                  </button>

                  {ritual.id === 'ritual-pavitra-snanam' && (
                    <button
                      type="button"
                      onClick={onBookSlot}
                      className="px-2 py-1.5 rounded-lg bg-orange-600 hover:bg-orange-700 text-white font-bold cursor-pointer flex items-center gap-1"
                    >
                      <Navigation className="w-3 h-3" />
                      <span>Book Dip</span>
                    </button>
                  )}

                  {ritual.id === 'ritual-sandhya-aarti' && (
                    <button
                      type="button"
                      onClick={() => onNavigateTab('audio')}
                      className="px-2 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-white font-semibold cursor-pointer"
                    >
                      Audio Guide
                    </button>
                  )}

                  {ritual.isCustom && (
                    <button
                      type="button"
                      onClick={() => handleDeleteCustom(ritual.id)}
                      className="p-1.5 rounded-lg text-slate-500 hover:text-red-600 dark:hover:text-red-400 cursor-pointer"
                      aria-label="Delete custom ritual"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {/* Consolidated Ritual Journal Panel for Active Sankalpa */}
      <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 space-y-3">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-2.5 border-b border-slate-200 dark:border-slate-800">
          <div>
            <h4 className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-2">
              <BookOpen className="w-4 h-4 text-blue-600 dark:text-blue-400" />
              <span>
                {getLocalizedText(
                  {
                    en: 'Ritual Journal & Personal Reflections',
                    te: 'నిత్య విధి జర్నల్ & వ్యక్తిగత భావాలు',
                    hi: 'अनुष्ठान डायरी एवं व्यक्तिगत अनुभव',
                    mr: 'विधी दैनंदिनी व वैयक्तिक अनुभव',
                  },
                  language
                )}{' '}
                ({sankalpaJournalEntries.length})
              </span>
            </h4>
            <p className="text-[11px] text-slate-600 dark:text-slate-400 mt-0.5">
              Reflections recorded for {activeSankalpa.pilgrimName} ({activeSankalpa.ghatName}) · Automatically saved offline.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={handleExportJournalPdf}
              disabled={isExportingPdf}
              title="Compile all past Ritual Journal entries, emotional tags, and photos into a clean printable PDF document"
              className="min-h-[38px] px-3.5 py-1.5 rounded-lg bg-slate-900 hover:bg-slate-800 dark:bg-blue-700 dark:hover:bg-blue-600 text-white text-xs font-bold flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-60"
            >
              <FileDown className="w-3.5 h-3.5" />
              <span>
                {isExportingPdf
                  ? 'Compiling PDF...'
                  : allPastJournalEntriesCount > 0
                  ? `PDF Export (${allPastJournalEntriesCount})`
                  : 'PDF Export'}
              </span>
            </button>
            {sankalpaJournalEntries.length > 0 && (
              <button
                type="button"
                onClick={handleExportJournalTxt}
                className="min-h-[38px] px-3 py-1.5 rounded-lg bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-800 dark:text-slate-200 text-xs font-bold flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer"
              >
                <Download className="w-3.5 h-3.5" />
                <span>Export (.txt)</span>
              </button>
            )}
          </div>
        </div>

        {journalPdfNotice && (
          <div
            role="status"
            className={`p-2.5 rounded-lg border text-xs font-semibold flex items-center justify-between gap-2 ${
              journalPdfNotice.tone === 'success'
                ? 'bg-emerald-50 dark:bg-emerald-950/60 border-emerald-300 dark:border-emerald-800 text-emerald-800 dark:text-emerald-200'
                : 'bg-red-50 dark:bg-red-950/60 border-red-300 dark:border-red-800 text-red-800 dark:text-red-200'
            }`}
          >
            <span className="flex items-center gap-1.5">
              {journalPdfNotice.tone === 'success' ? (
                <CheckCircle2 className="w-4 h-4 shrink-0" />
              ) : (
                <AlertTriangle className="w-4 h-4 shrink-0" />
              )}
              <span>{journalPdfNotice.text}</span>
            </span>
            <button
              type="button"
              onClick={() => setJournalPdfNotice(null)}
              aria-label="Dismiss PDF export confirmation"
              className="text-current opacity-70 hover:opacity-100 cursor-pointer"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        )}

        {sankalpaJournalEntries.length === 0 ? (
          <div className="p-4 rounded-lg bg-white dark:bg-slate-900 border border-dashed border-slate-300 dark:border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs">
            <span className="text-slate-600 dark:text-slate-400">
              No reflections recorded yet for {activeDateKey} under {activeSankalpa.pilgrimName}. Mark any ritual complete and click <strong>Write Journal</strong> to record your thoughts.
              {allPastJournalEntriesCount > 0 && (
                <>
                  {' '}
                  <strong className="text-slate-800 dark:text-slate-200">
                    {allPastJournalEntriesCount} past{' '}
                    {allPastJournalEntriesCount === 1 ? 'entry is' : 'entries are'} archived
                  </strong>{' '}
                  and ready in <strong>PDF Export</strong>.
                </>
              )}
            </span>
            {allRituals.some((r) => Boolean(completedMap[r.id])) && (
              <button
                type="button"
                onClick={() => {
                  const firstCompleted = allRituals.find((r) => Boolean(completedMap[r.id]));
                  if (firstCompleted) openJournalEditor(firstCompleted.id);
                }}
                className="px-3 py-1.5 rounded-lg bg-blue-700 hover:bg-blue-600 text-white font-bold flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer"
              >
                <PenLine className="w-3.5 h-3.5" />
                <span>Reflect on Completed Ritual</span>
              </button>
            )}
          </div>
        ) : (
          <div className="space-y-2.5">
            {sankalpaJournalEntries.map(({ ritual, entry }) => {
              const localizedTitle = getLocalizedText(ritual.title, language);
              return (
                <div
                  key={`journal-summary-${ritual.id}`}
                  className="p-3.5 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-2 text-xs"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="font-bold text-slate-900 dark:text-white">
                      {localizedTitle}
                    </div>
                    <div className="flex flex-wrap items-center gap-2 text-[11px] font-mono tabular-nums text-slate-500 dark:text-slate-400">
                      {entry.mood && (
                        <span className="font-sans font-semibold text-blue-700 dark:text-blue-400">
                          {entry.mood}
                        </span>
                      )}
                      {entry.mood && <span aria-hidden="true">·</span>}
                      <span>{entry.updatedAt}</span>
                      {entry.ghatName && (
                        <>
                          <span aria-hidden="true">·</span>
                          <span className="font-sans">{entry.ghatName}</span>
                        </>
                      )}
                      <button
                        type="button"
                        onClick={() =>
                          setAudioTargetRitual({
                            id: ritual.id,
                            title: localizedTitle,
                          })
                        }
                        className="font-sans px-2 py-0.5 rounded bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 font-semibold flex items-center gap-1 cursor-pointer"
                      >
                        <Mic className="w-3 h-3 text-orange-600 dark:text-orange-400" />
                        <span>{entry.audio ? 'Update Audio' : 'Record Audio'}</span>
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          setCameraTargetRitual({
                            id: ritual.id,
                            title: localizedTitle,
                            mode: 'journal',
                          })
                        }
                        className="font-sans px-2 py-0.5 rounded bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 font-semibold flex items-center gap-1 cursor-pointer"
                      >
                        <Camera className="w-3 h-3 text-blue-600 dark:text-blue-400" />
                        <span>{entry.photo ? 'Update Photo' : 'Attach Photo'}</span>
                      </button>
                    </div>
                  </div>

                  <div className="flex flex-col sm:flex-row sm:items-start gap-3">
                    {entry.photo && (
                      <button
                        type="button"
                        onClick={() =>
                          setLightboxMemory({
                            ritualTitle: `${localizedTitle} (Journal)`,
                            photo: entry.photo!,
                          })
                        }
                        className="w-24 h-18 rounded-lg overflow-hidden border border-slate-200 dark:border-slate-700 shrink-0 cursor-pointer bg-slate-100 dark:bg-slate-800"
                        title="View attached journal photo"
                      >
                        <img
                          src={entry.photo.dataUrl}
                          alt={`Journal photo for ${localizedTitle}`}
                          className="w-full h-full object-cover"
                        />
                      </button>
                    )}

                    <div className="min-w-0 flex-1 space-y-2">
                      {entry.reflection && (
                        <p className="text-slate-700 dark:text-slate-300 leading-relaxed whitespace-pre-wrap">
                          {entry.reflection}
                        </p>
                      )}
                      {entry.audio && (
                        <div className="p-2 rounded-lg bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 flex flex-col sm:flex-row sm:items-center gap-2">
                          <div className="flex items-center gap-1.5 text-[11px] font-semibold text-slate-700 dark:text-slate-300 shrink-0">
                            <Mic className="w-3.5 h-3.5 text-orange-600 dark:text-orange-400" />
                            <span className="font-mono tabular-nums">
                              {formatAudioDuration(entry.audio.durationSeconds)}
                            </span>
                          </div>
                          <audio
                            controls
                            src={entry.audio.dataUrl}
                            className="h-8 flex-1 min-w-[160px]"
                          />
                        </div>
                      )}
                      {entry.photo && (
                        <div className="text-[11px] font-mono tabular-nums text-slate-500 dark:text-slate-400">
                          Photo captured {entry.photo.capturedAt}
                          {entry.photo.caption ? ` · ${entry.photo.caption}` : ''}
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Camera Capture Modal for Completed Ritual Memory & Ritual Journal */}
      <RitualMemoryCameraModal
        isOpen={cameraTargetRitual !== null}
        ritualTitle={
          cameraTargetRitual
            ? cameraTargetRitual.mode === 'journal'
              ? `${cameraTargetRitual.title} · Journal`
              : cameraTargetRitual.title
            : ''
        }
        ghatName={activeSankalpa.ghatName}
        existingCaption={
          cameraTargetRitual
            ? cameraTargetRitual.mode === 'journal'
              ? editingJournalRitualId === cameraTargetRitual.id
                ? draftJournalPhoto?.caption || ''
                : dailyRitualRecord.journals?.[
                    getJournalKey(activeSankalpa.id, cameraTargetRitual.id)
                  ]?.photo?.caption || ''
              : dailyRitualRecord.memories?.[cameraTargetRitual.id]?.caption || ''
            : ''
        }
        onClose={() => setCameraTargetRitual(null)}
        onSaveMemory={(dataUrl, caption) => {
          if (!cameraTargetRitual) return;
          if (cameraTargetRitual.mode === 'journal') {
            const capturedPhoto: RitualMemoryPhoto = {
              dataUrl,
              capturedAt: new Date().toLocaleTimeString([], {
                hour: '2-digit',
                minute: '2-digit',
              }),
              caption: caption || undefined,
              ghatName: activeSankalpa.ghatName,
            };
            if (editingJournalRitualId === cameraTargetRitual.id) {
              setDraftJournalPhoto(capturedPhoto);
              showTempFeedback(
                'Camera photo attached to Ritual Journal draft. Click Save Reflection to store offline.'
              );
            } else {
              const existing =
                dailyRitualRecord.journals?.[
                  getJournalKey(activeSankalpa.id, cameraTargetRitual.id)
                ];
              saveRitualJournalEntry(
                cameraTargetRitual.id,
                existing?.reflection || caption || 'Captured ritual journal photo memory.',
                existing?.mood || 'Peaceful',
                activeSankalpa.id,
                activeSankalpa.ghatName,
                capturedPhoto
              );
              showTempFeedback('Camera photo attached to Ritual Journal & synced offline.');
            }
          } else {
            handleSaveMemory(cameraTargetRitual.id, dataUrl, caption);
          }
        }}
      />

      {/* Audio Reflection Recorder Modal for Ritual Journal */}
      <RitualAudioRecorderModal
        isOpen={audioTargetRitual !== null}
        ritualTitle={audioTargetRitual ? `${audioTargetRitual.title} · Journal` : ''}
        ghatName={activeSankalpa.ghatName}
        language={language}
        isOnline={isOnline}
        existingAudio={
          audioTargetRitual
            ? editingJournalRitualId === audioTargetRitual.id
              ? draftJournalAudio
              : dailyRitualRecord.journals?.[
                  getJournalKey(activeSankalpa.id, audioTargetRitual.id)
                ]?.audio || null
            : null
        }
        onClose={() => setAudioTargetRitual(null)}
        onSaveAudio={(capturedAudio, transcript) => {
          if (!audioTargetRitual) return;
          if (editingJournalRitualId === audioTargetRitual.id) {
            setDraftJournalAudio(capturedAudio);
            const updatedText = transcript
              ? mergeTranscriptText(draftJournalText, transcript)
              : draftJournalText;
            if (transcript) {
              setDraftJournalText(updatedText);
              saveRitualJournalEntry(
                audioTargetRitual.id,
                updatedText,
                draftJournalMood,
                activeSankalpa.id,
                activeSankalpa.ghatName,
                draftJournalPhoto,
                capturedAudio
              );
              const savedTime = new Date().toLocaleTimeString([], {
                hour: '2-digit',
                minute: '2-digit',
              });
              setAutoSavedNotice({
                ritualId: audioTargetRitual.id,
                timestamp: savedTime,
                engine: 'gemini',
              });
              showTempFeedback(
                'Voice reflection transcribed and auto-saved to your profile.'
              );
            } else {
              showTempFeedback(
                'Audio reflection attached to Ritual Journal draft. Click Save Reflection to store offline.'
              );
            }
          } else {
            const existing =
              dailyRitualRecord.journals?.[
                getJournalKey(activeSankalpa.id, audioTargetRitual.id)
              ];
            const nextReflection = transcript
              ? mergeTranscriptText(existing?.reflection || '', transcript)
              : existing?.reflection || '';
            saveRitualJournalEntry(
              audioTargetRitual.id,
              nextReflection,
              existing?.mood || 'Peaceful',
              activeSankalpa.id,
              activeSankalpa.ghatName,
              undefined,
              capturedAudio
            );
            showTempFeedback(
              transcript
                ? 'Voice reflection transcribed & saved to Ritual Journal profile.'
                : 'Audio reflection saved to Ritual Journal & synced to local vault.'
            );
          }
        }}
      />

      {/* Fullscreen Lightbox Viewer for Saved Digital Memory */}
      {lightboxMemory && (
        <div
          className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4"
          onClick={() => setLightboxMemory(null)}
        >
          <div
            className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl max-w-xl w-full overflow-hidden shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="px-5 py-3.5 bg-slate-50 dark:bg-slate-950 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between gap-3">
              <div className="min-w-0">
                <h4 className="text-sm font-bold text-slate-900 dark:text-white truncate">
                  {lightboxMemory.ritualTitle}
                </h4>
                <p className="text-[11px] font-mono tabular-nums text-slate-500 dark:text-slate-400">
                  {lightboxMemory.photo.capturedAt}
                  {lightboxMemory.photo.ghatName ? ` · ${lightboxMemory.photo.ghatName}` : ''}
                </p>
              </div>

              <button
                type="button"
                onClick={() => setLightboxMemory(null)}
                aria-label="Close memory preview"
                className="p-2 rounded-lg text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-4 bg-slate-950 flex items-center justify-center">
              <img
                src={lightboxMemory.photo.dataUrl}
                alt={`Full memory for ${lightboxMemory.ritualTitle}`}
                className="max-h-[65vh] w-auto rounded-lg object-contain"
              />
            </div>

            <div className="px-5 py-3.5 flex flex-wrap items-center justify-between gap-3 text-xs">
              <span className="text-slate-700 dark:text-slate-300 font-medium">
                {lightboxMemory.photo.caption || 'Personal Pushkar Pilgrimage Memory'}
              </span>

              <a
                href={lightboxMemory.photo.dataUrl}
                download={`pushkar-memory-${todayKey}.jpg`}
                className="min-h-[38px] px-3.5 py-2 bg-orange-600 hover:bg-orange-700 text-white rounded-xl font-bold flex items-center gap-1.5 whitespace-nowrap"
              >
                <Download className="w-3.5 h-3.5" />
                <span>Download Photo</span>
              </a>
            </div>
          </div>
        </div>
      )}
    </section>
  );
};

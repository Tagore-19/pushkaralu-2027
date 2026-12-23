import React, { useEffect, useRef, useState } from 'react';
import { usePushkar } from '../context/PushkarContext';
import { getLocalizedText } from '../lib/translations';
import {
  SpeechRecognitionInstance,
  getSpeechLocaleForLanguage,
  getSpeechRecognitionCtor,
} from '../lib/voiceDictation';
import {
  buildVoiceConfirmationSpeech,
  findNearestSafeGhat,
  parseVoiceNavigationCommand,
} from '../lib/voiceNavigationCommands';
import {
  Mic,
  Square,
  X,
  Navigation,
  AlertCircle,
  WifiOff,
  Bus,
  Ticket,
  Users,
  Volume2,
  Send,
  CheckCircle2,
  Radio,
} from 'lucide-react';

interface VoiceCommandModalProps {
  isOpen: boolean;
  onClose: () => void;
  activeTab: string;
  setActiveTab: (tab: string) => void;
  onOpenSettings: () => void;
}

export const VoiceCommandModal: React.FC<VoiceCommandModalProps> = ({
  isOpen,
  onClose,
  activeTab,
  setActiveTab,
  onOpenSettings,
}) => {
  const {
    ghats,
    language,
    iconicMode,
    toggleIconicMode,
    setSelectedGhat,
    setActiveRouteGhat,
    setShowSosModal,
    speakSafetyAlert,
  } = usePushkar();

  const [isListening, setIsListening] = useState(false);
  const [continuousMode, setContinuousMode] = useState(false);
  const [transcript, setTranscript] = useState('');
  const [manualInput, setManualInput] = useState('');
  const [feedback, setFeedback] = useState<{
    status: 'idle' | 'success' | 'error';
    message: string;
  }>({ status: 'idle', message: '' });

  const recognitionRef = useRef<SpeechRecognitionInstance | null>(null);
  const userStoppedRef = useRef(false);
  const continuousRef = useRef(continuousMode);
  continuousRef.current = continuousMode;

  const speechSupported = Boolean(getSpeechRecognitionCtor());

  const stopListening = () => {
    userStoppedRef.current = true;
    if (recognitionRef.current) {
      try {
        recognitionRef.current.stop();
      } catch {
        // ignore stop errors
      }
      recognitionRef.current = null;
    }
    setIsListening(false);
  };

  const getQuickCoords = (): Promise<{ lat: number; lng: number } | null> => {
    return new Promise((resolve) => {
      if (typeof navigator === 'undefined' || !('geolocation' in navigator)) {
        resolve(null);
        return;
      }
      const timer = window.setTimeout(() => resolve(null), 1600);
      navigator.geolocation.getCurrentPosition(
        (pos) => {
          window.clearTimeout(timer);
          resolve({ lat: pos.coords.latitude, lng: pos.coords.longitude });
        },
        () => {
          window.clearTimeout(timer);
          resolve(null);
        },
        { enableHighAccuracy: false, timeout: 1500, maximumAge: 60000 }
      );
    });
  };

  const executeCommandText = async (spokenText: string) => {
    const clean = spokenText.trim();
    if (!clean) return;

    const parsed = parseVoiceNavigationCommand(clean, ghats);

    if (parsed.intent === 'OPEN_SOS') {
      const msg = buildVoiceConfirmationSpeech('OPEN_SOS', language);
      setFeedback({ status: 'success', message: msg.display });
      speakSafetyAlert(msg.spoken, msg.ttsLang, 'voice-cmd-sos');
      stopListening();
      setShowSosModal(true);
      onClose();
      return;
    }

    if (parsed.intent === 'NEAREST_GHAT' || parsed.intent === 'SPECIFIC_GHAT') {
      let targetGhat = parsed.matchedGhat;
      let distanceLabel = '';

      if (!targetGhat) {
        const coords = await getQuickCoords();
        const nearest = findNearestSafeGhat(ghats, coords);
        targetGhat = nearest.ghat;
        distanceLabel = nearest.distanceLabel;
      } else {
        distanceLabel = `${targetGhat.waitTimeMins} min queue`;
      }

      const msg = buildVoiceConfirmationSpeech(
        parsed.intent,
        language,
        targetGhat,
        distanceLabel
      );
      setFeedback({ status: 'success', message: msg.display });
      speakSafetyAlert(msg.spoken, msg.ttsLang, 'voice-cmd-ghat');

      setSelectedGhat(targetGhat);

      const isOffline =
        typeof navigator !== 'undefined' ? !navigator.onLine : false;
      if (activeTab === 'offline-map' || isOffline) {
        setActiveTab('offline-map');
      } else {
        setActiveRouteGhat(targetGhat);
      }

      if (!continuousRef.current) {
        stopListening();
        window.setTimeout(() => onClose(), 550);
      }
      return;
    }

    const tabMap: Partial<Record<typeof parsed.intent, string>> = {
      OPEN_OFFLINE_MAP: 'offline-map',
      OPEN_EMERGENCY_GUIDE: 'emergency-guide',
      OPEN_LIVE_ROUTES: 'live-routes',
      OPEN_PARKING: 'parking',
      OPEN_PASSES: 'passes',
      OPEN_MISSING: 'missing',
      OPEN_AUDIO: 'audio',
      OPEN_TTS_ALERTS: 'tts-alerts',
      OPEN_PROFILE: 'profile',
      OPEN_GHATS_HOME: 'ghats',
    };

    const nextTab = tabMap[parsed.intent];
    if (nextTab) {
      const msg = buildVoiceConfirmationSpeech(parsed.intent, language);
      setFeedback({ status: 'success', message: msg.display });
      speakSafetyAlert(msg.spoken, msg.ttsLang, 'voice-cmd-nav');
      setActiveTab(nextTab);
      if (!continuousRef.current) {
        stopListening();
        window.setTimeout(() => onClose(), 500);
      }
      return;
    }

    if (parsed.intent === 'OPEN_SETTINGS') {
      const msg = buildVoiceConfirmationSpeech('OPEN_SETTINGS', language);
      setFeedback({ status: 'success', message: msg.display });
      speakSafetyAlert(msg.spoken, msg.ttsLang, 'voice-cmd-settings');
      stopListening();
      onClose();
      onOpenSettings();
      return;
    }

    if (parsed.intent === 'TOGGLE_ICONIC_MODE') {
      const msg = buildVoiceConfirmationSpeech('TOGGLE_ICONIC_MODE', language);
      setFeedback({ status: 'success', message: msg.display });
      speakSafetyAlert(msg.spoken, msg.ttsLang, 'voice-cmd-iconic');
      toggleIconicMode();
      if (!continuousRef.current) {
        stopListening();
        window.setTimeout(() => onClose(), 500);
      }
      return;
    }

    const fallback = buildVoiceConfirmationSpeech('UNKNOWN', language);
    setFeedback({ status: 'error', message: fallback.display });
    speakSafetyAlert(fallback.spoken, fallback.ttsLang, 'voice-cmd-unknown');
  };

  const startListening = () => {
    const Ctor = getSpeechRecognitionCtor();
    if (!Ctor) {
      setFeedback({
        status: 'error',
        message: getLocalizedText(
          {
            en: 'Microphone speech recognition unavailable in this browser. Tap a quick command or type below.',
            te: 'ఈ బ్రౌజర్‌లో మైక్ వాయిస్ కమాండ్ అందుబాటులో లేదు. కింది బటన్లు వాడండి.',
            hi: 'इस ब्राउज़र में माइक उपलब्ध नहीं है। नीचे दिए गए बटन का उपयोग करें।',
            mr: 'या ब्राउझरमध्ये माइक उपलब्ध नाही. खालील बटणे वापरा.',
          },
          language
        ),
      });
      return;
    }

    stopListening();
    userStoppedRef.current = false;

    const rec = new Ctor();
    rec.lang = getSpeechLocaleForLanguage(language);
    rec.interimResults = true;
    rec.continuous = continuousRef.current;

    rec.onresult = (event) => {
      let latest = '';
      let isFinal = false;
      for (let i = event.resultIndex; i < event.results.length; i++) {
        const res = event.results[i];
        latest += res[0]?.transcript || '';
        if (res.isFinal) isFinal = true;
      }
      setTranscript(latest.trim());
      if (isFinal && latest.trim()) {
        executeCommandText(latest.trim());
      }
    };

    rec.onerror = (ev) => {
      setIsListening(false);
      if (ev.error === 'not-allowed' || ev.error === 'service-not-allowed') {
        setFeedback({
          status: 'error',
          message:
            'Microphone permission blocked. Allow microphone access or use the quick voice buttons below.',
        });
      } else if (ev.error !== 'aborted' && ev.error !== 'no-speech') {
        setFeedback({
          status: 'error',
          message: `Voice input error (${ev.error}). Try speaking again or tap a command.`,
        });
      }
    };

    rec.onend = () => {
      if (continuousRef.current && !userStoppedRef.current) {
        try {
          rec.start();
          return;
        } catch {
          // fall through
        }
      }
      setIsListening(false);
    };

    recognitionRef.current = rec;
    setTranscript('');
    setFeedback({ status: 'idle', message: '' });
    try {
      rec.start();
      setIsListening(true);
    } catch {
      setIsListening(false);
    }
  };

  useEffect(() => {
    if (!isOpen) {
      stopListening();
      return;
    }
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKey);

    // Auto-start listening for true hands-free crowd navigation
    if (speechSupported) {
      startListening();
    }

    return () => {
      window.removeEventListener('keydown', handleKey);
      stopListening();
    };
  }, [isOpen]);

  if (!isOpen) return null;

  const heading = getLocalizedText(
    {
      en: 'Hands-Free Voice Navigation',
      te: 'వాయిస్ కమాండ్ నావిగేషన్',
      hi: 'वॉइस कमांड नेविगेशन',
      mr: 'व्हॉइस कमांड नेव्हिगेशन',
    },
    language
  );

  const hintText = getLocalizedText(
    {
      en: 'Say "Take me to the nearest Ghat", "Open SOS", "Offline Map", or "Parking".',
      te: '"దగ్గరలో ఉన్న ఘాట్ కి తీసుకెళ్ళు" లేదా "SOS తెరువు" అని చెప్పండి.',
      hi: '"नजदीकी घाट ले चलो", "एसओएस खोलो", या "ऑफ़लाइन मैप" बोलें।',
      mr: '"जवळच्या घाटावर न्या" किंवा "SOS उघडा" असे बोला.',
    },
    language
  );

  const quickCommands = [
    {
      phrase: 'Take me to the nearest Ghat',
      label: getLocalizedText(
        {
          en: 'Take me to the nearest Ghat',
          te: 'సమీప ఘాట్‌కు దారి',
          hi: 'नजदीकी घाट ले चलो',
          mr: 'जवळचा घाट मार्ग',
        },
        language
      ),
      icon: Navigation,
      style:
        'bg-emerald-50 dark:bg-emerald-950/60 border-emerald-300 dark:border-emerald-700 text-emerald-800 dark:text-emerald-200',
    },
    {
      phrase: 'Open SOS',
      label: getLocalizedText(
        {
          en: 'Open SOS Emergency',
          te: 'SOS అత్యవసర సహాయం',
          hi: 'SOS आपातकाल खोलें',
          mr: 'SOS मदत उघडा',
        },
        language
      ),
      icon: AlertCircle,
      style:
        'bg-red-50 dark:bg-red-950/60 border-red-300 dark:border-red-700 text-red-800 dark:text-red-200',
    },
    {
      phrase: 'Open Offline Map',
      label: getLocalizedText(
        {
          en: 'Open Offline Map',
          te: 'ఆఫ్‌లైన్ మ్యాప్',
          hi: 'ऑफ़लाइन मैप',
          mr: 'ऑफलाइन नकाशा',
        },
        language
      ),
      icon: WifiOff,
      style:
        'bg-blue-50 dark:bg-blue-950/60 border-blue-300 dark:border-blue-700 text-blue-800 dark:text-blue-200',
    },
    {
      phrase: 'Open Parking and Shuttles',
      label: getLocalizedText(
        {
          en: 'Parking & Free Buses',
          te: 'పార్కింగ్ & బస్సులు',
          hi: 'पार्किंग और बस',
          mr: 'पार्किंग व बस',
        },
        language
      ),
      icon: Bus,
      style:
        'bg-orange-50 dark:bg-orange-950/60 border-orange-300 dark:border-orange-700 text-orange-800 dark:text-orange-200',
    },
    {
      phrase: 'Open Holy Dip Pass',
      label: getLocalizedText(
        {
          en: 'My Holy Dip Pass',
          te: 'నా స్నాన పాస్',
          hi: 'मेरा स्नान पास',
          mr: 'माझा स्नान पास',
        },
        language
      ),
      icon: Ticket,
      style:
        'bg-slate-100 dark:bg-slate-800 border-slate-300 dark:border-slate-700 text-slate-800 dark:text-slate-200',
    },
    {
      phrase: 'Open Lost and Found',
      label: getLocalizedText(
        {
          en: 'Lost & Found Desk',
          te: 'తప్పిపోయిన వారి సహాయం',
          hi: 'खोया-पाया केंद्र',
          mr: 'हरवलेले मदत केंद्र',
        },
        language
      ),
      icon: Users,
      style:
        'bg-amber-50 dark:bg-amber-950/60 border-amber-300 dark:border-amber-700 text-amber-800 dark:text-amber-200',
    },
  ];

  return (
    <div
      className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label={heading}
        onClick={(e) => e.stopPropagation()}
        className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl max-w-lg w-full shadow-2xl overflow-hidden my-6 animate-in zoom-in-95 duration-150"
      >
        {/* Header */}
        <div className="p-4 sm:p-5 bg-slate-50 dark:bg-slate-950 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <div
              className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${
                isListening
                  ? 'bg-red-600 text-white'
                  : 'bg-orange-100 dark:bg-orange-950/60 text-orange-600 dark:text-orange-400'
              }`}
            >
              <Mic className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-base font-bold text-slate-900 dark:text-white tracking-tight">
                {heading}
              </h2>
              {!iconicMode && (
                <p className="text-xs text-slate-600 dark:text-slate-400">
                  {hintText}
                </p>
              )}
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close voice command panel"
            className="p-2 min-w-[40px] min-h-[40px] flex items-center justify-center text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white rounded-lg hover:bg-slate-200/70 dark:hover:bg-slate-800 cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-5 space-y-5">
          {/* Primary Hands-Free Mic Trigger + Continuous Toggle */}
          <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 flex flex-col items-center text-center gap-3">
            <button
              type="button"
              onClick={isListening ? stopListening : startListening}
              aria-label={isListening ? 'Stop listening' : 'Start listening'}
              className={`w-20 h-20 rounded-full flex items-center justify-center transition-all cursor-pointer shadow-md ${
                isListening
                  ? 'bg-red-600 hover:bg-red-500 text-white ring-4 ring-red-500/30'
                  : 'bg-orange-600 hover:bg-orange-500 text-white'
              }`}
            >
              {isListening ? (
                <Square className="w-7 h-7" />
              ) : (
                <Mic className="w-8 h-8" />
              )}
            </button>

            <div className="space-y-1">
              <div className="text-sm font-bold text-slate-900 dark:text-white">
                {isListening
                  ? 'Listening... Speak now'
                  : 'Tap microphone to speak command'}
              </div>
              <div className="text-xs font-mono text-slate-600 dark:text-slate-400 min-h-[18px]">
                {transcript ? `"${transcript}"` : `Speech locale: ${getSpeechLocaleForLanguage(language)}`}
              </div>
            </div>

            <label className="inline-flex items-center gap-2 text-xs font-semibold text-slate-700 dark:text-slate-300 cursor-pointer select-none pt-1">
              <input
                type="checkbox"
                checked={continuousMode}
                onChange={(e) => {
                  setContinuousMode(e.target.checked);
                  continuousRef.current = e.target.checked;
                }}
                className="rounded border-slate-300 text-orange-600 focus:ring-orange-500"
              />
              <Radio className="w-3.5 h-3.5 text-orange-600 dark:text-orange-400" />
              <span>Keep listening continuously (hands-free walking)</span>
            </label>
          </div>

          {/* Feedback Status */}
          {feedback.status !== 'idle' && (
            <div
              className={`p-3 rounded-xl border text-xs font-semibold flex items-center gap-2 ${
                feedback.status === 'success'
                  ? 'bg-emerald-50 dark:bg-emerald-950/60 border-emerald-300 dark:border-emerald-700 text-emerald-800 dark:text-emerald-200'
                  : 'bg-amber-50 dark:bg-amber-950/60 border-amber-300 dark:border-amber-700 text-amber-800 dark:text-amber-200'
              }`}
            >
              {feedback.status === 'success' ? (
                <CheckCircle2 className="w-4 h-4 shrink-0" />
              ) : (
                <Volume2 className="w-4 h-4 shrink-0" />
              )}
              <span>{feedback.message}</span>
            </div>
          )}

          {/* Quick-Tap Voice Phrases (Fallback for noisy crowds / desktop testing) */}
          <div className="space-y-2">
            {!iconicMode && (
              <div className="text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                Tap to Test or Trigger Command
              </div>
            )}
            <div className="grid grid-cols-2 gap-2.5">
              {quickCommands.map((cmd) => {
                const Icon = cmd.icon;
                return (
                  <button
                    key={cmd.phrase}
                    type="button"
                    onClick={() => executeCommandText(cmd.phrase)}
                    aria-label={cmd.label}
                    className={`min-h-[48px] p-3 rounded-xl border text-left text-xs font-bold flex items-center gap-2.5 transition-colors cursor-pointer ${cmd.style}`}
                  >
                    <Icon className={`${iconicMode ? 'w-6 h-6 mx-auto' : 'w-4 h-4'} shrink-0`} />
                    {!iconicMode && <span className="leading-snug">{cmd.label}</span>}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Type Spoken Command Fallback */}
          {!iconicMode && (
            <form
              onSubmit={(e) => {
                e.preventDefault();
                if (manualInput.trim()) {
                  executeCommandText(manualInput);
                  setManualInput('');
                }
              }}
              className="flex items-center gap-2 pt-2 border-t border-slate-200 dark:border-slate-800"
            >
              <input
                type="text"
                value={manualInput}
                onChange={(e) => setManualInput(e.target.value)}
                placeholder='Type command e.g. "Take me to the nearest Ghat"'
                className="flex-1 px-3 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 text-xs text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-orange-500"
              />
              <button
                type="submit"
                className="min-h-[42px] px-4 py-2 rounded-xl bg-orange-600 hover:bg-orange-500 text-white text-xs font-bold flex items-center gap-1.5 cursor-pointer shrink-0"
              >
                <Send className="w-3.5 h-3.5" />
                <span>Run</span>
              </button>
            </form>
          )}
        </div>
      </div>
    </div>
  );
};

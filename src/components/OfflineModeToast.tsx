import React, { useEffect, useRef, useState } from 'react';
import { usePushkar } from '../context/PushkarContext';
import { getLocalizedText } from '../lib/translations';
import {
  WifiOff,
  Wifi,
  Map,
  Ticket,
  BookHeart,
  QrCode,
  AlertCircle,
  ChevronDown,
  ChevronUp,
  ArrowUpRight,
} from 'lucide-react';

interface OfflineModeToastProps {
  activeTab: string;
  onNavigateTab: (tab: string) => void;
}

export const OfflineModeToast: React.FC<OfflineModeToastProps> = ({
  activeTab,
  onNavigateTab,
}) => {
  const {
    isOnline,
    pendingSyncCount,
    mode,
    isAuthorityAuthorized,
    language,
    iconicMode,
    setShowSosModal,
  } = usePushkar();

  const [isMinimized, setIsMinimized] = useState(false);
  const [showReconnectedNotice, setShowReconnectedNotice] = useState(false);
  const wasOfflineRef = useRef<boolean>(!isOnline);

  useEffect(() => {
    if (!isOnline) {
      wasOfflineRef.current = true;
      setShowReconnectedNotice(false);
      setIsMinimized(false);
      return;
    }

    if (wasOfflineRef.current && isOnline) {
      wasOfflineRef.current = false;
      setShowReconnectedNotice(true);
      const timer = window.setTimeout(() => {
        setShowReconnectedNotice(false);
      }, 4500);
      return () => window.clearTimeout(timer);
    }
  }, [isOnline]);

  // Brief confirmation when connectivity returns
  if (isOnline && showReconnectedNotice) {
    return (
      <aside
        role="status"
        aria-live="polite"
        className="fixed right-4 bottom-20 xl:bottom-5 z-50 w-[calc(100vw-2rem)] max-w-sm rounded-2xl border border-emerald-300 dark:border-emerald-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 shadow-lg p-3.5 transition-all duration-200"
      >
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-9 h-9 rounded-xl bg-emerald-100 dark:bg-emerald-950/70 text-emerald-700 dark:text-emerald-300 flex items-center justify-center shrink-0">
              <Wifi className="w-4 h-4" />
            </div>
            <div className="min-w-0">
              <div className="text-sm font-bold text-slate-900 dark:text-white truncate">
                {getLocalizedText(
                  {
                    en: 'Connection Restored',
                    te: 'ఇంటర్నెట్ తిరిగి వచ్చింది',
                    hi: 'इंटरनेट कनेक्शन बहाल',
                    mr: 'इंटरनेट पुन्हा सुरू झाले',
                  },
                  language
                )}
              </div>
              <div className="text-xs text-slate-600 dark:text-slate-400 truncate">
                {getLocalizedText(
                  {
                    en: 'Live Ghat updates and cloud sync resumed',
                    te: 'లైవ్ ఘాట్ అప్‌డేట్‌లు తిరిగి ప్రారంభమయ్యాయి',
                    hi: 'लाइव घाट अपडेट और सिंक फिर से शुरू',
                    mr: 'लाइव्ह घाट अपडेट्स पुन्हा सुरू झाले',
                  },
                  language
                )}
              </div>
            </div>
          </div>
          <button
            type="button"
            onClick={() => setShowReconnectedNotice(false)}
            aria-label="Dismiss connection notice"
            className="min-h-[40px] px-2.5 text-xs font-semibold text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer shrink-0"
          >
            OK
          </button>
        </div>
      </aside>
    );
  }

  if (isOnline) return null;

  const isCommandMode = mode === 'command' && isAuthorityAuthorized;

  const offlineFeatures = isCommandMode
    ? [
        {
          id: 'gate-scanner',
          icon: QrCode,
          label: getLocalizedText(
            {
              en: 'Gate QR Scanner',
              te: 'గేట్ QR స్కానర్',
              hi: 'गेट QR स्कैनर',
              mr: 'गेट QR स्कॅनर',
            },
            language
          ),
          onClick: () => onNavigateTab('gate-scanner'),
        },
        {
          id: 'offline-map',
          icon: Map,
          label: getLocalizedText(
            {
              en: 'Offline Vector Map',
              te: 'ఆఫ్‌లైన్ మ్యాప్',
              hi: 'ऑफ़लाइन मानचित्र',
              mr: 'ऑफलाइन नकाशा',
            },
            language
          ),
          onClick: () => onNavigateTab('offline-map'),
        },
        {
          id: 'emergency-guide',
          icon: BookHeart,
          label: getLocalizedText(
            {
              en: 'Emergency Guide',
              te: 'అత్యవసర గైడ్',
              hi: 'आपातकालीन गाइड',
              mr: 'आणीबाणी मार्गदर्शक',
            },
            language
          ),
          onClick: () => onNavigateTab('emergency-guide'),
        },
      ]
    : [
        {
          id: 'offline-map',
          icon: Map,
          label: getLocalizedText(
            {
              en: 'Offline Map',
              te: 'ఆఫ్‌లైన్ మ్యాప్',
              hi: 'ऑफ़लाइन मैप',
              mr: 'ऑफलाइन नकाशा',
            },
            language
          ),
          onClick: () => onNavigateTab('offline-map'),
        },
        {
          id: 'passes',
          icon: Ticket,
          label: getLocalizedText(
            {
              en: 'My QR Passes',
              te: 'నా QR పాస్‌లు',
              hi: 'मेरे QR पास',
              mr: 'माझे QR पास',
            },
            language
          ),
          onClick: () => onNavigateTab('passes'),
        },
        {
          id: 'emergency-guide',
          icon: BookHeart,
          label: getLocalizedText(
            {
              en: 'Emergency Guide',
              te: 'అత్యవసర గైడ్',
              hi: 'आपातकालीन गाइड',
              mr: 'आणीबाणी गाइड',
            },
            language
          ),
          onClick: () => onNavigateTab('emergency-guide'),
        },
        {
          id: 'sos-queue',
          icon: AlertCircle,
          label: getLocalizedText(
            {
              en: 'Queue SOS Alert',
              te: 'SOS సిద్ధం చేయండి',
              hi: 'SOS अलर्ट कतार',
              mr: 'SOS रांगेत ठेवा',
            },
            language
          ),
          onClick: () => setShowSosModal(true),
        },
      ];

  const offlineTitle = getLocalizedText(
    {
      en: 'Offline Mode',
      te: 'ఆఫ్‌లైన్ మోడ్ (Offline Mode)',
      hi: 'ऑफ़लाइन मोड (Offline Mode)',
      mr: 'ऑफलाइन मोड (Offline Mode)',
    },
    language
  );

  const offlineDescription = getLocalizedText(
    {
      en: 'No internet connection detected. Core Ghat tools remain ready on your device:',
      te: 'ఇంటర్నెట్ కనెక్షన్ లేదు. ఈ ముఖ్య ఆఫ్‌లైన్ సేవలు మీ ఫోన్‌లో పనిచేస్తాయి:',
      hi: 'इंटरनेट कनेक्शन नहीं है। ये आवश्यक ऑफ़लाइन सुविधाएँ डिवाइस पर उपलब्ध हैं:',
      mr: 'इंटरनेट कनेक्शन नाही. खालील आवश्यक ऑफलाइन सुविधा डिव्हाइसवर उपलब्ध आहेत:',
    },
    language
  );

  // Compact persistent corner bar when minimized by the user
  if (isMinimized) {
    return (
      <aside
        role="status"
        aria-live="assertive"
        className="fixed right-4 bottom-20 xl:bottom-5 z-50 rounded-2xl border border-amber-400 dark:border-amber-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 shadow-lg transition-all duration-200"
      >
        <button
          type="button"
          onClick={() => setIsMinimized(false)}
          aria-label="Expand Offline Mode features"
          className="min-h-[44px] px-3.5 py-2 flex items-center gap-2.5 text-xs font-bold cursor-pointer whitespace-nowrap"
        >
          <WifiOff className="w-4 h-4 text-amber-700 dark:text-amber-400 shrink-0" />
          <span>{offlineTitle}</span>
          {pendingSyncCount > 0 && (
            <>
              <span aria-hidden="true" className="text-slate-400 dark:text-slate-600">
                ·
              </span>
              <span className="font-mono tabular-nums text-amber-700 dark:text-amber-300">
                {pendingSyncCount} queued
              </span>
            </>
          )}
          <ChevronUp className="w-4 h-4 text-slate-500 dark:text-slate-400 shrink-0" />
        </button>
      </aside>
    );
  }

  return (
    <aside
      role="status"
      aria-live="assertive"
      aria-label="Offline Mode persistent notice"
      className="fixed right-4 bottom-20 xl:bottom-5 z-50 w-[calc(100vw-2rem)] max-w-sm rounded-2xl border border-amber-400 dark:border-amber-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 shadow-xl p-4 space-y-3 transition-all duration-200"
    >
      {/* Header Row */}
      <div className="flex items-start justify-between gap-3">
        <div className="flex items-start gap-3 min-w-0">
          <div className="w-10 h-10 rounded-xl bg-amber-100 dark:bg-amber-950/70 text-amber-800 dark:text-amber-300 flex items-center justify-center shrink-0 border border-amber-300 dark:border-amber-800">
            <WifiOff className="w-5 h-5" />
          </div>
          <div className="min-w-0">
            <div className="flex items-center gap-2 flex-wrap">
              <h2 className="text-sm font-bold text-slate-900 dark:text-white leading-tight">
                {offlineTitle}
              </h2>
              {pendingSyncCount > 0 && (
                <span className="text-[11px] font-mono tabular-nums text-amber-800 dark:text-amber-300">
                  · {pendingSyncCount}{' '}
                  {getLocalizedText(
                    { en: 'queued', te: 'క్యూలో', hi: 'कतार में', mr: 'रांगेत' },
                    language
                  )}
                </span>
              )}
            </div>
            {!iconicMode && (
              <p className="text-xs text-slate-600 dark:text-slate-300 mt-1 leading-snug">
                {offlineDescription}
              </p>
            )}
          </div>
        </div>

        <button
          type="button"
          onClick={() => setIsMinimized(true)}
          aria-label="Minimize Offline Mode panel"
          title="Minimize"
          className="min-w-[40px] min-h-[40px] -mt-1 -mr-1 rounded-xl text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800 flex items-center justify-center cursor-pointer shrink-0 transition-colors"
        >
          <ChevronDown className="w-4 h-4" />
        </button>
      </div>

      {/* Suggested Available Offline Features */}
      <div className="grid grid-cols-2 gap-2">
        {offlineFeatures.map((feat) => {
          const Icon = feat.icon;
          const isCurrent = activeTab === feat.id;
          return (
            <button
              key={feat.id}
              type="button"
              onClick={feat.onClick}
              aria-label={feat.label}
              title={feat.label}
              className={`min-h-[44px] px-3 py-2 rounded-xl border text-left text-xs font-semibold flex items-center justify-between gap-2 transition-colors cursor-pointer ${
                isCurrent
                  ? 'bg-orange-600 border-orange-700 text-white'
                  : 'bg-slate-50 dark:bg-slate-800/80 border-slate-200 dark:border-slate-700 text-slate-800 dark:text-slate-100 hover:border-amber-500 dark:hover:border-amber-500'
              }`}
            >
              <span className="flex items-center gap-2 min-w-0">
                <Icon
                  className={`w-4 h-4 shrink-0 ${
                    isCurrent
                      ? 'text-white'
                      : feat.id === 'sos-queue' || feat.id === 'emergency-guide'
                      ? 'text-red-600 dark:text-red-400'
                      : 'text-amber-700 dark:text-amber-400'
                  }`}
                />
                {!iconicMode && <span className="truncate">{feat.label}</span>}
              </span>
              {!isCurrent && <ArrowUpRight className="w-3.5 h-3.5 opacity-60 shrink-0" />}
            </button>
          );
        })}
      </div>

      {/* Quiet Sync Note */}
      {!iconicMode && (
        <div className="text-[11px] text-slate-500 dark:text-slate-400 flex items-center justify-between gap-2 pt-1 border-t border-slate-200 dark:border-slate-800">
          <span>
            {getLocalizedText(
              {
                en: 'Changes save locally and auto-sync online',
                te: 'మార్పులు సేవ్ అవుతాయి, నెట్ వచ్చినపుడు సింక్ అవుతాయి',
                hi: 'बदलाव स्थानीय रूप से सहेजे जाते हैं',
                mr: 'बदल डिव्हाइसवर जतन केले जातात',
              },
              language
            )}
          </span>
          <span className="font-mono tabular-nums shrink-0">1077 · 112</span>
        </div>
      )}
    </aside>
  );
};

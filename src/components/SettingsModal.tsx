import React, { useEffect } from 'react';
import { usePushkar } from '../context/PushkarContext';
import { LANGUAGE_OPTIONS, getLocalizedText } from '../lib/translations';
import { Language, SafetyTtsLanguage } from '../types';
import {
  X,
  Settings,
  Eye,
  Bell,
  Sun,
  Moon,
  LayoutGrid,
  Globe,
  CheckCircle2,
  Volume2,
} from 'lucide-react';

interface SettingsModalProps {
  isOpen: boolean;
  onClose: () => void;
}

const MODAL_LANGUAGES: Language[] = ['te', 'hi', 'en'];

const LANGUAGE_VOICE_SAMPLE: Record<Language, { text: string; ttsLang: SafetyTtsLanguage }> = {
  te: {
    text: 'నమస్కారం యాత్రికుడా. పుష్కర సహాయక్ యాప్ తెలుగు భాషలో సిద్ధంగా ఉంది.',
    ttsLang: 'te',
  },
  hi: {
    text: 'नमस्ते यात्री। पुष्कर सहायक ऐप अब हिन्दी भाषा में तैयार है।',
    ttsLang: 'hi',
  },
  en: {
    text: 'Welcome pilgrim. Pushkar Sahayak is now active in English.',
    ttsLang: 'en',
  },
  mr: {
    text: 'नमस्कार यात्रेकरू. पुष्कर सहायक अ‍ॅप मराठीत तयार आहे.',
    ttsLang: 'mr',
  },
};

export const SettingsModal: React.FC<SettingsModalProps> = ({ isOpen, onClose }) => {
  const {
    language,
    setLanguage,
    accessibilityMode,
    toggleAccessibilityMode,
    iconicMode,
    toggleIconicMode,
    theme,
    toggleTheme,
    notificationsEnabled,
    requestNotificationPermission,
    pushNotifications,
    speakSafetyAlert,
    t,
  } = usePushkar();

  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const modalLanguageOptions = MODAL_LANGUAGES.map(
    (code) => LANGUAGE_OPTIONS.find((opt) => opt.code === code)!
  ).filter(Boolean);

  const handleLanguageToggle = (code: Language) => {
    setLanguage(code);
  };

  const handleVoiceSample = (e: React.MouseEvent, code: Language) => {
    e.stopPropagation();
    setLanguage(code);
    const sample = LANGUAGE_VOICE_SAMPLE[code] || LANGUAGE_VOICE_SAMPLE.en;
    speakSafetyAlert(sample.text, sample.ttsLang, `settings-lang-preview-${code}`);
  };

  const savedLabel = getLocalizedText(
    {
      en: 'Saved in browser',
      te: 'బ్రౌజర్‌లో సేవ్ చేయబడింది',
      hi: 'ब्राउज़र में सहेजा गया',
      mr: 'ब्राउझरमध्ये जतन केले',
    },
    language
  );

  const iconicTitle = getLocalizedText(
    {
      en: 'Iconic Mode (Symbol-First Navigation)',
      te: 'ఐకానిక్ మోడ్ (బొమ్మల నావిగేషన్)',
      hi: 'आइकॉनिक मोड (प्रतीक-आधारित नेविगेशन)',
      mr: 'आयकॉनिक मोड (चिन्ह-आधारित नेव्हिगेशन)',
    },
    language
  );

  const iconicDesc = getLocalizedText(
    {
      en: 'Replaces text labels across the app with large, high-contrast icons and voice buttons so illiterate or visually impaired pilgrims can navigate without reading text.',
      te: 'చదవలేని లేదా కంటి చూపు తక్కువగా ఉన్న యాత్రికులు సులభంగా వాడటానికి టెక్స్ట్ స్థానంలో పెద్ద ఐకాన్లు మరియు వాయిస్ బటన్లను చూపిస్తుంది.',
      hi: 'कम पढ़े-लिखे या दृष्टिबाधित तीर्थयात्रियों की सुविधा के लिए पूरे ऐप में टेक्स्ट की जगह बड़े आइकन और वॉइस बटन दिखाता है।',
      mr: 'निरक्षर किंवा दृष्टीदोष असलेल्या यात्रेकरूंसाठी संपूर्ण अ‍ॅपमध्ये मजकुराऐवजी मोठी चिन्हे आणि आवाज बटणे दाखवते.',
    },
    language
  );

  const currentStateLabel = getLocalizedText(
    {
      en: 'Current State:',
      te: 'ప్రస్తుత స్థితి:',
      hi: 'वर्तमान स्थिति:',
      mr: 'सध्याची स्थिती:',
    },
    language
  );

  const queuedAdvisoriesLabel = getLocalizedText(
    {
      en: 'Recent queued advisories:',
      te: 'ఇటీవలి హెచ్చరికలు:',
      hi: 'हाल की सचेत सूचनाएँ:',
      mr: 'अलीकडील सूचना:',
    },
    language
  );

  const alertsUnit = getLocalizedText(
    {
      en: 'alerts',
      te: 'హెచ్చరికలు',
      hi: 'अलर्ट',
      mr: 'सूचना',
    },
    language
  );

  const appearanceDesc = getLocalizedText(
    {
      en: 'Night safety / High sunlight contrast',
      te: 'రాత్రి భద్రత / ఎండలో స్పష్టమైన కాంట్రాస్ట్',
      hi: 'रात्रि सुरक्षा / तेज़ धूप में स्पष्ट कंट्रास्ट',
      mr: 'रात्रीची सुरक्षा / उन्हात स्पष्ट कॉन्ट्रास्ट',
    },
    language
  );

  return (
    <div
      className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto"
      onClick={onClose}
    >
      <div
        className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl max-w-xl w-full shadow-2xl overflow-hidden my-6 animate-in zoom-in-95 duration-150"
        role="dialog"
        aria-modal="true"
        aria-label={t.settingsTitle}
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="p-5 bg-slate-50 dark:bg-slate-950 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="p-2 rounded-xl bg-orange-100 dark:bg-orange-500/15 text-orange-600 dark:text-orange-400">
              <Settings className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-base font-bold text-slate-900 dark:text-white tracking-tight">
                {t.settingsTitle}
              </h2>
              <p className="text-xs text-slate-600 dark:text-slate-400">
                {t.settingsSubtitle}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="p-2 min-w-[40px] min-h-[40px] flex items-center justify-center text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white rounded-lg hover:bg-slate-200/70 dark:hover:bg-slate-800 transition-colors cursor-pointer"
            aria-label="Close settings"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Settings Body */}
        <div className="p-5 sm:p-6 space-y-5 max-h-[75vh] overflow-y-auto">
          {/* Language Selection Toggle (Telugu / Hindi / English) persisted in browser localStorage */}
          <section
            aria-labelledby="settings-language-heading"
            className="p-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950/60 space-y-3"
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Globe className="w-4 h-4 text-orange-600 dark:text-orange-400 shrink-0" />
                <h3
                  id="settings-language-heading"
                  className="text-sm font-bold text-slate-900 dark:text-white"
                >
                  {t.languageSelectTitle}
                </h3>
              </div>
              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-emerald-50 dark:bg-emerald-950/50 border border-emerald-200 dark:border-emerald-800 text-[11px] font-semibold text-emerald-700 dark:text-emerald-300">
                <CheckCircle2 className="w-3 h-3" />
                {savedLabel}
              </span>
            </div>

            <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
              {t.languageSelectDesc}
            </p>

            {/* Tactile Segmented Toggle: Telugu, Hindi, English */}
            <div
              role="radiogroup"
              aria-label={t.languageSelectTitle}
              className="grid grid-cols-1 sm:grid-cols-3 gap-2.5"
            >
              {modalLanguageOptions.map((opt) => {
                const isSelected = language === opt.code;
                return (
                  <div
                    key={opt.code}
                    role="radio"
                    aria-checked={isSelected}
                    tabIndex={0}
                    onClick={() => handleLanguageToggle(opt.code)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' || e.key === ' ') {
                        e.preventDefault();
                        handleLanguageToggle(opt.code);
                      }
                    }}
                    className={`p-3 rounded-xl border text-left transition-all cursor-pointer select-none flex flex-col justify-between gap-2 min-h-[88px] focus:outline-none focus-visible:ring-2 focus-visible:ring-orange-500 ${
                      isSelected
                        ? 'bg-orange-50 dark:bg-orange-950/50 border-orange-500 ring-2 ring-orange-500/25 text-slate-950 dark:text-white shadow-sm'
                        : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800 hover:border-orange-300 dark:hover:border-slate-700 text-slate-800 dark:text-slate-200'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <div className="text-base font-extrabold leading-tight tracking-tight">
                          {opt.nativeName}
                        </div>
                        <div className="text-xs font-medium text-slate-500 dark:text-slate-400 mt-0.5">
                          {opt.name}
                        </div>
                      </div>

                      <span
                        className={`w-5 h-5 rounded-full flex items-center justify-center shrink-0 mt-0.5 ${
                          isSelected
                            ? 'bg-orange-600 text-white'
                            : 'border border-slate-300 dark:border-slate-600 bg-slate-50 dark:bg-slate-800'
                        }`}
                      >
                        {isSelected && <CheckCircle2 className="w-3.5 h-3.5" />}
                      </span>
                    </div>

                    <div className="flex items-center justify-between pt-2 border-t border-slate-200/80 dark:border-slate-800">
                      <span className="text-[10px] font-mono font-bold px-1.5 py-0.5 rounded bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300">
                        {opt.shortCode} · {opt.speechLocale}
                      </span>

                      <button
                        type="button"
                        onClick={(e) => handleVoiceSample(e, opt.code)}
                        aria-label={`Listen to ${opt.name} sample`}
                        title={`Listen in ${opt.nativeName}`}
                        className="p-1.5 rounded-lg bg-slate-100 dark:bg-slate-800 hover:bg-orange-100 dark:hover:bg-orange-900/50 text-slate-600 dark:text-slate-300 hover:text-orange-700 dark:hover:text-orange-300 transition-colors cursor-pointer"
                      >
                        <Volume2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </section>

          {/* Iconic Mode Toggle Card */}
          <div className="p-4 rounded-xl border border-orange-200 dark:border-orange-500/30 bg-orange-50/70 dark:bg-orange-950/20 space-y-3">
            <div className="flex items-start justify-between gap-4">
              <div className="space-y-1">
                <div className="flex items-center gap-2">
                  <LayoutGrid className="w-5 h-5 text-orange-600 dark:text-orange-400 shrink-0" />
                  <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                    {iconicTitle}
                  </h3>
                </div>
                <p className="text-xs text-slate-700 dark:text-slate-300 leading-relaxed">
                  {iconicDesc}
                </p>
              </div>

              <button
                type="button"
                role="switch"
                aria-checked={iconicMode}
                onClick={toggleIconicMode}
                className={`relative inline-flex h-8 w-14 shrink-0 cursor-pointer rounded-full border-2 transition-colors duration-200 ease-in-out focus:outline-none ${
                  iconicMode
                    ? 'bg-orange-600 border-orange-400'
                    : 'bg-slate-300 dark:bg-slate-800 border-slate-400 dark:border-slate-700'
                }`}
              >
                <span className="sr-only">Toggle Iconic Mode</span>
                <span
                  aria-hidden="true"
                  className={`pointer-events-none inline-block h-7 w-7 transform rounded-full bg-white dark:bg-slate-950 shadow-lg ring-0 transition duration-200 ease-in-out ${
                    iconicMode ? 'translate-x-6' : 'translate-x-0'
                  }`}
                />
              </button>
            </div>
          </div>

          {/* Elder Accessibility Mode Toggle Card */}
          <div className="p-4 rounded-xl border border-amber-200 dark:border-amber-500/30 bg-amber-50/70 dark:bg-amber-950/20 space-y-3">
            <div className="flex items-start justify-between gap-4">
              <div className="space-y-1">
                <div className="flex items-center gap-2">
                  <Eye className="w-5 h-5 text-amber-600 dark:text-amber-400 shrink-0" />
                  <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                    {t.accessibilityTitle}
                  </h3>
                </div>
                <p className="text-xs text-slate-700 dark:text-slate-300 leading-relaxed">
                  {t.accessibilityDesc}
                </p>
              </div>

              <button
                type="button"
                role="switch"
                aria-checked={accessibilityMode}
                onClick={toggleAccessibilityMode}
                className={`relative inline-flex h-8 w-14 shrink-0 cursor-pointer rounded-full border-2 transition-colors duration-200 ease-in-out focus:outline-none ${
                  accessibilityMode
                    ? 'bg-amber-500 border-amber-300'
                    : 'bg-slate-300 dark:bg-slate-800 border-slate-400 dark:border-slate-700'
                }`}
              >
                <span className="sr-only">Toggle accessibility mode</span>
                <span
                  aria-hidden="true"
                  className={`pointer-events-none inline-block h-7 w-7 transform rounded-full bg-white dark:bg-slate-950 shadow-lg ring-0 transition duration-200 ease-in-out ${
                    accessibilityMode ? 'translate-x-6' : 'translate-x-0'
                  }`}
                />
              </button>
            </div>

            <div className="flex items-center gap-2 pt-2 text-[11px] text-amber-800 dark:text-amber-300/90 border-t border-amber-200 dark:border-amber-500/20">
              <span className="font-semibold">{currentStateLabel}</span>
              <span>
                {accessibilityMode ? t.accessibilityEnabled : t.accessibilityDisabled}
              </span>
            </div>
          </div>

          {/* Push Notifications Configuration */}
          <div className="p-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950/60 space-y-3">
            <div className="flex items-start justify-between gap-4">
              <div className="space-y-1">
                <div className="flex items-center gap-2">
                  <Bell className="w-5 h-5 text-orange-600 dark:text-orange-400 shrink-0" />
                  <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                    {t.notificationsTitle}
                  </h3>
                </div>
                <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                  {t.notificationsDesc}
                </p>
              </div>

              <button
                type="button"
                onClick={requestNotificationPermission}
                className={`px-3 py-2 text-xs font-bold rounded-lg transition-all shrink-0 cursor-pointer ${
                  notificationsEnabled
                    ? 'bg-emerald-100 dark:bg-emerald-600/20 text-emerald-700 dark:text-emerald-400 border border-emerald-300 dark:border-emerald-500/30'
                    : 'bg-orange-600 hover:bg-orange-500 text-white shadow'
                }`}
              >
                {notificationsEnabled ? t.notificationsActive : t.notificationsEnableBtn}
              </button>
            </div>

            <div className="text-[11px] text-slate-600 dark:text-slate-400 flex items-center justify-between pt-2 border-t border-slate-200 dark:border-slate-800">
              <span>{queuedAdvisoriesLabel}</span>
              <span className="font-mono text-slate-900 dark:text-white font-semibold">
                {pushNotifications.length} {alertsUnit}
              </span>
            </div>
          </div>

          {/* Theme Mode */}
          <div className="p-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950/60 flex items-center justify-between gap-4">
            <div className="space-y-0.5">
              <div className="flex items-center gap-2">
                {theme === 'dark' ? (
                  <Moon className="w-4 h-4 text-slate-400" />
                ) : (
                  <Sun className="w-4 h-4 text-amber-500" />
                )}
                <h3 className="text-sm font-semibold text-slate-900 dark:text-white">
                  {t.appearanceTitle}
                </h3>
              </div>
              <p className="text-xs text-slate-600 dark:text-slate-400">
                {appearanceDesc}
              </p>
            </div>

            <button
              type="button"
              onClick={toggleTheme}
              className="px-3 py-2 bg-white dark:bg-slate-800 hover:bg-slate-100 dark:hover:bg-slate-700 border border-slate-300 dark:border-slate-700 text-xs font-semibold text-slate-900 dark:text-white rounded-lg transition-colors cursor-pointer shrink-0"
            >
              {theme === 'dark' ? t.nightMode : t.dayMode}
            </button>
          </div>
        </div>

        {/* Footer */}
        <div className="p-4 bg-slate-50 dark:bg-slate-950 border-t border-slate-200 dark:border-slate-800 flex justify-end">
          <button
            type="button"
            onClick={onClose}
            className="px-5 py-2.5 bg-orange-600 hover:bg-orange-500 text-white text-xs font-bold rounded-xl transition-all cursor-pointer shadow"
          >
            {t.doneBtn}
          </button>
        </div>
      </div>
    </div>
  );
};

import React, { useState, useRef, useEffect } from 'react';
import { usePushkar } from '../context/PushkarContext';
import { LANGUAGE_OPTIONS, getLocalizedText } from '../lib/translations';
import { Language } from '../types';
import { Globe, CheckCircle2, Volume2, ChevronDown, Check } from 'lucide-react';

interface LanguageSwitcherProps {
  layout?: 'grid' | 'list' | 'compact' | 'header';
  onLanguageSelected?: (lang: Language) => void;
}

export const LanguageSwitcher: React.FC<LanguageSwitcherProps> = ({
  layout = 'grid',
  onLanguageSelected,
}) => {
  const { language, setLanguage, t, iconicMode } = usePushkar();
  const [isOpen, setIsOpen] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);

  const currentOption =
    LANGUAGE_OPTIONS.find((opt) => opt.code === language) || LANGUAGE_OPTIONS[0];

  const handleSelect = (code: Language) => {
    setLanguage(code);
    setIsOpen(false);
    if (onLanguageSelected) {
      onLanguageSelected(code);
    }
  };

  useEffect(() => {
    if (!isOpen) return;

    const handleClickOutside = (event: MouseEvent) => {
      if (
        dropdownRef.current &&
        !dropdownRef.current.contains(event.target as Node)
      ) {
        setIsOpen(false);
      }
    };

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setIsOpen(false);
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [isOpen]);

  if (layout === 'header') {
    const switcherHeading = getLocalizedText(
      {
        en: 'Safety Language',
        te: 'భద్రతా భాష',
        hi: 'सुरक्षा भाषा',
        mr: 'सुरक्षा भाषा',
      },
      language
    );

    const switcherNote = getLocalizedText(
      {
        en: 'Updates safety cards, alerts & voice TTS',
        te: 'భద్రతా కార్డులు, హెచ్చరికలు & వాయిస్ అప్‌డేట్ అవుతాయి',
        hi: 'सुरक्षा कार्ड, अलर्ट व वॉइस तुरंत बदलते हैं',
        mr: 'सुरक्षा कार्ड, सूचना व आवाज त्वरित बदलतात',
      },
      language
    );

    return (
      <div ref={dropdownRef} className="relative">
        <button
          type="button"
          onClick={() => setIsOpen((prev) => !prev)}
          aria-haspopup="listbox"
          aria-expanded={isOpen}
          aria-label={`${switcherHeading}: ${currentOption.name} (${currentOption.nativeName})`}
          title={`${switcherHeading}: ${currentOption.nativeName}`}
          className={`flex items-center gap-1.5 rounded-lg border text-xs font-bold transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
            iconicMode ? 'min-w-[44px] min-h-[42px] px-2.5 py-2 justify-center' : 'px-2.5 py-1.5'
          } ${
            isOpen
              ? 'bg-orange-600 text-white border-orange-500 shadow-sm'
              : 'bg-slate-100 dark:bg-slate-800 border-slate-300 dark:border-slate-700 text-slate-800 dark:text-slate-100 hover:bg-slate-200 dark:hover:bg-slate-700'
          }`}
        >
          <Globe
            className={`${iconicMode ? 'w-5 h-5' : 'w-3.5 h-3.5'} shrink-0 ${
              isOpen ? 'text-white' : 'text-orange-600 dark:text-orange-400'
            }`}
          />
          {!iconicMode && (
            <>
              <span className="hidden sm:inline">{currentOption.nativeName}</span>
              <span className="sm:hidden">{currentOption.shortCode}</span>
              <ChevronDown
                className={`w-3.5 h-3.5 shrink-0 transition-transform duration-150 ${
                  isOpen ? 'rotate-180 text-white' : 'text-slate-500 dark:text-slate-400'
                }`}
              />
            </>
          )}
        </button>

        {isOpen && (
          <div
            role="listbox"
            aria-label={t.languageSelectTitle}
            className="absolute right-0 mt-2 w-72 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl shadow-2xl z-50 overflow-hidden"
          >
            <div className="px-3.5 py-2.5 bg-slate-50 dark:bg-slate-950 border-b border-slate-200 dark:border-slate-800">
              <div className="text-[11px] font-extrabold uppercase tracking-wider text-slate-700 dark:text-slate-200 flex items-center gap-1.5">
                <Globe className="w-3.5 h-3.5 text-orange-600 dark:text-orange-400" />
                <span>{switcherHeading}</span>
              </div>
              <p className="text-[10px] text-slate-500 dark:text-slate-400 mt-0.5 leading-snug">
                {switcherNote}
              </p>
            </div>

            <div className="p-1.5 space-y-1">
              {LANGUAGE_OPTIONS.map((opt) => {
                const isSelected = language === opt.code;
                return (
                  <button
                    key={opt.code}
                    type="button"
                    role="option"
                    aria-selected={isSelected}
                    onClick={() => handleSelect(opt.code)}
                    className={`w-full px-3 py-2 rounded-lg text-left transition-colors flex items-center justify-between gap-2 cursor-pointer ${
                      isSelected
                        ? 'bg-orange-50 dark:bg-orange-950/60 border border-orange-300 dark:border-orange-600 text-orange-950 dark:text-white'
                        : 'hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-800 dark:text-slate-200 border border-transparent'
                    }`}
                  >
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <span className="text-sm font-bold leading-tight">
                          {opt.nativeName}
                        </span>
                        <span className="text-[11px] text-slate-500 dark:text-slate-400 font-medium">
                          {opt.name}
                        </span>
                      </div>
                      <div className="text-[10px] text-slate-500 dark:text-slate-400 truncate mt-0.5">
                        {opt.region}
                      </div>
                    </div>

                    <div className="flex items-center gap-1.5 shrink-0">
                      <span className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 border border-slate-200 dark:border-slate-700">
                        {opt.shortCode}
                      </span>
                      {isSelected && (
                        <Check className="w-4 h-4 text-orange-600 dark:text-orange-400 shrink-0" />
                      )}
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        )}
      </div>
    );
  }

  if (layout === 'compact') {
    return (
      <div className="flex items-center gap-1.5 p-1 bg-slate-900 border border-slate-700/80 rounded-xl">
        {LANGUAGE_OPTIONS.map((opt) => {
          const isSelected = language === opt.code;
          return (
            <button
              key={opt.code}
              type="button"
              onClick={() => handleSelect(opt.code)}
              className={`px-2.5 py-1 text-xs font-bold rounded-lg transition-all cursor-pointer ${
                isSelected
                  ? 'bg-orange-600 text-white shadow-sm ring-1 ring-orange-400'
                  : 'text-slate-400 hover:text-white hover:bg-slate-800'
              }`}
              title={`${opt.name} (${opt.nativeName})`}
            >
              <span>{opt.nativeName}</span>
            </button>
          );
        })}
      </div>
    );
  }

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <Globe className="w-4 h-4 text-orange-400" />
          <h3 className="text-sm font-bold text-white">
            {t.languageSelectTitle}
          </h3>
        </div>
        <span className="text-[11px] font-semibold text-slate-400">
          Persisted in LocalStorage
        </span>
      </div>

      <p className="text-xs text-slate-300 leading-relaxed">
        {t.languageSelectDesc}
      </p>

      {/* Language Options Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
        {LANGUAGE_OPTIONS.map((opt) => {
          const isSelected = language === opt.code;

          return (
            <button
              key={opt.code}
              type="button"
              onClick={() => handleSelect(opt.code)}
              className={`p-3 rounded-xl border text-left transition-all relative flex flex-col justify-between cursor-pointer ${
                isSelected
                  ? 'bg-orange-950/40 border-orange-500 ring-2 ring-orange-500/30 text-white shadow-lg shadow-orange-950/50'
                  : 'bg-slate-950/70 border-slate-800 hover:border-slate-700 text-slate-300 hover:bg-slate-800/40'
              }`}
            >
              <div className="flex items-start justify-between gap-2 w-full">
                <div>
                  <div className="flex items-baseline gap-2">
                    <span className="text-base font-bold text-white tracking-tight">
                      {opt.nativeName}
                    </span>
                    <span className="text-xs text-slate-400 font-medium">
                      ({opt.name})
                    </span>
                  </div>
                  <div className="text-[11px] text-slate-400 mt-0.5 line-clamp-1">
                    {opt.region}
                  </div>
                </div>

                {isSelected ? (
                  <CheckCircle2 className="w-4 h-4 text-orange-400 shrink-0 mt-0.5" />
                ) : (
                  <span className="w-4 h-4 rounded-full border border-slate-700 shrink-0 mt-0.5" />
                )}
              </div>

              {/* Speech & Audio Locale badge */}
              <div className="mt-2.5 pt-2 border-t border-slate-800/80 flex items-center justify-between text-[10px] text-slate-400 w-full">
                <span className="flex items-center gap-1 font-mono">
                  <Volume2 className="w-3 h-3 text-emerald-400" />
                  <span>Speech TTS: {opt.speechLocale}</span>
                </span>
                {isSelected && (
                  <span className="font-bold text-orange-400 uppercase tracking-wider text-[9.5px]">
                    Active Globally
                  </span>
                )}
              </div>
            </button>
          );
        })}
      </div>
    </div>
  );
};

import React from 'react';
import { usePushkar } from '../context/PushkarContext';
import { getLocalizedText } from '../lib/translations';
import { Waves, Ticket, WifiOff, User, LayoutGrid } from 'lucide-react';

interface MobilePilgrimNavProps {
  activeTab: string;
  setActiveTab: (tab: string) => void;
  onOpenServices?: () => void;
}

export const MobilePilgrimNav: React.FC<MobilePilgrimNavProps> = ({
  activeTab,
  setActiveTab,
  onOpenServices,
}) => {
  const { mode, language, iconicMode } = usePushkar();

  if (mode !== 'pilgrim') return null;

  const navItems: {
    id: string;
    icon: React.ComponentType<{ className?: string }>;
    label: string;
    onClick?: () => void;
  }[] = [
    {
      id: 'ghats',
      icon: Waves,
      label: getLocalizedText(
        { en: 'Ghats', te: 'ఘాట్లు', hi: 'घाट', mr: 'घाट' },
        language
      ),
    },
    {
      id: 'passes',
      icon: Ticket,
      label: getLocalizedText(
        { en: 'QR Pass', te: 'QR పాస్', hi: 'QR पास', mr: 'QR पास' },
        language
      ),
    },
    {
      id: 'offline-map',
      icon: WifiOff,
      label: getLocalizedText(
        { en: 'Map', te: 'మ్యాప్', hi: 'मानचित्र', mr: 'नकाशा' },
        language
      ),
    },
    {
      id: 'profile',
      icon: User,
      label: getLocalizedText(
        { en: 'Profile', te: 'ప్రొఫైల్', hi: 'प्रोफ़ाइल', mr: 'प्रोफाइल' },
        language
      ),
    },
    {
      id: 'all-services',
      icon: LayoutGrid,
      label: getLocalizedText(
        { en: 'All Tools', te: 'అన్నీ', hi: 'सभी सेवाएं', mr: 'सर्व सेवा' },
        language
      ),
      onClick: () => onOpenServices?.(),
    },
  ];

  return (
    <nav
      aria-label="Mobile Pilgrim Quick Navigation"
      className="xl:hidden fixed bottom-0 left-0 right-0 z-40 h-16 bg-white/95 dark:bg-slate-900/95 backdrop-blur-md border-t border-slate-200 dark:border-slate-800 px-1 grid grid-cols-5 items-center shadow-lg"
    >
      {navItems.map((item) => {
        const Icon = item.icon;
        const isActive = activeTab === item.id;
        return (
          <button
            key={item.id}
            type="button"
            aria-label={item.label}
            title={item.label}
            onClick={() => {
              if (item.onClick) {
                item.onClick();
                return;
              }
              setActiveTab(item.id);
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
            className={`min-h-[48px] flex flex-col items-center justify-center gap-0.5 rounded-xl transition-colors cursor-pointer px-1 ${
              isActive
                ? 'text-orange-700 dark:text-orange-400 font-extrabold bg-orange-50 dark:bg-orange-950/50'
                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white font-semibold'
            }`}
          >
            <Icon className={`${iconicMode ? 'w-7 h-7' : 'w-5 h-5'} shrink-0`} />
            {!iconicMode && (
              <span className="text-[10px] leading-tight truncate max-w-full">
                {item.label}
              </span>
            )}
          </button>
        );
      })}
    </nav>
  );
};

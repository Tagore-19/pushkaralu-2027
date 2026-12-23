import React from 'react';
import { Feather, HeartHandshake, Flame, Sparkles, CloudRain } from 'lucide-react';
import {
  RitualReflectionMood,
  SPIRITUAL_MOOD_OPTIONS,
} from '../lib/dailyRituals';

const MOOD_META: Record<
  RitualReflectionMood,
  {
    Icon: React.ComponentType<{ className?: string }>;
    selectedClass: string;
    iconClass: string;
    tagClass: string;
  }
> = {
  Peaceful: {
    Icon: Feather,
    selectedClass:
      'bg-emerald-50 dark:bg-emerald-950/70 border-emerald-500 text-emerald-900 dark:text-emerald-200',
    iconClass: 'text-emerald-600 dark:text-emerald-400',
    tagClass:
      'text-emerald-700 dark:text-emerald-300 bg-emerald-50 dark:bg-emerald-950/60 border-emerald-200 dark:border-emerald-800',
  },
  Grateful: {
    Icon: HeartHandshake,
    selectedClass:
      'bg-amber-50 dark:bg-amber-950/70 border-amber-500 text-amber-900 dark:text-amber-200',
    iconClass: 'text-amber-600 dark:text-amber-400',
    tagClass:
      'text-amber-700 dark:text-amber-300 bg-amber-50 dark:bg-amber-950/60 border-amber-200 dark:border-amber-800',
  },
  Devoted: {
    Icon: Flame,
    selectedClass:
      'bg-orange-50 dark:bg-orange-950/70 border-orange-500 text-orange-900 dark:text-orange-200',
    iconClass: 'text-orange-600 dark:text-orange-400',
    tagClass:
      'text-orange-700 dark:text-orange-300 bg-orange-50 dark:bg-orange-950/60 border-orange-200 dark:border-orange-800',
  },
  Reflective: {
    Icon: Sparkles,
    selectedClass:
      'bg-blue-50 dark:bg-blue-950/70 border-blue-500 text-blue-900 dark:text-blue-200',
    iconClass: 'text-blue-600 dark:text-blue-400',
    tagClass:
      'text-blue-700 dark:text-blue-300 bg-blue-50 dark:bg-blue-950/60 border-blue-200 dark:border-blue-800',
  },
  Overwhelmed: {
    Icon: CloudRain,
    selectedClass:
      'bg-slate-100 dark:bg-slate-800 border-slate-500 text-slate-900 dark:text-slate-100',
    iconClass: 'text-slate-600 dark:text-slate-300',
    tagClass:
      'text-slate-700 dark:text-slate-300 bg-slate-100 dark:bg-slate-800 border-slate-300 dark:border-slate-700',
  },
};

interface SpiritualMoodPickerProps {
  value: RitualReflectionMood;
  onChange: (mood: RitualReflectionMood) => void;
}

export const SpiritualMoodPicker: React.FC<SpiritualMoodPickerProps> = ({
  value,
  onChange,
}) => {
  return (
    <div className="space-y-1.5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="text-[11px] font-bold text-slate-700 dark:text-slate-300">
          Spiritual Mood:
        </span>
        <span className="text-[10px] text-slate-500 dark:text-slate-400">
          {SPIRITUAL_MOOD_OPTIONS.find((m) => m.id === value)?.description}
        </span>
      </div>
      <div
        role="radiogroup"
        aria-label="Select spiritual mood"
        className="flex flex-wrap items-center gap-1.5"
      >
        {SPIRITUAL_MOOD_OPTIONS.map((option) => {
          const meta = MOOD_META[option.id];
          const IconComp = meta.Icon;
          const isSelected = value === option.id;
          return (
            <button
              key={option.id}
              type="button"
              role="radio"
              aria-checked={isSelected}
              title={`${option.label}: ${option.description}`}
              onClick={() => onChange(option.id)}
              className={`px-2.5 py-1.5 rounded-lg border text-[11px] font-semibold inline-flex items-center gap-1.5 cursor-pointer transition-colors ${
                isSelected
                  ? meta.selectedClass
                  : 'bg-slate-50 hover:bg-slate-100 dark:bg-slate-950 dark:hover:bg-slate-800 border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-300'
              }`}
            >
              <IconComp
                className={`w-3.5 h-3.5 shrink-0 ${
                  isSelected ? meta.iconClass : 'text-slate-500 dark:text-slate-400'
                }`}
              />
              <span>{option.label}</span>
            </button>
          );
        })}
      </div>
    </div>
  );
};

export const SpiritualMoodTag: React.FC<{ mood?: RitualReflectionMood }> = ({
  mood,
}) => {
  if (!mood) return null;
  const meta = MOOD_META[mood] || MOOD_META.Peaceful;
  const IconComp = meta.Icon;
  return (
    <span
      className={`px-1.5 py-0.5 rounded border text-[10px] font-semibold inline-flex items-center gap-1 ${meta.tagClass}`}
    >
      <IconComp className="w-3 h-3 shrink-0" />
      <span>{mood}</span>
    </span>
  );
};

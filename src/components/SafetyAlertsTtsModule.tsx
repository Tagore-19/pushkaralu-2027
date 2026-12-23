import React, { useState } from 'react';
import { usePushkar } from '../context/PushkarContext';
import { CRITICAL_SAFETY_ANNOUNCEMENTS } from '../data/safetyTtsAnnouncements';
import { CriticalSafetyAlertAnnouncement, SafetyTtsLanguage } from '../types';
import {
  Volume2,
  VolumeX,
  Play,
  Square,
  AlertTriangle,
  CloudLightning,
  Sun,
  Users,
  ArrowRightLeft,
  ShieldAlert,
  Radio,
  Sparkles,
  RotateCcw,
  Gauge,
  Ear,
  Eye,
  CheckCircle2,
  Send,
  MessageSquare,
} from 'lucide-react';

export const SafetyAlertsTtsModule: React.FC = () => {
  const {
    ttsActiveAlertId,
    isTtsSpeaking,
    ttsLanguage,
    setTtsLanguage,
    ttsSpeed,
    setTtsSpeed,
    speakSafetyAlert,
    stopTts,
    accessibilityMode,
    event,
  } = usePushkar();

  const [selectedCategory, setSelectedCategory] = useState<string>('all');
  const [customText, setCustomText] = useState<string>('');
  const [isContinuousPlaying, setIsContinuousPlaying] = useState<boolean>(false);
  const [continuousIndex, setContinuousIndex] = useState<number>(0);
  const [customNotice, setCustomNotice] = useState<string | null>(null);

  const getUrgencyBadge = (urgency: CriticalSafetyAlertAnnouncement['urgency']) => {
    switch (urgency) {
      case 'critical':
        return (
          <span className="px-2.5 py-1 text-xs font-black uppercase tracking-wider bg-red-700 text-white rounded">
            అత్యవసర రక్షణ (CRITICAL ALERT)
          </span>
        );
      case 'high':
        return (
          <span className="px-2.5 py-1 text-xs font-black uppercase tracking-wider bg-amber-600 text-white rounded">
            తీవ్ర హెచ్చరిక (HIGH PRIORITY)
          </span>
        );
      default:
        return (
          <span className="px-2.5 py-1 text-xs font-black uppercase tracking-wider bg-blue-700 text-white rounded">
            సలహా ప్రకటన (ADVISORY)
          </span>
        );
    }
  };

  const getIcon = (iconType: string) => {
    switch (iconType) {
      case 'AlertOctagon':
        return <AlertTriangle className="w-6 h-6 text-red-600 dark:text-red-400 shrink-0" />;
      case 'CloudLightning':
        return <CloudLightning className="w-6 h-6 text-amber-600 dark:text-amber-400 shrink-0" />;
      case 'Sun':
        return <Sun className="w-6 h-6 text-amber-500 shrink-0" />;
      case 'Users':
        return <Users className="w-6 h-6 text-blue-600 dark:text-blue-400 shrink-0" />;
      case 'ArrowRightLeft':
        return <ArrowRightLeft className="w-6 h-6 text-emerald-600 dark:text-emerald-400 shrink-0" />;
      case 'ShieldAlert':
        return <ShieldAlert className="w-6 h-6 text-purple-600 dark:text-purple-400 shrink-0" />;
      default:
        return <Radio className="w-6 h-6 text-orange-600 shrink-0" />;
    }
  };

  const filteredAnnouncements = CRITICAL_SAFETY_ANNOUNCEMENTS.filter((ann) => {
    if (selectedCategory === 'all') return true;
    return ann.category === selectedCategory;
  });

  const handlePlaySingle = (ann: CriticalSafetyAlertAnnouncement) => {
    if (ttsActiveAlertId === ann.id && isTtsSpeaking) {
      stopTts();
      setIsContinuousPlaying(false);
      return;
    }

    setIsContinuousPlaying(false);
    const script = ann.scripts[ttsLanguage] || ann.scripts.te;
    speakSafetyAlert(script, ttsLanguage, ann.id);
  };

  const handleStartContinuous = async () => {
    if (isContinuousPlaying) {
      stopTts();
      setIsContinuousPlaying(false);
      return;
    }

    setIsContinuousPlaying(true);
    setContinuousIndex(0);

    const playNext = async (idx: number) => {
      if (idx >= filteredAnnouncements.length) {
        setIsContinuousPlaying(false);
        setContinuousIndex(0);
        return;
      }

      setContinuousIndex(idx);
      const ann = filteredAnnouncements[idx];
      const script = ann.scripts[ttsLanguage] || ann.scripts.te;

      await speakSafetyAlert(script, ttsLanguage, ann.id);
      // Small pause between announcements for elderly reflection
      setTimeout(() => {
        playNext(idx + 1);
      }, 1500);
    };

    playNext(0);
  };

  const handleCustomSpeak = () => {
    if (!customText.trim()) return;
    setIsContinuousPlaying(false);
    speakSafetyAlert(customText, ttsLanguage, 'custom-announcement');
    setCustomNotice('ప్రసారం చేయబడుతోంది (Broadcasting custom text)...');
    setTimeout(() => setCustomNotice(null), 3000);
  };

  return (
    <section
      aria-label="Multilingual Safety Announcements Audio Reader"
      className="space-y-6 mb-10"
    >
      {/* Official Government High-Accessibility Banner (Zero Gradients) */}
      <div className="bg-slate-900 text-white border-2 border-slate-800 rounded-xl p-5 md:p-6 shadow-md">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-slate-800 pb-5">
          <div className="space-y-1">
            <div className="flex items-center gap-2">
              <span className="px-2 py-0.5 bg-amber-500 text-slate-950 font-black text-[11px] uppercase tracking-wider rounded">
                శ్రవణ సహాయక్ · DHWANI SEVA
              </span>
              <span className="text-xs text-slate-400">
                Government of Andhra Pradesh · East Godavari Disaster Management
              </span>
            </div>
            <h1 className="text-xl md:text-2xl font-black tracking-tight text-white flex items-center gap-2">
              <Radio className="w-6 h-6 text-amber-400" />
              <span>Multilingual Safety TTS (శ్రవణ రక్షణ హెచ్చరికలు)</span>
            </h1>
            <p className="text-xs md:text-sm text-slate-300">
              High-clarity loudspeaker voice read-aloud system for senior citizens, visually impaired devotees, and crowded noise zones in <strong>Telugu</strong>, <strong>Hindi</strong>, and <strong>Marathi</strong>.
            </p>
          </div>

          {/* Accessibility Indicator Pills */}
          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <div className="flex items-center gap-1.5 px-3 py-1.5 bg-slate-800 border border-slate-700 rounded-lg text-xs font-semibold text-slate-200">
              <Ear className="w-4 h-4 text-amber-400" />
              <span>Elderly-Friendly Acoustic Cadence</span>
            </div>
            <div className="flex items-center gap-1.5 px-3 py-1.5 bg-slate-800 border border-slate-700 rounded-lg text-xs font-semibold text-slate-200">
              <Eye className="w-4 h-4 text-emerald-400" />
              <span>Vision Impairment Voice Assist</span>
            </div>
          </div>
        </div>

        {/* Control Bar: Language Selection & Speech Rate */}
        <div className="mt-5 grid grid-cols-1 lg:grid-cols-12 gap-4 items-center">
          {/* 1. Language Switcher (Large 48px Buttons) */}
          <div className="lg:col-span-7">
            <label className="block text-xs font-bold text-amber-400 uppercase tracking-wider mb-2">
              1. భాషను ఎంచుకోండి / भाषा चुनें (Select Audio Language):
            </label>
            <div className="grid grid-cols-3 gap-2">
              <button
                type="button"
                onClick={() => setTtsLanguage('te')}
                className={`min-h-[48px] px-3 py-2 rounded-lg font-bold text-sm md:text-base border-2 transition-all flex flex-col items-center justify-center cursor-pointer ${
                  ttsLanguage === 'te'
                    ? 'bg-amber-500 border-amber-400 text-slate-950 font-black shadow'
                    : 'bg-slate-800 border-slate-700 text-slate-200 hover:bg-slate-750'
                }`}
              >
                <span>తెలుగు (Telugu)</span>
                <span className="text-[10px] font-normal opacity-90">రాజమండ్రి & పుష్కరాలు</span>
              </button>

              <button
                type="button"
                onClick={() => setTtsLanguage('hi')}
                className={`min-h-[48px] px-3 py-2 rounded-lg font-bold text-sm md:text-base border-2 transition-all flex flex-col items-center justify-center cursor-pointer ${
                  ttsLanguage === 'hi'
                    ? 'bg-amber-500 border-amber-400 text-slate-950 font-black shadow'
                    : 'bg-slate-800 border-slate-700 text-slate-200 hover:bg-slate-750'
                }`}
              >
                <span>हिन्दी (Hindi)</span>
                <span className="text-[10px] font-normal opacity-90">राष्ट्रीय श्रद्धालु</span>
              </button>

              <button
                type="button"
                onClick={() => setTtsLanguage('mr')}
                className={`min-h-[48px] px-3 py-2 rounded-lg font-bold text-sm md:text-base border-2 transition-all flex flex-col items-center justify-center cursor-pointer ${
                  ttsLanguage === 'mr'
                    ? 'bg-amber-500 border-amber-400 text-slate-950 font-black shadow'
                    : 'bg-slate-800 border-slate-700 text-slate-200 hover:bg-slate-750'
                }`}
              >
                <span>मराठी (Marathi)</span>
                <span className="text-[10px] font-normal opacity-90">नाशिक / गोदावरी उगम</span>
              </button>
            </div>
          </div>

          {/* 2. Speech Rate Control for Seniors */}
          <div className="lg:col-span-5">
            <label className="block text-xs font-bold text-amber-400 uppercase tracking-wider mb-2 flex items-center justify-between">
              <span>2. ఉచ్ఛారణ వేగం (Speech Cadence for Elders):</span>
              <span className="text-white font-mono">{ttsSpeed}x</span>
            </label>
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => setTtsSpeed(0.82)}
                className={`min-h-[48px] px-3 py-2 rounded-lg font-bold text-xs md:text-sm border-2 transition-all flex items-center justify-center gap-1.5 cursor-pointer ${
                  ttsSpeed === 0.82
                    ? 'bg-emerald-600 border-emerald-500 text-white font-black'
                    : 'bg-slate-800 border-slate-700 text-slate-200 hover:bg-slate-750'
                }`}
              >
                <Gauge className="w-4 h-4 text-emerald-300 shrink-0" />
                <div className="text-left">
                  <div className="leading-tight">0.82x నెమ్మదిగా</div>
                  <div className="text-[10px] font-normal opacity-80">Elderly Slow & Clear</div>
                </div>
              </button>

              <button
                type="button"
                onClick={() => setTtsSpeed(1.0)}
                className={`min-h-[48px] px-3 py-2 rounded-lg font-bold text-xs md:text-sm border-2 transition-all flex items-center justify-center gap-1.5 cursor-pointer ${
                  ttsSpeed === 1.0
                    ? 'bg-emerald-600 border-emerald-500 text-white font-black'
                    : 'bg-slate-800 border-slate-700 text-slate-200 hover:bg-slate-750'
                }`}
              >
                <Gauge className="w-4 h-4 text-emerald-300 shrink-0" />
                <div className="text-left">
                  <div className="leading-tight">1.0x సాధారణం</div>
                  <div className="text-[10px] font-normal opacity-80">Standard Pace</div>
                </div>
              </button>
            </div>
          </div>
        </div>

        {/* Global Live Audio Broadcaster Bar (Visible When Playing) */}
        {isTtsSpeaking && (
          <div className="mt-5 p-4 bg-slate-950 border-2 border-amber-500 rounded-lg flex flex-col sm:flex-row items-center justify-between gap-4 animate-in fade-in duration-150">
            <div className="flex items-center gap-3">
              {/* Sound Wave Animation (Solid colors, zero gradients) */}
              <div className="flex items-end gap-1 h-6 w-8 shrink-0">
                <span className="w-1.5 bg-amber-400 animate-pulse h-4 rounded-sm" />
                <span className="w-1.5 bg-amber-400 animate-pulse h-6 rounded-sm delay-75" />
                <span className="w-1.5 bg-amber-400 animate-pulse h-3 rounded-sm delay-150" />
                <span className="w-1.5 bg-amber-400 animate-pulse h-5 rounded-sm" />
              </div>
              <div>
                <div className="text-xs font-black text-amber-400 uppercase tracking-wider flex items-center gap-2">
                  <span>ప్రస్తుతం చదవబడుతోంది (NOW BROADCASTING)</span>
                  <span className="px-1.5 py-0.2 bg-amber-900/60 border border-amber-600 text-[10px] text-amber-200 rounded">
                    {ttsLanguage === 'te' ? 'తెలుగు' : ttsLanguage === 'hi' ? 'हिन्दी' : 'मराठी'} · {ttsSpeed}x
                  </span>
                </div>
                <div className="text-sm font-semibold text-white truncate max-w-md">
                  {ttsActiveAlertId === 'custom-announcement'
                    ? 'Custom Safety Broadcast'
                    : CRITICAL_SAFETY_ANNOUNCEMENTS.find((a) => a.id === ttsActiveAlertId)?.titles[ttsLanguage] ||
                      'Official Safety Alert Announcement'}
                </div>
              </div>
            </div>

            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={stopTts}
                className="min-h-[44px] px-4 py-2 bg-red-700 hover:bg-red-800 text-white font-bold text-xs rounded-lg flex items-center gap-2 border border-red-600 cursor-pointer"
              >
                <Square className="w-4 h-4" />
                <span>ఆపండి (STOP AUDIO)</span>
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Quick Category Filters & Continuous Play Action */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-white dark:bg-slate-900 p-4 border border-slate-300 dark:border-slate-800 rounded-xl">
        {/* Category Pills */}
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-xs font-bold text-slate-700 dark:text-slate-300 mr-1">
            వర్గం (Category):
          </span>
          {[
            { id: 'all', label: 'అన్నీ (All Alerts)' },
            { id: 'stampede_prevention', label: 'తోపులాట నివారణ (Crowd Control)' },
            { id: 'weather_hazard', label: 'నదీ ప్రవాహం & వర్షం (River Hazards)' },
            { id: 'heat_hydration', label: 'వడదెబ్బ & మంచినీరు (Heat/ORS)' },
            { id: 'lost_person', label: 'తప్పిపోయిన వారి కేంద్రం (Missing Help)' },
            { id: 'safe_diversion', label: 'సురక్షిత ఘాట్ మార్గం (Ghat Diversion)' },
          ].map((cat) => (
            <button
              key={cat.id}
              onClick={() => setSelectedCategory(cat.id)}
              className={`px-3 py-1.5 text-xs font-bold rounded-lg border transition-all cursor-pointer ${
                selectedCategory === cat.id
                  ? 'bg-blue-900 border-blue-900 text-white'
                  : 'bg-slate-100 dark:bg-slate-800 border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-750'
              }`}
            >
              {cat.label}
            </button>
          ))}
        </div>

        {/* Continuous Megaphone Broadcast */}
        <button
          type="button"
          onClick={handleStartContinuous}
          className={`min-h-[44px] px-4 py-2 rounded-lg text-xs font-black uppercase tracking-wider flex items-center justify-center gap-2 border cursor-pointer shrink-0 ${
            isContinuousPlaying
              ? 'bg-red-700 border-red-600 text-white'
              : 'bg-amber-600 hover:bg-amber-700 border-amber-600 text-white'
          }`}
        >
          {isContinuousPlaying ? (
            <>
              <Square className="w-4 h-4" />
              <span>ఆపండి (Stop Continuous) [{continuousIndex + 1}/{filteredAnnouncements.length}]</span>
            </>
          ) : (
            <>
              <Radio className="w-4 h-4" />
              <span>వరుసగా అన్ని హెచ్చరికలు చదవండి (Play All Sequentially)</span>
            </>
          )}
        </button>
      </div>

      {/* Grid of Critical Safety Alerts with 1-Tap TTS Playback */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
        {filteredAnnouncements.map((ann) => {
          const isCurrentActive = isTtsSpeaking && ttsActiveAlertId === ann.id;
          const title = ann.titles[ttsLanguage] || ann.titles.te;
          const script = ann.scripts[ttsLanguage] || ann.scripts.te;

          return (
            <div
              key={ann.id}
              className={`p-5 rounded-xl border-2 transition-all flex flex-col justify-between ${
                isCurrentActive
                  ? 'bg-amber-50 dark:bg-amber-950/30 border-amber-500 shadow-md ring-2 ring-amber-400'
                  : 'bg-white dark:bg-slate-900 border-slate-300 dark:border-slate-800 hover:border-slate-400'
              }`}
            >
              <div>
                {/* Header: Urgency Badge & Icon */}
                <div className="flex items-start justify-between gap-3 mb-3">
                  <div className="flex items-center gap-2.5">
                    <div className="p-2 rounded-lg bg-slate-100 dark:bg-slate-800 border border-slate-300 dark:border-slate-700">
                      {getIcon(ann.iconType)}
                    </div>
                    <div>
                      {getUrgencyBadge(ann.urgency)}
                      {ann.targetGhat && (
                        <div className="text-[11px] font-semibold text-slate-500 dark:text-slate-400 mt-1">
                          వర్తించే ప్రదేశం: {ann.targetGhat}
                        </div>
                      )}
                    </div>
                  </div>

                  {/* Audio Status Pill */}
                  {isCurrentActive && (
                    <span className="px-2 py-0.5 bg-amber-500 text-slate-950 text-[10px] font-black uppercase rounded animate-pulse">
                      వినిపిస్తోంది (SPEAKING)
                    </span>
                  )}
                </div>

                {/* Announcement Title */}
                <h3 className="text-base font-extrabold text-slate-900 dark:text-white leading-snug mb-2">
                  {title}
                </h3>

                {/* Spoken Script Box (High-Contrast Large Text for Vision/Senior devotess) */}
                <div className="p-3 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-lg text-slate-800 dark:text-slate-200 text-xs md:text-sm leading-relaxed mb-4 font-sans select-text">
                  <div className="text-[10px] font-bold text-slate-500 uppercase tracking-wider mb-1 flex items-center justify-between">
                    <span>
                      {ttsLanguage === 'te'
                        ? 'తెలుగు ప్రకటన పాఠ్యం'
                        : ttsLanguage === 'hi'
                        ? 'हिन्दी घोषणा पाठ'
                        : 'मराठी घोषणा मजकूर'}
                    </span>
                    <span>వేగం: {ttsSpeed}x</span>
                  </div>
                  <p>{script}</p>
                </div>
              </div>

              {/* Action Bar: Large Tactile Touch Button */}
              <div className="pt-2 border-t border-slate-200 dark:border-slate-800 flex items-center justify-between gap-3">
                <span className="text-[11px] text-slate-500 dark:text-slate-400">
                  {ann.contextNote}
                </span>

                <button
                  type="button"
                  onClick={() => handlePlaySingle(ann)}
                  className={`min-h-[46px] px-4 py-2 rounded-lg font-bold text-xs md:text-sm flex items-center gap-2 border transition-all cursor-pointer ${
                    isCurrentActive
                      ? 'bg-red-700 hover:bg-red-800 border-red-600 text-white'
                      : 'bg-blue-900 hover:bg-blue-850 border-blue-900 text-white'
                  }`}
                  aria-label={isCurrentActive ? 'ఆపండి' : 'ఈ ప్రకటనను బిగ్గరగా వినండి'}
                >
                  {isCurrentActive ? (
                    <>
                      <Square className="w-4 h-4" />
                      <span>ఆపండి (STOP)</span>
                    </>
                  ) : (
                    <>
                      <Volume2 className="w-4 h-4 text-amber-300" />
                      <span>
                        {ttsLanguage === 'te'
                          ? 'వినండి (LISTEN TE)'
                          : ttsLanguage === 'hi'
                          ? 'सुनें (LISTEN HI)'
                          : 'ऐका (LISTEN MR)'}
                      </span>
                    </>
                  )}
                </button>
              </div>
            </div>
          );
        })}
      </div>

      {/* Section 3: Custom Announcement Voice Broadcaster (For Police, Volunteer megaphones & Devotees) */}
      <div className="p-5 md:p-6 bg-white dark:bg-slate-900 border-2 border-slate-300 dark:border-slate-800 rounded-xl shadow-sm">
        <div className="flex items-center gap-2 mb-2">
          <MessageSquare className="w-5 h-5 text-orange-600" />
          <h2 className="text-base md:text-lg font-black text-slate-900 dark:text-white">
            ప్రత్యేక ప్రకటనల స్పీచ్ జనరేటర్ (Custom Safety Megaphone Reader)
          </h2>
        </div>
        <p className="text-xs text-slate-600 dark:text-slate-400 mb-4">
          Type or paste any urgent volunteer announcement, lost child description, or crowd notice to hear it spoken aloud instantly in <strong>{ttsLanguage === 'te' ? 'Telugu (తెలుగు)' : ttsLanguage === 'hi' ? 'Hindi (हिन्दी)' : 'Marathi (मराठी)'}</strong>.
        </p>

        {/* Quick Sample Presets */}
        <div className="flex flex-wrap items-center gap-2 mb-3">
          <span className="text-[11px] font-bold text-slate-500 uppercase">నమూనా వాక్యాలు (Quick Presets):</span>
          {[
            {
              label: 'పిల్లల తప్పిపోవు సూచన (Lost 6yo child)',
              text: 'అత్యవసర సమాచారం: పుష్కర ఘాట్ వద్ద పసుపు రంగు దుస్తులు ధరించిన 6 సంవత్సరాల బాలిక అనన్య తప్పిపోయింది. ఎవరికైనా కనిపిస్తే సమీప పోలీస్ సహాయ కేంద్రానికి తీసుకురండి.',
            },
            {
              label: 'సరస్వతి ఘాట్ ఉచిత బస్సు (Free Shuttle bus)',
              text: 'భక్తులకు గమనిక: సరస్వతి ఘాట్ చేరుకోవడానికి ఆర్ట్స్ కాలేజీ మైదానం నుండి ప్రతి 5 నిమిషాలకు ఉచిత ఏసీ షటిల్ బస్సులు నడుస్తున్నాయి.',
            },
            {
              label: 'మంచినీటి శిబిరం (Hydration post)',
              text: 'వృద్ధ భక్తులకు విజ్ఞప్తి: సెక్టార్ 3 ప్రవేశ మార్గంలో ఉచిత ఓ.ఆర్.ఎస్ మరియు మంచినీటి శిబిరం అందుబాటులో ఉంది.',
            },
          ].map((preset, idx) => (
            <button
              key={idx}
              type="button"
              onClick={() => setCustomText(preset.text)}
              className="px-2.5 py-1 text-xs bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-300 rounded border border-slate-300 dark:border-slate-700 cursor-pointer"
            >
              {preset.label}
            </button>
          ))}
        </div>

        <div className="flex flex-col sm:flex-row gap-3">
          <textarea
            value={customText}
            onChange={(e) => setCustomText(e.target.value)}
            rows={2}
            placeholder="ఇక్కడ ప్రకటన పాఠ్యాన్ని నమోదు చేయండి (Enter announcement text to speak in chosen language)..."
            className="flex-1 p-3 text-xs md:text-sm bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white focus:outline-none focus:border-amber-500"
          />
          <div className="flex sm:flex-col gap-2 shrink-0">
            <button
              type="button"
              onClick={handleCustomSpeak}
              disabled={!customText.trim()}
              className="min-h-[46px] px-5 py-2.5 bg-orange-700 hover:bg-orange-800 disabled:opacity-50 text-white font-bold text-xs md:text-sm rounded-lg flex items-center justify-center gap-2 border border-orange-600 cursor-pointer"
            >
              <Volume2 className="w-4 h-4 text-amber-300" />
              <span>బిగ్గరగా చదవండి (Speak Aloud)</span>
            </button>
            {isTtsSpeaking && (
              <button
                type="button"
                onClick={stopTts}
                className="min-h-[40px] px-3 py-1.5 bg-red-700 text-white font-bold text-xs rounded-lg flex items-center justify-center gap-1 border border-red-600 cursor-pointer"
              >
                <Square className="w-3.5 h-3.5" />
                <span>ఆపండి (Stop)</span>
              </button>
            )}
          </div>
        </div>

        {customNotice && (
          <div className="mt-2 text-xs font-bold text-emerald-600 dark:text-emerald-400">
            {customNotice}
          </div>
        )}
      </div>
    </section>
  );
};

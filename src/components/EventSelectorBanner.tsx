import React from 'react';
import { usePushkar } from '../context/PushkarContext';
import heroPushkarImg from '../assets/images/hero_pushkaralu_ghat_1793676916876.jpg';
import kumbhSangamImg from '../assets/images/kumbh_sangam_view_1793676918152.jpg';
import {
  Compass,
  Users,
  Clock,
  Waves,
  CheckCircle2,
  AlertTriangle,
  Wifi,
  WifiOff,
} from 'lucide-react';

export const EventSelectorBanner: React.FC = () => {
  const {
    event,
    language,
    totalPilgrimsToday,
    ghats,
    activeSurgeName,
    iconicMode,
    isOnline,
    pendingSyncCount,
  } = usePushkar();

  const leastCrowdedGhat = [...ghats].sort((a, b) => a.density - b.density)[0];
  const peakSurgeGhat = ghats.find((g) => g.status === 'surge_critical') || ghats[0];

  const titles = {
    godavari: {
      en: 'Godavari Pushkaralu 2027 · Rajahmundry',
      te: 'గోదావరి పుష్కరాలు 2027 · రాజమండ్రి',
      hi: 'गोदावरी पुष्करालु 2027 · राजमहेंद्री',
      mr: 'गोदावरी पुष्कराळू २०२७ · राजमहेंद्री',
      sub: {
        en: 'Akhanda Godavari Riverfront · Live Crowd Safety, Free Shuttles & Offline Pilgrim Help',
        te: 'అఖండ గోదావరి పుష్కర స్నానాలు · రద్దీ సమాచారం, ఉచిత బస్సులు & ఆఫ్‌లైన్ భక్తుల సహాయం',
        hi: 'अखण्ड गोदावरी पावन संगम · लाइव भीड़ सुरक्षा, मुफ़्त बसें और ऑफ़लाइन सहायता',
        mr: 'अखंड गोदावरी पावन घाट · थेट गर्दी सुरक्षा, मोफत बस आणि ऑफलाइन मदत',
      },
      image: heroPushkarImg,
    },
    kumbh: {
      en: 'Maha Kumbh · Prayagraj Triveni Sangam',
      te: 'మహా కుంభమేళా · ప్రయాగ్‌రాజ్ త్రివేణి సంగమం',
      hi: 'महाकुंभ · प्रयागराज त्रिवेणी संगम',
      mr: 'महाकुंभमेळा · प्रयागराज त्रिवेणी संगम',
      sub: {
        en: 'Sacred Confluence · Live Crowd Safety & Offline Pilgrim Help',
        te: 'పవిత్ర సంగమ భద్రతా వ్యవస్థ',
        hi: 'पावन संगम · लाइव भीड़ सुरक्षा और ऑफ़लाइन सहायता',
        mr: 'पावन संगम · थेट गर्दी सुरक्षा आणि ऑफलाइन मदत',
      },
      image: kumbhSangamImg,
    },
  };

  const currentInfo = titles[event];

  return (
    <div className="relative overflow-hidden rounded-2xl border border-slate-800 bg-slate-900 shadow-xl mb-6">
      <div className="absolute inset-0">
        <img
          src={currentInfo.image}
          alt={currentInfo.en}
          referrerPolicy="no-referrer"
          className="w-full h-full object-cover object-center filter brightness-[0.45] transition-all duration-700"
        />
        <div className="absolute inset-0 bg-slate-950/80" />
      </div>

      <div className="relative p-5 sm:p-7">
        {/* Status Strip */}
        <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
          <div className="flex items-center gap-2 text-xs font-semibold text-orange-300">
            {!iconicMode && (
              <span>
                {language === 'te'
                  ? 'పుష్కర పవిత్ర స్నాన సమయం కొనసాగుతోంది'
                  : language === 'hi'
                  ? 'पावन पुष्कर स्नान मुहूर्त सक्रिय'
                  : 'Pushkaralu Sacred Bathing Window Open'}
              </span>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-3 text-xs font-semibold">
            <span
              className={`inline-flex items-center gap-1.5 ${
                isOnline ? 'text-emerald-300' : 'text-amber-200'
              }`}
            >
              {isOnline ? <Wifi className="w-3.5 h-3.5" /> : <WifiOff className="w-3.5 h-3.5" />}
              {!iconicMode && (
                <span>
                  {isOnline
                    ? pendingSyncCount > 0
                      ? `Syncing (${pendingSyncCount})`
                      : 'Live Connected'
                    : 'Offline Ready'}
                </span>
              )}
            </span>

            {activeSurgeName && (
              <span className="inline-flex items-center gap-1.5 text-red-200">
                <AlertTriangle className="w-3.5 h-3.5 text-red-400" />
                {!iconicMode && <span>{activeSurgeName}</span>}
              </span>
            )}
          </div>
        </div>

        {/* Hero Heading */}
        {!iconicMode && (
          <div className="max-w-3xl mb-6">
            <h1 className="text-2xl sm:text-3xl font-extrabold text-white tracking-tight leading-tight">
              {currentInfo[language] || currentInfo.en}
            </h1>
            <p className="mt-1.5 text-xs sm:text-sm text-slate-300 max-w-2xl leading-relaxed">
              {currentInfo.sub[language] || currentInfo.sub.en}
            </p>
          </div>
        )}

        {/* Essential 4-Column Live Metrics */}
        <div className={`grid grid-cols-2 md:grid-cols-4 gap-3 sm:gap-4 ${iconicMode ? '' : 'pt-5 border-t border-white/10'}`}>
          <div className="p-3 bg-black/45 backdrop-blur-sm rounded-xl border border-white/10 flex flex-col justify-between">
            <div className="flex items-center gap-1.5 text-xs text-slate-300 mb-1">
              <Users className={`${iconicMode ? 'w-6 h-6' : 'w-3.5 h-3.5'} text-orange-400`} />
              {!iconicMode && <span>Bathed Today</span>}
            </div>
            <div className="text-lg sm:text-2xl font-bold font-mono tabular-nums text-white">
              {totalPilgrimsToday.toLocaleString()}
            </div>
          </div>

          <div className="p-3 bg-black/45 backdrop-blur-sm rounded-xl border border-white/10 flex flex-col justify-between">
            <div className="flex items-center gap-1.5 text-xs text-slate-300 mb-1">
              <Compass className={`${iconicMode ? 'w-6 h-6' : 'w-3.5 h-3.5'} text-emerald-400`} />
              {!iconicMode && <span>Fastest Safe Ghat</span>}
            </div>
            {iconicMode ? (
              <div className="text-lg font-bold font-mono tabular-nums text-emerald-400 flex items-center gap-1.5">
                <CheckCircle2 className="w-5 h-5" />
                <span>{leastCrowdedGhat?.waitTimeMins || 8}m</span>
              </div>
            ) : (
              <>
                <div className="text-sm sm:text-base font-bold text-emerald-400 truncate">
                  {leastCrowdedGhat?.name.split('(')[0] || 'Saraswati Ghat'}
                </div>
                <div className="text-[11px] text-slate-300 font-mono">
                  {leastCrowdedGhat?.waitTimeMins || 8}m wait
                </div>
              </>
            )}
          </div>

          <div className="p-3 bg-black/45 backdrop-blur-sm rounded-xl border border-white/10 flex flex-col justify-between">
            <div className="flex items-center gap-1.5 text-xs text-slate-300 mb-1">
              <Clock className={`${iconicMode ? 'w-6 h-6' : 'w-3.5 h-3.5'} text-amber-400`} />
              {!iconicMode && <span>Heavy Rush Ghat</span>}
            </div>
            {iconicMode ? (
              <div className="text-lg font-bold font-mono tabular-nums text-amber-400 flex items-center gap-1.5">
                <AlertTriangle className="w-5 h-5" />
                <span>{peakSurgeGhat?.waitTimeMins || 35}m</span>
              </div>
            ) : (
              <>
                <div className="text-sm sm:text-base font-bold text-amber-400 truncate">
                  {peakSurgeGhat?.name.split('(')[0] || 'Kotilingala Ghat'}
                </div>
                <div className="text-[11px] text-slate-300 font-mono">
                  {peakSurgeGhat?.waitTimeMins || 45}m wait
                </div>
              </>
            )}
          </div>

          <div className="p-3 bg-black/45 backdrop-blur-sm rounded-xl border border-white/10 flex flex-col justify-between">
            <div className="flex items-center gap-1.5 text-xs text-slate-300 mb-1">
              <Waves className={`${iconicMode ? 'w-6 h-6' : 'w-3.5 h-3.5'} text-blue-400`} />
              {!iconicMode && <span>Water Depth & Safety</span>}
            </div>
            <div className="text-lg sm:text-2xl font-bold font-mono tabular-nums text-blue-300">
              3.8 – 5.2 ft
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

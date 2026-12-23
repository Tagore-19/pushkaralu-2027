import React, { useState, useMemo } from 'react';
import { GhatSector } from '../types';
import {
  Info,
  ChevronDown,
  ChevronUp,
  ShieldCheck,
  AlertTriangle,
  Flame,
  CheckCircle2,
  ArrowRight,
  Sparkles,
  Users,
  Compass,
  X,
  Layers,
  HelpCircle,
} from 'lucide-react';

export interface HeatmapLegendProps {
  ghats: GhatSector[];
  activeFilter?: 'all' | 'calm_only' | 'high_only';
  onFilterChange?: (filter: 'all' | 'calm_only' | 'high_only') => void;
  onSelectGhat?: (ghat: GhatSector) => void;
  onNavigateCalmest?: () => void;
  language?: string;
  defaultExpanded?: boolean;
}

export const HeatmapLegend: React.FC<HeatmapLegendProps> = ({
  ghats,
  activeFilter = 'all',
  onFilterChange,
  onSelectGhat,
  onNavigateCalmest,
  language = 'en',
  defaultExpanded = true,
}) => {
  const [isExpanded, setIsExpanded] = useState<boolean>(defaultExpanded);
  const [selectedTier, setSelectedTier] = useState<
    'all' | 'calm' | 'moderate' | 'congested' | 'critical'
  >('all');

  // Categorize ghats into 4 density safety tiers
  const calmGhats = useMemo(() => ghats.filter((g) => g.density < 2.0), [ghats]);
  const moderateGhats = useMemo(
    () => ghats.filter((g) => g.density >= 2.0 && g.density < 3.0),
    [ghats]
  );
  const congestedGhats = useMemo(
    () => ghats.filter((g) => g.density >= 3.0 && g.density < 4.0),
    [ghats]
  );
  const criticalGhats = useMemo(
    () => ghats.filter((g) => g.status === 'surge_critical' || g.density >= 4.0),
    [ghats]
  );

  // Calmest ghat
  const calmestGhat = useMemo(() => {
    return [...ghats].sort((a, b) => a.density - b.density)[0] || ghats[0];
  }, [ghats]);

  // Multilingual translations
  const langKey = language === 'te' ? 'te' : language === 'hi' ? 'hi' : language === 'mr' ? 'mr' : 'en';

  const t = {
    title: {
      en: 'Crowd Pulse Density Legend',
      te: 'క్రౌడ్ పల్స్ సాంద్రత సూచిక',
      hi: 'क्राउड पल्स घनत्व सूचिका',
      mr: 'क्राउड पल्स घनता दर्शक',
    }[langKey],
    subtitle: {
      en: 'Safety thresholds & holy dip queue guide',
      te: 'భద్రతా పరిమితులు & స్నానపు వేచి ఉండే సమయ సూచిక',
      hi: 'सुरक्षा सीमाएं एवं स्नान प्रतीक्षा मार्गदर्शिका',
      mr: 'सुरक्षा मर्यादा आणि स्नान रांग मार्गदर्शक',
    }[langKey],
    safetyLevels: {
      en: 'Color-Coded Safety Levels',
      te: 'రంగుల భద్రతా స్థాయిలు',
      hi: 'रंग-कोडित सुरक्षा स्तर',
      mr: 'रंग-संकेतांकित सुरक्षा स्तर',
    }[langKey],
    calmTierTitle: {
      en: 'Safe & Serene (< 2.0 ppl/m²)',
      te: 'సురక్షితం & ప్రశాంతం (< 2.0 ppl/m²)',
      hi: 'सुरक्षित एवं शांत (< 2.0 ppl/m²)',
      mr: 'सुरक्षित आणि शांत (< 2.0 ppl/m²)',
    }[langKey],
    calmDesc: {
      en: 'Wide unhindered steps. Ideal for senior citizens, women & children. Free sacred dip flow (<5m wait).',
      te: 'విశాలమైన మెట్లు. వృద్ధులు, మహిళలు & పిల్లలకు అత్యంత అనుకూలం. తక్కువ సమయం (<5 నిమిషాలు).',
      hi: 'विस्तृत सीढ़ियां। वरिष्ठ नागरिकों एवं बच्चों हेतु सर्वोत्तम। न्यूनतम प्रतीक्षा (<5 मिनट)।',
      mr: 'विशाल पायऱ्या. ज्येष्ठ नागरिक आणि लहान मुलांसाठी उत्तम. कमी वेळ (<5 मिनिटे).',
    }[langKey],
    moderateTierTitle: {
      en: 'Moderate Flow (2.0 – 2.9 ppl/m²)',
      te: 'మధ్యస్థ రద్దీ (2.0 – 2.9 ppl/m²)',
      hi: 'मध्यम प्रवाह (2.0 – 2.9 ppl/m²)',
      mr: 'मध्यम गर्दी (2.0 – 2.9 ppl/m²)',
    }[langKey],
    moderateDesc: {
      en: 'Steady regulated progression. Standard holding pens open. 5–15 minute queue wait.',
      te: 'క్రమబద్ధమైన ప్రవాహం. హోల్డింగ్ బారికేడ్లు సిద్ధం. 5–15 నిమిషాల వేచి ఉండే సమయం.',
      hi: 'संतुलित कतार। सामान्य बैरिकेडिंग चालू। 5–15 मिनट प्रतीक्षा।',
      mr: 'संतुलित रांग. सामान्य बॅरिकेड्स सक्रिय. 5–15 मिनिटे प्रतीक्षा.',
    }[langKey],
    congestedTierTitle: {
      en: 'High Congestion (3.0 – 3.9 ppl/m²)',
      te: 'అధిక రద్దీ (3.0 – 3.9 ppl/m²)',
      hi: 'अत्यधिक भीड़ (3.0 – 3.9 ppl/m²)',
      mr: 'अति गर्दी (3.0 – 3.9 ppl/m²)',
    }[langKey],
    congestedDesc: {
      en: 'Step compression building. Entry gates throttled by 50%. Divert to adjacent ghats.',
      te: 'మెట్ల వద్ద రద్దీ పెరుగుతోంది. గేట్లు 50% నియంత్రించబడ్డాయి. సమీప ఘాట్లకు వెళ్లండి.',
      hi: 'सीढ़ियों पर दबाव। 50% प्रवेश नियंत्रण। निकटवर्ती घाटों की ओर प्रस्थान करें।',
      mr: 'पायऱ्यांवर गर्दी वाढते आहे. ५०% प्रवेश नियंत्रण. जवळच्या घाटाकडे जा.',
    }[langKey],
    criticalTierTitle: {
      en: 'Surge Danger / Critical (≥ 4.0 ppl/m²)',
      te: 'ప్రమాదకర రద్దీ / ఎరుపు హెచ్చరిక (≥ 4.0 ppl/m²)',
      hi: 'खतरनाक भीड़ / रेड अलर्ट (≥ 4.0 ppl/m²)',
      mr: 'धोकादायक गर्दी / रेड अलर्ट (≥ 4.0 ppl/m²)',
    }[langKey],
    criticalDesc: {
      en: 'DANGEROUS STAMPEDE THRESHOLD. Inward gates locked. Police/SDRF bypass only. Do not enter!',
      te: 'ప్రమాదకర తొక్కిసలాట పరిమితి. ప్రవేశ గేట్లు మూసివేయబడ్డాయి. దయచేసి లోపలికి వెళ్లవద్దు!',
      hi: 'भगदड़ का गंभीर खतरा। प्रवेश द्वार बंद। पुलिस बाईपास सक्रिय। भीतर न जाएं!',
      mr: 'चेंगराचेंगरीचा तीव्र धोका. प्रवेश बंद. कृपया आत जाऊ नका!',
    }[langKey],
    guideToCalm: {
      en: 'Guide Me to Safest Ghat',
      te: 'సురక్షిత ఘాట్ వైపు దారి చూపించు',
      hi: 'सबसे सुरक्षित घाट का मार्ग दिखाएं',
      mr: 'सर्वात सुरक्षित घाटाचा मार्ग दाखवा',
    }[langKey],
    viewAllTiers: {
      en: 'Show All Zones',
      te: 'అన్ని జోన్లు',
      hi: 'सभी ज़ोन',
      mr: 'सर्व झोन',
    }[langKey],
  };

  // Handle tier filter click
  const handleTierClick = (tier: 'all' | 'calm' | 'moderate' | 'congested' | 'critical') => {
    setSelectedTier(tier);
    if (!onFilterChange) return;

    if (tier === 'calm') {
      onFilterChange('calm_only');
    } else if (tier === 'congested' || tier === 'critical') {
      onFilterChange('high_only');
    } else {
      onFilterChange('all');
    }
  };

  return (
    <aside
      aria-label="Crowd Pulse Density Heatmap Legend"
      className="absolute bottom-4 left-4 z-20 max-w-sm w-[calc(100%-2rem)] sm:w-88 transition-all duration-300 font-sans"
    >
      {/* COLLAPSED PILL STATE */}
      {!isExpanded ? (
        <button
          type="button"
          onClick={() => setIsExpanded(true)}
          className="flex items-center gap-2.5 px-3.5 py-2 bg-slate-900/95 hover:bg-slate-850 text-white border border-slate-700 hover:border-slate-500 rounded-xl shadow-2xl backdrop-blur-md transition-all cursor-pointer group"
          title="Open Density Heatmap Legend"
        >
          <div className="flex items-center -space-x-1">
            <span className="w-2.5 h-2.5 rounded-full bg-emerald-500 border border-slate-900" />
            <span className="w-2.5 h-2.5 rounded-full bg-amber-500 border border-slate-900" />
            <span className="w-2.5 h-2.5 rounded-full bg-orange-500 border border-slate-900" />
            <span className="w-2.5 h-2.5 rounded-full bg-red-600 border border-slate-900 animate-pulse" />
          </div>
          <span className="text-xs font-bold text-slate-200 group-hover:text-white">
            {t.title}
          </span>
          <span className="text-[10px] bg-slate-800 text-slate-300 px-1.5 py-0.5 rounded font-mono">
            Green → Red
          </span>
          <ChevronUp className="w-3.5 h-3.5 text-slate-400 group-hover:text-white ml-auto" />
        </button>
      ) : (
        /* EXPANDED FULL OVERLAY CARD */
        <div className="bg-slate-900/95 backdrop-blur-md border border-slate-700/80 rounded-2xl shadow-2xl overflow-hidden text-slate-100 animate-in fade-in zoom-in-95 duration-200">
          {/* Header Strip */}
          <div className="p-3.5 bg-slate-950 border-b border-slate-800 flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <div className="w-7 h-7 rounded-lg bg-blue-600 flex items-center justify-center text-white shrink-0">
                <Layers className="w-4 h-4" />
              </div>
              <div>
                <h4 className="text-xs font-bold text-white leading-tight flex items-center gap-1.5">
                  <span>{t.title}</span>
                </h4>
                <p className="text-[10px] text-slate-400">{t.subtitle}</p>
              </div>
            </div>

            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={() => setIsExpanded(false)}
                className="p-1 text-slate-400 hover:text-white hover:bg-slate-800 rounded-lg transition-colors cursor-pointer"
                title="Minimize Legend"
              >
                <ChevronDown className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* Stepped Spectrum Color Bar */}
          <div className="px-3.5 pt-3 pb-2 bg-slate-900">
            <div className="flex items-center justify-between text-[10px] font-mono text-slate-400 mb-1">
              <span className="text-emerald-400 font-bold">0.0 (Empty)</span>
              <span className="text-amber-400">2.0 (Moderate)</span>
              <span className="text-orange-400">3.0 (Congested)</span>
              <span className="text-red-400 font-bold">4.0+ (Danger)</span>
            </div>

            {/* Stepped solid color segments (strictly zero gradients) */}
            <div className="h-2.5 w-full flex rounded-full overflow-hidden border border-slate-800">
              <div
                className="h-full bg-emerald-600 flex-1 cursor-pointer transition-opacity hover:opacity-80"
                onClick={() => handleTierClick('calm')}
                title="Safe Tier (< 2.0 ppl/m²)"
              />
              <div
                className="h-full bg-amber-600 flex-1 cursor-pointer transition-opacity hover:opacity-80"
                onClick={() => handleTierClick('moderate')}
                title="Moderate Tier (2.0 - 2.9 ppl/m²)"
              />
              <div
                className="h-full bg-orange-600 flex-1 cursor-pointer transition-opacity hover:opacity-80"
                onClick={() => handleTierClick('congested')}
                title="Congested Tier (3.0 - 3.9 ppl/m²)"
              />
              <div
                className="h-full bg-red-600 flex-1 cursor-pointer transition-opacity hover:opacity-80"
                onClick={() => handleTierClick('critical')}
                title="Surge Danger Tier (≥ 4.0 ppl/m²)"
              />
            </div>
          </div>

          {/* Interactive Tier Accordion / Cards */}
          <div className="p-3 space-y-2 max-h-72 overflow-y-auto text-xs">
            {/* GREEN TIER */}
            <div
              onClick={() => handleTierClick('calm')}
              className={`p-2.5 rounded-xl border transition-all cursor-pointer ${
                selectedTier === 'calm'
                  ? 'bg-emerald-950/80 border-emerald-500 ring-1 ring-emerald-500'
                  : 'bg-slate-950 border-slate-800 hover:border-emerald-700/60'
              }`}
            >
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <span className="w-3 h-3 rounded-full bg-emerald-500 shrink-0" />
                  <span className="font-bold text-emerald-400 text-xs">
                    {t.calmTierTitle}
                  </span>
                </div>
                <span className="px-1.5 py-0.5 rounded bg-emerald-950 text-emerald-300 border border-emerald-800 text-[10px] font-mono font-bold">
                  {calmGhats.length} Safe Ghats
                </span>
              </div>
              <p className="text-[11px] text-slate-300 mt-1.5 leading-relaxed pl-5">
                {t.calmDesc}
              </p>
              {calmGhats.length > 0 && (
                <div className="mt-2 pl-5 flex flex-wrap gap-1 text-[10px]">
                  {calmGhats.map((g) => (
                    <button
                      key={g.id}
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        onSelectGhat?.(g);
                      }}
                      className="px-1.5 py-0.5 rounded bg-slate-900 hover:bg-emerald-900 border border-emerald-900/60 text-emerald-300 cursor-pointer font-medium"
                    >
                      {g.name.split('(')[0].trim()} ({g.density.toFixed(1)})
                    </button>
                  ))}
                </div>
              )}
            </div>

            {/* AMBER TIER */}
            <div
              onClick={() => handleTierClick('moderate')}
              className={`p-2.5 rounded-xl border transition-all cursor-pointer ${
                selectedTier === 'moderate'
                  ? 'bg-amber-950/80 border-amber-500 ring-1 ring-amber-500'
                  : 'bg-slate-950 border-slate-800 hover:border-amber-700/60'
              }`}
            >
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <span className="w-3 h-3 rounded-full bg-amber-500 shrink-0" />
                  <span className="font-bold text-amber-400 text-xs">
                    {t.moderateTierTitle}
                  </span>
                </div>
                <span className="px-1.5 py-0.5 rounded bg-amber-950 text-amber-300 border border-amber-800 text-[10px] font-mono font-bold">
                  {moderateGhats.length} Ghats
                </span>
              </div>
              <p className="text-[11px] text-slate-300 mt-1.5 leading-relaxed pl-5">
                {t.moderateDesc}
              </p>
              {moderateGhats.length > 0 && (
                <div className="mt-2 pl-5 flex flex-wrap gap-1 text-[10px]">
                  {moderateGhats.map((g) => (
                    <button
                      key={g.id}
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        onSelectGhat?.(g);
                      }}
                      className="px-1.5 py-0.5 rounded bg-slate-900 hover:bg-amber-900 border border-amber-900/60 text-amber-300 cursor-pointer font-medium"
                    >
                      {g.name.split('(')[0].trim()} ({g.density.toFixed(1)})
                    </button>
                  ))}
                </div>
              )}
            </div>

            {/* ORANGE TIER */}
            <div
              onClick={() => handleTierClick('congested')}
              className={`p-2.5 rounded-xl border transition-all cursor-pointer ${
                selectedTier === 'congested'
                  ? 'bg-orange-950/80 border-orange-500 ring-1 ring-orange-500'
                  : 'bg-slate-950 border-slate-800 hover:border-orange-700/60'
              }`}
            >
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <span className="w-3 h-3 rounded-full bg-orange-500 shrink-0" />
                  <span className="font-bold text-orange-400 text-xs">
                    {t.congestedTierTitle}
                  </span>
                </div>
                <span className="px-1.5 py-0.5 rounded bg-orange-950 text-orange-300 border border-orange-800 text-[10px] font-mono font-bold">
                  {congestedGhats.length} High
                </span>
              </div>
              <p className="text-[11px] text-slate-300 mt-1.5 leading-relaxed pl-5">
                {t.congestedDesc}
              </p>
              {congestedGhats.length > 0 && (
                <div className="mt-2 pl-5 flex flex-wrap gap-1 text-[10px]">
                  {congestedGhats.map((g) => (
                    <button
                      key={g.id}
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        onSelectGhat?.(g);
                      }}
                      className="px-1.5 py-0.5 rounded bg-slate-900 hover:bg-orange-900 border border-orange-900/60 text-orange-300 cursor-pointer font-medium"
                    >
                      {g.name.split('(')[0].trim()} ({g.density.toFixed(1)})
                    </button>
                  ))}
                </div>
              )}
            </div>

            {/* RED TIER */}
            <div
              onClick={() => handleTierClick('critical')}
              className={`p-2.5 rounded-xl border transition-all cursor-pointer ${
                selectedTier === 'critical'
                  ? 'bg-red-950/90 border-red-500 ring-1 ring-red-500'
                  : 'bg-slate-950 border-slate-800 hover:border-red-700/60'
              }`}
            >
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <span className="w-3 h-3 rounded-full bg-red-600 animate-pulse shrink-0" />
                  <span className="font-bold text-red-400 text-xs">
                    {t.criticalTierTitle}
                  </span>
                </div>
                <span className="px-1.5 py-0.5 rounded bg-red-950 text-red-300 border border-red-800 text-[10px] font-mono font-bold">
                  {criticalGhats.length} Alert
                </span>
              </div>
              <p className="text-[11px] text-red-200 mt-1.5 leading-relaxed pl-5 font-medium">
                {t.criticalDesc}
              </p>
              {criticalGhats.length > 0 && (
                <div className="mt-2 pl-5 flex flex-wrap gap-1 text-[10px]">
                  {criticalGhats.map((g) => (
                    <button
                      key={g.id}
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        onSelectGhat?.(g);
                      }}
                      className="px-1.5 py-0.5 rounded bg-red-950 hover:bg-red-900 border border-red-700 text-red-200 cursor-pointer font-bold"
                    >
                      {g.name.split('(')[0].trim()} ({g.density.toFixed(1)})
                    </button>
                  ))}
                </div>
              )}
            </div>
          </div>

          {/* Quick Action Bottom Strip */}
          <div className="p-3 bg-slate-950 border-t border-slate-800 flex items-center justify-between gap-2">
            {selectedTier !== 'all' ? (
              <button
                type="button"
                onClick={() => handleTierClick('all')}
                className="py-1 px-2.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 text-[11px] font-medium transition-colors cursor-pointer"
              >
                {t.viewAllTiers}
              </button>
            ) : (
              <span className="text-[10px] text-slate-400 flex items-center gap-1 font-mono">
                <ShieldCheck className="w-3.5 h-3.5 text-emerald-400" />
                <span>Optic ISO-2027 Safety Standard</span>
              </span>
            )}

            {onNavigateCalmest && (
              <button
                type="button"
                onClick={onNavigateCalmest}
                className="py-1.5 px-3 bg-emerald-700 hover:bg-emerald-600 text-white rounded-lg text-xs font-bold transition-all shadow flex items-center gap-1.5 cursor-pointer ml-auto"
              >
                <Compass className="w-3.5 h-3.5" />
                <span>{t.guideToCalm}</span>
              </button>
            )}
          </div>
        </div>
      )}
    </aside>
  );
};

import React, { useState } from 'react';
import { usePushkar } from '../context/PushkarContext';
import { GhatSector } from '../types';
import {
  getLocalizedGhatName,
  getLocalizedStatusLabel,
  getLocalizedText,
} from '../lib/translations';
import {
  Navigation,
  Clock,
  Waves,
  AlertOctagon,
  CheckCircle2,
  Ticket,
  Volume2,
  Users,
  AlertTriangle,
  LayoutGrid,
  Droplets,
  Accessibility,
  ShieldAlert,
  Utensils,
  Search,
  X,
} from 'lucide-react';

export const GhatCardList: React.FC = () => {
  const {
    ghats,
    language,
    t,
    selectedGhat,
    setSelectedGhat,
    setActiveRouteGhat,
    setShowBookingModal,
    speakSafetyAlert,
    isTtsSpeaking,
    ttsActiveAlertId,
    ttsLanguage,
    stopTts,
    iconicMode,
  } = usePushkar();

  const [filter, setFilter] = useState<
    'all' | 'safe' | 'senior' | 'wheelchair' | 'annadanam' | 'critical'
  >('all');
  const [searchQuery, setSearchQuery] = useState('');

  const filteredGhats = ghats.filter((g) => {
    if (filter === 'safe' && g.density >= 2.5) return false;
    if (filter === 'senior' && !g.suitabilityFlags?.shallowSeniorSteps) return false;
    if (filter === 'wheelchair' && !(g.amenitiesStatus && g.amenitiesStatus.wheelchairsAvailable > 0)) {
      return false;
    }
    if (filter === 'annadanam' && g.amenitiesStatus?.annadanamFood !== 'serving') return false;
    if (filter === 'critical' && g.density < 3.5 && g.status !== 'surge_critical') return false;

    const q = searchQuery.trim().toLowerCase();
    if (!q) return true;
    const haystack = [
      g.name,
      g.teluguName || '',
      g.hindiName || '',
      g.marathiName || '',
      g.locationCity,
      g.river,
      ...g.facilities,
    ]
      .join(' ')
      .toLowerCase();
    return haystack.includes(q);
  });

  const getStatusColor = (status: GhatSector['status']) => {
    switch (status) {
      case 'surge_critical':
        return 'text-red-800 dark:text-red-300 bg-red-50 dark:bg-red-950/60 border-red-300 dark:border-red-800';
      case 'congested':
        return 'text-orange-800 dark:text-orange-300 bg-orange-50 dark:bg-orange-950/60 border-orange-300 dark:border-orange-800';
      case 'moderate':
        return 'text-amber-800 dark:text-amber-300 bg-amber-50 dark:bg-amber-950/60 border-amber-300 dark:border-amber-800';
      case 'nominal':
      default:
        return 'text-emerald-800 dark:text-emerald-300 bg-emerald-50 dark:bg-emerald-950/60 border-emerald-300 dark:border-emerald-800';
    }
  };

  const getStatusIcon = (status: GhatSector['status']) => {
    if (status === 'surge_critical' || status === 'congested') {
      return <AlertOctagon className="w-6 h-6" />;
    }
    if (status === 'moderate') {
      return <AlertTriangle className="w-6 h-6" />;
    }
    return <CheckCircle2 className="w-6 h-6" />;
  };

  const getPlainVerdict = (ghat: GhatSector) => {
    if (ghat.status === 'surge_critical' || ghat.density >= 4.0) {
      return getLocalizedText(
        {
          en: 'Very Crowded — Use Nearby Safe Ghat',
          te: 'చాలా రద్దీగా ఉంది — పక్క ఘాట్‌కు వెళ్ళండి',
          hi: 'अत्यधिक भीड़ — पास के सुरक्षित घाट जाएं',
          mr: 'खूप गर्दी — जवळच्या सुरक्षित घाटावर जा',
        },
        language
      );
    }
    if (ghat.status === 'congested' || ghat.density >= 3.0) {
      return getLocalizedText(
        {
          en: 'Busy Queue — Expect Wait',
          te: 'రద్దీ ఎక్కువ — వేచి ఉండాలి',
          hi: 'अधिक भीड़ — प्रतीक्षा समय',
          mr: 'जास्त गर्दी — रांगेत वेळ लागेल',
        },
        language
      );
    }
    if (ghat.status === 'moderate') {
      return getLocalizedText(
        {
          en: 'Steady Flow — Safe for Families',
          te: 'సాధారణ రద్దీ — కుటుంబాలకు అనుకూలం',
          hi: 'सामान्य भीड़ — परिवारों के लिए ठीक',
          mr: 'मध्यम गर्दी — कुटुंबासाठी सुरक्षित',
        },
        language
      );
    }
    return getLocalizedText(
      {
        en: 'Calm & Safe — Best for Bathing',
        te: 'తక్కువ రద్దీ — స్నానానికి చాలా సురక్షితం',
        hi: 'शांत व सुरक्षित — स्नान के लिए उत्तम',
        mr: 'शांत व सुरक्षित — स्नानासाठी उत्तम',
      },
      language
    );
  };

  return (
    <div className="space-y-4 mb-8">
      {/* List Header & Instant Search */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        {iconicMode ? (
          <div className="flex items-center gap-2.5" aria-label={t.ghatCardSectionTitle}>
            <div className="w-11 h-11 rounded-xl bg-blue-100 dark:bg-blue-950/60 text-blue-700 dark:text-blue-300 flex items-center justify-center border border-blue-300 dark:border-blue-800">
              <Waves className="w-6 h-6" />
            </div>
            <span className="text-lg font-black font-mono text-slate-900 dark:text-white">
              {filteredGhats.length}/{ghats.length}
            </span>
          </div>
        ) : (
          <div>
            <h2 className="text-xl font-bold text-slate-900 dark:text-white tracking-tight">
              {t.ghatCardSectionTitle}
            </h2>
            <div className="text-xs text-slate-600 dark:text-slate-400 mt-1 flex flex-wrap items-center gap-2">
              <span>{ghats.length} {t.monitoredEmbankments}</span>
              <span aria-hidden="true">·</span>
              <span>{t.refreshEvery4s}</span>
              <span aria-hidden="true">·</span>
              <span>{t.lifeguardsActive}</span>
            </div>
          </div>
        )}

        {!iconicMode && (
          <div className="relative w-full lg:w-80">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search ghat, city, or facility..."
              aria-label="Search ghats by name, city, or facility"
              className="w-full min-h-[44px] pl-9 pr-9 py-2 bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded-xl text-xs text-slate-900 dark:text-white placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-orange-500"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                aria-label="Clear search"
                className="absolute right-2 top-1/2 -translate-y-1/2 p-1.5 rounded-lg text-slate-500 hover:text-slate-900 dark:hover:text-white cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            )}
          </div>
        )}
      </div>

      {/* Filter Segmented Control */}
      <div className="flex flex-wrap items-center gap-1.5 p-1.5 bg-slate-100 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl">
        <button
          type="button"
          onClick={() => setFilter('all')}
          aria-label={`${t.filterAllGhats} (${ghats.length})`}
          title={`${t.filterAllGhats} (${ghats.length})`}
          className={`${
            iconicMode ? 'min-w-[48px] min-h-[44px] px-3 flex items-center justify-center' : 'min-h-[40px] px-3 py-1.5'
          } text-xs font-semibold rounded-lg transition-all cursor-pointer whitespace-nowrap shrink-0 ${
            filter === 'all'
              ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-white shadow-sm border border-slate-200 dark:border-slate-700'
              : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
          }`}
        >
          {iconicMode ? <LayoutGrid className="w-5 h-5" /> : `${t.filterAllGhats} (${ghats.length})`}
        </button>
        <button
          type="button"
          onClick={() => setFilter('safe')}
          aria-label={t.filterFastestSafe}
          title={t.filterFastestSafe}
          className={`${
            iconicMode ? 'min-w-[48px] min-h-[44px] px-3 flex items-center justify-center' : 'min-h-[40px] px-3 py-1.5'
          } text-xs font-semibold rounded-lg transition-all cursor-pointer whitespace-nowrap shrink-0 ${
            filter === 'safe'
              ? 'bg-emerald-700 text-white shadow-sm'
              : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
          }`}
        >
          {iconicMode ? <CheckCircle2 className="w-5 h-5" /> : t.filterFastestSafe}
        </button>
        <button
          type="button"
          onClick={() => setFilter('senior')}
          aria-label="Senior Shallow Steps"
          title="Senior Shallow Steps"
          className={`${
            iconicMode ? 'min-w-[48px] min-h-[44px] px-3 flex items-center justify-center' : 'min-h-[40px] px-3 py-1.5'
          } text-xs font-semibold rounded-lg transition-all cursor-pointer whitespace-nowrap shrink-0 ${
            filter === 'senior'
              ? 'bg-blue-700 text-white shadow-sm'
              : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
          }`}
        >
          {iconicMode ? <Waves className="w-5 h-5" /> : 'Senior Steps'}
        </button>
        <button
          type="button"
          onClick={() => setFilter('wheelchair')}
          aria-label="Wheelchairs Ready"
          title="Wheelchairs Ready"
          className={`${
            iconicMode ? 'min-w-[48px] min-h-[44px] px-3 flex items-center justify-center' : 'min-h-[40px] px-3 py-1.5'
          } text-xs font-semibold rounded-lg transition-all cursor-pointer whitespace-nowrap shrink-0 ${
            filter === 'wheelchair'
              ? 'bg-sky-700 text-white shadow-sm'
              : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
          }`}
        >
          {iconicMode ? <Accessibility className="w-5 h-5" /> : 'Wheelchairs Ready'}
        </button>
        <button
          type="button"
          onClick={() => setFilter('annadanam')}
          aria-label="Free Annadanam Serving"
          title="Free Annadanam Serving"
          className={`${
            iconicMode ? 'min-w-[48px] min-h-[44px] px-3 flex items-center justify-center' : 'min-h-[40px] px-3 py-1.5'
          } text-xs font-semibold rounded-lg transition-all cursor-pointer whitespace-nowrap shrink-0 ${
            filter === 'annadanam'
              ? 'bg-orange-600 text-white shadow-sm'
              : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
          }`}
        >
          {iconicMode ? <Utensils className="w-5 h-5" /> : 'Free Annadanam'}
        </button>
        <button
          type="button"
          onClick={() => setFilter('critical')}
          aria-label={t.filterSurgeWatch}
          title={t.filterSurgeWatch}
          className={`${
            iconicMode ? 'min-w-[48px] min-h-[44px] px-3 flex items-center justify-center' : 'min-h-[40px] px-3 py-1.5'
          } text-xs font-semibold rounded-lg transition-all cursor-pointer whitespace-nowrap shrink-0 ${
            filter === 'critical'
              ? 'bg-red-700 text-white shadow-sm'
              : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
          }`}
        >
          {iconicMode ? <AlertOctagon className="w-5 h-5" /> : t.filterSurgeWatch}
        </button>
      </div>

      {/* Empty Search / Filter Result */}
      {filteredGhats.length === 0 ? (
        <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-8 text-center space-y-3">
          <p className="text-sm font-bold text-slate-900 dark:text-white">
            No Ghats matched your current filter or search
          </p>
          <p className="text-xs text-slate-600 dark:text-slate-400">
            Clear your search keywords or switch back to All Ghats to see live waiting times.
          </p>
          <button
            type="button"
            onClick={() => {
              setFilter('all');
              setSearchQuery('');
            }}
            className="min-h-[44px] px-4 py-2 bg-orange-600 hover:bg-orange-700 text-white text-xs font-bold rounded-xl cursor-pointer"
          >
            Show All Ghats
          </button>
        </div>
      ) : null}

      {/* Ghat Cards Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
        {filteredGhats.map((ghat) => {
          const isSelected = selectedGhat?.id === ghat.id;
          const isLeastCrowded = ghat.density <= 1.5;
          const percentOccupied = Math.round((ghat.currentCount / ghat.capacity) * 100);

          return (
            <div
              key={ghat.id}
              onClick={() => setSelectedGhat(ghat)}
              className={`rounded-2xl border transition-all duration-200 p-5 cursor-pointer flex flex-col justify-between shadow-sm ${
                isSelected
                  ? 'bg-white dark:bg-slate-900 border-orange-500 ring-2 ring-orange-500/30'
                  : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800 hover:border-slate-300 dark:hover:border-slate-700'
              }`}
            >
              <div>
                {/* Header Row */}
                <div className="flex items-start justify-between gap-3 mb-3">
                  <div>
                    {!iconicMode && isLeastCrowded && (
                      <div className="flex items-center gap-1 text-[11px] font-bold text-emerald-700 dark:text-emerald-400 mb-1">
                        <CheckCircle2 className="w-3.5 h-3.5" />
                        <span>{t.recommendedSafeZone}</span>
                      </div>
                    )}
                    <h3 className="text-base font-bold text-slate-900 dark:text-white tracking-tight">
                      {getLocalizedGhatName(ghat, language)}
                    </h3>
                    {!iconicMode && (
                      <div className="text-xs text-orange-700 dark:text-orange-400 font-medium mt-0.5">
                        {ghat.locationCity} · {ghat.river}
                      </div>
                    )}
                  </div>

                  {/* Density Status Indicator */}
                  <div
                    className={`px-2.5 py-1 text-[11px] font-bold rounded-lg border shrink-0 flex items-center justify-center ${getStatusColor(ghat.status)}`}
                    title={getLocalizedStatusLabel(ghat.status, language)}
                    aria-label={getLocalizedStatusLabel(ghat.status, language)}
                  >
                    {iconicMode ? getStatusIcon(ghat.status) : getLocalizedStatusLabel(ghat.status, language)}
                  </div>
                </div>

                {/* Red-Flag River Bathing Suspension Warning (Controlled by Authorities) */}
                {ghat.bathingSuspended && (
                  <div className="mb-3 p-2.5 rounded-xl bg-red-600 text-white text-xs font-bold flex items-center gap-2">
                    <ShieldAlert className="w-4 h-4 shrink-0" />
                    {iconicMode ? (
                      <Waves className="w-5 h-5 shrink-0" />
                    ) : (
                      <span>
                        {getLocalizedText(
                          {
                            en: `Bathing Suspended (${(ghat.riverFlowCumecs || 55000).toLocaleString()} cumecs flow). Stay above steps.`,
                            te: `స్నానం తాత్కాలికంగా నిలిపివేయబడింది (${(ghat.riverFlowCumecs || 55000).toLocaleString()} క్యూసెక్కులు). పై మెట్ల వద్ద ఉండండి.`,
                            hi: `स्नान अस्थायी रूप से रोका गया (${(ghat.riverFlowCumecs || 55000).toLocaleString()} क्यूसेक)। सीढ़ियों से ऊपर रहें।`,
                            mr: `स्नान तात्पुरते बंद आहे (${(ghat.riverFlowCumecs || 55000).toLocaleString()} क्युसेक्स). वरच्या पायऱ्यांवर रहा.`,
                          },
                          language
                        )}
                      </span>
                    )}
                  </div>
                )}

                {/* Plain-language guidance strip + Gate State */}
                {!iconicMode && (
                  <div className="mb-3 px-2.5 py-2 rounded-lg bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-xs flex flex-wrap items-center justify-between gap-2">
                    <span className="font-semibold text-slate-800 dark:text-slate-200">
                      {getPlainVerdict(ghat)}
                    </span>
                    {ghat.gateState && (
                      <span
                        className={`font-bold ${
                          ghat.gateState === 'closed_full'
                            ? 'text-red-700 dark:text-red-400'
                            : ghat.gateState === 'vip_hold' || ghat.gateState === 'pulsed_entry'
                            ? 'text-amber-700 dark:text-amber-400'
                            : 'text-emerald-700 dark:text-emerald-400'
                        }`}
                      >
                        {ghat.gateState === 'open'
                          ? 'Gate Open'
                          : ghat.gateState === 'pulsed_entry'
                          ? 'Metered Queue'
                          : ghat.gateState === 'vip_hold'
                          ? 'VIP Holdback'
                          : 'Gate Closed'}
                      </span>
                    )}
                  </div>
                )}

                {/* Capacity Progress Bar */}
                <div className="mb-4">
                  <div className="flex justify-between text-xs text-slate-600 dark:text-slate-400 mb-1">
                    {iconicMode ? (
                      <Users className="w-4 h-4 text-slate-500" />
                    ) : (
                      <span>{t.capacityLoadLabel}</span>
                    )}
                    <span className="font-mono tabular-nums text-slate-900 dark:text-white font-semibold">
                      {iconicMode
                        ? `${percentOccupied}%`
                        : `${ghat.currentCount.toLocaleString()} / ${ghat.capacity.toLocaleString()} (${percentOccupied}%)`}
                    </span>
                  </div>
                  <div className="w-full h-2.5 bg-slate-200 dark:bg-slate-800 rounded-full overflow-hidden">
                    <div
                      className={`h-full transition-all duration-500 rounded-full ${
                        percentOccupied > 90
                          ? 'bg-red-600'
                          : percentOccupied > 70
                          ? 'bg-orange-600'
                          : percentOccupied > 50
                          ? 'bg-amber-500'
                          : 'bg-emerald-600'
                      }`}
                      style={{ width: `${Math.min(100, percentOccupied)}%` }}
                    />
                  </div>
                </div>

                {/* 3 Metric Points */}
                <div className="grid grid-cols-3 gap-2 p-3 bg-slate-50 dark:bg-slate-950/60 rounded-xl border border-slate-200 dark:border-slate-800/80 mb-4 text-xs">
                  <div>
                    <span className="text-slate-600 dark:text-slate-400 text-[11px] flex items-center gap-1 mb-0.5">
                      {iconicMode ? (
                        <Users className="w-4 h-4 text-orange-500" />
                      ) : (
                        <span>{t.crowdDensity}</span>
                      )}
                    </span>
                    <span className="font-bold font-mono tabular-nums text-slate-900 dark:text-white text-sm">
                      {ghat.density}{' '}
                      {!iconicMode && (
                        <span className="text-[10px] text-slate-500 dark:text-slate-400 font-normal">
                          {t.pplPerSqm}
                        </span>
                      )}
                    </span>
                  </div>
                  <div>
                    <span className="text-slate-600 dark:text-slate-400 text-[11px] flex items-center gap-1 mb-0.5">
                      <Clock className={`${iconicMode ? 'w-4 h-4' : 'w-3 h-3'} text-slate-500 dark:text-slate-400 shrink-0`} />
                      {!iconicMode && <span>{t.queueWait}</span>}
                    </span>
                    <span className="font-bold font-mono tabular-nums text-slate-900 dark:text-white text-sm">
                      {ghat.waitTimeMins}{iconicMode ? 'm' : ` ${t.minsUnit}`}
                    </span>
                  </div>
                  <div>
                    <span className="text-slate-600 dark:text-slate-400 text-[11px] flex items-center gap-1 mb-0.5">
                      <Waves className={`${iconicMode ? 'w-4 h-4' : 'w-3 h-3'} text-blue-600 dark:text-blue-400 shrink-0`} />
                      {!iconicMode && <span>{t.waterSafety}</span>}
                    </span>
                    <span className="font-bold font-mono tabular-nums text-blue-700 dark:text-blue-300 text-sm">
                      {ghat.waterDepthFt}{iconicMode ? 'ft' : ` ${t.ftUnit}`}
                    </span>
                  </div>
                </div>

                {/* Essential Amenities & Suitability Summary */}
                {iconicMode ? (
                  ghat.amenitiesStatus && (
                    <div className="flex items-center justify-between text-xs text-slate-600 dark:text-slate-300 mb-3 px-1">
                      <span className="flex items-center gap-1 font-mono font-bold">
                        <Accessibility className="w-4 h-4 text-blue-600 dark:text-blue-400" />
                        {ghat.amenitiesStatus.wheelchairsAvailable}
                      </span>
                      <span className="flex items-center gap-1 font-bold">
                        <Droplets className={`w-4 h-4 ${ghat.amenitiesStatus.drinkingWaterOrs === 'available' ? 'text-emerald-600' : 'text-amber-500'}`} />
                        {ghat.amenitiesStatus.drinkingWaterOrs === 'available' ? 'OK' : '!'}
                      </span>
                      {ghat.amenitiesStatus.annadanamFood === 'serving' && (
                        <Utensils className="w-4 h-4 text-orange-600 dark:text-orange-400" />
                      )}
                    </div>
                  )
                ) : (
                  <>
                    {ghat.amenitiesStatus && (
                      <div className="mb-3 pt-2 border-t border-slate-200 dark:border-slate-800 text-[11px] text-slate-700 dark:text-slate-300 space-y-1.5">
                        <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1">
                          <span>
                            Changing:{' '}
                            <strong
                              className={
                                ghat.amenitiesStatus.ladiesChanging === 'available'
                                  ? 'text-emerald-700 dark:text-emerald-400'
                                  : ghat.amenitiesStatus.ladiesChanging === 'busy'
                                  ? 'text-amber-700 dark:text-amber-400'
                                  : 'text-red-700 dark:text-red-400'
                              }
                            >
                              {ghat.amenitiesStatus.ladiesChanging}
                            </strong>
                          </span>
                          <span aria-hidden="true" className="text-slate-400">·</span>
                          <span>
                            Toilets:{' '}
                            <strong className="capitalize text-slate-900 dark:text-white">
                              {ghat.amenitiesStatus.toilets}
                            </strong>
                          </span>
                          <span aria-hidden="true" className="text-slate-400">·</span>
                          <span>
                            Water/ORS:{' '}
                            <strong className="text-emerald-700 dark:text-emerald-400 capitalize">
                              {ghat.amenitiesStatus.drinkingWaterOrs}
                            </strong>
                          </span>
                        </div>
                        <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-slate-600 dark:text-slate-400">
                          <span className="font-mono tabular-nums">
                            Wheelchairs: <strong className="text-slate-900 dark:text-white">{ghat.amenitiesStatus.wheelchairsAvailable}</strong>
                          </span>
                          <span aria-hidden="true">·</span>
                          <span>
                            Annadanam:{' '}
                            <strong className="capitalize text-slate-900 dark:text-white">
                              {ghat.amenitiesStatus.annadanamFood}
                            </strong>
                          </span>
                          {ghat.suitabilityFlags?.shallowSeniorSteps && (
                            <>
                              <span aria-hidden="true">·</span>
                              <span className="text-emerald-700 dark:text-emerald-400 font-semibold">
                                Senior Shallow Steps
                              </span>
                            </>
                          )}
                          {ghat.suitabilityFlags?.pindaPradanamZone && (
                            <>
                              <span aria-hidden="true">·</span>
                              <span className="text-orange-700 dark:text-orange-400 font-semibold">
                                Pinda Pradanam
                              </span>
                            </>
                          )}
                        </div>
                      </div>
                    )}

                    <div className="text-xs text-slate-600 dark:text-slate-400 mb-4 flex flex-wrap items-center gap-x-2 gap-y-1">
                      {ghat.facilities.map((fac, idx) => (
                        <React.Fragment key={idx}>
                          <span>{fac}</span>
                          {idx < ghat.facilities.length - 1 && (
                            <span aria-hidden="true" className="text-slate-400 dark:text-slate-600">
                              ·
                            </span>
                          )}
                        </React.Fragment>
                      ))}
                    </div>

                    {ghat.bottlenecksToAvoid.length > 0 &&
                      ghat.bottlenecksToAvoid[0] !== 'None reported - optimal crowd dispersal path' && (
                        <div className="p-2.5 bg-red-50 dark:bg-red-950/30 border border-red-200 dark:border-red-900/40 rounded-xl mb-4 text-xs text-red-900 dark:text-red-200">
                          <div className="flex items-center gap-1.5 font-semibold text-red-700 dark:text-red-300 mb-0.5">
                            <AlertOctagon className="w-3.5 h-3.5 text-red-600 dark:text-red-400" />
                            <span>{t.bottleneckAvoidLabel}</span>
                          </div>
                          <span>{ghat.bottlenecksToAvoid[0]}</span>
                        </div>
                      )}
                  </>
                )}
              </div>

              {/* Action Buttons */}
              <div className="flex items-center gap-2 pt-3 border-t border-slate-200 dark:border-slate-800">
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    setActiveRouteGhat(ghat);
                  }}
                  aria-label={t.safeRouteShort}
                  title={t.safeRouteShort}
                  className={`flex-1 ${
                    iconicMode ? 'min-h-[48px]' : 'min-h-[40px]'
                  } py-2 px-3 bg-slate-900 hover:bg-slate-800 dark:bg-slate-800 dark:hover:bg-slate-700 text-xs font-semibold text-white rounded-xl transition-colors flex items-center justify-center gap-1.5 cursor-pointer whitespace-nowrap`}
                >
                  <Navigation className={`${iconicMode ? 'w-6 h-6' : 'w-3.5 h-3.5'} text-orange-400`} />
                  {!iconicMode && <span>{t.safeRouteShort}</span>}
                </button>
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    if (isTtsSpeaking && ttsActiveAlertId === ghat.id) {
                      stopTts();
                      return;
                    }
                    const name = getLocalizedGhatName(ghat, ttsLanguage as any);
                    const isRiverAlert = ghat.bathingSuspended;
                    const isGateClosed = ghat.gateState === 'closed_full';
                    const script =
                      ttsLanguage === 'te'
                        ? `${isRiverAlert ? 'రెడ్ అలర్ట్: నీటి ప్రవాహం ఎక్కువగా ఉన్నందున స్నానం తాత్కాలికంగా నిలిపివేయబడింది. ' : ''}${
                            isGateClosed ? 'గేటు మూసివేయబడింది. దయచేసి పక్క ఘాట్‌కు వెళ్లండి. ' : ''
                          }${name} ప్రస్తుత సమాచారం: జన సాంద్రత ప్రతి చదరపు మీటరుకు ${ghat.density} మంది. నిరీక్షణ సమయం ${ghat.waitTimeMins} నిమిషాలు. నీటి లోతు ${ghat.waterDepthFt} అడుగులు. ${
                            ghat.status === 'surge_critical'
                              ? 'అధిక రద్దీ ఉంది. దయచేసి సరస్వతి లేదా మార్కండేయ ఘాట్ వైపు మళ్లండి.'
                              : isRiverAlert || isGateClosed
                              ? 'తదుపరి సూచనల వరకు సురక్షిత ప్రాంతంలో ఉండండి.'
                              : 'పవిత్ర స్నానానికి సురక్షితమైన ప్రదేశం.'
                          }`
                        : ttsLanguage === 'hi'
                        ? `${isRiverAlert ? 'रेड अलर्ट: तेज नदी बहाव के कारण स्नान अस्थायी रूप से रोका गया है। ' : ''}${
                            isGateClosed ? 'प्रवेश द्वार बंद है। कृपया निकटवर्ती सुरक्षित घाट जाएं। ' : ''
                          }${name} की स्थिति: भीड़ घनत्व ${ghat.density} व्यक्ति प्रति वर्ग मीटर। प्रतीक्षा समय ${ghat.waitTimeMins} मिनट। जल स्तर ${ghat.waterDepthFt} फीट। ${
                            ghat.status === 'surge_critical'
                              ? 'यहाँ अत्यधिक भीड़ है। कृपया निकटवर्ती सुरक्षित घाट पर जाएं।'
                              : isRiverAlert || isGateClosed
                              ? 'अगली सूचना तक सुरक्षित स्थान पर प्रतीक्षा करें।'
                              : 'पवित्र स्नान हेतु अनुकूल एवं सुरक्षित।'
                          }`
                        : ttsLanguage === 'mr'
                        ? `${isRiverAlert ? 'रेड अलर्ट: नदीच्या वेगवान प्रवाहामुळे स्नान तात्पुरते बंद आहे. ' : ''}${
                            isGateClosed ? 'प्रवेशद्वार बंद आहे. कृपया जवळच्या सुरक्षित घाटावर जा. ' : ''
                          }${name} सद्यस्थिती: गर्दी घनता ${ghat.density} व्यक्ती प्रति चौरस मीटर. रांगेतील वेळ ${ghat.waitTimeMins} मिनिटे. पाण्याची खोली ${ghat.waterDepthFt} फूट. ${
                            ghat.status === 'surge_critical'
                              ? 'येथे प्रचंड गर्दी आहे. कृपया इतर सुरक्षित घाटाकडे वळा.'
                              : isRiverAlert || isGateClosed
                              ? 'पुढील सूचनेपर्यंत सुरक्षित ठिकाणी थांबा.'
                              : 'पवित्र स्नानासाठी सुरक्षित व अनुकूल.'
                          }`
                        : `${isRiverAlert ? 'Red alert: River bathing is temporarily suspended due to fast discharge. ' : ''}${
                            isGateClosed ? 'Entry gate is closed right now. Please move to a nearby open Ghat. ' : ''
                          }${ghat.name} status: Wait time ${ghat.waitTimeMins} minutes. Water depth ${ghat.waterDepthFt} feet. ${
                            ghat.status === 'surge_critical'
                              ? 'Very crowded right now. Please move to nearby calm Ghat.'
                              : isRiverAlert || isGateClosed
                              ? 'Stay clear of water steps until authorities reopen bathing.'
                              : 'Safe for holy dip.'
                          }`;

                    speakSafetyAlert(script, ttsLanguage, ghat.id);
                  }}
                  className={`${
                    iconicMode ? 'min-h-[48px] min-w-[48px]' : 'min-h-[40px] min-w-[40px]'
                  } p-2 rounded-xl border transition-all cursor-pointer flex items-center justify-center ${
                    isTtsSpeaking && ttsActiveAlertId === ghat.id
                      ? 'bg-red-700 text-white border-red-600'
                      : 'bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-800 dark:text-amber-300 border-slate-300 dark:border-slate-700'
                  }`}
                  title={t.listenSafetyTooltip}
                  aria-label={t.listenSafetyTooltip}
                >
                  <Volume2 className={`${iconicMode ? 'w-6 h-6' : 'w-4 h-4'}`} />
                </button>
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    setSelectedGhat(ghat);
                    setShowBookingModal(true);
                  }}
                  aria-label={t.bookPassShort}
                  title={t.bookPassShort}
                  className={`flex-1 ${
                    iconicMode ? 'min-h-[48px]' : 'min-h-[40px]'
                  } py-2 px-3 bg-orange-600 hover:bg-orange-700 text-xs font-semibold text-white rounded-xl transition-colors flex items-center justify-center gap-1.5 cursor-pointer whitespace-nowrap`}
                >
                  <Ticket className={`${iconicMode ? 'w-6 h-6' : 'w-3.5 h-3.5'}`} />
                  {!iconicMode && <span>{t.bookPassShort}</span>}
                </button>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};


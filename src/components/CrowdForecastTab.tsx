import React, { useState } from 'react';
import { usePushkar } from '../context/PushkarContext';
import { GhatCrowdPrediction, CrowdStatus } from '../types';
import {
  TrendingUp,
  Clock,
  Sparkles,
  ShieldCheck,
  Calendar,
  AlertTriangle,
  ArrowRight,
  Filter,
  CheckCircle2,
  Ticket,
  Waves,
  Sun,
  Droplets,
  CloudRain,
  ChevronRight,
  Zap,
} from 'lucide-react';

export const CrowdForecastTab: React.FC = () => {
  const {
    crowdPredictions,
    ghats,
    weather,
    setShowBookingModal,
    setSelectedGhat,
    event,
    t,
  } = usePushkar();

  const [filterMode, setFilterMode] = useState<'all' | 'off_peak_now' | 'safe_next_2h'>('all');
  const [selectedPredictionGhat, setSelectedPredictionGhat] = useState<string | null>(
    crowdPredictions[0]?.ghatId || null
  );

  const getStatusBadge = (status: CrowdStatus) => {
    switch (status) {
      case 'nominal':
        return {
          bg: 'bg-emerald-50 text-emerald-800 border-emerald-300 dark:bg-emerald-950/60 dark:text-emerald-300 dark:border-emerald-800',
          label: 'Nominal Flow (Off-Peak)',
        };
      case 'moderate':
        return {
          bg: 'bg-blue-50 text-blue-800 border-blue-300 dark:bg-blue-950/60 dark:text-blue-300 dark:border-blue-800',
          label: 'Moderate (Manageable)',
        };
      case 'congested':
        return {
          bg: 'bg-amber-50 text-amber-900 border-amber-300 dark:bg-amber-950/60 dark:text-amber-300 dark:border-amber-800',
          label: 'High Rush (Staggered)',
        };
      case 'surge_critical':
        return {
          bg: 'bg-rose-50 text-rose-800 border-rose-300 dark:bg-rose-950/60 dark:text-rose-300 dark:border-rose-800 animate-pulse',
          label: 'Surge Critical (Diverting)',
        };
    }
  };

  const filteredPredictions = crowdPredictions.filter((item) => {
    if (filterMode === 'off_peak_now') {
      return item.currentDensity <= 1.8;
    }
    if (filterMode === 'safe_next_2h') {
      return item.predictions.some((p) => p.hoursAhead <= 2 && p.isOptimalDipWindow);
    }
    return true;
  });

  const activePrediction =
    crowdPredictions.find((p) => p.ghatId === selectedPredictionGhat) || crowdPredictions[0];

  const handleBookOffPeak = (ghatId: string) => {
    const targetGhat = ghats.find((g) => g.id === ghatId);
    if (targetGhat) {
      setSelectedGhat(targetGhat);
      setShowBookingModal(true);
    }
  };

  return (
    <div className="space-y-6 mb-12">
      {/* Top Banner: AI Model Architecture & Historical Calibration */}
      <div className="p-6 bg-amber-50/70 dark:bg-slate-900 border border-orange-200 dark:border-slate-800 rounded-2xl shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3.5">
            <div className="w-12 h-12 rounded-xl bg-orange-600 flex items-center justify-center text-white shadow-sm shrink-0">
              <Sparkles className="w-6 h-6 text-white" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-xl font-bold text-slate-900 dark:text-white tracking-tight">
                  AI-Driven 3-Hour Predictive Crowd Forecast
                </h2>
                <span className="text-[11px] font-bold px-2 py-0.5 rounded-full bg-orange-100 text-orange-800 dark:bg-orange-950 dark:text-orange-300 border border-orange-300/60 dark:border-orange-800">
                  Historical + Real-Time Flow Model
                </span>
              </div>
              <p className="text-xs text-slate-600 dark:text-slate-400 mt-0.5">
                Calibrated with 2015 Pushkaralu bottleneck curves, 2025 Maha Kumbh inflows, and current riverfront weather impact to guide pilgrims to serene, uncrowded bathing windows.
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={() => handleBookOffPeak(activePrediction?.ghatId || 'saraswati-ghat')}
              className="py-2.5 px-4 bg-orange-600 hover:bg-orange-700 text-white rounded-xl text-xs font-bold transition-all flex items-center gap-1.5 shadow-md shadow-orange-600/30 cursor-pointer"
            >
              <Ticket className="w-4 h-4" />
              <span>Book Pass for Off-Peak Slot</span>
            </button>
          </div>
        </div>

        {/* Real-Time Predictive AI Model Strip */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-3 mt-5 pt-4 border-t border-orange-200/60 dark:border-slate-800 text-xs">
          <div>
            <span className="text-slate-500 dark:text-slate-400 block text-[11px]">Prediction Horizon:</span>
            <span className="font-bold text-slate-900 dark:text-white font-mono text-sm">+1h, +2h, +3h Real-Time</span>
          </div>
          <div>
            <span className="text-slate-500 dark:text-slate-400 block text-[11px]">Historical Baseline:</span>
            <span className="font-bold text-slate-900 dark:text-white font-mono text-sm">2015 Godavari / 2025 Kumbh</span>
          </div>
          <div>
            <span className="text-slate-500 dark:text-slate-400 block text-[11px]">Weather Adjustment Factor:</span>
            <span className="font-bold text-amber-700 dark:text-amber-400 font-mono text-sm">
              {weather.temperatureC}°C Heat & {weather.precipitationRiskPercent}% Rain
            </span>
          </div>
          <div>
            <span className="text-slate-500 dark:text-slate-400 block text-[11px]">Optimal Recommendation:</span>
            <span className="font-bold text-emerald-700 dark:text-emerald-400 font-mono text-sm">
              Saraswati & Dowleswaram Ghats
            </span>
          </div>
        </div>
      </div>

      {/* Weather Impact On Crowd Flow Banner */}
      <div className="p-4 rounded-2xl bg-amber-50/80 dark:bg-amber-950/20 border border-amber-200 dark:border-amber-900/40 text-xs flex flex-wrap sm:flex-nowrap items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 rounded-xl bg-amber-500 text-white flex items-center justify-center shrink-0 shadow-sm">
            {weather.precipitationRiskPercent >= 40 ? (
              <CloudRain className="w-5 h-5" />
            ) : (
              <Sun className="w-5 h-5" />
            )}
          </div>
          <div>
            <span className="font-bold text-slate-900 dark:text-white block">
              Weather Impact on Predicted Pilgrimage Flows:
            </span>
            <span className="text-slate-600 dark:text-slate-300 text-[11px]">
              {event === 'godavari'
                ? `High humidity (${weather.humidityPercent}%) and peak heat at 12:30 PM (feels like ${weather.feelsLikeC}°C) dampens midday bathing, causing a sharp drop in queues between 01:30 PM - 03:30 PM before sunset surge.`
                : `Morning fog lifting after 10:30 AM will trigger a 35% surge at Sangam main pontoon; off-peak window is between 01:00 PM - 03:00 PM.`}
            </span>
          </div>
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          <span className="text-[11px] font-bold text-amber-800 dark:text-amber-300 font-mono bg-amber-100 dark:bg-amber-950 px-2.5 py-1 rounded-lg border border-amber-300/60 dark:border-amber-800">
            Off-Peak Confidence: 94%
          </span>
        </div>
      </div>

      {/* Main 2-Column Layout: Ghat Prediction Directory (Left 7 Cols) + Detailed 3-Hour Trajectory Card (Right 5 Cols) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left 7 Cols: Ghats Prediction Grid */}
        <div className="lg:col-span-7 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3 pb-2 border-b border-slate-200 dark:border-slate-800">
            <div>
              <h3 className="text-base font-bold text-slate-900 dark:text-white">
                Ghat Predictive Density Directory ({filteredPredictions.length})
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Select any ghat to inspect the AI 3-hour trajectory and optimal bathing window.
              </p>
            </div>

            {/* Filter Tabs */}
            <div className="flex items-center gap-1 bg-slate-100 dark:bg-slate-950 p-1 rounded-xl text-xs font-medium">
              <button
                onClick={() => setFilterMode('all')}
                className={`px-2.5 py-1 rounded-lg transition-all ${
                  filterMode === 'all'
                    ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-white font-bold shadow-sm'
                    : 'text-slate-600 dark:text-slate-400'
                }`}
              >
                All Ghats
              </button>
              <button
                onClick={() => setFilterMode('off_peak_now')}
                className={`px-2.5 py-1 rounded-lg transition-all ${
                  filterMode === 'off_peak_now'
                    ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-white font-bold shadow-sm'
                    : 'text-slate-600 dark:text-slate-400'
                }`}
              >
                Low Rush Now
              </button>
              <button
                onClick={() => setFilterMode('safe_next_2h')}
                className={`px-2.5 py-1 rounded-lg transition-all ${
                  filterMode === 'safe_next_2h'
                    ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-white font-bold shadow-sm'
                    : 'text-slate-600 dark:text-slate-400'
                }`}
              >
                Off-Peak in Next 2h
              </button>
            </div>
          </div>

          {/* Cards for each Ghat */}
          <div className="space-y-3">
            {filteredPredictions.map((pred) => {
              const isSelected = activePrediction?.ghatId === pred.ghatId;
              const currentBadge = getStatusBadge(pred.status);

              return (
                <div
                  key={pred.ghatId}
                  onClick={() => setSelectedPredictionGhat(pred.ghatId)}
                  className={`p-4 rounded-xl border transition-all cursor-pointer ${
                    isSelected
                      ? 'bg-orange-50/70 dark:bg-orange-950/30 border-orange-400 dark:border-orange-600 shadow-sm'
                      : 'bg-white dark:bg-slate-900 hover:bg-slate-50 dark:hover:bg-slate-800/60 border-slate-200 dark:border-slate-800'
                  }`}
                >
                  <div className="flex flex-wrap items-center justify-between gap-3 mb-3">
                    <div>
                      <div className="flex items-center gap-2">
                        <h4 className="font-bold text-sm text-slate-900 dark:text-white">
                          {pred.ghatName}
                        </h4>
                        <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full border ${currentBadge.bg}`}>
                          {currentBadge.label}
                        </span>
                      </div>
                      <div className="text-xs text-slate-500 dark:text-slate-400 mt-0.5 flex items-center gap-2">
                        <span>Current Density: <strong className="text-slate-900 dark:text-white font-mono">{pred.currentDensity} ppl/m²</strong></span>
                        <span>·</span>
                        <span>Capacity: {pred.capacity.toLocaleString()}</span>
                      </div>
                    </div>

                    <div className="text-right">
                      <span className="text-[10px] uppercase font-semibold text-slate-400 block">Best Visit Window</span>
                      <span className="text-xs font-bold text-emerald-700 dark:text-emerald-400">
                        {pred.bestTimeToVisit.window.split('(')[0]}
                      </span>
                    </div>
                  </div>

                  {/* 3-Hour Predictive Step Micro-Chart */}
                  <div className="grid grid-cols-3 gap-2 pt-2 border-t border-slate-100 dark:border-slate-800">
                    {pred.predictions.map((p) => {
                      const pBadge = getStatusBadge(p.crowdStatus);
                      return (
                        <div
                          key={p.hoursAhead}
                          className="p-2 rounded-lg bg-slate-50 dark:bg-slate-950 border border-slate-200/80 dark:border-slate-800/80 text-center"
                        >
                          <div className="text-[10px] text-slate-400 font-mono font-semibold">
                            {p.timeLabel}
                          </div>
                          <div className="text-sm font-black font-mono text-slate-900 dark:text-white my-0.5">
                            {p.predictedDensity} <span className="text-[10px] font-normal text-slate-400">ppl/m²</span>
                          </div>
                          <div className="flex items-center justify-center gap-1 text-[10px]">
                            {p.isOptimalDipWindow ? (
                              <span className="text-emerald-700 dark:text-emerald-400 font-bold flex items-center gap-0.5">
                                <CheckCircle2 className="w-3 h-3" /> Off-Peak
                              </span>
                            ) : p.crowdStatus === 'surge_critical' ? (
                              <span className="text-rose-700 dark:text-rose-400 font-bold flex items-center gap-0.5">
                                <AlertTriangle className="w-3 h-3" /> Peak Rush
                              </span>
                            ) : (
                              <span className="text-slate-500 capitalize">{p.inflowTrend}</span>
                            )}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Right 5 Cols: Deep AI Predictive Trajectory Card */}
        {activePrediction && (
          <div className="lg:col-span-5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6 shadow-sm space-y-5">
            <div className="pb-3 border-b border-slate-100 dark:border-slate-800 flex items-start justify-between gap-3">
              <div>
                <span className="text-[10px] uppercase font-bold text-orange-600 tracking-wider block">
                  Selected Ghat Deep Forecast
                </span>
                <h3 className="text-lg font-black text-slate-900 dark:text-white mt-0.5">
                  {activePrediction.ghatName}
                </h3>
                <div className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                  Current Density: <strong className="text-slate-900 dark:text-white font-mono">{activePrediction.currentDensity} ppl/m²</strong>
                </div>
              </div>

              <span className={`text-[10px] font-bold px-2.5 py-1 rounded-full border ${getStatusBadge(activePrediction.status).bg}`}>
                {activePrediction.status.toUpperCase()}
              </span>
            </div>

            {/* Recommended Off-Peak Window Hero Card */}
            <div className="p-4 rounded-xl bg-emerald-50 dark:bg-slate-900 border border-emerald-300 dark:border-emerald-800 shadow-sm space-y-2">
              <div className="flex items-center gap-2 text-emerald-800 dark:text-emerald-300 font-bold text-xs uppercase tracking-wider">
                <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                <span>AI Recommended Off-Peak Bathing Slot</span>
              </div>
              <div className="text-base font-black text-slate-900 dark:text-white">
                {activePrediction.bestTimeToVisit.window}
              </div>
              <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                {activePrediction.bestTimeToVisit.reason}
              </p>
              <div className="pt-2 flex items-center justify-between text-xs">
                <span className="text-emerald-800 dark:text-emerald-300 font-semibold font-mono">
                  Projected Density: {activePrediction.bestTimeToVisit.expectedDensity} ppl/m²
                </span>
                <button
                  onClick={() => handleBookOffPeak(activePrediction.ghatId)}
                  className="px-3 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg text-xs font-bold transition-all shadow-sm cursor-pointer flex items-center gap-1"
                >
                  <Ticket className="w-3.5 h-3.5" />
                  <span>Reserve Slot</span>
                </button>
              </div>
            </div>

            {/* Next 3 Hours Visual Trajectory Timeline */}
            <div className="space-y-3">
              <span className="text-xs font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider block">
                Next 3-Hour Density Trajectory
              </span>

              <div className="space-y-2.5">
                {activePrediction.predictions.map((p) => {
                  const percentage = Math.min(100, Math.round((p.predictedDensity / 5.5) * 100));
                  const isSafe = p.predictedDensity <= 2.0;

                  return (
                    <div
                      key={p.hoursAhead}
                      className="p-3 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200/80 dark:border-slate-800 space-y-1.5"
                    >
                      <div className="flex items-center justify-between text-xs">
                        <span className="font-bold text-slate-900 dark:text-white">
                          {p.timeLabel}
                        </span>
                        <div className="flex items-center gap-2">
                          <span className="font-mono font-bold text-slate-900 dark:text-white">
                            {p.predictedDensity} ppl/m²
                          </span>
                          <span className="text-[10px] text-slate-400 font-mono">
                            ({p.confidenceScore}% conf)
                          </span>
                        </div>
                      </div>

                      {/* Progress Bar */}
                      <div className="w-full h-2 rounded-full bg-slate-200 dark:bg-slate-800 overflow-hidden">
                        <div
                          className={`h-full rounded-full transition-all duration-500 ${
                            p.predictedDensity >= 4.0
                              ? 'bg-rose-500'
                              : p.predictedDensity >= 2.6
                              ? 'bg-amber-500'
                              : 'bg-emerald-500'
                          }`}
                          style={{ width: `${percentage}%` }}
                        />
                      </div>

                      <div className="flex items-center justify-between text-[11px] text-slate-500 dark:text-slate-400">
                        <span>Expected Turnstile Queue: <strong>{isSafe ? '< 8 mins' : p.predictedDensity >= 4.0 ? '45-60 mins' : '15-25 mins'}</strong></span>
                        <span className="capitalize">{p.inflowTrend} Flow</span>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Safety & Elderly Recommendation */}
            <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-xs text-slate-600 dark:text-slate-400 flex items-start gap-2.5">
              <ShieldCheck className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
              <p className="leading-relaxed">
                Families with senior citizens or young children should strictly target intervals with density under <strong>2.0 ppl/m²</strong> to guarantee unhindered movement and zero queue pressure.
              </p>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

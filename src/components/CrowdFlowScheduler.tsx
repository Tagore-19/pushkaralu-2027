import React, { useState, useEffect } from 'react';
import { usePushkar } from '../context/PushkarContext';
import { BarrierReleaseSchedule } from '../types';
import { BARRIER_SCHEDULE_DATA } from '../data/mockData';
import {
  Clock,
  Activity,
  Layers,
  TrendingDown,
  AlertOctagon,
  CheckCircle2,
  Play,
  Pause,
  RotateCcw,
  Sparkles,
  ArrowRight,
  ShieldAlert,
  Sliders,
  History,
} from 'lucide-react';

export const CrowdFlowScheduler: React.FC = () => {
  const { ghats, addAuditLog, sendLocalPushNotification } = usePushkar();

  const [schedules, setSchedules] = useState<BarrierReleaseSchedule[]>(BARRIER_SCHEDULE_DATA);
  const [selectedGate, setSelectedGate] = useState<BarrierReleaseSchedule>(schedules[0]);
  const [activeSimulationMode, setActiveSimulationMode] = useState<'historical_2015' | 'predictive_2027'>('predictive_2027');
  const [pulseCountdowns, setPulseCountdowns] = useState<Record<string, number>>({
    'SCH-01': 105,
    'SCH-02': 130,
    'SCH-03': 180,
    'SCH-04': 50,
    'SCH-05': 150,
  });
  const [isAutomatedActive, setIsAutomatedActive] = useState(true);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);

  // Live countdown timer for upcoming barrier pulses
  useEffect(() => {
    const timer = setInterval(() => {
      setPulseCountdowns((prev) => {
        const next: Record<string, number> = {};
        for (const [id, count] of Object.entries(prev)) {
          if (count <= 1) {
            // Pulse triggered!
            const sched = schedules.find((s) => s.id === id);
            next[id] = sched ? sched.suggestedIntervalSeconds : 180;
          } else {
            next[id] = count - 1;
          }
        }
        return next;
      });
    }, 1000);

    return () => clearInterval(timer);
  }, [schedules]);

  const handleExecuteRelease = (sched: BarrierReleaseSchedule) => {
    setPulseCountdowns((prev) => ({
      ...prev,
      [sched.id]: sched.suggestedIntervalSeconds,
    }));

    addAuditLog({
      agency: 'police_sdrf',
      officerName: 'Command Flow Controller',
      designation: 'Barrier Release Dispatcher',
      action: `Executed Metered Barrier Release at ${sched.entryPointName}`,
      sector: sched.entryPointName,
      justification: `Released batch of ${sched.suggestedPulseBatchSize} devotees based on historical 2015 anti-bottleneck algorithms.`,
    });

    sendLocalPushNotification(
      `Barrier Release: ${sched.entryPointName}`,
      `Batch of ${sched.suggestedPulseBatchSize} devotees admitted. Downstream queue moving steadily.`,
      'holding_pen_update',
      sched.ghatId
    );

    setStatusMessage(`Pulse Release Executed! ${sched.suggestedPulseBatchSize} devotees cleared through ${sched.entryPointName}.`);
    setTimeout(() => setStatusMessage(null), 4000);
  };

  const formatSeconds = (sec: number) => {
    const m = Math.floor(sec / 60);
    const s = sec % 60;
    return `${m.toString().padStart(2, '0')}:${s.toString().padStart(2, '0')}`;
  };

  // Historical Disaster vs Algorithmic Mitigation comparison metrics
  const comparison = {
    historical2015: {
      strategy: 'Unregulated 20-min Holdback then Sudden Release',
      peakDensity: '5.2 ppl/m²',
      compressionWaveProb: '89%',
      avgDispersalTime: '72 mins',
      bottleneckOutcome: 'Severe crush risk at steps & barricade lock',
    },
    predictive2027: {
      strategy: 'Timed Metered Micro-Pulses (250 devotees / 3 mins)',
      peakDensity: '2.1 ppl/m²',
      compressionWaveProb: '11%',
      avgDispersalTime: '18 mins',
      bottleneckOutcome: 'Steady laminar flow with zero shockwaves',
    },
  };

  const currentComp = activeSimulationMode === 'historical_2015' ? comparison.historical2015 : comparison.predictive2027;

  return (
    <div className="space-y-6 mb-8">
      {/* Top Banner */}
      <div className="flex flex-wrap items-center justify-between gap-4 p-5 bg-slate-900 border border-blue-800/60 rounded-2xl">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-blue-600 flex items-center justify-center text-white shadow-sm">
            <Activity className="w-5 h-5 animate-pulse" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h2 className="text-base sm:text-lg font-bold text-white">
                Crowd Flow Scheduler & Barrier Release Regulator
              </h2>
              <span className="px-2 py-0.5 rounded text-[10px] font-black uppercase tracking-wider bg-blue-900/80 text-blue-200 border border-blue-600/50">
                Historical ML Grounding
              </span>
            </div>
            <p className="text-xs text-slate-400 mt-0.5">
              Uses 2015 Godavari Pushkaralu & Maha Kumbh bottleneck telemetry to eliminate downstream compression waves
            </p>
          </div>
        </div>

        {/* Algorithm Comparison Toggle */}
        <div className="flex items-center gap-2 p-1 bg-slate-950 rounded-xl border border-slate-800">
          <button
            type="button"
            onClick={() => setActiveSimulationMode('predictive_2027')}
            className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer ${
              activeSimulationMode === 'predictive_2027'
                ? 'bg-emerald-600 text-white shadow'
                : 'text-slate-400 hover:text-white'
            }`}
          >
            2027 Algorithmic Pulse (Optimal)
          </button>
          <button
            type="button"
            onClick={() => setActiveSimulationMode('historical_2015')}
            className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer ${
              activeSimulationMode === 'historical_2015'
                ? 'bg-red-900 text-red-100 shadow'
                : 'text-slate-400 hover:text-white'
            }`}
          >
            2015 Unregulated Lock (Historical)
          </button>
        </div>
      </div>

      {statusMessage && (
        <div className="p-3 bg-emerald-950/80 border border-emerald-500/60 rounded-xl text-emerald-200 text-xs font-semibold flex items-center gap-2 animate-in fade-in duration-200">
          <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
          <span>{statusMessage}</span>
        </div>
      )}

      {/* Comparative Historical Invariant Card */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4 p-4 rounded-xl border border-slate-800 bg-slate-900/60 text-xs">
        <div>
          <span className="text-slate-400 block text-[11px] mb-0.5">Release Strategy</span>
          <span className="font-bold text-white text-xs">{currentComp.strategy}</span>
        </div>
        <div>
          <span className="text-slate-400 block text-[11px] mb-0.5">Peak Step Density</span>
          <span
            className={`font-mono tabular-nums font-bold text-sm ${
              activeSimulationMode === 'historical_2015' ? 'text-red-400' : 'text-emerald-400'
            }`}
          >
            {currentComp.peakDensity}
          </span>
        </div>
        <div>
          <span className="text-slate-400 block text-[11px] mb-0.5">Compression Wave Probability</span>
          <span
            className={`font-mono tabular-nums font-bold text-sm ${
              activeSimulationMode === 'historical_2015' ? 'text-red-400' : 'text-emerald-400'
            }`}
          >
            {currentComp.compressionWaveProb}
          </span>
        </div>
        <div>
          <span className="text-slate-400 block text-[11px] mb-0.5">Flow Outcome</span>
          <span
            className={`font-semibold ${
              activeSimulationMode === 'historical_2015' ? 'text-red-300' : 'text-emerald-300'
            }`}
          >
            {currentComp.bottleneckOutcome}
          </span>
        </div>
      </div>

      {/* Main 2-Column Split: Entry Point Schedule Grid + Selected Point Detail Console */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left: Monitored Entry Points & Live Cadence Countdowns */}
        <div className="lg:col-span-5 space-y-3">
          <div className="flex items-center justify-between text-xs text-slate-400 px-1 font-semibold">
            <span>Regulated Major Entry Points ({schedules.length})</span>
            <span>Next Barrier Release</span>
          </div>

          <div className="space-y-2.5">
            {schedules.map((sched) => {
              const isSelected = selectedGate.id === sched.id;
              const countdown = pulseCountdowns[sched.id] ?? sched.suggestedIntervalSeconds;
              const isImminent = countdown <= 30;

              return (
                <div
                  key={sched.id}
                  onClick={() => setSelectedGate(sched)}
                  className={`p-4 rounded-xl border text-left transition-all cursor-pointer relative ${
                    isSelected
                      ? 'bg-blue-950/40 border-blue-500 ring-2 ring-blue-500/30'
                      : sched.bottleneckRiskScore > 75
                      ? 'bg-slate-900 border-amber-800/80 hover:border-amber-700'
                      : 'bg-slate-900 border-slate-800 hover:border-slate-700'
                  }`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <div className="flex items-center gap-2 mb-1">
                        <span className="text-xs font-bold text-white truncate block">
                          {sched.entryPointName}
                        </span>
                        {sched.bottleneckRiskScore > 75 && (
                          <span className="px-1.5 py-0.2 rounded text-[9.5px] font-black bg-red-950 text-red-300 border border-red-700">
                            High Rush
                          </span>
                        )}
                      </div>
                      <div className="text-[11px] text-slate-400">
                        Inflow: <strong className="text-white font-mono">{sched.currentInflowPpm} ppm</strong> · Batch:{' '}
                        <strong className="text-emerald-400 font-mono">{sched.suggestedPulseBatchSize} pax</strong>
                      </div>
                      <div className="text-[11px] text-slate-500 mt-1 truncate">
                        {sched.gateController}
                      </div>
                    </div>

                    <div className="text-right shrink-0">
                      <div
                        className={`text-sm font-black font-mono tabular-nums ${
                          isImminent ? 'text-amber-400 animate-pulse' : 'text-blue-300'
                        }`}
                      >
                        {formatSeconds(countdown)}
                      </div>
                      <div className="text-[10px] text-slate-400 mt-0.5">
                        Pulse Interval: {sched.suggestedIntervalSeconds}s
                      </div>
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          handleExecuteRelease(sched);
                        }}
                        className="mt-2 py-1 px-2.5 bg-blue-600 hover:bg-blue-500 active:scale-95 text-white text-[10px] font-bold rounded-lg transition-all shadow cursor-pointer"
                      >
                        Release Now
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Right: Detailed Scheduler & Barrier Controller */}
        <div className="lg:col-span-7 bg-slate-900 border border-slate-800 rounded-2xl p-6 flex flex-col justify-between">
          <div className="space-y-5">
            <div className="flex items-start justify-between gap-4 pb-4 border-b border-slate-800">
              <div>
                <div className="flex items-center gap-2 mb-1">
                  <span className="text-xs font-mono text-blue-400 font-semibold">{selectedGate.id}</span>
                  <span className="text-xs text-slate-400">· Gate Telemetry Live</span>
                </div>
                <h3 className="text-lg font-bold text-white">
                  {selectedGate.entryPointName}
                </h3>
                <div className="text-xs text-slate-400 mt-0.5">
                  Controller: <strong className="text-white">{selectedGate.gateController}</strong>
                </div>
              </div>

              <div className="text-right p-3 bg-slate-950 rounded-xl border border-slate-800">
                <span className="text-[10px] text-slate-400 block uppercase">Next Release In</span>
                <span className="text-2xl font-black font-mono text-emerald-400">
                  {formatSeconds(pulseCountdowns[selectedGate.id] ?? selectedGate.suggestedIntervalSeconds)}
                </span>
              </div>
            </div>

            {/* Metrics Breakdown */}
            <div className="grid grid-cols-3 gap-3 p-3.5 bg-slate-950 rounded-xl border border-slate-800 text-xs">
              <div>
                <span className="text-slate-400 block text-[11px]">Incoming Pressure</span>
                <span className="font-mono tabular-nums font-bold text-white text-base">
                  {selectedGate.currentInflowPpm} ppl/min
                </span>
                <span className="text-[10px] text-slate-500 block">Optical CCTV Sensor</span>
              </div>
              <div>
                <span className="text-slate-400 block text-[11px]">Recommended Batch</span>
                <span className="font-mono tabular-nums font-bold text-emerald-400 text-base">
                  {selectedGate.suggestedPulseBatchSize} devotees
                </span>
                <span className="text-[10px] text-slate-500 block">Laminar capacity</span>
              </div>
              <div>
                <span className="text-slate-400 block text-[11px]">Bottleneck Risk</span>
                <span
                  className={`font-mono tabular-nums font-bold text-base ${
                    selectedGate.bottleneckRiskScore > 75
                      ? 'text-red-400'
                      : selectedGate.bottleneckRiskScore > 50
                      ? 'text-amber-400'
                      : 'text-emerald-400'
                  }`}
                >
                  {selectedGate.bottleneckRiskScore}%
                </span>
                <span className="text-[10px] text-slate-500 block">Downstream steps</span>
              </div>
            </div>

            {/* Historical Precedent Comparison Box */}
            <div className="p-3.5 bg-slate-950/80 rounded-xl border border-slate-800 space-y-1">
              <div className="flex items-center gap-1.5 text-xs font-bold text-amber-300">
                <History className="w-3.5 h-3.5" />
                <span>Historical Precedent Grounding:</span>
              </div>
              <p className="text-xs text-slate-300 leading-relaxed">
                {selectedGate.historicalPeakMatch}. In 2015, holding crowds at this barrier for 22 continuous minutes produced a 3-ton compression shockwave when gates suddenly opened. 
              </p>
              <p className="text-[11px] text-emerald-300 pt-1">
                Recommendation: Pulsing <strong>{selectedGate.suggestedPulseBatchSize} devotees every {selectedGate.suggestedIntervalSeconds}s</strong> keeps step speed at a safe 1.1 m/s without back-pressure.
              </p>
            </div>

            {/* Visual Pulse Timeline Bar */}
            <div className="space-y-1.5">
              <div className="flex items-center justify-between text-xs text-slate-400">
                <span>Release Pulse Cycle Execution:</span>
                <span className="font-mono text-emerald-400 font-semibold">
                  Cadence: {selectedGate.suggestedIntervalSeconds}s interval
                </span>
              </div>
              <div className="w-full bg-slate-950 rounded-full h-3 overflow-hidden border border-slate-800 flex">
                <div
                  className="bg-emerald-500 h-full transition-all duration-1000"
                  style={{
                    width: `${Math.min(
                      100,
                      (1 -
                        (pulseCountdowns[selectedGate.id] ?? selectedGate.suggestedIntervalSeconds) /
                          selectedGate.suggestedIntervalSeconds) *
                        100
                    )}%`,
                  }}
                />
              </div>
            </div>
          </div>

          {/* Action Row */}
          <div className="pt-6 border-t border-slate-800 mt-6 flex flex-wrap items-center justify-between gap-3">
            <div className="text-xs text-slate-400 flex items-center gap-2">
              <span className="w-2 h-2 rounded-full bg-emerald-400 animate-ping" />
              <span>Automated Schedule Dispatcher Armed</span>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => handleExecuteRelease(selectedGate)}
                className="py-2.5 px-5 bg-emerald-600 hover:bg-emerald-500 text-white rounded-xl text-xs font-black transition-all flex items-center gap-1.5 shadow-lg shadow-emerald-600/30 cursor-pointer"
              >
                <Play className="w-4 h-4" />
                <span>Execute Barrier Pulse ({selectedGate.suggestedPulseBatchSize} PAX)</span>
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

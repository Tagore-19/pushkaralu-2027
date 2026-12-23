import React, { useState, useEffect, useMemo, useRef } from 'react';
import { usePushkar } from '../context/PushkarContext';
import { AiCrowdDispersalPlan, DispersalSlot, GhatSector } from '../types';
import { ttsService } from '../services/ttsService';
import { authorizedFetch } from '../lib/liveSyncService';
import {
  Sparkles,
  Clock,
  AlertTriangle,
  ShieldAlert,
  ArrowRight,
  CheckCircle2,
  Megaphone,
  Radio,
  Play,
  Pause,
  RotateCcw,
  Volume2,
  VolumeX,
  Copy,
  Check,
  Users,
  MapPin,
  Bus,
  ShieldCheck,
  Layers,
  Send,
  Sliders,
  ExternalLink,
  ChevronRight,
  TrendingDown,
  AlertOctagon,
} from 'lucide-react';

interface AiCrowdDispersalPlannerProps {
  onSelectGhatOnMap?: (ghatId: string) => void;
}

export const AiCrowdDispersalPlanner: React.FC<AiCrowdDispersalPlannerProps> = ({
  onSelectGhatOnMap,
}) => {
  const {
    ghats,
    selectedGhat,
    setSelectedGhat,
    sendLocalPushNotification,
    language: appLanguage,
  } = usePushkar();

  // Find most congested ghat or default
  const highCongestionGhats = useMemo(() => {
    return [...ghats].sort((a, b) => b.density - a.density);
  }, [ghats]);

  const [targetGhatId, setTargetGhatId] = useState<string>(
    highCongestionGhats[0]?.id || 'kotilingala-ghat'
  );

  const selectedGhatData = useMemo(() => {
    return ghats.find((g) => g.id === targetGhatId) || ghats[0];
  }, [ghats, targetGhatId]);

  // Dispersal configuration
  const [targetDensityGoal, setTargetDensityGoal] = useState<number>(1.8);
  const [inflowThrottlingPct, setInflowThrottlingPct] = useState<number>(70);
  const [isGenerating, setIsGenerating] = useState(false);
  const [dispersalPlan, setDispersalPlan] = useState<AiCrowdDispersalPlan | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  // Active Broadcast tab
  const [broadcastLang, setBroadcastLang] = useState<'te' | 'hi' | 'mr' | 'en'>(
    appLanguage === 'te'
      ? 'te'
      : appLanguage === 'hi'
      ? 'hi'
      : appLanguage === 'mr'
      ? 'mr'
      : 'en'
  );
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [copiedScript, setCopiedScript] = useState(false);
  const [copiedTactical, setCopiedTactical] = useState(false);
  const [broadcastDispatched, setBroadcastDispatched] = useState(false);

  // Execution Simulation Stepper
  const [simulationActive, setSimulationActive] = useState(false);
  const [currentSlotIndex, setCurrentSlotIndex] = useState(0);
  const [simulatedDensity, setSimulatedDensity] = useState<number>(
    selectedGhatData ? selectedGhatData.density : 3.8
  );
  const [simulatedProgressSec, setSimulatedProgressSec] = useState(0);
  const timerRef = useRef<NodeJS.Timeout | null>(null);

  // Volunteer Checklist local state
  const [checkedVolunteerTasks, setCheckedVolunteerTasks] = useState<Record<number, boolean>>({});

  // Reset simulated density when target ghat changes
  useEffect(() => {
    if (!simulationActive) {
      setSimulatedDensity(selectedGhatData?.density || 3.8);
    }
  }, [selectedGhatData, simulationActive]);

  // Stop TTS on unmount
  useEffect(() => {
    return () => {
      ttsService.stop();
      if (timerRef.current) clearInterval(timerRef.current);
    };
  }, []);

  // Compute Adjacent Candidate Receiver Ghats with low density
  const candidateReceivers = useMemo(() => {
    return ghats
      .filter((g) => g.id !== targetGhatId)
      .map((g) => ({
        id: g.id,
        name: g.name,
        currentDensity: g.density,
        spareCapacity: Math.max(0, g.capacity - g.currentCount),
      }))
      .sort((a, b) => a.currentDensity - b.currentDensity);
  }, [ghats, targetGhatId]);

  // Request AI Crowd Dispersal Plan from Server
  const generateDispersalPlan = async () => {
    if (!selectedGhatData) return;
    setIsGenerating(true);
    setErrorMessage(null);
    setBroadcastDispatched(false);
    setSimulationActive(false);

    try {
      const pinchPoints = [
        'Main stone stepped bund (4m choke point)',
        'Outer Barricade Gate 2 holding pen confluence',
        'Bazaar link road exit bottleneck',
      ];

      const res = await authorizedFetch('/api/crowd/plan-dispersal', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ghatId: selectedGhatData.id,
          ghatName: selectedGhatData.name,
          currentDensity: selectedGhatData.density,
          currentCount: selectedGhatData.currentCount,
          capacity: selectedGhatData.capacity,
          inflowRate: selectedGhatData.status === 'surge_critical' ? 240 : 160,
          outflowRate: 75,
          inflowThrottlingPct,
          pinchPoints,
          adjacentGhats: candidateReceivers.slice(0, 3),
          targetDensity: targetDensityGoal,
          urgency: selectedGhatData.density >= 4.0 ? 'critical' : 'elevated',
        }),
      });

      if (!res.ok) {
        throw new Error(`Server returned HTTP ${res.status}`);
      }

      const plan: AiCrowdDispersalPlan = await res.json();
      setDispersalPlan(plan);
      setSimulatedDensity(plan.startingDensity);
      setCurrentSlotIndex(0);
      setSimulatedProgressSec(0);
      setCheckedVolunteerTasks({});
    } catch (err: any) {
      console.error('Dispersal plan generation error:', err);
      setErrorMessage(err.message || 'Failed to generate AI dispersal plan');
    } finally {
      setIsGenerating(false);
    }
  };

  // Auto-generate plan on initial mount and whenever target ghat changes
  useEffect(() => {
    generateDispersalPlan();
  }, [targetGhatId]);

  const activePaScript = useMemo(() => {
    const pa = dispersalPlan?.automatedBroadcasts?.publicAddress;
    if (!pa) return '';
    if (broadcastLang === 'mr') {
      return pa.mr || pa.hi || pa.en;
    }
    return pa[broadcastLang] || pa.en;
  }, [dispersalPlan, broadcastLang]);

  // Handle TTS Playback
  const handleToggleTts = async () => {
    if (isSpeaking) {
      ttsService.stop();
      setIsSpeaking(false);
      return;
    }

    if (!dispersalPlan?.automatedBroadcasts?.publicAddress) return;

    const textToSpeak = activePaScript;
    if (!textToSpeak) return;

    setIsSpeaking(true);
    try {
      await ttsService.speak(textToSpeak, broadcastLang, {
        speed: 0.82,
        onEnd: () => setIsSpeaking(false),
        onError: () => setIsSpeaking(false),
      });
    } catch (err) {
      console.error('TTS speech error:', err);
      setIsSpeaking(false);
    }
  };

  // Copy Broadcast Script
  const copyScriptToClipboard = (text: string) => {
    navigator.clipboard.writeText(text);
    setCopiedScript(true);
    setTimeout(() => setCopiedScript(false), 2500);
  };

  // Copy Police Order
  const copyTacticalOrder = (text: string) => {
    navigator.clipboard.writeText(text);
    setCopiedTactical(true);
    setTimeout(() => setCopiedTactical(false), 2500);
  };

  // Dispatch Broadcast to PA System & Notification tray
  const handleDispatchBroadcast = () => {
    if (!dispersalPlan) return;
    setBroadcastDispatched(true);
    sendLocalPushNotification(
      `Dispersal Broadcast Dispatched: ${selectedGhatData.name}`,
      `Phased clearance protocol activated. Redirecting devotees to ${dispersalPlan.optimalClearingSlots[0]?.receiverGhatName || 'Saraswati Ghat'}. Free electric shuttles deployed.`,
      'route_diversion',
      selectedGhatData.id
    );
  };

  // Simulation execution ticker
  useEffect(() => {
    if (simulationActive && dispersalPlan) {
      timerRef.current = setInterval(() => {
        setSimulatedProgressSec((prev) => {
          const nextSec = prev + 1;
          const slots = dispersalPlan.optimalClearingSlots;
          const totalSlots = slots.length;

          // Slot 1: 0 - 15s (scaled representation of 15 mins)
          // Slot 2: 15 - 35s
          // Slot 3: 35 - 50s
          if (nextSec < 15) {
            setCurrentSlotIndex(0);
            const slot = slots[0];
            const startD = dispersalPlan.startingDensity;
            const endD = slot.targetDensityAtEnd;
            const interp = startD - ((startD - endD) * (nextSec / 15));
            setSimulatedDensity(Number(interp.toFixed(2)));
          } else if (nextSec < 35 && totalSlots > 1) {
            setCurrentSlotIndex(1);
            const slot1 = slots[0];
            const slot2 = slots[1];
            const startD = slot1.targetDensityAtEnd;
            const endD = slot2.targetDensityAtEnd;
            const interp = startD - ((startD - endD) * ((nextSec - 15) / 20));
            setSimulatedDensity(Number(interp.toFixed(2)));
          } else if (nextSec < 50 && totalSlots > 2) {
            setCurrentSlotIndex(2);
            const slot2 = slots[1];
            const slot3 = slots[2];
            const startD = slot2.targetDensityAtEnd;
            const endD = slot3.targetDensityAtEnd;
            const interp = startD - ((startD - endD) * ((nextSec - 35) / 15));
            setSimulatedDensity(Number(interp.toFixed(2)));
          } else {
            // Completed
            setSimulationActive(false);
            setSimulatedDensity(dispersalPlan.projectedFinalDensity);
            return 50;
          }

          return nextSec;
        });
      }, 750);
    } else {
      if (timerRef.current) clearInterval(timerRef.current);
    }

    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
    };
  }, [simulationActive, dispersalPlan]);

  const resetSimulation = () => {
    setSimulationActive(false);
    setSimulatedProgressSec(0);
    setCurrentSlotIndex(0);
    if (dispersalPlan) {
      setSimulatedDensity(dispersalPlan.startingDensity);
    }
  };

  return (
    <div className="space-y-6">
      {/* Top Banner & Control Strip */}
      <div className="p-5 bg-slate-900 border border-slate-800 rounded-2xl">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="flex items-start gap-3.5">
            <div className="w-11 h-11 rounded-xl bg-purple-700 flex items-center justify-center text-white shrink-0 shadow-md">
              <Sparkles className="w-5 h-5 text-purple-200" />
            </div>
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h3 className="text-base font-bold text-white">
                  AI Crowd Dispersal Planner & Clearance Engine
                </h3>
                <span className="text-xs text-slate-400">
                  · Phased Evacuation &amp; PA Broadcast Automation
                </span>
              </div>
              <p className="text-xs text-slate-400 mt-1 max-w-2xl">
                Continuously analyzes real-time density bottlenecks (&gt;3.0 ppl/m²), computes mathematically calibrated phased time slots for clearing high-congestion riverbanks, and produces calm multilingual broadcast messages for authorities.
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <button
              onClick={generateDispersalPlan}
              disabled={isGenerating}
              className="py-2 px-4 bg-purple-700 hover:bg-purple-600 disabled:bg-purple-900 text-white rounded-xl text-xs font-bold transition-all shadow-md flex items-center gap-2 cursor-pointer"
            >
              <Sparkles className={`w-4 h-4 ${isGenerating ? 'animate-spin' : ''}`} />
              <span>{isGenerating ? 'Computing Optimal Slots...' : 'Recalculate AI Dispersal Plan'}</span>
            </button>
          </div>
        </div>

        {/* Ghat Selector & Congestion Indicator Grid */}
        <div className="mt-5 pt-4 border-t border-slate-800 grid grid-cols-1 md:grid-cols-4 gap-3">
          <div className="md:col-span-2">
            <label className="text-[11px] font-semibold text-slate-400 block mb-1.5 flex items-center justify-between">
              <span>Select High-Congestion Ghat to Clear:</span>
              <span className="text-slate-500 text-[10px]">Ranked by Real-Time Density</span>
            </label>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
              {highCongestionGhats.slice(0, 6).map((g) => {
                const isSelected = g.id === targetGhatId;
                const isCritical = g.density >= 4.0;
                const isElevated = g.density >= 2.8 && g.density < 4.0;

                return (
                  <button
                    key={g.id}
                    onClick={() => {
                      setTargetGhatId(g.id);
                      setSimulationActive(false);
                      setSimulatedProgressSec(0);
                    }}
                    className={`p-2 rounded-xl text-left border transition-all cursor-pointer ${
                      isSelected
                        ? 'bg-purple-950 border-purple-500 text-white ring-1 ring-purple-500'
                        : 'bg-slate-950 border-slate-800 text-slate-300 hover:bg-slate-800'
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-bold truncate max-w-[120px]">{g.name}</span>
                      <span
                        className={`text-[10px] font-mono px-1.5 py-0.2 rounded font-bold ${
                          isCritical
                            ? 'bg-red-950 text-red-300 border border-red-800'
                            : isElevated
                            ? 'bg-amber-950 text-amber-300 border border-amber-800'
                            : 'bg-emerald-950 text-emerald-300 border border-emerald-800'
                        }`}
                      >
                        {g.density.toFixed(1)} /m²
                      </span>
                    </div>
                    <div className="text-[10px] text-slate-400 mt-1 flex items-center justify-between">
                      <span>{Math.round((g.currentCount / g.capacity) * 100)}% Cap</span>
                      <span className="capitalize text-slate-500">{g.status.replace('_', ' ')}</span>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          <div>
            <label className="text-[11px] font-semibold text-slate-400 block mb-1.5">
              Target Density Goal (ppl/m²):
            </label>
            <div className="p-3 bg-slate-950 border border-slate-800 rounded-xl space-y-2">
              <div className="flex items-center justify-between text-xs">
                <span className="text-slate-400">Target Clearing Level:</span>
                <span className="font-mono font-bold text-emerald-400 text-sm">
                  {targetDensityGoal.toFixed(1)} ppl/m²
                </span>
              </div>
              <input
                type="range"
                min="1.2"
                max="2.5"
                step="0.1"
                value={targetDensityGoal}
                onChange={(e) => setTargetDensityGoal(parseFloat(e.target.value))}
                className="w-full accent-purple-500 h-1.5 bg-slate-800 rounded-lg cursor-pointer"
              />
              <div className="flex justify-between text-[10px] text-slate-500 font-mono">
                <span>1.2 (Safe/Serene)</span>
                <span>1.8 (Nominal)</span>
                <span>2.5 (Manageable)</span>
              </div>
            </div>
          </div>

          <div>
            <label className="text-[11px] font-semibold text-slate-400 block mb-1.5">
              Inflow Throttle Ratio:
            </label>
            <div className="p-3 bg-slate-950 border border-slate-800 rounded-xl space-y-2">
              <div className="flex items-center justify-between text-xs">
                <span className="text-slate-400">Entry Barricade Lock:</span>
                <span className="font-mono font-bold text-amber-400 text-sm">
                  {inflowThrottlingPct}% Choke
                </span>
              </div>
              <input
                type="range"
                min="50"
                max="90"
                step="5"
                value={inflowThrottlingPct}
                onChange={(e) => setInflowThrottlingPct(parseInt(e.target.value))}
                className="w-full accent-amber-500 h-1.5 bg-slate-800 rounded-lg cursor-pointer"
              />
              <div className="flex justify-between text-[10px] text-slate-500 font-mono">
                <span>50% (Mild)</span>
                <span>70% (Standard)</span>
                <span>90% (Strict)</span>
              </div>
            </div>
          </div>
        </div>
      </div>

      {errorMessage && (
        <div className="p-4 bg-red-950/80 border border-red-800 rounded-xl text-red-200 text-xs flex items-center gap-3">
          <AlertOctagon className="w-5 h-5 text-red-400 shrink-0" />
          <span>{errorMessage}</span>
        </div>
      )}

      {/* Main Analysis & Dispersal Schedule Display */}
      {dispersalPlan && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Left 2 Cols: Clearing Timeline & Live Execution Stepper */}
          <div className="lg:col-span-2 space-y-6">
            {/* Live Clearing Simulation & Telemetry Header */}
            <div className="p-5 bg-slate-900 border border-slate-800 rounded-2xl space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-xl bg-purple-950 border border-purple-800 flex items-center justify-center text-purple-300 font-bold">
                    <Clock className="w-5 h-5" />
                  </div>
                  <div>
                    <h4 className="text-sm font-bold text-white flex flex-wrap items-center gap-2">
                      <span>Dispersal Plan #{dispersalPlan.planId}</span>
                      <span aria-hidden="true" className="text-slate-600">·</span>
                      <span className="text-xs text-emerald-400 font-mono tabular-nums font-semibold">
                        {dispersalPlan.confidenceScore}% Model Confidence
                      </span>
                    </h4>
                    <p className="text-xs text-slate-400 mt-0.5">
                      Target Ghat: <strong className="text-white">{dispersalPlan.targetGhatName}</strong> · Estimated Full Clearance: <strong className="text-purple-300">{dispersalPlan.totalEstimatedDurationMinutes} Minutes</strong>
                    </p>
                  </div>
                </div>

                {/* Simulation Control Buttons */}
                <div className="flex items-center gap-2">
                  <button
                    onClick={() => setSimulationActive(!simulationActive)}
                    className={`py-1.5 px-3 rounded-lg text-xs font-bold transition-all flex items-center gap-1.5 cursor-pointer ${
                      simulationActive
                        ? 'bg-amber-600 hover:bg-amber-500 text-white'
                        : 'bg-purple-700 hover:bg-purple-600 text-white'
                    }`}
                  >
                    {simulationActive ? (
                      <>
                        <Pause className="w-3.5 h-3.5" />
                        <span>Pause Simulation</span>
                      </>
                    ) : (
                      <>
                        <Play className="w-3.5 h-3.5" />
                        <span>Simulate Dispersal Execution</span>
                      </>
                    )}
                  </button>

                  <button
                    onClick={resetSimulation}
                    className="p-1.5 bg-slate-800 hover:bg-slate-700 text-slate-300 rounded-lg text-xs transition-colors cursor-pointer"
                    title="Reset Simulation"
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>

              {/* Density Relocation Metric Cards */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 py-3 border-y border-slate-800">
                <div className="p-3 bg-slate-950 rounded-xl border border-slate-800">
                  <span className="text-[10px] font-semibold text-slate-400 block uppercase">
                    Initial Density
                  </span>
                  <div className="flex items-baseline gap-1 mt-1">
                    <span className="text-lg font-mono font-bold text-red-400">
                      {dispersalPlan.startingDensity.toFixed(1)}
                    </span>
                    <span className="text-[10px] text-slate-500">ppl/m²</span>
                  </div>
                  <span className="text-[10px] text-red-400 font-medium">Critical Stampede Risk</span>
                </div>

                <div className="p-3 bg-slate-950 rounded-xl border border-slate-800">
                  <span className="text-[10px] font-semibold text-slate-400 block uppercase">
                    Simulated Current
                  </span>
                  <div className="flex items-baseline gap-1 mt-1">
                    <span
                      className={`text-lg font-mono font-bold ${
                        simulatedDensity <= 2.0
                          ? 'text-emerald-400'
                          : simulatedDensity <= 3.0
                          ? 'text-amber-400'
                          : 'text-red-400'
                      }`}
                    >
                      {simulatedDensity.toFixed(1)}
                    </span>
                    <span className="text-[10px] text-slate-500">ppl/m²</span>
                  </div>
                  <div className="w-full bg-slate-800 rounded-full h-1 mt-1.5 overflow-hidden">
                    <div
                      className={`h-full transition-all duration-500 ${
                        simulatedDensity <= 2.0
                          ? 'bg-emerald-500'
                          : simulatedDensity <= 3.0
                          ? 'bg-amber-500'
                          : 'bg-red-500'
                      }`}
                      style={{
                        width: `${Math.min(100, (simulatedDensity / 4.5) * 100)}%`,
                      }}
                    />
                  </div>
                </div>

                <div className="p-3 bg-slate-950 rounded-xl border border-slate-800">
                  <span className="text-[10px] font-semibold text-slate-400 block uppercase">
                    Projected Final
                  </span>
                  <div className="flex items-baseline gap-1 mt-1">
                    <span className="text-lg font-mono font-bold text-emerald-400">
                      {dispersalPlan.projectedFinalDensity.toFixed(1)}
                    </span>
                    <span className="text-[10px] text-slate-500">ppl/m²</span>
                  </div>
                  <span className="text-[10px] text-emerald-400 font-medium flex items-center gap-0.5">
                    <TrendingDown className="w-3 h-3" />
                    <span>
                      -
                      {Math.round(
                        ((dispersalPlan.startingDensity - dispersalPlan.projectedFinalDensity) /
                          dispersalPlan.startingDensity) *
                          100
                      )}
                      % Congestion
                    </span>
                  </span>
                </div>

                <div className="p-3 bg-slate-950 rounded-xl border border-slate-800">
                  <span className="text-[10px] font-semibold text-slate-400 block uppercase">
                    Devotees Diverted
                  </span>
                  <div className="flex items-baseline gap-1 mt-1">
                    <span className="text-lg font-mono font-bold text-blue-400">
                      {dispersalPlan.devoteesToRelocate.toLocaleString()}
                    </span>
                    <span className="text-[10px] text-slate-500">pilgrims</span>
                  </div>
                  <span className="text-[10px] text-blue-300 font-medium">To Lower Ghats</span>
                </div>
              </div>

              {/* Progress bar across simulation duration */}
              {simulationActive && (
                <div className="p-3 bg-purple-950/60 border border-purple-800 rounded-xl space-y-1.5 animate-pulse">
                  <div className="flex items-center justify-between text-xs text-purple-200">
                    <span className="font-semibold flex items-center gap-1.5">
                      <Radio className="w-3.5 h-3.5 text-purple-400 animate-spin" />
                      <span>Live Phased Dispersal Active: Slot #{currentSlotIndex + 1}</span>
                    </span>
                    <span className="font-mono text-[11px] text-purple-300">
                      Elapsed: {simulatedProgressSec}s / 50s scaled
                    </span>
                  </div>
                  <div className="w-full bg-slate-900 rounded-full h-2 overflow-hidden">
                    <div
                      className="bg-purple-500 h-full transition-all duration-300"
                      style={{ width: `${(simulatedProgressSec / 50) * 100}%` }}
                    />
                  </div>
                </div>
              )}
            </div>

            {/* Optimal Phased Clearing Time Slots */}
            <div className="p-5 bg-slate-900 border border-slate-800 rounded-2xl space-y-4">
              <div className="flex items-center justify-between">
                <div>
                  <h4 className="text-sm font-bold text-white flex items-center gap-2">
                    <Layers className="w-4 h-4 text-purple-400" />
                    <span>Optimal Clearing Time Slots & Gate Protocols</span>
                  </h4>
                  <p className="text-xs text-slate-400 mt-0.5">
                    Sequential phased clearance schedule designed to prevent backward compression waves
                  </p>
                </div>
                <span className="text-xs text-slate-500 font-mono">
                  {dispersalPlan.optimalClearingSlots.length} Phases Total
                </span>
              </div>

              <div className="space-y-3">
                {dispersalPlan.optimalClearingSlots.map((slot, idx) => {
                  const isCurrentSlot = simulationActive && currentSlotIndex === idx;
                  const isDone = simulationActive && currentSlotIndex > idx;

                  return (
                    <div
                      key={slot.slotNumber}
                      className={`p-4 rounded-xl border transition-all ${
                        isCurrentSlot
                          ? 'bg-purple-950/70 border-purple-500 ring-1 ring-purple-500'
                          : isDone
                          ? 'bg-slate-950 border-emerald-900/50'
                          : 'bg-slate-950 border-slate-800'
                      }`}
                    >
                      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                        <div className="flex items-center gap-2.5">
                          <span
                            className={`w-6 h-6 rounded-lg text-xs font-mono font-bold flex items-center justify-center ${
                              isCurrentSlot
                                ? 'bg-purple-600 text-white'
                                : isDone
                                ? 'bg-emerald-700 text-white'
                                : 'bg-slate-800 text-slate-300'
                            }`}
                          >
                            {isDone ? <Check className="w-3.5 h-3.5" /> : slot.slotNumber}
                          </span>
                          <div>
                            <span className="text-xs font-bold text-white block">
                              Phase {slot.slotNumber}: {slot.phaseName}
                            </span>
                            <span className="text-[11px] font-mono text-purple-300 font-semibold">
                              ⏱️ Window: {slot.timeWindow}
                            </span>
                          </div>
                        </div>

                        <div className="flex items-center gap-3 text-xs">
                          <div className="text-right">
                            <span className="text-[10px] text-slate-400 block">Target Density</span>
                            <span className="font-mono font-bold text-emerald-400">
                              {slot.targetDensityAtEnd.toFixed(1)} ppl/m²
                            </span>
                          </div>
                          <div className="text-right pl-3 border-l border-slate-800">
                            <span className="text-[10px] text-slate-400 block">Diverting Devotees</span>
                            <span className="font-mono font-bold text-blue-300">
                              ~{slot.estimatedRelocatedCount.toLocaleString()}
                            </span>
                          </div>
                        </div>
                      </div>

                      {/* Action Protocol */}
                      <p className="text-xs text-slate-300 mt-2.5 pl-8 leading-relaxed">
                        {slot.actionProtocol}
                      </p>

                      {/* Tactical Gates & Receiver Ghat */}
                      <div className="mt-3 pt-2.5 border-t border-slate-850 pl-8 flex flex-wrap items-center justify-between gap-2 text-xs">
                        <div className="flex items-center gap-1.5 text-slate-400">
                          <ShieldCheck className="w-3.5 h-3.5 text-amber-400 shrink-0" />
                          <span className="text-slate-400 text-[11px]">Gate Control:</span>
                          <span className="text-amber-200 font-mono text-[11px] font-medium">
                            {slot.tacticalGates}
                          </span>
                        </div>

                        <div className="flex items-center gap-1.5 text-slate-400">
                          <MapPin className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                          <span className="text-slate-400 text-[11px]">Primary Receiver:</span>
                          {onSelectGhatOnMap ? (
                            <button
                              type="button"
                              onClick={() => {
                                const target = ghats.find((g) => g.id === slot.receiverGhatId);
                                if (target) setSelectedGhat(target);
                                onSelectGhatOnMap(slot.receiverGhatId);
                              }}
                              className="text-emerald-300 hover:text-emerald-200 underline font-bold text-[11px] flex items-center gap-1 cursor-pointer"
                            >
                              <span>{slot.receiverGhatName}</span>
                              <ExternalLink className="w-3 h-3" />
                            </button>
                          ) : (
                            <span className="text-emerald-300 font-bold text-[11px]">
                              {slot.receiverGhatName}
                            </span>
                          )}
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Safety Precautions & Operational Directives */}
            <div className="p-4 bg-slate-900 border border-slate-800 rounded-2xl space-y-2.5">
              <h5 className="text-xs font-bold text-slate-300 flex items-center gap-2">
                <AlertTriangle className="w-3.5 h-3.5 text-amber-400" />
                <span>Critical Crowd Psychology Directives for Dispersal Operations</span>
              </h5>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-2 text-xs text-slate-400">
                {dispersalPlan.safetyPrecautions.map((precaution, idx) => (
                  <div
                    key={idx}
                    className="p-2.5 bg-slate-950 rounded-xl border border-slate-800 leading-relaxed text-[11px]"
                  >
                    <span className="text-purple-400 font-bold mr-1">#{idx + 1}</span>
                    {precaution}
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Right Col: Automated Broadcast Messages & Tactical Controls */}
          <div className="space-y-6">
            {/* Multi-Channel Automated Broadcasts */}
            <div className="p-5 bg-slate-900 border border-slate-800 rounded-2xl space-y-4">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Megaphone className="w-4 h-4 text-blue-400" />
                  <h4 className="text-sm font-bold text-white">Automated Broadcast Messages</h4>
                </div>
                <span className="text-[11px] font-mono text-blue-300 font-semibold">
                  PA &amp; Radio Towers
                </span>
              </div>

              {/* Language Selector for PA Audio */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-1 p-1 bg-slate-950 border border-slate-800 rounded-xl">
                <button
                  type="button"
                  onClick={() => {
                    ttsService.stop();
                    setIsSpeaking(false);
                    setBroadcastLang('te');
                  }}
                  className={`py-1.5 px-2 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                    broadcastLang === 'te'
                      ? 'bg-blue-600 text-white'
                      : 'text-slate-400 hover:text-white'
                  }`}
                >
                  తెలుగు
                </button>
                <button
                  type="button"
                  onClick={() => {
                    ttsService.stop();
                    setIsSpeaking(false);
                    setBroadcastLang('hi');
                  }}
                  className={`py-1.5 px-2 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                    broadcastLang === 'hi'
                      ? 'bg-blue-600 text-white'
                      : 'text-slate-400 hover:text-white'
                  }`}
                >
                  हिंदी
                </button>
                <button
                  type="button"
                  onClick={() => {
                    ttsService.stop();
                    setIsSpeaking(false);
                    setBroadcastLang('mr');
                  }}
                  className={`py-1.5 px-2 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                    broadcastLang === 'mr'
                      ? 'bg-blue-600 text-white'
                      : 'text-slate-400 hover:text-white'
                  }`}
                >
                  मराठी
                </button>
                <button
                  type="button"
                  onClick={() => {
                    ttsService.stop();
                    setIsSpeaking(false);
                    setBroadcastLang('en');
                  }}
                  className={`py-1.5 px-2 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                    broadcastLang === 'en'
                      ? 'bg-blue-600 text-white'
                      : 'text-slate-400 hover:text-white'
                  }`}
                >
                  English
                </button>
              </div>

              {/* Public Address Speech Script Box */}
              <div className="p-3.5 bg-slate-950 border border-slate-800 rounded-xl space-y-2.5">
                <div className="flex items-center justify-between text-[11px] text-slate-400">
                  <span className="font-semibold text-white">Megaphone / Tower Audio Script</span>
                  <span className="text-[10px] text-emerald-400 font-mono">Calming / Reassuring</span>
                </div>

                <p className="text-xs text-slate-200 leading-relaxed font-sans min-h-[90px] p-2 bg-slate-900/60 rounded-lg border border-slate-800">
                  {activePaScript}
                </p>

                {/* TTS Audio Controls & Copy */}
                <div className="flex items-center justify-between gap-2 pt-1">
                  <button
                    type="button"
                    onClick={handleToggleTts}
                    className={`py-1.5 px-3 rounded-lg text-xs font-bold transition-all flex items-center gap-1.5 cursor-pointer ${
                      isSpeaking
                        ? 'bg-red-700 hover:bg-red-600 text-white animate-pulse'
                        : 'bg-blue-600 hover:bg-blue-500 text-white'
                    }`}
                  >
                    {isSpeaking ? (
                      <>
                        <VolumeX className="w-3.5 h-3.5" />
                        <span>Stop Voice</span>
                      </>
                    ) : (
                      <>
                        <Volume2 className="w-3.5 h-3.5" />
                        <span>Read Aloud (TTS)</span>
                      </>
                    )}
                  </button>

                  <button
                    type="button"
                    onClick={() => copyScriptToClipboard(activePaScript)}
                    className="py-1.5 px-3 bg-slate-800 hover:bg-slate-700 text-slate-300 rounded-lg text-xs font-semibold flex items-center gap-1.5 transition-colors cursor-pointer"
                  >
                    {copiedScript ? (
                      <>
                        <Check className="w-3.5 h-3.5 text-emerald-400" />
                        <span className="text-emerald-400">Copied!</span>
                      </>
                    ) : (
                      <>
                        <Copy className="w-3.5 h-3.5" />
                        <span>Copy Script</span>
                      </>
                    )}
                  </button>
                </div>
              </div>

              {/* Police/SDRF Tactical Dispatch Code */}
              <div className="p-3.5 bg-slate-950 border border-slate-800 rounded-xl space-y-2">
                <div className="flex items-center justify-between text-[11px]">
                  <span className="font-semibold text-amber-400 flex items-center gap-1.5">
                    <Radio className="w-3.5 h-3.5 text-amber-400" />
                    <span>Police & SDRF Tactical Walkie-Talkie Code</span>
                  </span>
                  <span className="text-[10px] font-mono text-slate-500">Encrypted Ch. 4</span>
                </div>

                <div className="p-2.5 bg-amber-950/20 border border-amber-900/60 rounded-lg text-[11px] font-mono text-amber-200 leading-relaxed">
                  {dispersalPlan.automatedBroadcasts.policeTacticalOrder}
                </div>

                <button
                  onClick={() =>
                    copyTacticalOrder(dispersalPlan.automatedBroadcasts.policeTacticalOrder)
                  }
                  className="w-full py-1.5 px-3 bg-slate-800 hover:bg-slate-700 text-slate-300 rounded-lg text-xs font-semibold flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
                >
                  {copiedTactical ? (
                    <>
                      <Check className="w-3.5 h-3.5 text-emerald-400" />
                      <span className="text-emerald-400">Copied Tactical Dispatch!</span>
                    </>
                  ) : (
                    <>
                      <Copy className="w-3.5 h-3.5" />
                      <span>Copy Police Tactical Dispatch</span>
                    </>
                  )}
                </button>
              </div>

              {/* Trigger Official System-Wide Dispatch */}
              <div className="pt-2">
                <button
                  onClick={handleDispatchBroadcast}
                  disabled={broadcastDispatched}
                  className={`w-full py-2.5 px-4 rounded-xl text-xs font-bold transition-all shadow-md flex items-center justify-center gap-2 cursor-pointer ${
                    broadcastDispatched
                      ? 'bg-emerald-800 text-emerald-100 cursor-default'
                      : 'bg-blue-600 hover:bg-blue-500 text-white'
                  }`}
                >
                  {broadcastDispatched ? (
                    <>
                      <CheckCircle2 className="w-4 h-4 text-emerald-300" />
                      <span>Dispatched to PA Audio Towers & Notification Tray</span>
                    </>
                  ) : (
                    <>
                      <Send className="w-4 h-4" />
                      <span>Broadcast to PA Audio Towers & All Volunteers</span>
                    </>
                  )}
                </button>
              </div>
            </div>

            {/* Volunteer Field Action Checklist */}
            <div className="p-5 bg-slate-900 border border-slate-800 rounded-2xl space-y-3">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Users className="w-4 h-4 text-emerald-400" />
                  <h4 className="text-sm font-bold text-white">Volunteer Deployment Checklist</h4>
                </div>
                <span className="text-[10px] text-slate-400 font-mono">
                  {Object.values(checkedVolunteerTasks).filter(Boolean).length} /{' '}
                  {dispersalPlan.automatedBroadcasts.volunteerActionChecklist.length} Complete
                </span>
              </div>

              <div className="space-y-2">
                {dispersalPlan.automatedBroadcasts.volunteerActionChecklist.map((task, idx) => {
                  const isChecked = !!checkedVolunteerTasks[idx];

                  return (
                    <label
                      key={idx}
                      className={`flex items-start gap-2.5 p-2.5 rounded-xl border text-xs cursor-pointer transition-all ${
                        isChecked
                          ? 'bg-emerald-950/40 border-emerald-800 text-slate-300 line-through'
                          : 'bg-slate-950 border-slate-800 text-slate-200 hover:bg-slate-850'
                      }`}
                    >
                      <input
                        type="checkbox"
                        checked={isChecked}
                        onChange={() => {
                          setCheckedVolunteerTasks((prev) => ({
                            ...prev,
                            [idx]: !prev[idx],
                          }));
                        }}
                        className="mt-0.5 accent-emerald-500 rounded cursor-pointer"
                      />
                      <span className="leading-snug">{task}</span>
                    </label>
                  );
                })}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

import React, { useState } from 'react';
import { usePushkar } from '../context/PushkarContext';
import { AnomalyAnalysisResult, AnnouncementResult, GhatGateState } from '../types';
import {
  ShieldAlert,
  Radio,
  Cpu,
  Megaphone,
  AlertOctagon,
  CheckCircle,
  Truck,
  RotateCcw,
  Volume2,
  VolumeX,
  Play,
  Layers,
  ArrowRight,
  TrendingUp,
  Car,
  Clock,
  QrCode,
  Activity,
  Sparkles,
  Route,
  Waves,
  Droplets,
  Users,
  Lock,
  Unlock,
} from 'lucide-react';
import { VipMovementOverlay } from './VipMovementOverlay';
import { CrowdFlowScheduler } from './CrowdFlowScheduler';
import { VolunteerGateScanner } from './VolunteerGateScanner';
import { AiSentimentThreatTriage } from './AiSentimentThreatTriage';
import { AiCrowdDispersalPlanner } from './AiCrowdDispersalPlanner';
import { AiDynamicEvacuationRouter } from './AiDynamicEvacuationRouter';
import { authorizedFetch } from '../lib/liveSyncService';

interface CommandDashboardProps {
  onSelectTab?: (tab: string) => void;
}

export const CommandDashboard: React.FC<CommandDashboardProps> = ({ onSelectTab }) => {
  const {
    ghats,
    incidents,
    dispatchQrtUnit,
    resolveIncident,
    simulateSurgeScenario,
    updateGhatOperationalTelemetry,
    activeSurgeName,
    event,
    language,
  } = usePushkar();

  const [selectedAnalysisGhat, setSelectedAnalysisGhat] = useState<string>(
    ghats.find((g) => g.status === 'surge_critical')?.id || ghats[0]?.id || 'kotilingala-ghat'
  );

  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [anomalyResult, setAnomalyResult] = useState<AnomalyAnalysisResult | null>(null);

  const [announcementType, setAnnouncementType] = useState('CROWD_DIVERSION');
  const [announcementLang, setAnnouncementLang] = useState<'te' | 'hi' | 'en'>(
    language === 'te' ? 'te' : language === 'hi' ? 'hi' : 'en'
  );
  const [isGeneratingPA, setIsGeneratingPA] = useState(false);
  const [announcementResult, setAnnouncementResult] = useState<AnnouncementResult | null>(null);
  const [isSpeaking, setIsSpeaking] = useState(false);

  // Barricade status toggles
  const [diversionActive, setDiversionActive] = useState(true);
  const [holdingPensActive, setHoldingPensActive] = useState(true);
  const [activeSubSection, setActiveSubSection] = useState<'incident_desk' | 'sentiment_threat_triage' | 'dispersal_planner' | 'evacuation_router' | 'vip_movement' | 'flow_scheduler' | 'gate_scanner'>('incident_desk');

  const targetGhatObj = ghats.find((g) => g.id === selectedAnalysisGhat) || ghats[0];

  // Call Server-side Gemini API for Anomaly Assessment
  const runCrowdAnalysis = async () => {
    setIsAnalyzing(true);
    try {
      const res = await authorizedFetch('/api/crowd/analyze-anomaly', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ghatName: targetGhatObj.name,
          density: targetGhatObj.density,
          capacity: targetGhatObj.capacity,
          currentCount: targetGhatObj.currentCount,
          inflowRate: targetGhatObj.status === 'surge_critical' ? 240 : 110,
          reportedIncidents: incidents.filter((i) => i.ghatId === targetGhatObj.id),
          weather: '33°C, intense sunshine, peak morning auspicious bathing hour',
        }),
      });

      const data = await res.json();
      setAnomalyResult(data);
    } catch (err) {
      console.error(err);
    } finally {
      setIsAnalyzing(false);
    }
  };

  // Call Server-side Gemini API for PA Announcement
  const generateBroadcast = async () => {
    setIsGeneratingPA(true);
    try {
      const res = await authorizedFetch('/api/advisory/generate-announcement', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          messageType: announcementType,
          targetGhat: targetGhatObj.name,
          details: `Current density is ${targetGhatObj.density} ppl/m2. Directing pilgrims to Saraswati and Markandeya Ghats.`,
          targetLanguage: announcementLang,
        }),
      });

      const data = await res.json();
      setAnnouncementResult(data);
    } catch (err) {
      console.error(err);
    } finally {
      setIsGeneratingPA(false);
    }
  };

  // Play announcement out loud via Web SpeechSynthesis API
  const speakAnnouncement = (text: string) => {
    if (!('speechSynthesis' in window)) return;
    window.speechSynthesis.cancel();
    if (isSpeaking) {
      setIsSpeaking(false);
      return;
    }

    const utterance = new SpeechSynthesisUtterance(text);
    if (announcementLang === 'te') {
      utterance.lang = 'te-IN';
    } else if (announcementLang === 'hi') {
      utterance.lang = 'hi-IN';
    } else {
      utterance.lang = 'en-IN';
    }

    utterance.onend = () => setIsSpeaking(false);
    utterance.onerror = () => setIsSpeaking(false);

    setIsSpeaking(true);
    window.speechSynthesis.speak(utterance);
  };

  const criticalIncidents = incidents.filter(
    (i) => i.status !== 'resolved' && (i.priority === 'critical' || i.priority === 'high')
  );

  return (
    <div className="space-y-6 mb-12">
      {/* Command Center Title & Incident Alert Banner */}
      <div className="flex flex-wrap items-center justify-between gap-4 p-5 bg-slate-900 border border-slate-800 rounded-2xl">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-blue-600 flex items-center justify-center text-white shadow-md shadow-blue-600/30">
            <Radio className="w-5 h-5 animate-pulse" />
          </div>
          <div>
            <h2 className="text-lg font-bold text-white flex items-center gap-2">
              <span>Disaster Control & Police Incident Desk</span>
            </h2>
            <div className="text-xs text-slate-400 mt-0.5 flex items-center gap-2">
              <span>{event === 'godavari' ? 'Godavari Pushkaralu Rajahmundry' : 'Maha Kumbh Prayagraj'}</span>
              <span aria-hidden="true">·</span>
              <span>Central Command Room #1</span>
              <span aria-hidden="true">·</span>
              <span className="text-emerald-400 font-medium">SDRF High-Alert Mode</span>
            </div>
          </div>
        </div>

        {/* Surge Simulation Sandbox Controllers */}
        <div className="flex items-center gap-2 p-1.5 bg-slate-950 rounded-xl border border-slate-800">
          <span className="text-[11px] font-semibold text-slate-400 px-2">Simulation Sandbox:</span>
          <button
            onClick={() => simulateSurgeScenario('kotilingala_surge')}
            className="py-1.5 px-3 bg-red-950 hover:bg-red-900 text-red-200 border border-red-800/60 rounded-lg text-xs font-semibold transition-all cursor-pointer"
          >
            Trigger Kotilingala Surge
          </button>
          <button
            onClick={() => simulateSurgeScenario('gate_blockage')}
            className="py-1.5 px-3 bg-amber-950 hover:bg-amber-900 text-amber-200 border border-amber-800/60 rounded-lg text-xs font-semibold transition-all cursor-pointer"
          >
            Gate Lock Anomaly
          </button>
          <button
            onClick={() => simulateSurgeScenario('reset_nominal')}
            className="py-1.5 px-3 bg-slate-800 hover:bg-slate-700 text-slate-300 rounded-lg text-xs font-semibold transition-all flex items-center gap-1 cursor-pointer"
          >
            <RotateCcw className="w-3 h-3" />
            <span>Reset</span>
          </button>
        </div>
      </div>

      {/* Sub-Desk Navigation Tabs */}
      <div className="flex flex-wrap items-center gap-2 p-1.5 bg-slate-900 border border-slate-800 rounded-xl">
        <button
          onClick={() => setActiveSubSection('incident_desk')}
          className={`flex items-center gap-2 px-3.5 py-2 text-xs font-bold rounded-lg transition-all cursor-pointer ${
            activeSubSection === 'incident_desk'
              ? 'bg-blue-600 text-white shadow-md'
              : 'text-slate-400 hover:text-white hover:bg-slate-800'
          }`}
        >
          <Radio className="w-3.5 h-3.5" />
          <span>Incident Desk & Anomaly AI</span>
        </button>

        <button
          onClick={() => setActiveSubSection('sentiment_threat_triage')}
          className={`flex items-center gap-2 px-3.5 py-2 text-xs font-bold rounded-lg transition-all cursor-pointer ${
            activeSubSection === 'sentiment_threat_triage'
              ? 'bg-red-700 text-white shadow-md'
              : 'text-slate-400 hover:text-white hover:bg-slate-800'
          }`}
        >
          <ShieldAlert className="w-3.5 h-3.5 text-red-400" />
          <span>AI Threat & Sentiment Triage</span>
        </button>

        <button
          onClick={() => setActiveSubSection('dispersal_planner')}
          className={`flex items-center gap-2 px-3.5 py-2 text-xs font-bold rounded-lg transition-all cursor-pointer ${
            activeSubSection === 'dispersal_planner'
              ? 'bg-purple-700 text-white shadow-md'
              : 'text-slate-400 hover:text-white hover:bg-slate-800'
          }`}
        >
          <Sparkles className="w-3.5 h-3.5 text-purple-300" />
          <span>AI Crowd Dispersal Planner</span>
          {ghats.some((g) => g.density >= 3.5) && (
            <span className="px-1.5 py-0.2 bg-red-950 text-red-300 border border-red-800 rounded text-[9px] font-mono font-bold animate-pulse">
              CONGESTION
            </span>
          )}
        </button>

        <button
          onClick={() => setActiveSubSection('evacuation_router')}
          className={`flex items-center gap-2 px-3.5 py-2 text-xs font-bold rounded-lg transition-all whitespace-nowrap shrink-0 cursor-pointer ${
            activeSubSection === 'evacuation_router'
              ? 'bg-emerald-700 text-white shadow-md'
              : 'text-slate-400 hover:text-white hover:bg-slate-800'
          }`}
        >
          <Route className="w-3.5 h-3.5 text-emerald-300" />
          <span>AI Dynamic Evacuation Router</span>
        </button>

        <button
          onClick={() => setActiveSubSection('vip_movement')}
          className={`flex items-center gap-2 px-3.5 py-2 text-xs font-bold rounded-lg transition-all cursor-pointer ${
            activeSubSection === 'vip_movement'
              ? 'bg-amber-600 text-white shadow-md'
              : 'text-slate-400 hover:text-white hover:bg-slate-800'
          }`}
        >
          <Car className="w-3.5 h-3.5" />
          <span>VIP Movement Regulator (Anti-Crush)</span>
        </button>

        <button
          onClick={() => setActiveSubSection('flow_scheduler')}
          className={`flex items-center gap-2 px-3.5 py-2 text-xs font-bold rounded-lg transition-all cursor-pointer ${
            activeSubSection === 'flow_scheduler'
              ? 'bg-purple-600 text-white shadow-md'
              : 'text-slate-400 hover:text-white hover:bg-slate-800'
          }`}
        >
          <Clock className="w-3.5 h-3.5" />
          <span>Crowd Flow Scheduler (Historical 2015 vs 2027)</span>
        </button>

        <button
          onClick={() => setActiveSubSection('gate_scanner')}
          className={`flex items-center gap-2 px-3.5 py-2 text-xs font-bold rounded-lg transition-all cursor-pointer ${
            activeSubSection === 'gate_scanner'
              ? 'bg-emerald-600 text-white shadow-md'
              : 'text-slate-400 hover:text-white hover:bg-slate-800'
          }`}
        >
          <QrCode className="w-3.5 h-3.5" />
          <span>Volunteer Gate QR Scanner</span>
        </button>
      </div>

      {activeSubSection === 'sentiment_threat_triage' && (
        <AiSentimentThreatTriage />
      )}

      {activeSubSection === 'dispersal_planner' && (
        <AiCrowdDispersalPlanner
          onSelectGhatOnMap={() => {
            onSelectTab?.('ghats');
          }}
        />
      )}

      {activeSubSection === 'evacuation_router' && (
        <AiDynamicEvacuationRouter
          onSelectGhatOnMap={() => {
            onSelectTab?.('ghats');
          }}
        />
      )}

      {activeSubSection === 'vip_movement' && (
        <VipMovementOverlay isOpen={true} isInline={true} />
      )}

      {activeSubSection === 'flow_scheduler' && (
        <CrowdFlowScheduler />
      )}

      {activeSubSection === 'gate_scanner' && (
        <VolunteerGateScanner isOpen={true} isInline={true} />
      )}

      {activeSubSection === 'incident_desk' && (
        <>
          {/* Quick Highlight Cards for Secondary Desks */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5">
            <div
              onClick={() => setActiveSubSection('evacuation_router')}
              className="p-4 bg-slate-900 hover:bg-slate-850 border border-slate-800 hover:border-emerald-600/50 rounded-xl cursor-pointer transition-all group"
            >
              <div className="flex items-center justify-between text-xs text-slate-400 mb-2">
                <span className="flex items-center gap-1.5 text-emerald-400 font-bold">
                  <Route className="w-4 h-4" /> Dynamic Evacuation Router
                </span>
                <span className="text-[11px] font-mono font-semibold text-emerald-300">
                  Obstacle-Aware
                </span>
              </div>
              <p className="text-xs text-slate-300">
                Calculates safe pedestrian exit corridors around road blockages while keeping emergency ambulance lanes sterile.
              </p>
              <div className="mt-2 text-[11px] text-emerald-400 group-hover:underline flex items-center gap-1 font-semibold">
                <span>Open Evacuation Router</span>
                <ArrowRight className="w-3 h-3" />
              </div>
            </div>

            <div
              onClick={() => setActiveSubSection('dispersal_planner')}
              className="p-4 bg-slate-900 hover:bg-slate-850 border border-slate-800 hover:border-purple-600/50 rounded-xl cursor-pointer transition-all group"
            >
              <div className="flex items-center justify-between text-xs text-slate-400 mb-2">
                <span className="flex items-center gap-1.5 text-purple-400 font-bold">
                  <Sparkles className="w-4 h-4" /> Dispersal Planner
                </span>
                <span className="text-[11px] bg-purple-950 text-purple-300 px-2 py-0.5 rounded font-mono font-semibold">
                  Phased Slots
                </span>
              </div>
              <p className="text-xs text-slate-300">
                Calculates optimal clearing time slots and generates soothing automated multilingual PA broadcast scripts for authorities.
              </p>
              <div className="mt-2 text-[11px] text-purple-400 group-hover:underline flex items-center gap-1 font-semibold">
                <span>Open Clearance Planner</span>
                <ArrowRight className="w-3 h-3" />
              </div>
            </div>

            <div
              onClick={() => setActiveSubSection('sentiment_threat_triage')}
              className="p-4 bg-slate-900 hover:bg-slate-850 border border-slate-800 hover:border-red-600/50 rounded-xl cursor-pointer transition-all group"
            >
              <div className="flex items-center justify-between text-xs text-slate-400 mb-2">
                <span className="flex items-center gap-1.5 text-red-400 font-bold">
                  <ShieldAlert className="w-4 h-4" /> AI Threat Triage
                </span>
                <span className="text-[11px] bg-red-950 text-red-300 px-2 py-0.5 rounded font-mono">
                  Live Triage
                </span>
              </div>
              <p className="text-xs text-slate-300">
                Analyzes multilingual SOS reports to intercept panic crushes, viral rumors, and barricade defects.
              </p>
              <div className="mt-2 text-[11px] text-red-400 group-hover:underline flex items-center gap-1 font-semibold">
                <span>View Threat Triage</span>
                <ArrowRight className="w-3 h-3" />
              </div>
            </div>

            <div
              onClick={() => setActiveSubSection('vip_movement')}
              className="p-4 bg-slate-900 hover:bg-slate-850 border border-slate-800 hover:border-amber-600/50 rounded-xl cursor-pointer transition-all group"
            >
              <div className="flex items-center justify-between text-xs text-slate-400 mb-2">
                <span className="flex items-center gap-1.5 text-amber-400 font-bold">
                  <Car className="w-4 h-4" /> VIP Regulator
                </span>
                <span className="text-[11px] bg-amber-950 text-amber-300 px-2 py-0.5 rounded font-mono">
                  12m Holding
                </span>
              </div>
              <p className="text-xs text-slate-300">
                15-Min Holding Pen Ceiling: 450 devotees held. Pre-emptive release ready for convoy.
              </p>
              <div className="mt-2 text-[11px] text-amber-400 group-hover:underline flex items-center gap-1 font-semibold">
                <span>Manage VIP Surge Flow</span>
                <ArrowRight className="w-3 h-3" />
              </div>
            </div>

            <div
              onClick={() => setActiveSubSection('flow_scheduler')}
              className="p-4 bg-slate-900 hover:bg-slate-850 border border-slate-800 hover:border-purple-600/50 rounded-xl cursor-pointer transition-all group"
            >
              <div className="flex items-center justify-between text-xs text-slate-400 mb-2">
                <span className="flex items-center gap-1.5 text-purple-400 font-bold">
                  <Clock className="w-4 h-4" /> Flow Scheduler
                </span>
                <span className="text-[11px] bg-purple-950 text-purple-300 px-2 py-0.5 rounded font-mono">
                  Pulse 105s
                </span>
              </div>
              <p className="text-xs text-slate-300">
                2015 Surge vs 2027 Algorithmic: 5 gates metered. Bottleneck risk: Low (18%).
              </p>
              <div className="mt-2 text-[11px] text-purple-400 group-hover:underline flex items-center gap-1 font-semibold">
                <span>Inspect Barrier Timing</span>
                <ArrowRight className="w-3 h-3" />
              </div>
            </div>

            <div
              onClick={() => setActiveSubSection('gate_scanner')}
              className="p-4 bg-slate-900 hover:bg-slate-850 border border-slate-800 hover:border-emerald-600/50 rounded-xl cursor-pointer transition-all group"
            >
              <div className="flex items-center justify-between text-xs text-slate-400 mb-2">
                <span className="flex items-center gap-1.5 text-emerald-400 font-bold">
                  <QrCode className="w-4 h-4" /> Volunteer Scanner
                </span>
                <span className="text-[11px] bg-emerald-950 text-emerald-300 px-2 py-0.5 rounded font-mono">
                  Camera QR
                </span>
              </div>
              <p className="text-xs text-slate-300">
                Live QR turnstile verification against database. Dual BarcodeDetector + jsQR engine.
              </p>
              <div className="mt-2 text-[11px] text-emerald-400 group-hover:underline flex items-center gap-1 font-semibold">
                <span>Open Scanner Terminal</span>
                <ArrowRight className="w-3 h-3" />
              </div>
            </div>
          </div>

          {/* Top 4 KPI Metric Row */}
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <div className="p-4 bg-slate-900 border border-slate-800 rounded-xl">
          <div className="text-xs text-slate-400 mb-1">Active Incident Tickets</div>
          <div className="text-2xl font-bold font-mono tabular-nums text-red-400">
            {incidents.filter((i) => i.status !== 'resolved').length}
          </div>
          <div className="text-[11px] text-slate-500 mt-1">
            {criticalIncidents.length} Critical Priority
          </div>
        </div>

        <div className="p-4 bg-slate-900 border border-slate-800 rounded-xl">
          <div className="text-xs text-slate-400 mb-1">Max Sector Density</div>
          <div className="text-2xl font-bold font-mono tabular-nums text-amber-400">
            {Math.max(...ghats.map((g) => g.density))} <span className="text-xs font-normal">ppl/m²</span>
          </div>
          <div className="text-[11px] text-slate-500 mt-1">
            Threshold: 4.0 ppl/m²
          </div>
        </div>

        <div className="p-4 bg-slate-900 border border-slate-800 rounded-xl">
          <div className="text-xs text-slate-400 mb-1">QRT & SDRF Teams</div>
          <div className="text-2xl font-bold font-mono tabular-nums text-emerald-400">
            18 / 18
          </div>
          <div className="text-[11px] text-slate-500 mt-1">
            All Patrol Boats Deployed
          </div>
        </div>

        <div className="p-4 bg-slate-900 border border-slate-800 rounded-xl">
          <div className="text-xs text-slate-400 mb-1">Arterial Diversions</div>
          <div className="text-2xl font-bold font-mono tabular-nums text-blue-400">
            {diversionActive ? 'ACTIVE' : 'STANDBY'}
          </div>
          <div className="text-[11px] text-slate-500 mt-1">
            Corridor Saraswati Gate Open
          </div>
        </div>
      </div>

      {/* Live Ghat Gate Control, Barrage River Discharge & Field Amenities */}
      <div className="p-6 bg-slate-900 border border-slate-800 rounded-2xl space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h3 className="text-base font-bold text-white flex items-center gap-2">
              <Waves className="w-5 h-5 text-sky-400" />
              <span>Sector Gate Control, River Barrage & Field Amenities</span>
            </h3>
            <p className="text-xs text-slate-400 mt-0.5">
              Changes broadcast instantaneously to pilgrim screens, QR turnstiles, and river safety alerts
            </p>
          </div>

          <select
            value={selectedAnalysisGhat}
            onChange={(e) => setSelectedAnalysisGhat(e.target.value)}
            aria-label="Select Ghat for Operational Control"
            className="bg-slate-950 border border-slate-700 text-xs font-semibold text-white rounded-xl px-3 py-2 focus:outline-none focus:border-sky-500"
          >
            {ghats.map((g) => (
              <option key={g.id} value={g.id} className="bg-slate-900">
                {g.name.split('(')[0].trim()} · Gate: {(g.gateState || 'open').replace('_', ' ').toUpperCase()}
              </option>
            ))}
          </select>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
          {/* Gate State & Red-Flag Bathing Suspension */}
          <div className="p-4 bg-slate-950 border border-slate-800 rounded-xl space-y-3">
            <div className="flex items-center justify-between text-xs">
              <span className="font-bold text-slate-200 flex items-center gap-1.5">
                {targetGhatObj.gateState === 'closed_full' ? (
                  <Lock className="w-4 h-4 text-red-400" />
                ) : (
                  <Unlock className="w-4 h-4 text-emerald-400" />
                )}
                <span>Entry Gate State</span>
              </span>
              <span className="font-mono tabular-nums text-[11px] text-slate-400">
                {targetGhatObj.currentCount.toLocaleString()} / {targetGhatObj.capacity.toLocaleString()}
              </span>
            </div>

            <div className="grid grid-cols-2 gap-2">
              {(
                [
                  { id: 'open', label: 'Gate Open' },
                  { id: 'pulsed_entry', label: 'Metered Queue' },
                  { id: 'vip_hold', label: 'VIP Hold' },
                  { id: 'closed_full', label: 'Gate Closed' },
                ] as { id: GhatGateState; label: string }[]
              ).map((opt) => {
                const active = (targetGhatObj.gateState || 'open') === opt.id;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => updateGhatOperationalTelemetry(targetGhatObj.id, { gateState: opt.id })}
                    className={`py-2 px-2.5 rounded-lg border text-xs font-semibold transition-all cursor-pointer ${
                      active
                        ? opt.id === 'closed_full'
                          ? 'bg-red-700 border-red-500 text-white'
                          : opt.id === 'pulsed_entry' || opt.id === 'vip_hold'
                          ? 'bg-amber-700 border-amber-500 text-white'
                          : 'bg-emerald-700 border-emerald-500 text-white'
                        : 'bg-slate-900 border-slate-800 text-slate-300 hover:bg-slate-800'
                    }`}
                  >
                    {opt.label}
                  </button>
                );
              })}
            </div>

            <button
              type="button"
              onClick={() =>
                updateGhatOperationalTelemetry(targetGhatObj.id, {
                  bathingSuspended: !targetGhatObj.bathingSuspended,
                })
              }
              className={`w-full py-2.5 px-3 rounded-xl border text-xs font-bold flex items-center justify-center gap-2 transition-all cursor-pointer ${
                targetGhatObj.bathingSuspended
                  ? 'bg-red-700 hover:bg-red-600 border-red-500 text-white'
                  : 'bg-slate-900 hover:bg-slate-800 border-slate-700 text-slate-200'
              }`}
            >
              <AlertOctagon className="w-4 h-4" />
              <span>
                {targetGhatObj.bathingSuspended
                  ? 'RED-FLAG BATHING SUSPENDED (Click to Resume)'
                  : 'Suspend River Bathing (Red-Flag Warning)'}
              </span>
            </button>
          </div>

          {/* River Discharge & SDRF / Volunteer Counters */}
          <div className="p-4 bg-slate-950 border border-slate-800 rounded-xl space-y-3">
            <div className="flex items-center justify-between text-xs">
              <span className="font-bold text-slate-200 flex items-center gap-1.5">
                <Droplets className="w-4 h-4 text-sky-400" />
                <span>Barrage River Discharge</span>
              </span>
              <span className="font-mono tabular-nums text-[11px] text-slate-400">
                Depth {targetGhatObj.waterDepthFt} ft / Danger {targetGhatObj.dangerWaterMarkFt ?? 7} ft
              </span>
            </div>

            <div className="flex items-center justify-between gap-2 p-2.5 bg-slate-900 border border-slate-800 rounded-lg">
              <div>
                <div className="text-[11px] text-slate-400">Inflow Rate (cumecs)</div>
                <div className="text-lg font-bold font-mono tabular-nums text-sky-300">
                  {(targetGhatObj.riverFlowCumecs ?? 14500).toLocaleString()}
                </div>
              </div>
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() =>
                    updateGhatOperationalTelemetry(targetGhatObj.id, {
                      riverFlowCumecs: Math.max(0, (targetGhatObj.riverFlowCumecs ?? 14500) - 2500),
                    })
                  }
                  className="px-2.5 py-1.5 bg-slate-800 hover:bg-slate-700 text-white rounded-lg text-xs font-mono font-bold cursor-pointer"
                >
                  -2.5k
                </button>
                <button
                  type="button"
                  onClick={() =>
                    updateGhatOperationalTelemetry(targetGhatObj.id, {
                      riverFlowCumecs: (targetGhatObj.riverFlowCumecs ?? 14500) + 2500,
                    })
                  }
                  className="px-2.5 py-1.5 bg-sky-700 hover:bg-sky-600 text-white rounded-lg text-xs font-mono font-bold cursor-pointer"
                >
                  +2.5k
                </button>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2 text-xs">
              <div className="p-2.5 bg-slate-900 border border-slate-800 rounded-lg flex items-center justify-between">
                <div>
                  <div className="text-[10px] text-slate-400">SDRF Boats</div>
                  <div className="font-bold font-mono tabular-nums text-white text-sm">
                    {targetGhatObj.sdrfBoatsDeployed ?? 3}
                  </div>
                </div>
                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    onClick={() =>
                      updateGhatOperationalTelemetry(targetGhatObj.id, {
                        sdrfBoatsDeployed: Math.max(0, (targetGhatObj.sdrfBoatsDeployed ?? 3) - 1),
                      })
                    }
                    className="w-6 h-6 bg-slate-800 hover:bg-slate-700 text-white rounded font-bold cursor-pointer"
                  >
                    -
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      updateGhatOperationalTelemetry(targetGhatObj.id, {
                        sdrfBoatsDeployed: (targetGhatObj.sdrfBoatsDeployed ?? 3) + 1,
                      })
                    }
                    className="w-6 h-6 bg-blue-700 hover:bg-blue-600 text-white rounded font-bold cursor-pointer"
                  >
                    +
                  </button>
                </div>
              </div>

              <div className="p-2.5 bg-slate-900 border border-slate-800 rounded-lg flex items-center justify-between">
                <div>
                  <div className="text-[10px] text-slate-400 flex items-center gap-1">
                    <Users className="w-3 h-3" /> Volunteers
                  </div>
                  <div className="font-bold font-mono tabular-nums text-white text-sm">
                    {targetGhatObj.volunteersOnDuty ?? 45}
                  </div>
                </div>
                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    onClick={() =>
                      updateGhatOperationalTelemetry(targetGhatObj.id, {
                        volunteersOnDuty: Math.max(0, (targetGhatObj.volunteersOnDuty ?? 45) - 5),
                      })
                    }
                    className="w-6 h-6 bg-slate-800 hover:bg-slate-700 text-white rounded font-bold cursor-pointer"
                  >
                    -
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      updateGhatOperationalTelemetry(targetGhatObj.id, {
                        volunteersOnDuty: (targetGhatObj.volunteersOnDuty ?? 45) + 5,
                      })
                    }
                    className="w-6 h-6 bg-emerald-700 hover:bg-emerald-600 text-white rounded font-bold cursor-pointer"
                  >
                    +
                  </button>
                </div>
              </div>
            </div>
          </div>

          {/* Live Ghat Amenity & Wheelchair Status Toggles */}
          <div className="p-4 bg-slate-950 border border-slate-800 rounded-xl space-y-2.5 text-xs">
            <div className="font-bold text-slate-200 mb-1">Pilgrim Amenities & Accessibility Status</div>

            <div className="flex items-center justify-between p-2 bg-slate-900 border border-slate-800 rounded-lg">
              <span className="text-slate-300">Ladies Changing Rooms</span>
              <button
                type="button"
                onClick={() => {
                  const cur = targetGhatObj.amenitiesStatus?.ladiesChanging || 'available';
                  const next = cur === 'available' ? 'busy' : cur === 'busy' ? 'full' : 'available';
                  updateGhatOperationalTelemetry(targetGhatObj.id, {
                    amenitiesStatus: { ladiesChanging: next },
                  });
                }}
                className="px-2.5 py-1 rounded bg-slate-800 hover:bg-slate-700 font-semibold text-white capitalize cursor-pointer"
              >
                {targetGhatObj.amenitiesStatus?.ladiesChanging || 'available'}
              </button>
            </div>

            <div className="flex items-center justify-between p-2 bg-slate-900 border border-slate-800 rounded-lg">
              <span className="text-slate-300">Toilets & Sanitation</span>
              <button
                type="button"
                onClick={() => {
                  const cur = targetGhatObj.amenitiesStatus?.toilets || 'clean';
                  const next = cur === 'clean' ? 'busy' : cur === 'busy' ? 'maintenance' : 'clean';
                  updateGhatOperationalTelemetry(targetGhatObj.id, {
                    amenitiesStatus: { toilets: next },
                  });
                }}
                className="px-2.5 py-1 rounded bg-slate-800 hover:bg-slate-700 font-semibold text-white capitalize cursor-pointer"
              >
                {targetGhatObj.amenitiesStatus?.toilets || 'clean'}
              </button>
            </div>

            <div className="flex items-center justify-between p-2 bg-slate-900 border border-slate-800 rounded-lg">
              <span className="text-slate-300">Drinking Water & ORS</span>
              <button
                type="button"
                onClick={() => {
                  const cur = targetGhatObj.amenitiesStatus?.drinkingWaterOrs || 'available';
                  const next = cur === 'available' ? 'low' : 'available';
                  updateGhatOperationalTelemetry(targetGhatObj.id, {
                    amenitiesStatus: { drinkingWaterOrs: next },
                  });
                }}
                className={`px-2.5 py-1 rounded font-semibold capitalize cursor-pointer ${
                  targetGhatObj.amenitiesStatus?.drinkingWaterOrs === 'low'
                    ? 'bg-amber-700 text-white'
                    : 'bg-emerald-800 text-emerald-100'
                }`}
              >
                {targetGhatObj.amenitiesStatus?.drinkingWaterOrs || 'available'}
              </button>
            </div>

            <div className="flex items-center justify-between p-2 bg-slate-900 border border-slate-800 rounded-lg">
              <span className="text-slate-300">Annadanam Food Counter</span>
              <button
                type="button"
                onClick={() => {
                  const cur = targetGhatObj.amenitiesStatus?.annadanamFood || 'serving';
                  const next = cur === 'serving' ? 'closed' : 'serving';
                  updateGhatOperationalTelemetry(targetGhatObj.id, {
                    amenitiesStatus: { annadanamFood: next },
                  });
                }}
                className="px-2.5 py-1 rounded bg-slate-800 hover:bg-slate-700 font-semibold text-white capitalize cursor-pointer"
              >
                {targetGhatObj.amenitiesStatus?.annadanamFood || 'serving'}
              </button>
            </div>

            <div className="flex items-center justify-between p-2 bg-slate-900 border border-slate-800 rounded-lg">
              <span className="text-slate-300">Wheelchairs Available</span>
              <div className="flex items-center gap-2 font-mono tabular-nums">
                <button
                  type="button"
                  onClick={() =>
                    updateGhatOperationalTelemetry(targetGhatObj.id, {
                      amenitiesStatus: {
                        wheelchairsAvailable: Math.max(0, (targetGhatObj.amenitiesStatus?.wheelchairsAvailable ?? 6) - 1),
                      },
                    })
                  }
                  className="w-6 h-6 rounded bg-slate-800 hover:bg-slate-700 text-white font-bold cursor-pointer"
                >
                  -
                </button>
                <span className="font-bold text-white min-w-[20px] text-center">
                  {targetGhatObj.amenitiesStatus?.wheelchairsAvailable ?? 6}
                </span>
                <button
                  type="button"
                  onClick={() =>
                    updateGhatOperationalTelemetry(targetGhatObj.id, {
                      amenitiesStatus: {
                        wheelchairsAvailable: (targetGhatObj.amenitiesStatus?.wheelchairsAvailable ?? 6) + 1,
                      },
                    })
                  }
                  className="w-6 h-6 rounded bg-orange-600 hover:bg-orange-500 text-white font-bold cursor-pointer"
                >
                  +
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* 2-Column Split: AI Crowd Anomaly Engine + Multilingual PA System */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Left: AI Stampede Anomaly Assessment */}
        <div className="p-6 bg-slate-900 border border-slate-800 rounded-2xl flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between mb-4">
              <div className="flex items-center gap-2">
                <Cpu className="w-5 h-5 text-orange-400" />
                <h3 className="text-base font-bold text-white">
                  Gemini AI Stampede Risk & Bottleneck Engine
                </h3>
              </div>

              <select
                value={selectedAnalysisGhat}
                onChange={(e) => setSelectedAnalysisGhat(e.target.value)}
                className="bg-slate-950 border border-slate-700 text-xs text-white rounded-lg px-2.5 py-1.5 focus:outline-none focus:border-orange-500"
              >
                {ghats.map((g) => (
                  <option key={g.id} value={g.id} className="bg-slate-900">
                    {g.name.split('(')[0]} ({g.density} ppl/m²)
                  </option>
                ))}
              </select>
            </div>

            <p className="text-xs text-slate-400 mb-4 leading-relaxed">
              Analyzes multi-sector optical density, step velocity, turnstile influx, and incident patterns to forecast compression waves.
            </p>

            {anomalyResult ? (
              <div className="space-y-3 p-4 bg-slate-950 rounded-xl border border-slate-800 text-xs mb-4">
                <div className="flex items-center justify-between pb-2 border-b border-slate-800">
                  <span className="text-slate-400">Calculated Risk Level:</span>
                  <span
                    className={`font-black font-mono px-2 py-0.5 rounded text-xs ${
                      anomalyResult.riskLevel === 'CRITICAL_SURGE'
                        ? 'bg-red-950 text-red-300 border border-red-800'
                        : anomalyResult.riskLevel === 'ELEVATED_RISK'
                        ? 'bg-amber-950 text-amber-300 border border-amber-800'
                        : 'bg-emerald-950 text-emerald-300 border border-emerald-800'
                    }`}
                  >
                    {anomalyResult.riskLevel} (Score: {anomalyResult.riskScore}/100)
                  </span>
                </div>

                <div>
                  <span className="text-slate-400 block font-semibold mb-0.5">Primary Hazard Identified:</span>
                  <span className="text-slate-200">{anomalyResult.primaryHazard}</span>
                </div>

                <div className="p-2.5 bg-blue-950/40 border border-blue-900/50 rounded-lg text-blue-200">
                  <span className="font-semibold block mb-0.5 text-blue-300">Command Directives:</span>
                  <span>{anomalyResult.immediateAction}</span>
                </div>

                <div>
                  <span className="text-slate-400 block font-semibold mb-0.5">Crowd Diversion Route:</span>
                  <span className="text-emerald-300">{anomalyResult.diversionRecommendation}</span>
                </div>

                <div className="text-[11px] text-slate-400 italic">
                  Note: {anomalyResult.crowdPsychologyNote}
                </div>
              </div>
            ) : (
              <div className="p-8 text-center bg-slate-950 rounded-xl border border-dashed border-slate-800 mb-4 text-xs text-slate-500">
                Click below to run real-time stampede anomaly analysis for{' '}
                <span className="text-slate-300 font-medium">{targetGhatObj.name}</span>.
              </div>
            )}
          </div>

          <div className="flex flex-col sm:flex-row gap-2 mt-3">
            <button
              onClick={runCrowdAnalysis}
              disabled={isAnalyzing}
              className="flex-1 py-2.5 px-4 bg-orange-600 hover:bg-orange-700 disabled:opacity-50 text-xs font-bold text-white rounded-xl transition-all flex items-center justify-center gap-2 shadow cursor-pointer"
            >
              <Cpu className="w-4 h-4" />
              <span>{isAnalyzing ? 'Analyzing Telemetry with Gemini...' : 'Run Stampede Risk Analysis'}</span>
            </button>

            <button
              onClick={() => setActiveSubSection('dispersal_planner')}
              className="py-2.5 px-4 bg-purple-700 hover:bg-purple-600 text-xs font-bold text-white rounded-xl transition-all flex items-center justify-center gap-2 shadow cursor-pointer"
              title="Compute Optimal Clearing Slots & Broadcasts"
            >
              <Sparkles className="w-4 h-4 text-purple-200" />
              <span>Open Dispersal Planner</span>
            </button>

            <button
              onClick={() => setActiveSubSection('evacuation_router')}
              className="py-2.5 px-4 bg-emerald-700 hover:bg-emerald-600 text-xs font-bold text-white rounded-xl transition-all flex items-center justify-center gap-2 shadow cursor-pointer"
              title="Calculate Safe Pedestrian Exit Paths"
            >
              <Route className="w-4 h-4 text-emerald-200" />
              <span>Dynamic Exit Router</span>
            </button>
          </div>
        </div>

        {/* Right: Multilingual Public Address (PA) Megaphone Desk */}
        <div className="p-6 bg-slate-900 border border-slate-800 rounded-2xl flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between mb-4">
              <div className="flex items-center gap-2">
                <Megaphone className="w-5 h-5 text-blue-400" />
                <h3 className="text-base font-bold text-white">
                  Loudspeaker & PA Announcement Generator
                </h3>
              </div>

              <div className="flex items-center gap-1 bg-slate-950 border border-slate-800 rounded-lg p-0.5">
                <button
                  onClick={() => setAnnouncementLang('te')}
                  className={`px-2 py-1 text-xs font-medium rounded ${
                    announcementLang === 'te' ? 'bg-orange-600 text-white' : 'text-slate-400'
                  }`}
                >
                  తెలుగు
                </button>
                <button
                  onClick={() => setAnnouncementLang('hi')}
                  className={`px-2 py-1 text-xs font-medium rounded ${
                    announcementLang === 'hi' ? 'bg-orange-600 text-white' : 'text-slate-400'
                  }`}
                >
                  हिंदी
                </button>
                <button
                  onClick={() => setAnnouncementLang('en')}
                  className={`px-2 py-1 text-xs font-medium rounded ${
                    announcementLang === 'en' ? 'bg-orange-600 text-white' : 'text-slate-400'
                  }`}
                >
                  EN
                </button>
              </div>
            </div>

            <p className="text-xs text-slate-400 mb-4 leading-relaxed">
              Generates reassuring, clear loudspeaker scripts broadcast to riverfront towers and mobile megaphone squads.
            </p>

            <div className="grid grid-cols-2 gap-2 mb-3">
              <button
                onClick={() => setAnnouncementType('CROWD_DIVERSION')}
                className={`p-2 text-xs rounded-xl border text-left cursor-pointer ${
                  announcementType === 'CROWD_DIVERSION'
                    ? 'bg-blue-950 border-blue-500 text-white font-medium'
                    : 'bg-slate-950 border-slate-800 text-slate-400'
                }`}
              >
                Crowd Diversion Advice
              </button>
              <button
                onClick={() => setAnnouncementType('MISSING_PERSON')}
                className={`p-2 text-xs rounded-xl border text-left cursor-pointer ${
                  announcementType === 'MISSING_PERSON'
                    ? 'bg-blue-950 border-blue-500 text-white font-medium'
                    : 'bg-slate-950 border-slate-800 text-slate-400'
                }`}
              >
                Lost Child / Elder Broadcast
              </button>
            </div>

            {announcementResult ? (
              <div className="p-4 bg-slate-950 rounded-xl border border-slate-800 mb-4 space-y-3">
                <div className="flex items-center justify-between text-xs pb-2 border-b border-slate-800">
                  <span className="text-slate-400 font-medium">Broadcast Script Preview:</span>
                  <button
                    onClick={() => speakAnnouncement(announcementResult.announcement)}
                    className="flex items-center gap-1.5 px-3 py-1 bg-blue-600 hover:bg-blue-500 text-white rounded-lg text-xs font-bold transition-all shadow cursor-pointer"
                  >
                    {isSpeaking ? (
                      <>
                        <VolumeX className="w-3.5 h-3.5" />
                        <span>Stop Voice</span>
                      </>
                    ) : (
                      <>
                        <Volume2 className="w-3.5 h-3.5" />
                        <span>Play Audio Loud</span>
                      </>
                    )}
                  </button>
                </div>

                <div className="text-sm font-serif text-amber-200 leading-relaxed p-2 bg-slate-900/60 rounded-lg">
                  "{announcementResult.announcement}"
                </div>

                {announcementResult.englishTranslation && (
                  <div className="text-xs text-slate-400">
                    <span className="font-semibold text-slate-300">English:</span>{' '}
                    {announcementResult.englishTranslation}
                  </div>
                )}
              </div>
            ) : (
              <div className="p-8 text-center bg-slate-950 rounded-xl border border-dashed border-slate-800 mb-4 text-xs text-slate-500">
                Generate localized public address announcement to broadcast over megaphone towers.
              </div>
            )}
          </div>

          <button
            onClick={generateBroadcast}
            disabled={isGeneratingPA}
            className="w-full py-2.5 px-4 bg-blue-600 hover:bg-blue-700 disabled:opacity-50 text-xs font-bold text-white rounded-xl transition-all flex items-center justify-center gap-2 shadow cursor-pointer"
          >
            <Megaphone className="w-4 h-4" />
            <span>{isGeneratingPA ? 'Drafting Broadcast with Gemini...' : 'Generate Multi-Lingual Broadcast'}</span>
          </button>
        </div>
      </div>

      {/* Incident Dispatch & Triage Table */}
      <div className="p-6 bg-slate-900 border border-slate-800 rounded-2xl">
        <div className="flex flex-wrap items-center justify-between gap-4 mb-4">
          <div>
            <h3 className="text-base font-bold text-white flex items-center gap-2">
              <ShieldAlert className="w-5 h-5 text-red-500" />
              <span>Real-Time Incident Triage & Quick Response Dispatch</span>
            </h3>
            <p className="text-xs text-slate-400 mt-0.5">
              Live SOS triggers from pilgrims, police watchtowers, and drone cameras
            </p>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={() => setDiversionActive(!diversionActive)}
              className={`px-3 py-1.5 text-xs font-semibold rounded-lg border transition-all cursor-pointer ${
                diversionActive
                  ? 'bg-emerald-950/60 border-emerald-700/60 text-emerald-300'
                  : 'bg-slate-800 border-slate-700 text-slate-400'
              }`}
            >
              {diversionActive ? 'Arterial Barricade Divert: ON' : 'Barricade Divert: OFF'}
            </button>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-slate-800 text-slate-400">
                <th className="pb-3 font-semibold">Incident ID & Time</th>
                <th className="pb-3 font-semibold">Ghat & Location</th>
                <th className="pb-3 font-semibold">Type</th>
                <th className="pb-3 font-semibold">Priority</th>
                <th className="pb-3 font-semibold">Details & Caller</th>
                <th className="pb-3 font-semibold">Status / Unit</th>
                <th className="pb-3 font-semibold text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/60">
              {incidents.map((inc) => {
                const isCritical = inc.priority === 'critical';
                const isResolved = inc.status === 'resolved';

                return (
                  <tr
                    key={inc.id}
                    className={`hover:bg-slate-800/40 transition-colors ${
                      isCritical && !isResolved ? 'bg-red-950/20' : ''
                    }`}
                  >
                    <td className="py-3 font-mono tabular-nums text-white whitespace-nowrap">
                      <div>{inc.id}</div>
                      <div className="text-[11px] text-slate-500">{inc.timestamp}</div>
                    </td>

                    <td className="py-3">
                      <div className="font-semibold text-white">{inc.ghatName}</div>
                      <div className="text-[11px] text-slate-400 truncate max-w-[180px]">
                        {inc.locationDesc}
                      </div>
                    </td>

                    <td className="py-3 capitalize text-slate-300">
                      {inc.type.replace('_', ' ')}
                    </td>

                    <td className="py-3">
                      <span
                        className={`font-semibold uppercase tracking-wider text-[10px] px-2 py-0.5 rounded ${
                          inc.priority === 'critical'
                            ? 'bg-red-950 text-red-300 border border-red-800'
                            : inc.priority === 'high'
                            ? 'bg-orange-950 text-orange-300 border border-orange-800'
                            : 'bg-slate-800 text-slate-300'
                        }`}
                      >
                        {inc.priority}
                      </span>
                    </td>

                    <td className="py-3 max-w-xs">
                      <div className="text-slate-200 line-clamp-1">{inc.details}</div>
                      <div className="text-[11px] text-slate-400">
                        {inc.callerName} ({inc.callerPhone})
                      </div>
                    </td>

                    <td className="py-3 whitespace-nowrap">
                      <div className="font-semibold text-white capitalize">{inc.status}</div>
                      <div className="text-[11px] text-orange-400 truncate max-w-[140px]">
                        {inc.assignedUnit || 'Unassigned'}
                      </div>
                    </td>

                    <td className="py-3 text-right whitespace-nowrap">
                      {isResolved ? (
                        <span className="text-emerald-400 flex items-center justify-end gap-1 font-semibold">
                          <CheckCircle className="w-3.5 h-3.5" />
                          <span>Resolved</span>
                        </span>
                      ) : (
                        <div className="flex items-center justify-end gap-2">
                          {inc.status === 'reported' && (
                            <button
                              onClick={() => dispatchQrtUnit(inc.id, 'SDRF Unit 1 & Patrol')}
                              className="px-2.5 py-1 bg-blue-600 hover:bg-blue-500 text-white rounded-lg text-xs font-semibold cursor-pointer"
                            >
                              Dispatch QRT
                            </button>
                          )}
                          <button
                            onClick={() => resolveIncident(inc.id)}
                            className="px-2.5 py-1 bg-emerald-700 hover:bg-emerald-600 text-white rounded-lg text-xs font-semibold cursor-pointer"
                          >
                            Mark Resolved
                          </button>
                        </div>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </>
    )}
  </div>
);
};

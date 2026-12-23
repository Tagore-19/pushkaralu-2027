import React, { useState } from 'react';
import { usePushkar } from '../context/PushkarContext';
import { VipMovementSchedule } from '../types';
import { VIP_MOVEMENTS_DATA } from '../data/mockData';
import {
  ShieldAlert,
  Car,
  Clock,
  Users,
  AlertTriangle,
  CheckCircle2,
  Play,
  RotateCcw,
  Sparkles,
  ChevronRight,
  Plus,
  X,
  Volume2,
} from 'lucide-react';

interface VipMovementOverlayProps {
  isOpen?: boolean;
  onClose?: () => void;
  isInline?: boolean;
}

export const VipMovementOverlay: React.FC<VipMovementOverlayProps> = ({
  isOpen = true,
  onClose,
  isInline = false,
}) => {
  const {
    ghats,
    vipAlert,
    acknowledgeVipPulseRelease,
    addAuditLog,
    sendLocalPushNotification,
  } = usePushkar();

  const [movements, setMovements] = useState<VipMovementSchedule[]>(VIP_MOVEMENTS_DATA);
  const [selectedVip, setSelectedVip] = useState<VipMovementSchedule>(movements[0]);
  const [showAddModal, setShowAddModal] = useState(false);
  const [actionFeedback, setActionFeedback] = useState<string | null>(null);

  // Form state for scheduling new VIP
  const [newDignitary, setNewDignitary] = useState('');
  const [newTier, setNewTier] = useState<VipMovementSchedule['protocolTier']>('Ministerial');
  const [newGhatId, setNewGhatId] = useState(ghats[0]?.id || 'pushkar-ghat');
  const [newEta, setNewEta] = useState(25);
  const [newHoldbackZone, setNewHoldbackZone] = useState('Central Public Gate Pen');

  if (!isOpen && !isInline) return null;

  const handlePreEmptiveRelease = (vip: VipMovementSchedule) => {
    setMovements((prev) =>
      prev.map((m) =>
        m.id === vip.id
          ? {
              ...m,
              preEmptiveActionTaken: true,
              heldCrowdEstimate: Math.max(200, m.heldCrowdEstimate - 450),
              holdingDurationMins: Math.min(8, m.holdingDurationMins),
              recommendedPulseRelease: 'Pre-emptive phased dispersal executed: 450 devotees safely guided to water before perimeter lockdown.',
            }
          : m
      )
    );

    addAuditLog({
      agency: 'police_sdrf',
      officerName: 'Command Protocol Officer',
      designation: 'VIP Security Liason Inspector',
      action: `Executed Pre-Emptive Crowd Release for ${vip.dignitaryName}`,
      sector: vip.targetGhatName,
      justification: 'Dispersed 450 pilgrims from holding pen prior to VIP arrival to prevent fatal post-convoy compression wave.',
    });

    sendLocalPushNotification(
      `Phased Dispersal Active at ${vip.targetGhatName.split('(')[0]}`,
      'Pre-emptive entry open for 450 pilgrims. Proceed calmly through Gate Line 2.',
      'holding_pen_update',
      vip.targetGhatId
    );

    setActionFeedback(`Pre-emptive crowd release executed for ${vip.dignitaryName}. Holding pen compression averted!`);
    setTimeout(() => setActionFeedback(null), 5000);
  };

  const handleTriggerPulseRelease = (vip: VipMovementSchedule) => {
    acknowledgeVipPulseRelease();
    setMovements((prev) =>
      prev.map((m) =>
        m.id === vip.id
          ? {
              ...m,
              holdingDurationMins: 4,
              status: 'cleared',
              recommendedPulseRelease: 'Metered pulse release active: 50 devotees passing every 90 seconds.',
            }
          : m
      )
    );

    setActionFeedback(`Metered pulse release activated at ${vip.targetGhatName}. Flow regulated.`);
    setTimeout(() => setActionFeedback(null), 5000);
  };

  const handleAddMovement = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newDignitary.trim()) return;

    const targetGhat = ghats.find((g) => g.id === newGhatId) || ghats[0];
    const newMovement: VipMovementSchedule = {
      id: `VIP-${Math.floor(100 + Math.random() * 900)}`,
      dignitaryName: newDignitary.trim(),
      protocolTier: newTier,
      targetGhatId: targetGhat.id,
      targetGhatName: targetGhat.name,
      scheduledArrival: `+${newEta} mins`,
      etaMinutes: newEta,
      securityHoldbackZone: newHoldbackZone,
      heldCrowdEstimate: 1800,
      holdingDurationMins: 0,
      status: 'scheduled',
      preEmptiveActionTaken: false,
      recommendedPulseRelease: `Enforce maximum 15-minute holdback ceiling for ${targetGhat.name}.`,
    };

    setMovements([newMovement, ...movements]);
    setSelectedVip(newMovement);
    setShowAddModal(false);
    setNewDignitary('');

    addAuditLog({
      agency: 'police_sdrf',
      officerName: 'Command Protocol Officer',
      designation: 'VIP Transit Desk',
      action: `Scheduled VIP Convoy Arrival: ${newDignitary}`,
      sector: targetGhat.name,
      justification: 'Automated pre-emptive holdback parameters initialized in command matrix.',
    });
  };

  const content = (
    <div className="space-y-6">
      {/* Header Banner */}
      <div className="flex flex-wrap items-center justify-between gap-4 p-5 bg-slate-900 border border-purple-800/60 rounded-2xl">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-purple-600 flex items-center justify-center text-white shadow-sm">
            <Car className="w-5 h-5 animate-pulse" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h2 className="text-base sm:text-lg font-bold text-white">
                VIP Movement Regulator & Pre-Emptive Flow Controller
              </h2>
              <span className="px-2 py-0.5 rounded text-[10px] font-black uppercase tracking-wider bg-purple-900/80 text-purple-200 border border-purple-600/50">
                Anti-Crush Protocol
              </span>
            </div>
            <p className="text-xs text-slate-400 mt-0.5">
              Strict 15-Minute Holding Pen Limit · Pre-emptive Phased Dispersal · Post-VIP Metered Pulse Release
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setShowAddModal(true)}
            className="py-1.5 px-3.5 bg-purple-600 hover:bg-purple-500 text-white rounded-lg text-xs font-bold transition-all flex items-center gap-1.5 cursor-pointer shadow"
          >
            <Plus className="w-4 h-4" />
            <span>Schedule VIP Movement</span>
          </button>

          {!isInline && onClose && (
            <button
              onClick={onClose}
              className="p-1.5 text-slate-400 hover:text-white rounded-lg hover:bg-slate-800 transition-colors cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          )}
        </div>
      </div>

      {actionFeedback && (
        <div className="p-3 bg-emerald-950/80 border border-emerald-500/60 rounded-xl text-emerald-200 text-xs font-semibold flex items-center gap-2 animate-in fade-in duration-200">
          <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
          <span>{actionFeedback}</span>
        </div>
      )}

      {/* Critical 15-Minute Holding Ceiling Warning Card if any pen is approaching limit */}
      {movements.some((m) => m.holdingDurationMins > 15) && (
        <div className="p-4 bg-red-950/80 border-2 border-red-600 rounded-xl flex items-start justify-between gap-4 animate-pulse">
          <div className="flex items-start gap-3">
            <AlertTriangle className="w-6 h-6 text-red-400 shrink-0 mt-0.5" />
            <div>
              <div className="text-xs font-black text-red-200 uppercase tracking-wider">
                Holding Pen Ceiling Violation Alert (&gt;15 Minutes Public Holdback)
              </div>
              <p className="text-xs text-red-100 mt-1 leading-relaxed">
                Security forces have held the public pen for over 15 minutes awaiting the approaching convoy. Historical stampedes (Godavari 2015, Kumbh 2025) happened when crowds held for VIPs were suddenly released in an unmetered wave.
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => handleTriggerPulseRelease(movements.find((m) => m.holdingDurationMins > 15)!)}
            className="py-2 px-4 bg-red-600 hover:bg-red-500 active:scale-95 text-white text-xs font-black rounded-lg transition-all shrink-0 cursor-pointer shadow-lg shadow-red-600/40"
          >
            Force Metered Pulse Release Now
          </button>
        </div>
      )}

      {/* 2-Column VIP Console: Left List, Right Pre-Emptive Flow Controls */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left: Upcoming Scheduled Convoys List */}
        <div className="lg:col-span-5 space-y-3">
          <div className="flex items-center justify-between text-xs text-slate-400 px-1 font-semibold">
            <span>Upcoming VIP Convoys ({movements.length})</span>
            <span>ETA Countdown</span>
          </div>

          <div className="space-y-2.5">
            {movements.map((vip) => {
              const isSelected = selectedVip.id === vip.id;
              const isViolating = vip.holdingDurationMins > 15;

              return (
                <div
                  key={vip.id}
                  onClick={() => setSelectedVip(vip)}
                  className={`p-4 rounded-xl border text-left transition-all cursor-pointer relative ${
                    isSelected
                      ? 'bg-purple-950/40 border-purple-500 ring-2 ring-purple-500/30'
                      : isViolating
                      ? 'bg-red-950/30 border-red-600'
                      : 'bg-slate-900 border-slate-800 hover:border-slate-700'
                  }`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <div className="flex items-center gap-2 mb-1">
                        <span className="text-[10px] font-black uppercase px-2 py-0.5 rounded bg-purple-900/80 text-purple-200 border border-purple-600/40">
                          {vip.protocolTier}
                        </span>
                        <span className="text-xs font-bold text-white truncate block">
                          {vip.dignitaryName}
                        </span>
                      </div>
                      <div className="text-[11px] text-slate-400">
                        Target: <strong className="text-slate-200">{vip.targetGhatName.split('(')[0]}</strong>
                      </div>
                      <div className="text-[11px] text-slate-400 mt-1 flex items-center gap-2">
                        <span>Zone: {vip.securityHoldbackZone.split('&')[0]}</span>
                        <span aria-hidden="true">·</span>
                        <span className={isViolating ? 'text-red-400 font-bold' : 'text-slate-300'}>
                          Held: {vip.holdingDurationMins}m / 15m max
                        </span>
                      </div>
                    </div>

                    <div className="text-right shrink-0">
                      <div className="text-xs font-black font-mono text-purple-300">
                        ETA {vip.etaMinutes}m
                      </div>
                      <div className="text-[10px] text-slate-400 font-mono mt-0.5">
                        {vip.scheduledArrival}
                      </div>
                      <div className="mt-2">
                        {vip.preEmptiveActionTaken ? (
                          <span className="text-[10px] text-emerald-400 font-bold flex items-center gap-1 justify-end">
                            <CheckCircle2 className="w-3 h-3" />
                            <span>Pre-Released</span>
                          </span>
                        ) : (
                          <span className="text-[10px] text-amber-400 font-bold">
                            Action Pending
                          </span>
                        )}
                      </div>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Right: Selected VIP Pre-Emptive Management Details */}
        <div className="lg:col-span-7 bg-slate-900 border border-slate-800 rounded-2xl p-6 flex flex-col justify-between">
          <div className="space-y-5">
            <div className="flex items-start justify-between gap-4 pb-4 border-b border-slate-800">
              <div>
                <div className="flex items-center gap-2 mb-1">
                  <span className="text-xs font-black uppercase px-2.5 py-0.5 rounded bg-purple-900/60 text-purple-300 border border-purple-500/40">
                    Protocol {selectedVip.protocolTier}
                  </span>
                  <span className="text-xs font-mono text-slate-400">{selectedVip.id}</span>
                </div>
                <h3 className="text-lg font-bold text-white">
                  {selectedVip.dignitaryName}
                </h3>
                <div className="text-xs text-slate-400 mt-0.5">
                  Scheduled Arrival: <strong className="text-white">{selectedVip.scheduledArrival}</strong> · Target:{' '}
                  <strong className="text-orange-400">{selectedVip.targetGhatName}</strong>
                </div>
              </div>

              <div className="text-right p-3 bg-slate-950 rounded-xl border border-slate-800">
                <span className="text-[10px] text-slate-400 block uppercase">Convoy ETA</span>
                <span className="text-2xl font-black font-mono text-purple-400">
                  {selectedVip.etaMinutes} mins
                </span>
              </div>
            </div>

            {/* Impacted Holding Pen Telemetry */}
            <div className="grid grid-cols-3 gap-3 p-3.5 bg-slate-950 rounded-xl border border-slate-800 text-xs">
              <div>
                <span className="text-slate-400 block text-[11px]">Held Public Crowd</span>
                <span className="font-mono tabular-nums font-bold text-white text-base">
                  {selectedVip.heldCrowdEstimate.toLocaleString()} devotees
                </span>
              </div>
              <div>
                <span className="text-slate-400 block text-[11px]">Current Hold Duration</span>
                <span
                  className={`font-mono tabular-nums font-bold text-base ${
                    selectedVip.holdingDurationMins > 15
                      ? 'text-red-400 animate-pulse'
                      : selectedVip.holdingDurationMins > 10
                      ? 'text-amber-400'
                      : 'text-emerald-400'
                  }`}
                >
                  {selectedVip.holdingDurationMins} mins
                </span>
                <span className="text-[10px] text-slate-500 block">Strict Limit: 15 mins</span>
              </div>
              <div>
                <span className="text-slate-400 block text-[11px]">Compression Risk</span>
                <span
                  className={`font-bold text-base ${
                    selectedVip.holdingDurationMins > 15
                      ? 'text-red-400'
                      : 'text-amber-400'
                  }`}
                >
                  {selectedVip.holdingDurationMins > 15 ? 'CRITICAL WAVE' : 'MODERATE'}
                </span>
              </div>
            </div>

            {/* Security Holdback Zone details */}
            <div className="p-3 bg-slate-950/80 rounded-xl border border-slate-800 space-y-1">
              <span className="text-[11px] font-bold text-slate-300 block">
                Restricted Security Perimeter:
              </span>
              <p className="text-xs text-slate-400 leading-relaxed">
                {selectedVip.securityHoldbackZone}. Public ingress restricted during motorcade traverse.
              </p>
            </div>

            {/* Recommendation Guideline Box */}
            <div className="p-3.5 bg-purple-950/30 border border-purple-800/60 rounded-xl space-y-1">
              <div className="text-xs font-bold text-purple-300 flex items-center gap-1.5">
                <Sparkles className="w-3.5 h-3.5 text-purple-400" />
                <span>Pre-Emptive Anti-Stampede Mandate:</span>
              </div>
              <p className="text-xs text-purple-200 leading-relaxed">
                {selectedVip.recommendedPulseRelease}
              </p>
            </div>
          </div>

          {/* Action Buttons for Command Staff */}
          <div className="pt-6 border-t border-slate-800 mt-6 grid grid-cols-1 sm:grid-cols-2 gap-3">
            <button
              type="button"
              onClick={() => handlePreEmptiveRelease(selectedVip)}
              disabled={selectedVip.preEmptiveActionTaken}
              className={`py-2.5 px-4 rounded-xl text-xs font-bold transition-all flex items-center justify-center gap-2 cursor-pointer shadow ${
                selectedVip.preEmptiveActionTaken
                  ? 'bg-slate-800 text-slate-500 cursor-not-allowed border border-slate-700'
                  : 'bg-emerald-600 hover:bg-emerald-500 text-white shadow-emerald-600/30'
              }`}
            >
              <CheckCircle2 className="w-4 h-4" />
              <span>
                {selectedVip.preEmptiveActionTaken
                  ? 'Phased Dispersal Done'
                  : 'Execute Pre-VIP Phased Release'}
              </span>
            </button>

            <button
              type="button"
              onClick={() => handleTriggerPulseRelease(selectedVip)}
              className="py-2.5 px-4 bg-orange-600 hover:bg-orange-500 text-white rounded-xl text-xs font-bold transition-all flex items-center justify-center gap-2 cursor-pointer shadow shadow-orange-600/30"
            >
              <Play className="w-4 h-4" />
              <span>Enforce Metered Pulse Release</span>
            </button>
          </div>
        </div>
      </div>

      {/* Modal for Scheduling New VIP Arrival */}
      {showAddModal && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-md flex items-center justify-center p-4">
          <div className="bg-slate-900 border border-slate-800 rounded-2xl max-w-md w-full p-6 space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-slate-800">
              <h3 className="text-base font-bold text-white">Schedule VIP Movement Convoy</h3>
              <button
                onClick={() => setShowAddModal(false)}
                className="p-1 text-slate-400 hover:text-white"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleAddMovement} className="space-y-3.5 text-xs">
              <div>
                <label className="block text-slate-300 font-semibold mb-1">
                  Dignitary / Delegation Name
                </label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Governor of Andhra Pradesh / Central Minister"
                  value={newDignitary}
                  onChange={(e) => setNewDignitary(e.target.value)}
                  className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3 py-2 text-white focus:outline-none focus:border-purple-500"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-slate-300 font-semibold mb-1">Protocol Tier</label>
                  <select
                    value={newTier}
                    onChange={(e) => setNewTier(e.target.value as any)}
                    className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3 py-2 text-white focus:outline-none focus:border-purple-500"
                  >
                    <option value="Z+">Tier 1 (Z+ Security)</option>
                    <option value="Ministerial">Tier 2 (Ministerial)</option>
                    <option value="Akhara_Peetham">Akhara Peetham Head</option>
                    <option value="Judiciary">Judiciary</option>
                    <option value="Y+">Tier 3 (Y+ Security)</option>
                  </select>
                </div>

                <div>
                  <label className="block text-slate-300 font-semibold mb-1">ETA (Minutes)</label>
                  <input
                    type="number"
                    min="5"
                    max="180"
                    value={newEta}
                    onChange={(e) => setNewEta(Number(e.target.value))}
                    className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3 py-2 text-white focus:outline-none focus:border-purple-500 font-mono"
                  />
                </div>
              </div>

              <div>
                <label className="block text-slate-300 font-semibold mb-1">Destination Ghat</label>
                <select
                  value={newGhatId}
                  onChange={(e) => setNewGhatId(e.target.value)}
                  className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3 py-2 text-white focus:outline-none focus:border-purple-500"
                >
                  {ghats.map((g) => (
                    <option key={g.id} value={g.id}>
                      {g.name}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-slate-300 font-semibold mb-1">
                  Holding Pen / Zone to Monitor
                </label>
                <input
                  type="text"
                  value={newHoldbackZone}
                  onChange={(e) => setNewHoldbackZone(e.target.value)}
                  className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3 py-2 text-white focus:outline-none focus:border-purple-500"
                />
              </div>

              <div className="pt-2 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setShowAddModal(false)}
                  className="px-4 py-2 bg-slate-800 text-slate-300 rounded-xl"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 bg-purple-600 hover:bg-purple-500 text-white font-bold rounded-xl shadow"
                >
                  Add Movement
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );

  if (isInline) {
    return content;
  }

  return (
    <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-md flex items-center justify-center p-4 overflow-y-auto">
      <div className="bg-slate-900 border border-slate-800 rounded-2xl max-w-5xl w-full p-6 shadow-2xl my-8">
        {content}
      </div>
    </div>
  );
};

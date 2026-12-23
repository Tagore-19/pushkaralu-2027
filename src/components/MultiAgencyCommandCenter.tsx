import React, { useState } from 'react';
import { usePushkar } from '../context/PushkarContext';
import { DepartmentAgency } from '../types';
import {
  ShieldAlert,
  Building2,
  HeartPulse,
  Bus,
  Droplets,
  Flame,
  AlertOctagon,
  CheckCircle2,
  FileText,
  Clock,
  UserCheck,
  RotateCcw,
} from 'lucide-react';

export const MultiAgencyCommandCenter: React.FC = () => {
  const {
    vipAlert,
    acknowledgeVipPulseRelease,
    auditLogs,
    activeAgencyFilter,
    setActiveAgencyFilter,
  } = usePushkar();

  const [searchLog, setSearchLog] = useState('');

  const filteredLogs = auditLogs.filter((log) => {
    const matchesAgency =
      activeAgencyFilter === 'all' ? true : log.agency === activeAgencyFilter;
    const matchesSearch =
      log.action.toLowerCase().includes(searchLog.toLowerCase()) ||
      log.officerName.toLowerCase().includes(searchLog.toLowerCase()) ||
      log.sector.toLowerCase().includes(searchLog.toLowerCase());
    return matchesAgency && matchesSearch;
  });

  const agencies: { id: DepartmentAgency | 'all'; name: string; icon: any }[] = [
    { id: 'all', name: 'All 5 Departments Unified', icon: Building2 },
    { id: 'police_sdrf', name: 'Police & SDRF (Security)', icon: ShieldAlert },
    { id: 'health_medical', name: 'Health & Medical (108)', icon: HeartPulse },
    { id: 'transport_apsrtc', name: 'Transport & APSRTC', icon: Bus },
    { id: 'municipal_corporation', name: 'Municipal & Sanitation', icon: Droplets },
    { id: 'endowments_temple', name: 'Endowments & Temple Board', icon: Flame },
  ];

  return (
    <div className="space-y-6 mb-12">
      {/* VIP Movement & Public Pen Holdback Regulator (Anti-Stampede Lock) */}
      <div
        className={`p-6 rounded-2xl border-2 transition-all shadow-xl ${
          vipAlert.isOverLimit
            ? 'bg-red-950/40 border-red-500 ring-2 ring-red-500/40'
            : 'bg-slate-900 border-slate-800'
        }`}
      >
        <div className="flex flex-wrap items-center justify-between gap-4 mb-4">
          <div className="flex items-center gap-3">
            <div
              className={`w-10 h-10 rounded-xl flex items-center justify-center text-white ${
                vipAlert.isOverLimit ? 'bg-red-600 animate-pulse' : 'bg-blue-600'
              }`}
            >
              <AlertOctagon className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="text-[11px] uppercase font-bold text-red-400 tracking-wider">
                  Critical Stampede Safeguard
                </span>
                <span className="text-slate-500 font-mono text-xs">· ID: {vipAlert.id}</span>
              </div>
              <h3 className="text-base font-bold text-white mt-0.5">
                VIP Movement Protocol & Public Pen Release Regulator
              </h3>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <span
              className={`px-3 py-1 rounded-lg text-xs font-black uppercase tracking-wider ${
                vipAlert.isOverLimit
                  ? 'bg-red-600 text-white animate-bounce'
                  : 'bg-emerald-950 text-emerald-300 border border-emerald-800'
              }`}
            >
              {vipAlert.isOverLimit ? 'CRITICAL HOLDBACK VIOLATION' : 'HOLD TIME NOMINAL'}
            </span>
          </div>
        </div>

        {vipAlert.isOverLimit ? (
          <div className="p-4 bg-red-950/80 border border-red-700/80 rounded-xl text-xs text-red-100 space-y-3 mb-4">
            <div className="flex items-start gap-2.5">
              <ShieldAlert className="w-5 h-5 text-red-400 shrink-0 mt-0.5" />
              <div>
                <strong className="text-sm font-black text-white block">
                  WARNING: Public holding pen held for {vipAlert.holdbackDurationMins} minutes (Safe Threshold: 15 mins)
                </strong>
                <p className="mt-1 text-red-200 leading-relaxed">
                  Historical stampede inquiry (Pushkaralu 2015) proved that releasing thousands of held devotees suddenly after a VIP convoy departs triggers catastrophic compression waves. Releasing this pen all at once is <strong>strictly prohibited</strong> by disaster safety protocol.
                </p>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 p-3 bg-black/40 rounded-lg border border-red-800/40 text-xs">
              <div>
                <span className="text-slate-400 block text-[11px]">Location & Pen</span>
                <span className="font-semibold text-white">{vipAlert.ghatName}</span>
              </div>
              <div>
                <span className="text-slate-400 block text-[11px]">Estimated Devotees Held</span>
                <span className="font-bold text-red-300 font-mono text-sm">
                  ~{vipAlert.estimatedHeldCrowd.toLocaleString()} pilgrims
                </span>
              </div>
              <div>
                <span className="text-slate-400 block text-[11px]">Enforced Safe Directive</span>
                <span className="font-semibold text-amber-300">
                  Metered Pulse: 50 devotees / 90 seconds
                </span>
              </div>
            </div>

            <div className="flex items-center justify-between pt-2">
              <span className="text-red-300 text-[11px]">
                Initiate pulsed release now to safely dissipate compression pressure.
              </span>
              <button
                onClick={acknowledgeVipPulseRelease}
                className="py-2.5 px-5 bg-red-600 hover:bg-red-700 active:scale-95 text-white font-black rounded-xl text-xs transition-all shadow-lg shadow-red-600/40 cursor-pointer"
              >
                ENFORCE 50-PERSON PULSE RELEASE NOW
              </button>
            </div>
          </div>
        ) : (
          <div className="p-4 bg-slate-950 rounded-xl border border-slate-800 text-xs text-slate-300 flex items-center justify-between gap-4">
            <div className="flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
              <span>
                Holding pens operating under strict metered release guidelines. Public pen dwell time is under 5 minutes.
              </span>
            </div>
            <span className="text-emerald-400 font-mono font-bold text-xs">SAFE BUFFER MAINTAINED</span>
          </div>
        )}
      </div>

      {/* 5-Department Common Operational Picture (Shared Single Picture) */}
      <div className="p-6 bg-slate-900 border border-slate-800 rounded-2xl">
        <div className="flex flex-wrap items-center justify-between gap-4 mb-4">
          <div>
            <h3 className="text-base font-bold text-white flex items-center gap-2">
              <Building2 className="w-5 h-5 text-blue-400" />
              <span>Unified Common Operational Picture (5 Departments Shared Feed)</span>
            </h3>
            <p className="text-xs text-slate-400 mt-0.5">
              Police, Health, Transport, Municipal, and Temple endowments operating on the identical real-time telemetry stream.
            </p>
          </div>
        </div>

        {/* Agency Switcher Tabs */}
        <div className="flex flex-wrap items-center gap-2 pb-4 border-b border-slate-800 mb-6">
          {agencies.map((agency) => {
            const Icon = agency.icon;
            const isSelected = activeAgencyFilter === agency.id;
            return (
              <button
                key={agency.id}
                onClick={() => setActiveAgencyFilter(agency.id)}
                className={`py-2 px-3.5 rounded-xl text-xs font-semibold transition-all flex items-center gap-2 cursor-pointer ${
                  isSelected
                    ? 'bg-blue-600 text-white shadow-md shadow-blue-600/20'
                    : 'bg-slate-950 hover:bg-slate-800 text-slate-400 hover:text-white border border-slate-800'
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
                <span>{agency.name}</span>
              </button>
            );
          })}
        </div>

        {/* Agency Telemetry Overview Cards */}
        <div className="grid grid-cols-1 md:grid-cols-3 lg:grid-cols-5 gap-4 mb-6">
          <div className="p-3.5 bg-slate-950 rounded-xl border border-slate-800 text-xs">
            <div className="flex items-center gap-1.5 text-blue-400 font-semibold mb-1">
              <ShieldAlert className="w-3.5 h-3.5" />
              <span>Police & SDRF</span>
            </div>
            <div className="text-lg font-bold font-mono text-white">48 Patrol Units</div>
            <div className="text-[11px] text-slate-400 mt-0.5">Drone surveillance active on 6 sectors</div>
          </div>

          <div className="p-3.5 bg-slate-950 rounded-xl border border-slate-800 text-xs">
            <div className="flex items-center gap-1.5 text-red-400 font-semibold mb-1">
              <HeartPulse className="w-3.5 h-3.5" />
              <span>Health & 108</span>
            </div>
            <div className="text-lg font-bold font-mono text-white">148 Beds Free</div>
            <div className="text-[11px] text-slate-400 mt-0.5">All 3 Green Corridors operational</div>
          </div>

          <div className="p-3.5 bg-slate-950 rounded-xl border border-slate-800 text-xs">
            <div className="flex items-center gap-1.5 text-amber-400 font-semibold mb-1">
              <Bus className="w-3.5 h-3.5" />
              <span>APSRTC Transport</span>
            </div>
            <div className="text-lg font-bold font-mono text-white">135 Shuttles</div>
            <div className="text-[11px] text-slate-400 mt-0.5">Cotton Lot parking 44% capacity</div>
          </div>

          <div className="p-3.5 bg-slate-950 rounded-xl border border-slate-800 text-xs">
            <div className="flex items-center gap-1.5 text-emerald-400 font-semibold mb-1">
              <Droplets className="w-3.5 h-3.5" />
              <span>Municipal Corp</span>
            </div>
            <div className="text-lg font-bold font-mono text-white">24 Water Tankers</div>
            <div className="text-[11px] text-slate-400 mt-0.5">1,200 Bio-toilets inspected & sanitized</div>
          </div>

          <div className="p-3.5 bg-slate-950 rounded-xl border border-slate-800 text-xs">
            <div className="flex items-center gap-1.5 text-orange-400 font-semibold mb-1">
              <Flame className="w-3.5 h-3.5" />
              <span>Endowments Board</span>
            </div>
            <div className="text-lg font-bold font-mono text-white">Equal Merit Live</div>
            <div className="text-[11px] text-slate-400 mt-0.5">Punya Phalam announcements on PA</div>
          </div>
        </div>

        {/* Transparent Decision & Incident Audit Ledger */}
        <div className="pt-4 border-t border-slate-800">
          <div className="flex flex-wrap items-center justify-between gap-4 mb-4">
            <div>
              <h4 className="text-sm font-bold text-white flex items-center gap-2">
                <FileText className="w-4 h-4 text-orange-400" />
                <span>Immutable Decision & Incident Audit Ledger</span>
              </h4>
              <p className="text-xs text-slate-400 mt-0.5">
                Every barrier order, shuttle reroute, and medical intervention is transparently logged with officer designation.
              </p>
            </div>

            <input
              type="text"
              placeholder="Search audit records by officer or action..."
              value={searchLog}
              onChange={(e) => setSearchLog(e.target.value)}
              className="bg-slate-950 border border-slate-800 rounded-xl px-3 py-1.5 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-blue-500 min-w-[220px]"
            />
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-slate-800 text-slate-400">
                  <th className="pb-2.5 font-semibold">Log ID & Time</th>
                  <th className="pb-2.5 font-semibold">Agency</th>
                  <th className="pb-2.5 font-semibold">Authorizing Officer</th>
                  <th className="pb-2.5 font-semibold">Action Executed</th>
                  <th className="pb-2.5 font-semibold">Sector</th>
                  <th className="pb-2.5 font-semibold">Operational Justification</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/60">
                {filteredLogs.map((log) => (
                  <tr key={log.id} className="hover:bg-slate-800/30 transition-colors">
                    <td className="py-2.5 font-mono tabular-nums text-white whitespace-nowrap">
                      <div>{log.id}</div>
                      <div className="text-[11px] text-slate-500">{log.timestamp}</div>
                    </td>

                    <td className="py-2.5 whitespace-nowrap">
                      <span className="font-semibold text-blue-300 capitalize text-[11px]">
                        {log.agency.replace('_', ' & ')}
                      </span>
                    </td>

                    <td className="py-2.5">
                      <div className="font-semibold text-white">{log.officerName}</div>
                      <div className="text-[11px] text-slate-400">{log.designation}</div>
                    </td>

                    <td className="py-2.5 font-medium text-slate-200">
                      {log.action}
                    </td>

                    <td className="py-2.5 whitespace-nowrap text-slate-300">
                      {log.sector}
                    </td>

                    <td className="py-2.5 text-slate-400 max-w-sm">
                      {log.justification}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
};

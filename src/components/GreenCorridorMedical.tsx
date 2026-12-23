import React from 'react';
import { usePushkar } from '../context/PushkarContext';
import {
  HeartPulse,
  Truck,
  Activity,
  PhoneCall,
  CheckCircle2,
  AlertTriangle,
  MapPin,
  ShieldCheck,
} from 'lucide-react';

export const GreenCorridorMedical: React.FC = () => {
  const { hospitals, incidents, dispatchQrtUnit } = usePushkar();

  const activeMedicalIncidents = incidents.filter(
    (i) => (i.type === 'medical' || i.type === 'heat_exhaustion') && i.status !== 'resolved'
  );

  return (
    <div className="space-y-6 mb-8">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold text-white tracking-tight flex items-center gap-2">
            <HeartPulse className="w-5 h-5 text-red-500" />
            <span>108 Ambulance Green Corridors & Hospital Bed Availability</span>
          </h2>
          <p className="text-xs text-slate-400 mt-1">
            Dedicated emergency egress lanes kept free of pilgrim traffic to ensure rapid transit for critical casualties.
          </p>
        </div>

        <div className="flex items-center gap-2 text-xs font-semibold text-emerald-400 bg-emerald-950/60 border border-emerald-800/60 px-3 py-1.5 rounded-xl">
          <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
          <span>3 Designated Green Corridors Clear</span>
        </div>
      </div>

      {/* Hospital Bed Availability Grid */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
        {hospitals.map((hosp) => (
          <div
            key={hosp.id}
            className="p-5 bg-slate-900 border border-slate-800 rounded-2xl flex flex-col justify-between shadow-xl"
          >
            <div>
              <div className="flex items-start justify-between gap-2 mb-2">
                <h3 className="text-sm font-bold text-white">
                  {hosp.name}
                </h3>
                <span className="text-xs font-mono tabular-nums text-slate-400">
                  {hosp.distanceKm} km
                </span>
              </div>

              {/* Green Corridor Status */}
              <div className="mb-4">
                <div className="flex items-center gap-1.5 text-xs text-emerald-400 font-medium">
                  <CheckCircle2 className="w-3.5 h-3.5" />
                  <span>Ambulance Green Corridor: Active & Clear</span>
                </div>
              </div>

              {/* Emergency Bed Numbers */}
              <div className="grid grid-cols-2 gap-3 p-3 bg-slate-950 rounded-xl border border-slate-800 mb-4 text-xs">
                <div>
                  <span className="text-slate-400 text-[11px] block">Emergency Beds</span>
                  <span className="text-lg font-bold font-mono tabular-nums text-emerald-400">
                    {hosp.availableEmergencyBeds} <span className="text-xs text-slate-500">/ {hosp.totalBeds}</span>
                  </span>
                </div>
                <div>
                  <span className="text-slate-400 text-[11px] block">ICU Ventilator Slots</span>
                  <span className="text-lg font-bold font-mono tabular-nums text-blue-300">
                    {hosp.icuAvailable} Ready
                  </span>
                </div>
              </div>

              <div className="text-[11px] text-slate-400 flex items-center gap-1.5 mb-2">
                <ShieldCheck className="w-3.5 h-3.5 text-emerald-400" />
                <span>Central Liquid Medical Oxygen Stock: 100% Full</span>
              </div>
            </div>

            <div className="pt-3 border-t border-slate-800 flex items-center justify-between text-xs">
              <span className="text-slate-400">Emergency Desk</span>
              <a
                href={`tel:${hosp.contactEmergencyPhone}`}
                className="text-red-400 font-bold hover:underline flex items-center gap-1"
              >
                <PhoneCall className="w-3 h-3" />
                <span>{hosp.contactEmergencyPhone}</span>
              </a>
            </div>
          </div>
        ))}
      </div>

      {/* Active Medical Incidents on Ground */}
      <div className="p-6 bg-slate-900 border border-slate-800 rounded-2xl">
        <h3 className="text-base font-bold text-white mb-1 flex items-center gap-2">
          <Activity className="w-4 h-4 text-red-400" />
          <span>Active Ground Medical Tickets Awaiting or In Transit ({activeMedicalIncidents.length})</span>
        </h3>
        <p className="text-xs text-slate-400 mb-4">
          Direct sync between on-ground volunteer stretchers and hospital trauma reception wards.
        </p>

        {activeMedicalIncidents.length === 0 ? (
          <div className="p-6 text-center bg-slate-950 rounded-xl border border-slate-800 text-xs text-slate-400">
            No critical medical casualties reported at this moment. Nominal paramedic standby.
          </div>
        ) : (
          <div className="space-y-3">
            {activeMedicalIncidents.map((inc) => (
              <div
                key={inc.id}
                className="p-4 bg-slate-950 rounded-xl border border-slate-800 flex flex-wrap items-center justify-between gap-4 text-xs"
              >
                <div>
                  <div className="flex items-center gap-2 mb-1">
                    <span className="font-bold text-white">{inc.ghatName}</span>
                    <span className="text-slate-500 font-mono">({inc.timestamp})</span>
                    <span className="px-2 py-0.5 bg-red-950 text-red-300 border border-red-800 rounded text-[10px] font-bold uppercase">
                      {inc.priority} Priority
                    </span>
                  </div>
                  <p className="text-slate-300">{inc.details}</p>
                  <div className="text-[11px] text-slate-400 mt-0.5">
                    Caller: {inc.callerName} ({inc.callerPhone}) · Location: {inc.locationDesc}
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  <span className="text-orange-400 font-semibold font-mono text-xs">
                    Assigned: {inc.assignedUnit || 'Dispatching 108'}
                  </span>
                  {inc.status === 'reported' && (
                    <button
                      onClick={() => dispatchQrtUnit(inc.id, '108 Ambulance Unit #3')}
                      className="py-1.5 px-3 bg-red-600 hover:bg-red-700 text-white font-bold rounded-lg transition-all cursor-pointer shadow"
                    >
                      Dispatch Ambulance
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};

import React from 'react';
import { usePushkar } from '../context/PushkarContext';
import {
  Car,
  Bus,
  Train,
  Clock,
  MapPin,
  CheckCircle2,
  AlertTriangle,
  AlertOctagon,
  Users,
} from 'lucide-react';

export const TransitParkingTracker: React.FC = () => {
  const { parkingLots, transitHubs, iconicMode } = usePushkar();

  const getParkingStatusBadge = (status: 'available' | 'near_capacity' | 'full') => {
    switch (status) {
      case 'available':
        return 'bg-emerald-950/60 border-emerald-800/60 text-emerald-300';
      case 'near_capacity':
        return 'bg-amber-950/60 border-amber-800/60 text-amber-300';
      case 'full':
      default:
        return 'bg-red-950/60 border-red-800/60 text-red-300';
    }
  };

  const getParkingStatusIcon = (status: 'available' | 'near_capacity' | 'full') => {
    if (status === 'available') return <CheckCircle2 className="w-6 h-6" />;
    if (status === 'near_capacity') return <AlertTriangle className="w-6 h-6" />;
    return <AlertOctagon className="w-6 h-6" />;
  };

  const getParkingStatusText = (status: 'available' | 'near_capacity' | 'full') => {
    switch (status) {
      case 'available':
        return 'Available Slots';
      case 'near_capacity':
        return 'Filling Fast (>80%)';
      case 'full':
      default:
        return 'LOT FULL · Divert to Outer Hub';
    }
  };

  return (
    <div className="space-y-6 mb-8">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        {iconicMode ? (
          <div className="flex items-center gap-3" aria-label="Satellite Parking Lots and Free Feeder Shuttles">
            <div className="w-12 h-12 rounded-xl bg-orange-100 dark:bg-orange-950/60 border border-orange-300 dark:border-orange-700 flex items-center justify-center">
              <Car className="w-7 h-7 text-orange-600 dark:text-orange-400" />
            </div>
            <div className="w-12 h-12 rounded-xl bg-blue-100 dark:bg-blue-950/60 border border-blue-300 dark:border-blue-700 flex items-center justify-center">
              <Bus className="w-7 h-7 text-blue-600 dark:text-blue-400" />
            </div>
          </div>
        ) : (
          <div>
            <h2 className="text-xl font-bold text-slate-900 dark:text-white tracking-tight flex items-center gap-2">
              <Car className="w-5 h-5 text-orange-600 dark:text-orange-400" />
              <span>Satellite Parking Lots & Live Shuttle Bus Feeder Network</span>
            </h2>
            <p className="text-xs text-slate-600 dark:text-slate-400 mt-1">
              Keep inner city streets clear for pedestrians. Park in outer satellite zones and take free electric shuttles directly to your ghat.
            </p>
          </div>
        )}

        <div className="flex items-center gap-2 text-xs text-emerald-700 dark:text-emerald-400 font-semibold">
          <Bus className={`${iconicMode ? 'w-6 h-6' : 'w-4 h-4'}`} />
          <span className="font-mono font-bold">{iconicMode ? '135' : '135 Free Electric Feeder Shuttles Running'}</span>
        </div>
      </div>

      {/* Grid of Satellite Parking Lots */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        {parkingLots.map((lot) => {
          const freeSlots = lot.totalSlots - lot.occupiedSlots;
          const pct = Math.round((lot.occupiedSlots / lot.totalSlots) * 100);

          return (
            <div
              key={lot.id}
              className="p-5 bg-slate-900 border border-slate-800 rounded-2xl flex flex-col justify-between hover:border-slate-700 transition-all shadow-lg"
            >
              <div>
                <div className="flex items-start justify-between gap-2 mb-2">
                  <h3 className="text-sm font-bold text-white line-clamp-1">
                    {lot.name}
                  </h3>
                </div>

                {!iconicMode && (
                  <div className="text-xs text-slate-400 flex items-center gap-1.5 mb-3">
                    <MapPin className="w-3.5 h-3.5 text-slate-500 shrink-0" />
                    <span className="truncate">{lot.location}</span>
                  </div>
                )}

                {/* Status Badge */}
                <div
                  className={`px-2.5 py-1 text-[11px] font-semibold rounded-lg border mb-3 inline-flex items-center gap-1.5 ${getParkingStatusBadge(lot.status)}`}
                  title={getParkingStatusText(lot.status)}
                >
                  {iconicMode ? getParkingStatusIcon(lot.status) : getParkingStatusText(lot.status)}
                </div>

                {/* Progress bar */}
                <div className="mb-3">
                  <div className="flex justify-between items-center text-xs text-slate-400 mb-1">
                    {iconicMode ? (
                      <Car className="w-4 h-4 text-slate-300" />
                    ) : (
                      <span>Available Free Slots:</span>
                    )}
                    <span className="font-mono tabular-nums font-bold text-white">
                      {freeSlots} / {lot.totalSlots}
                    </span>
                  </div>
                  <div className="w-full h-2.5 bg-slate-800 rounded-full overflow-hidden">
                    <div
                      className={`h-full rounded-full transition-all duration-500 ${
                        pct > 90 ? 'bg-red-500' : pct > 75 ? 'bg-amber-500' : 'bg-emerald-500'
                      }`}
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                </div>

                {/* Vehicle-Type Free Bay Breakdown */}
                {lot.vehicleBreakdown && (
                  <div className="grid grid-cols-2 gap-1.5 mb-3 text-[11px] bg-slate-950/70 p-2 rounded-xl border border-slate-800">
                    <div className="flex items-center justify-between text-slate-400">
                      <span>2-Wheelers:</span>
                      <strong className="font-mono tabular-nums text-white">{lot.vehicleBreakdown.twoWheelersFree}</strong>
                    </div>
                    <div className="flex items-center justify-between text-slate-400">
                      <span>Cars/Autos:</span>
                      <strong className="font-mono tabular-nums text-white">{lot.vehicleBreakdown.carsAutosFree}</strong>
                    </div>
                    <div className="flex items-center justify-between text-slate-400">
                      <span>Buses:</span>
                      <strong className="font-mono tabular-nums text-white">{lot.vehicleBreakdown.busesFree}</strong>
                    </div>
                    <div className="flex items-center justify-between text-sky-400">
                      <span>Senior Drop:</span>
                      <strong className="font-mono tabular-nums text-sky-300">{lot.vehicleBreakdown.divyangDropBaysFree}</strong>
                    </div>
                  </div>
                )}

                {/* Feeder Shuttle Countdown */}
                <div className="p-2.5 bg-slate-950 rounded-xl border border-slate-800 text-xs space-y-1 mb-3">
                  <div className="flex items-center justify-between text-slate-300">
                    <span className="flex items-center gap-1 text-[11px] text-slate-400">
                      <Bus className={`${iconicMode ? 'w-5 h-5' : 'w-3.5 h-3.5'} text-blue-400`} />
                      {!iconicMode && <span>Free Feeder Shuttle:</span>}
                    </span>
                    <span className="font-mono tabular-nums font-bold text-emerald-400 flex items-center gap-1">
                      <Clock className="w-3.5 h-3.5" />
                      {iconicMode ? `${lot.shuttleNextDepartsInMins}m` : `Leaves in ${lot.shuttleNextDepartsInMins}m`}
                    </span>
                  </div>
                  {!iconicMode && (
                    <div className="text-[11px] text-slate-400">
                      Connects directly to: <strong className="text-white">{lot.targetGhatConnected}</strong>
                    </div>
                  )}
                </div>
              </div>

              <div className="pt-2 border-t border-slate-800 text-[11px] text-slate-400 flex items-center justify-between">
                <span className="flex items-center gap-1 font-mono">
                  <MapPin className="w-3.5 h-3.5 text-slate-400" />
                  {iconicMode ? `${lot.distanceToGhatKm} km` : `Distance: ${lot.distanceToGhatKm} km`}
                </span>
                {!iconicMode && <span className="text-orange-400 font-medium">Free Parking & Transit</span>}
              </div>
            </div>
          );
        })}
      </div>

      {/* Transit Hub Inflow Monitors (Railway, Bus Complex, Highway Gates) */}
      <div className="p-6 bg-slate-900 border border-slate-800 rounded-2xl">
        <h3 className="text-base font-bold text-white mb-1 flex items-center gap-2">
          <Train className={`${iconicMode ? 'w-6 h-6' : 'w-4 h-4'} text-orange-400`} />
          {!iconicMode && <span>Real-Time Inflow at City Entry Hubs & Platforms</span>}
        </h3>
        {!iconicMode && (
          <p className="text-xs text-slate-400 mb-4">
            Incoming transit sync prevents sudden stampede surges before crowds reach the riverbanks.
          </p>
        )}

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mt-3">
          {transitHubs.map((hub) => (
            <div
              key={hub.id}
              className="p-4 bg-slate-950 rounded-xl border border-slate-800/80 flex flex-col justify-between"
            >
              <div>
                <div className="flex items-center justify-between pb-2 border-b border-slate-800 mb-2">
                  <span className="font-bold text-white text-xs truncate max-w-[200px]">
                    {hub.name}
                  </span>
                  <span
                    className={`text-[10px] uppercase font-bold px-2 py-0.5 rounded flex items-center gap-1 ${
                      hub.crowdLevel === 'surge'
                        ? 'bg-red-950 text-red-300 border border-red-800'
                        : hub.crowdLevel === 'high'
                        ? 'bg-orange-950 text-orange-300 border border-orange-800'
                        : 'bg-emerald-950 text-emerald-300 border border-emerald-800'
                    }`}
                  >
                    {iconicMode ? (
                      hub.crowdLevel === 'surge' ? (
                        <AlertOctagon className="w-4 h-4" />
                      ) : hub.crowdLevel === 'high' ? (
                        <AlertTriangle className="w-4 h-4" />
                      ) : (
                        <CheckCircle2 className="w-4 h-4" />
                      )
                    ) : (
                      `${hub.crowdLevel} Influx`
                    )}
                  </span>
                </div>

                <div className="text-xs text-slate-400 mb-2 flex items-center gap-1.5">
                  {iconicMode ? <Users className="w-4 h-4 text-slate-300" /> : <span>Estimated Inflow Rate:</span>}
                  <span className="font-mono tabular-nums font-bold text-white">
                    {hub.inflowPerHr.toLocaleString()}{iconicMode ? '/hr' : ' pilgrims/hr'}
                  </span>
                </div>

                {!iconicMode && (
                  <p className="text-xs text-slate-300 leading-relaxed bg-slate-900/60 p-2.5 rounded-lg border border-slate-800 mb-3">
                    {hub.activeAdvisory}
                  </p>
                )}
              </div>

              <div className="text-[11px] text-blue-400 font-medium flex items-center gap-1.5">
                <Bus className="w-4 h-4" />
                <span className="font-mono">
                  {iconicMode ? hub.connectedShuttles : `${hub.connectedShuttles} Active Connecting Feeder Buses`}
                </span>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};


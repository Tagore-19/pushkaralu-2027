import React, { useState } from 'react';
import { usePushkar } from '../context/PushkarContext';
import { buildOfflineMapPackage, saveOfflineMapPackage } from '../lib/offlineMapCache';
import {
  LiveGeoPosition,
  estimateWalkingMinutes,
  haversineDistanceMeters,
  loadVerifiedGhatLocations,
  requestCurrentGpsPosition,
  resolveGhatCoordinates,
} from '../lib/geolocation';
import {
  X,
  Navigation,
  AlertTriangle,
  HeartPulse,
  Coffee,
  CheckCircle,
  Download,
  ArrowRight,
  ShieldCheck,
  Volume2,
  LocateFixed,
  ExternalLink,
} from 'lucide-react';

export const SafeRouteModal: React.FC = () => {
  const {
    activeRouteGhat,
    setActiveRouteGhat,
    ghats,
    setSelectedGhat,
    event,
    shuttleStops,
    language,
    ttsLanguage,
    speakSafetyAlert,
  } = usePushkar();
  const [origin, setOrigin] = useState<string>('railway_station');
  const [downloaded, setDownloaded] = useState(false);
  const [gpsPos, setGpsPos] = useState<LiveGeoPosition | null>(null);
  const [gpsLoading, setGpsLoading] = useState(false);
  const [gpsError, setGpsError] = useState<string | null>(null);

  if (!activeRouteGhat) return null;

  const isOvercrowded =
    activeRouteGhat.status === 'surge_critical' || activeRouteGhat.density >= 3.8;

  // Find lowest density alternative
  const alternativeGhat = ghats
    .filter((g) => g.id !== activeRouteGhat.id && (g.status === 'nominal' || g.status === 'moderate'))
    .sort((a, b) => a.density - b.density)[0];

  const handleRerouteToAlternative = () => {
    if (alternativeGhat) {
      setActiveRouteGhat(alternativeGhat);
      setSelectedGhat(alternativeGhat);
    }
  };

  const verifiedCoords = loadVerifiedGhatLocations();
  const destCoords = resolveGhatCoordinates(activeRouteGhat, verifiedCoords);

  const handleUseMyGps = async () => {
    setGpsLoading(true);
    setGpsError(null);
    try {
      const pos = await requestCurrentGpsPosition();
      setGpsPos(pos);
      setOrigin('my_gps');
    } catch (err: unknown) {
      setGpsError(err instanceof Error ? err.message : 'Unable to detect GPS location.');
    } finally {
      setGpsLoading(false);
    }
  };

  let gpsDistanceKm = 'Live GPS Ready';
  let gpsEstMins = 12;
  if (gpsPos && destCoords) {
    const meters = haversineDistanceMeters(gpsPos, destCoords);
    gpsDistanceKm = `${(meters / 1000).toFixed(2)} km`;
    gpsEstMins = estimateWalkingMinutes(meters);
  }

  const origins: Record<string, { name: string; distanceKm: string; estMins: number }> = {
    ...(gpsPos
      ? {
          my_gps: {
            name: `My Accurate GPS (±${gpsPos.accuracyMeters}m)`,
            distanceKm: gpsDistanceKm,
            estMins: gpsEstMins,
          },
        }
      : {}),
    railway_station: {
      name:
        event === 'godavari'
          ? 'Rajahmundry Railway Station (Platform 1 Exit)'
          : 'Prayagraj Junction (Civil Lines Gate)',
      distanceKm: '1.4 km',
      estMins: 18,
    },
    bus_stand: {
      name:
        event === 'godavari'
          ? 'Central Bus Complex (RTC Holding Pen)'
          : 'Zero Road / Civil Lines Bus Hub',
      distanceKm: '1.8 km',
      estMins: 22,
    },
    outer_parking: {
      name:
        event === 'godavari'
          ? 'Arts College Satellite Parking (Shuttle Route)'
          : 'Jhunsi Outer Satellite Parking (Shuttle)',
      distanceKm: '2.6 km (Shuttle + 400m Walk)',
      estMins: 14,
    },
  };

  const currentOrigin = origins[origin] || origins.railway_station;

  const googleMapsUrl = destCoords
    ? origin === 'my_gps' && gpsPos
      ? `https://www.google.com/maps/dir/?api=1&origin=${gpsPos.lat},${gpsPos.lng}&destination=${destCoords.lat},${destCoords.lng}&travelmode=walking`
      : `https://www.google.com/maps/dir/?api=1&destination=${destCoords.lat},${destCoords.lng}&travelmode=walking`
    : `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(
        `${activeRouteGhat.name.split('(')[0].trim()} ${activeRouteGhat.locationCity}`
      )}`;

  const handleDownload = async () => {
    const pkg = buildOfflineMapPackage(event, ghats, shuttleStops, language);
    await saveOfflineMapPackage(pkg);
    setDownloaded(true);
    setTimeout(() => setDownloaded(false), 3000);
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto">
      <div className="bg-slate-900 border border-slate-700/80 rounded-2xl max-w-2xl w-full shadow-2xl overflow-hidden my-6">
        {/* Modal Header */}
        <div className="p-5 border-b border-slate-800 flex items-center justify-between bg-slate-950/60">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-orange-600/20 border border-orange-500/40 flex items-center justify-center text-orange-400">
              <Navigation className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-base sm:text-lg font-bold text-white">
                Safe One-Way Walking Route
              </h3>
              <p className="text-xs text-slate-400">
                Destination: <span className="text-white font-medium">{activeRouteGhat.name}</span>
              </p>
            </div>
          </div>

          <button
            onClick={() => setActiveRouteGhat(null)}
            className="p-2 text-slate-400 hover:text-white rounded-lg hover:bg-slate-800 transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-6 space-y-6 max-h-[75vh] overflow-y-auto">
          {/* Overcrowded Visual Alert & Redirection suggestion */}
          {isOvercrowded && alternativeGhat && (
            <div className="p-4 bg-red-950/70 border border-red-700 rounded-xl space-y-3">
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-center gap-2 text-xs font-bold text-red-200">
                  <AlertTriangle className="w-5 h-5 text-red-400 shrink-0" />
                  <span>Destination Ghat is Currently Overcrowded ({activeRouteGhat.density} ppl/m²)</span>
                </div>
                <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-red-600 text-white uppercase tracking-wider shrink-0">
                  Surge Warning
                </span>
              </div>

              <p className="text-xs text-red-100 leading-relaxed">
                The steps and holding pens at <strong>{activeRouteGhat.name}</strong> have exceeded safe density limits with an estimated wait time of {activeRouteGhat.waitTimeMins} minutes.
              </p>

              <div className="p-3 bg-slate-950/80 rounded-lg border border-emerald-500/30 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div>
                  <div className="text-[11px] text-emerald-400 font-semibold flex items-center gap-1">
                    <ShieldCheck className="w-3.5 h-3.5" />
                    <span>Recommended Consecrated Alternative:</span>
                  </div>
                  <div className="text-xs font-bold text-white mt-0.5">
                    {alternativeGhat.name} ({alternativeGhat.density} ppl/m² · {alternativeGhat.waitTimeMins} min queue)
                  </div>
                </div>

                <button
                  type="button"
                  onClick={handleRerouteToAlternative}
                  className="px-3.5 py-1.5 bg-emerald-600 hover:bg-emerald-500 active:scale-95 text-white text-xs font-bold rounded-lg transition-all flex items-center justify-center gap-1.5 shrink-0 shadow cursor-pointer"
                >
                  <span>Instant Reroute</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          )}

          {/* Starting Origin Selector */}
          <div className="space-y-2.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <label className="block text-xs font-semibold text-slate-300">
                Select Your Current Starting Point:
              </label>
              <button
                type="button"
                onClick={handleUseMyGps}
                disabled={gpsLoading}
                className="min-h-[36px] px-3 py-1.5 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold flex items-center gap-1.5 cursor-pointer disabled:opacity-60"
              >
                <LocateFixed className="w-3.5 h-3.5" />
                <span>{gpsLoading ? 'Acquiring GPS...' : 'Use My Accurate GPS'}</span>
              </button>
            </div>
            {gpsError && (
              <p className="text-xs text-red-400">{gpsError}</p>
            )}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
              {Object.entries(origins).map(([key, data]) => (
                <button
                  type="button"
                  key={key}
                  onClick={() => setOrigin(key)}
                  className={`p-3 text-left rounded-xl border transition-all text-xs cursor-pointer ${
                    origin === key
                      ? 'bg-orange-950/40 border-orange-500 text-white font-semibold'
                      : 'bg-slate-800/60 border-slate-700/60 text-slate-300 hover:border-slate-600'
                  }`}
                >
                  <div className="font-medium truncate">{data.name.split('(')[0]}</div>
                  <div className="text-[11px] text-slate-400 mt-1">
                    {data.distanceKm} · {data.estMins}m walk
                  </div>
                </button>
              ))}
            </div>
          </div>

          {/* Route Summary Metric Box */}
          <div className="grid grid-cols-3 gap-3 p-3 bg-slate-950 rounded-xl border border-slate-800 text-xs">
            <div>
              <span className="text-slate-400 block text-[11px]">Total Walking Distance</span>
              <span className="font-mono tabular-nums font-bold text-white text-sm">
                {currentOrigin.distanceKm}
              </span>
            </div>
            <div>
              <span className="text-slate-400 block text-[11px]">Estimated Transit Time</span>
              <span className="font-mono tabular-nums font-bold text-emerald-400 text-sm">
                {currentOrigin.estMins} minutes
              </span>
            </div>
            <div>
              <span className="text-slate-400 block text-[11px]">Corridor Safety Status</span>
              <span className="font-bold text-emerald-400 text-sm flex items-center gap-1">
                <CheckCircle className="w-3.5 h-3.5" />
                <span>Barricaded Clear</span>
              </span>
            </div>
          </div>

          {/* Turn-by-Turn Safe Pedestrian Steps */}
          <div>
            <h4 className="text-xs font-bold text-slate-300 uppercase tracking-wider mb-3">
              Turn-by-Turn Pedestrian Corridor Steps:
            </h4>
            <div className="space-y-3 relative before:absolute before:inset-0 before:left-3 before:w-0.5 before:bg-slate-800">
              {activeRouteGhat.safeWalkingRoute.map((step, idx) => (
                <div key={idx} className="relative flex items-start gap-4">
                  <div className="w-6 h-6 rounded-full bg-orange-600 text-white font-mono text-xs font-bold flex items-center justify-center shrink-0 z-10 shadow">
                    {idx + 1}
                  </div>
                  <div className="bg-slate-800/60 p-3 rounded-xl border border-slate-700/60 flex-1 text-xs text-slate-200">
                    <p className="font-medium text-white">{step}</p>
                    <span className="text-[11px] text-slate-400 mt-1 block">
                      Follow green fluorescent crowd-direction arrow boards.
                    </span>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Explicit Bottlenecks Warning */}
          {activeRouteGhat.bottlenecksToAvoid.length > 0 && (
            <div className="p-4 bg-red-950/40 border border-red-800/60 rounded-xl">
              <div className="flex items-center gap-2 text-xs font-bold text-red-300 mb-1">
                <AlertTriangle className="w-4 h-4 text-red-400 shrink-0" />
                <span>Critical Bottlenecks Strictly Barricaded - Do Not Take:</span>
              </div>
              <ul className="text-xs text-red-200 space-y-1 list-disc list-inside">
                {activeRouteGhat.bottlenecksToAvoid.map((bn, i) => (
                  <li key={i}>{bn}</li>
                ))}
              </ul>
            </div>
          )}

          {/* Stations & Relief along the Way */}
          <div>
            <h4 className="text-xs font-bold text-slate-300 uppercase tracking-wider mb-2">
              Free Relief Posts Along This Corridor:
            </h4>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
              <div className="flex items-center gap-2.5 p-2.5 bg-slate-800/50 rounded-lg border border-slate-800">
                <Coffee className="w-4 h-4 text-amber-400 shrink-0" />
                <span className="text-slate-300">
                  Drinking Water & Butter Milk Stalls (Every 200m)
                </span>
              </div>
              <div className="flex items-center gap-2.5 p-2.5 bg-slate-800/50 rounded-lg border border-slate-800">
                <HeartPulse className="w-4 h-4 text-red-400 shrink-0" />
                <span className="text-slate-300">
                  108 Emergency Medical Camp ({activeRouteGhat.medicalCampDistanceM}m from steps)
                </span>
              </div>
            </div>
          </div>
        </div>

        {/* Modal Footer */}
        <div className="p-4 border-t border-slate-800 bg-slate-950/80 flex items-center justify-between gap-3">
          <div className="text-xs text-slate-400">
            Route instructions valid for low-bandwidth offline use.
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <a
              href={googleMapsUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="py-2 px-3.5 bg-blue-600 hover:bg-blue-700 text-xs font-semibold text-white rounded-xl transition-colors flex items-center gap-1.5"
            >
              <ExternalLink className="w-3.5 h-3.5" />
              <span>Google Maps Walk</span>
            </a>
            <button
              type="button"
              onClick={() => {
                const steps = activeRouteGhat.safeWalkingRoute.join('. ');
                speakSafetyAlert(
                  `Route to ${activeRouteGhat.name} from ${currentOrigin.name}, about ${currentOrigin.estMins} minutes. ${steps}`,
                  ttsLanguage,
                  `safe-route-${activeRouteGhat.id}`
                );
              }}
              className="py-2 px-3.5 bg-slate-800 hover:bg-slate-700 text-xs font-semibold text-amber-300 border border-slate-700 rounded-xl transition-colors flex items-center gap-1.5 cursor-pointer"
            >
              <Volume2 className="w-3.5 h-3.5" />
              <span>Listen</span>
            </button>
            <button
              type="button"
              onClick={handleDownload}
              className="py-2 px-4 bg-orange-600 hover:bg-orange-700 text-xs font-semibold text-white rounded-xl transition-all flex items-center gap-1.5 cursor-pointer shadow"
            >
              <Download className="w-3.5 h-3.5" />
              <span>{downloaded ? 'Saved Offline!' : 'Save Route Offline'}</span>
            </button>
            <button
              type="button"
              onClick={() => setActiveRouteGhat(null)}
              className="py-2 px-3 bg-slate-800 hover:bg-slate-700 text-xs font-semibold text-slate-300 rounded-xl transition-colors cursor-pointer"
            >
              Close
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

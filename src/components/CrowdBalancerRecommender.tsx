import React, { useState } from 'react';
import { usePushkar } from '../context/PushkarContext';
import { GhatSector } from '../types';
import { AUSPICIOUS_SLOTS } from '../data/mockData';
import {
  Sparkles,
  Compass,
  Clock,
  Users,
  ShieldCheck,
  CheckCircle2,
  Navigation,
  ChevronRight,
  Sun,
  Flame,
} from 'lucide-react';

export const CrowdBalancerRecommender: React.FC = () => {
  const {
    ghats,
    setSelectedGhat,
    setActiveRouteGhat,
    setShowBookingModal,
    language,
    event,
  } = usePushkar();

  // Smart Finder State
  const [partyType, setPartyType] = useState<'elders' | 'fast' | 'family' | 'wheelchair'>('elders');
  const [arrivalMode, setArrivalMode] = useState<'train' | 'bus' | 'car'>('train');

  // Compute recommended ghat based on criteria
  const getRecommendation = (): { ghat: GhatSector; reason: string } => {
    if (partyType === 'wheelchair' || partyType === 'elders') {
      const match = ghats.find((g) => g.id === 'markandeya-ghat' || g.id === 'saraswati-ghat') || ghats[2];
      return {
        ghat: match,
        reason: 'Dedicated senior citizen ramps, volunteer escorts, shallow water steps (3.8 - 4.0 ft), and wait times under 15 minutes.',
      };
    }
    if (arrivalMode === 'car') {
      const match = ghats.find((g) => g.id === 'dowleswaram-ghat' || g.id === 'saraswati-ghat') || ghats[1];
      return {
        ghat: match,
        reason: 'Direct highway bypass access from NH16, massive 4,000-slot satellite parking, and zero inner city traffic bottlenecks.',
      };
    }
    // Fastest dip
    const sorted = [...ghats].sort((a, b) => a.density - b.density);
    return {
      ghat: sorted[0],
      reason: `Lowest current crowd density (${sorted[0].density} ppl/m²) with immediate water access in under ${sorted[0].waitTimeMins} minutes.`,
    };
  };

  const recommendation = getRecommendation();

  // Hourly rush forecast data
  const rushCurve = [
    { hour: '04 AM', rush: 92, label: 'Brahmamuhurtham', peak: true },
    { hour: '06 AM', rush: 88, label: 'Dawn Dip', peak: true },
    { hour: '08 AM', rush: 95, label: 'Pushkar Aradhana', peak: true },
    { hour: '10 AM', rush: 78, label: 'Morning Flow', peak: false },
    { hour: '12 PM', rush: 54, label: 'Midday Dip', peak: false },
    { hour: '02 PM', rush: 32, label: 'Best Low-Rush Window', recommended: true },
    { hour: '04 PM', rush: 40, label: 'Afternoon Calm', recommended: true },
    { hour: '06 PM', rush: 89, label: 'Sandhya Harati', peak: true },
    { hour: '08 PM', rush: 62, label: 'Night Dip', peak: false },
  ];

  return (
    <div className="space-y-6 mb-8">
      {/* Sacred Equal Merit Spiritual Proclamation */}
      <div className="p-5 bg-amber-950/40 dark:bg-slate-900 border border-amber-600/40 rounded-2xl shadow-sm">
        <div className="flex items-start gap-3.5">
          <div className="w-10 h-10 rounded-xl bg-amber-600/20 border border-amber-500/40 flex items-center justify-center text-amber-400 shrink-0 mt-0.5">
            <Sparkles className="w-5 h-5" />
          </div>
          <div>
            <div className="text-[11px] font-bold uppercase tracking-wider text-amber-400 flex items-center gap-1.5">
              <span>Official Vedic Proclamation · Endowments & Peetham Scholars</span>
            </div>
            <h3 className="text-base sm:text-lg font-bold text-white mt-1">
              "Punya Phalam is Equal Across All Sacred Ghats & Auspicious Hours"
            </h3>
            <p className="text-xs text-slate-300 mt-1.5 leading-relaxed">
              Vedic scriptures attest that during Pushkaralu, the entire stretch of holy mother Godavari is sanctified equally by the presence of all 33 crore celestial devatas. Bathing at peripheral ghats (Saraswati Ghat, Markandeya Ghat, or Dowleswaram Barrage) bestows the <strong>exact same divine spiritual merit</strong> as bathing at central Pushkar Ghat, without the mortal risk of stampedes.
            </p>
          </div>
        </div>
      </div>

      {/* 2-Column Split: Smart Ghat Matcher + 24-Hour Crowd Dispersal Curve */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Left: Smart Personalized Ghat Matcher */}
        <div className="p-6 bg-slate-900 border border-slate-800 rounded-2xl flex flex-col justify-between">
          <div>
            <div className="flex items-center gap-2 mb-2">
              <Compass className="w-5 h-5 text-orange-400" />
              <h3 className="text-base font-bold text-white">
                Find My Safest Bathing Ghat
              </h3>
            </div>
            <p className="text-xs text-slate-400 mb-4">
              Avoid choked bottlenecks by telling us your family needs and transit arrival point.
            </p>

            {/* Criteria 1: Party Type */}
            <div className="mb-4">
              <label className="block text-xs font-semibold text-slate-300 mb-1.5">
                1. Who is traveling with you?
              </label>
              <div className="grid grid-cols-2 gap-2 text-xs">
                <button
                  type="button"
                  onClick={() => setPartyType('elders')}
                  className={`p-2.5 rounded-xl border text-left cursor-pointer transition-all ${
                    partyType === 'elders'
                      ? 'bg-orange-950/60 border-orange-500 text-white font-semibold'
                      : 'bg-slate-950 border-slate-800 text-slate-400'
                  }`}
                >
                  Elderly / Seniors (60+)
                </button>
                <button
                  type="button"
                  onClick={() => setPartyType('family')}
                  className={`p-2.5 rounded-xl border text-left cursor-pointer transition-all ${
                    partyType === 'family'
                      ? 'bg-orange-950/60 border-orange-500 text-white font-semibold'
                      : 'bg-slate-950 border-slate-800 text-slate-400'
                  }`}
                >
                  Family with Young Kids
                </button>
                <button
                  type="button"
                  onClick={() => setPartyType('wheelchair')}
                  className={`p-2.5 rounded-xl border text-left cursor-pointer transition-all ${
                    partyType === 'wheelchair'
                      ? 'bg-orange-950/60 border-orange-500 text-white font-semibold'
                      : 'bg-slate-950 border-slate-800 text-slate-400'
                  }`}
                >
                  Wheelchair / Assisted
                </button>
                <button
                  type="button"
                  onClick={() => setPartyType('fast')}
                  className={`p-2.5 rounded-xl border text-left cursor-pointer transition-all ${
                    partyType === 'fast'
                      ? 'bg-orange-950/60 border-orange-500 text-white font-semibold'
                      : 'bg-slate-950 border-slate-800 text-slate-400'
                  }`}
                >
                  Fast Dip (Single / Pair)
                </button>
              </div>
            </div>

            {/* Criteria 2: Arrival Mode */}
            <div className="mb-5">
              <label className="block text-xs font-semibold text-slate-300 mb-1.5">
                2. How are you arriving into Rajahmundry?
              </label>
              <div className="grid grid-cols-3 gap-2 text-xs">
                <button
                  type="button"
                  onClick={() => setArrivalMode('train')}
                  className={`p-2 text-center rounded-xl border cursor-pointer transition-all ${
                    arrivalMode === 'train'
                      ? 'bg-orange-950/60 border-orange-500 text-white font-semibold'
                      : 'bg-slate-950 border-slate-800 text-slate-400'
                  }`}
                >
                  Railway Station
                </button>
                <button
                  type="button"
                  onClick={() => setArrivalMode('bus')}
                  className={`p-2 text-center rounded-xl border cursor-pointer transition-all ${
                    arrivalMode === 'bus'
                      ? 'bg-orange-950/60 border-orange-500 text-white font-semibold'
                      : 'bg-slate-950 border-slate-800 text-slate-400'
                  }`}
                >
                  RTC Bus Stand
                </button>
                <button
                  type="button"
                  onClick={() => setArrivalMode('car')}
                  className={`p-2 text-center rounded-xl border cursor-pointer transition-all ${
                    arrivalMode === 'car'
                      ? 'bg-orange-950/60 border-orange-500 text-white font-semibold'
                      : 'bg-slate-950 border-slate-800 text-slate-400'
                  }`}
                >
                  Car via NH16
                </button>
              </div>
            </div>

            {/* Match Output Card */}
            <div className="p-4 bg-slate-950 rounded-xl border border-orange-500/40 mb-4">
              <div className="flex items-center justify-between pb-2 border-b border-slate-800 mb-2">
                <span className="text-[11px] font-bold uppercase tracking-wider text-orange-400">
                  Recommended Best Match:
                </span>
                <span className="text-xs font-semibold text-emerald-400">
                  Wait: {recommendation.ghat.waitTimeMins} mins · Density: {recommendation.ghat.density} ppl/m²
                </span>
              </div>

              <h4 className="text-base font-bold text-white">
                {recommendation.ghat.name}
              </h4>
              <p className="text-xs text-slate-300 mt-1 leading-relaxed">
                {recommendation.reason}
              </p>
            </div>
          </div>

          {/* Action CTAs */}
          <div className="flex items-center gap-2 pt-2">
            <button
              onClick={() => {
                setSelectedGhat(recommendation.ghat);
                setActiveRouteGhat(recommendation.ghat);
              }}
              className="flex-1 py-2.5 px-3 bg-slate-800 hover:bg-slate-700 text-xs font-semibold text-white rounded-xl transition-colors flex items-center justify-center gap-1.5 cursor-pointer"
            >
              <Navigation className="w-3.5 h-3.5 text-orange-400" />
              <span>Get One-Way Route</span>
            </button>
            <button
              onClick={() => {
                setSelectedGhat(recommendation.ghat);
                setShowBookingModal(true);
              }}
              className="flex-1 py-2.5 px-3 bg-orange-600 hover:bg-orange-700 text-xs font-bold text-white rounded-xl transition-all flex items-center justify-center gap-1.5 cursor-pointer shadow"
            >
              <span>Book Priority Dip Pass</span>
            </button>
          </div>
        </div>

        {/* Right: 24-Hour Crowd Dispersal Curve (Time Balancer) */}
        <div className="p-6 bg-slate-900 border border-slate-800 rounded-2xl flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between mb-2">
              <div className="flex items-center gap-2">
                <Clock className="w-5 h-5 text-emerald-400" />
                <h3 className="text-base font-bold text-white">
                  24-Hour Crowd Rush Curve & Off-Peak Windows
                </h3>
              </div>
            </div>
            <p className="text-xs text-slate-400 mb-4">
              Spread crowd pressure across time. Choosing off-peak windows reduces queue time by 80%.
            </p>

            {/* Visual Bar Chart */}
            <div className="space-y-2.5 my-4">
              {rushCurve.map((slot, idx) => (
                <div key={idx} className="flex items-center gap-3 text-xs">
                  <span className="w-14 font-mono tabular-nums text-slate-400 shrink-0">
                    {slot.hour}
                  </span>

                  <div className="flex-1 h-5 bg-slate-950 rounded-lg overflow-hidden flex items-center p-0.5 border border-slate-800">
                    <div
                      className={`h-full rounded transition-all duration-500 ${
                        slot.recommended
                          ? 'bg-emerald-500'
                          : slot.rush > 85
                          ? 'bg-red-500'
                          : slot.rush > 65
                          ? 'bg-amber-500'
                          : 'bg-blue-500'
                      }`}
                      style={{ width: `${slot.rush}%` }}
                    />
                  </div>

                  <span className="w-36 text-[11px] truncate text-right">
                    {slot.recommended ? (
                      <span className="font-bold text-emerald-400 flex items-center justify-end gap-1">
                        <CheckCircle2 className="w-3 h-3" />
                        <span>Recommended Low Rush</span>
                      </span>
                    ) : slot.peak ? (
                      <span className="text-red-400 font-medium">{slot.label}</span>
                    ) : (
                      <span className="text-slate-400">{slot.label}</span>
                    )}
                  </span>
                </div>
              ))}
            </div>

            <div className="p-3 bg-emerald-950/40 border border-emerald-800/40 rounded-xl text-xs text-emerald-200 leading-relaxed">
              <strong>Tip for Devotees:</strong> The afternoon sacred window (01:30 PM - 04:30 PM) offers the lowest crowd density (under 1.5 ppl/m²), sheltered stone steps, and guaranteed express entry.
            </div>
          </div>

          <div className="pt-4 border-t border-slate-800 flex items-center justify-between text-xs text-slate-400">
            <span>Quota Tokens Distributed Today:</span>
            <span className="font-mono tabular-nums font-bold text-white">48,210 / 120,000</span>
          </div>
        </div>
      </div>
    </div>
  );
};

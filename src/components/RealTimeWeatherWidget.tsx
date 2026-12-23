import React, { useState } from 'react';
import { usePushkar } from '../context/PushkarContext';
import {
  CloudSun,
  CloudRain,
  Sun,
  Thermometer,
  Droplets,
  Wind,
  AlertTriangle,
  Waves,
  ShieldCheck,
  RefreshCw,
  Umbrella,
  Flame,
  ChevronDown,
  ChevronUp,
  MapPin,
  Clock,
  Sparkles,
  Info,
  Volume2,
  Square,
} from 'lucide-react';

interface RealTimeWeatherWidgetProps {
  compact?: boolean;
}

export const RealTimeWeatherWidget: React.FC<RealTimeWeatherWidgetProps> = ({ compact = false }) => {
  const {
    weather,
    refreshWeather,
    isWeatherRefreshing,
    event,
    ttsLanguage,
    speakSafetyAlert,
    isTtsSpeaking,
    ttsActiveAlertId,
    stopTts,
    iconicMode,
  } = usePushkar();
  const [isExpanded, setIsExpanded] = useState(!compact);
  const [showShelterInfo, setShowShelterInfo] = useState(false);

  const isRainRisk = weather.precipitationRiskPercent >= 40;

  const getWeatherIcon = (condition: string) => {
    const c = condition.toLowerCase();
    if (c.includes('rain') || c.includes('squall') || c.includes('thunder')) {
      return <CloudRain className={`${iconicMode ? 'w-8 h-8' : 'w-6 h-6'} text-sky-200`} />;
    }
    if (c.includes('fog') || c.includes('mist')) {
      return <CloudSun className={`${iconicMode ? 'w-8 h-8' : 'w-6 h-6'} text-slate-200`} />;
    }
    if (c.includes('heat') || c.includes('sun')) {
      return <Sun className={`${iconicMode ? 'w-8 h-8' : 'w-6 h-6'} text-amber-200`} />;
    }
    return <CloudSun className={`${iconicMode ? 'w-8 h-8' : 'w-6 h-6'} text-white`} />;
  };

  return (
    <section 
      aria-label="Real-time riverfront weather and crowd safety widget"
      className="bg-white dark:bg-slate-900 border border-amber-200/80 dark:border-slate-800 rounded-2xl shadow-sm overflow-hidden mb-6 transition-all"
    >
      {/* Top Banner: Location, Current Temperature & Primary Alert */}
      <div className="p-4 sm:p-5 bg-amber-50/70 dark:bg-slate-900 border-b border-amber-200 dark:border-slate-800">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3.5">
            <div className={`${iconicMode ? 'w-14 h-14' : 'w-12 h-12'} rounded-xl bg-orange-600 flex items-center justify-center text-white shadow-sm shrink-0`}>
              {getWeatherIcon(weather.condition)}
            </div>
            <div>
              {!iconicMode && (
                <div className="flex items-center gap-2">
                  <span className="text-xs font-bold text-orange-700 dark:text-orange-400 uppercase tracking-wider flex items-center gap-1">
                    <MapPin className="w-3 h-3" />
                    {weather.location}
                  </span>
                  <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-orange-100 text-orange-800 dark:bg-orange-950 dark:text-orange-300 border border-orange-300/60 dark:border-orange-800">
                    Live Riverfront Telemetry
                  </span>
                </div>
              )}
              <div className="flex items-baseline gap-2 mt-0.5">
                <span className="text-2xl sm:text-3xl font-black text-slate-900 dark:text-white tracking-tight font-mono">
                  {weather.temperatureC}°C
                </span>
                {!iconicMode && (
                  <>
                    <span className="text-xs text-slate-500 dark:text-slate-400">
                      Feels like <strong className="text-slate-800 dark:text-slate-200 font-mono">{weather.feelsLikeC}°C</strong>
                    </span>
                    <span className="text-slate-300 dark:text-slate-600">·</span>
                    <span className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                      {weather.condition}
                    </span>
                  </>
                )}
              </div>
            </div>
          </div>

          {/* Quick Metrics & Refresh Toggle */}
          <div className="flex items-center gap-3">
            {/* Precipitation badge */}
            <div
              className={`px-3 py-1.5 rounded-xl border text-xs font-bold flex items-center gap-1.5 ${
                isRainRisk
                  ? 'bg-sky-50 text-sky-800 border-sky-300 dark:bg-sky-950/60 dark:text-sky-300 dark:border-sky-800'
                  : 'bg-emerald-50 text-emerald-800 border-emerald-300 dark:bg-emerald-950/60 dark:text-emerald-300 dark:border-emerald-800'
              }`}
              title={`Rain Risk: ${weather.precipitationRiskPercent}%`}
            >
              <Umbrella className={`${iconicMode ? 'w-5 h-5' : 'w-3.5 h-3.5'} text-sky-600`} />
              <span className="font-mono">{iconicMode ? `${weather.precipitationRiskPercent}%` : `Rain Risk: ${weather.precipitationRiskPercent}%`}</span>
            </div>

            {/* Refresh Button */}
            <button
              onClick={refreshWeather}
              disabled={isWeatherRefreshing}
              className="min-w-[44px] min-h-[44px] p-2 rounded-xl bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-700 text-slate-600 dark:text-slate-300 transition-all shadow-sm cursor-pointer disabled:opacity-50 flex items-center justify-center"
              title="Refresh Riverfront Weather Telemetry"
              aria-label="Refresh Riverfront Weather"
            >
              <RefreshCw className={`${iconicMode ? 'w-5 h-5' : 'w-4 h-4'} text-orange-600 ${isWeatherRefreshing ? 'animate-spin' : ''}`} />
            </button>

            {/* Expand / Collapse Button */}
            <button
              onClick={() => setIsExpanded(!isExpanded)}
              aria-label={isExpanded ? 'Hide Weather Impact' : 'View Weather Impact'}
              title={isExpanded ? 'Hide Impact' : 'View Impact'}
              className="min-h-[44px] p-2 rounded-xl bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-700 text-slate-600 dark:text-slate-300 transition-all shadow-sm cursor-pointer flex items-center gap-1 text-xs font-semibold"
            >
              {!iconicMode && <span>{isExpanded ? 'Hide Impact' : 'View Impact'}</span>}
              {isExpanded ? <ChevronUp className={`${iconicMode ? 'w-5 h-5' : 'w-4 h-4'}`} /> : <ChevronDown className={`${iconicMode ? 'w-5 h-5' : 'w-4 h-4'}`} />}
            </button>
          </div>
        </div>

        {/* Active Extreme Weather Alert Banner if present */}
        {weather.activeAlert && (
          <div
            className={`mt-4 p-3.5 rounded-xl border flex items-center justify-between gap-3 text-xs ${
              weather.activeAlert.level === 'warning'
                ? 'bg-rose-50/90 dark:bg-rose-950/40 border-rose-300 dark:border-rose-800 text-rose-950 dark:text-rose-200'
                : 'bg-amber-50/90 dark:bg-amber-950/40 border-amber-300 dark:border-amber-800 text-amber-950 dark:text-amber-200'
            }`}
          >
            <div className="flex items-start gap-3 flex-1">
              <AlertTriangle className={`${iconicMode ? 'w-7 h-7' : 'w-4 h-4'} text-rose-600 dark:text-rose-400 shrink-0 mt-0.5`} />
              {iconicMode ? (
                <div className="flex items-center gap-3 font-mono font-bold text-sm text-rose-900 dark:text-rose-200">
                  <Thermometer className="w-5 h-5" />
                  <span>{weather.temperatureC}°C</span>
                  <Umbrella className="w-5 h-5 text-sky-600" />
                  <span>{weather.precipitationRiskPercent}%</span>
                </div>
              ) : (
                <div className="space-y-1 flex-1">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="font-bold text-sm tracking-tight text-rose-900 dark:text-rose-200">
                      {weather.activeAlert.title}
                    </span>
                    <span className="text-[11px] font-mono text-rose-700 dark:text-rose-400 font-semibold">
                      Valid until {weather.activeAlert.effectiveUntil}
                    </span>
                  </div>
                  <p className="text-slate-700 dark:text-slate-300 text-xs leading-relaxed">
                    {weather.activeAlert.description}
                  </p>
                  <div className="pt-2 border-t border-rose-200/60 dark:border-rose-900/40 flex flex-wrap items-center justify-between gap-3 text-[11px]">
                    <div className="text-rose-900 dark:text-rose-300">
                      <strong>Crowd Impact:</strong> {weather.activeAlert.crowdImpact}
                    </div>
                    <div className="text-emerald-800 dark:text-emerald-300 font-semibold">
                      <strong>Safety Action:</strong> {weather.activeAlert.safetyRecommendation}
                    </div>
                  </div>
                </div>
              )}
            </div>

            {/* Multilingual Voice Read Aloud Button */}
            <button
              type="button"
              onClick={() => {
                if (isTtsSpeaking && ttsActiveAlertId === 'weather-alert') {
                  stopTts();
                  return;
                }
                const script =
                  ttsLanguage === 'te'
                    ? `వాతావరణ మరియు నదీ ప్రవాహ హెచ్చరిక: ${weather.activeAlert?.title}. ${weather.activeAlert?.description}. రక్షణ సూచన: ${weather.activeAlert?.safetyRecommendation}`
                    : ttsLanguage === 'hi'
                    ? `मौसम एवं नदी जलस्तर चेतावनी: ${weather.activeAlert?.title}. ${weather.activeAlert?.description}. सुरक्षा निर्देश: ${weather.activeAlert?.safetyRecommendation}`
                    : ttsLanguage === 'mr'
                    ? `हवामान व नदी चेतावणी: ${weather.activeAlert?.title}. ${weather.activeAlert?.description}. सुरक्षा सूचना: ${weather.activeAlert?.safetyRecommendation}`
                    : `River weather safety alert: ${weather.activeAlert?.title}. ${weather.activeAlert?.description}. Action: ${weather.activeAlert?.safetyRecommendation}`;

                speakSafetyAlert(script, ttsLanguage, 'weather-alert');
              }}
              aria-label="Listen to weather safety alert"
              title="Read this weather safety alert aloud"
              className={`min-h-[42px] px-3 py-1.5 rounded-lg font-bold text-xs flex items-center gap-1.5 border transition-all cursor-pointer shrink-0 ${
                isTtsSpeaking && ttsActiveAlertId === 'weather-alert'
                  ? 'bg-red-700 text-white border-red-600'
                  : 'bg-amber-600 hover:bg-amber-700 text-white border-amber-600 shadow-sm'
              }`}
            >
              {isTtsSpeaking && ttsActiveAlertId === 'weather-alert' ? (
                <>
                  <Square className={`${iconicMode ? 'w-5 h-5' : 'w-3.5 h-3.5'}`} />
                  {!iconicMode && <span>ఆపండి (Stop TTS)</span>}
                </>
              ) : (
                <>
                  <Volume2 className={`${iconicMode ? 'w-5 h-5' : 'w-3.5 h-3.5'} text-amber-200`} />
                  {!iconicMode && (
                    <span>
                      {ttsLanguage === 'te'
                        ? 'వినండి (Listen TE)'
                        : ttsLanguage === 'hi'
                        ? 'सुनें (Listen HI)'
                        : 'ऐका (Listen MR)'}
                    </span>
                  )}
                </>
              )}
            </button>
          </div>
        )}
      </div>

      {/* Expanded Weather & Crowd Safety Intelligence Grid */}
      {isExpanded && (
        <div className="p-4 sm:p-5 space-y-5">
          {/* 4-Item Telemetry Strip: River Temp, Current, UV Index, Air Quality */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
            <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200/80 dark:border-slate-800">
              <div className="flex items-center gap-1.5 text-slate-500 dark:text-slate-400 mb-1">
                <Waves className={`${iconicMode ? 'w-6 h-6' : 'w-3.5 h-3.5'} text-blue-500`} />
                {!iconicMode && <span>River Water Temp</span>}
              </div>
              <div className="text-lg font-bold font-mono text-slate-900 dark:text-white">
                {weather.riverWaterTempC}°C
              </div>
              {!iconicMode && (
                <div className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
                  Current: <strong className="text-slate-800 dark:text-slate-200">{weather.riverCurrentKnots} knots</strong> (Safe)
                </div>
              )}
            </div>

            <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200/80 dark:border-slate-800">
              <div className="flex items-center gap-1.5 text-slate-500 dark:text-slate-400 mb-1">
                <Droplets className={`${iconicMode ? 'w-6 h-6' : 'w-3.5 h-3.5'} text-sky-500`} />
                {!iconicMode && <span>Basin Humidity</span>}
              </div>
              <div className="text-lg font-bold font-mono text-slate-900 dark:text-white">
                {weather.humidityPercent}%
              </div>
              {!iconicMode && (
                <div className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
                  Wind: <strong className="text-slate-800 dark:text-slate-200">{weather.windSpeedKmh} km/h</strong>
                </div>
              )}
            </div>

            <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200/80 dark:border-slate-800">
              <div className="flex items-center gap-1.5 text-slate-500 dark:text-slate-400 mb-1">
                <Sun className={`${iconicMode ? 'w-6 h-6' : 'w-3.5 h-3.5'} text-amber-500`} />
                {!iconicMode && <span>Solar UV Index</span>}
              </div>
              <div className="text-lg font-bold font-mono text-amber-700 dark:text-amber-400">
                {iconicMode ? weather.uvIndex : `${weather.uvIndex} (${weather.uvIndex >= 8 ? 'Very High' : 'Moderate'})`}
              </div>
              {!iconicMode && (
                <div className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
                  Sunburn risk in 20m without shade
                </div>
              )}
            </div>

            <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200/80 dark:border-slate-800">
              <div className="flex items-center gap-1.5 text-slate-500 dark:text-slate-400 mb-1">
                <ShieldCheck className={`${iconicMode ? 'w-6 h-6' : 'w-3.5 h-3.5'} text-emerald-500`} />
                {!iconicMode && <span>Air Quality Index</span>}
              </div>
              <div className="text-lg font-bold font-mono text-emerald-700 dark:text-emerald-400">
                {iconicMode ? weather.airQualityAqi : `AQI ${weather.airQualityAqi}`}
              </div>
              {!iconicMode && (
                <div className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
                  Good · Clean river breeze
                </div>
              )}
            </div>
          </div>

          {!iconicMode && (
            <>
              <div className="space-y-2.5">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <Clock className="w-4 h-4 text-orange-600" />
                    <h4 className="text-xs font-bold text-slate-900 dark:text-white uppercase tracking-wider">
                      Upcoming Hourly Weather & Sacred Bathing Advisory
                    </h4>
                  </div>
                  <span className="text-[11px] text-slate-500 dark:text-slate-400">
                    Updated live based on Doppler Radar & IMD
                  </span>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-7 gap-2">
                  {weather.hourlyForecast.map((hour, idx) => {
                    const isRain = hour.popPercent >= 40;
                    const isHighHeat = hour.tempC >= 33;

                    return (
                      <div
                        key={idx}
                        className={`p-2.5 rounded-xl border text-center transition-all ${
                          isRain
                            ? 'bg-sky-50/70 dark:bg-sky-950/40 border-sky-300 dark:border-sky-800'
                            : isHighHeat
                            ? 'bg-amber-50/60 dark:bg-amber-950/30 border-amber-300 dark:border-amber-800'
                            : 'bg-slate-50/70 dark:bg-slate-950/50 border-slate-200 dark:border-slate-800'
                        }`}
                      >
                        <div className="text-[11px] font-bold text-slate-500 dark:text-slate-400 font-mono">
                          {hour.time}
                        </div>
                        <div className="text-sm font-black text-slate-900 dark:text-white font-mono my-1">
                          {hour.tempC}°C
                        </div>
                        <div className="text-[10px] font-semibold text-slate-600 dark:text-slate-300 mb-1 truncate">
                          {hour.condition}
                        </div>
                        <div className="text-[10px] font-mono text-sky-700 dark:text-sky-400 font-bold">
                          💧 {hour.popPercent}% rain
                        </div>
                        <div className="mt-1 pt-1 border-t border-slate-200 dark:border-slate-800 text-[9px] text-slate-500 dark:text-slate-400 leading-tight">
                          {hour.crowdBehaviorRecommendation}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Weather Impact on Crowd Safety: Practical Devotee Guidance */}
              <div className="p-3.5 rounded-xl bg-orange-50/50 dark:bg-orange-950/20 border border-orange-200/80 dark:border-orange-900/40 text-xs flex flex-wrap sm:flex-nowrap items-center justify-between gap-4">
                <div className="flex items-center gap-2.5">
                  <Info className="w-4 h-4 text-orange-600 shrink-0" />
                  <p className="text-slate-700 dark:text-slate-300 leading-snug">
                    {event === 'godavari'
                      ? 'Hot & humid conditions: Elders are advised to complete their holy dip before 10:30 AM or after 04:30 PM. 18 misting canopies and free ORS booths active along Pushkar & Saraswati promenades.'
                      : 'Chilly morning fog: Visually impaired and elderly pilgrims should utilize Pontoon 3 with tactile safety rails. Free hot tea and warm blanket cloakrooms available.'}
                  </p>
                </div>

                <button
                  onClick={() => setShowShelterInfo(!showShelterInfo)}
                  className="px-3 py-1.5 bg-orange-600 hover:bg-orange-700 text-white rounded-lg text-xs font-bold transition-all shrink-0 cursor-pointer shadow-sm"
                >
                  {showShelterInfo ? 'Hide Shelter Points' : 'Locate Heat Shelters & Water'}
                </button>
              </div>

              {/* Heat Shelters & Emergency Misting Tents Locator Details */}
              {showShelterInfo && (
                <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 space-y-2 text-xs">
                  <h5 className="font-bold text-slate-900 dark:text-white flex items-center gap-2">
                    <Flame className="w-4 h-4 text-orange-600" />
                    <span>Designated Extreme Weather Heat Shelters & Drinking Water Booths</span>
                  </h5>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 pt-1 text-[11px]">
                    <div className="p-2.5 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800">
                      <span className="font-bold text-slate-900 dark:text-white block">Saraswati Ghat Arcade Tent</span>
                      <span className="text-slate-500 dark:text-slate-400">Capacity: 1,500 people · Misting fans · Free ORS & buttermilk</span>
                    </div>
                    <div className="p-2.5 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800">
                      <span className="font-bold text-slate-900 dark:text-white block">Municipal Stadium Holding Pen</span>
                      <span className="text-slate-500 dark:text-slate-400">Capacity: 3,000 people · Shaded shamiana · 4 Mobile RO water tankers</span>
                    </div>
                    <div className="p-2.5 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800">
                      <span className="font-bold text-slate-900 dark:text-white block">Arts College Staging Pavilion</span>
                      <span className="text-slate-500 dark:text-slate-400">Capacity: 2,500 people · High-ceiling shelter · Red Cross first aid unit</span>
                    </div>
                  </div>
                </div>
              )}
            </>
          )}
        </div>
      )}
    </section>
  );
};

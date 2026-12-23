import React, { useState, useEffect, useRef } from 'react';
import { usePushkar } from '../context/PushkarContext';
import {
  X,
  AlertOctagon,
  Volume2,
  VolumeX,
  PhoneCall,
  Send,
  CheckCircle,
  Mic,
  MicOff,
  Sparkles,
  UserCheck,
  LocateFixed,
} from 'lucide-react';
import { IncidentType, Language, SosFeedbackReport } from '../types';
import { getLocalizedGhatName } from '../lib/translations';
import {
  LiveGeoPosition,
  formatLatLongDisplay,
  loadVerifiedGhatLocations,
  requestCurrentGpsPosition,
  resolveGhatCoordinates,
} from '../lib/geolocation';

export const SosModal: React.FC = () => {
  const {
    showSosModal,
    setShowSosModal,
    sirenActive,
    toggleSiren,
    reportIncident,
    submitSosFeedbackReport,
    ghats,
    selectedGhat,
    language,
    t,
    emergencyContacts,
  } = usePushkar();

  const reportMode: 'sos_distress' = 'sos_distress';
  const [emergencyType, setEmergencyType] = useState<IncidentType>('stampede_risk');
  const [callerName, setCallerName] = useState('');
  const [callerPhone, setCallerPhone] = useState('');
  const [details, setDetails] = useState('');
  const [selectedGhatId, setSelectedGhatId] = useState(
    selectedGhat?.id || ghats[0]?.id || 'pushkar-ghat'
  );
  const [submitted, setSubmitted] = useState(false);
  const [submittedReport, setSubmittedReport] = useState<SosFeedbackReport | null>(null);
  const [isListening, setIsListening] = useState(false);
  const [speechError, setSpeechError] = useState<string | null>(null);
  const [selectedVoiceLang, setSelectedVoiceLang] = useState<Language>(language);
  const [activeContactSlot, setActiveContactSlot] = useState<'primary' | 'secondary'>('primary');
  const [liveGps, setLiveGps] = useState<LiveGeoPosition | null>(null);
  const [gpsStatusText, setGpsStatusText] = useState<string>('Checking GPS...');

  const recognitionRef = useRef<any>(null);

  useEffect(() => {
    setSelectedVoiceLang(language);
  }, [language]);

  // Capture accurate browser GPS + pre-fill caller details whenever SOS modal opens
  useEffect(() => {
    if (!showSosModal) return;

    let cancelled = false;
    setGpsStatusText('Acquiring live GPS...');
    requestCurrentGpsPosition()
      .then((pos) => {
        if (cancelled) return;
        setLiveGps(pos);
        setGpsStatusText(`Live GPS (±${pos.accuracyMeters}m)`);
      })
      .catch(() => {
        if (cancelled) return;
        setLiveGps(null);
        setGpsStatusText('Using selected Ghat sector coordinates');
      });

    if (selectedGhat?.id) {
      setSelectedGhatId(selectedGhat.id);
    }

    const hasPrimary = Boolean(
      emergencyContacts.primary.name.trim() || emergencyContacts.primary.phone.trim()
    );
    const hasSecondary = Boolean(
      emergencyContacts.secondary.name.trim() || emergencyContacts.secondary.phone.trim()
    );

    if (hasPrimary) {
      setActiveContactSlot('primary');
      setCallerName(emergencyContacts.primary.name);
      setCallerPhone(emergencyContacts.primary.phone);
    } else if (hasSecondary) {
      setActiveContactSlot('secondary');
      setCallerName(emergencyContacts.secondary.name);
      setCallerPhone(emergencyContacts.secondary.phone);
    }

    return () => {
      cancelled = true;
    };
  }, [showSosModal, emergencyContacts, selectedGhat]);

  // Clean up recognition on unmount
  useEffect(() => {
    return () => {
      if (recognitionRef.current) {
        try {
          recognitionRef.current.stop();
        } catch {}
      }
    };
  }, []);

  const toggleVoiceInput = () => {
    setSpeechError(null);
    if (isListening) {
      if (recognitionRef.current) {
        try {
          recognitionRef.current.stop();
        } catch {}
      }
      setIsListening(false);
      return;
    }

    const SpeechRecognition =
      (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;

    if (!SpeechRecognition) {
      setSpeechError('Voice dictation is not supported in this browser. Please type or call 112 directly.');
      return;
    }

    try {
      const recognition = new SpeechRecognition();
      recognitionRef.current = recognition;
      recognition.continuous = false;
      recognition.interimResults = false;

      const langCodes: Record<Language, string> = {
        te: 'te-IN',
        hi: 'hi-IN',
        mr: 'mr-IN',
        en: 'en-IN',
      };
      recognition.lang = langCodes[selectedVoiceLang] || 'en-IN';

      recognition.onstart = () => {
        setIsListening(true);
        setSpeechError(null);
      };

      recognition.onresult = (event: any) => {
        const transcript = event.results[0]?.[0]?.transcript || '';
        if (transcript) {
          setDetails((prev) => (prev ? `${prev.trim()} ${transcript}` : transcript));
        }
      };

      recognition.onerror = (event: any) => {
        console.warn('Speech recognition error:', event.error);
        setIsListening(false);
        if (event.error === 'not-allowed') {
          setSpeechError('Microphone permission blocked. Please enable microphone access.');
        } else {
          setSpeechError('Voice dictation stopped or no speech detected. Try again.');
        }
      };

      recognition.onend = () => {
        setIsListening(false);
      };

      recognition.start();
    } catch (err) {
      console.warn('Speech recognition instantiation error:', err);
      setIsListening(false);
      setSpeechError('Could not start voice dictation. Please type your situation.');
    }
  };

  if (!showSosModal) return null;

  const targetGhatObj = ghats.find((g) => g.id === selectedGhatId) || ghats[0];
  const verifiedMap = loadVerifiedGhatLocations();
  const fallbackGhatCoords = targetGhatObj ? resolveGhatCoordinates(targetGhatObj, verifiedMap) : null;
  const activeGpsLabel = liveGps
    ? `${formatLatLongDisplay(liveGps.lat, liveGps.lng)} (±${liveGps.accuracyMeters}m)`
    : fallbackGhatCoords
    ? `${formatLatLongDisplay(fallbackGhatCoords.lat, fallbackGhatCoords.lng)} (Ghat Pin)`
    : `${targetGhatObj?.name || 'Sector'} Beacon`;

  const applySavedContact = (slot: 'primary' | 'secondary') => {
    const entry = emergencyContacts[slot];
    setActiveContactSlot(slot);
    setCallerName(entry.name);
    setCallerPhone(entry.phone);
  };

  const backupContact =
    activeContactSlot === 'primary' ? emergencyContacts.secondary : emergencyContacts.primary;
  const hasBackupContact = Boolean(backupContact.name.trim() && backupContact.phone.trim());

  const handleBroadcast = async (e: React.FormEvent) => {
    e.preventDefault();

    const baseDetails =
      details.trim() || `${emergencyType.replace('_', ' ')} critical emergency beacon triggered near steps.`;
    const backupIceNote = hasBackupContact
      ? ` | Backup ICE (${backupContact.relation}): ${backupContact.name} ${backupContact.phone}`
      : '';

    // 1. Submit to AI sentiment analysis and unified reports stream
    const report = await submitSosFeedbackReport({
      reportType: reportMode,
      callerName: callerName.trim() || 'Distressed Pilgrim',
      callerPhone: callerPhone.trim() || 'Direct Beacon Signal',
      ghatId: selectedGhatId,
      ghatName: targetGhatObj.name,
      rawText: `${baseDetails}${backupIceNote}`,
      locationDetails: `Near ${targetGhatObj.name} Water Steps. GPS: ${activeGpsLabel}`,
      reportedLatLong: activeGpsLabel,
    });

    // 2. Also register incident with active QRT dispatch
    reportIncident({
      ghatId: selectedGhatId,
      ghatName: targetGhatObj.name,
      type: emergencyType,
      priority: report.sentimentAnalysis?.panicScore && report.sentimentAnalysis.panicScore >= 75 ? 'critical' : 'high',
      callerName: callerName.trim() || 'Distressed Pilgrim',
      callerPhone: callerPhone.trim() || 'Direct Beacon Signal',
      locationDesc: `Near ${targetGhatObj.name} Water Steps. GPS: ${activeGpsLabel}`,
      assignedUnit:
        report.sentimentAnalysis?.dispatchAgency === 'health_medical'
          ? 'Medical 108 Mobile Ambulance Hub'
          : report.sentimentAnalysis?.dispatchAgency === 'municipal_corporation'
          ? 'Municipal Engineering & Safety Unit'
          : 'Rapid Disaster Response Force (SDRF Hub 1)',
      details: `${details.trim() || 'High-urgency emergency beacon triggered from pilgrim mobile application.'}${backupIceNote}`,
      reportedLatLong: activeGpsLabel,
    });

    setSubmittedReport(report);
    setSubmitted(true);
  };

  const handleClose = () => {
    if (sirenActive) toggleSiren(false);
    setShowSosModal(false);
    setSubmitted(false);
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/85 backdrop-blur-md flex items-center justify-center p-4 overflow-y-auto">
      <div className="bg-slate-900 border-2 border-red-600 rounded-2xl max-w-lg w-full shadow-2xl overflow-hidden my-6">
        {/* Urgent Header */}
        <div className="p-5 bg-red-600 text-white flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <AlertOctagon className="w-6 h-6 animate-pulse" />
            <div>
              <h3 className="text-lg font-black tracking-tight uppercase">
                {t.sosTitle}
              </h3>
              <p className="text-xs text-red-100">
                {t.sosSubtitle}
              </p>
            </div>
          </div>

          <button
            onClick={handleClose}
            className="p-1.5 text-red-100 hover:text-white rounded-lg hover:bg-red-700 transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {submitted ? (
          /* SUBMITTED SUCCESS VIEW */
          <div className="p-6 space-y-5 text-center">
            <div className="w-16 h-16 rounded-full bg-emerald-500/20 border-2 border-emerald-500 text-emerald-400 mx-auto flex items-center justify-center">
              <CheckCircle className="w-8 h-8" />
            </div>

            <div>
              <h4 className="text-xl font-black text-white">
                {t.sosAcknowledgedTitle}
              </h4>
              <p className="text-xs text-slate-300 mt-1 max-w-sm mx-auto leading-relaxed">
                {t.sosAcknowledgedDesc}
              </p>
            </div>

            <div className="p-4 bg-slate-950 rounded-xl border border-slate-800 text-left text-xs space-y-2">
              <div className="flex justify-between">
                <span className="text-slate-400">{t.sosTargetGhat}</span>
                <span className="font-semibold text-white">{getLocalizedGhatName(targetGhatObj, language)}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-400">{t.sosAssignedUnit}</span>
                <span className="font-semibold text-orange-400">
                  {submittedReport?.sentimentAnalysis?.dispatchAgency === 'health_medical'
                    ? '108 Mobile Medical Ambulance'
                    : submittedReport?.sentimentAnalysis?.dispatchAgency === 'municipal_corporation'
                    ? 'Municipal Rapid Engineering & Safety Squad'
                    : 'QRT Bravo & SDRF Team #1'}
                </span>
              </div>
              <div className="flex justify-between gap-2">
                <span className="text-slate-400 flex items-center gap-1">
                  <LocateFixed className="w-3.5 h-3.5 text-blue-400" />
                  <span>{t.sosReportedGps} ({gpsStatusText})</span>
                </span>
                <span className="font-mono text-white text-right">{activeGpsLabel}</span>
              </div>
              <div className="flex justify-between gap-3">
                <span className="text-slate-400">Primary SOS Contact</span>
                <span className="font-mono text-white text-right">
                  {callerName || 'Distressed Pilgrim'} · {callerPhone || 'Beacon'}
                </span>
              </div>
              {hasBackupContact && (
                <div className="flex justify-between gap-3">
                  <span className="text-slate-400">Backup ICE ({backupContact.relation})</span>
                  <a
                    href={`tel:${backupContact.phone.replace(/\s+/g, '')}`}
                    className="font-mono text-amber-400 hover:underline text-right"
                  >
                    {backupContact.name} · {backupContact.phone}
                  </a>
                </div>
              )}

              {submittedReport?.sentimentAnalysis && (
                <div className="mt-2.5 pt-2 border-t border-slate-800 space-y-1.5">
                  <div className="flex items-center justify-between">
                    <span className="font-bold text-slate-300 flex items-center gap-1">
                      <Sparkles className="w-3.5 h-3.5 text-amber-400" />
                      <span>AI Threat Triage:</span>
                    </span>
                    <span className="px-2 py-0.5 rounded text-[10px] font-black uppercase bg-red-700 text-white">
                      {submittedReport.sentimentAnalysis.categoryLabel}
                    </span>
                  </div>
                  <div className="text-[11px] text-slate-300">
                    <strong>AI Risk Summary:</strong> {submittedReport.sentimentAnalysis.threatSummary}
                  </div>
                  <div className="text-[11px] text-emerald-400 font-semibold">
                    <strong>Command Action:</strong> {submittedReport.sentimentAnalysis.recommendedImmediateAction}
                  </div>
                </div>
              )}
            </div>

            {/* Helpline quick buttons */}
            <div className="grid grid-cols-2 gap-3 pt-2">
              <a
                href="tel:112"
                className="py-3 px-4 bg-red-600 hover:bg-red-700 text-xs font-bold text-white rounded-xl transition-all flex items-center justify-center gap-2 shadow"
              >
                <PhoneCall className="w-4 h-4" />
                <span>{t.sosCallPolice}</span>
              </a>
              <a
                href="tel:108"
                className="py-3 px-4 bg-blue-600 hover:bg-blue-700 text-xs font-bold text-white rounded-xl transition-all flex items-center justify-center gap-2 shadow"
              >
                <PhoneCall className="w-4 h-4" />
                <span>{t.sosCallMedical}</span>
              </a>
            </div>

            <button
              onClick={handleClose}
              className="w-full py-2.5 px-4 bg-slate-800 hover:bg-slate-700 text-xs font-semibold text-slate-300 rounded-xl transition-colors cursor-pointer"
            >
              {t.sosCloseBtn}
            </button>
          </div>
        ) : (
          /* DISTRESS FORM & LOUD SIREN */
          <div className="p-6 space-y-5">
            {/* Loud Siren Generator Box */}
            <div className="p-4 bg-red-950/40 border border-red-800/60 rounded-xl flex items-center justify-between gap-4">
              <div className="space-y-0.5">
                <div className="text-xs font-bold text-red-300 flex items-center gap-1.5">
                  <span className="w-2 h-2 rounded-full bg-red-500 animate-ping" />
                  <span>{t.sirenLabel}</span>
                </div>
                <div className="text-[11px] text-red-200">
                  {t.sirenDesc}
                </div>
              </div>

              <button
                type="button"
                onClick={() => toggleSiren()}
                className={`px-4 py-2 text-xs font-black rounded-xl transition-all flex items-center gap-2 shadow-lg cursor-pointer whitespace-nowrap ${
                  sirenActive
                    ? 'bg-red-600 text-white animate-bounce ring-4 ring-red-500/50'
                    : 'bg-slate-800 hover:bg-slate-700 text-white'
                }`}
              >
                {sirenActive ? (
                  <>
                    <VolumeX className="w-4 h-4" />
                    <span>{t.sirenStop}</span>
                  </>
                ) : (
                  <>
                    <Volume2 className="w-4 h-4 text-red-400" />
                    <span>{t.sirenStart}</span>
                  </>
                )}
              </button>
            </div>

            {/* Incident Type Selector */}
            <form onSubmit={handleBroadcast} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-slate-300 mb-1.5">
                  {t.sosEmergencyTypeLabel}
                </label>
                <div className="grid grid-cols-2 gap-2 text-xs">
                  <button
                    type="button"
                    onClick={() => setEmergencyType('stampede_risk')}
                    className={`p-2.5 rounded-xl border text-left transition-all cursor-pointer ${
                      emergencyType === 'stampede_risk'
                        ? 'bg-red-950 border-red-500 text-white font-bold'
                        : 'bg-slate-950 border-slate-800 text-slate-300'
                    }`}
                  >
                    {t.sosTypeStampede}
                  </button>
                  <button
                    type="button"
                    onClick={() => setEmergencyType('medical')}
                    className={`p-2.5 rounded-xl border text-left transition-all cursor-pointer ${
                      emergencyType === 'medical'
                        ? 'bg-red-950 border-red-500 text-white font-bold'
                        : 'bg-slate-950 border-slate-800 text-slate-300'
                    }`}
                  >
                    {t.sosTypeMedical}
                  </button>
                  <button
                    type="button"
                    onClick={() => setEmergencyType('river_rescue')}
                    className={`p-2.5 rounded-xl border text-left transition-all cursor-pointer ${
                      emergencyType === 'river_rescue'
                        ? 'bg-red-950 border-red-500 text-white font-bold'
                        : 'bg-slate-950 border-slate-800 text-slate-300'
                    }`}
                  >
                    {t.sosTypeRiver}
                  </button>
                  <button
                    type="button"
                    onClick={() => setEmergencyType('missing_child')}
                    className={`p-2.5 rounded-xl border text-left transition-all cursor-pointer ${
                      emergencyType === 'missing_child'
                        ? 'bg-red-950 border-red-500 text-white font-bold'
                        : 'bg-slate-950 border-slate-800 text-slate-300'
                    }`}
                  >
                    {t.sosTypeMissing}
                  </button>
                </div>
              </div>

              {/* Pre-filled Emergency Contact Switcher */}
              {(emergencyContacts.primary.phone || emergencyContacts.secondary.phone) && (
                <div className="p-3 rounded-xl bg-slate-950 border border-slate-800 space-y-2">
                  <div className="flex items-center justify-between gap-2 text-[11px]">
                    <span className="font-bold text-emerald-400 flex items-center gap-1.5">
                      <UserCheck className="w-3.5 h-3.5" />
                      <span>Pre-filled from Profile ICE Contacts</span>
                    </span>
                    <span className="text-slate-400">Tap to switch</span>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs">
                    <button
                      type="button"
                      disabled={!emergencyContacts.primary.phone}
                      onClick={() => applySavedContact('primary')}
                      className={`p-2 rounded-lg border text-left transition-colors cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed ${
                        activeContactSlot === 'primary'
                          ? 'bg-emerald-950 border-emerald-500 text-white'
                          : 'bg-slate-900 border-slate-800 text-slate-300 hover:border-slate-700'
                      }`}
                    >
                      <div className="text-[10px] font-black uppercase text-emerald-400">
                        Primary · {emergencyContacts.primary.relation}
                      </div>
                      <div className="font-semibold truncate mt-0.5">
                        {emergencyContacts.primary.name || 'Not set'}
                      </div>
                      <div className="font-mono tabular-nums text-[11px] text-slate-300">
                        {emergencyContacts.primary.phone || 'No phone saved'}
                      </div>
                    </button>

                    <button
                      type="button"
                      disabled={!emergencyContacts.secondary.phone}
                      onClick={() => applySavedContact('secondary')}
                      className={`p-2 rounded-lg border text-left transition-colors cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed ${
                        activeContactSlot === 'secondary'
                          ? 'bg-amber-950 border-amber-500 text-white'
                          : 'bg-slate-900 border-slate-800 text-slate-300 hover:border-slate-700'
                      }`}
                    >
                      <div className="text-[10px] font-black uppercase text-amber-400">
                        Secondary · {emergencyContacts.secondary.relation}
                      </div>
                      <div className="font-semibold truncate mt-0.5">
                        {emergencyContacts.secondary.name || 'Not added yet'}
                      </div>
                      <div className="font-mono tabular-nums text-[11px] text-slate-300">
                        {emergencyContacts.secondary.phone || 'Add in My Profile'}
                      </div>
                    </button>
                  </div>
                </div>
              )}

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-300 mb-1">
                    {t.sosNameLabel}
                  </label>
                  <input
                    type="text"
                    placeholder="e.g. S. Murthy"
                    value={callerName}
                    onChange={(e) => setCallerName(e.target.value)}
                    className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-red-500"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-300 mb-1">
                    {t.sosPhoneLabel}
                  </label>
                  <input
                    type="tel"
                    placeholder="+91 98480..."
                    value={callerPhone}
                    onChange={(e) => setCallerPhone(e.target.value)}
                    className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-red-500"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-300 mb-1">
                  {t.sosGhatSelectLabel}
                </label>
                <select
                  value={selectedGhatId}
                  onChange={(e) => setSelectedGhatId(e.target.value)}
                  className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-red-500"
                >
                  {ghats.map((g) => (
                    <option key={g.id} value={g.id} className="bg-slate-900 text-white">
                      {getLocalizedGhatName(g, language)}
                    </option>
                  ))}
                </select>
              </div>

              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <label className="block text-xs font-semibold text-slate-300">
                    {t.sosDetailsLabel}
                  </label>

                  {/* Language switch for speech recognition */}
                  <div className="flex items-center gap-1 text-[11px]">
                    <span className="text-slate-400 mr-1">Voice:</span>
                    {(['te', 'hi', 'mr', 'en'] as Language[]).map((lng) => (
                      <button
                        key={lng}
                        type="button"
                        onClick={() => setSelectedVoiceLang(lng)}
                        className={`px-1.5 py-0.5 rounded text-[10px] font-bold uppercase transition-colors cursor-pointer ${
                          selectedVoiceLang === lng
                            ? 'bg-amber-500 text-slate-950 font-black'
                            : 'bg-slate-800 text-slate-400 hover:text-white'
                        }`}
                      >
                        {lng === 'te' ? 'తెలుగు' : lng === 'hi' ? 'हिंदी' : lng === 'mr' ? 'मराठी' : 'ENG'}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Voice-Input Dictate Button for Fast Distress Reporting */}
                <div className="p-3 rounded-xl bg-slate-950/80 border border-slate-800 flex items-center justify-between gap-3">
                  <div className="flex items-center gap-2.5 min-w-0">
                    <button
                      type="button"
                      onClick={toggleVoiceInput}
                      className={`p-3 rounded-xl transition-all cursor-pointer flex items-center justify-center shrink-0 shadow-lg ${
                        isListening
                          ? 'bg-red-600 text-white animate-pulse ring-4 ring-red-500/50'
                          : 'bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold'
                      }`}
                      aria-label="Dictate situation with voice"
                      title="Speak situation instead of typing"
                    >
                      {isListening ? (
                        <MicOff className="w-5 h-5 animate-spin" />
                      ) : (
                        <Mic className="w-5 h-5" />
                      )}
                    </button>

                    <div className="min-w-0">
                      <div className="text-xs font-bold text-white flex items-center gap-1.5">
                        <span>{isListening ? t.sosDictateListening : t.sosDictateBtn}</span>
                        {isListening && (
                          <span className="inline-block w-2 h-2 rounded-full bg-red-500 animate-ping" />
                        )}
                      </div>
                      <div className="text-[11px] text-slate-400 truncate">
                        {isListening
                          ? `Speak now in ${selectedVoiceLang === 'te' ? 'Telugu' : selectedVoiceLang === 'hi' ? 'Hindi' : selectedVoiceLang === 'mr' ? 'Marathi' : 'English'}...`
                          : 'Dictate gate, pillar #, or medical need without typing'}
                      </div>
                    </div>
                  </div>

                  {details && (
                    <button
                      type="button"
                      onClick={() => setDetails('')}
                      className="text-[11px] text-slate-400 hover:text-red-400 underline cursor-pointer shrink-0"
                    >
                      Clear
                    </button>
                  )}
                </div>

                {speechError && (
                  <div className="text-[11px] text-amber-400 bg-amber-950/40 border border-amber-800/60 rounded-lg p-2 leading-tight">
                    {speechError}
                  </div>
                )}

                <textarea
                  rows={2}
                  placeholder="Optional note or speak with mic above..."
                  value={details}
                  onChange={(e) => setDetails(e.target.value)}
                  className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-red-500 placeholder:text-slate-500"
                />
              </div>

              {/* Direct Help Dialing Strip */}
              <div className="pt-2 flex items-center justify-between text-xs text-slate-400">
                <span>{t.sosTollFree}</span>
                <div className="flex items-center gap-3">
                  <a href="tel:112" className="text-red-400 font-bold hover:underline">
                    {t.policeLabel} 112
                  </a>
                  <a href="tel:108" className="text-blue-400 font-bold hover:underline">
                    {t.ambulanceLabel} 108
                  </a>
                  <a href="tel:1077" className="text-amber-400 font-bold hover:underline">
                    Control 1077
                  </a>
                </div>
              </div>

              {/* Broadcast Button */}
              <button
                type="submit"
                className="w-full py-3 bg-red-600 hover:bg-red-700 active:scale-[0.98] text-white text-sm font-black rounded-xl transition-all flex items-center justify-center gap-2 shadow-xl shadow-red-600/40 cursor-pointer"
              >
                <Send className="w-4 h-4" />
                <span>{t.sosBroadcastBtn}</span>
              </button>
            </form>
          </div>
        )}
      </div>
    </div>
  );
};

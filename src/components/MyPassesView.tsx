import React, { useEffect, useMemo, useState } from 'react';
import { usePushkar } from '../context/PushkarContext';
import { HolyDipPassQrGenerator } from './HolyDipPassQrGenerator';
import { VolunteerGateScanner } from './VolunteerGateScanner';
import { PassQrCodeCanvas } from './PassQrCodeCanvas';
import {
  computePassChecksum,
  downloadPassQrCardPng,
  getPassVerificationCode,
} from '../lib/passQrUtils';
import {
  Ticket,
  QrCode,
  Trash2,
  Download,
  Plus,
  Eye,
  Maximize2,
  X,
  Copy,
  CheckCircle2,
  Clock,
  MapPin,
  Users,
  ShieldCheck,
  Printer,
  Volume2,
  Navigation,
} from 'lucide-react';
import { HolyDipPass } from '../types';
import { ttsService } from '../services/ttsService';

export const MyPassesView: React.FC = () => {
  const {
    myPasses,
    cancelPass,
    setShowBookingModal,
    event,
    theme,
    language,
    iconicMode,
    isAuthorityAuthorized,
    ghats,
    setActiveRouteGhat,
  } = usePushkar();

  const [selectedPassId, setSelectedPassId] = useState<string | null>(
    myPasses[0]?.id || null
  );
  const [fullscreenQrPassId, setFullscreenQrPassId] = useState<string | null>(null);
  const [showScannerModal, setShowScannerModal] = useState(false);
  const [copiedPassId, setCopiedPassId] = useState<string | null>(null);
  const [downloadingPassId, setDownloadingPassId] = useState<string | null>(null);

  useEffect(() => {
    if (myPasses.length === 0) {
      setSelectedPassId(null);
      setFullscreenQrPassId(null);
      return;
    }
    if (!selectedPassId || !myPasses.some((p) => p.id === selectedPassId)) {
      setSelectedPassId(myPasses[0].id);
    }
    if (fullscreenQrPassId && !myPasses.some((p) => p.id === fullscreenQrPassId)) {
      setFullscreenQrPassId(null);
    }
  }, [myPasses, selectedPassId, fullscreenQrPassId]);

  const selectedPassForQr = useMemo(
    () => myPasses.find((p) => p.id === selectedPassId) || myPasses[0] || null,
    [myPasses, selectedPassId]
  );

  const fullscreenPass = useMemo(
    () => myPasses.find((p) => p.id === fullscreenQrPassId) || null,
    [myPasses, fullscreenQrPassId]
  );

  const activeCount = myPasses.filter((p) => p.status === 'active').length;
  const scannedCount = myPasses.filter((p) => p.status === 'scanned_entered').length;

  const isLight = theme === 'light';

  const handleCopyCode = (pass: HolyDipPass) => {
    const code = getPassVerificationCode(pass);
    navigator.clipboard?.writeText(code).catch(() => {});
    setCopiedPassId(pass.id);
    setTimeout(() => setCopiedPassId(null), 2000);
  };

  const handleDownloadPassPng = async (pass: HolyDipPass) => {
    setDownloadingPassId(pass.id);
    try {
      await downloadPassQrCardPng(pass, event);
    } finally {
      setDownloadingPassId(null);
    }
  };

  const speakPassSummary = (pass: HolyDipPass) => {
    const code = getPassVerificationCode(pass);
    const ttsLang =
      language === 'te' ? 'te' : language === 'hi' ? 'hi' : language === 'mr' ? 'mr' : 'en';
    const meetText = pass.familyMeetingPoint ? ` Meeting point: ${pass.familyMeetingPoint}.` : '';
    const text =
      language === 'te'
        ? `${pass.pilgrimName} గారి పవిత్ర స్నాన పాస్. ఘాట్: ${pass.ghatName.split('(')[0]}. సమయం: ${pass.timeSlot}. కోడ్: ${code}.${pass.familyMeetingPoint ? ` కలయిక ప్రదేశం: ${pass.familyMeetingPoint}.` : ''}`
        : language === 'hi'
        ? `${pass.pilgrimName} का पवित्र स्नान ई-पास। घाट: ${pass.ghatName.split('(')[0]}। समय: ${pass.timeSlot}। कोड: ${code}।${pass.familyMeetingPoint ? ` मिलन स्थल: ${pass.familyMeetingPoint}।` : ''}`
        : `Holy Dip Pass for ${pass.pilgrimName}. Ghat: ${pass.ghatName.split('(')[0]}. Slot: ${pass.timeSlot}. Party size: ${pass.partySize}. Gate code: ${code}.${meetText}`;
    ttsService.speak(text, ttsLang);
  };

  return (
    <div className="space-y-6 mb-8">
      {/* Interactive QR Code Generator & Volunteer Verification Station */}
      <HolyDipPassQrGenerator pass={selectedPassForQr} />

      {/* Header */}
      <div
        className={`flex flex-wrap items-center justify-between gap-4 pt-4 border-t ${
          isLight ? 'border-slate-200' : 'border-slate-800'
        }`}
      >
        <div>
          <h2
            className={`text-xl font-bold tracking-tight flex items-center gap-2 ${
              isLight ? 'text-slate-900' : 'text-white'
            }`}
          >
            <Ticket className="w-5 h-5 text-orange-500" />
            <span>
              {iconicMode
                ? `(${myPasses.length})`
                : `All Booked Holy Dip Passes (${myPasses.length})`}
            </span>
          </h2>
          <p className={`text-xs mt-0.5 ${isLight ? 'text-slate-600' : 'text-slate-400'}`}>
            Each booked slot includes a unique, scannable QR code for contactless Ghat turnstile verification.
          </p>
          {myPasses.length > 0 && (
            <div className="flex flex-wrap items-center gap-2 mt-2 text-[11px] font-semibold">
              <span
                className={`px-2.5 py-0.5 rounded-md border ${
                  isLight
                    ? 'bg-emerald-50 border-emerald-300 text-emerald-800'
                    : 'bg-emerald-950/70 border-emerald-700/60 text-emerald-300'
                }`}
              >
                {activeCount} Ready to Scan
              </span>
              {scannedCount > 0 && (
                <span
                  className={`px-2.5 py-0.5 rounded-md border ${
                    isLight
                      ? 'bg-blue-50 border-blue-300 text-blue-800'
                      : 'bg-blue-950/70 border-blue-700/60 text-blue-300'
                  }`}
                >
                  {scannedCount} Entered at Gate
                </span>
              )}
            </div>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {isAuthorityAuthorized && (
            <button
              type="button"
              onClick={() => setShowScannerModal(true)}
              className={`min-h-[44px] py-2.5 px-3.5 text-xs font-semibold rounded-xl border transition-all flex items-center gap-1.5 cursor-pointer whitespace-nowrap shrink-0 ${
                isLight
                  ? 'bg-emerald-50 hover:bg-emerald-100 text-emerald-800 border-emerald-300'
                  : 'bg-slate-800 hover:bg-slate-700 text-emerald-400 border-emerald-700/60'
              }`}
            >
              <QrCode className="w-4 h-4" />
              <span>Volunteer Scanner Terminal</span>
            </button>
          )}
          <button
            type="button"
            onClick={() => setShowBookingModal(true)}
            className="min-h-[44px] py-2.5 px-4 bg-orange-600 hover:bg-orange-700 text-xs font-bold text-white rounded-xl transition-all flex items-center gap-1.5 shadow-md shadow-orange-600/30 cursor-pointer whitespace-nowrap shrink-0"
          >
            <Plus className="w-4 h-4" />
            <span>Book Another Slot</span>
          </button>
        </div>
      </div>

      {!isAuthorityAuthorized && !iconicMode && (
        <div
          className={`grid grid-cols-1 md:grid-cols-3 gap-3 p-4 rounded-2xl border ${
            isLight
              ? 'bg-amber-50/70 border-amber-200 text-slate-900'
              : 'bg-slate-900 border-slate-800 text-slate-100'
          }`}
        >
          <div>
            <p className="text-[11px] font-bold uppercase tracking-wider text-orange-700 dark:text-orange-400">
              1. Keep QR Ready Offline
            </p>
            <p className={`text-xs mt-0.5 ${isLight ? 'text-slate-700' : 'text-slate-300'}`}>
              Your QR pass works without mobile signal once booked or downloaded as a PNG image.
            </p>
          </div>
          <div>
            <p className="text-[11px] font-bold uppercase tracking-wider text-orange-700 dark:text-orange-400">
              2. Arrive 15 Minutes Early
            </p>
            <p className={`text-xs mt-0.5 ${isLight ? 'text-slate-700' : 'text-slate-300'}`}>
              Tap Open Ghat Route on your pass to follow step-free paths and avoid crowded bottlenecks.
            </p>
          </div>
          <div>
            <p className="text-[11px] font-bold uppercase tracking-wider text-orange-700 dark:text-orange-400">
              3. Quick Gate Scan & Dip
            </p>
            <p className={`text-xs mt-0.5 ${isLight ? 'text-slate-700' : 'text-slate-300'}`}>
              Enlarge your QR code at the Ghat barrier for instant volunteer verification and entry.
            </p>
          </div>
        </div>
      )}

      {showScannerModal && isAuthorityAuthorized && (
        <VolunteerGateScanner isOpen={true} onClose={() => setShowScannerModal(false)} />
      )}

      {myPasses.length === 0 ? (
        <div
          className={`p-12 text-center border rounded-2xl ${
            isLight ? 'bg-white border-slate-200' : 'bg-slate-900 border-slate-800'
          }`}
        >
          <Ticket
            className={`w-12 h-12 mx-auto mb-3 ${
              isLight ? 'text-slate-400' : 'text-slate-600'
            }`}
          />
          <h3 className={`text-base font-bold mb-1 ${isLight ? 'text-slate-900' : 'text-white'}`}>
            No Active Passes Found
          </h3>
          <p className={`text-xs max-w-sm mx-auto mb-4 ${isLight ? 'text-slate-600' : 'text-slate-400'}`}>
            Pre-book your auspicious holy dip time slot to generate a unique scannable QR pass and skip manual queues.
          </p>
          <button
            type="button"
            onClick={() => setShowBookingModal(true)}
            className="min-h-[44px] py-2.5 px-5 bg-orange-600 hover:bg-orange-700 text-xs font-bold text-white rounded-xl transition-all cursor-pointer shadow"
          >
            Book Free Sacred Dip Pass
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          {myPasses.map((pass) => {
            const verificationCode = getPassVerificationCode(pass);
            const checksum = computePassChecksum(pass);
            const isSelected = selectedPassForQr?.id === pass.id;
            const isScanned = pass.status === 'scanned_entered';

            return (
              <div
                key={pass.id}
                className={`p-5 border rounded-2xl shadow-xl flex flex-col justify-between transition-all ${
                  isSelected
                    ? isLight
                      ? 'bg-white border-orange-500 ring-2 ring-orange-500/20'
                      : 'bg-slate-900 border-orange-500/80 ring-1 ring-orange-500/30'
                    : isLight
                    ? 'bg-white border-slate-200'
                    : 'bg-slate-900 border-slate-800'
                }`}
              >
                <div>
                  <div
                    className={`flex items-start justify-between gap-3 pb-3 border-b mb-4 ${
                      isLight ? 'border-slate-200' : 'border-slate-800'
                    }`}
                  >
                    <div>
                      <span className="text-[10px] uppercase font-bold text-orange-500 block tracking-wider">
                        {event === 'godavari' ? 'Godavari Pushkaralu' : 'Maha Kumbh'} E-Pass
                      </span>
                      <span
                        className={`text-base font-black font-mono ${
                          isLight ? 'text-slate-900' : 'text-white'
                        }`}
                      >
                        {pass.id}
                      </span>
                    </div>

                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => speakPassSummary(pass)}
                        aria-label={`Read pass details aloud for ${pass.pilgrimName}`}
                        className={`w-9 h-9 rounded-lg border flex items-center justify-center cursor-pointer transition-colors ${
                          isLight
                            ? 'bg-slate-100 border-slate-300 text-slate-700 hover:bg-slate-200'
                            : 'bg-slate-800 border-slate-700 text-slate-300 hover:text-white'
                        }`}
                      >
                        <Volume2 className="w-4 h-4" />
                      </button>

                      <span
                        className={`px-2.5 py-1 rounded text-[11px] font-bold uppercase tracking-wide border ${
                          isScanned
                            ? isLight
                              ? 'bg-blue-50 border-blue-300 text-blue-800'
                              : 'bg-blue-950 border-blue-500/40 text-blue-300'
                            : isLight
                            ? 'bg-emerald-50 border-emerald-300 text-emerald-800'
                            : 'bg-emerald-950 border-emerald-500/40 text-emerald-300'
                        }`}
                      >
                        {isScanned ? 'SCANNED AT GATE' : 'ACTIVE QR'}
                      </span>
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-3 text-xs mb-4">
                    <div>
                      <span
                        className={`flex items-center gap-1 text-[11px] ${
                          isLight ? 'text-slate-500' : 'text-slate-400'
                        }`}
                      >
                        <span>Pilgrim Name</span>
                      </span>
                      <span
                        className={`font-semibold ${
                          isLight ? 'text-slate-900' : 'text-white'
                        }`}
                      >
                        {pass.pilgrimName}
                      </span>
                    </div>
                    <div>
                      <span
                        className={`flex items-center gap-1 text-[11px] ${
                          isLight ? 'text-slate-500' : 'text-slate-400'
                        }`}
                      >
                        <Users className="w-3 h-3 text-orange-500" />
                        <span>Party Members</span>
                      </span>
                      <span
                        className={`font-semibold font-mono ${
                          isLight ? 'text-slate-900' : 'text-white'
                        }`}
                      >
                        {pass.partySize} Devotees
                      </span>
                    </div>
                    <div>
                      <span
                        className={`flex items-center gap-1 text-[11px] ${
                          isLight ? 'text-slate-500' : 'text-slate-400'
                        }`}
                      >
                        <MapPin className="w-3 h-3 text-blue-500" />
                        <span>Assigned Ghat</span>
                      </span>
                      <span
                        className={`font-semibold ${
                          isLight ? 'text-orange-700' : 'text-orange-300'
                        }`}
                      >
                        {pass.ghatName}
                      </span>
                    </div>
                    <div>
                      <span
                        className={`flex items-center gap-1 text-[11px] ${
                          isLight ? 'text-slate-500' : 'text-slate-400'
                        }`}
                      >
                        <Clock className="w-3 h-3 text-emerald-500" />
                        <span>Time Window</span>
                      </span>
                      <span
                        className={`font-semibold font-mono ${
                          isLight ? 'text-slate-900' : 'text-white'
                        }`}
                      >
                        {pass.timeSlot}
                      </span>
                    </div>
                    {(pass.familyMeetingPoint || pass.preferredLanguage) && (
                      <div className="col-span-2 pt-2 border-t border-slate-200 dark:border-slate-800 flex flex-wrap items-center justify-between gap-2 text-[11px]">
                        {pass.familyMeetingPoint && (
                          <span className={isLight ? 'text-sky-800 font-semibold' : 'text-sky-300 font-semibold'}>
                            Reunion Pillar: {pass.familyMeetingPoint}
                          </span>
                        )}
                        {pass.preferredLanguage && (
                          <span className={isLight ? 'text-slate-600 font-mono' : 'text-slate-400 font-mono'}>
                            Volunteer Lang: {pass.preferredLanguage.toUpperCase()}
                          </span>
                        )}
                      </div>
                    )}
                  </div>

                  {/* Unique Scannable QR Code Strip */}
                  <div className="p-3.5 bg-white border border-slate-200 rounded-xl flex items-center justify-between gap-3 text-slate-900 mb-3 shadow-sm">
                    <div className="min-w-0 space-y-1">
                      <div className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-slate-700">
                        <ShieldCheck className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                        <span>Contactless Gate QR</span>
                      </div>

                      <div className="flex items-center gap-1.5">
                        <span className="font-mono text-sm font-black text-orange-700 bg-orange-50 border border-orange-200 px-2 py-0.5 rounded">
                          {verificationCode}
                        </span>
                        <button
                          type="button"
                          onClick={() => handleCopyCode(pass)}
                          aria-label={`Copy verification code ${verificationCode}`}
                          className="p-1.5 rounded-md text-slate-500 hover:text-slate-900 hover:bg-slate-100 transition-colors cursor-pointer"
                        >
                          {copiedPassId === pass.id ? (
                            <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                          ) : (
                            <Copy className="w-3.5 h-3.5" />
                          )}
                        </button>
                      </div>

                      <div className="text-[10px] text-slate-500 font-mono truncate max-w-[210px]">
                        {checksum} · {pass.date.split('(')[0].trim()}
                      </div>

                      <button
                        type="button"
                        onClick={() => setFullscreenQrPassId(pass.id)}
                        className="inline-flex items-center gap-1 text-[11px] font-bold text-blue-700 hover:text-blue-800 pt-0.5 cursor-pointer"
                      >
                        <Maximize2 className="w-3 h-3" />
                        <span>Enlarge QR for Gate Scan</span>
                      </button>
                    </div>

                    <button
                      type="button"
                      onClick={() => setFullscreenQrPassId(pass.id)}
                      aria-label={`Enlarge scannable QR code for pass ${pass.id}`}
                      className="shrink-0 p-1 rounded-xl border border-slate-200 hover:border-orange-500 transition-colors cursor-pointer bg-white"
                    >
                      <PassQrCodeCanvas pass={pass} event={event} size={96} />
                    </button>
                  </div>

                  {isScanned && pass.scannedAt && (
                    <div
                      className={`mb-3 px-3 py-2 rounded-lg text-[11px] font-medium border ${
                        isLight
                          ? 'bg-blue-50 border-blue-200 text-blue-800'
                          : 'bg-blue-950/50 border-blue-800/60 text-blue-200'
                      }`}
                    >
                      Verified at {pass.scannedAt}
                      {pass.scannedBy ? ` · ${pass.scannedBy}` : ''}
                    </div>
                  )}
                </div>

                <div
                  className={`flex flex-wrap items-center justify-between pt-3 border-t gap-2 ${
                    isLight ? 'border-slate-200' : 'border-slate-800'
                  }`}
                >
                  <button
                    type="button"
                    onClick={() => {
                      const matchedGhat = ghats.find(
                        (g) =>
                          g.id === pass.ghatId ||
                          g.name.toLowerCase() === pass.ghatName.toLowerCase() ||
                          pass.ghatName.toLowerCase().includes(g.name.split('(')[0].trim().toLowerCase())
                      );
                      if (matchedGhat) {
                        setActiveRouteGhat(matchedGhat);
                      }
                    }}
                    className={`min-h-[40px] py-1.5 px-3 text-xs font-semibold rounded-lg transition-colors flex items-center gap-1.5 cursor-pointer whitespace-nowrap ${
                      isLight
                        ? 'bg-slate-900 hover:bg-slate-800 text-white'
                        : 'bg-slate-800 hover:bg-slate-700 text-white'
                    }`}
                  >
                    <Navigation className="w-3.5 h-3.5 text-orange-400" />
                    <span>Open Ghat Route</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      setSelectedPassId(pass.id);
                      window.scrollTo({ top: 0, behavior: 'smooth' });
                    }}
                    className={`min-h-[40px] py-1.5 px-3 text-xs font-semibold rounded-lg transition-colors flex items-center gap-1.5 cursor-pointer whitespace-nowrap ${
                      isSelected
                        ? 'bg-orange-600 text-white shadow'
                        : isLight
                        ? 'bg-orange-50 hover:bg-orange-100 text-orange-800 border border-orange-300'
                        : 'bg-slate-800 hover:bg-slate-700 text-orange-300'
                    }`}
                  >
                    <Eye className="w-3.5 h-3.5" />
                    <span>{isSelected ? 'Shown in Station' : 'Open QR Station'}</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => handleDownloadPassPng(pass)}
                    disabled={downloadingPassId === pass.id}
                    className={`min-h-[40px] py-1.5 px-3 text-xs font-semibold rounded-lg transition-colors flex items-center gap-1.5 cursor-pointer whitespace-nowrap ${
                      isLight
                        ? 'bg-slate-100 hover:bg-slate-200 text-slate-800 border border-slate-300'
                        : 'bg-slate-800 hover:bg-slate-700 text-white'
                    }`}
                  >
                    <Download className="w-3.5 h-3.5 text-orange-500" />
                    <span>{downloadingPassId === pass.id ? 'Saving...' : 'Save QR PNG'}</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => cancelPass(pass.id)}
                    className="min-h-[40px] py-1.5 px-2.5 text-slate-500 hover:text-red-500 text-xs transition-colors flex items-center gap-1 cursor-pointer whitespace-nowrap"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    <span>Cancel</span>
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* High-Brightness Fullscreen Contactless Gate QR Modal */}
      {fullscreenPass && (
        <div
          className="fixed inset-0 z-50 bg-black/85 backdrop-blur-md flex items-center justify-center p-4 overflow-y-auto"
          role="dialog"
          aria-modal="true"
          aria-label="Contactless Gate QR Pass Presentation"
        >
          <div className="bg-white text-slate-900 rounded-3xl max-w-md w-full p-6 shadow-2xl border-2 border-orange-500 space-y-4 my-6">
            <div className="flex items-start justify-between gap-3 border-b border-slate-200 pb-3">
              <div>
                <span className="text-[11px] font-bold uppercase tracking-wider text-orange-700 block">
                  Contactless Ghat Entrance Pass
                </span>
                <h3 className="text-lg font-black text-slate-900">
                  {fullscreenPass.pilgrimName}
                </h3>
                <p className="text-xs text-slate-600 font-mono">{fullscreenPass.id}</p>
              </div>
              <button
                type="button"
                onClick={() => setFullscreenQrPassId(null)}
                aria-label="Close fullscreen QR pass"
                className="w-10 h-10 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 flex items-center justify-center cursor-pointer shrink-0"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="flex flex-col items-center justify-center p-4 bg-slate-50 border border-slate-200 rounded-2xl">
              <PassQrCodeCanvas pass={fullscreenPass} event={event} size={236} />
              <div className="mt-3 text-center space-y-1">
                <div className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
                  Volunteer Verification Code
                </div>
                <div className="font-mono text-2xl font-black text-orange-700 tracking-wider">
                  {getPassVerificationCode(fullscreenPass)}
                </div>
                <div className="text-[11px] font-mono text-slate-500">
                  {computePassChecksum(fullscreenPass)}
                </div>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3 text-xs bg-slate-100 p-3.5 rounded-xl">
              <div>
                <span className="text-slate-500 block text-[11px]">Assigned Ghat</span>
                <span className="font-bold text-slate-900">{fullscreenPass.ghatName}</span>
              </div>
              <div>
                <span className="text-slate-500 block text-[11px]">Bathing Slot</span>
                <span className="font-bold text-slate-900 font-mono">
                  {fullscreenPass.timeSlot}
                </span>
              </div>
              <div>
                <span className="text-slate-500 block text-[11px]">Party Size</span>
                <span className="font-bold text-slate-900">
                  {fullscreenPass.partySize} Devotees
                </span>
              </div>
              <div>
                <span className="text-slate-500 block text-[11px]">Entry Status</span>
                <span
                  className={`font-bold ${
                    fullscreenPass.status === 'scanned_entered'
                      ? 'text-blue-700'
                      : 'text-emerald-700'
                  }`}
                >
                  {fullscreenPass.status === 'scanned_entered'
                    ? 'SCANNED & ENTERED'
                    : 'VALID FOR ENTRY'}
                </span>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2 pt-1">
              <button
                type="button"
                onClick={() => handleDownloadPassPng(fullscreenPass)}
                className="flex-1 min-h-[44px] py-2.5 px-4 bg-orange-600 hover:bg-orange-700 text-white text-xs font-bold rounded-xl flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <Download className="w-4 h-4" />
                <span>Download QR Ticket</span>
              </button>
              <button
                type="button"
                onClick={() => window.print()}
                className="min-h-[44px] py-2.5 px-4 bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold rounded-xl flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <Printer className="w-4 h-4" />
                <span>Print</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

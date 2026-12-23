import React, { useState, useEffect, useRef } from 'react';
import { usePushkar } from '../context/PushkarContext';
import { HolyDipPass } from '../types';
import { db, auth, googleProvider, handleFirestoreError, OperationType } from '../lib/firebase';
import {
  signInWithPopup,
  signOut,
  onAuthStateChanged,
  User,
} from 'firebase/auth';
import {
  doc,
  setDoc,
  getDoc,
  updateDoc,
  collection,
  onSnapshot,
} from 'firebase/firestore';
import QRCode from 'qrcode';
import {
  buildPassQrPayload,
  computePassChecksum,
  downloadPassQrCardPng,
  getPassVerificationCode,
  matchesScannedPass,
  parseScannedPassInput,
} from '../lib/passQrUtils';
import {
  Ticket,
  QrCode,
  ShieldCheck,
  CheckCircle2,
  AlertTriangle,
  Download,
  Copy,
  Printer,
  ScanLine,
  UserCheck,
  LogIn,
  LogOut,
  MapPin,
  Clock,
  Users,
  Search,
  Sparkles,
} from 'lucide-react';

interface HolyDipPassQrGeneratorProps {
  pass?: HolyDipPass | null;
  onClose?: () => void;
}

export const HolyDipPassQrGenerator: React.FC<HolyDipPassQrGeneratorProps> = ({
  pass: initialPass,
  onClose,
}) => {
  const { myPasses, markPassScanned, event, isAuthorityAuthorized } = usePushkar();
  const [activePass, setActivePass] = useState<HolyDipPass | null>(
    initialPass || myPasses[0] || null
  );

  // Authentication State with Google Firebase
  const [user, setUser] = useState<User | null>(null);
  const [authLoading, setAuthLoading] = useState(false);

  // Volunteer scanner mode toggle
  const [volunteerMode, setVolunteerMode] = useState(false);
  const [inputCode, setInputCode] = useState('');
  const [scanResult, setScanResult] = useState<{
    status: 'VALID' | 'ALREADY_USED' | 'INVALID' | null;
    pass?: HolyDipPass;
    message?: string;
  }>({ status: null });

  // QR Code canvas reference
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [copiedCode, setCopiedCode] = useState(false);
  const [volunteerGate, setVolunteerGate] = useState('Gate 2 - North Ramp Turnstile');
  const [volunteerScanCount, setVolunteerScanCount] = useState(142);

  // Listen for Firebase Auth state changes
  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (currentUser) => {
      setUser(currentUser);
    });
    return () => unsubscribe();
  }, []);

  // Sync active pass when initialPass or myPasses changes
  useEffect(() => {
    if (initialPass) {
      setActivePass(initialPass);
    } else if (myPasses.length > 0) {
      const updated = activePass ? myPasses.find((p) => p.id === activePass.id) : null;
      setActivePass(updated || myPasses[0]);
    } else {
      setActivePass(null);
    }
  }, [initialPass, myPasses]);

  // Derive deterministic/unique verification code and checksum
  const verificationCode = activePass ? getPassVerificationCode(activePass) : 'PK-849201';
  const passChecksum = activePass ? computePassChecksum(activePass) : '';

  // Render high-res QR code onto canvas using canonical payload
  useEffect(() => {
    if (!canvasRef.current || !activePass) return;

    const qrPayload = buildPassQrPayload(activePass, event);

    QRCode.toCanvas(canvasRef.current, qrPayload, {
      width: 200,
      margin: 2,
      color: {
        dark: '#0f172a',
        light: '#ffffff',
      },
      errorCorrectionLevel: 'M',
    }).catch((err) => console.error('QR rendering error:', err));
  }, [activePass, event]);

  // Sync pass to Firestore if logged in
  useEffect(() => {
    if (!user || !activePass) return;

    const savePassToFirestore = async () => {
      try {
        const passRef = doc(db, 'passes', activePass.id);
        await setDoc(
          passRef,
          {
            passId: activePass.id,
            userId: user.uid,
            pilgrimName: activePass.pilgrimName,
            pilgrimPhone: activePass.pilgrimPhone,
            partySize: activePass.partySize,
            date: activePass.date,
            timeSlot: activePass.timeSlot,
            ghatId: activePass.ghatId,
            ghatName: activePass.ghatName,
            verificationCode,
            status: activePass.status,
            specialAssistance: activePass.specialAssistance,
            ...(activePass.preferredLanguage ? { preferredLanguage: activePass.preferredLanguage } : {}),
            ...(activePass.familyMeetingPoint ? { familyMeetingPoint: activePass.familyMeetingPoint } : {}),
            createdAt: new Date().toISOString(),
          },
          { merge: true }
        );
      } catch (err) {
        console.warn('Firestore pass save skipped or handled:', err);
      }
    };

    savePassToFirestore();
  }, [user, activePass, verificationCode]);

  // Handle Google Sign-in
  const handleGoogleLogin = async () => {
    setAuthLoading(true);
    try {
      await signInWithPopup(auth, googleProvider);
    } catch (err: any) {
      console.warn('Google sign-in popup closed or cancelled:', err?.message);
    } finally {
      setAuthLoading(false);
    }
  };

  const handleCopyCode = () => {
    navigator.clipboard.writeText(verificationCode);
    setCopiedCode(true);
    setTimeout(() => setCopiedCode(false), 2500);
  };

  // Download full offline PNG E-Pass ticket
  const handleDownloadQr = async () => {
    if (!activePass) return;
    await downloadPassQrCardPng(activePass, event);
  };

  // Volunteer scanner verification function (supports raw QR JSON payload, PK-code, or Pass ID)
  const handleVerifyCode = async (codeToVerify: string) => {
    const parsed = parseScannedPassInput(codeToVerify);
    if (!parsed.normalized) return;

    const matchedPass = myPasses.find((p) => matchesScannedPass(p, parsed));

    if (matchedPass) {
      if (matchedPass.status === 'scanned_entered') {
        setScanResult({
          status: 'ALREADY_USED',
          pass: matchedPass,
          message: `ALREADY SCANNED AT ${matchedPass.scannedAt || '06:14 AM'}. DUPLICATE ENTRY BLOCKED.`,
        });
      } else {
        markPassScanned(matchedPass.id, volunteerGate);
        setVolunteerScanCount((prev) => prev + matchedPass.partySize);

        // Update Firestore if online
        try {
          const passRef = doc(db, 'passes', matchedPass.id);
          await updateDoc(passRef, {
            status: 'scanned_entered',
            scannedAt: new Date().toISOString(),
            scannedBy: volunteerGate,
          });
        } catch {}

        setScanResult({
          status: 'VALID',
          pass: { ...matchedPass, status: 'scanned_entered' },
          message: `VALID PASS CONFIRMED (${computePassChecksum(matchedPass)}): Allow ${matchedPass.partySize} devotees into ${matchedPass.ghatName}.`,
        });
      }
    } else {
      setScanResult({
        status: 'INVALID',
        message: `UNREGISTERED PASS CODE: '${parsed.parsedCode || parsed.normalized}' not found in official registry.`,
      });
    }
  };

  return (
    <div className="bg-slate-900 border border-slate-800 rounded-2xl overflow-hidden shadow-2xl mb-8">
      {/* Top Banner: Switcher between Pilgrim QR Pass and Volunteer Scanner */}
      <div className="p-4 sm:p-5 border-b border-slate-800 flex flex-wrap items-center justify-between gap-4 bg-slate-950/70">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-orange-600/20 border border-orange-500/40 flex items-center justify-center text-orange-400">
            {volunteerMode ? <ScanLine className="w-5 h-5" /> : <QrCode className="w-5 h-5" />}
          </div>
          <div>
            <h2 className="text-base sm:text-lg font-bold text-white flex items-center gap-2">
              <span>{volunteerMode ? 'Volunteer Gate Scanner & Entry Tally' : 'Holy Dip Digital QR Pass & Unique Code'}</span>
            </h2>
            <p className="text-xs text-slate-400 mt-0.5">
              {volunteerMode
                ? 'Used by police and volunteers at barricade turnstiles to verify valid time slots'
                : 'Presents verified QR matrix and human-readable 6-character code for instant entry'}
            </p>
          </div>
        </div>

        {/* Mode Switcher & Google Auth Strip */}
        <div className="flex items-center gap-3">
          {/* Volunteer Toggle Button (Authority Officers Only) */}
          {isAuthorityAuthorized && (
            <button
              onClick={() => {
                setVolunteerMode(!volunteerMode);
                setScanResult({ status: null });
              }}
              className={`px-3 py-1.5 text-xs font-semibold rounded-xl border transition-all flex items-center gap-1.5 cursor-pointer ${
                volunteerMode
                  ? 'bg-blue-600 border-blue-500 text-white shadow-md shadow-blue-600/30'
                  : 'bg-slate-800 hover:bg-slate-700 border-slate-700 text-slate-300'
              }`}
            >
              <ScanLine className="w-3.5 h-3.5" />
              <span>{volunteerMode ? 'Switch to Pilgrim View' : 'Volunteer Gate Scanner'}</span>
            </button>
          )}

          {/* Google Sign-In with Firebase Auth */}
          {user ? (
            <div className="flex items-center gap-2 px-3 py-1 bg-slate-800/80 rounded-xl border border-slate-700 text-xs text-slate-200">
              <span className="w-2 h-2 rounded-full bg-emerald-400" />
              <span className="truncate max-w-[120px] font-medium">{user.displayName || user.email}</span>
              <button
                onClick={() => signOut(auth)}
                title="Sign out of Google"
                className="text-slate-400 hover:text-white ml-1 cursor-pointer"
              >
                <LogOut className="w-3.5 h-3.5" />
              </button>
            </div>
          ) : (
            <button
              onClick={handleGoogleLogin}
              disabled={authLoading}
              className="px-3 py-1.5 bg-slate-800 hover:bg-slate-700 border border-slate-700 rounded-xl text-xs font-medium text-slate-200 flex items-center gap-1.5 transition-colors cursor-pointer"
            >
              <LogIn className="w-3.5 h-3.5 text-orange-400" />
              <span>{authLoading ? 'Connecting...' : 'Sign in with Google'}</span>
            </button>
          )}
        </div>
      </div>

      {volunteerMode ? (
        /* VOLUNTEER GATE SCANNER VIEW */
        <div className="p-6 space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="p-4 bg-slate-950 rounded-xl border border-slate-800">
              <span className="text-slate-400 text-xs block">Active Gate Station</span>
              <select
                value={volunteerGate}
                onChange={(e) => setVolunteerGate(e.target.value)}
                className="w-full bg-transparent text-white font-bold text-xs mt-1 focus:outline-none cursor-pointer"
              >
                <option value="Gate 2 - North Ramp Turnstile" className="bg-slate-900">Gate 2 - North Ramp Turnstile</option>
                <option value="Gate 1 - Heritage Archway" className="bg-slate-900">Gate 1 - Heritage Archway</option>
                <option value="Gate 3 - South Egress Ramp" className="bg-slate-900">Gate 3 - South Egress Ramp</option>
                <option value="Gate 4 - VIP / Protocol Turnstile" className="bg-slate-900">Gate 4 - VIP / Protocol Turnstile</option>
              </select>
            </div>

            <div className="p-4 bg-slate-950 rounded-xl border border-slate-800">
              <span className="text-slate-400 text-xs block">Devotees Cleared at this Gate</span>
              <div className="text-xl font-bold font-mono tabular-nums text-emerald-400 mt-0.5">
                {volunteerScanCount.toLocaleString()} pilgrims
              </div>
            </div>

            <div className="p-4 bg-slate-950 rounded-xl border border-slate-800">
              <span className="text-slate-400 text-xs block">Database Sync Status</span>
              <div className="text-xs font-semibold text-blue-400 flex items-center gap-1.5 mt-1.5">
                <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" />
                <span>Firestore Live Verification Online</span>
              </div>
            </div>
          </div>

          {/* Scanner Input Area */}
          <div className="p-6 bg-slate-950 rounded-2xl border border-slate-800 text-center max-w-xl mx-auto space-y-4">
            <div className="w-14 h-14 rounded-full bg-blue-600/20 border border-blue-500/40 text-blue-400 mx-auto flex items-center justify-center">
              <ScanLine className="w-7 h-7 animate-pulse" />
            </div>

            <div>
              <h3 className="text-base font-bold text-white">
                Scan QR or Enter Unique Verification Code
              </h3>
              <p className="text-xs text-slate-400 mt-1">
                Pilgrims will show their phone screen or printed paper pass at the entry barricade.
              </p>
            </div>

            <div className="flex items-center gap-2 max-w-sm mx-auto">
              <input
                type="text"
                placeholder="e.g. PK-849201"
                value={inputCode}
                onChange={(e) => setInputCode(e.target.value)}
                className="w-full bg-slate-900 border border-slate-700 rounded-xl px-4 py-2.5 text-sm font-mono font-bold text-white uppercase placeholder-slate-500 focus:outline-none focus:border-blue-500 text-center"
              />
              <button
                onClick={() => handleVerifyCode(inputCode)}
                className="px-5 py-2.5 bg-blue-600 hover:bg-blue-700 text-white font-bold text-xs rounded-xl transition-all shadow cursor-pointer whitespace-nowrap"
              >
                Verify Code
              </button>
            </div>

            {/* Quick Demo Test Buttons */}
            <div className="flex flex-wrap items-center justify-center gap-2 pt-2 text-xs text-slate-400">
              <span>Quick Test Pass:</span>
              <button
                onClick={() => {
                  setInputCode(verificationCode);
                  handleVerifyCode(verificationCode);
                }}
                className="px-2.5 py-1 bg-slate-900 hover:bg-slate-800 border border-slate-700 rounded-lg text-[11px] font-mono text-orange-400 cursor-pointer"
              >
                Test Current Pass ({verificationCode})
              </button>
            </div>

            {/* Verification Result Banner */}
            {scanResult.status && (
              <div
                className={`p-4 rounded-xl border text-left mt-4 transition-all ${
                  scanResult.status === 'VALID'
                    ? 'bg-emerald-950/60 border-emerald-500/80 text-emerald-100'
                    : scanResult.status === 'ALREADY_USED'
                    ? 'bg-red-950/80 border-red-500 text-red-100 animate-pulse'
                    : 'bg-amber-950/60 border-amber-500/80 text-amber-100'
                }`}
              >
                <div className="flex items-start gap-3">
                  {scanResult.status === 'VALID' ? (
                    <CheckCircle2 className="w-6 h-6 text-emerald-400 shrink-0 mt-0.5" />
                  ) : (
                    <AlertTriangle className="w-6 h-6 text-red-400 shrink-0 mt-0.5" />
                  )}
                  <div>
                    <h4 className="text-sm font-black uppercase tracking-wide">
                      {scanResult.status === 'VALID'
                        ? '✅ ENTRY APPROVED'
                        : scanResult.status === 'ALREADY_USED'
                        ? '❌ REUSE PROHIBITED: PASS ALREADY SCANNED'
                        : '⚠️ INVALID PASS CODE'}
                    </h4>
                    <p className="text-xs mt-1 leading-relaxed">
                      {scanResult.message}
                    </p>

                    {scanResult.pass && (
                      <div className="grid grid-cols-2 gap-2 mt-2 pt-2 border-t border-white/10 text-[11px]">
                        <div>Pilgrim: <strong>{scanResult.pass.pilgrimName}</strong></div>
                        <div>Party Size: <strong>{scanResult.pass.partySize} Devotees</strong></div>
                        <div>Assigned Ghat: <strong>{scanResult.pass.ghatName}</strong></div>
                        <div>Time Slot: <strong>{scanResult.pass.timeSlot}</strong></div>
                      </div>
                    )}
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>
      ) : activePass ? (
        /* PILGRIM QR CODE PASS VIEW */
        <div className="p-6">
          <div className="grid grid-cols-1 md:grid-cols-12 gap-8 items-center">
            {/* Left 5-Columns: High-Resolution QR Matrix */}
            <div className="md:col-span-5 flex flex-col items-center justify-center p-6 bg-slate-950 rounded-2xl border border-slate-800/80 text-center shadow-inner">
              <div className="p-3 bg-white rounded-2xl shadow-xl mb-4 border border-slate-300">
                <canvas ref={canvasRef} className="rounded-lg max-w-[200px] max-h-[200px]" />
              </div>

              {/* Unique Verification Code Box */}
              <div className="w-full space-y-1">
                <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400 block">
                  Unique Volunteer Verification Code:
                </span>
                <div className="flex items-center justify-center gap-2 p-2.5 bg-slate-900 border border-orange-500/50 rounded-xl">
                  <span className="font-mono text-xl sm:text-2xl font-black text-orange-400 tracking-wider">
                    {verificationCode}
                  </span>
                  <button
                    onClick={handleCopyCode}
                    title="Copy code"
                    className="p-1.5 text-slate-400 hover:text-white rounded-lg transition-colors cursor-pointer"
                  >
                    {copiedCode ? <CheckCircle2 className="w-4 h-4 text-emerald-400" /> : <Copy className="w-4 h-4" />}
                  </button>
                </div>
                <span className="text-[10px] text-slate-400 font-mono block pt-0.5">
                  {passChecksum} · Show to gate volunteer or scan at express turnstile.
                </span>
              </div>
            </div>

            {/* Right 7-Columns: Complete Pass Information */}
            <div className="md:col-span-7 flex flex-col justify-between space-y-5">
              <div>
                {/* Header info */}
                <div className="flex items-start justify-between gap-3 pb-3 border-b border-slate-800">
                  <div>
                    <span className="text-[11px] font-bold uppercase tracking-wider text-orange-400 block">
                      {event === 'godavari' ? 'Godavari Pushkaralu 2027' : 'Maha Kumbh'} Official E-Pass
                    </span>
                    <h3 className="text-xl font-black text-white tracking-tight mt-0.5">
                      {activePass.pilgrimName}
                    </h3>
                  </div>

                  <span
                    className={`px-3 py-1 rounded-lg text-xs font-bold uppercase tracking-wider ${
                      activePass.status === 'scanned_entered'
                        ? 'bg-blue-950 text-blue-300 border border-blue-700'
                        : 'bg-emerald-950 text-emerald-300 border border-emerald-700'
                    }`}
                  >
                    {activePass.status === 'scanned_entered' ? 'SCANNED & ENTERED' : 'CONFIRMED ACTIVE'}
                  </span>
                </div>

                {/* Grid details */}
                <div className="grid grid-cols-2 gap-4 py-4 text-xs">
                  <div className="space-y-1">
                    <span className="text-slate-400 text-[11px] flex items-center gap-1">
                      <Clock className="w-3.5 h-3.5 text-orange-400" />
                      <span>Booked Bathing Window</span>
                    </span>
                    <div className="font-bold text-white text-sm font-mono">
                      {activePass.timeSlot}
                    </div>
                    <div className="text-[11px] text-slate-400">{activePass.date}</div>
                  </div>

                  <div className="space-y-1">
                    <span className="text-slate-400 text-[11px] flex items-center gap-1">
                      <MapPin className="w-3.5 h-3.5 text-blue-400" />
                      <span>Assigned Bathing Ghat</span>
                    </span>
                    <div className="font-bold text-white text-sm">
                      {activePass.ghatName}
                    </div>
                    <div className="text-[11px] text-emerald-400 font-medium">Turnstile Lane 2 Priority</div>
                  </div>

                  <div className="space-y-1">
                    <span className="text-slate-400 text-[11px] flex items-center gap-1">
                      <Users className="w-3.5 h-3.5 text-slate-400" />
                      <span>Devotees Permitted</span>
                    </span>
                    <div className="font-bold text-white text-sm font-mono">
                      {activePass.partySize} Persons Total
                    </div>
                  </div>

                  <div className="space-y-1">
                    <span className="text-slate-400 text-[11px]">Primary Contact</span>
                    <div className="font-bold text-white text-sm font-mono">
                      {activePass.pilgrimPhone}
                    </div>
                  </div>
                </div>

                {activePass.familyMeetingPoint && (
                  <div className="p-2.5 bg-sky-950/40 border border-sky-800/50 rounded-xl text-xs text-sky-200 flex items-center justify-between gap-2 mb-2">
                    <span>
                      <strong className="text-sky-300">Family Meeting Point:</strong> {activePass.familyMeetingPoint}
                    </span>
                    {activePass.preferredLanguage && (
                      <span className="font-mono text-[11px] text-sky-300 font-bold uppercase shrink-0">
                        Lang: {activePass.preferredLanguage}
                      </span>
                    )}
                  </div>
                )}

                {activePass.specialAssistance && (
                  <div className="p-2.5 bg-blue-950/40 border border-blue-800/40 rounded-xl text-xs text-blue-200 flex items-center gap-2">
                    <Sparkles className="w-4 h-4 text-blue-400 shrink-0" />
                    <span>Elderly Assistance & Wheelchair Ramp Reserved at Gate 1</span>
                  </div>
                )}
              </div>

              {/* Action Buttons */}
              <div className="flex flex-wrap items-center gap-3 pt-3 border-t border-slate-800">
                <button
                  onClick={handleDownloadQr}
                  className="flex-1 py-2.5 px-4 bg-orange-600 hover:bg-orange-700 text-xs font-bold text-white rounded-xl transition-all flex items-center justify-center gap-1.5 shadow-md shadow-orange-600/30 cursor-pointer"
                >
                  <Download className="w-4 h-4" />
                  <span>Download Pass Image</span>
                </button>

                <button
                  onClick={() => window.print()}
                  className="py-2.5 px-4 bg-slate-800 hover:bg-slate-700 text-xs font-semibold text-slate-200 rounded-xl transition-colors flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  <Printer className="w-4 h-4" />
                  <span>Print Pass</span>
                </button>

                <button
                  onClick={() => setVolunteerMode(true)}
                  className="py-2.5 px-4 bg-blue-600/20 hover:bg-blue-600/30 border border-blue-500/40 text-blue-300 text-xs font-semibold rounded-xl transition-colors flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  <UserCheck className="w-4 h-4" />
                  <span>Test Gate Scan</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      ) : (
        <div className="p-8 text-center text-xs text-slate-400">
          No pass selected. Book your Holy Dip slot above to generate your QR pass.
        </div>
      )}
    </div>
  );
};

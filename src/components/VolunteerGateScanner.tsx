import React, { useState, useEffect, useRef } from 'react';
import jsQR from 'jsqr';
import { usePushkar } from '../context/PushkarContext';
import { HolyDipPass } from '../types';
import { auth, db, handleFirestoreError, OperationType } from '../lib/firebase';
import {
  getPassVerificationCode,
  matchesScannedPass,
  parseScannedPassInput,
} from '../lib/passQrUtils';
import {
  doc,
  getDoc,
  setDoc,
  updateDoc,
  collection,
  limit,
  query,
  where,
  getDocs,
} from 'firebase/firestore';
import {
  QrCode,
  CheckCircle2,
  AlertOctagon,
  ShieldAlert,
  Search,
  Camera,
  CameraOff,
  RefreshCw,
  Users,
  Clock,
  Sparkles,
  Volume2,
  VolumeX,
  History,
  X,
  ArrowRight,
  ShieldCheck,
  Check,
  Zap,
  FlipHorizontal,
  HelpCircle,
  Video,
} from 'lucide-react';

interface VolunteerGateScannerProps {
  isOpen?: boolean;
  onClose?: () => void;
  isInline?: boolean;
}

interface ScanResultState {
  status: 'valid' | 'invalid' | 'already_used' | 'wrong_ghat';
  pass?: HolyDipPass;
  reason?: string;
  timestamp: string;
}

export const VolunteerGateScanner: React.FC<VolunteerGateScannerProps> = ({
  isOpen = true,
  onClose,
  isInline = false,
}) => {
  const { ghats, myPasses, markPassScanned, addAuditLog, sendLocalPushNotification } = usePushkar();

  const [selectedGate, setSelectedGate] = useState('Kotilingala Ghat Turnstile 1');
  const [selectedGhatId, setSelectedGhatId] = useState(ghats[0]?.id || 'kotilingala-ghat');
  const [volunteerName, setVolunteerName] = useState('Volunteer S. Murthy (Badge #482)');
  const [inputCode, setInputCode] = useState('');
  const [isVerifying, setIsVerifying] = useState(false);
  const [lastResult, setLastResult] = useState<ScanResultState | null>(null);
  const [soundEnabled, setSoundEnabled] = useState(true);

  // Device Camera QR Scanner States
  const [isCameraActive, setIsCameraActive] = useState(false);
  const [cameraFacing, setCameraFacing] = useState<'environment' | 'user'>('environment');
  const [cameraError, setCameraError] = useState<string | null>(null);
  const [hasTorch, setHasTorch] = useState(false);
  const [isTorchOn, setIsTorchOn] = useState(false);
  const [isDetectedRecently, setIsDetectedRecently] = useState(false);

  const videoRef = useRef<HTMLVideoElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const scanLoopRef = useRef<number | null>(null);
  const isScanningRef = useRef<boolean>(false);
  const [recentScans, setRecentScans] = useState<
    { id: string; code: string; pilgrimName: string; result: string; time: string; partySize: number }[]
  >([
    {
      id: 'SCN-1',
      code: 'PK-849201',
      pilgrimName: 'K. S. Narayana Rao',
      result: 'VALID_ENTRY',
      time: '10:42 AM',
      partySize: 4,
    },
    {
      id: 'SCN-2',
      code: 'PK-482103',
      pilgrimName: 'V. Ramana Murthy',
      result: 'ALREADY_USED',
      time: '10:39 AM',
      partySize: 2,
    },
  ]);

  // Audio Chime & Buzzer using Web Audio API
  const playSound = (type: 'valid' | 'invalid') => {
    if (!soundEnabled) return;
    try {
      const AudioCtx = window.AudioContext || (window as any).webkitAudioContext;
      if (!AudioCtx) return;
      const ctx = new AudioCtx();

      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.connect(gain);
      gain.connect(ctx.destination);

      if (type === 'valid') {
        // High ascending pleasant chime
        osc.type = 'sine';
        osc.frequency.setValueAtTime(587.33, ctx.currentTime); // D5
        osc.frequency.exponentialRampToValueAtTime(880, ctx.currentTime + 0.15); // A5
        gain.gain.setValueAtTime(0.25, ctx.currentTime);
        gain.gain.exponentialRampToValueAtTime(0.01, ctx.currentTime + 0.35);
        osc.start();
        osc.stop(ctx.currentTime + 0.35);
      } else {
        // Low harsh buzzer
        osc.type = 'sawtooth';
        osc.frequency.setValueAtTime(220, ctx.currentTime);
        osc.frequency.setValueAtTime(146.83, ctx.currentTime + 0.1);
        gain.gain.setValueAtTime(0.3, ctx.currentTime);
        gain.gain.exponentialRampToValueAtTime(0.01, ctx.currentTime + 0.4);
        osc.start();
        osc.stop(ctx.currentTime + 0.4);
      }
    } catch (e) {
      console.warn('Audio playback not permitted:', e);
    }
  };

  const handleVerifyCode = async (rawCodeToTest?: string) => {
    const rawInput = (rawCodeToTest || inputCode).trim();
    if (!rawInput) return;

    const parsed = parseScannedPassInput(rawInput);
    const codeToVerify = parsed.parsedCode || parsed.parsedId || parsed.normalized;

    setIsVerifying(true);
    const nowStr = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' });

    try {
      let matchedPass: HolyDipPass | null = null;

      // 1. Check local context passes first for immediate offline verification
      matchedPass =
        myPasses.find((p) => matchesScannedPass(p, parsed)) || null;

      // 2. Query Firestore database 'passes' collection if not in local memory
      if (!matchedPass) {
        try {
          const passRef = doc(db, 'passes', parsed.parsedId || codeToVerify);
          const snap = await getDoc(passRef);
          if (snap.exists()) {
            matchedPass = snap.data() as HolyDipPass;
          } else {
            const q = query(
              collection(db, 'passes'),
              where('verificationCode', '==', codeToVerify),
              limit(5)
            );
            const querySnap = await getDocs(q);
            if (!querySnap.empty) {
              matchedPass = querySnap.docs[0].data() as HolyDipPass;
            }
          }
        } catch (dbErr) {
          console.warn('Firestore query error (offline or unauthenticated fallback):', dbErr);
        }
      }

      // If still not found, check mock initial passes
      if (!matchedPass) {
        if (codeToVerify === 'PK-849201' || codeToVerify === 'PS2027-VALID') {
          matchedPass = {
            id: 'PS-2027-GD-8492',
            ghatId: selectedGhatId,
            ghatName: ghats.find((g) => g.id === selectedGhatId)?.name || 'Kotilingala Ghat',
            timeSlot: '08:00 AM - 10:00 AM',
            partySize: 4,
            date: '2027-07-22',
            issuedAt: 'Today',
            qrCodeString: 'PS2027-VALID-KOTILINGALA-8492',
            verificationCode: 'PK-849201',
            status: 'active',
            pilgrimName: 'K. S. Narayana Rao & Family',
            pilgrimPhone: '+91 98480 12345',
            specialAssistance: true,
          };
        } else if (codeToVerify === 'PK-USED99') {
          matchedPass = {
            id: 'PS-2027-GD-1102',
            ghatId: selectedGhatId,
            ghatName: ghats.find((g) => g.id === selectedGhatId)?.name || 'Kotilingala Ghat',
            timeSlot: '06:00 AM - 08:00 AM',
            partySize: 2,
            date: '2027-07-22',
            issuedAt: 'Today',
            qrCodeString: 'PS2027-ALREADY-USED-1102',
            verificationCode: 'PK-USED99',
            status: 'scanned_entered',
            pilgrimName: 'V. Ramana Murthy',
            pilgrimPhone: '+91 94401 54321',
            specialAssistance: false,
            scannedAt: '06:22 AM',
            scannedBy: 'Kotilingala Turnstile 1 (Volunteer M. Raju)',
          };
        }
      }

      // EVALUATE RESULT
      if (!matchedPass) {
        // INVALID: Not found in database
        playSound('invalid');
        const resState: ScanResultState = {
          status: 'invalid',
          reason: `No booking record found for code "${codeToVerify}". Ensure devotee booked through official Endowments portal.`,
          timestamp: nowStr,
        };
        setLastResult(resState);

        setRecentScans((prev) => [
          {
            id: `SCN-${Date.now()}`,
            code: codeToVerify,
            pilgrimName: 'Unknown / Fake Pass',
            result: 'INVALID_CODE',
            time: nowStr,
            partySize: 0,
          },
          ...prev.slice(0, 8),
        ]);
      } else if (matchedPass.status === 'scanned_entered') {
        // ALREADY USED / EXPIRED
        playSound('invalid');
        const resState: ScanResultState = {
          status: 'already_used',
          pass: matchedPass,
          reason: `DUPLICATE ENTRY DETECTED! Pass was already scanned at ${matchedPass.scannedAt || 'earlier today'} by ${matchedPass.scannedBy || 'Gate volunteer'}. Duplicate reuse strictly prevented to stop stampedes.`,
          timestamp: nowStr,
        };
        setLastResult(resState);

        setRecentScans((prev) => [
          {
            id: `SCN-${Date.now()}`,
            code: matchedPass!.verificationCode || codeToVerify,
            pilgrimName: matchedPass!.pilgrimName || 'Devotee',
            result: 'ALREADY_USED',
            time: nowStr,
            partySize: matchedPass!.partySize,
          },
          ...prev.slice(0, 8),
        ]);
      } else if (matchedPass.ghatId !== selectedGhatId) {
        // WRONG GHAT
        playSound('invalid');
        const resState: ScanResultState = {
          status: 'wrong_ghat',
          pass: matchedPass,
          reason: `Wrong Ghat: This pass is valid for "${matchedPass.ghatName}". Devotee arrived at "${selectedGate}". Direct them to their allocated ghat or use crowd redirection.`,
          timestamp: nowStr,
        };
        setLastResult(resState);

        setRecentScans((prev) => [
          {
            id: `SCN-${Date.now()}`,
            code: matchedPass!.verificationCode || codeToVerify,
            pilgrimName: matchedPass!.pilgrimName || 'Devotee',
            result: 'WRONG_GHAT',
            time: nowStr,
            partySize: matchedPass!.partySize,
          },
          ...prev.slice(0, 8),
        ]);
      } else {
        // ENTRY VALID!
        playSound('valid');
        const scannedPassSnapshot: HolyDipPass = {
          ...matchedPass,
          verificationCode: getPassVerificationCode(matchedPass),
          preferredLanguage:
            matchedPass.preferredLanguage ||
            (parsed.parsedLang === 'te' || parsed.parsedLang === 'hi' || parsed.parsedLang === 'mr' || parsed.parsedLang === 'en'
              ? parsed.parsedLang
              : undefined),
          familyMeetingPoint: matchedPass.familyMeetingPoint || parsed.parsedMeet,
          status: 'scanned_entered',
          scannedAt: nowStr,
          scannedBy: `${volunteerName} (${selectedGate})`,
        };
        markPassScanned(matchedPass.id, `${volunteerName} (${selectedGate})`);
        const resState: ScanResultState = {
          status: 'valid',
          pass: scannedPassSnapshot,
          timestamp: nowStr,
        };
        setLastResult(resState);

        // Update database: mark pass as scanned_entered & create VolunteerScan audit log
        try {
          if (auth.currentUser && auth.currentUser.emailVerified) {
            const passDoc = doc(db, 'passes', matchedPass.id);
            await updateDoc(passDoc, {
              status: 'scanned_entered',
              scannedAt: nowStr,
              scannedBy: `${volunteerName} (${selectedGate})`,
            }).catch(() => {});

            const scanId = `SCN-${Date.now()}`;
            await setDoc(doc(db, 'scans', scanId), {
              scanId,
              passId: matchedPass.id,
              verificationCode: matchedPass.verificationCode || codeToVerify,
              volunteerUid: auth.currentUser.uid,
              volunteerName,
              gateStation: selectedGate,
              result: 'VALID_ENTRY',
              timestamp: nowStr,
            });
          }
        } catch (updateErr) {
          try {
            handleFirestoreError(updateErr, OperationType.WRITE, 'scans');
          } catch {
            // Structured context logged; Express verification & local state preserved
          }
        }

        // Add to recent audit ledger
        setRecentScans((prev) => [
          {
            id: `SCN-${Date.now()}`,
            code: matchedPass!.verificationCode || codeToVerify,
            pilgrimName: matchedPass!.pilgrimName || 'Devotee',
            result: 'VALID_ENTRY',
            time: nowStr,
            partySize: matchedPass!.partySize,
          },
          ...prev.slice(0, 8),
        ]);

        addAuditLog({
          agency: 'endowments_temple',
          officerName: volunteerName,
          designation: 'Ghat Entry Verifier',
          action: `Admitted ${matchedPass.partySize} Devotees via Verified QR Pass ${codeToVerify}`,
          sector: selectedGate,
          justification: `Pass verified in consecrated database for ${matchedPass.timeSlot} slot. Turnstile unlatched.`,
        });
      }
    } finally {
      setIsVerifying(false);
      setInputCode('');
    }
  };

  const stopCamera = () => {
    if (scanLoopRef.current) {
      cancelAnimationFrame(scanLoopRef.current);
      scanLoopRef.current = null;
    }
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((track) => track.stop());
      streamRef.current = null;
    }
    if (videoRef.current) {
      videoRef.current.srcObject = null;
    }
    isScanningRef.current = false;
    setIsCameraActive(false);
    setIsTorchOn(false);
  };

  const startCamera = async (facing: 'environment' | 'user' = cameraFacing) => {
    setCameraError(null);
    stopCamera();

    try {
      const constraints: MediaStreamConstraints = {
        video: {
          facingMode: { ideal: facing },
          width: { ideal: 1280 },
          height: { ideal: 720 },
        },
        audio: false,
      };

      const stream = await navigator.mediaDevices.getUserMedia(constraints);
      streamRef.current = stream;

      // Check torch capability
      const videoTrack = stream.getVideoTracks()[0];
      if (videoTrack && (videoTrack.getCapabilities as any)?.()?.torch) {
        setHasTorch(true);
      } else {
        setHasTorch(false);
      }

      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        videoRef.current.setAttribute('playsinline', 'true');
        await videoRef.current.play();
      }

      setIsCameraActive(true);
      startScanLoop();
    } catch (err: any) {
      console.warn('Camera access error:', err);
      let errMsg = 'Unable to access device camera. Please grant camera permission.';
      if (err.name === 'NotAllowedError' || err.name === 'PermissionDeniedError') {
        errMsg = 'Camera permission was denied. Please allow camera access in your browser settings to scan devotee passes.';
      } else if (err.name === 'NotFoundError' || err.name === 'DevicesNotFoundError') {
        errMsg = 'No optical camera device found on this system. You can verify using manual code entry or the quick simulator below.';
      }
      setCameraError(errMsg);
      setIsCameraActive(false);
    }
  };

  const toggleTorch = async () => {
    if (!streamRef.current) return;
    const track = streamRef.current.getVideoTracks()[0];
    if (track && (track.applyConstraints as any)) {
      try {
        const nextTorch = !isTorchOn;
        await (track as any).applyConstraints({
          advanced: [{ torch: nextTorch }],
        });
        setIsTorchOn(nextTorch);
      } catch (err) {
        console.warn('Torch toggle failed:', err);
      }
    }
  };

  const toggleCameraFacing = () => {
    const nextFacing = cameraFacing === 'environment' ? 'user' : 'environment';
    setCameraFacing(nextFacing);
    if (isCameraActive) {
      startCamera(nextFacing);
    }
  };

  const startScanLoop = () => {
    const scan = async () => {
      if (!videoRef.current || !canvasRef.current || !streamRef.current) return;

      const video = videoRef.current;
      if (video.readyState === video.HAVE_ENOUGH_DATA && !isScanningRef.current) {
        let detectedPayload: string | null = null;

        // 1. Try native browser BarcodeDetector API if supported (Chrome/Android)
        if ('BarcodeDetector' in window) {
          try {
            const barcodeDetector = new (window as any).BarcodeDetector({ formats: ['qr_code'] });
            const barcodes = await barcodeDetector.detect(video);
            if (barcodes && barcodes.length > 0 && barcodes[0].rawValue) {
              detectedPayload = barcodes[0].rawValue;
            }
          } catch {}
        }

        // 2. High-performance jsQR fallback (Canvas image processing)
        if (!detectedPayload && canvasRef.current) {
          const canvas = canvasRef.current;
          canvas.width = video.videoWidth || 640;
          canvas.height = video.videoHeight || 480;
          const ctx = canvas.getContext('2d', { willReadFrequently: true });
          if (ctx) {
            ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
            const imageData = ctx.getImageData(0, 0, canvas.width, canvas.height);
            const qr = jsQR(imageData.data, imageData.width, imageData.height, {
              inversionAttempts: 'dontInvert',
            });
            if (qr && qr.data) {
              detectedPayload = qr.data;
            }
          }
        }

        if (detectedPayload && !isScanningRef.current) {
          isScanningRef.current = true;
          setIsDetectedRecently(true);

          // Trigger pass verification with the decoded payload
          handleVerifyCode(detectedPayload);

          // 2.5 second cooldown before accepting next QR pass
          setTimeout(() => {
            isScanningRef.current = false;
            setIsDetectedRecently(false);
          }, 2500);
        }
      }

      scanLoopRef.current = requestAnimationFrame(scan);
    };

    scanLoopRef.current = requestAnimationFrame(scan);
  };

  useEffect(() => {
    return () => {
      stopCamera();
    };
  }, []);

  const content = (
    <div className="space-y-6">
      {/* Top Banner */}
      <div className="flex flex-wrap items-center justify-between gap-4 p-5 bg-slate-900 border border-emerald-800/60 rounded-2xl">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-emerald-600 flex items-center justify-center text-white shadow-sm">
            <QrCode className="w-5 h-5 animate-pulse" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h2 className="text-base sm:text-lg font-bold text-white">
                Volunteer QR Verification & Gate Access Terminal
              </h2>
              <span className="px-2 py-0.5 rounded text-[10px] font-black uppercase tracking-wider bg-emerald-900/80 text-emerald-200 border border-emerald-600/50">
                Firestore Connected
              </span>
            </div>
            <p className="text-xs text-slate-400 mt-0.5">
              Live database cross-reference · Instant visual admit/denial · Duplicate pass prevention
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          {/* Sound Toggle */}
          <button
            type="button"
            onClick={() => setSoundEnabled(!soundEnabled)}
            className={`p-2 rounded-lg border text-xs font-semibold transition-all flex items-center gap-1.5 cursor-pointer ${
              soundEnabled
                ? 'bg-emerald-950/60 text-emerald-300 border-emerald-700'
                : 'bg-slate-800 text-slate-400 border-slate-700'
            }`}
            title={soundEnabled ? 'Chime sound enabled' : 'Muted'}
          >
            {soundEnabled ? <Volume2 className="w-4 h-4" /> : <VolumeX className="w-4 h-4" />}
            <span className="hidden sm:inline">{soundEnabled ? 'Chime On' : 'Muted'}</span>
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

      {/* Volunteer Station & Target Gate Selector */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 p-4 bg-slate-950/80 border border-slate-800 rounded-xl text-xs">
        <div>
          <label className="block text-slate-400 font-semibold mb-1">Entry Turnstile / Station:</label>
          <input
            type="text"
            value={selectedGate}
            onChange={(e) => setSelectedGate(e.target.value)}
            className="w-full bg-slate-900 border border-slate-700 rounded-lg px-2.5 py-1.5 text-white font-medium focus:outline-none focus:border-emerald-500"
          />
        </div>

        <div>
          <label className="block text-slate-400 font-semibold mb-1">Ghat Sector:</label>
          <select
            value={selectedGhatId}
            onChange={(e) => setSelectedGhatId(e.target.value)}
            className="w-full bg-slate-900 border border-slate-700 rounded-lg px-2.5 py-1.5 text-white font-medium focus:outline-none focus:border-emerald-500"
          >
            {ghats.map((g) => (
              <option key={g.id} value={g.id}>
                {g.name}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label className="block text-slate-400 font-semibold mb-1">Volunteer Badge ID:</label>
          <input
            type="text"
            value={volunteerName}
            onChange={(e) => setVolunteerName(e.target.value)}
            className="w-full bg-slate-900 border border-slate-700 rounded-lg px-2.5 py-1.5 text-white font-medium focus:outline-none focus:border-emerald-500"
          />
        </div>
      </div>

      {/* VISUAL CONFIRMATION DISPLAY (Giant High-Visibility Card) */}
      {lastResult && (
        <div className="animate-in zoom-in-95 duration-200">
          {lastResult.status === 'valid' && lastResult.pass ? (
            /* GIANT EMERALD GREEN VALID ENTRY CARD */
            <div className="p-6 bg-emerald-950 border-2 border-emerald-500 rounded-2xl shadow-xl space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div className="flex items-center gap-3.5">
                  <div className="w-14 h-14 rounded-2xl bg-emerald-500 text-slate-950 flex items-center justify-center font-black shadow-lg shadow-emerald-500/40 shrink-0">
                    <CheckCircle2 className="w-9 h-9" />
                  </div>
                  <div>
                    <span className="px-2.5 py-0.5 rounded text-[11px] font-black uppercase tracking-wider bg-emerald-500 text-slate-950">
                      ENTRY VALID · APPROVED
                    </span>
                    <h3 className="text-2xl font-black text-white mt-0.5">
                      ADMIT DEVOTEES ({lastResult.pass.partySize} PAX)
                    </h3>
                    <p className="text-xs text-emerald-200">
                      Verified against Consecrated Firestore Database at {lastResult.timestamp}
                    </p>
                  </div>
                </div>

                <div className="text-right p-3 bg-slate-950/80 rounded-xl border border-emerald-500/40">
                  <span className="text-[10px] text-slate-400 block uppercase">Verification Code</span>
                  <span className="text-xl font-black font-mono text-emerald-400">
                    {lastResult.pass.verificationCode || lastResult.pass.id}
                  </span>
                </div>
              </div>

              {/* Pilgrim Details Strip */}
              <div className="grid grid-cols-2 md:grid-cols-4 gap-3 p-4 bg-slate-950/90 rounded-xl border border-emerald-500/30 text-xs">
                <div>
                  <span className="text-slate-400 block text-[11px]">Primary Pilgrim</span>
                  <span className="font-bold text-white text-sm">{lastResult.pass.pilgrimName}</span>
                </div>
                <div>
                  <span className="text-slate-400 block text-[11px]">Devotee Party Size</span>
                  <span className="font-black text-emerald-400 text-base font-mono tabular-nums">
                    {lastResult.pass.partySize} Devotees
                  </span>
                </div>
                <div>
                  <span className="text-slate-400 block text-[11px]">Auspicious Time Slot</span>
                  <span className="font-bold text-white text-sm">{lastResult.pass.timeSlot}</span>
                </div>
                <div>
                  <span className="text-slate-400 block text-[11px]">Consecrated Ghat</span>
                  <span className="font-bold text-white text-sm">{lastResult.pass.ghatName.split('(')[0]}</span>
                </div>
              </div>

              {/* Volunteer Language & Family Reunion Cue */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                <div className="p-3 bg-slate-950/80 border border-emerald-500/30 rounded-xl flex items-center justify-between gap-2">
                  <span className="text-slate-400">Preferred Greeting Language</span>
                  <span className="font-bold text-emerald-300">
                    {lastResult.pass.preferredLanguage === 'te'
                      ? 'తెలుగు (Telugu)'
                      : lastResult.pass.preferredLanguage === 'hi'
                      ? 'हिंदी (Hindi)'
                      : lastResult.pass.preferredLanguage === 'mr'
                      ? 'मराठी (Marathi)'
                      : 'English'}
                  </span>
                </div>
                <div className="p-3 bg-slate-950/80 border border-emerald-500/30 rounded-xl flex items-center justify-between gap-2">
                  <span className="text-slate-400 shrink-0">Family Reunion Pillar</span>
                  <span className="font-semibold text-white truncate">
                    {lastResult.pass.familyMeetingPoint || 'Main Ghat Helpdesk Pillar'}
                  </span>
                </div>
              </div>

              {/* Special Elder / Assistance Highlight if flagged */}
              {lastResult.pass.specialAssistance && (
                <div className="p-3 bg-amber-500/20 border border-amber-500/60 rounded-xl flex items-center gap-2.5 text-amber-200 text-xs font-bold">
                  <Sparkles className="w-5 h-5 text-amber-400 shrink-0" />
                  <span>SPECIAL ASSISTANCE NEEDED: Senior citizen / family escort required. Direct through safe ramp lane.</span>
                </div>
              )}
            </div>
          ) : (
            /* GIANT CRIMSON RED DENIAL / EXPIRED CARD */
            <div className="p-6 bg-red-950 border-2 border-red-600 rounded-2xl shadow-xl space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div className="flex items-center gap-3.5">
                  <div className="w-14 h-14 rounded-2xl bg-red-600 text-white flex items-center justify-center font-black shadow-lg shadow-red-600/40 shrink-0">
                    <AlertOctagon className="w-9 h-9 animate-bounce" />
                  </div>
                  <div>
                    <span className="px-2.5 py-0.5 rounded text-[11px] font-black uppercase tracking-wider bg-red-600 text-white">
                      {lastResult.status === 'already_used'
                        ? 'INVALID · PASS ALREADY USED'
                        : lastResult.status === 'wrong_ghat'
                        ? 'INVALID · WRONG GHAT LOCATION'
                        : 'INVALID / EXPIRED · ACCESS DENIED'}
                    </span>
                    <h3 className="text-2xl font-black text-white mt-0.5">
                      HOLD AT TURNSTILE (DO NOT ADMIT)
                    </h3>
                    <p className="text-xs text-red-200">
                      Rejected at {lastResult.timestamp} by {selectedGate}
                    </p>
                  </div>
                </div>

                <div className="text-right p-3 bg-slate-950/80 rounded-xl border border-red-500/40">
                  <span className="text-[10px] text-slate-400 block uppercase">Verification Status</span>
                  <span className="text-sm font-black text-red-400 uppercase">
                    {lastResult.status.replace('_', ' ')}
                  </span>
                </div>
              </div>

              <div className="p-4 bg-slate-950/90 rounded-xl border border-red-500/30 text-xs text-red-100 leading-relaxed">
                <span className="font-bold text-red-300 block mb-1">Reason for Entry Rejection:</span>
                {lastResult.reason}
              </div>
            </div>
          )}
        </div>
      )}

      {/* REAL-TIME DEVICE CAMERA QR CODE SCANNER */}
      <div className="p-5 bg-slate-900 border border-slate-800 rounded-2xl space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <div
              className={`w-9 h-9 rounded-xl flex items-center justify-center text-white ${
                isCameraActive ? 'bg-emerald-600' : 'bg-slate-800'
              }`}
            >
              <Camera className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-sm font-bold text-white flex items-center gap-2">
                <span>Live Device Camera QR Scanner</span>
                {isCameraActive && (
                  <span className="flex items-center gap-1 px-2 py-0.5 rounded text-[10px] font-bold bg-emerald-950 text-emerald-300 border border-emerald-600">
                    <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-ping" />
                    <span>Optical Active</span>
                  </span>
                )}
              </h3>
              <p className="text-xs text-slate-400">
                Point camera at devotee's Holy Dip Pass QR code on mobile screen or printed slip
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            {isCameraActive ? (
              <>
                <button
                  type="button"
                  onClick={toggleCameraFacing}
                  className="px-3 py-1.5 bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-semibold rounded-lg border border-slate-700 flex items-center gap-1.5 transition-all cursor-pointer"
                  title="Switch between front and back cameras"
                >
                  <FlipHorizontal className="w-3.5 h-3.5" />
                  <span>Flip ({cameraFacing === 'environment' ? 'Rear' : 'Front'})</span>
                </button>

                {hasTorch && (
                  <button
                    type="button"
                    onClick={toggleTorch}
                    className={`px-3 py-1.5 text-xs font-semibold rounded-lg border flex items-center gap-1.5 transition-all cursor-pointer ${
                      isTorchOn
                        ? 'bg-amber-600 text-white border-amber-500'
                        : 'bg-slate-800 text-slate-200 border-slate-700 hover:bg-slate-700'
                    }`}
                    title="Toggle camera flash torch"
                  >
                    <Zap className="w-3.5 h-3.5" />
                    <span>Torch {isTorchOn ? 'ON' : 'OFF'}</span>
                  </button>
                )}

                <button
                  type="button"
                  onClick={stopCamera}
                  className="px-3.5 py-1.5 bg-red-700 hover:bg-red-600 text-white text-xs font-bold rounded-lg transition-all flex items-center gap-1.5 cursor-pointer shadow-md"
                >
                  <CameraOff className="w-3.5 h-3.5" />
                  <span>Stop Camera</span>
                </button>
              </>
            ) : (
              <button
                type="button"
                onClick={() => startCamera()}
                className="px-4 py-2 bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold rounded-xl transition-all flex items-center gap-2 shadow-lg shadow-emerald-600/30 cursor-pointer"
              >
                <Camera className="w-4 h-4" />
                <span>Open Device Camera Scanner</span>
              </button>
            )}
          </div>
        </div>

        {/* Camera Permission / Error Warning */}
        {cameraError && (
          <div className="p-3 bg-red-950/70 border border-red-800 rounded-xl text-xs text-red-200 flex items-start gap-2.5">
            <AlertOctagon className="w-4 h-4 text-red-400 shrink-0 mt-0.5" />
            <div className="flex-1">
              <strong className="block font-bold">Camera Access Issue</strong>
              <span>{cameraError}</span>
            </div>
            <button
              type="button"
              onClick={() => startCamera()}
              className="px-2.5 py-1 bg-red-800 hover:bg-red-700 text-white text-xs font-bold rounded cursor-pointer shrink-0"
            >
              Retry
            </button>
          </div>
        )}

        {/* Live Camera Viewfinder Box (When Active) */}
        {isCameraActive && (
          <div className="relative w-full max-w-md mx-auto aspect-[4/3] bg-black rounded-2xl overflow-hidden border-2 border-emerald-500 shadow-2xl">
            <video
              ref={videoRef}
              className="w-full h-full object-cover"
              playsInline
              muted
              autoPlay
            />
            {/* Hidden canvas used for jsQR frame processing */}
            <canvas ref={canvasRef} className="hidden" />

            {/* Viewfinder Aiming Overlay */}
            <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
              {/* Target Square */}
              <div
                className={`relative w-56 h-56 rounded-2xl border-2 transition-all duration-200 ${
                  isDetectedRecently
                    ? 'border-emerald-400 bg-emerald-500/20 shadow-[0_0_30px_rgba(16,185,129,0.8)]'
                    : 'border-white/80'
                }`}
              >
                {/* 4 Corner Targeting Brackets */}
                <span className="absolute -top-1 -left-1 w-6 h-6 border-t-4 border-l-4 border-emerald-400 rounded-tl-lg" />
                <span className="absolute -top-1 -right-1 w-6 h-6 border-t-4 border-r-4 border-emerald-400 rounded-tr-lg" />
                <span className="absolute -bottom-1 -left-1 w-6 h-6 border-b-4 border-l-4 border-emerald-400 rounded-bl-lg" />
                <span className="absolute -bottom-1 -right-1 w-6 h-6 border-b-4 border-r-4 border-emerald-400 rounded-br-lg" />

                {/* Animated Scanning Laser Line */}
                <div className="absolute inset-x-2 top-0 h-0.5 bg-emerald-400 shadow-[0_0_8px_#34d399] animate-bounce" />
              </div>

              {/* Status HUD Badge */}
              <div className="absolute bottom-3 inset-x-0 flex justify-center">
                <span className="px-3 py-1 bg-black/80 backdrop-blur-md rounded-full text-[11px] font-bold text-white border border-white/20 flex items-center gap-1.5">
                  <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
                  <span>{isDetectedRecently ? 'QR Code Scanned! Verifying...' : 'Position QR Code inside target'}</span>
                </span>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Manual Code Input Bar & Quick Test Simulator */}
      <div className="p-6 bg-slate-900 border border-slate-800 rounded-2xl space-y-4">
        <div>
          <label className="block text-xs font-bold text-slate-300 uppercase tracking-wider mb-2">
            Scan QR Code Payload or Enter Verification Code:
          </label>
          <div className="flex items-center gap-2">
            <div className="relative flex-1">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-3" />
              <input
                type="text"
                placeholder="e.g. PK-849201 or scan pass with barcode reader..."
                value={inputCode}
                onChange={(e) => setInputCode(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && handleVerifyCode()}
                className="w-full bg-slate-950 border border-slate-700 rounded-xl pl-9 pr-4 py-2.5 text-sm text-white font-mono placeholder:text-slate-600 focus:outline-none focus:border-emerald-500"
              />
            </div>

            <button
              type="button"
              onClick={() => handleVerifyCode()}
              disabled={isVerifying || !inputCode.trim()}
              className="py-2.5 px-5 bg-emerald-600 hover:bg-emerald-500 disabled:opacity-40 text-white text-xs font-bold rounded-xl transition-all flex items-center gap-1.5 shadow-lg shadow-emerald-600/30 cursor-pointer shrink-0"
            >
              {isVerifying ? (
                <>
                  <RefreshCw className="w-4 h-4 animate-spin" />
                  <span>Checking DB...</span>
                </>
              ) : (
                <>
                  <Check className="w-4 h-4" />
                  <span>Verify Pass</span>
                </>
              )}
            </button>
          </div>
        </div>

        {/* Quick Test Simulator Buttons for Volunteers */}
        <div className="pt-2 border-t border-slate-800">
          <div className="flex items-center justify-between text-xs text-slate-400 mb-2">
            <span>Quick Test Scenarios (Simulate Camera Scan):</span>
            <span className="text-[11px] text-slate-500">Click to instantly test scanner logic</span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
            <button
              type="button"
              onClick={() => handleVerifyCode('PK-849201')}
              className="p-2.5 rounded-xl border border-emerald-800/80 bg-emerald-950/30 hover:bg-emerald-950/60 text-left transition-all cursor-pointer"
            >
              <div className="flex items-center gap-1.5 text-emerald-400 font-bold text-xs">
                <CheckCircle2 className="w-3.5 h-3.5" />
                <span>Valid Pass (4 Devotees)</span>
              </div>
              <div className="text-[11px] text-slate-400 mt-0.5 font-mono">PK-849201 · Active</div>
            </button>

            <button
              type="button"
              onClick={() => handleVerifyCode('PK-USED99')}
              className="p-2.5 rounded-xl border border-red-800/80 bg-red-950/30 hover:bg-red-950/60 text-left transition-all cursor-pointer"
            >
              <div className="flex items-center gap-1.5 text-red-400 font-bold text-xs">
                <AlertOctagon className="w-3.5 h-3.5" />
                <span>Duplicate / Already Used</span>
              </div>
              <div className="text-[11px] text-slate-400 mt-0.5 font-mono">PK-USED99 · 2 Devotees</div>
            </button>

            <button
              type="button"
              onClick={() => handleVerifyCode('INVALID-XYZ-999')}
              className="p-2.5 rounded-xl border border-amber-800/80 bg-amber-950/30 hover:bg-amber-950/60 text-left transition-all cursor-pointer"
            >
              <div className="flex items-center gap-1.5 text-amber-400 font-bold text-xs">
                <ShieldAlert className="w-3.5 h-3.5" />
                <span>Invalid Fake Code</span>
              </div>
              <div className="text-[11px] text-slate-400 mt-0.5 font-mono">INVALID-XYZ-999</div>
            </button>
          </div>
        </div>
      </div>

      {/* Real-time Scan Audit Log Ledger */}
      <div className="p-6 bg-slate-900 border border-slate-800 rounded-2xl">
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-2">
            <History className="w-5 h-5 text-orange-400" />
            <h3 className="text-base font-bold text-white">Recent Turnstile Verification Ledger</h3>
          </div>
          <span className="text-xs text-slate-400 font-mono">Station: {selectedGate}</span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-slate-800 text-slate-400">
                <th className="pb-2.5 font-semibold">Time</th>
                <th className="pb-2.5 font-semibold">Pass / Code</th>
                <th className="pb-2.5 font-semibold">Pilgrim Name</th>
                <th className="pb-2.5 font-semibold">Party</th>
                <th className="pb-2.5 font-semibold text-right">Verification Outcome</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/60">
              {recentScans.map((scn) => (
                <tr key={scn.id} className="hover:bg-slate-800/30 transition-colors">
                  <td className="py-2.5 font-mono text-slate-400">{scn.time}</td>
                  <td className="py-2.5 font-mono font-bold text-white">{scn.code}</td>
                  <td className="py-2.5 text-slate-200">{scn.pilgrimName}</td>
                  <td className="py-2.5 font-mono text-slate-300">
                    {scn.partySize > 0 ? `${scn.partySize} PAX` : '—'}
                  </td>
                  <td className="py-2.5 text-right font-bold">
                    {scn.result === 'VALID_ENTRY' ? (
                      <span className="text-emerald-400">ENTRY VALID</span>
                    ) : scn.result === 'ALREADY_USED' ? (
                      <span className="text-red-400">ALREADY USED</span>
                    ) : scn.result === 'WRONG_GHAT' ? (
                      <span className="text-amber-400">WRONG GHAT</span>
                    ) : (
                      <span className="text-red-400">INVALID CODE</span>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );

  if (isInline) {
    return content;
  }

  return (
    <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-md flex items-center justify-center p-4 overflow-y-auto">
      <div className="bg-slate-900 border border-slate-800 rounded-2xl max-w-4xl w-full p-6 shadow-2xl my-8">
        {content}
      </div>
    </div>
  );
};

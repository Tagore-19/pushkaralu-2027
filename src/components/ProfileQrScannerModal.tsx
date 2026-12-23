import React, { useState, useEffect, useRef } from 'react';
import jsQR from 'jsqr';
import QRCode from 'qrcode';
import {
  Camera,
  CameraOff,
  FlipHorizontal,
  Upload,
  QrCode,
  X,
  CheckCircle2,
  AlertTriangle,
  Tag,
  PhoneCall,
  UserPlus,
  ClipboardPaste,
  RefreshCw,
} from 'lucide-react';
import { usePushkar } from '../context/PushkarContext';
import {
  GHAT_KIOSK_SAMPLE_CODES,
  ParsedEmergencyContactsPayload,
  ParsedGhatQrResult,
  ParsedSankalpaTagPayload,
  parseGhatQrPayload,
} from '../lib/qrPayloadParser';
import { EmergencyContactEntry } from '../types';

export type QrScannerFocus = 'all' | 'sankalpa_tag' | 'emergency_contact';

interface ProfileQrScannerModalProps {
  isOpen: boolean;
  initialFocus?: QrScannerFocus;
  onClose: () => void;
  onPrimaryIceUpdated?: (primaryPhone: string) => void;
}

type InputTab = 'camera' | 'upload' | 'samples';

export const ProfileQrScannerModal: React.FC<ProfileQrScannerModalProps> = ({
  isOpen,
  initialFocus = 'all',
  onClose,
  onPrimaryIceUpdated,
}) => {
  const {
    ghats,
    createPilgrimTag,
    emergencyContacts,
    updateEmergencyContacts,
    sendLocalPushNotification,
  } = usePushkar();

  const [activeTab, setActiveTab] = useState<InputTab>('camera');
  const [isCameraActive, setIsCameraActive] = useState(false);
  const [cameraFacing, setCameraFacing] = useState<'environment' | 'user'>('environment');
  const [cameraError, setCameraError] = useState<string | null>(null);

  const [manualPayload, setManualPayload] = useState('');
  const [sampleQrImages, setSampleQrImages] = useState<Record<string, string>>({});
  const [parseResult, setParseResult] = useState<ParsedGhatQrResult | null>(null);

  // Import preferences after scanning
  const [alsoSaveTagIce, setAlsoSaveTagIce] = useState(true);
  const [iceSaveTarget, setIceSaveTarget] = useState<'primary' | 'secondary' | 'both'>('primary');
  const [importSuccess, setImportSuccess] = useState<{
    title: string;
    detail: string;
  } | null>(null);

  const videoRef = useRef<HTMLVideoElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const scanLoopRef = useRef<number | null>(null);
  const lockedRef = useRef(false);

  // Generate real scannable QR images for the sample kiosk cards
  useEffect(() => {
    if (!isOpen) return;
    GHAT_KIOSK_SAMPLE_CODES.forEach(async (item) => {
      try {
        const url = await QRCode.toDataURL(item.payload, {
          width: 140,
          margin: 1,
          color: { dark: '#0f172a', light: '#ffffff' },
        });
        setSampleQrImages((prev) => ({ ...prev, [item.id]: url }));
      } catch {}
    });
  }, [isOpen]);

  // Reset modal state on open/close
  useEffect(() => {
    if (!isOpen) {
      stopCamera();
      return;
    }
    setParseResult(null);
    setImportSuccess(null);
    setCameraError(null);
    setManualPayload('');
    lockedRef.current = false;
    setIceSaveTarget(initialFocus === 'emergency_contact' ? 'primary' : 'primary');
  }, [isOpen, initialFocus]);

  useEffect(() => {
    return () => stopCamera();
  }, []);

  const stopCamera = () => {
    if (scanLoopRef.current) {
      cancelAnimationFrame(scanLoopRef.current);
      scanLoopRef.current = null;
    }
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((t) => t.stop());
      streamRef.current = null;
    }
    if (videoRef.current) {
      videoRef.current.srcObject = null;
    }
    setIsCameraActive(false);
  };

  const handleDecodedPayload = (rawPayload: string) => {
    const parsed = parseGhatQrPayload(rawPayload, ghats);
    setParseResult(parsed);
    setImportSuccess(null);

    if (parsed.ok) {
      stopCamera();
      if (parsed.data.kind === 'emergency_contacts') {
        if (parsed.data.primary && parsed.data.secondary) {
          setIceSaveTarget('both');
        } else if (initialFocus === 'emergency_contact' && emergencyContacts.primary.phone) {
          setIceSaveTarget('secondary');
        } else {
          setIceSaveTarget('primary');
        }
      }
    }
  };

  const startCamera = async (facing: 'environment' | 'user' = cameraFacing) => {
    setCameraError(null);
    setParseResult(null);
    setImportSuccess(null);
    stopCamera();

    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      setCameraError(
        'Live camera access is unavailable in this browser context. Use "Upload QR Photo" or "Kiosk Slips" to scan.'
      );
      return;
    }

    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: {
          facingMode: { ideal: facing },
          width: { ideal: 1280 },
          height: { ideal: 720 },
        },
        audio: false,
      });

      streamRef.current = stream;
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        videoRef.current.setAttribute('playsinline', 'true');
        await videoRef.current.play();
      }
      lockedRef.current = false;
      setIsCameraActive(true);
      runCameraLoop();
    } catch (err: any) {
      let msg = 'Could not start camera. Check browser permissions or upload a photo of the printed QR slip.';
      if (err?.name === 'NotAllowedError' || err?.name === 'PermissionDeniedError') {
        msg = 'Camera permission denied. Allow camera access or switch to "Upload QR Photo" to scan a printed code.';
      } else if (err?.name === 'NotFoundError' || err?.name === 'DevicesNotFoundError') {
        msg = 'No camera detected on this device. Use "Upload QR Photo" or "Kiosk Slips" below.';
      }
      setCameraError(msg);
      setIsCameraActive(false);
    }
  };

  const runCameraLoop = () => {
    const scanFrame = async () => {
      if (!videoRef.current || !canvasRef.current || !streamRef.current) return;
      const video = videoRef.current;

      if (video.readyState === video.HAVE_ENOUGH_DATA && !lockedRef.current) {
        let detected: string | null = null;

        if ('BarcodeDetector' in window) {
          try {
            const detector = new (window as any).BarcodeDetector({ formats: ['qr_code'] });
            const barcodes = await detector.detect(video);
            if (barcodes?.[0]?.rawValue) {
              detected = barcodes[0].rawValue;
            }
          } catch {}
        }

        if (!detected && canvasRef.current) {
          const canvas = canvasRef.current;
          canvas.width = video.videoWidth || 640;
          canvas.height = video.videoHeight || 480;
          const ctx = canvas.getContext('2d', { willReadFrequently: true });
          if (ctx) {
            ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
            const imgData = ctx.getImageData(0, 0, canvas.width, canvas.height);
            const code = jsQR(imgData.data, imgData.width, imgData.height, {
              inversionAttempts: 'attemptBoth',
            });
            if (code?.data) {
              detected = code.data;
            }
          }
        }

        if (detected && !lockedRef.current) {
          lockedRef.current = true;
          handleDecodedPayload(detected);
          return;
        }
      }

      scanLoopRef.current = requestAnimationFrame(scanFrame);
    };

    scanLoopRef.current = requestAnimationFrame(scanFrame);
  };

  const handleFlipCamera = () => {
    const next = cameraFacing === 'environment' ? 'user' : 'environment';
    setCameraFacing(next);
    if (isCameraActive) {
      startCamera(next);
    }
  };

  const handleImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = () => {
      const img = new Image();
      img.onload = () => {
        const canvas = document.createElement('canvas');
        canvas.width = img.width;
        canvas.height = img.height;
        const ctx = canvas.getContext('2d');
        if (!ctx) return;
        ctx.drawImage(img, 0, 0);
        const imageData = ctx.getImageData(0, 0, canvas.width, canvas.height);
        const code = jsQR(imageData.data, imageData.width, imageData.height, {
          inversionAttempts: 'attemptBoth',
        });

        if (code?.data) {
          handleDecodedPayload(code.data);
        } else {
          setParseResult({
            ok: false,
            raw: '',
            error: 'No readable QR code was detected in that image. Try cropping closer to the printed QR square.',
          });
        }
      };
      img.src = String(reader.result);
    };
    reader.readAsDataURL(file);
    e.target.value = '';
  };

  const handleConfirmSankalpaImport = (data: ParsedSankalpaTagPayload) => {
    const created = createPilgrimTag({
      pilgrimName: data.pilgrimName,
      age: data.age,
      gender: data.gender,
      bloodGroup: data.bloodGroup,
      emergencyContactName: data.emergencyContactName,
      emergencyContactPhone: data.emergencyContactPhone,
      homeCityOrDistrict: data.homeCityOrDistrict,
      assignedGhatId: data.assignedGhatId,
      assignedGhatName: data.assignedGhatName,
      holyDipTimeSlot: data.holyDipTimeSlot,
      isVulnerable: data.isVulnerable,
      wristbandColor: data.wristbandColor,
      medicalNotes: data.medicalNotes,
    });

    if (alsoSaveTagIce && data.emergencyContactPhone) {
      const hasExistingPrimary = Boolean(emergencyContacts.primary.phone.trim());
      if (!hasExistingPrimary || iceSaveTarget === 'primary') {
        updateEmergencyContacts({
          ...emergencyContacts,
          primary: {
            name: data.emergencyContactName || data.pilgrimName,
            phone: data.emergencyContactPhone,
            relation: 'Family Member',
          },
        });
        onPrimaryIceUpdated?.(data.emergencyContactPhone);
      } else {
        updateEmergencyContacts({
          ...emergencyContacts,
          secondary: {
            name: data.emergencyContactName || data.pilgrimName,
            phone: data.emergencyContactPhone,
            relation: 'Family Member',
          },
        });
      }
    }

    setImportSuccess({
      title: `Sankalpa Tag Added (${created.tagId})`,
      detail: alsoSaveTagIce && data.emergencyContactPhone
        ? `${created.pilgrimName}'s safety badge and emergency contact (${data.emergencyContactPhone}) are now saved in your profile.`
        : `${created.pilgrimName}'s safety badge is now saved under Saved Sankalpa Tags.`,
    });
  };

  const handleConfirmContactsImport = (data: ParsedEmergencyContactsPayload) => {
    const incomingPrimary: EmergencyContactEntry | undefined = data.primary;
    const incomingSecondary: EmergencyContactEntry | undefined = data.secondary;

    let nextPrimary = { ...emergencyContacts.primary };
    let nextSecondary = { ...emergencyContacts.secondary };

    if (iceSaveTarget === 'both' && incomingPrimary && incomingSecondary) {
      nextPrimary = incomingPrimary;
      nextSecondary = incomingSecondary;
    } else if (iceSaveTarget === 'secondary') {
      const chosen = incomingPrimary || incomingSecondary;
      if (chosen) nextSecondary = chosen;
    } else {
      const chosen = incomingPrimary || incomingSecondary;
      if (chosen) nextPrimary = chosen;
    }

    updateEmergencyContacts({
      primary: nextPrimary,
      secondary: nextSecondary,
    });

    if (nextPrimary.phone) {
      onPrimaryIceUpdated?.(nextPrimary.phone);
    }

    sendLocalPushNotification(
      'Emergency Contacts Updated via QR Scan',
      `Saved ${nextPrimary.name} (${nextPrimary.phone}) for SOS auto-fill.`,
      'general'
    );

    setImportSuccess({
      title: 'Emergency Contacts Saved to Profile',
      detail:
        iceSaveTarget === 'both' && incomingSecondary
          ? `Both Primary (${nextPrimary.name}) and Secondary (${nextSecondary.name}) contacts are now pre-linked to SOS.`
          : iceSaveTarget === 'secondary'
          ? `Saved ${nextSecondary.name} (${nextSecondary.phone}) as your Secondary Emergency Contact.`
          : `Saved ${nextPrimary.name} (${nextPrimary.phone}) as your Primary Emergency Contact.`,
    });
  };

  const resetForNextScan = () => {
    setParseResult(null);
    setImportSuccess(null);
    setManualPayload('');
    lockedRef.current = false;
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto">
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl max-w-2xl w-full shadow-2xl overflow-hidden my-6">
        {/* Header */}
        <div className="px-6 py-4 bg-slate-50 dark:bg-slate-950 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-orange-600 text-white flex items-center justify-center shrink-0">
              <QrCode className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-base font-bold text-slate-900 dark:text-white">
                Ghat Entrance QR Code Scanner
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Scan printed Sankalpa wristbands or ICE contact slips provided at the ghat kiosk.
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => {
              stopCamera();
              onClose();
            }}
            aria-label="Close QR scanner"
            className="p-2 rounded-lg text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white hover:bg-slate-200 dark:hover:bg-slate-800 transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-6 space-y-5 max-h-[82vh] overflow-y-auto">
          {/* Import Complete Banner */}
          {importSuccess ? (
            <div className="p-5 rounded-xl bg-emerald-50 dark:bg-emerald-950/60 border border-emerald-300 dark:border-emerald-800 space-y-4">
              <div className="flex items-start gap-3">
                <CheckCircle2 className="w-6 h-6 text-emerald-700 dark:text-emerald-400 shrink-0 mt-0.5" />
                <div>
                  <h4 className="text-sm font-bold text-emerald-950 dark:text-emerald-200">
                    {importSuccess.title}
                  </h4>
                  <p className="text-xs text-emerald-800 dark:text-emerald-300 mt-1 leading-relaxed">
                    {importSuccess.detail}
                  </p>
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={resetForNextScan}
                  className="min-h-[40px] px-4 py-2 bg-white dark:bg-slate-900 border border-emerald-300 dark:border-emerald-700 text-emerald-900 dark:text-emerald-200 rounded-xl text-xs font-bold flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <RefreshCw className="w-3.5 h-3.5" />
                  <span>Scan Another Code</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    stopCamera();
                    onClose();
                  }}
                  className="min-h-[40px] px-5 py-2 bg-emerald-700 hover:bg-emerald-600 text-white rounded-xl text-xs font-bold whitespace-nowrap shrink-0 cursor-pointer"
                >
                  Done
                </button>
              </div>
            </div>
          ) : (
            <>
              {/* Scanner Input Mode Tabs */}
              <div className="grid grid-cols-3 gap-1.5 p-1 bg-slate-100 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl text-xs font-semibold">
                <button
                  type="button"
                  onClick={() => {
                    setActiveTab('camera');
                  }}
                  className={`min-h-[40px] px-3 py-2 rounded-lg flex items-center justify-center gap-1.5 whitespace-nowrap transition-colors cursor-pointer ${
                    activeTab === 'camera'
                      ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-white shadow-sm font-bold'
                      : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                  }`}
                >
                  <Camera className="w-4 h-4 shrink-0" />
                  <span>Live Camera</span>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    stopCamera();
                    setActiveTab('upload');
                  }}
                  className={`min-h-[40px] px-3 py-2 rounded-lg flex items-center justify-center gap-1.5 whitespace-nowrap transition-colors cursor-pointer ${
                    activeTab === 'upload'
                      ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-white shadow-sm font-bold'
                      : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                  }`}
                >
                  <Upload className="w-4 h-4 shrink-0" />
                  <span>Upload QR Photo</span>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    stopCamera();
                    setActiveTab('samples');
                  }}
                  className={`min-h-[40px] px-3 py-2 rounded-lg flex items-center justify-center gap-1.5 whitespace-nowrap transition-colors cursor-pointer ${
                    activeTab === 'samples'
                      ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-white shadow-sm font-bold'
                      : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                  }`}
                >
                  <ClipboardPaste className="w-4 h-4 shrink-0" />
                  <span>Kiosk Slips / Paste</span>
                </button>
              </div>

              {/* Tab 1: Live Device Camera */}
              {activeTab === 'camera' && (
                <div className="space-y-4">
                  <div className="p-4 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl space-y-3">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                        {isCameraActive
                          ? 'Point your camera at the printed QR square'
                          : 'Activate camera to scan printed wristband or slip'}
                      </span>

                      <div className="flex items-center gap-2">
                        {isCameraActive ? (
                          <>
                            <button
                              type="button"
                              onClick={handleFlipCamera}
                              className="min-h-[38px] px-3 py-1.5 bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded-lg text-xs font-semibold text-slate-800 dark:text-slate-200 flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer"
                            >
                              <FlipHorizontal className="w-3.5 h-3.5" />
                              <span>{cameraFacing === 'environment' ? 'Rear Cam' : 'Front Cam'}</span>
                            </button>
                            <button
                              type="button"
                              onClick={stopCamera}
                              className="min-h-[38px] px-3 py-1.5 bg-red-600 hover:bg-red-700 text-white rounded-lg text-xs font-bold flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer"
                            >
                              <CameraOff className="w-3.5 h-3.5" />
                              <span>Stop</span>
                            </button>
                          </>
                        ) : (
                          <button
                            type="button"
                            onClick={() => startCamera()}
                            className="min-h-[40px] px-4 py-2 bg-orange-600 hover:bg-orange-700 text-white rounded-xl text-xs font-bold flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer"
                          >
                            <Camera className="w-4 h-4" />
                            <span>Start Camera Scan</span>
                          </button>
                        )}
                      </div>
                    </div>

                    {cameraError && (
                      <div className="p-3 bg-amber-50 dark:bg-amber-950/60 border border-amber-300 dark:border-amber-800 rounded-lg text-xs text-amber-900 dark:text-amber-200 flex items-start gap-2">
                        <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5 text-amber-600 dark:text-amber-400" />
                        <span>{cameraError}</span>
                      </div>
                    )}

                    {isCameraActive ? (
                      <div className="relative w-full max-w-md mx-auto aspect-[4/3] bg-slate-950 rounded-xl overflow-hidden border border-slate-700">
                        <video
                          ref={videoRef}
                          className="w-full h-full object-cover"
                          playsInline
                          muted
                          autoPlay
                        />
                        <canvas ref={canvasRef} className="hidden" />
                        <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
                          <div className="relative w-48 h-48 rounded-xl border-2 border-white/75">
                            <span className="absolute -top-0.5 -left-0.5 w-5 h-5 border-t-4 border-l-4 border-orange-500 rounded-tl" />
                            <span className="absolute -top-0.5 -right-0.5 w-5 h-5 border-t-4 border-r-4 border-orange-500 rounded-tr" />
                            <span className="absolute -bottom-0.5 -left-0.5 w-5 h-5 border-b-4 border-l-4 border-orange-500 rounded-bl" />
                            <span className="absolute -bottom-0.5 -right-0.5 w-5 h-5 border-b-4 border-r-4 border-orange-500 rounded-br" />
                          </div>
                        </div>
                      </div>
                    ) : (
                      <div className="py-8 text-center border border-dashed border-slate-300 dark:border-slate-700 rounded-xl space-y-2">
                        <QrCode className="w-10 h-10 text-slate-400 mx-auto" />
                        <p className="text-xs text-slate-500 dark:text-slate-400 max-w-sm mx-auto">
                          Tap <strong>Start Camera Scan</strong> to read printed QR codes handed out at the ghat entrance, or switch tabs to upload a photo or test a kiosk slip.
                        </p>
                      </div>
                    )}
                  </div>
                </div>
              )}

              {/* Tab 2: Upload Photo of Printed QR */}
              {activeTab === 'upload' && (
                <div className="p-6 bg-slate-50 dark:bg-slate-950 border border-dashed border-slate-300 dark:border-slate-700 rounded-xl text-center space-y-3">
                  <Upload className="w-9 h-9 text-orange-600 dark:text-orange-400 mx-auto" />
                  <div>
                    <h4 className="text-sm font-bold text-slate-900 dark:text-white">
                      Upload Printed QR Code Photo
                    </h4>
                    <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 max-w-md mx-auto">
                      Select a photo or screenshot of your Ghat Entrance Sankalpa wristband or ICE contact card (PNG, JPG, WebP).
                    </p>
                  </div>
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept="image/*"
                    onChange={handleImageUpload}
                    className="hidden"
                  />
                  <button
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    className="min-h-[44px] px-5 py-2.5 bg-orange-600 hover:bg-orange-700 text-white rounded-xl text-xs font-bold inline-flex items-center gap-2 whitespace-nowrap cursor-pointer"
                  >
                    <Upload className="w-4 h-4" />
                    <span>Choose QR Image</span>
                  </button>
                </div>
              )}

              {/* Tab 3: Sample Ghat Kiosk Slips & Manual Paste */}
              {activeTab === 'samples' && (
                <div className="space-y-4">
                  <form
                    onSubmit={(e) => {
                      e.preventDefault();
                      if (manualPayload.trim()) {
                        handleDecodedPayload(manualPayload);
                      }
                    }}
                    className="flex flex-col sm:flex-row gap-2"
                  >
                    <input
                      type="text"
                      value={manualPayload}
                      onChange={(e) => setManualPayload(e.target.value)}
                      placeholder="Paste QR payload (TAG-PK27-... or ICE|PRIMARY_NAME:... or vCard)"
                      className="flex-1 px-3 py-2.5 bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded-xl text-xs font-mono text-slate-900 dark:text-white focus:outline-none focus:border-orange-500"
                    />
                    <button
                      type="submit"
                      disabled={!manualPayload.trim()}
                      className="min-h-[40px] px-4 py-2 bg-slate-900 hover:bg-slate-800 dark:bg-orange-600 dark:hover:bg-orange-700 disabled:opacity-40 text-white rounded-xl text-xs font-bold whitespace-nowrap shrink-0 cursor-pointer"
                    >
                      Decode Payload
                    </button>
                  </form>

                  <div className="space-y-2.5">
                    <div className="text-xs font-semibold text-slate-600 dark:text-slate-400">
                      Printable Ghat Entrance Kiosk QR Slips (Tap to Scan &amp; Preview):
                    </div>
                    <div className="grid grid-cols-1 gap-2.5">
                      {GHAT_KIOSK_SAMPLE_CODES.filter((sample) => {
                        if (initialFocus === 'emergency_contact') {
                          return sample.id === 'kiosk-ice-vcard' || sample.id === 'kiosk-elder-tag';
                        }
                        return true;
                      }).map((sample) => (
                        <div
                          key={sample.id}
                          className="p-3 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl flex items-center justify-between gap-3"
                        >
                          <div className="flex items-center gap-3 min-w-0">
                            <div className="p-1 bg-white border border-slate-200 rounded-lg shrink-0">
                              {sampleQrImages[sample.id] ? (
                                <img
                                  src={sampleQrImages[sample.id]}
                                  alt={`QR preview for ${sample.title}`}
                                  className="w-12 h-12 object-contain"
                                />
                              ) : (
                                <QrCode className="w-12 h-12 text-slate-800" />
                              )}
                            </div>
                            <div className="min-w-0">
                              <div className="text-[11px] font-semibold text-orange-700 dark:text-orange-400">
                                {sample.badge} · {sample.kioskLocation}
                              </div>
                              <div className="text-xs font-bold text-slate-900 dark:text-white truncate">
                                {sample.title}
                              </div>
                              <div className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
                                {sample.subtitle}
                              </div>
                            </div>
                          </div>

                          <button
                            type="button"
                            onClick={() => handleDecodedPayload(sample.payload)}
                            className="min-h-[38px] px-3 py-1.5 bg-orange-600 hover:bg-orange-700 text-white rounded-lg text-xs font-bold whitespace-nowrap shrink-0 cursor-pointer"
                          >
                            Scan Slip
                          </button>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              )}

              {/* Decoded Result Verification & Import Panel */}
              {parseResult && (
                <div className="pt-2 border-t border-slate-200 dark:border-slate-800">
                  {!parseResult.ok ? (
                    <div className="p-4 bg-red-50 dark:bg-red-950/60 border border-red-300 dark:border-red-800 rounded-xl flex items-start gap-2.5 text-xs text-red-800 dark:text-red-200">
                      <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
                      <div>
                        <div className="font-bold">Could Not Read Printed Code</div>
                        <p className="mt-0.5">{parseResult.error}</p>
                      </div>
                    </div>
                  ) : parseResult.data.kind === 'sankalpa_tag' ? (
                    <div className="p-4 bg-orange-50/60 dark:bg-slate-950 border border-orange-300 dark:border-orange-800 rounded-xl space-y-4">
                      <div className="flex items-start justify-between gap-3">
                        <div className="flex items-center gap-2.5">
                          <Tag className="w-5 h-5 text-orange-600 dark:text-orange-400 shrink-0" />
                          <div>
                            <div className="text-[11px] font-semibold text-orange-800 dark:text-orange-300">
                              Scanned Sankalpa Safety Tag
                              {parseResult.data.sourceTagId ? ` · ${parseResult.data.sourceTagId}` : ''}
                            </div>
                            <h4 className="text-sm font-bold text-slate-900 dark:text-white">
                              {parseResult.data.pilgrimName} ({parseResult.data.age} yrs · {parseResult.data.bloodGroup})
                            </h4>
                          </div>
                        </div>
                      </div>

                      <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5 text-xs text-slate-700 dark:text-slate-300">
                        <div>
                          <span className="text-[11px] text-slate-500 dark:text-slate-400 block">Assigned Ghat</span>
                          <span className="font-semibold">{parseResult.data.assignedGhatName}</span>
                        </div>
                        <div>
                          <span className="text-[11px] text-slate-500 dark:text-slate-400 block">Holy Dip Slot</span>
                          <span className="font-semibold font-mono tabular-nums">
                            {parseResult.data.holyDipTimeSlot}
                          </span>
                        </div>
                        <div>
                          <span className="text-[11px] text-slate-500 dark:text-slate-400 block">Printed ICE Phone</span>
                          <span className="font-semibold font-mono tabular-nums">
                            {parseResult.data.emergencyContactName} ({parseResult.data.emergencyContactPhone})
                          </span>
                        </div>
                      </div>

                      {parseResult.data.medicalNotes && (
                        <div className="text-xs text-amber-800 dark:text-amber-300">
                          <strong>Medical Note:</strong> {parseResult.data.medicalNotes}
                        </div>
                      )}

                      {parseResult.data.emergencyContactPhone && (
                        <label className="flex items-center gap-2 text-xs text-slate-800 dark:text-slate-200 cursor-pointer">
                          <input
                            type="checkbox"
                            checked={alsoSaveTagIce}
                            onChange={(e) => setAlsoSaveTagIce(e.target.checked)}
                            className="w-4 h-4 accent-orange-600"
                          />
                          <span>
                            Also save <strong>{parseResult.data.emergencyContactPhone}</strong> to Emergency Contacts (SOS Auto-Fill)
                          </span>
                        </label>
                      )}

                      <div className="flex flex-wrap items-center justify-end gap-2">
                        <button
                          type="button"
                          onClick={resetForNextScan}
                          className="min-h-[40px] px-4 py-2 bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-300 rounded-xl text-xs font-semibold cursor-pointer"
                        >
                          Rescan
                        </button>
                        <button
                          type="button"
                          onClick={() => handleConfirmSankalpaImport(parseResult.data as ParsedSankalpaTagPayload)}
                          className="min-h-[40px] px-5 py-2 bg-orange-600 hover:bg-orange-700 text-white rounded-xl text-xs font-bold flex items-center gap-1.5 whitespace-nowrap cursor-pointer"
                        >
                          <UserPlus className="w-4 h-4" />
                          <span>Add Sankalpa Tag to Profile</span>
                        </button>
                      </div>
                    </div>
                  ) : (
                    <div className="p-4 bg-emerald-50/60 dark:bg-slate-950 border border-emerald-300 dark:border-emerald-800 rounded-xl space-y-4">
                      <div className="flex items-center gap-2.5">
                        <PhoneCall className="w-5 h-5 text-emerald-700 dark:text-emerald-400 shrink-0" />
                        <div>
                          <div className="text-[11px] font-semibold text-emerald-800 dark:text-emerald-300">
                            {parseResult.data.sourceLabel}
                          </div>
                          <h4 className="text-sm font-bold text-slate-900 dark:text-white">
                            Emergency Contact(s) Ready to Import
                          </h4>
                        </div>
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                        {parseResult.data.primary && (
                          <div className="p-3 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg">
                            <div className="text-[11px] text-slate-500 dark:text-slate-400">
                              Contact 1 · {parseResult.data.primary.relation}
                            </div>
                            <div className="font-bold text-slate-900 dark:text-white mt-0.5">
                              {parseResult.data.primary.name}
                            </div>
                            <div className="font-mono tabular-nums text-emerald-700 dark:text-emerald-400">
                              {parseResult.data.primary.phone}
                            </div>
                          </div>
                        )}
                        {parseResult.data.secondary && (
                          <div className="p-3 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg">
                            <div className="text-[11px] text-slate-500 dark:text-slate-400">
                              Contact 2 · {parseResult.data.secondary.relation}
                            </div>
                            <div className="font-bold text-slate-900 dark:text-white mt-0.5">
                              {parseResult.data.secondary.name}
                            </div>
                            <div className="font-mono tabular-nums text-amber-700 dark:text-amber-400">
                              {parseResult.data.secondary.phone}
                            </div>
                          </div>
                        )}
                      </div>

                      <div className="space-y-1.5 text-xs">
                        <span className="font-semibold text-slate-700 dark:text-slate-300 block">
                          Save into Profile SOS Contacts as:
                        </span>
                        <div className="flex flex-wrap gap-2">
                          <button
                            type="button"
                            onClick={() => setIceSaveTarget('primary')}
                            className={`min-h-[36px] px-3 py-1.5 rounded-lg border text-xs font-semibold cursor-pointer ${
                              iceSaveTarget === 'primary'
                                ? 'bg-slate-900 text-white border-slate-900 dark:bg-emerald-700 dark:border-emerald-700'
                                : 'bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-300 border-slate-300 dark:border-slate-700'
                            }`}
                          >
                            Primary Contact
                          </button>
                          <button
                            type="button"
                            onClick={() => setIceSaveTarget('secondary')}
                            className={`min-h-[36px] px-3 py-1.5 rounded-lg border text-xs font-semibold cursor-pointer ${
                              iceSaveTarget === 'secondary'
                                ? 'bg-slate-900 text-white border-slate-900 dark:bg-amber-700 dark:border-amber-700'
                                : 'bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-300 border-slate-300 dark:border-slate-700'
                            }`}
                          >
                            Secondary Contact
                          </button>
                          {parseResult.data.primary && parseResult.data.secondary && (
                            <button
                              type="button"
                              onClick={() => setIceSaveTarget('both')}
                              className={`min-h-[36px] px-3 py-1.5 rounded-lg border text-xs font-semibold cursor-pointer ${
                                iceSaveTarget === 'both'
                                  ? 'bg-slate-900 text-white border-slate-900 dark:bg-emerald-700 dark:border-emerald-700'
                                  : 'bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-300 border-slate-300 dark:border-slate-700'
                              }`}
                            >
                              Both Primary &amp; Secondary
                            </button>
                          )}
                        </div>
                      </div>

                      <div className="flex flex-wrap items-center justify-end gap-2">
                        <button
                          type="button"
                          onClick={resetForNextScan}
                          className="min-h-[40px] px-4 py-2 bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-300 rounded-xl text-xs font-semibold cursor-pointer"
                        >
                          Rescan
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            handleConfirmContactsImport(parseResult.data as ParsedEmergencyContactsPayload)
                          }
                          className="min-h-[40px] px-5 py-2 bg-emerald-700 hover:bg-emerald-600 text-white rounded-xl text-xs font-bold flex items-center gap-1.5 whitespace-nowrap cursor-pointer"
                        >
                          <PhoneCall className="w-4 h-4" />
                          <span>Save to Emergency Contacts</span>
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  );
};

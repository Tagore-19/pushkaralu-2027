import React, { useEffect, useState } from 'react';
import QRCode from 'qrcode';
import { QrCode } from 'lucide-react';
import { HolyDipPass } from '../types';
import { buildPassQrPayload, getPassVerificationCode } from '../lib/passQrUtils';

interface PassQrCodeCanvasProps {
  pass: HolyDipPass;
  event: 'godavari' | 'kumbh';
  size?: number;
  className?: string;
}

export const PassQrCodeCanvas: React.FC<PassQrCodeCanvasProps> = ({
  pass,
  event,
  size = 128,
  className = '',
}) => {
  const [dataUrl, setDataUrl] = useState<string | null>(null);
  const verificationCode = getPassVerificationCode(pass);
  const payload = buildPassQrPayload(pass, event);

  useEffect(() => {
    let active = true;
    const renderResolution = Math.max(240, size * 2);

    QRCode.toDataURL(payload, {
      width: renderResolution,
      margin: 2,
      errorCorrectionLevel: 'M',
      color: {
        dark: '#0f172a',
        light: '#ffffff',
      },
    })
      .then((url) => {
        if (active) setDataUrl(url);
      })
      .catch((err) => {
        console.error('Failed to generate pass QR matrix:', err);
      });

    return () => {
      active = false;
    };
  }, [payload, size]);

  if (!dataUrl) {
    return (
      <div
        style={{ width: size, height: size }}
        className={`bg-white rounded-lg border border-slate-300 flex items-center justify-center text-slate-400 ${className}`}
        aria-label={`Generating QR code for pass ${verificationCode}`}
      >
        <QrCode className="w-8 h-8 animate-pulse" />
      </div>
    );
  }

  return (
    <img
      src={dataUrl}
      width={size}
      height={size}
      alt={`Scannable Holy Dip QR code for ${pass.pilgrimName} (${verificationCode})`}
      className={`block bg-white rounded-lg border border-slate-200 select-none ${className}`}
      style={{ width: size, height: size }}
    />
  );
};

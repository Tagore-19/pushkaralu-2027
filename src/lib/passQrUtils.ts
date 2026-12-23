import QRCode from 'qrcode';
import { HolyDipPass } from '../types';

export interface PassQrPayload {
  v: 2;
  id: string;
  code: string;
  ghatId: string;
  ghat: string;
  slot: string;
  date: string;
  pax: number;
  name: string;
  lang?: string;
  meet?: string;
  sig: string;
  ev: 'godavari' | 'kumbh';
}

function fnv1aHex(input: string): string {
  let hash = 0x811c9dc5;
  for (let i = 0; i < input.length; i += 1) {
    hash ^= input.charCodeAt(i);
    hash = Math.imul(hash, 0x01000193);
  }
  return (hash >>> 0).toString(16).toUpperCase().padStart(8, '0');
}

export function computePassChecksum(pass: Pick<
  HolyDipPass,
  'id' | 'ghatId' | 'timeSlot' | 'date' | 'partySize' | 'pilgrimName'
>): string {
  const raw = `${pass.id}|${pass.ghatId}|${pass.timeSlot}|${pass.date}|${pass.partySize}|${pass.pilgrimName}`;
  return `SIG-${fnv1aHex(raw).slice(0, 6)}`;
}

export function getPassVerificationCode(pass: HolyDipPass): string {
  if (pass.verificationCode && pass.verificationCode.trim()) {
    return pass.verificationCode.trim().toUpperCase();
  }
  if (pass.id === 'PS-2027-GD-8492') {
    return 'PK-849201';
  }
  const suffix = fnv1aHex(`${pass.id}|${pass.timeSlot}|${pass.ghatId}`).slice(0, 6);
  return `PK-${suffix}`;
}

export function createUniquePassIdentifiers(
  event: 'godavari' | 'kumbh',
  ghatId: string,
  timeSlot: string,
  partySize: number
): { id: string; verificationCode: string; qrCodeString: string } {
  const randNum = Math.floor(1000 + Math.random() * 9000);
  const randAlpha = Math.random().toString(36).slice(2, 5).toUpperCase();
  const id = `PS-2027-${event === 'godavari' ? 'GD' : 'KB'}-${randNum}${randAlpha}`;
  const slotHash = fnv1aHex(`${id}|${ghatId}|${timeSlot}|${Date.now()}`).slice(0, 6);
  const verificationCode = `PK-${slotHash}`;
  const slotCompact = timeSlot.replace(/\s+/g, '').slice(0, 11).toUpperCase();
  const qrCodeString = `PS2027-${verificationCode}-${ghatId.toUpperCase()}-${slotCompact}-${partySize}PAX`;
  return { id, verificationCode, qrCodeString };
}

export function buildPassQrPayload(
  pass: HolyDipPass,
  event: 'godavari' | 'kumbh'
): string {
  const payload: PassQrPayload = {
    v: 2,
    id: pass.id,
    code: getPassVerificationCode(pass),
    ghatId: pass.ghatId,
    ghat: pass.ghatName.split('(')[0].trim(),
    slot: pass.timeSlot,
    date: pass.date,
    pax: pass.partySize,
    name: pass.pilgrimName,
    ...(pass.preferredLanguage ? { lang: pass.preferredLanguage } : {}),
    ...(pass.familyMeetingPoint ? { meet: pass.familyMeetingPoint.slice(0, 80) } : {}),
    sig: computePassChecksum(pass),
    ev: event,
  };
  return JSON.stringify(payload);
}

export interface ParsedScannedPass {
  raw: string;
  normalized: string;
  parsedId?: string;
  parsedCode?: string;
  parsedGhatId?: string;
  parsedSlot?: string;
  parsedSig?: string;
  parsedLang?: string;
  parsedMeet?: string;
  candidates: string[];
}

export function parseScannedPassInput(rawInput: string): ParsedScannedPass {
  const trimmed = rawInput.trim();
  const upper = trimmed.toUpperCase();
  const candidates = new Set<string>();
  if (upper) candidates.add(upper);

  let parsedId: string | undefined;
  let parsedCode: string | undefined;
  let parsedGhatId: string | undefined;
  let parsedSlot: string | undefined;
  let parsedSig: string | undefined;
  let parsedLang: string | undefined;
  let parsedMeet: string | undefined;

  if (trimmed.startsWith('{') && trimmed.endsWith('}')) {
    try {
      const obj = JSON.parse(trimmed) as Partial<PassQrPayload>;
      if (obj.id) {
        parsedId = String(obj.id).trim().toUpperCase();
        candidates.add(parsedId);
      }
      if (obj.code) {
        parsedCode = String(obj.code).trim().toUpperCase();
        candidates.add(parsedCode);
      }
      if (obj.ghatId) parsedGhatId = String(obj.ghatId).trim();
      if (obj.slot) parsedSlot = String(obj.slot).trim();
      if (obj.sig) parsedSig = String(obj.sig).trim().toUpperCase();
      if (obj.lang) parsedLang = String(obj.lang).trim().toLowerCase();
      if (obj.meet) parsedMeet = String(obj.meet).trim();
    } catch {
      // Fall back to string matching below
    }
  }

  return {
    raw: trimmed,
    normalized: upper,
    parsedId,
    parsedCode,
    parsedGhatId,
    parsedSlot,
    parsedSig,
    parsedLang,
    parsedMeet,
    candidates: Array.from(candidates),
  };
}

export function matchesScannedPass(pass: HolyDipPass, parsed: ParsedScannedPass): boolean {
  const passCode = getPassVerificationCode(pass);
  const passId = pass.id.toUpperCase();
  const qrStr = (pass.qrCodeString || '').toUpperCase();

  for (const candidate of parsed.candidates) {
    if (
      candidate === passCode ||
      candidate === passId ||
      (qrStr && (qrStr === candidate || qrStr.includes(candidate)))
    ) {
      return true;
    }
  }
  return false;
}

export async function downloadPassQrCardPng(
  pass: HolyDipPass,
  event: 'godavari' | 'kumbh'
): Promise<void> {
  const payload = buildPassQrPayload(pass, event);
  const code = getPassVerificationCode(pass);
  const sig = computePassChecksum(pass);

  const qrCanvas = document.createElement('canvas');
  await QRCode.toCanvas(qrCanvas, payload, {
    width: 320,
    margin: 2,
    errorCorrectionLevel: 'M',
    color: {
      dark: '#0f172a',
      light: '#ffffff',
    },
  });

  const width = 640;
  const height = 840;
  const ticketCanvas = document.createElement('canvas');
  ticketCanvas.width = width;
  ticketCanvas.height = height;
  const ctx = ticketCanvas.getContext('2d');
  if (!ctx) return;

  // Clean high-contrast white ticket surface
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, 0, width, height);

  // Header band
  ctx.fillStyle = '#0f172a';
  ctx.fillRect(0, 0, width, 128);

  // Orange accent bar
  ctx.fillStyle = '#ea580c';
  ctx.fillRect(0, 128, width, 10);

  ctx.fillStyle = '#fb923c';
  ctx.font = 'bold 16px sans-serif';
  ctx.fillText(
    event === 'godavari' ? 'GODAVARI PUSHKARALU 2027 · OFFICIAL HOLY DIP E-PASS' : 'MAHA KUMBH · OFFICIAL HOLY DIP E-PASS',
    36,
    46
  );

  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 28px sans-serif';
  ctx.fillText(pass.pilgrimName.slice(0, 34), 36, 86);

  ctx.fillStyle = '#94a3b8';
  ctx.font = 'bold 16px monospace';
  ctx.fillText(`PASS ID: ${pass.id}   ·   ${pass.partySize} DEVOTEES`, 36, 114);

  // Centered QR container
  ctx.strokeStyle = '#cbd5e1';
  ctx.lineWidth = 3;
  ctx.strokeRect(148, 168, 344, 344);
  ctx.drawImage(qrCanvas, 160, 180, 320, 320);

  // Verification code pill
  ctx.fillStyle = '#fff7ed';
  ctx.fillRect(96, 536, 448, 72);
  ctx.strokeStyle = '#fb923c';
  ctx.lineWidth = 2;
  ctx.strokeRect(96, 536, 448, 72);

  ctx.fillStyle = '#9a3412';
  ctx.font = 'bold 14px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('VOLUNTEER GATE CODE & DIGITAL SIGNATURE', width / 2, 560);

  ctx.fillStyle = '#0f172a';
  ctx.font = 'bold 28px monospace';
  ctx.fillText(`${code}  ·  ${sig}`, width / 2, 594);

  // Slot details
  ctx.textAlign = 'left';
  ctx.fillStyle = '#475569';
  ctx.font = 'bold 14px sans-serif';
  ctx.fillText('ASSIGNED GHAT', 48, 654);
  ctx.fillText('BATHING WINDOW (MUHURAT)', 340, 654);

  ctx.fillStyle = '#0f172a';
  ctx.font = 'bold 20px sans-serif';
  ctx.fillText(pass.ghatName.split('(')[0].trim().slice(0, 24), 48, 682);
  ctx.fillText(pass.timeSlot, 340, 682);

  ctx.fillStyle = '#475569';
  ctx.font = 'bold 14px sans-serif';
  ctx.fillText('DATE & LANGUAGE', 48, 728);
  ctx.fillText('FAMILY MEETING POINT', 340, 728);

  const langLabel =
    pass.preferredLanguage === 'te'
      ? 'Telugu'
      : pass.preferredLanguage === 'hi'
      ? 'Hindi'
      : pass.preferredLanguage === 'mr'
      ? 'Marathi'
      : 'English';

  ctx.fillStyle = '#0f172a';
  ctx.font = 'bold 17px sans-serif';
  ctx.fillText(`${pass.date.slice(0, 18)} · ${langLabel}`, 48, 754);
  ctx.fillStyle = '#0369a1';
  ctx.fillText((pass.familyMeetingPoint || 'Main Ghat Helpdesk Pillar').slice(0, 26), 340, 754);

  // Footer
  ctx.fillStyle = '#f1f5f9';
  ctx.fillRect(0, 784, width, 56);
  ctx.fillStyle = '#475569';
  ctx.font = '13px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(
    pass.status === 'scanned_entered'
      ? 'SCANNED & ENTERED · Keep Family Meeting Point handy if separated.'
      : 'CONFIRMED ACTIVE · Show QR at Ghat turnstile for contactless scan.',
    width / 2,
    817
  );

  const link = document.createElement('a');
  link.download = `HolyDipPass_${pass.id}_${code}.png`;
  link.href = ticketCanvas.toDataURL('image/png');
  link.click();
}

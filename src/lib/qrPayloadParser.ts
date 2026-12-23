import { EmergencyContactEntry, GhatSector, PilgrimTag } from '../types';

export interface ParsedSankalpaTagPayload {
  kind: 'sankalpa_tag';
  sourceTagId?: string;
  pilgrimName: string;
  age: number;
  gender: 'male' | 'female' | 'other';
  bloodGroup: string;
  emergencyContactName: string;
  emergencyContactPhone: string;
  homeCityOrDistrict: string;
  assignedGhatId: string;
  assignedGhatName: string;
  holyDipTimeSlot: string;
  isVulnerable: boolean;
  wristbandColor: PilgrimTag['wristbandColor'];
  medicalNotes?: string;
}

export interface ParsedEmergencyContactsPayload {
  kind: 'emergency_contacts';
  primary?: EmergencyContactEntry;
  secondary?: EmergencyContactEntry;
  sourceLabel: string;
}

export type ParsedGhatQrResult =
  | { ok: true; data: ParsedSankalpaTagPayload | ParsedEmergencyContactsPayload; raw: string }
  | { ok: false; error: string; raw: string };

export interface KioskSampleQr {
  id: string;
  badge: string;
  title: string;
  subtitle: string;
  kioskLocation: string;
  payload: string;
}

export const GHAT_KIOSK_SAMPLE_CODES: KioskSampleQr[] = [
  {
    id: 'kiosk-elder-tag',
    badge: 'Sankalpa Wristband QR',
    title: 'K. Subba Rao (Senior Devotee · 71 yrs)',
    subtitle: 'Saraswati Ghat · 06:00 AM - 08:00 AM · ICE: Padma Devi',
    kioskLocation: 'Ghat Entrance Counter #2',
    payload:
      'TAG-PK27-GODA-7104|NAME:K. Subba Rao|AGE:71|GENDER:male|BLOOD:B+ Positive|ICE:+91 98490 44210|ICENAME:Padma Devi|CITY:Rajahmundry|GHAT:Saraswati Ghat|SLOT:06:00 AM - 08:00 AM|NOTES:Mild hypertension, prefers shaded ramp',
  },
  {
    id: 'kiosk-ice-vcard',
    badge: 'Family ICE Contact Card QR',
    title: 'Primary & Backup Emergency Contacts',
    subtitle: 'Primary: Anitha Sharma (+91 99123 77890) · Secondary: Harish Rao (+91 94401 88320)',
    kioskLocation: 'Pilgrim Helpdesk Kiosk A',
    payload:
      'ICE|PRIMARY_NAME:Anitha Sharma|PRIMARY_PHONE:+91 99123 77890|PRIMARY_REL:Spouse|SECONDARY_NAME:Harish Rao|SECONDARY_PHONE:+91 94401 88320|SECONDARY_REL:Group Coordinator',
  },
  {
    id: 'kiosk-child-tag',
    badge: 'Child Lanyard QR',
    title: 'Ananya Sharma (Child Safety · 8 yrs)',
    subtitle: 'Pushkar Ghat · 08:00 AM - 10:00 AM · Azure Lanyard',
    kioskLocation: 'Main Entrance Family Desk',
    payload:
      'TAG-PK27-GODA-2088|NAME:Ananya Sharma|AGE:8|GENDER:female|BLOOD:O+ Positive|ICE:+91 98480 65432|ICENAME:Srikanth Sharma|CITY:Vijayawada|GHAT:Pushkar Ghat|SLOT:08:00 AM - 10:00 AM|NOTES:Child safety lanyard with guardian mobile',
  },
];

function matchGhat(rawGhat: string, ghats: GhatSector[]): { id: string; name: string } {
  const normalized = rawGhat.trim().toLowerCase();
  const matched =
    ghats.find(
      (g) =>
        g.id.toLowerCase() === normalized ||
        g.name.toLowerCase().includes(normalized) ||
        normalized.includes(g.name.split('(')[0].trim().toLowerCase())
    ) || ghats[0];

  return {
    id: matched?.id || 'saraswati-ghat',
    name: matched ? matched.name.split('(')[0].trim() : rawGhat.trim() || 'Saraswati Ghat',
  };
}

function inferWristband(
  age: number,
  medicalNotes?: string,
  explicit?: string
): { color: PilgrimTag['wristbandColor']; isVulnerable: boolean } {
  const validColors: PilgrimTag['wristbandColor'][] = ['emerald', 'amber', 'azure', 'purple', 'crimson'];
  const lowerExp = (explicit || '').toLowerCase() as PilgrimTag['wristbandColor'];
  if (validColors.includes(lowerExp)) {
    return { color: lowerExp, isVulnerable: lowerExp !== 'emerald' || age >= 65 || age <= 12 };
  }
  if (age >= 65) return { color: 'amber', isVulnerable: true };
  if (age <= 12) return { color: 'azure', isVulnerable: true };
  if (medicalNotes && /insulin|cardiac|wheelchair|asthma|bp|sugar/i.test(medicalNotes)) {
    return { color: 'crimson', isVulnerable: true };
  }
  return { color: 'emerald', isVulnerable: false };
}

function sanitizePhone(phone: string): string {
  return phone.replace(/[^\d+\s-]/g, '').trim();
}

export function parseGhatQrPayload(rawInput: string, ghats: GhatSector[]): ParsedGhatQrResult {
  const raw = rawInput.trim();
  if (!raw) {
    return { ok: false, error: 'QR payload is empty.', raw };
  }

  // 1. JSON format check
  if (raw.startsWith('{')) {
    try {
      const obj = JSON.parse(raw);
      if (obj.pilgrimName || obj.kind === 'sankalpa_tag') {
        const age = Math.max(1, Math.min(115, Number(obj.age) || 40));
        const ghat = matchGhat(obj.assignedGhatName || obj.ghat || '', ghats);
        const band = inferWristband(age, obj.medicalNotes, obj.wristbandColor);
        return {
          ok: true,
          raw,
          data: {
            kind: 'sankalpa_tag',
            sourceTagId: obj.tagId,
            pilgrimName: String(obj.pilgrimName || obj.name || 'Devotee').trim(),
            age,
            gender: obj.gender === 'female' || obj.gender === 'other' ? obj.gender : 'male',
            bloodGroup: String(obj.bloodGroup || 'O+ Positive'),
            emergencyContactName: String(obj.emergencyContactName || 'Family Member'),
            emergencyContactPhone: sanitizePhone(String(obj.emergencyContactPhone || obj.phone || '')),
            homeCityOrDistrict: String(obj.homeCityOrDistrict || obj.city || 'Andhra Pradesh'),
            assignedGhatId: ghat.id,
            assignedGhatName: ghat.name,
            holyDipTimeSlot: String(obj.holyDipTimeSlot || obj.slot || '06:00 AM - 08:00 AM'),
            isVulnerable: typeof obj.isVulnerable === 'boolean' ? obj.isVulnerable : band.isVulnerable,
            wristbandColor: band.color,
            medicalNotes: obj.medicalNotes ? String(obj.medicalNotes) : undefined,
          },
        };
      }

      if (obj.primary || obj.phone || obj.kind === 'emergency_contacts') {
        const primary: EmergencyContactEntry | undefined = obj.primary
          ? {
              name: String(obj.primary.name || '').trim(),
              phone: sanitizePhone(String(obj.primary.phone || '')),
              relation: String(obj.primary.relation || 'Family Member'),
            }
          : obj.name && obj.phone
          ? {
              name: String(obj.name).trim(),
              phone: sanitizePhone(String(obj.phone)),
              relation: String(obj.relation || 'Family Member'),
            }
          : undefined;

        const secondary: EmergencyContactEntry | undefined = obj.secondary?.phone
          ? {
              name: String(obj.secondary.name || '').trim(),
              phone: sanitizePhone(String(obj.secondary.phone || '')),
              relation: String(obj.secondary.relation || 'Group Coordinator'),
            }
          : undefined;

        if (primary?.phone || secondary?.phone) {
          return {
            ok: true,
            raw,
            data: {
              kind: 'emergency_contacts',
              primary,
              secondary,
              sourceLabel: 'Ghat Kiosk JSON Card',
            },
          };
        }
      }
    } catch {
      // Fall through to text parsers
    }
  }

  // 2. Pipe-delimited Sankalpa Tag QR (matches PushkarContext qrCodeData and kiosk cards)
  if (/TAG-/i.test(raw) || (raw.includes('NAME:') && (raw.includes('GHAT:') || raw.includes('BLOOD:')))) {
    const tokens = raw.split('|').map((t) => t.trim());
    const map: Record<string, string> = {};
    let sourceTagId: string | undefined;

    tokens.forEach((tok, idx) => {
      const colonIdx = tok.indexOf(':');
      if (idx === 0 && colonIdx === -1 && tok) {
        sourceTagId = tok;
      } else if (colonIdx > 0) {
        const key = tok.slice(0, colonIdx).trim().toUpperCase();
        const val = tok.slice(colonIdx + 1).trim();
        map[key] = val;
      }
    });

    if (map.NAME || map.PILGRIM) {
      const age = Math.max(1, Math.min(115, parseInt(map.AGE || '45', 10) || 45));
      const genderRaw = (map.GENDER || 'male').toLowerCase();
      const gender: 'male' | 'female' | 'other' =
        genderRaw === 'female' ? 'female' : genderRaw === 'other' ? 'other' : 'male';
      const ghat = matchGhat(map.GHAT || '', ghats);
      const notes = map.NOTES || map.MED || undefined;
      const band = inferWristband(age, notes, map.BAND || map.COLOR);

      return {
        ok: true,
        raw,
        data: {
          kind: 'sankalpa_tag',
          sourceTagId,
          pilgrimName: map.NAME || map.PILGRIM,
          age,
          gender,
          bloodGroup: map.BLOOD || 'O+ Positive',
          emergencyContactName: map.ICENAME || map.GUARDIAN || 'Family Member',
          emergencyContactPhone: sanitizePhone(map.ICE || map.PHONE || '+91 98480 00000'),
          homeCityOrDistrict: map.CITY || map.HOME || 'Andhra Pradesh',
          assignedGhatId: ghat.id,
          assignedGhatName: ghat.name,
          holyDipTimeSlot: map.SLOT || '06:00 AM - 08:00 AM',
          isVulnerable: band.isVulnerable,
          wristbandColor: band.color,
          medicalNotes: notes,
        },
      };
    }
  }

  // 3. Pipe-delimited Emergency Contacts QR (ICE|PRIMARY_NAME:...|PRIMARY_PHONE:...)
  if (/^ICE\|/i.test(raw) || raw.includes('PRIMARY_PHONE:') || raw.includes('SECONDARY_PHONE:')) {
    const tokens = raw.split('|').map((t) => t.trim());
    const map: Record<string, string> = {};
    tokens.forEach((tok) => {
      const colonIdx = tok.indexOf(':');
      if (colonIdx > 0) {
        map[tok.slice(0, colonIdx).trim().toUpperCase()] = tok.slice(colonIdx + 1).trim();
      }
    });

    const primaryPhone = sanitizePhone(map.PRIMARY_PHONE || map.PHONE || map.ICE || '');
    const secondaryPhone = sanitizePhone(map.SECONDARY_PHONE || '');

    const primary: EmergencyContactEntry | undefined = primaryPhone
      ? {
          name: map.PRIMARY_NAME || map.NAME || 'Emergency Contact',
          phone: primaryPhone,
          relation: map.PRIMARY_REL || map.REL || 'Family Member',
        }
      : undefined;

    const secondary: EmergencyContactEntry | undefined = secondaryPhone
      ? {
          name: map.SECONDARY_NAME || 'Backup Contact',
          phone: secondaryPhone,
          relation: map.SECONDARY_REL || 'Group Coordinator',
        }
      : undefined;

    if (primary || secondary) {
      return {
        ok: true,
        raw,
        data: {
          kind: 'emergency_contacts',
          primary,
          secondary,
          sourceLabel: 'Ghat Kiosk ICE Slip',
        },
      };
    }
  }

  // 4. Standard vCard format (BEGIN:VCARD ... FN:... TEL:... END:VCARD)
  if (/BEGIN:VCARD/i.test(raw)) {
    const lines = raw.split(/\r?\n|;/).map((l) => l.trim());
    let name = '';
    const phones: string[] = [];
    let relation = 'Family Member';

    lines.forEach((line) => {
      if (/^FN:/i.test(line)) name = line.replace(/^FN:/i, '').trim();
      else if (/^N:/i.test(line) && !name) name = line.replace(/^N:/i, '').replace(/;/g, ' ').trim();
      else if (/^TEL/i.test(line)) {
        const parts = line.split(':');
        if (parts[1]) phones.push(sanitizePhone(parts[1]));
      } else if (/^NOTE:/i.test(line) || /^ROLE:/i.test(line)) {
        relation = line.replace(/^(NOTE|ROLE):/i, '').trim() || relation;
      }
    });

    if (phones[0]) {
      return {
        ok: true,
        raw,
        data: {
          kind: 'emergency_contacts',
          primary: {
            name: name || 'Scanned Contact',
            phone: phones[0],
            relation,
          },
          secondary: phones[1]
            ? {
                name: `${name || 'Contact'} (Alt)`,
                phone: phones[1],
                relation: 'Group Coordinator',
              }
            : undefined,
          sourceLabel: 'Printed vCard QR',
        },
      };
    }
  }

  // 5. MECARD format (MECARD:N:Name;TEL:+91...;NOTE:Relation;;)
  if (/^MECARD:/i.test(raw)) {
    const body = raw.replace(/^MECARD:/i, '');
    const fields = body.split(';');
    let name = '';
    let phone = '';
    let relation = 'Family Member';
    fields.forEach((f) => {
      if (/^N:/i.test(f)) name = f.slice(2).trim();
      if (/^TEL:/i.test(f)) phone = sanitizePhone(f.slice(4));
      if (/^NOTE:/i.test(f)) relation = f.slice(5).trim() || relation;
    });
    if (phone) {
      return {
        ok: true,
        raw,
        data: {
          kind: 'emergency_contacts',
          primary: { name: name || 'Scanned Contact', phone, relation },
          sourceLabel: 'MECARD QR Contact',
        },
      };
    }
  }

  // 6. Simple tel: URI or raw phone number
  const digits = raw.replace(/\D/g, '');
  if (/^tel:/i.test(raw) || (digits.length >= 10 && digits.length <= 13 && /^[+\d\s-]+$/.test(raw))) {
    const cleanPhone = sanitizePhone(raw.replace(/^tel:/i, ''));
    return {
      ok: true,
      raw,
      data: {
        kind: 'emergency_contacts',
        primary: {
          name: 'Ghat Kiosk Emergency Contact',
          phone: cleanPhone,
          relation: 'Family Member',
        },
        sourceLabel: 'Direct Phone QR',
      },
    };
  }

  return {
    ok: false,
    raw,
    error:
      'Unrecognized QR format. Please scan an official Ghat Entrance Sankalpa Tag QR (TAG-PK27-...), ICE Contact QR, or vCard/MECARD slip.',
  };
}

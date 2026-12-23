import { EventType, GhatSector, Language, ShuttleStop } from '../types';

export interface OfflineEmergencyPost {
  id: string;
  name: string;
  category: 'medical' | 'police' | 'water' | 'sdrf';
  badge: string;
  phone: string;
  nearGhatId: string;
  distanceNote: string;
  coordinates: { x: number; y: number };
}

export interface OfflineCorridorRoute {
  id: string;
  title: string;
  fromLabel: string;
  toGhatId: string;
  toGhatName: string;
  distanceKm: string;
  estWalkMins: number;
  pathD: string;
  color: string;
  steps: string[];
}

export interface OfflineMapPackage {
  version: string;
  event: EventType;
  savedAt: string;
  language: Language;
  sizeBytes: number;
  ghats: GhatSector[];
  shuttleStops: ShuttleStop[];
  corridors: OfflineCorridorRoute[];
  emergencyPosts: OfflineEmergencyPost[];
  helplines: { label: string; number: string; note: string }[];
}

export interface OfflineSaveResult {
  saved: boolean;
  cachedInCacheApi: boolean;
  cachedInLocalStorage: boolean;
  sizeKb: number;
  savedAt: string;
  packageData: OfflineMapPackage;
}

const CACHE_NAME = 'pushkar-offline-maps-v1';
const STORAGE_PREFIX = 'pushkar_offline_map_v1_';

function getCorridorsForEvent(
  event: EventType,
  ghats: GhatSector[]
): OfflineCorridorRoute[] {
  const firstSafeGhat =
    [...ghats].sort((a, b) => a.density - b.density)[0] || ghats[0];

  if (event === 'godavari') {
    return [
      {
        id: 'corridor-station-pushkar',
        title: 'Railway Station to Central Ghats (Main One-Way)',
        fromLabel: 'Rajahmundry Railway Station',
        toGhatId: 'pushkar-ghat',
        toGhatName: 'Pushkar Ghat (Main)',
        distanceKm: '1.4 km',
        estWalkMins: 18,
        pathD: 'M 140,96 L 200,145 L 285,198 L 365,250 L 420,288',
        color: '#10b981',
        steps: [
          'Exit Platform 1 South Gate onto Main Station Road',
          'Proceed straight past Kotilingala Arch towards Godavari Bund Road',
          'Follow illuminated green directional signage into Pushkar Ghat East Lane',
        ],
      },
      {
        id: 'corridor-bund-saraswati',
        title: 'Embankment Safe Dispersal Link to Calm Ghats',
        fromLabel: 'Pushkar Ghat Junction',
        toGhatId: 'saraswati-ghat',
        toGhatName: 'Saraswati Ghat (Calm Haven)',
        distanceKm: '1.1 km',
        estWalkMins: 14,
        pathD: 'M 420,288 L 500,330 L 560,358 L 620,384',
        color: '#22c55e',
        steps: [
          'Exit Pushkar Ghat South Ramp onto River Bund Promenade',
          'Walk south past Markandeya Bathing Sector along shaded walkway',
          'Enter Saraswati Ghat Queue Zone with low wait time and wide steps',
        ],
      },
      {
        id: 'corridor-stadium-exit',
        title: 'Arts College Parking & Shuttle Corridor',
        fromLabel: 'Arts College Parking Hub',
        toGhatId: firstSafeGhat?.id || 'saraswati-ghat',
        toGhatName: firstSafeGhat?.name || 'Saraswati Ghat',
        distanceKm: '2.2 km',
        estWalkMins: 12,
        pathD: 'M 260,396 L 210,330 L 340,340 L 500,330',
        color: '#38bdf8',
        steps: [
          'Board free APSRTC Electric Shuttle at Arts College Gate B',
          'Alight at Municipal Stadium Safe Drop Zone',
          'Walk 400m via barricaded pedestrian corridor to riverbank',
        ],
      },
    ];
  }

  return [
    {
      id: 'kumbh-sangam-corridor',
      title: 'Prayagraj Junction to Triveni Sangam Entry',
      fromLabel: 'Prayagraj Jn / Civil Lines',
      toGhatId: ghats[0]?.id || 'sangam-nose',
      toGhatName: ghats[0]?.name || 'Sangam Nose',
      distanceKm: '2.4 km',
      estWalkMins: 28,
      pathD: 'M 120,220 L 290,260 L 420,280 L 560,320',
      color: '#10b981',
      steps: [
        'Use Sector-1 Kali Marg one-way pedestrian corridor',
        'Stay inside barricaded lane; avoid Pontoon Bridge #1 during surge',
        'Exit via Triveni Marg towards Parade Ground Holding Area',
      ],
    },
    {
      id: 'kumbh-jhusi-safe',
      title: 'Jhusi Pontoon Safe Dispersal Path',
      fromLabel: 'Jhusi Sector-5 Camp',
      toGhatId: firstSafeGhat?.id || ghats[ghats.length - 1]?.id || 'arail-ghat',
      toGhatName: firstSafeGhat?.name || 'Arail Calm Ghat',
      distanceKm: '1.6 km',
      estWalkMins: 19,
      pathD: 'M 440,440 L 580,400 L 720,440',
      color: '#22c55e',
      steps: [
        'Cross Pontoon Bridge #3 Exit Corridor (Eastbound Only)',
        'Follow medical & drinking water camp markers along Arail Bund',
        'Reach Arail Ghat spacious bathing steps with minimal queue',
      ],
    },
  ];
}

function getEmergencyPostsForEvent(event: EventType): OfflineEmergencyPost[] {
  if (event === 'godavari') {
    return [
      {
        id: 'post-med-108-pushkar',
        name: '108 Trauma & Cardiac Camp',
        category: 'medical',
        badge: '+108',
        phone: '108',
        nearGhatId: 'pushkar-ghat',
        distanceNote: '60m from Pushkar Steps',
        coordinates: { x: 37, y: 42 },
      },
      {
        id: 'post-police-qrt-koti',
        name: 'Police QRT & Missing Hub',
        category: 'police',
        badge: 'POL',
        phone: '112',
        nearGhatId: 'kotilingala-ghat',
        distanceNote: 'Kotilingala Arch Gate',
        coordinates: { x: 25, y: 31 },
      },
      {
        id: 'post-sdrf-river-saraswati',
        name: 'SDRF Lifeguard & First Aid',
        category: 'sdrf',
        badge: 'SDRF',
        phone: '1077',
        nearGhatId: 'saraswati-ghat',
        distanceNote: 'Saraswati Pier Post #4',
        coordinates: { x: 64, y: 69 },
      },
      {
        id: 'post-water-markandeya',
        name: 'Drinking Water & ORS Kiosk',
        category: 'water',
        badge: 'H2O',
        phone: '1077',
        nearGhatId: 'markandeya-ghat',
        distanceNote: 'Markandeya Holding Pen',
        coordinates: { x: 46, y: 60 },
      },
    ];
  }

  return [
    {
      id: 'post-kumbh-med',
      name: '108 Sector-2 Field Hospital',
      category: 'medical',
      badge: '+108',
      phone: '108',
      nearGhatId: 'sangam-nose',
      distanceNote: '120m West of Sangam Nose',
      coordinates: { x: 48, y: 46 },
    },
    {
      id: 'post-kumbh-police',
      name: 'Khoya-Paya & Police Command',
      category: 'police',
      badge: 'POL',
      phone: '112',
      nearGhatId: 'ram-ghat',
      distanceNote: 'Parade Ground Gate 3',
      coordinates: { x: 28, y: 36 },
    },
    {
      id: 'post-kumbh-sdrf',
      name: 'NDRF / SDRF Boat Rescue',
      category: 'sdrf',
      badge: 'SDRF',
      phone: '1077',
      nearGhatId: 'arail-ghat',
      distanceNote: 'Pontoon Exit #3',
      coordinates: { x: 66, y: 68 },
    },
  ];
}

export function buildOfflineMapPackage(
  event: EventType,
  ghats: GhatSector[],
  shuttleStops: ShuttleStop[],
  language: Language
): OfflineMapPackage {
  const corridors = getCorridorsForEvent(event, ghats);
  const emergencyPosts = getEmergencyPostsForEvent(event);
  const helplines = [
    { label: 'Disaster Control Room (24/7)', number: '1077', note: 'District Collectorate Pushkar Cell' },
    { label: 'Emergency Police & Rescue', number: '112', note: 'SDRF & Missing Child Rapid Dispatch' },
    { label: '108 Medical Ambulance', number: '108', note: 'Trauma & Heatstroke Green Corridor' },
    { label: 'Child & Elder Care Helpline', number: '1098', note: 'Sankalpa Tag Reunification' },
  ];

  const basePayload = {
    version: '1.0',
    event,
    savedAt: new Date().toISOString(),
    language,
    sizeBytes: 0,
    ghats,
    shuttleStops,
    corridors,
    emergencyPosts,
    helplines,
  };

  const rawJson = JSON.stringify(basePayload);
  const sizeBytes = new Blob([rawJson]).size;

  return {
    ...basePayload,
    sizeBytes,
  };
}

export function generateOfflineSvgMarkup(pkg: OfflineMapPackage): string {
  const riverMarkup =
    pkg.event === 'godavari'
      ? `<path d="M 120,0 C 220,120 280,260 380,360 C 500,480 680,540 880,600 L 1000,600 L 1000,0 Z" fill="#075985"/>
         <path d="M 60,60 Q 180,210 280,310 Q 400,430 650,560" fill="none" stroke="#10b981" stroke-width="4" stroke-dasharray="6 4"/>
         <text x="660" y="250" fill="#bae6fd" font-size="20" font-weight="bold" font-family="sans-serif" opacity="0.5">AKHANDA GODAVARI RIVER</text>`
      : `<path d="M 0,140 C 260,180 440,240 580,320 L 1000,420 L 1000,0 L 0,0 Z" fill="#075985"/>
         <path d="M 0,480 C 260,440 440,380 580,320 L 1000,420 L 1000,600 L 0,600 Z" fill="#075985"/>
         <text x="660" y="330" fill="#bae6fd" font-size="18" font-weight="bold" font-family="sans-serif" opacity="0.5">TRIVENI SANGAM</text>`;

  const corridorsMarkup = pkg.corridors
    .map(
      (c) =>
        `<path d="${c.pathD}" fill="none" stroke="${c.color}" stroke-width="4" stroke-dasharray="8 4" stroke-opacity="0.9"/>`
    )
    .join('\n');

  const stopsMarkup = pkg.shuttleStops
    .map((s) => {
      const sx = (s.coordinates.x / 100) * 1000;
      const sy = (s.coordinates.y / 100) * 600;
      return `<g transform="translate(${sx}, ${sy})">
        <circle r="10" fill="#1e3a8a" stroke="#60a5fa" stroke-width="2"/>
        <text y="3.5" fill="#ffffff" font-size="8" font-weight="bold" font-family="monospace" text-anchor="middle">BUS</text>
        <text y="22" fill="#93c5fd" font-size="9" font-weight="bold" font-family="sans-serif" text-anchor="middle">${escapeXml(s.name.split('(')[0].trim())}</text>
      </g>`;
    })
    .join('\n');

  const postsMarkup = pkg.emergencyPosts
    .map((p) => {
      const px = (p.coordinates.x / 100) * 1000;
      const py = (p.coordinates.y / 100) * 600;
      const fill =
        p.category === 'medical'
          ? '#dc2626'
          : p.category === 'police'
          ? '#2563eb'
          : p.category === 'sdrf'
          ? '#d97706'
          : '#0891b2';
      return `<g transform="translate(${px}, ${py})">
        <rect x="-18" y="-10" width="36" height="20" rx="4" fill="${fill}" stroke="#ffffff" stroke-width="1.5"/>
        <text y="3.5" fill="#ffffff" font-size="8.5" font-weight="bold" font-family="monospace" text-anchor="middle">${escapeXml(p.badge)}</text>
      </g>`;
    })
    .join('\n');

  const ghatsMarkup = pkg.ghats
    .map((g) => {
      const gx = (g.coordinates.x / 100) * 1000;
      const gy = (g.coordinates.y / 100) * 600;
      const pinColor =
        g.status === 'surge_critical'
          ? '#dc2626'
          : g.status === 'congested'
          ? '#ea580c'
          : g.status === 'moderate'
          ? '#d97706'
          : '#16a34a';
      return `<g transform="translate(${gx}, ${gy})">
        <circle r="16" fill="${pinColor}" stroke="#ffffff" stroke-width="2.5"/>
        <text y="4" fill="#ffffff" font-size="10" font-weight="bold" font-family="monospace" text-anchor="middle">${g.density}</text>
        <rect x="-74" y="22" width="148" height="22" rx="5" fill="#0f172a" stroke="${pinColor}" stroke-width="1.5"/>
        <text y="36" fill="#ffffff" font-size="9.5" font-weight="bold" font-family="sans-serif" text-anchor="middle">${escapeXml(g.name.split('(')[0].trim())}</text>
      </g>`;
    })
    .join('\n');

  return `<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1000 600" width="1000" height="600">
  <rect width="1000" height="600" fill="#0f172a"/>
  ${riverMarkup}
  ${corridorsMarkup}
  ${stopsMarkup}
  ${postsMarkup}
  ${ghatsMarkup}
  <rect x="16" y="16" width="380" height="48" rx="8" fill="#020617" stroke="#334155" stroke-width="1.5"/>
  <text x="30" y="37" fill="#fbbf24" font-size="12" font-weight="bold" font-family="sans-serif">PUSHKAR SAHAYAK · OFFLINE SAFE MAP (${pkg.event.toUpperCase()})</text>
  <text x="30" y="54" fill="#cbd5e1" font-size="10" font-family="monospace">Helplines: Control 1077 | Police 112 | Ambulance 108</text>
</svg>`;
}

export function generateOfflinePocketHtml(pkg: OfflineMapPackage): string {
  const svg = generateOfflineSvgMarkup(pkg);
  const ghatCards = pkg.ghats
    .map(
      (g) => `
      <div class="card">
        <div class="card-head">
          <h3>${escapeXml(g.name)}</h3>
          <span class="badge">${g.density} ppl/m² · ${g.waterDepthFt} ft</span>
        </div>
        <p class="meta">${escapeXml(g.locationCity)} · 108 Medical Camp: ${g.medicalCampDistanceM}m</p>
        <p class="sub"><strong>Safe Walking Route:</strong></p>
        <ol>${g.safeWalkingRoute.map((s) => `<li>${escapeXml(s)}</li>`).join('')}</ol>
        ${
          g.bottlenecksToAvoid.length > 0
            ? `<p class="warn"><strong>Avoid:</strong> ${escapeXml(g.bottlenecksToAvoid[0])}</p>`
            : ''
        }
      </div>`
    )
    .join('\n');

  const routeCards = pkg.corridors
    .map(
      (c) => `
      <div class="card">
        <h3>${escapeXml(c.title)}</h3>
        <p class="meta">${escapeXml(c.fromLabel)} → ${escapeXml(c.toGhatName)} (${c.distanceKm} · ~${c.estWalkMins} mins)</p>
        <ol>${c.steps.map((s) => `<li>${escapeXml(s)}</li>`).join('')}</ol>
      </div>`
    )
    .join('\n');

  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8"/>
  <meta name="viewport" content="width=device-width, initial-scale=1.0"/>
  <title>Pushkar Sahayak Offline Map (${pkg.event.toUpperCase()})</title>
  <style>
    body{margin:0;padding:16px;font-family:system-ui,-apple-system,sans-serif;background:#0f172a;color:#f8fafc;line-height:1.45;}
    .wrap{max-width:980px;margin:0 auto;}
    header{background:#0b2545;border:1px solid #1e3a8a;border-radius:12px;padding:14px 18px;margin-bottom:16px;}
    h1{margin:0;font-size:18px;color:#fbbf24;}
    .subhead{font-size:12px;color:#cbd5e1;margin-top:4px;}
    .helplines{display:flex;flex-wrap:wrap;gap:8px;margin-top:10px;}
    .helpline{background:#1e293b;border:1px solid #334155;border-radius:8px;padding:6px 10px;font-size:12px;color:#fff;text-decoration:none;font-weight:700;}
    .map-box{background:#020617;border:1px solid #334155;border-radius:12px;overflow:hidden;margin-bottom:18px;}
    .map-box svg{width:100%;height:auto;display:block;}
    h2{font-size:15px;color:#fb923c;margin:18px 0 10px;}
    .grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(270px,1fr));gap:12px;}
    .card{background:#1e293b;border:1px solid #334155;border-radius:10px;padding:12px;}
    .card-head{display:flex;justify-content:space-between;align-items:flex-start;gap:8px;}
    .card h3{margin:0;font-size:14px;color:#fff;}
    .badge{font-size:11px;font-family:monospace;background:#0f172a;color:#34d399;padding:2px 6px;border-radius:6px;border:1px solid #065f46;white-space:nowrap;}
    .meta{font-size:11px;color:#94a3b8;margin:4px 0 8px;}
    .sub{font-size:11px;margin:6px 0 4px;color:#e2e8f0;}
    ol{margin:0 0 8px 18px;padding:0;font-size:12px;color:#cbd5e1;}
    li{margin-bottom:3px;}
    .warn{font-size:11px;color:#fca5a5;background:#450a0a;padding:6px 8px;border-radius:6px;margin:6px 0 0;}
  </style>
</head>
<body>
  <div class="wrap">
    <header>
      <h1>Pushkar Sahayak — Offline Pilgrim Safety Map (${pkg.event.toUpperCase()})</h1>
      <div class="subhead">Cached for offline use: ${new Date(pkg.savedAt).toLocaleString()} · Works without mobile internet</div>
      <div class="helplines">
        ${pkg.helplines
          .map(
            (h) =>
              `<a class="helpline" href="tel:${h.number}">${escapeXml(h.label)}: ${h.number}</a>`
          )
          .join('')}
      </div>
    </header>
    <div class="map-box">${svg}</div>
    <h2>Essential Safe Pedestrian Corridors</h2>
    <div class="grid">${routeCards}</div>
    <h2>Consecrated Ghats &amp; Walking Directions</h2>
    <div class="grid">${ghatCards}</div>
  </div>
</body>
</html>`;
}

export async function saveOfflineMapPackage(
  pkg: OfflineMapPackage
): Promise<OfflineSaveResult> {
  let cachedInLocalStorage = false;
  let cachedInCacheApi = false;

  const jsonString = JSON.stringify(pkg);
  const htmlString = generateOfflinePocketHtml(pkg);
  const totalBytes = new Blob([jsonString]).size + new Blob([htmlString]).size;
  const enrichedPkg: OfflineMapPackage = {
    ...pkg,
    sizeBytes: totalBytes,
  };

  try {
    localStorage.setItem(
      `${STORAGE_PREFIX}${pkg.event}`,
      JSON.stringify(enrichedPkg)
    );
    cachedInLocalStorage = true;
  } catch (err) {
    console.warn('localStorage offline map save failed:', err);
  }

  try {
    if (typeof window !== 'undefined' && 'caches' in window) {
      const cache = await window.caches.open(CACHE_NAME);
      await cache.put(
        `/offline-map-${pkg.event}.json`,
        new Response(JSON.stringify(enrichedPkg), {
          headers: {
            'Content-Type': 'application/json',
            'X-Offline-Cached-At': enrichedPkg.savedAt,
          },
        })
      );
      await cache.put(
        `/offline-pocket-map-${pkg.event}.html`,
        new Response(htmlString, {
          headers: {
            'Content-Type': 'text/html; charset=utf-8',
            'X-Offline-Cached-At': enrichedPkg.savedAt,
          },
        })
      );
      cachedInCacheApi = true;
    }
  } catch (err) {
    console.warn('CacheStorage offline map save failed:', err);
  }

  return {
    saved: cachedInLocalStorage || cachedInCacheApi,
    cachedInCacheApi,
    cachedInLocalStorage,
    sizeKb: Math.max(1, Math.round(totalBytes / 1024)),
    savedAt: enrichedPkg.savedAt,
    packageData: enrichedPkg,
  };
}

export function loadOfflineMapPackage(
  event: EventType
): OfflineMapPackage | null {
  try {
    const raw = localStorage.getItem(`${STORAGE_PREFIX}${event}`);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as OfflineMapPackage;
    if (!parsed || !Array.isArray(parsed.ghats)) return null;
    return parsed;
  } catch {
    return null;
  }
}

export async function clearOfflineMapPackage(event: EventType): Promise<void> {
  try {
    localStorage.removeItem(`${STORAGE_PREFIX}${event}`);
  } catch {
    // ignore
  }
  try {
    if (typeof window !== 'undefined' && 'caches' in window) {
      const cache = await window.caches.open(CACHE_NAME);
      await cache.delete(`/offline-map-${event}.json`);
      await cache.delete(`/offline-pocket-map-${event}.html`);
    }
  } catch {
    // ignore
  }
}

export function triggerFileDownload(
  content: string,
  filename: string,
  mimeType: string
): void {
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

function escapeXml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

import { GhatSector, Language, SafetyTtsLanguage } from '../types';
import { getLocalizedGhatName } from './translations';

export type VoiceNavIntent =
  | 'OPEN_SOS'
  | 'NEAREST_GHAT'
  | 'SPECIFIC_GHAT'
  | 'OPEN_OFFLINE_MAP'
  | 'OPEN_EMERGENCY_GUIDE'
  | 'OPEN_LIVE_ROUTES'
  | 'OPEN_PARKING'
  | 'OPEN_PASSES'
  | 'OPEN_MISSING'
  | 'OPEN_AUDIO'
  | 'OPEN_TTS_ALERTS'
  | 'OPEN_PROFILE'
  | 'OPEN_GHATS_HOME'
  | 'OPEN_SETTINGS'
  | 'TOGGLE_ICONIC_MODE'
  | 'UNKNOWN';

export interface ParsedVoiceCommand {
  intent: VoiceNavIntent;
  rawTranscript: string;
  matchedGhat?: GhatSector;
  confidence: 'high' | 'medium' | 'low';
}

export interface NearestGhatResult {
  ghat: GhatSector;
  distanceLabel: string;
  usedGps: boolean;
}

function haversineMeters(
  lat1: number,
  lon1: number,
  lat2: number,
  lon2: number
): number {
  const toRad = (deg: number) => (deg * Math.PI) / 180;
  const R = 6371000;
  const dLat = toRad(lat2 - lat1);
  const dLon = toRad(lon2 - lon1);
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(toRad(lat1)) *
      Math.cos(toRad(lat2)) *
      Math.sin(dLon / 2) *
      Math.sin(dLon / 2);
  return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

export function findNearestSafeGhat(
  ghats: GhatSector[],
  userCoords?: { lat: number; lng: number } | null
): NearestGhatResult {
  const safeCandidates = ghats.filter(
    (g) => g.status === 'nominal' || g.status === 'moderate'
  );
  const pool = safeCandidates.length > 0 ? safeCandidates : ghats;

  if (userCoords) {
    let best = pool[0];
    let bestDistM = Infinity;
    for (const g of pool) {
      if (!g.geoCoordinates) continue;
      const d = haversineMeters(
        userCoords.lat,
        userCoords.lng,
        g.geoCoordinates.lat,
        g.geoCoordinates.lng
      );
      if (d < bestDistM) {
        bestDistM = d;
        best = g;
      }
    }
    const distanceLabel =
      bestDistM >= 1000
        ? `${(bestDistM / 1000).toFixed(1)} km`
        : `${Math.max(50, Math.round(bestDistM))} m`;
    return { ghat: best, distanceLabel, usedGps: true };
  }

  // Fallback without GPS lock: choose calmest, lowest-wait Ghat nearest primary station hub
  const sorted = [...pool].sort(
    (a, b) => a.density - b.density || a.waitTimeMins - b.waitTimeMins
  );
  const chosen = sorted[0] || ghats[0];
  return {
    ghat: chosen,
    distanceLabel: `${chosen.waitTimeMins} min queue`,
    usedGps: false,
  };
}

export function parseVoiceNavigationCommand(
  transcript: string,
  ghats: GhatSector[]
): ParsedVoiceCommand {
  const raw = transcript.trim();
  const q = raw.toLowerCase();

  if (!q) {
    return { intent: 'UNKNOWN', rawTranscript: raw, confidence: 'low' };
  }

  // 0. Offline Emergency Guide / First Aid / Volunteer Help (check before generic 'emergency' SOS keyword)
  if (
    q.includes('emergency guide') ||
    q.includes('first aid') ||
    q.includes('volunteer') ||
    q.includes('how to report') ||
    q.includes('ప్రాథమిక చికిత్స') ||
    q.includes('అత్యవసర గైడ్') ||
    q.includes('प्राथमिक चिकित्सा') ||
    q.includes('आपातकालीन गाइड')
  ) {
    return { intent: 'OPEN_EMERGENCY_GUIDE', rawTranscript: raw, confidence: 'high' };
  }

  // 1. Emergency / Open SOS (Highest safety priority)
  const sosKeywords = [
    'sos',
    'open sos',
    'emergency',
    'help me',
    'ambulance',
    'police',
    'danger',
    'stampede',
    '108',
    '112',
    '1077',
    'అత్యవసరం',
    'సహాయం',
    'ఎస్ఓఎస్',
    'ఆంబులెన్స్',
    'ఆపద',
    'आपातकाल',
    'बचाओ',
    'मदद',
    'एसओएस',
    'एम्बुलेंस',
    'इमरजेंसी',
    'वाचवा',
  ];
  if (sosKeywords.some((kw) => q.includes(kw))) {
    return { intent: 'OPEN_SOS', rawTranscript: raw, confidence: 'high' };
  }

  // 2. Nearest / Calmest Ghat navigation
  const nearestGhatKeywords = [
    'nearest ghat',
    'closest ghat',
    'near ghat',
    'take me to the nearest',
    'take me to nearest',
    'calmest ghat',
    'safe ghat',
    'safest ghat',
    'best ghat',
    'holy dip route',
    'దగ్గరలో ఉన్న ఘాట్',
    'దగ్గర ఘాట్',
    'ఘాట్ కి తీసుకెళ్ళు',
    'సురక్షిత ఘాట్',
    'पास का घाट',
    'नजदीकी घाट',
    'सबसे पास घाट',
    'घाट ले चलो',
    'सुरक्षित घाट',
    'जवळचा घाट',
  ];
  if (
    nearestGhatKeywords.some((kw) => q.includes(kw)) ||
    ((q.includes('take me') || q.includes('navigate') || q.includes('route')) &&
      q.includes('ghat') &&
      (q.includes('near') || q.includes('close') || q.includes('safe')))
  ) {
    return { intent: 'NEAREST_GHAT', rawTranscript: raw, confidence: 'high' };
  }

  // 3. Specific Ghat match by name / Telugu / Hindi keyword
  for (const ghat of ghats) {
    const baseName = ghat.name.split('(')[0].trim().toLowerCase();
    const firstWord = baseName.split(' ')[0];
    const teName = ghat.teluguName.split('(')[0].trim().toLowerCase();
    const hiName = ghat.hindiName.split('(')[0].trim().toLowerCase();
    if (
      (baseName.length > 3 && q.includes(baseName)) ||
      (firstWord.length > 4 && q.includes(firstWord) && (q.includes('ghat') || q.includes('take me') || q.includes('navigate') || q.includes('go to') || q.includes('route'))) ||
      (teName.length > 3 && q.includes(teName)) ||
      (hiName.length > 3 && q.includes(hiName))
    ) {
      return {
        intent: 'SPECIFIC_GHAT',
        rawTranscript: raw,
        matchedGhat: ghat,
        confidence: 'high',
      };
    }
  }

  // 4. Offline Vector Map
  if (
    q.includes('offline map') ||
    q.includes('vector map') ||
    q.includes('without internet') ||
    q.includes('ఆఫ్‌లైన్ మ్యాప్') ||
    q.includes('ऑफ़लाइन मैप') ||
    q.includes('ऑफलाइन नकाशा')
  ) {
    return { intent: 'OPEN_OFFLINE_MAP', rawTranscript: raw, confidence: 'high' };
  }


  // 5. Live Routes / Map
  if (
    q.includes('live route') ||
    q.includes('open map') ||
    q.includes('walking route') ||
    q.includes('directions') ||
    q.includes('నడక దారి') ||
    q.includes('మ్యాప్') ||
    q.includes('रास्ता') ||
    q.includes('मानचित्र')
  ) {
    return { intent: 'OPEN_LIVE_ROUTES', rawTranscript: raw, confidence: 'high' };
  }

  // 6. Parking & Free Shuttles
  if (
    q.includes('parking') ||
    q.includes('shuttle') ||
    q.includes('bus') ||
    q.includes('పార్కింగ్') ||
    q.includes('బస్సు') ||
    q.includes('पार्किंग') ||
    q.includes('बस')
  ) {
    return { intent: 'OPEN_PARKING', rawTranscript: raw, confidence: 'high' };
  }

  // 7. Holy Dip E-Pass
  if (
    q.includes('pass') ||
    q.includes('ticket') ||
    q.includes('e-pass') ||
    q.includes('పాస్') ||
    q.includes('पास')
  ) {
    return { intent: 'OPEN_PASSES', rawTranscript: raw, confidence: 'high' };
  }

  // 8. Lost & Found
  if (
    q.includes('missing') ||
    q.includes('lost') ||
    q.includes('found') ||
    q.includes('తప్పిపోయిన') ||
    q.includes('खोया')
  ) {
    return { intent: 'OPEN_MISSING', rawTranscript: raw, confidence: 'high' };
  }

  // 9. Voice / Audio Alerts & Guide
  if (
    q.includes('audio') ||
    q.includes('mantra') ||
    q.includes('ఆడియో') ||
    q.includes('మంత్రం') ||
    q.includes('ऑडियो')
  ) {
    return { intent: 'OPEN_AUDIO', rawTranscript: raw, confidence: 'medium' };
  }

  if (q.includes('announcement') || q.includes('alert') || q.includes('ప్రకటన')) {
    return { intent: 'OPEN_TTS_ALERTS', rawTranscript: raw, confidence: 'medium' };
  }

  // 10. Iconic Mode toggle
  if (
    q.includes('iconic') ||
    q.includes('icon mode') ||
    q.includes('text mode') ||
    q.includes('చిత్ర మోడ్') ||
    q.includes('चित्र मोड')
  ) {
    return { intent: 'TOGGLE_ICONIC_MODE', rawTranscript: raw, confidence: 'high' };
  }

  // 11. Settings / Language
  if (q.includes('setting') || q.includes('language') || q.includes('సెట్టింగ్స్') || q.includes('सेटिंग्स')) {
    return { intent: 'OPEN_SETTINGS', rawTranscript: raw, confidence: 'high' };
  }

  // 12. Profile / Rituals / Journal
  if (q.includes('profile') || q.includes('ritual') || q.includes('journal') || q.includes('ప్రొఫైల్') || q.includes('प्रोफ़ाइल')) {
    return { intent: 'OPEN_PROFILE', rawTranscript: raw, confidence: 'high' };
  }

  // 13. General "take me to ghat" / home
  if (q.includes('ghat') || q.includes('home') || q.includes('ఘాట్') || q.includes('घाट')) {
    if (q.includes('take me') || q.includes('go to') || q.includes('route')) {
      return { intent: 'NEAREST_GHAT', rawTranscript: raw, confidence: 'medium' };
    }
    return { intent: 'OPEN_GHATS_HOME', rawTranscript: raw, confidence: 'medium' };
  }

  return { intent: 'UNKNOWN', rawTranscript: raw, confidence: 'low' };
}

export function buildVoiceConfirmationSpeech(
  intent: VoiceNavIntent,
  language: Language,
  ghat?: GhatSector,
  distanceLabel?: string
): { display: string; spoken: string; ttsLang: SafetyTtsLanguage } {
  const ttsLang: SafetyTtsLanguage =
    language === 'te' ? 'te' : language === 'hi' ? 'hi' : language === 'mr' ? 'mr' : 'en';

  const ghatName = ghat ? getLocalizedGhatName(ghat, language).split('(')[0].trim() : '';

  switch (intent) {
    case 'OPEN_SOS':
      return {
        ttsLang,
        display:
          language === 'te'
            ? 'అత్యవసర SOS సహాయం తెరుస్తోంది...'
            : language === 'hi'
            ? 'आपातकालीन SOS सहायता खोल रहा है...'
            : 'Opening Emergency SOS...',
        spoken:
          language === 'te'
            ? 'అత్యవసర SOS సహాయం తెరవబడింది. సహాయం కోసం బటన్ నొక్కండి లేదా 108 కు కాల్ చేయండి.'
            : language === 'hi'
            ? 'आपातकालीन एसओएस खुल गया है। मदद के लिए बटन दबाएं या 108 पर कॉल करें।'
            : 'Emergency SOS opened. Tap broadcast or call 108 immediately.',
      };
    case 'NEAREST_GHAT':
    case 'SPECIFIC_GHAT':
      return {
        ttsLang,
        display:
          language === 'te'
            ? `${ghatName} వైపు మార్గం (${distanceLabel || ''})`
            : language === 'hi'
            ? `${ghatName} का मार्ग (${distanceLabel || ''})`
            : `Navigating to ${ghatName}${distanceLabel ? ` (${distanceLabel})` : ''}`,
        spoken:
          language === 'te'
            ? `${ghatName} కు సురక్షిత మార్గం చూపిస్తున్నాము. వేచి ఉండే సమయం ${ghat?.waitTimeMins ?? 5} నిమిషాలు.`
            : language === 'hi'
            ? `${ghatName} के लिए सुरक्षित पैदल मार्ग खोल रहे हैं। प्रतीक्षा समय लगभग ${ghat?.waitTimeMins ?? 5} मिनट है।`
            : `Navigating to ${ghatName}. Wait time is ${ghat?.waitTimeMins ?? 5} minutes. Follow the safe one-way corridor.`,
      };
    case 'OPEN_OFFLINE_MAP':
      return {
        ttsLang,
        display: 'Opening Offline Vector Map',
        spoken:
          language === 'te'
            ? 'ఆఫ్‌లైన్ వెక్టర్ మ్యాప్ తెరవబడింది.'
            : language === 'hi'
            ? 'ऑफ़लाइन वेक्टर मैप खुल गया है।'
            : 'Offline vector tile map opened.',
      };
    case 'OPEN_EMERGENCY_GUIDE':
      return {
        ttsLang,
        display: 'Opening Offline Emergency Guide',
        spoken:
          language === 'te'
            ? 'ఆఫ్‌లైన్ అత్యవసర గైడ్ తెరవబడింది.'
            : language === 'hi'
            ? 'ऑफ़लाइन आपातकालीन गाइड खुल गई है।'
            : 'Offline Emergency Guide opened.',
      };
    case 'OPEN_LIVE_ROUTES':
      return {
        ttsLang,
        display: 'Opening Walking & Road Map',
        spoken:
          language === 'te'
            ? 'నడక మరియు రోడ్డు మ్యాప్ తెరవబడింది.'
            : language === 'hi'
            ? 'पैदल और सड़क मानचित्र खुल गया है।'
            : 'Walking routes and live map opened.',
      };
    case 'OPEN_PARKING':
      return {
        ttsLang,
        display: 'Opening Parking & Free Shuttles',
        spoken:
          language === 'te'
            ? 'పార్కింగ్ మరియు ఉచిత బస్సుల వివరాలు తెరవబడ్డాయి.'
            : language === 'hi'
            ? 'पार्किंग और मुफ़्त शटल बस सेवा खुल गई है।'
            : 'Opening parking lots and free shuttle bus tracker.',
      };
    case 'OPEN_PASSES':
      return {
        ttsLang,
        display: 'Opening Holy Dip E-Passes',
        spoken:
          language === 'te'
            ? 'మీ ఉచిత స్నాన పాస్‌లు తెరవబడ్డాయి.'
            : language === 'hi'
            ? 'आपका मुफ़्त स्नान ई-पास खुल गया है।'
            : 'Opening your holy dip E-Passes.',
      };
    case 'OPEN_MISSING':
      return {
        ttsLang,
        display: 'Opening Lost & Found Help Desk',
        spoken:
          language === 'te'
            ? 'తప్పిపోయిన వారి సహాయ కేంద్రం తెరవబడింది.'
            : language === 'hi'
            ? 'खोया-पाया सहायता केंद्र खुल गया है।'
            : 'Opening Lost and Found help portal.',
      };
    case 'OPEN_AUDIO':
      return {
        ttsLang,
        display: 'Opening Sacred Audio Guide',
        spoken: 'Opening sacred audio guide.',
      };
    case 'OPEN_TTS_ALERTS':
      return {
        ttsLang,
        display: 'Opening Voice Safety Announcements',
        spoken: 'Opening voice safety announcements.',
      };
    case 'OPEN_PROFILE':
      return {
        ttsLang,
        display: 'Opening My Pilgrim Profile',
        spoken: 'Opening your pilgrim profile and rituals.',
      };
    case 'OPEN_SETTINGS':
      return {
        ttsLang,
        display: 'Opening Settings & Language',
        spoken: 'Opening settings and language options.',
      };
    case 'TOGGLE_ICONIC_MODE':
      return {
        ttsLang,
        display: 'Toggling Iconic Mode',
        spoken: 'Switching display mode.',
      };
    case 'OPEN_GHATS_HOME':
      return {
        ttsLang,
        display: 'Opening Ghats & Pilgrim Help',
        spoken: 'Showing all Ghats and Pilgrim Help.',
      };
    default:
      return {
        ttsLang,
        display:
          language === 'te'
            ? 'దయచేసి "సమీప ఘాట్ కి తీసుకెళ్ళు" లేదా "SOS తెరువు" అని చెప్పండి.'
            : language === 'hi'
            ? 'कृपया "नजदीकी घाट ले चलो" या "एसओएस खोलो" बोलें।'
            : 'Try saying "Take me to the nearest Ghat" or "Open SOS".',
        spoken:
          language === 'te'
            ? 'క్షమించండి, అర్థం కాలేదు. దగ్గరలో ఉన్న ఘాట్ లేదా ఎస్ఓఎస్ అని చెప్పండి.'
            : language === 'hi'
            ? 'क्षमा करें, समझ नहीं आया। कृपया नजदीकी घाट या एसओएस बोलें।'
            : 'Command not recognized. Try saying Take me to the nearest Ghat or Open SOS.',
      };
  }
}

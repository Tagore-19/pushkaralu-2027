import express, { Request, Response } from 'express';
import dotenv from 'dotenv';
import path from 'path';
import { fileURLToPath } from 'url';
import { GoogleGenAI, Type } from '@google/genai';
import {
  addSseClient,
  findServerPass,
  getAuthorityBootstrap,
  getCustomerRecords,
  getLiveBootstrap,
  listAuthorityOfficers,
  lookupAuthorityOfficer,
  removeAuthorityOfficer,
  removeServerPass,
  saveServerIncident,
  saveServerMissingPerson,
  saveServerPass,
  updateServerGhatControl,
  updateServerIncidentStatus,
  updateServerMissingStatus,
  upsertAuthorityOfficer,
  verifyServerPass,
} from './src/server/liveStore';
import {
  type AuthorityRequest,
  createRequireAuthorityMiddleware,
  verifyFirebaseBearerToken,
} from './src/server/authorityAuth';
import { createOpenSourceZipBuffer } from './src/server/opensourceBundle';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const port = parseInt(process.env.PORT || '3000', 10);

app.use(express.json({ limit: '4mb' }));

// Initialize Gemini SDK with User-Agent header per standard guidance
const ai = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY || '',
  httpOptions: {
    timeout: 25000,
    headers: {
      'User-Agent': 'aistudio-build',
    },
  },
});

async function generateWithTransientRetry<T>(fn: () => Promise<T>, maxAttempts = 2): Promise<T> {
  let lastError: unknown;
  for (let attempt = 0; attempt < maxAttempts; attempt += 1) {
    try {
      return await fn();
    } catch (err: any) {
      lastError = err;
      const code = Number(err?.status || err?.statusCode) || 0;
      const msg = String(err?.message || '');
      const isTransient =
        code === 503 ||
        code === 502 ||
        code === 504 ||
        code === 429 ||
        msg.includes('"code":503') ||
        msg.includes('UNAVAILABLE');
      if (!isTransient || attempt === maxAttempts - 1) {
        throw err;
      }
      await new Promise((r) => setTimeout(r, 350 * Math.pow(2, attempt)));
    }
  }
  throw lastError;
}

const requireAuthority = createRequireAuthorityMiddleware(lookupAuthorityOfficer);

// Health check endpoint
app.get('/api/health', (_req: Request, res: Response) => {
  res.json({
    status: 'healthy',
    timestamp: new Date().toISOString(),
    aiConfigured: Boolean(process.env.GEMINI_API_KEY),
  });
});

// Unified Session Verification for Customer (Pilgrim) & Developer (Authority) Portals
app.get('/api/auth/session', async (req: Request, res: Response) => {
  const verified = await verifyFirebaseBearerToken(req.headers.authorization);
  if (!verified) {
    return res.status(401).json({
      authenticated: false,
      error: 'Sign in with a verified Google account to access authenticated portal features.',
    });
  }
  const officer = lookupAuthorityOfficer(verified.email);
  const isAuthority = Boolean(officer && officer.active);
  return res.json({
    authenticated: true,
    user: verified,
    portalRole: isAuthority ? 'developer' : 'customer',
    isAuthority,
    officer: isAuthority ? officer : null,
  });
});

// Customer (Pilgrim) Private Records Endpoint (passes, SOS reports, lost & found owned by caller)
app.get('/api/customer/my-records', async (req: Request, res: Response) => {
  const verified = await verifyFirebaseBearerToken(req.headers.authorization);
  if (!verified) {
    return res.status(401).json({ error: 'Customer authentication required.' });
  }
  return res.json({
    uid: verified.uid,
    email: verified.email,
    ...getCustomerRecords(verified.uid),
  });
});

// Authority Session Verification & RBAC Management Routes
app.get('/api/authority/session', async (req: Request, res: Response) => {
  const verified = await verifyFirebaseBearerToken(req.headers.authorization);
  if (!verified) {
    return res.status(401).json({ authorized: false, error: 'Missing or invalid Firebase ID token' });
  }
  const officer = lookupAuthorityOfficer(verified.email);
  if (!officer || !officer.active) {
    return res.status(403).json({
      authorized: false,
      email: verified.email,
      error: `Account ${verified.email} is not on the authorized Authority roster.`,
    });
  }
  return res.json({ authorized: true, user: verified, officer });
});

app.get('/api/authority/bootstrap', requireAuthority, (_req: AuthorityRequest, res: Response) => {
  return res.json(getAuthorityBootstrap());
});

app.get('/api/authority/officers', requireAuthority, (_req: AuthorityRequest, res: Response) => {
  return res.json({ officers: listAuthorityOfficers() });
});

app.post('/api/authority/officers', requireAuthority, (req: AuthorityRequest, res: Response) => {
  const caller = req.verifiedUser ? lookupAuthorityOfficer(req.verifiedUser.email) : null;
  if (!caller || caller.role !== 'super_admin') {
    return res.status(403).json({ error: 'Only Chief Authority Commander can modify the officer roster.' });
  }
  const { email, displayName, role, agency, assignedGhat, active } = req.body || {};
  if (!email || typeof email !== 'string' || !email.includes('@')) {
    return res.status(400).json({ error: 'Valid official email address is required.' });
  }
  const allowedRoles = ['super_admin', 'commander', 'gate_volunteer', 'medical_officer'];
  const allowedAgencies = [
    'police_sdrf',
    'health_medical',
    'municipal_corporation',
    'transport_apsrtc',
    'endowments_temple',
  ];
  const saved = upsertAuthorityOfficer({
    email: email.trim().toLowerCase(),
    displayName: typeof displayName === 'string' && displayName.trim() ? displayName.trim().slice(0, 100) : email.split('@')[0],
    role: allowedRoles.includes(role) ? role : 'gate_volunteer',
    agency: allowedAgencies.includes(agency) ? agency : 'police_sdrf',
    assignedGhat: typeof assignedGhat === 'string' ? assignedGhat.slice(0, 100) : 'Pushkar Main Ghat',
    active: active !== false,
    addedBy: caller.email,
  });
  return res.status(201).json({ officer: saved, officers: listAuthorityOfficers() });
});

app.delete('/api/authority/officers/:email', requireAuthority, (req: AuthorityRequest, res: Response) => {
  const caller = req.verifiedUser ? lookupAuthorityOfficer(req.verifiedUser.email) : null;
  if (!caller || caller.role !== 'super_admin') {
    return res.status(403).json({ error: 'Only Chief Authority Commander can remove officers.' });
  }
  const targetEmail = decodeURIComponent(String(req.params.email || '')).trim().toLowerCase();
  const removed = removeAuthorityOfficer(targetEmail);
  if (!removed) {
    return res.status(400).json({ error: 'Cannot remove Chief Authority or officer not found.' });
  }
  return res.json({ deleted: true, email: targetEmail, officers: listAuthorityOfficers() });
});

app.get('/api/authority/export-zip', requireAuthority, async (req: AuthorityRequest, res: Response) => {
  const caller = req.verifiedUser ? lookupAuthorityOfficer(req.verifiedUser.email) : null;
  if (!caller || caller.role !== 'super_admin') {
    return res.status(403).json({ error: 'Only Chief Authority Commander can export the open-source bundle.' });
  }
  try {
    const { buffer, fileCount } = await createOpenSourceZipBuffer(process.cwd());
    res.setHeader('Content-Type', 'application/zip');
    res.setHeader('Content-Disposition', 'attachment; filename="pushkar-sahayak-opensource-github.zip"');
    res.setHeader('X-Bundle-File-Count', String(fileCount));
    res.setHeader('Cache-Control', 'no-store');
    return res.send(buffer);
  } catch (err: any) {
    console.error('Failed to generate open-source ZIP bundle:', err);
    return res.status(500).json({ error: 'Unable to generate open-source ZIP archive right now.' });
  }
});

app.post('/api/authority/ghat-control', requireAuthority, (req: AuthorityRequest, res: Response) => {
  const { activeSurgeName, vipHoldbackActive, diversionActive, ghatId, ghatOverride } = req.body || {};

  let sanitizedOverride: Record<string, any> | undefined;
  if (typeof ghatId === 'string' && ghatId.trim() && ghatOverride && typeof ghatOverride === 'object') {
    const allowedGates = ['open', 'pulsed_entry', 'closed_full', 'vip_hold'];
    const allowedChanging = ['available', 'busy', 'full'];
    const allowedToilets = ['clean', 'busy', 'maintenance'];
    const allowedWater = ['available', 'low'];
    const allowedFood = ['serving', 'closed'];

    sanitizedOverride = {};
    if (allowedGates.includes(ghatOverride.gateState)) {
      sanitizedOverride.gateState = ghatOverride.gateState;
    }
    if (typeof ghatOverride.bathingSuspended === 'boolean') {
      sanitizedOverride.bathingSuspended = ghatOverride.bathingSuspended;
    }
    if (typeof ghatOverride.riverFlowCumecs === 'number' && Number.isFinite(ghatOverride.riverFlowCumecs)) {
      sanitizedOverride.riverFlowCumecs = Math.max(0, Math.min(500000, Math.round(ghatOverride.riverFlowCumecs)));
    }
    if (typeof ghatOverride.sdrfBoatsDeployed === 'number' && Number.isFinite(ghatOverride.sdrfBoatsDeployed)) {
      sanitizedOverride.sdrfBoatsDeployed = Math.max(0, Math.min(100, Math.round(ghatOverride.sdrfBoatsDeployed)));
    }
    if (typeof ghatOverride.volunteersOnDuty === 'number' && Number.isFinite(ghatOverride.volunteersOnDuty)) {
      sanitizedOverride.volunteersOnDuty = Math.max(0, Math.min(2000, Math.round(ghatOverride.volunteersOnDuty)));
    }
    if (ghatOverride.amenitiesStatus && typeof ghatOverride.amenitiesStatus === 'object') {
      const a = ghatOverride.amenitiesStatus;
      sanitizedOverride.amenitiesStatus = {
        ...(allowedChanging.includes(a.ladiesChanging) ? { ladiesChanging: a.ladiesChanging } : {}),
        ...(allowedToilets.includes(a.toilets) ? { toilets: a.toilets } : {}),
        ...(allowedWater.includes(a.drinkingWaterOrs) ? { drinkingWaterOrs: a.drinkingWaterOrs } : {}),
        ...(allowedFood.includes(a.annadanamFood) ? { annadanamFood: a.annadanamFood } : {}),
        ...(typeof a.wheelchairsAvailable === 'number' && Number.isFinite(a.wheelchairsAvailable)
          ? { wheelchairsAvailable: Math.max(0, Math.min(200, Math.round(a.wheelchairsAvailable))) }
          : {}),
      };
    }
  }

  const updated = updateServerGhatControl(
    {
      ...(activeSurgeName !== undefined ? { activeSurgeName: activeSurgeName ? String(activeSurgeName).slice(0, 120) : null } : {}),
      ...(typeof vipHoldbackActive === 'boolean' ? { vipHoldbackActive } : {}),
      ...(typeof diversionActive === 'boolean' ? { diversionActive } : {}),
      ...(typeof ghatId === 'string' && ghatId.trim() && sanitizedOverride
        ? { ghatId: ghatId.trim().slice(0, 64), ghatOverride: sanitizedOverride }
        : {}),
    },
    req.verifiedUser?.email || 'command'
  );
  return res.json({ ghatControl: updated });
});

// Live Full-Stack Bootstrap State (PII masked for public pilgrim clients)
app.get('/api/live/bootstrap', (_req: Request, res: Response) => {
  res.json(getLiveBootstrap());
});

// Real-Time Server-Sent Events (SSE) Stream for Pilgrim & Command Clients
app.get('/api/live/stream', (req: Request, res: Response) => {
  res.setHeader('Content-Type', 'text/event-stream');
  res.setHeader('Cache-Control', 'no-cache, no-transform');
  res.setHeader('Connection', 'keep-alive');
  res.flushHeaders?.();

  res.write(`event: connected\ndata: ${JSON.stringify({ serverTime: new Date().toISOString() })}\n\n`);
  addSseClient(res);

  const heartbeat = setInterval(() => {
    try {
      res.write(`event: ping\ndata: ${JSON.stringify({ t: Date.now() })}\n\n`);
    } catch {
      clearInterval(heartbeat);
    }
  }, 25000);

  req.on('close', () => {
    clearInterval(heartbeat);
  });
});

// Full-Stack Holy Dip Pass Issuance, Deletion & Gate QR Verification
app.post('/api/passes', async (req: Request, res: Response) => {
  const pass = req.body;
  if (!pass || typeof pass.id !== 'string' || typeof pass.pilgrimName !== 'string') {
    return res.status(400).json({ error: 'Valid pass payload with id and pilgrimName is required' });
  }
  const verified = await verifyFirebaseBearerToken(req.headers.authorization);
  const { userId: _ignoredUserId, ...rest } = pass;
  const saved = saveServerPass({
    ...rest,
    ...(verified ? { userId: verified.uid } : {}),
  });
  return res.status(201).json({ pass: saved });
});

app.delete('/api/passes/:id', async (req: Request, res: Response) => {
  const passId = String(req.params.id || '');
  const existing = findServerPass(passId);
  if (existing?.userId) {
    const verified = await verifyFirebaseBearerToken(req.headers.authorization);
    if (!verified) {
      return res.status(401).json({ error: 'Sign in required to cancel an account-owned pass.' });
    }
    const officer = lookupAuthorityOfficer(verified.email);
    if (existing.userId !== verified.uid && !(officer && officer.active)) {
      return res.status(403).json({ error: 'You do not have permission to remove this pass.' });
    }
  }
  const deleted = removeServerPass(passId);
  return res.json({ deleted, id: passId });
});

app.post('/api/passes/verify', requireAuthority, (req: AuthorityRequest, res: Response) => {
  const { rawInput, selectedGhatId, gateStation, volunteerName } = req.body || {};
  if (!rawInput || typeof rawInput !== 'string') {
    return res.status(400).json({ error: 'rawInput code or QR payload is required' });
  }
  const officer = req.verifiedUser ? lookupAuthorityOfficer(req.verifiedUser.email) : null;
  const result = verifyServerPass({
    rawInput,
    selectedGhatId: typeof selectedGhatId === 'string' ? selectedGhatId : undefined,
    gateStation: typeof gateStation === 'string' ? gateStation : officer?.assignedGhat,
    volunteerName: typeof volunteerName === 'string' ? volunteerName : officer?.displayName || req.verifiedUser?.email,
  });
  return res.json(result);
});

// Full-Stack Lost & Found Reporting (Pilgrim submission open; Authority status update protected)
app.post('/api/lost-found', async (req: Request, res: Response) => {
  const person = req.body;
  if (!person || typeof person.id !== 'string' || typeof person.name !== 'string') {
    return res.status(400).json({ error: 'Valid missing person payload is required' });
  }
  const verified = await verifyFirebaseBearerToken(req.headers.authorization);
  const { reporterUid: _ignoredReporterUid, ...rest } = person;
  const saved = saveServerMissingPerson({
    ...rest,
    ...(verified ? { reporterUid: verified.uid } : {}),
  });
  return res.status(201).json({ person: saved });
});

app.patch('/api/lost-found/:id', requireAuthority, (req: AuthorityRequest, res: Response) => {
  const status = req.body?.status;
  if (status !== 'searching' && status !== 'located' && status !== 'reunited') {
    return res.status(400).json({ error: 'Invalid status value' });
  }
  const updated = updateServerMissingStatus(String(req.params.id || ''), status);
  return res.json({ updated, id: req.params.id });
});

// Full-Stack SOS Distress Dispatch (Pilgrim SOS open; Command QRT dispatch/resolve protected)
app.post('/api/sos', async (req: Request, res: Response) => {
  const incident = req.body;
  if (!incident || typeof incident.id !== 'string') {
    return res.status(400).json({ error: 'Valid incident payload is required' });
  }
  const verified = await verifyFirebaseBearerToken(req.headers.authorization);
  const { reporterUid: _ignoredReporterUid, ...rest } = incident;
  const saved = saveServerIncident({
    ...rest,
    ...(verified ? { reporterUid: verified.uid } : {}),
  });
  return res.status(201).json({ incident: saved, helpline: '108 / 112 / 1077' });
});

app.patch('/api/sos/:id', requireAuthority, (req: AuthorityRequest, res: Response) => {
  const { status, assignedUnit } = req.body || {};
  const allowedStatuses = ['reported', 'dispatched', 'en_route', 'on_scene', 'resolved'];
  if (status !== undefined && !allowedStatuses.includes(status)) {
    return res.status(400).json({ error: 'Invalid incident status' });
  }
  const updated = updateServerIncidentStatus(String(req.params.id || ''), {
    ...(status ? { status } : {}),
    ...(typeof assignedUnit === 'string' ? { assignedUnit: assignedUnit.slice(0, 100) } : {}),
  });
  return res.json({ updated, id: req.params.id });
});

// 1. Crowd Anomaly & Stampede Risk Assessment Endpoint (Authority Command Only)
function buildCrowdAnomalyFallback(params: {
  density: number;
  capacity: number;
  currentCount: number;
}) {
  const { density, capacity, currentCount } = params;
  const safeCap = Math.max(1, capacity || 1000);
  const isCritical = density >= 4.0 || currentCount / safeCap >= 0.88;
  const isWarning = density >= 2.5 || currentCount / safeCap >= 0.70;
  return {
    riskLevel: isCritical ? 'CRITICAL_SURGE' : isWarning ? 'ELEVATED_RISK' : 'NOMINAL_FLOW',
    riskScore: Math.min(100, Math.round((currentCount / safeCap) * 70 + (density / 5) * 30)),
    primaryHazard: isCritical
      ? 'High-density pinch-point at bathing steps and exit stairways.'
      : isWarning
      ? 'Steady influx nearing safe holding threshold; rate of exit slower than entry.'
      : 'Orderly holy dip movement within safe buffer guidelines.',
    immediateAction: isCritical
      ? 'Halt entry barricades at Sector-A access road. Direct inbound streams toward Saraswati & Markandeya Ghats. Deploy SDRF team to clear egress corridor.'
      : isWarning
      ? 'Activate staggered 50-person holding pens. Increase loudspeaker announcements to encourage quick 3-dip turnover.'
      : 'Maintain nominal 2-way barrier separation and lifeguard watch on boat line.',
    diversionRecommendation: isCritical
      ? 'Divert 60% of oncoming pedestrian volume via Municipal Office Link Road to Saraswati Ghat (current wait time: 8 mins).'
      : 'Keep secondary bypass gates on standby.',
    crowdPsychologyNote: 'Keep voice broadcasts calm, polite, and reassuring to prevent sudden backward rushes.',
  };
}

app.post('/api/crowd/analyze-anomaly', requireAuthority, async (req: AuthorityRequest, res: Response) => {
  const { ghatName, density = 1.5, capacity = 5000, currentCount = 1500, inflowRate, reportedIncidents, weather } = req.body || {};
  try {
    if (!process.env.GEMINI_API_KEY) {
      return res.json(buildCrowdAnomalyFallback({ density: Number(density) || 1.5, capacity: Number(capacity) || 5000, currentCount: Number(currentCount) || 1500 }));
    }

    const prompt = `You are the Chief Disaster Management and Crowd Safety AI for mass pilgrimages like Godavari Pushkaralu (Rajahmundry) and Maha Kumbh.
Analyze this real-time telemetry snapshot:
- Ghat Location: ${ghatName || 'Pushkar Main Ghat'}
- Density: ${density} people/m² (Dangerous stampede threshold is 4.0+ people/m²)
- Capacity: ${capacity} pilgrims | Current Occupancy: ${currentCount} (${Math.round((currentCount / Math.max(1, capacity)) * 100)}%)
- Inflow Rate: ${inflowRate || 120} pilgrims/min
- Reported Incidents: ${JSON.stringify(reportedIncidents || [])}
- Weather/Time: ${weather || 'Hot daytime, 34°C, peak holy dip muhurat'}

Generate a strict JSON response with:
{
  "riskLevel": "NOMINAL_FLOW" | "ELEVATED_RISK" | "CRITICAL_SURGE",
  "riskScore": number (0-100),
  "primaryHazard": "1 concise sentence describing the exact physical bottleneck risk",
  "immediateAction": "2 actionable sentences of police/SDRF command orders",
  "diversionRecommendation": "Exact routing recommendation to alternate ghats",
  "crowdPsychologyNote": "Brief crowd behavioral guidance for volunteer announcements"
}`;

    const response = await generateWithTransientRetry(() =>
      ai.models.generateContent({
        model: 'gemini-4-hydrogen',
        contents: prompt,
        config: {
          responseMimeType: 'application/json',
        },
      })
    );

    const parsed = JSON.parse(response.text || '{}');
    return res.json(parsed);
  } catch (error: any) {
    console.warn('Crowd anomaly AI fallback invoked:', error?.message);
    return res.json({
      ...buildCrowdAnomalyFallback({
        density: Number(density) || 1.5,
        capacity: Number(capacity) || 5000,
        currentCount: Number(currentCount) || 1500,
      }),
      fallbackUsed: true,
    });
  }
});

// 2. Multilingual Public Address (PA) and Pilgrim Advisory Endpoint (Authority Command Only)
function buildAnnouncementFallback(targetGhat: string | undefined, targetLanguage: string | undefined) {
  const fallbacks: Record<string, any> = {
    te: {
      announcement: `భక్తులందరికీ విజ్ఞప్తి: ${targetGhat || 'పుష్కర ఘాట్'} వద్ద రద్దీ ఎక్కువగా ఉంది. దయచేసి సరస్వతి లేదా మార్కండేయ ఘాట్ వైపు మళ్లండి. అక్కడ పవిత్ర స్నానానికి నీటి సౌకర్యం మరియు తక్కువ సమయం పడుతుంది. చిన్నపిల్లల చేతులు వదలకండి.`,
      chime: 'DING_DONG_HARMONIC',
      audioDurationEst: '15s',
    },
    hi: {
      announcement: `सभी श्रद्धालु ध्यान दें: ${targetGhat || 'मुख्य घाट'} पर भीड़ बढ़ रही है। कृपया निकटवर्ती सरस्वती अथवा मार्कंडेय घाट की ओर प्रस्थान करें। भगदड़ से बचें और स्वयंसेवकों के निर्देशों का पालन करें।`,
      chime: 'DING_DONG_HARMONIC',
      audioDurationEst: '14s',
    },
    en: {
      announcement: `Attention pilgrims: ${targetGhat || 'Pushkar Ghat'} is currently at high capacity. For your safety, please proceed smoothly toward Saraswati Ghat or Markandeya Ghat where wait times are under 10 minutes. Hold hands with children and elders.`,
      chime: 'DING_DONG_HARMONIC',
      audioDurationEst: '12s',
    },
  };
  const langKey = targetLanguage === 'te' ? 'te' : targetLanguage === 'hi' ? 'hi' : 'en';
  return fallbacks[langKey];
}

app.post('/api/advisory/generate-announcement', requireAuthority, async (req: AuthorityRequest, res: Response) => {
  const { messageType, targetGhat, details, targetLanguage } = req.body || {};
  try {
    if (!process.env.GEMINI_API_KEY) {
      return res.json(buildAnnouncementFallback(targetGhat, targetLanguage));
    }

    const prompt = `You are the Public Announcement Voice System for Godavari Pushkaralu and Maha Kumbh.
Create a polite, crystal-clear, commanding yet soothing crowd announcement for megaphone and PA speaker towers.
Type: ${messageType || 'CROWD_DIVERSION'}
Target Ghat: ${targetGhat || 'Pushkar Main Ghat'}
Context: ${details || 'High density at main steps, directing devotees to adjacent safe ghats'}
Language requested: ${targetLanguage === 'te' ? 'Telugu (తెలుగు)' : targetLanguage === 'hi' ? 'Hindi (हिंदी)' : 'English'}

Respond with JSON:
{
  "announcement": "Clear speech script in the requested language (using native script for Telugu or Hindi)",
  "englishTranslation": "English translation if Telugu/Hindi",
  "recommendedCadence": "Repeat every 3 minutes",
  "urgency": "NORMAL" | "HIGH" | "EMERGENCY"
}`;

    const response = await generateWithTransientRetry(() =>
      ai.models.generateContent({
        model: 'gemini-4-hydrogen',
        contents: prompt,
        config: {
          responseMimeType: 'application/json',
        },
      })
    );

    const parsed = JSON.parse(response.text || '{}');
    return res.json(parsed);
  } catch (error: any) {
    console.warn('Advisory generation fallback invoked:', error?.message);
    return res.json({
      ...buildAnnouncementFallback(targetGhat, targetLanguage),
      fallbackUsed: true,
    });
  }
});

// 3. Google Maps Grounding Endpoint
app.post('/api/maps/grounded-ghats', async (req: Request, res: Response) => {
  try {
    const { query: searchQuery, latitude, longitude } = req.body || {};
    const lat = typeof latitude === 'number' ? latitude : 16.9891;
    const lng = typeof longitude === 'number' ? longitude : 81.7774;

    if (!process.env.GEMINI_API_KEY) {
      return res.json({
        summary: 'Verified holy bathing ghats, satellite parking hubs, and emergency relief camps along the Godavari River embankment in Rajahmundry.',
        places: [
          { title: 'Kotilingala Ghat, Rajahmundry', uri: 'https://maps.google.com/?q=Kotilingala+Ghat+Rajahmundry' },
          { title: 'Pushkar Ghat, Main Heritage Road', uri: 'https://maps.google.com/?q=Pushkar+Ghat+Rajahmundry' },
          { title: 'Saraswati Ghat, South Bund Road', uri: 'https://maps.google.com/?q=Saraswati+Ghat+Rajahmundry' },
          { title: 'Dowleswaram Barrage & Cotton Museum', uri: 'https://maps.google.com/?q=Dowleswaram+Barrage+Rajahmundry' },
        ],
      });
    }

    const response = await generateWithTransientRetry(() =>
      ai.models.generateContent({
        model: 'gemini-4-hydrogen',
        contents:
          searchQuery ||
          'Find accurate pilgrim access points, nearest parking, and navigation links for Pushkar Ghat, Kotilingala Ghat, and Saraswati Ghat in Rajahmundry Andhra Pradesh.',
        config: {
          tools: [{ googleMaps: {} }],
          toolConfig: {
            retrievalConfig: {
              latLng: {
                latitude: lat,
                longitude: lng,
              },
            },
          },
        },
      })
    );

    const chunks = response.candidates?.[0]?.groundingMetadata?.groundingChunks || [];
    const places = chunks
      .filter((c: any) => c.maps)
      .map((c: any) => ({
        title: c.maps.title || 'Sacred River Pilgrimage Location',
        uri: c.maps.uri || '',
        placeAnswerSources: c.maps.placeAnswerSources || null,
      }));

    return res.json({
      summary: response.text,
      places,
    });
  } catch (error: any) {
    console.warn('Maps grounding fallback invoked:', error?.message);
    return res.json({
      summary: 'Verified sacred river bathing ghats, satellite parking hubs, and emergency relief camps along the Godavari River embankment in Rajahmundry.',
      places: [
        { title: 'Kotilingala Ghat, Rajahmundry', uri: 'https://maps.google.com/?q=Kotilingala+Ghat+Rajahmundry' },
        { title: 'Pushkar Ghat, Main Heritage Road', uri: 'https://maps.google.com/?q=Pushkar+Ghat+Rajahmundry' },
        { title: 'Saraswati Ghat, South Bund Road', uri: 'https://maps.google.com/?q=Saraswati+Ghat+Rajahmundry' },
        { title: 'Dowleswaram Barrage & Cotton Museum', uri: 'https://maps.google.com/?q=Dowleswaram+Barrage+Rajahmundry' },
      ],
      notice: 'Serving verified offline geocoded points.',
    });
  }
});

// 4. Multilingual TTS (Text-to-Speech) for Elderly & Vision-Impaired Pilgrims
app.post('/api/tts/speak', async (req: Request, res: Response) => {
  try {
    const { text, language, voiceName } = req.body || {};
    if (!text || typeof text !== 'string') {
      return res.status(400).json({ error: 'Text is required for TTS' });
    }

    if (!process.env.GEMINI_API_KEY) {
      // Deterministic signal to use browser SpeechSynthesis
      return res.json({
        fallbackToWebSpeech: true,
        text,
        language: language || 'te',
        message: 'No GEMINI_API_KEY configured; fallback to browser speech synthesis',
      });
    }

    const languageNames: Record<string, string> = {
      te: 'Telugu',
      hi: 'Hindi',
      mr: 'Marathi',
      en: 'Indian English',
    };
    const targetLangName = languageNames[language] || 'Telugu';

    // gemini-3.8-flash-lite-tts is the standard model for TTS per SKILL.md
    const response = await ai.models.generateContent({
      model: 'gemini-3.8-flash-lite-tts',
      contents: [
        {
          role: 'user',
          parts: [
            {
              text: text,
              speechMetadata: {
                style: `Clear, compassionate, loud official public safety announcement in ${targetLangName} for elderly and vision-impaired pilgrims at the Godavari Pushkaralu river festival. Speak slowly and distinctly.`,
              },
            },
          ],
        },
      ],
      config: {
        responseModalities: ['AUDIO'],
        speechConfig: {
          voiceConfig: {
            prebuiltVoiceConfig: { voiceName: voiceName || 'Kore' },
          },
        },
      },
    });

    const base64Audio = response.candidates?.[0]?.content?.parts?.[0]?.inlineData?.data;
    if (!base64Audio) {
      return res.json({
        fallbackToWebSpeech: true,
        text,
        language: language || 'te',
        message: 'No audio stream returned; fallback to browser speech synthesis',
      });
    }

    return res.json({
      audioBase64: base64Audio,
      mimeType: 'audio/wav',
      format: 'wav',
      language: language || 'te',
    });
  } catch (error: any) {
    console.error('Gemini TTS error:', error?.message);
    return res.json({
      fallbackToWebSpeech: true,
      text: req.body?.text,
      language: req.body?.language || 'te',
      error: error?.message || 'Server TTS error',
    });
  }
});

// 5. AI-Driven Sentiment Analysis & Threat Triage for SOS / Pilgrim Feedback
function buildSentimentFallback(text: string, ghatName?: string) {
  const lower = text.toLowerCase();

  const isPanic = /తోపులాట|ఊపిరాడట్లేదు|నెట్టేస్తున్నారు|stampede|crush|suffocat|भगदड़|दब रहे|पळापळ|చెం|choking|falling|died|dying/.test(
    lower
  );
  const isRumor = /బ్యారేజ్|గేట్లు|వరద|వాట్సాప్|rumor|fake|flood|dam breach|अफवाह|व्हाट्सएप|धवलेश्वरम|collapse|अफवा/.test(
    lower
  );
  const isInfra = /రెయిలింగ్|మెట్లు|కరెంట్|నీరు|లైట్లు|టాయిలెట్|barricade|railing|broken|slippery|water|leak|electric|सीढ़ी|रेलिंग|पाणी/.test(
    lower
  );
  const isMedical = /గుండెనొప్పి|ఛాతీ|కళ్లు తిరిగి|స్పృహ|faint|unconscious|heart|chest pain|bleeding|attack|dizzy|heatstroke|dehydrat|fracture|injur|medical|ambulance|चक्कर|बेहोश|हृदय/.test(
    lower
  );
  const isMissing = /తప్పిపోయిన|పిల్లవాడు|పాప|lost|missing|child|kid|खो गया|लापता|मुलगा|मुलगी/.test(
    lower
  );

  let category = 'general_feedback';
  let categoryLabel = 'General Pilgrim Feedback';
  let sentimentLevel = 'CALM_CONSTRUCTIVE';
  let panicScore = 25;
  let rumorProbability = 5;
  let escalationRisk = 'ROUTINE';
  let dispatchAgency = 'municipal_corporation';

  if (isPanic) {
    category = 'widespread_panic';
    categoryLabel = 'Widespread Stampede Risk';
    sentimentLevel = 'EXTREME_PANIC';
    panicScore = 92;
    rumorProbability = 8;
    escalationRisk = 'CRITICAL_URGENT';
    dispatchAgency = 'police_sdrf';
  } else if (isRumor) {
    category = 'viral_rumor';
    categoryLabel = 'Viral Rumor & Disinformation';
    sentimentLevel = 'UNCERTAIN_RUMOR';
    panicScore = 72;
    rumorProbability = 94;
    escalationRisk = 'HIGH_ELEVATED';
    dispatchAgency = 'police_sdrf';
  } else if (isInfra) {
    category = 'infrastructure_complaint';
    categoryLabel = 'Infrastructure Bottleneck / Hazard';
    sentimentLevel = 'FRUSTRATED_ANGER';
    panicScore = 55;
    rumorProbability = 2;
    escalationRisk = 'HIGH_ELEVATED';
    dispatchAgency = 'municipal_corporation';
  } else if (isMedical) {
    category = 'medical_emergency';
    categoryLabel = 'Acute Medical Emergency';
    sentimentLevel = 'HIGH_ANXIETY';
    panicScore = 80;
    rumorProbability = 1;
    escalationRisk = 'CRITICAL_URGENT';
    dispatchAgency = 'health_medical';
  } else if (isMissing) {
    category = 'missing_person';
    categoryLabel = 'Missing Child / Elder Separation';
    sentimentLevel = 'HIGH_ANXIETY';
    panicScore = 65;
    rumorProbability = 4;
    escalationRisk = 'HIGH_ELEVATED';
    dispatchAgency = 'police_sdrf';
  }

  return {
    category,
    categoryLabel,
    sentimentLevel,
    panicScore,
    rumorProbability,
    escalationRisk,
    keyEmotionKeywords: isPanic
      ? ['తోపులాట (stampede)', 'ఊపిరాడట్లేదు (choking)', 'surge']
      : isRumor
      ? ['వాట్సాప్ (viral rumor)', 'బ్యారేజ్ (barrage)', 'వరద (flood)']
      : isInfra
      ? ['బారికేడ్ (barricade)', 'రెయిలింగ్ (railing)', 'సమస్య (complaint)']
      : ['సహాయం (assistance needed)'],
    threatSummary: `Deterministic triage: ${categoryLabel} flagged near ${ghatName || 'Ghat perimeter'}.`,
    recommendedImmediateAction: isPanic
      ? 'Halt entry turnstiles, deploy QRT to open egress gates, broadcast calming PA message.'
      : isRumor
      ? 'Trigger PA Rumor Buster Chime immediately and release official confirmation video/audio.'
      : isInfra
      ? 'Dispatch rapid engineering squad to cordon and repair defect.'
      : 'Notify sector coordinator for on-site verification.',
    dispatchAgency,
    suggestedBroadcastResponse: {
      te: `భక్తులకు విజ్ఞప్తి: ${ghatName || 'ఈ ప్రదేశం'} వద్ద భద్రతా సిబ్బంది మరియు పోలీసులు పరిస్థితిని పర్యవేక్షిస్తున్నారు. దయచేసి ఎలాంటి తొందరపాటు లేకుండా శాంతియుతంగా ఉండండి.`,
      hi: `श्रद्धालुओं से अनुरोध: ${ghatName || 'इस घाट'} पर सुरक्षा दल तैनात हैं। कृपया शांति बनाए रखें और अफवाहों पर ध्यान न दें।`,
      en: `Attention pilgrims: Safety authorities are monitoring ${ghatName || 'this sector'}. Please remain calm and proceed in an orderly manner.`,
    },
  };
}

app.post('/api/sentiment/analyze-sos', async (req: Request, res: Response) => {
  const { text, ghatName, reportType, locationDetails } = req.body || {};
  if (!text || typeof text !== 'string') {
    return res.status(400).json({ error: 'Text is required for sentiment analysis' });
  }

  try {
    if (!process.env.GEMINI_API_KEY) {
      return res.json(buildSentimentFallback(text, ghatName));
    }

    const prompt = `You are the Chief Disaster Management and AI Sentiment Analyst for Godavari Pushkaralu and Maha Kumbh Mela.
Analyze this incoming emergency distress beacon or pilgrim grievance report:
Report Text: "${text}"
Ghat Location: ${ghatName || 'Unspecified Ghat'}
Report Type: ${reportType || 'sos_distress'}
Location Details: ${locationDetails || 'Steps / Holding Area'}

Assess whether this report indicates widespread panic, a viral rumor, an infrastructure failure, a medical emergency, a missing person, or general feedback.
Generate a strict JSON response with:
{
  "category": "widespread_panic" | "viral_rumor" | "infrastructure_complaint" | "medical_emergency" | "missing_person" | "general_feedback",
  "categoryLabel": "Short descriptive label (e.g., 'Widespread Stampede Risk', 'Viral Flood Disinformation', 'Damaged Safety Railing')",
  "sentimentLevel": "EXTREME_PANIC" | "HIGH_ANXIETY" | "FRUSTRATED_ANGER" | "UNCERTAIN_RUMOR" | "CALM_CONSTRUCTIVE",
  "panicScore": number between 0 and 100,
  "rumorProbability": number between 0 and 100,
  "escalationRisk": "CRITICAL_URGENT" | "HIGH_ELEVATED" | "MODERATE" | "ROUTINE",
  "keyEmotionKeywords": ["array", "of", "3-5", "detected", "emotional", "keywords"],
  "threatSummary": "Concise 1-sentence risk summary for incident commanders",
  "clusterWarning": "Optional warning if this represents a high-danger escalation cluster (or null)",
  "recommendedImmediateAction": "Specific, actionable police/SDRF/medical command instruction to resolve before escalation",
  "dispatchAgency": "police_sdrf" | "health_medical" | "municipal_corporation" | "transport_apsrtc" | "endowments_temple",
  "suggestedBroadcastResponse": {
    "te": "Calming reassuring announcement in Telugu script",
    "hi": "Calming reassuring announcement in Hindi script",
    "en": "Calming reassuring announcement in English"
  }
}`;

    const response = await generateWithTransientRetry(() =>
      ai.models.generateContent({
        model: 'gemini-4-hydrogen',
        contents: prompt,
        config: {
          responseMimeType: 'application/json',
        },
      })
    );

    const parsed = JSON.parse(response.text || '{}');
    return res.json(parsed);
  } catch (error: any) {
    console.warn('Sentiment analysis fallback invoked:', error?.message);
    return res.json({
      ...buildSentimentFallback(text, ghatName),
      fallbackUsed: true,
    });
  }
});

// 7. AI Crowd Dispersal Planner for High-Congestion Ghats (Authority Command Only)
app.post('/api/crowd/plan-dispersal', requireAuthority, async (req: AuthorityRequest, res: Response) => {
  const {
    ghatId,
    ghatName,
    currentDensity,
    currentCount,
    capacity,
    inflowRate,
    outflowRate,
    inflowThrottlingPct = 70,
    pinchPoints = [],
    adjacentGhats = [],
    targetDensity = 1.8,
    urgency = 'elevated',
  } = req.body || {};

  const densityNum = Number(currentDensity) || 3.8;
  const countNum = Number(currentCount) || 32000;
  const capacityNum = Number(capacity) || 35000;
  const targetDensityNum = Number(targetDensity) || 1.8;
  const throttlePct = Math.min(95, Math.max(25, Number(inflowThrottlingPct) || 70));
  const passThroughPct = 100 - throttlePct;
  const reductionNeededPct = Math.max(
    15,
    Math.round(((densityNum - targetDensityNum) / Math.max(densityNum, 0.5)) * 100)
  );
  const devoteesToRelocate = Math.max(500, Math.round(countNum * (reductionNeededPct / 100)));

  const primaryReceiver = adjacentGhats[0]?.name || 'Saraswati Ghat';
  const secondaryReceiver = adjacentGhats[1]?.name || 'Markandeya Ghat';
  const tertiaryReceiver = adjacentGhats[2]?.name || 'Dowleswaram Barrage Ghat';

  const formatIstTime = (baseDate: Date, offsetMins: number) => {
    const d = new Date(baseDate.getTime() + offsetMins * 60000);
    return d.toLocaleTimeString('en-IN', {
      timeZone: 'Asia/Kolkata',
      hour: '2-digit',
      minute: '2-digit',
      hour12: false,
    });
  };

  const now = new Date();
  const slot1End = densityNum >= 4.0 ? 15 : 10;
  const slot2End = slot1End + (throttlePct >= 75 ? 15 : 20);
  const slot3End = slot2End + (densityNum >= 4.0 ? 15 : 10);

  const slot1Window = `${formatIstTime(now, 0)} – ${formatIstTime(now, slot1End)} IST (+0–${slot1End}m)`;
  const slot2Window = `${formatIstTime(now, slot1End)} – ${formatIstTime(now, slot2End)} IST (+${slot1End}–${slot2End}m)`;
  const slot3Window = `${formatIstTime(now, slot2End)} – ${formatIstTime(now, slot3End)} IST (+${slot2End}–${slot3End}m)`;

  const buildFallbackPlan = () => {
    const planId = `DISP-${Date.now().toString().slice(-6)}`;
    return {
      planId,
      targetGhatId: ghatId || 'kotilingala-ghat',
      targetGhatName: ghatName || 'Kotilingala Ghat',
      startingDensity: densityNum,
      projectedFinalDensity: targetDensityNum,
      totalEstimatedDurationMinutes: slot3End,
      devoteesToRelocate,
      optimalClearingSlots: [
        {
          slotNumber: 1,
          timeWindow: slot1Window,
          phaseName: 'Inflow Barricade Throttling & Holding Pen Buffering',
          actionProtocol: `Restrict inbound pedestrian barricades at Entry Gate 1 and 2 by ${throttlePct}% (${passThroughPct}% pass-through). Divert oncoming flow to Northern Holding Enclosure and open Express Outflow Corridor 3 toward ${primaryReceiver}.`,
          tacticalGates: `Gate 1 (Throttled to ${passThroughPct}%), Gate 2 (Holding Pen), Gate 4 (Unrestricted Egress)`,
          targetDensityAtEnd: Number(Math.max(targetDensityNum, densityNum * 0.78).toFixed(1)),
          estimatedRelocatedCount: Math.round(devoteesToRelocate * 0.35),
          receiverGhatId: adjacentGhats[0]?.id || 'saraswati-ghat',
          receiverGhatName: primaryReceiver,
        },
        {
          slotNumber: 2,
          timeWindow: slot2Window,
          phaseName: 'Active Regulated Dispersal & Free Shuttle Deployment',
          actionProtocol: `Deploy 6 free electric shuttle buses at East Bund Station. PA teams guide bathed devotees toward ${primaryReceiver} and ${secondaryReceiver} highlighting zero waiting time and clean river steps.`,
          tacticalGates: 'East Bund Rapid Transit Corridor & South Riverbank Boardwalk',
          targetDensityAtEnd: Number(Math.max(targetDensityNum, densityNum * 0.55).toFixed(1)),
          estimatedRelocatedCount: Math.round(devoteesToRelocate * 0.45),
          receiverGhatId: adjacentGhats[1]?.id || 'markandeya-ghat',
          receiverGhatName: secondaryReceiver,
        },
        {
          slotNumber: 3,
          timeWindow: slot3Window,
          phaseName: 'Bathing Step Stabilization & Egress Normalization',
          actionProtocol: `Release buffered holding pen devotees in calibrated 150-person pulse batches every 2 minutes. Restore regular 1-way circulatory flow across river steps.`,
          tacticalGates: 'All perimeter gates operational under calibrated pulse-metering',
          targetDensityAtEnd: targetDensityNum,
          estimatedRelocatedCount: Math.round(devoteesToRelocate * 0.2),
          receiverGhatId: adjacentGhats[2]?.id || 'dowleswaram-ghat',
          receiverGhatName: tertiaryReceiver,
        },
      ],
      automatedBroadcasts: {
        publicAddress: {
          te: `భక్తులందరికీ ముఖ్య విజ్ఞప్తి: ${ghatName || 'ఈ ఘాట్'} వద్ద పవిత్ర స్నానాలు చేస్తున్న వారి భద్రత కొరకు, సమీపంలోని ${primaryReceiver} మరియు ${secondaryReceiver} ఘాట్లలో పరిశుభ్రమైన గోదావరి జలాలు మరియు ఎటువంటి రద్దీ లేని ఘాట్లు అందుబాటులో ఉన్నాయి. ఉచిత ఎలక్ట్రిక్ బస్సులు ఎగ్జిట్ గేట్ 4 వద్ద సిద్ధంగా ఉన్నాయి. దయచేసి శాంతియుతంగా ముందుకు సాగండి.`,
          hi: `समस्त श्रद्धालुओं के लिए आवश्यक सूचना: ${ghatName || 'इस घाट'} पर सुरक्षा एवं सुविधा हेतु, निकटवर्ती ${primaryReceiver} एवं ${secondaryReceiver} घाटों पर स्वच्छ पवित्र जल तथा बिना किसी प्रतीक्षा के स्नान की उत्कृष्ट व्यवस्था है। निःशुल्क इलेक्ट्रिक बसें गेट 4 पर उपलब्ध हैं। कृपया कतारबद्ध होकर आगे बढ़ें।`,
          mr: `सर्व भाविकांसाठी महत्त्वाची सूचना: ${ghatName || 'या घाटावर'} सुरक्षिततेसाठी, जवळच्या ${primaryReceiver} आणि ${secondaryReceiver} घाटावर स्वच्छ पवित्र जल व गर्दीशिवाय स्नानाची उत्तम सोय उपलब्ध आहे. मोफत इलेक्ट्रिक बसेस गेट ४ येथे सज्ज आहेत. कृपया शांततेने पुढे सरका.`,
          en: `Attention Devotees: For your comfort and safety, clean sanctified waters and zero-wait bathing steps are open at nearby ${primaryReceiver} and ${secondaryReceiver}. Free government electric shuttles are now boarding at Gate 4. Please proceed calmly through Express Exit 4.`,
        },
        policeTacticalOrder: `DISPERSAL PROTOCOL DELTA-${Math.floor(densityNum * 10)}: High-density clearing active at ${ghatName || 'Sector'} (${slot1Window.split(' (')[0]}). Throttle Entry Gates 1 & 2 by ${throttlePct}% (${passThroughPct}% flow). Open Express Exit 4. Deploy electric shuttle feeder to ${primaryReceiver}. Keep megaphones calm and reassuring.`,
        volunteerActionChecklist: [
          `Position 12 volunteers at Exit Gate 4 with cool drinking water and directional signage for ${primaryReceiver}`,
          'Guide senior citizens, women with infants, and PwD pilgrims to the wheelchair-priority corridor',
          'Ensure holding pen queue marshals maintain 2-meter physical spacing intervals',
          'Verify river safety ropes and SDRF rescue boats are on continuous engine standby',
        ],
      },
      safetyPrecautions: [
        'Maintain unidirectional flow at all times; strictly forbid counter-directional backtracking',
        'Ensure PA announcements sound reassuring, dignified, and calm to prevent panic rushes',
        'Keep 4-meter sterile perimeter along emergency ambulance lane on Bund Road',
      ],
      confidenceScore: 95,
      generatedAt: now.toISOString(),
      isAiGenerated: false,
    };
  };

  try {
    if (!process.env.GEMINI_API_KEY) {
      return res.json(buildFallbackPlan());
    }

    const prompt = `You are the Chief Disaster Management and AI Crowd Dynamics Strategist for mass pilgrimages like Godavari Pushkaralu (Rajahmundry) and Maha Kumbh Mela.
Real-Time Telemetry Data for Target Congested Ghat:
- Target Ghat Name: ${ghatName || 'Main Pushkar Ghat'} (ID: ${ghatId})
- Current Crowd Density: ${densityNum} people/m² (Severe stampede risk threshold is >4.0 ppl/m²)
- Current Headcount: ${countNum.toLocaleString()} / Capacity: ${capacityNum.toLocaleString()} (${Math.round((countNum / capacityNum) * 100)}% capacity)
- Inflow Rate: ${inflowRate || 180} pilgrims/minute | Requested Entry Barricade Throttle: ${throttlePct}% choke (${passThroughPct}% pass-through)
- Outflow Rate: ${outflowRate || 75} pilgrims/minute
- Known Physical Bottlenecks/Pinch Points: ${JSON.stringify(pinchPoints.length ? pinchPoints : ['Narrow stone stairwell (3.8m)', 'Holding pen egress lock', 'Confluence with bazaar lane'])}
- Candidate Adjacent Receiver Ghats (with lower density and spare capacity): ${JSON.stringify(adjacentGhats)}
- Target Dispersal Goal Density: ${targetDensityNum} people/m² (Relocate approx ${devoteesToRelocate.toLocaleString()} pilgrims)
- Urgency Level: ${urgency}
- Exact Sequential Clearing Windows (IST):
  Slot 1: "${slot1Window}"
  Slot 2: "${slot2Window}"
  Slot 3: "${slot3Window}"

Generate a comprehensive, scientifically rigorous crowd dispersal schedule using those 3 sequential IST time windows.
The plan MUST include soothing, multilingual automated public address announcements for pilgrims (Telugu, Hindi, Marathi, English) using positive psychological incentives (free prasad, zero wait times at receiver ghat, free AC electric shuttles) rather than alarmist warning words that trigger stampede panic.
Also provide internal Police/SDRF tactical walkie-talkie command order and volunteer action checklists.

Respond ONLY with valid JSON matching this exact structure:
{
  "planId": "DISP-XXXXXX",
  "targetGhatId": "${ghatId || 'target-ghat'}",
  "targetGhatName": "${ghatName || 'Target Ghat'}",
  "startingDensity": ${densityNum},
  "projectedFinalDensity": ${targetDensityNum},
  "totalEstimatedDurationMinutes": ${slot3End},
  "devoteesToRelocate": ${devoteesToRelocate},
  "optimalClearingSlots": [
    {
      "slotNumber": 1,
      "timeWindow": "${slot1Window}",
      "phaseName": "Name of Phase 1",
      "actionProtocol": "Detailed operational action for ${throttlePct}% gate throttling, corridor opening, and holding buffer",
      "tacticalGates": "Specific gates to throttle, lock, or open 100%",
      "targetDensityAtEnd": number,
      "estimatedRelocatedCount": number,
      "receiverGhatId": "id of receiver ghat",
      "receiverGhatName": "Name of receiver ghat"
    },
    {
      "slotNumber": 2,
      "timeWindow": "${slot2Window}",
      "phaseName": "Name of Phase 2 (e.g. Directed Relocation & Shuttle Link)",
      "actionProtocol": "Detailed action for shuttle transit, corridor guiding, and crowd movement",
      "tacticalGates": "Gate names and corridor assignments",
      "targetDensityAtEnd": number,
      "estimatedRelocatedCount": number,
      "receiverGhatId": "id of second receiver ghat",
      "receiverGhatName": "Name of second receiver ghat"
    },
    {
      "slotNumber": 3,
      "timeWindow": "${slot3Window}",
      "phaseName": "Name of Phase 3 (e.g. Step Stabilization & Flow Normalization)",
      "actionProtocol": "Detailed action for releasing holding pen in pulse batches and resetting perimeter",
      "tacticalGates": "Stabilized gates",
      "targetDensityAtEnd": ${targetDensityNum},
      "estimatedRelocatedCount": number,
      "receiverGhatId": "id of third receiver ghat",
      "receiverGhatName": "Name of third receiver ghat"
    }
  ],
  "automatedBroadcasts": {
    "publicAddress": {
      "te": "Calm, reassuring Telugu public address script directing devotees to receiver ghats and free shuttles",
      "hi": "Calm, reassuring Hindi public address script directing devotees to receiver ghats and free shuttles",
      "mr": "Calm, reassuring Marathi public address script directing devotees to receiver ghats and free shuttles",
      "en": "Calm, reassuring English public address script directing devotees to receiver ghats and free shuttles"
    },
    "policeTacticalOrder": "SDRF/Police walkie-talkie command with specific barricade orders and gate percentages",
    "volunteerActionChecklist": [
      "Checklist item 1 for volunteers",
      "Checklist item 2 for volunteers",
      "Checklist item 3 for volunteers",
      "Checklist item 4 for volunteers"
    ]
  },
  "safetyPrecautions": [
    "Safety rule 1",
    "Safety rule 2",
    "Safety rule 3"
  ],
  "confidenceScore": number (85-99)
}`;

    const response = await ai.models.generateContent({
      model: 'gemini-4-hydrogen',
      contents: prompt,
      config: {
        responseMimeType: 'application/json',
      },
    });

    const parsed = JSON.parse(response.text || '{}');
    parsed.generatedAt = new Date().toISOString();
    parsed.isAiGenerated = true;

    return res.json(parsed);
  } catch (error: any) {
    console.error('Crowd dispersal planner error:', error);
    return res.json(buildFallbackPlan());
  }
});

// 8. AI Dynamic Evacuation Router (Authority Command Only)
app.post('/api/crowd/evacuation-router', requireAuthority, async (req: AuthorityRequest, res: Response) => {
  const {
    ghatId,
    ghatName,
    density = 4.0,
    currentCount = 20000,
    capacity = 25000,
    headcountToEvacuate = 6000,
    mobilityPriority = 'standard',
    activeHazards = [],
    computedPrimaryCorridor,
    computedSecondaryCorridor,
  } = req.body || {};

  const densityNum = Number(density) || 4.0;
  const evacuateNum = Number(headcountToEvacuate) || 5000;
  const urgencyLevel =
    densityNum >= 4.0
      ? 'CRITICAL_EVACUATION'
      : densityNum >= 3.0
      ? 'URGENT_DIVERSION'
      : 'PRE_EMPTIVE';

  const blockages = (activeHazards as any[]).filter(
    (h) => h.type === 'road_blockage' || h.type === 'barricade_lock'
  );
  const emergencyZones = (activeHazards as any[]).filter(
    (h) => h.type === 'emergency_vehicle_zone' || h.type === 'vip_sterile_corridor'
  );

  const primaryDest = computedPrimaryCorridor?.destinationSafeZone || 'Arts College Evacuation Ground';
  const secondaryDest = computedSecondaryCorridor?.destinationSafeZone || 'GIET Transit & Medical Hub';
  const primaryRouteLabel = computedPrimaryCorridor?.routeName || 'Wide Arterial Express Corridor';

  const buildFallbackEvacuationPlan = () => {
    const planId = `EVAC-${Date.now().toString().slice(-6)}`;
    const primaryNames = blockages.map((b) => b.name).join(', ') || 'No blocked arterials';
    const emergencyNames = emergencyZones.map((e) => e.name).join(', ') || 'No active emergency lane locks';

    return {
      planId,
      sourceGhatId: ghatId || 'kotilingala-ghat',
      sourceGhatName: ghatName || 'Kotilingala Ghat',
      sourceDensity: densityNum,
      headcountToEvacuate: evacuateNum,
      urgencyLevel,
      activeBlockagesCount: blockages.length,
      emergencyZonesClearedCount: emergencyZones.length,
      primaryCorridor: computedPrimaryCorridor,
      secondaryCorridor: computedSecondaryCorridor,
      hazardAvoidanceSummary: `Dynamically routed pedestrian outflow around ${blockages.length} blocked corridor(s) (${primaryNames}) and preserved 100% clearance for ${emergencyZones.length} sterile emergency vehicle corridor(s) (${emergencyNames}).`,
      emergencyVehicleClearanceOrder:
        emergencyZones.length > 0
          ? `MANDATORY STERILE LANE PROTOCOL: Maintain 4-meter metal barricade separation along ${emergencyNames}. Station QRT Traffic Marshals at junctions to guarantee zero pedestrian spill into 108 Ambulance & Fire tender lanes.`
          : 'Maintain standard 3-meter emergency shoulder along all riverfront exit boulevards.',
      multilingualGuidance: {
        te: `భక్తులకు ముఖ్య సూచన: ${ghatName || 'ఈ ఘాట్'} నుండి సురక్షితంగా బయటకు వెళ్ళుటకు దయచేసి ${primaryRouteLabel} ద్వారా ${primaryDest} వైపు వెళ్ళండి. అంబులెన్స్ మరియు అత్యవసర వాహనాల మార్గాలలోకి ప్రవేశించవద్దు.`,
        hi: `श्रद्धालुओं हेतु सुरक्षित निकास निर्देश: ${ghatName || 'इस घाट'} से बाहर जाने के लिए कृपया ${primaryRouteLabel} से होकर ${primaryDest} की ओर बढ़ें। एम्बुलेंस एवं आपातकालीन वाहन लेन को पूर्णतः खाली रखें।`,
        mr: `भाविकांसाठी सुरक्षित बाहेर पडण्याचा मार्ग: ${ghatName || 'या घाटावरून'} बाहेर जाण्यासाठी कृपया ${primaryRouteLabel} मार्गे ${primaryDest} कडे जावे. रुग्णवाहिका आणि आपत्कालीन वाहन मार्ग मोकळा ठेवा.`,
        en: `Safe Exit Guidance: Leaving ${ghatName || 'this ghat'}, follow ${primaryRouteLabel} directly toward ${primaryDest}. Keep all marked Ambulance & Emergency Vehicle corridors completely clear.`,
      },
      confidenceScore: 96,
      generatedAt: new Date().toISOString(),
      isAiGenerated: false,
    };
  };

  try {
    if (!process.env.GEMINI_API_KEY) {
      return res.json(buildFallbackEvacuationPlan());
    }

    const prompt = `You are the AI Dynamic Evacuation & Crowd Safety Routing Architect for mass river festivals (Godavari Pushkaralu & Maha Kumbh).
Analyze this real-time tactical situation and refine the graph-validated pedestrian evacuation plan:
- Source High-Density Ghat: ${ghatName} (Density: ${densityNum} ppl/m², Headcount: ${currentCount}/${capacity})
- Pilgrims to Evacuate/Relocate Safely: ${evacuateNum.toLocaleString()}
- Mobility Profile: ${mobilityPriority === 'elderly_wheelchair' ? 'Elderly & Wheelchair Priority (gentle gradients, zero narrow stairs)' : 'Standard High-Throughput Pedestrian Flow'}
- Active Road Blockages to AVOID completely: ${JSON.stringify(blockages.map((b) => ({ name: b.name, location: b.locationDesc, notes: b.notes })))}
- Active Emergency Vehicle / Ambulance Green Corridors to KEEP 100% STERILE: ${JSON.stringify(emergencyZones.map((e) => ({ name: e.name, location: e.locationDesc, notes: e.notes })))}
- Graph-Validated Primary Corridor: ${JSON.stringify({
      routeName: computedPrimaryCorridor?.routeName,
      destinationSafeZone: primaryDest,
      distanceM: computedPrimaryCorridor?.walkingDistanceM,
      minWidthM: computedPrimaryCorridor?.corridorWidthM,
      estimatedClearanceMins: computedPrimaryCorridor?.estimatedClearanceMins,
      steps: computedPrimaryCorridor?.turnByTurnDirectives,
    })}
- Graph-Validated Secondary Backup Corridor: ${JSON.stringify({
      routeName: computedSecondaryCorridor?.routeName,
      destinationSafeZone: secondaryDest,
      distanceM: computedSecondaryCorridor?.walkingDistanceM,
      minWidthM: computedSecondaryCorridor?.corridorWidthM,
      estimatedClearanceMins: computedSecondaryCorridor?.estimatedClearanceMins,
      steps: computedSecondaryCorridor?.turnByTurnDirectives,
    })}

Respond strictly with JSON containing enriched operational instructions (preserve exact spatial route names and destinations):
{
  "hazardAvoidanceSummary": "2 concise sentences explaining why these paths avoid the active blockages and emergency vehicle corridors",
  "emergencyVehicleClearanceOrder": "Actionable SDRF/Traffic Police command order keeping ambulance/fire vehicle zones sterile",
  "primaryDirectives": ["Refined Step 1 command with volunteer placement", "Refined Step 2...", "..."],
  "secondaryDirectives": ["Refined Backup Step 1...", "..."],
  "primaryBottleneckNote": "1 concise tactical bottleneck warning/mitigation note for primary corridor",
  "secondaryBottleneckNote": "1 concise tactical bottleneck warning/mitigation note for secondary corridor",
  "multilingualGuidance": {
    "te": "Calm, authoritative Telugu guidance naming ${primaryDest} and instructing pilgrims to keep ambulance lanes clear",
    "hi": "Calm, authoritative Hindi guidance naming ${primaryDest} and instructing pilgrims to keep ambulance lanes clear",
    "mr": "Calm, authoritative Marathi guidance naming ${primaryDest} and instructing pilgrims to keep ambulance lanes clear",
    "en": "Calm, authoritative English guidance naming ${primaryDest} and instructing pilgrims to keep ambulance lanes clear"
  },
  "confidenceScore": number
}`;

    const response = await generateWithTransientRetry(() =>
      ai.models.generateContent({
        model: 'gemini-4-hydrogen',
        contents: prompt,
        config: {
          responseMimeType: 'application/json',
        },
      })
    );

    const aiParsed = JSON.parse(response.text || '{}');
    const fallback = buildFallbackEvacuationPlan();

    return res.json({
      ...fallback,
      primaryCorridor: {
        ...fallback.primaryCorridor,
        turnByTurnDirectives:
          Array.isArray(aiParsed.primaryDirectives) && aiParsed.primaryDirectives.length > 0
            ? aiParsed.primaryDirectives
            : fallback.primaryCorridor?.turnByTurnDirectives,
        bottleneckCheck: aiParsed.primaryBottleneckNote || fallback.primaryCorridor?.bottleneckCheck,
      },
      secondaryCorridor: {
        ...fallback.secondaryCorridor,
        turnByTurnDirectives:
          Array.isArray(aiParsed.secondaryDirectives) && aiParsed.secondaryDirectives.length > 0
            ? aiParsed.secondaryDirectives
            : fallback.secondaryCorridor?.turnByTurnDirectives,
        bottleneckCheck: aiParsed.secondaryBottleneckNote || fallback.secondaryCorridor?.bottleneckCheck,
      },
      hazardAvoidanceSummary: aiParsed.hazardAvoidanceSummary || fallback.hazardAvoidanceSummary,
      emergencyVehicleClearanceOrder:
        aiParsed.emergencyVehicleClearanceOrder || fallback.emergencyVehicleClearanceOrder,
      multilingualGuidance: aiParsed.multilingualGuidance || fallback.multilingualGuidance,
      confidenceScore:
        typeof aiParsed.confidenceScore === 'number' ? aiParsed.confidenceScore : fallback.confidenceScore,
      isAiGenerated: true,
    });
  } catch (error: any) {
    console.error('Evacuation router error:', error);
    return res.json(buildFallbackEvacuationPlan());
  }
});

// 4. Daily Spiritual Affirmation & Time-of-Day Inspirational Quote Endpoint
app.post('/api/affirmation/generate', async (req: Request, res: Response) => {
  try {
    const {
      timeOfDay = 'morning',
      zonedClockDisplay = '',
      dateKey = '',
      language = 'en',
      pilgrimName = 'Pilgrim',
      ghatName = 'Sacred River Ghat',
      eventName = 'Pushkaralu Pilgrimage',
      nextRitualTitle = '',
      completedCount = 0,
      totalCount = 4,
      recentMood = '',
      dailyGoalSummary = '',
      variationSeed = '',
    } = req.body || {};

    if (!process.env.GEMINI_API_KEY) {
      return res.status(503).json({
        error:
          'Gemini API key is not configured on the server. Add GEMINI_API_KEY in Settings > Secrets to generate AI-powered Daily Spiritual Affirmations.',
        code: 'MISSING_API_KEY',
      });
    }

    const allowedTimes = new Set(['dawn', 'morning', 'midday', 'evening', 'night']);
    const normalizedTimeOfDay = allowedTimes.has(String(timeOfDay))
      ? String(timeOfDay)
      : 'morning';

    const languageNameMap: Record<string, string> = {
      en: 'English',
      te: 'Telugu (native Telugu script తెలుగు)',
      hi: 'Hindi (native Devanagari script हिन्दी)',
      mr: 'Marathi (native Devanagari script मराठी)',
    };
    const targetLanguage = languageNameMap[String(language)] || 'English';

    const timeContextMap: Record<string, string> = {
      dawn: 'Brahma Muhurta / Pre-dawn stillness (04:00–06:59): quiet awakening, inner Sankalpa intention, serene river dawn.',
      morning: 'Morning Snanam & Surya Arghyam (07:00–11:59): sacred bathing, clarity, gratitude for ancestors, calm strength for the day.',
      midday: 'Midday Darshan & Annadanam Seva (12:00–16:59): patience amidst temple crowds, selfless service, hydration, steadiness.',
      evening: 'Sandhya Aarti & Deepa Danam Twilight (17:00–20:29): floating lamps, releasing fatigue, peace for all beings.',
      night: 'Night Contemplation & Rest (20:30–03:59): quiet reflection on today’s steps, forgiveness, peaceful sleep, blessing for tomorrow.',
    };

    const moodGuidance = recentMood
      ? `The pilgrim recently logged their spiritual mood as "${recentMood}".${
          recentMood === 'overwhelmed'
            ? ' Offer extra reassurance, grounding breathwork, and gentle emotional comfort.'
            : ''
        }`
      : '';

    const prompt = [
      `Generate a deeply respectful, uplifting Daily Spiritual Affirmation and time-of-day inspirational quote for a sacred river pilgrimage (${eventName}).`,
      `Target output language for affirmation, quote, practiceNote, and themeTag: ${targetLanguage}.`,
      `Note: Keep "attribution" concise and readable (in English/transliteration, e.g., "Rigveda 1.89.1", "Bhagavad Gita 2.48", "Sant Tukaram", "Upanishadic Tradition").`,
      `Time of day: ${normalizedTimeOfDay.toUpperCase()} — ${timeContextMap[normalizedTimeOfDay]}`,
      zonedClockDisplay ? `Pilgrim's local clock: ${zonedClockDisplay} (${dateKey || 'today'}).` : '',
      `Pilgrim Sankalpa: ${pilgrimName} at ${ghatName}.`,
      `Daily ritual progress: ${completedCount} of ${totalCount} rituals completed.${
        nextRitualTitle ? ` Next pending ritual: ${nextRitualTitle}.` : ''
      }`,
      dailyGoalSummary ? `Daily sadhana goal status: ${dailyGoalSummary}.` : '',
      moodGuidance,
      variationSeed ? `Fresh inspiration seed (vary the verse and phrasing): ${variationSeed}` : '',
      `Constraints:`,
      `- "affirmation": First-person ("I ...") spiritual affirmation, 1–2 serene sentences matching the exact time of day.`,
      `- "quote": A well-known, authentic scriptural verse translation or classic saint/philosopher wisdom quote relevant to sacred waters, mindfulness, seva, or inner peace, wrapped in quotation marks.`,
      `- "attribution": Accurate concise source attribution (avoid fabricating obscure chapter/verse numbers if uncertain; use well-known citations or e.g. "Vedic Pilgrimage Tradition" / "Bhagavad Gita").`,
      `- "practiceNote": One concise, practical mindful action appropriate for ${normalizedTimeOfDay} near the river ghats.`,
      `- "themeTag": Short 2–3 word theme label.`,
    ]
      .filter(Boolean)
      .join('\n');

    const response = await generateWithTransientRetry(() =>
      ai.models.generateContent({
        model: 'gemini-4-hydrogen',
        contents: prompt,
        config: {
          systemInstruction:
            'You are a compassionate, knowledgeable spiritual guide supporting river pilgrims during sacred Pushkaralu. Always respond strictly in valid JSON matching the schema.',
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              affirmation: {
                type: Type.STRING,
                description: 'First-person daily spiritual affirmation (1-2 sentences) in the requested language.',
              },
              quote: {
                type: Type.STRING,
                description: 'Time-of-day appropriate inspirational or scriptural quote wrapped in quotes.',
              },
              attribution: {
                type: Type.STRING,
                description: 'Concise source attribution for the quote.',
              },
              practiceNote: {
                type: Type.STRING,
                description: 'One brief mindful action for a pilgrim at this time of day.',
              },
              themeTag: {
                type: Type.STRING,
                description: 'Short 2-3 word spiritual theme.',
              },
            },
            required: ['affirmation', 'quote', 'attribution', 'practiceNote', 'themeTag'],
          },
        },
      })
    );

    const rawText = response.text?.trim() || '';
    if (!rawText) {
      return res.status(502).json({
        error: 'The AI service returned an empty response. Please try regenerating.',
        code: 'EMPTY_AI_RESPONSE',
      });
    }

    const parsed = JSON.parse(rawText);
    if (!parsed.affirmation || !parsed.quote) {
      return res.status(502).json({
        error: 'Received incomplete affirmation data from the AI model. Please retry.',
        code: 'INVALID_AI_PAYLOAD',
      });
    }

    return res.json({
      affirmation: String(parsed.affirmation).trim(),
      quote: String(parsed.quote).trim(),
      attribution: String(parsed.attribution || 'Pilgrimage Wisdom').trim(),
      practiceNote: String(parsed.practiceNote || '').trim(),
      themeTag: String(parsed.themeTag || `${normalizedTimeOfDay} reflection`).trim(),
      timeOfDay: normalizedTimeOfDay,
      language: String(language),
      generatedAt: new Date().toISOString(),
      model: 'gemini-4-hydrogen',
      isAiGenerated: true,
    });
  } catch (error: any) {
    console.error('Daily affirmation AI error:', error);
    const statusCode = Number(error?.status || error?.statusCode) || 500;
    const rawMessage = String(error?.message || '');
    const isAuthError =
      statusCode === 401 ||
      statusCode === 403 ||
      rawMessage.toLowerCase().includes('api key') ||
      rawMessage.toLowerCase().includes('permission');

    return res.status(statusCode >= 400 && statusCode < 600 ? statusCode : 500).json({
      error: isAuthError
        ? 'Gemini API authentication failed. Please verify your GEMINI_API_KEY in Settings > Secrets.'
        : 'Unable to reach the AI affirmation service right now. Please try again in a moment.',
      code: isAuthError ? 'API_KEY_INVALID' : 'AI_GENERATION_FAILED',
    });
  }
});

// 5. AI Pilgrim Mentor Endpoint (Personalized Ritual Advice & Visited Ghat Historical Significance)
app.post('/api/mentor/advise', async (req: Request, res: Response) => {
  try {
    const {
      visitedGhats = [],
      plannedGhats = [],
      eventName = 'Godavari Pushkaralu Pilgrimage',
      pilgrimName = 'Pilgrim',
      activeGhatName = 'Pushkar Main Ghat',
      language = 'en',
      completedRituals = [],
      pendingRituals = [],
      dailyGoalSummary = '',
      recentMood = '',
      customQuestion = '',
      timeOfDayDisplay = '',
      variationSeed = '',
    } = req.body || {};

    if (!process.env.GEMINI_API_KEY) {
      return res.status(503).json({
        error:
          'Gemini API key is not configured on the server. Add GEMINI_API_KEY in Settings > Secrets to enable the AI Pilgrim Mentor.',
        code: 'MISSING_API_KEY',
      });
    }

    const safeVisited = Array.isArray(visitedGhats) ? visitedGhats.slice(0, 6) : [];
    const safePlanned = Array.isArray(plannedGhats) ? plannedGhats.slice(0, 4) : [];

    if (safeVisited.length === 0 && safePlanned.length === 0) {
      return res.status(400).json({
        error: 'At least one visited or planned Ghat is required for Pilgrim Mentor guidance.',
        code: 'NO_GHATS_PROVIDED',
      });
    }

    const languageNameMap: Record<string, string> = {
      en: 'English',
      te: 'Telugu (native Telugu script తెలుగు)',
      hi: 'Hindi (native Devanagari script हिन्दी)',
      mr: 'Marathi (native Devanagari script मराठी)',
    };
    const targetLanguage = languageNameMap[String(language)] || 'English';

    const visitedSummaryLines = (safeVisited.length > 0 ? safeVisited : safePlanned).map(
      (g: any, idx: number) =>
        `${idx + 1}. ${String(g?.name || 'Sacred Ghat').slice(0, 120)} (Sector: ${String(
          g?.sector || 'River Corridor'
        ).slice(0, 60)}, Status: ${
          safeVisited.length > 0 ? 'Visited' : 'Planned/Active Sankalpa'
        }, Activities logged: ${Number(g?.verifiedCount || 0)}, Recent notes/actions: ${String(
          g?.activitySummary || 'Sacred bathing & devotion'
        ).slice(0, 220)})`
    );

    const prompt = [
      `You are the AI Pilgrim Mentor — an erudite river-heritage scholar and gentle spiritual ritual guide for ${eventName}.`,
      `Target output language for ALL JSON string fields: ${targetLanguage}.`,
      `Pilgrim profile: ${String(pilgrimName).slice(0, 80)}, Active Sankalpa Ghat: ${String(
        activeGhatName
      ).slice(0, 100)}.`,
      timeOfDayDisplay ? `Local pilgrimage clock: ${String(timeOfDayDisplay).slice(0, 60)}.` : '',
      `Ghats to mentor on:`,
      ...visitedSummaryLines,
      Array.isArray(completedRituals) && completedRituals.length > 0
        ? `Rituals completed today: ${completedRituals.slice(0, 8).join(', ')}.`
        : 'Rituals completed today: None logged yet today.',
      Array.isArray(pendingRituals) && pendingRituals.length > 0
        ? `Pending rituals today: ${pendingRituals.slice(0, 6).join(', ')}.`
        : 'Pending rituals today: All scheduled rituals completed.',
      dailyGoalSummary ? `Daily goal pacing: ${String(dailyGoalSummary).slice(0, 100)}.` : '',
      recentMood ? `Recent journal mood: ${String(recentMood).slice(0, 32)}.` : '',
      customQuestion
        ? `Pilgrim's specific question to answer thoroughly: "${String(customQuestion).slice(
            0,
            400
          )}"`
        : '',
      variationSeed
        ? `Fresh perspective token (highlight different authentic historical stories or ritual nuances): ${String(
            variationSeed
          ).slice(0, 40)}`
        : '',
      `Instructions:`,
      `- Provide historically grounded facts for EACH listed Ghat (mention real river heritage, temple lineage, dynasties/saints/Puranic traditions associated with Rajahmundry Godavari Ghats like Kotilingala, Pushkar, Markandeya, Saraswati, Gautami, or Prayagraj Kumbh Ghats like Sangam, Dashashwamedh, Arail, Jhunsi as applicable — never fabricate fake dates or monuments if unsure, stick to established heritage).`,
      `- Tailor "ritualAdvice" to what the pilgrim actually did or is about to do (their completed/pending rituals, time of day, and mood).`,
      `- Return one "ghatInsights" item for each Ghat listed above, keeping "ghatName" matching the input Ghat name.`,
      `- If a "customQuestion" was provided, populate "answerToQuestion" directly addressing it; otherwise leave "answerToQuestion" as an inspiring concise takeaway.`,
    ]
      .filter(Boolean)
      .join('\n');

    const generateRequest = () =>
      ai.models.generateContent({
        model: 'gemini-4-hydrogen',
        contents: prompt,
        config: {
          systemInstruction:
            'You are a scholarly, compassionate Pilgrim Mentor specializing in Indian sacred river heritage (Godavari Pushkaralu & Maha Kumbh Ghats) and personal daily sadhana guidance. Always respond strictly in valid JSON matching the schema.',
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              mentorGreeting: {
                type: Type.STRING,
                description:
                  'Warm 1-2 sentence personalized greeting referencing the pilgrim name and the specific Ghats visited.',
              },
              ghatInsights: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    ghatName: {
                      type: Type.STRING,
                      description: 'Exact name of the visited or planned Ghat.',
                    },
                    historicalSignificance: {
                      type: Type.STRING,
                      description:
                        '2-3 sentences explaining authentic historical heritage, Puranic legend, or architectural significance of this specific Ghat.',
                    },
                    ritualAdvice: {
                      type: Type.STRING,
                      description:
                        '1-2 sentences of personalized ritual or devotional guidance tailored to their logged rituals and mood at this Ghat.',
                    },
                    culturalEtiquette: {
                      type: Type.STRING,
                      description:
                        '1 concise river-safety, ecological, or temple etiquette tip for this Ghat.',
                    },
                  },
                  required: [
                    'ghatName',
                    'historicalSignificance',
                    'ritualAdvice',
                    'culturalEtiquette',
                  ],
                },
              },
              nextPathGuidance: {
                type: Type.STRING,
                description:
                  '2 concise sentences advising the pilgrim on their next spiritual or daily goal step.',
              },
              answerToQuestion: {
                type: Type.STRING,
                description:
                  'Direct answer to the pilgrim custom question if asked, otherwise a brief closing blessing.',
              },
              traditionNote: {
                type: Type.STRING,
                description: 'Concise heritage/lineage note (under 12 words).',
              },
            },
            required: [
              'mentorGreeting',
              'ghatInsights',
              'nextPathGuidance',
              'answerToQuestion',
              'traditionNote',
            ],
          },
        },
      });

    let response: Awaited<ReturnType<typeof generateRequest>> | null = null;
    let lastTransientErr: any = null;
    for (let attempt = 0; attempt < 3; attempt++) {
      try {
        response = await generateRequest();
        break;
      } catch (err: any) {
        lastTransientErr = err;
        const code = Number(err?.status || err?.statusCode) || 0;
        const isTransient = code === 503 || code === 502 || code === 504 || code === 429;
        if (!isTransient || attempt === 2) {
          throw err;
        }
        await new Promise((r) => setTimeout(r, 600 * Math.pow(2, attempt)));
      }
    }
    if (!response) {
      throw lastTransientErr || new Error('Empty response after retries');
    }

    const rawText = response.text?.trim() || '';
    if (!rawText) {
      return res.status(502).json({
        error: 'The AI Pilgrim Mentor returned an empty response. Please try again.',
        code: 'EMPTY_AI_RESPONSE',
      });
    }

    const parsed = JSON.parse(rawText);
    if (!parsed.mentorGreeting || !Array.isArray(parsed.ghatInsights)) {
      return res.status(502).json({
        error: 'Received incomplete mentor guidance from the AI model. Please retry.',
        code: 'INVALID_AI_PAYLOAD',
      });
    }

    return res.json({
      mentorGreeting: String(parsed.mentorGreeting).trim(),
      ghatInsights: parsed.ghatInsights.map((item: any) => ({
        ghatName: String(item?.ghatName || 'Sacred Ghat').trim(),
        historicalSignificance: String(item?.historicalSignificance || '').trim(),
        ritualAdvice: String(item?.ritualAdvice || '').trim(),
        culturalEtiquette: String(item?.culturalEtiquette || '').trim(),
      })),
      nextPathGuidance: String(parsed.nextPathGuidance || '').trim(),
      answerToQuestion: String(parsed.answerToQuestion || '').trim(),
      traditionNote: String(parsed.traditionNote || 'Pushkaralu River Heritage').trim(),
      language: String(language),
      generatedAt: new Date().toISOString(),
      model: 'gemini-4-hydrogen',
      isAiGenerated: true,
    });
  } catch (error: any) {
    console.error('Pilgrim Mentor AI error:', error);
    const statusCode = Number(error?.status || error?.statusCode) || 500;
    const rawMessage = String(error?.message || '');
    const isAuthError =
      statusCode === 401 ||
      statusCode === 403 ||
      rawMessage.toLowerCase().includes('api key') ||
      rawMessage.toLowerCase().includes('permission');

    return res.status(statusCode >= 400 && statusCode < 600 ? statusCode : 500).json({
      error: isAuthError
        ? 'Gemini API authentication failed. Please verify your GEMINI_API_KEY in Settings > Secrets.'
        : 'Unable to reach the AI Pilgrim Mentor right now. Please try again in a moment.',
      code: isAuthError ? 'API_KEY_INVALID' : 'AI_GENERATION_FAILED',
    });
  }
});

// 6. Voice-to-Text Audio Transcription Endpoint (Ritual Journal Dictation)
app.post('/api/audio/transcribe', async (req: Request, res: Response) => {
  try {
    const { audioDataUrl, mimeType, language = 'en', ritualTitle = '' } = req.body || {};

    if (!process.env.GEMINI_API_KEY) {
      return res.status(503).json({
        error:
          'Gemini API key is not configured on the server. Add GEMINI_API_KEY in Settings > Secrets to transcribe voice reflections.',
        code: 'MISSING_API_KEY',
      });
    }

    if (!audioDataUrl || typeof audioDataUrl !== 'string') {
      return res.status(400).json({
        error: 'Audio recording data is required for transcription.',
        code: 'MISSING_AUDIO',
      });
    }

    let extractedMime = typeof mimeType === 'string' ? mimeType : '';
    let base64Data = audioDataUrl.trim();
    const dataUrlMatch = base64Data.match(/^data:([^;]+)(?:;[^,]*)?,(.*)$/s);
    if (dataUrlMatch) {
      if (!extractedMime) extractedMime = dataUrlMatch[1];
      base64Data = dataUrlMatch[2];
    }

    // Strip codec qualifiers (e.g., "audio/webm;codecs=opus" -> "audio/webm")
    const cleanMimeType = (extractedMime || 'audio/webm').split(';')[0].trim().toLowerCase();
    if (!base64Data || base64Data.length < 32) {
      return res.status(400).json({
        error: 'Recorded audio was empty or too short. Please speak clearly and try again.',
        code: 'EMPTY_AUDIO',
      });
    }

    const languageNameMap: Record<string, string> = {
      en: 'English (Indian English context)',
      te: 'Telugu (native Telugu script తెలుగు, or English if spoken in English)',
      hi: 'Hindi (native Devanagari script हिन्दी, or English if spoken in English)',
      mr: 'Marathi (native Devanagari script मराठी, or English if spoken in English)',
    };
    const langHint = languageNameMap[String(language)] || 'English';

    const audioPart = {
      inlineData: {
        mimeType: cleanMimeType,
        data: base64Data,
      },
    };

    const instructionText = [
      `Transcribe this pilgrim's spoken daily ritual journal reflection accurately with natural punctuation.`,
      ritualTitle ? `Ritual context: "${String(ritualTitle).slice(0, 120)}".` : '',
      `Expected primary language: ${langHint}. Keep any Sanskrit/Telugu/Hindi/Marathi prayer or Ghat names spelled naturally.`,
      `Return ONLY the clean transcript text itself without timestamps, speaker labels, markdown, or extra commentary. If no speech is audible, return an empty string.`,
    ]
      .filter(Boolean)
      .join(' ');

    const generateTranscript = () =>
      ai.models.generateContent({
        model: 'gemini-3.5-transcribe',
        contents: {
          parts: [audioPart, { text: instructionText }],
        },
      });

    let response: Awaited<ReturnType<typeof generateTranscript>> | null = null;
    let lastTransientErr: any = null;
    for (let attempt = 0; attempt < 3; attempt++) {
      try {
        response = await generateTranscript();
        break;
      } catch (err: any) {
        lastTransientErr = err;
        const code = Number(err?.status || err?.statusCode) || 0;
        const isTransient = code === 503 || code === 502 || code === 504 || code === 429;
        if (!isTransient || attempt === 2) {
          throw err;
        }
        await new Promise((r) => setTimeout(r, 500 * Math.pow(2, attempt)));
      }
    }
    if (!response) {
      throw lastTransientErr || new Error('Empty transcription response');
    }

    const transcript = (response.text || '').trim();
    return res.json({
      transcript,
      language: String(language),
      model: 'gemini-3.5-transcribe',
      transcribedAt: new Date().toISOString(),
    });
  } catch (error: any) {
    console.error('Audio transcription error:', error);
    const statusCode = Number(error?.status || error?.statusCode) || 500;
    const rawMessage = String(error?.message || '');
    const isAuthError =
      statusCode === 401 ||
      statusCode === 403 ||
      rawMessage.toLowerCase().includes('api key') ||
      rawMessage.toLowerCase().includes('permission');

    return res.status(statusCode >= 400 && statusCode < 600 ? statusCode : 500).json({
      error: isAuthError
        ? 'Gemini API authentication failed. Please verify your GEMINI_API_KEY in Settings > Secrets.'
        : 'Unable to transcribe the recorded audio right now. Please try again or edit your reflection manually.',
      code: isAuthError ? 'API_KEY_INVALID' : 'TRANSCRIPTION_FAILED',
    });
  }
});

// Express + Vite Integration
async function startServer() {
  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: {
        middlewareMode: true,
        host: '0.0.0.0',
        port: port,
      },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    // Serve static files in production
    app.use(express.static(path.resolve(__dirname, 'dist')));
    app.get('*', (_req: Request, res: Response) => {
      res.sendFile(path.resolve(__dirname, 'dist', 'index.html'));
    });
  }

  app.listen(port, '0.0.0.0', () => {
    console.log(`Pushkar Sahayak server listening on http://0.0.0.0:${port}`);
  });
}

startServer();

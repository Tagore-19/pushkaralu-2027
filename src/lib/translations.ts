import { Language } from '../types';

export interface TranslationStrings {
  // App Branding & Navigation
  appName: string;
  appSubtitle: string;
  govPortalTitle: string;
  officialPortalBadge: string;
  pilgrimView: string;
  commandDesk: string;
  helplineLabel: string;
  policeLabel: string;
  ambulanceLabel: string;
  audioAssistantLabel: string;

  navGhats: string;
  navBalancer: string;
  navParking: string;
  navFactCheck: string;
  navPasses: string;
  navMissing: string;
  navAudio: string;
  navCommandOverview: string;
  navMultiAgency: string;
  navMedicalCorridors: string;
  navAiAnomaly: string;
  navIncidentDispatch: string;
  navPaMegaphone: string;
  navVipMovement: string;
  navFlowScheduler: string;
  navGateScanner: string;
  navPilgrimTags: string;
  navLiveRoutes: string;
  navOfflineMap: string;
  navEmergencyGuide: string;
  navCrowdFeed: string;
  navMyProfile: string;
  navTtsAlerts: string;
  navSentimentTriage: string;
  navCrowdForecast: string;
  navCrowdAnalytics: string;
  navPaBroadcast: string;
  navAiThreatTriage: string;
  navLostFoundDesk: string;
  navLiveCorridors: string;
  navPilgrimTagsCmd: string;

  // Emergency & SOS
  sosButton: string;
  sosTitle: string;
  sosSubtitle: string;
  sosDictateBtn: string;
  sosDictateListening: string;
  sosBroadcastBtn: string;
  sirenLabel: string;
  sirenDesc: string;
  sirenStart: string;
  sirenStop: string;
  sosLiveLocationLock: string;
  sosModeDistress: string;
  sosModeRumor: string;
  sosModeInfra: string;
  sosEmergencyTypeLabel: string;
  sosTypeStampede: string;
  sosTypeMedical: string;
  sosTypeRiver: string;
  sosTypeMissing: string;
  sosNameLabel: string;
  sosPhoneLabel: string;
  sosGhatSelectLabel: string;
  sosDetailsLabel: string;
  sosTollFree: string;
  sosAcknowledgedTitle: string;
  sosAcknowledgedDesc: string;
  sosTargetGhat: string;
  sosAssignedUnit: string;
  sosReportedGps: string;
  sosCallPolice: string;
  sosCallMedical: string;
  sosCloseBtn: string;

  // Ghats & Crowd Density
  ghatsTitle: string;
  ghatsSubtitle: string;
  ghatCardSectionTitle: string;
  monitoredEmbankments: string;
  refreshEvery4s: string;
  lifeguardsActive: string;
  filterAllGhats: string;
  filterFastestSafe: string;
  filterSurgeWatch: string;
  recommendedSafeZone: string;
  capacityLoadLabel: string;
  pplPerSqm: string;
  minsUnit: string;
  ftUnit: string;
  bottleneckAvoidLabel: string;
  statusNominalBadge: string;
  statusModerateBadge: string;
  statusCongestedBadge: string;
  statusCriticalBadge: string;
  safeRouteShort: string;
  bookPassShort: string;
  listenSafetyTooltip: string;
  nominalFlow: string;
  moderateFlow: string;
  congestedFlow: string;
  surgeCritical: string;
  crowdDensity: string;
  queueWait: string;
  waterSafety: string;
  safeRouteBtn: string;
  bookPassBtn: string;
  instantRedirectBtn: string;
  overcrowdedAlert: string;
  safeDetourSuggested: string;

  // Balancer & Endowments Vedic Equal Merit
  balancerTitle: string;
  equalMeritTitle: string;
  equalMeritQuote: string;
  rushHoursNotice: string;

  // Settings & Accessibility
  settingsTitle: string;
  settingsSubtitle: string;
  languageSelectTitle: string;
  languageSelectDesc: string;
  accessibilityTitle: string;
  accessibilityDesc: string;
  accessibilityEnabled: string;
  accessibilityDisabled: string;
  notificationsTitle: string;
  notificationsDesc: string;
  notificationsActive: string;
  notificationsEnableBtn: string;
  appearanceTitle: string;
  nightMode: string;
  dayMode: string;
  doneBtn: string;
}

export const TRANSLATIONS: Record<Language, TranslationStrings> = {
  en: {
    appName: 'Pushkar Sahayak',
    appSubtitle: 'Sacred River Crowd Safety Platform',
    govPortalTitle: 'Government of Andhra Pradesh · Pushkaralu & Kumbh Crowd Safety Portal',
    officialPortalBadge: 'Official Portal',
    pilgrimView: 'Pilgrim View',
    commandDesk: 'Command Desk',
    helplineLabel: '24/7 Helpline',
    policeLabel: 'Police',
    ambulanceLabel: 'Ambulance',
    audioAssistantLabel: 'Audio Safety (TTS)',

    navGhats: 'Ghats & Capacity',
    navBalancer: 'Time & Space Balancer',
    navParking: 'Parking & Shuttles',
    navFactCheck: 'Fact-Check Desk',
    navPasses: 'Holy Dip E-Pass',
    navMissing: 'Lost & Found',
    navAudio: 'Audio Guide',
    navCommandOverview: 'Command Overview',
    navMultiAgency: '5-Dept Unified Desk',
    navMedicalCorridors: '108 Green Corridors',
    navAiAnomaly: 'AI Surge Anomaly',
    navIncidentDispatch: 'Incident Dispatch',
    navPaMegaphone: 'PA Megaphone',
    navVipMovement: 'VIP Movement Control',
    navFlowScheduler: 'Crowd Flow Scheduler',
    navGateScanner: 'Gate QR Scanner',
    navPilgrimTags: 'Sankalpa Tags',
    navLiveRoutes: 'Google Live Routes',
    navOfflineMap: 'Offline Map',
    navEmergencyGuide: 'Emergency Guide',
    navCrowdFeed: 'Live Crowd Feed',
    navMyProfile: 'My Profile',
    navTtsAlerts: 'Audio Alerts (TTS)',
    navSentimentTriage: 'AI Threat & Grievance Triage',
    navCrowdForecast: 'AI Crowd Forecast (3H)',
    navCrowdAnalytics: 'Crowd Analytics D3',
    navPaBroadcast: 'PA Audio Broadcast (TTS)',
    navAiThreatTriage: 'AI Threat Triage',
    navLostFoundDesk: 'Lost & Found Desk',
    navLiveCorridors: 'Live Corridors',
    navPilgrimTagsCmd: 'Pilgrim Tags',

    sosButton: 'SOS',
    sosTitle: 'Emergency Distress Beacon',
    sosSubtitle: 'Direct Satellite Dispatch to SDRF & Police Control Room',
    sosDictateBtn: 'Tap Mic to Dictate (Voice Input)',
    sosDictateListening: 'Listening to your voice... Speak now',
    sosBroadcastBtn: 'BROADCAST DISTRESS BEACON NOW',
    sirenLabel: 'High-Decibel Crowd Siren',
    sirenDesc: 'Plays loud sound through speaker to clear crowd path and signal volunteers.',
    sirenStart: 'Sound Siren',
    sirenStop: 'Stop Siren',
    sosLiveLocationLock: 'Live Location Lock:',
    sosModeDistress: 'SOS Distress',
    sosModeRumor: 'Report Rumor',
    sosModeInfra: 'Infra Defect',
    sosEmergencyTypeLabel: 'Type of Critical Emergency:',
    sosTypeStampede: 'Crush / Stampede Risk',
    sosTypeMedical: 'Severe Medical / Heart',
    sosTypeRiver: 'Drowning / River Current',
    sosTypeMissing: 'Lost Child / Elder',
    sosNameLabel: 'Your Name (Optional)',
    sosPhoneLabel: 'Your Phone (for Callback)',
    sosGhatSelectLabel: 'Which Ghat are you located at?',
    sosDetailsLabel: 'Urgent Situation Details (or Voice Dictation)',
    sosTollFree: 'Immediate Toll-Free:',
    sosAcknowledgedTitle: 'Beacon Acknowledged by Control Room',
    sosAcknowledgedDesc: 'Nearest SDRF rescue squad & medical responders have been alerted with your coordinates. A loudspeaker alert has been queued.',
    sosTargetGhat: 'Target Ghat:',
    sosAssignedUnit: 'Assigned Unit:',
    sosReportedGps: 'Reported GPS:',
    sosCallPolice: 'Call Police (112)',
    sosCallMedical: 'Call Medical (108)',
    sosCloseBtn: 'Close Beacon Screen',

    ghatsTitle: 'Riverside Ghats & Optical Crowd Density',
    ghatsSubtitle: 'Real-time telemetry updated every 30s from optical CCTV and turnstile scanners.',
    ghatCardSectionTitle: 'Live Bathing Ghats & Safety Status',
    monitoredEmbankments: 'Monitored Embankments',
    refreshEvery4s: 'Refreshed Every 4 Seconds',
    lifeguardsActive: 'Real-time SDRF Lifeguards Active',
    filterAllGhats: 'All Ghats',
    filterFastestSafe: 'Fastest / Least Crowded',
    filterSurgeWatch: 'Surge Watch',
    recommendedSafeZone: 'Recommended Safe Bathing Zone',
    capacityLoadLabel: 'Capacity Load',
    pplPerSqm: 'ppl/m²',
    minsUnit: 'mins',
    ftUnit: 'ft',
    bottleneckAvoidLabel: 'Bottleneck to Avoid:',
    statusNominalBadge: 'Nominal Flow · Recommended Dip',
    statusModerateBadge: 'Moderate Crowd · Steady Bathing',
    statusCongestedBadge: 'High Inflow · Staggered Entry',
    statusCriticalBadge: 'Critical Surge · Diverting Flow',
    safeRouteShort: 'Safe Route',
    bookPassShort: 'Book Pass',
    listenSafetyTooltip: 'Listen to safety status in your preferred language',
    nominalFlow: 'Nominal Flow (<2 ppl/m²)',
    moderateFlow: 'Moderate (2-3 ppl/m²)',
    congestedFlow: 'Congested (3-4 ppl/m²)',
    surgeCritical: 'Surge Critical (>4 ppl/m²)',
    crowdDensity: 'Crowd Density',
    queueWait: 'Queue Wait',
    waterSafety: 'Water Safety',
    safeRouteBtn: 'Safe Walking Route',
    bookPassBtn: 'Book Dip Pass',
    instantRedirectBtn: 'Instant Redirect',
    overcrowdedAlert: 'Critical Congestion Detected',
    safeDetourSuggested: 'Recommended Safe Detour',

    balancerTitle: 'Time & Space Crowd Balancer',
    equalMeritTitle: 'Official Vedic Equal Merit Proclamation',
    equalMeritQuote: 'According to Skanda Purana and State Endowments Board: Every consecrated ghat along the sacred river carries equal divine sanctity. Taking holy snanam at less crowded ghats protects lives and multiplies spiritual virtue.',
    rushHoursNotice: 'Peak stampede danger occurs between 04:30 AM - 07:30 AM and 04:00 PM - 07:00 PM. Book afternoon or evening slots for relaxed bathing.',

    settingsTitle: 'Settings & Preferences',
    settingsSubtitle: 'Customise safety display, language, accessibility, and emergency alerts',
    languageSelectTitle: 'Select Application Language',
    languageSelectDesc: 'All navigation, crowd warnings, audio guides, and pass details will update globally in your preferred tongue.',
    accessibilityTitle: 'Accessibility Mode (Elderly & Low-Vision)',
    accessibilityDesc: 'Increases text to minimum 20px, boosts color contrast to high-contrast deep black & gold, enlarges tap targets to 52px+, and enables high-visibility focus states.',
    accessibilityEnabled: 'Accessibility Mode Active (20px+ Minimum Font)',
    accessibilityDisabled: 'Standard Interface Mode',
    notificationsTitle: 'Surge & Route Push Notifications',
    notificationsDesc: 'Receive instant notifications when crowd densities exceed 4.0 ppl/m² or pedestrian routes are diverted near you.',
    notificationsActive: 'Push Notifications Active',
    notificationsEnableBtn: 'Enable Alerts',
    appearanceTitle: 'Color Appearance',
    nightMode: 'Night (Dark)',
    dayMode: 'Day (Light)',
    doneBtn: 'Save & Close',
  },

  te: {
    appName: 'పుష్కర సహాయక్',
    appSubtitle: 'పవిత్ర నదీ పుష్కరాల భద్రతా వేదిక',
    govPortalTitle: 'ఆంధ్రప్రదేశ్ ప్రభుత్వం · పుష్కరాలు & కుంభ్ రద్దీ భద్రతా పోర్టల్',
    officialPortalBadge: 'అధికారిక పోర్టల్',
    pilgrimView: 'భక్తుల విభాగం',
    commandDesk: 'కంట్రోల్ రూమ్ డెస్క్',
    helplineLabel: '24/7 హెల్ప్‌లైన్',
    policeLabel: 'పోలీస్',
    ambulanceLabel: 'అంబులెన్స్',
    audioAssistantLabel: 'శ్రవణ సహాయక్ (Audio TTS)',

    navGhats: 'ఘాట్‌లు & రద్దీ నిష్పత్తి',
    navBalancer: 'సమయ & స్థల సమతుల్యత',
    navParking: 'పార్కింగ్ & షటిల్ బస్సులు',
    navFactCheck: 'నిజనిర్ధారణ కేంద్రం',
    navPasses: 'పుణ్యస్నాన ఈ-పాస్',
    navMissing: 'తప్పిపోయిన వారి వివరాలు',
    navAudio: 'వాయిస్ గైడ్ & మైక్',
    navCommandOverview: 'కమాండ్ విహంగవీక్షణం',
    navMultiAgency: '5-శాఖల సమన్వయం',
    navMedicalCorridors: '108 గ్రీన్ కారిడార్',
    navAiAnomaly: 'AI రద్దీ అంచనా',
    navIncidentDispatch: 'పోలీస్ / SDRF రెస్క్యూ',
    navPaMegaphone: 'మైక్ అనౌన్స్‌మెంట్',
    navVipMovement: 'VIP రాకపోకల నియంత్రణ',
    navFlowScheduler: 'రద్దీ ప్రవాహ షెడ్యూలర్',
    navGateScanner: 'గేట్ QR స్కానర్',
    navPilgrimTags: 'సంకల్ప భద్రతా ట్యాగ్‌లు',
    navLiveRoutes: 'Google లైవ్ దారులు',
    navOfflineMap: 'ఆఫ్‌లైన్ మ్యాప్',
    navEmergencyGuide: 'అత్యవసర గైడ్',
    navCrowdFeed: 'లైవ్ రద్దీ అప్‌డేట్స్',
    navMyProfile: 'నా ప్రొఫైల్',
    navTtsAlerts: 'శ్రవణ రక్షణ (Audio Alerts TTS)',
    navSentimentTriage: 'AI ప్రమాద & ఫిర్యాదు విశ్లేషణ',
    navCrowdForecast: 'AI రద్దీ అంచనా (3 గం.)',
    navCrowdAnalytics: 'రద్దీ విశ్లేషణ D3',
    navPaBroadcast: 'PA ఆడియో ప్రసారం (TTS)',
    navAiThreatTriage: 'AI ప్రమాద విశ్లేషణ',
    navLostFoundDesk: 'తప్పిపోయిన వారి డెస్క్',
    navLiveCorridors: 'లైవ్ కారిడార్లు',
    navPilgrimTagsCmd: 'భక్తుల ట్యాగ్‌లు',

    sosButton: 'ఆపద SOS',
    sosTitle: 'అత్యవసర రెస్క్యూ బీకన్',
    sosSubtitle: 'పోలీస్ మరియు SDRF కంట్రోల్ రూమ్‌కు తక్షణ ప్రత్యక్ష సమాచారం',
    sosDictateBtn: 'మైక్ నొక్కి మాట్లాడండి (వాయిస్ ఇన్‌పుట్)',
    sosDictateListening: 'మీ మాటలను వింటున్నాము... మాట్లాడండి',
    sosBroadcastBtn: 'తక్షణ సహాయం కోసం పిలవండి',
    sirenLabel: 'తీవ్ర శబ్ద సైరన్ (దారితీసేందుకు)',
    sirenDesc: 'రద్దీని తొలగించడానికి మరియు వాలంటీర్లకు సంకేతం ఇవ్వడానికి పెద్ద శబ్దం చేస్తుంది.',
    sirenStart: 'సైరన్ మోగించు',
    sirenStop: 'సైరన్ ఆపు',
    sosLiveLocationLock: 'ప్రస్తుత GPS స్థానం:',
    sosModeDistress: 'SOS ఆపద పిలుపు',
    sosModeRumor: 'వదంతి నివేదిక',
    sosModeInfra: 'సదుపాయ లోపం',
    sosEmergencyTypeLabel: 'అత్యవసర పరిస్థితి రకం:',
    sosTypeStampede: 'తొక్కిసలాట / రద్దీ ప్రమాదం',
    sosTypeMedical: 'తీవ్ర అనారోగ్యం / వైద్యం',
    sosTypeRiver: 'నీటి ప్రవాహం / రక్షణ',
    sosTypeMissing: 'తప్పిపోయిన చిన్నారి / వృద్ధులు',
    sosNameLabel: 'మీ పేరు (ఐచ్ఛికం)',
    sosPhoneLabel: 'మీ ఫోన్ నంబర్ (తిరిగి పిలవడానికి)',
    sosGhatSelectLabel: 'మీరు ఏ ఘాట్ వద్ద ఉన్నారు?',
    sosDetailsLabel: 'అత్యవసర పరిస్థితి వివరాలు (లేదా వాయిస్ ద్వారా చెప్పండి)',
    sosTollFree: 'తక్షణ టోల్-ఫ్రీ నంబర్లు:',
    sosAcknowledgedTitle: 'కంట్రోల్ రూమ్ మీ సందేశాన్ని స్వీకరించింది',
    sosAcknowledgedDesc: 'సమీప SDRF రెస్క్యూ బృందం & వైద్య సిబ్బందికి మీ GPS వివరాలు పంపబడ్డాయి.',
    sosTargetGhat: 'ఎంచుకున్న ఘాట్:',
    sosAssignedUnit: 'నియమించిన బృందం:',
    sosReportedGps: 'నమోదైన GPS:',
    sosCallPolice: 'పోలీసులకు కాల్ (112)',
    sosCallMedical: 'అంబులెన్స్ కాల్ (108)',
    sosCloseBtn: 'బీకన్ స్క్రీన్ మూసివేయండి',

    ghatsTitle: 'నదీ ఘాట్‌లు & ప్రత్యక్ష జనసాంద్రత',
    ghatsSubtitle: 'CCTV కెమెరాలు మరియు టర్న్‌స్టైల్ గేట్ల ద్వారా ప్రతి 30 సెకన్లకు తాజా సమాచారం.',
    ghatCardSectionTitle: 'ప్రత్యక్ష స్నాన ఘాట్‌లు & భద్రతా స్థితి',
    monitoredEmbankments: 'పర్యవేక్షణలో ఉన్న ఘాట్‌లు',
    refreshEvery4s: 'ప్రతి 4 సెకన్లకు అప్‌డేట్',
    lifeguardsActive: 'SDRF లైఫ్‌గార్డ్‌లు సిద్ధంగా ఉన్నారు',
    filterAllGhats: 'అన్ని ఘాట్‌లు',
    filterFastestSafe: 'తక్కువ రద్దీ / సురక్షితం',
    filterSurgeWatch: 'రద్దీ హెచ్చరిక ఘాట్‌లు',
    recommendedSafeZone: 'సురక్షిత పుణ్యస్నాన ప్రాంతం',
    capacityLoadLabel: 'సామర్థ్య వినియోగం',
    pplPerSqm: 'మంది/చ.మీ',
    minsUnit: 'నిమి.',
    ftUnit: 'అడుగులు',
    bottleneckAvoidLabel: 'నివారించాల్సిన రద్దీ మార్గం:',
    statusNominalBadge: 'సహజ ప్రవాహం · స్నానానికి అనుకూలం',
    statusModerateBadge: 'మధ్యస్థ రద్దీ · సాఫీగా స్నానం',
    statusCongestedBadge: 'ఎక్కువ రద్దీ · క్రమబద్ధ ప్రవేశం',
    statusCriticalBadge: 'తీవ్ర రద్దీ · దారి మళ్ళింపు',
    safeRouteShort: 'సురక్షిత దారి',
    bookPassShort: 'పాస్ బుక్',
    listenSafetyTooltip: 'మీ భాషలో ఘాట్ భద్రతా సమాచారాన్ని వినండి',
    nominalFlow: 'సహజ ప్రవాహం (<2 వ్యక్తులు/చ.మీ)',
    moderateFlow: 'మధ్యస్థ రద్దీ (2-3 వ్యక్తులు/చ.మీ)',
    congestedFlow: 'ఎక్కువ రద్దీ (3-4 వ్యక్తులు/చ.మీ)',
    surgeCritical: 'తీవ్ర హెచ్చరిక (>4 వ్యక్తులు/చ.మీ)',
    crowdDensity: 'జనసాంద్రత',
    queueWait: 'వేచి ఉండే సమయం',
    waterSafety: 'నీటి లోతు',
    safeRouteBtn: 'సురక్షిత నడక మార్గం',
    bookPassBtn: 'స్నాన పాస్ బుక్ చేయండి',
    instantRedirectBtn: 'తక్షణ దారి మళ్ళింపు',
    overcrowdedAlert: 'తీవ్రమైన తొక్కిసలాట ప్రమాద హెచ్చరిక',
    safeDetourSuggested: 'ప్రత్యామ్నాయ సురక్షిత ఘాట్',

    balancerTitle: 'రద్దీ వికేంద్రీకరణ మరియు సమయ సూచిక',
    equalMeritTitle: 'దేవాదాయ శాఖ అధికారిక వేద సమాన పుణ్య ప్రకటన',
    equalMeritQuote: 'స్కంద పురాణ మరియు దేవాదాయ ధర్మాదాయ శాఖ ఆదేశాల ప్రకారం: పవిత్ర గోదావరి/గంగలో అన్ని ప్రతిష్ఠిత ఘాట్‌లలో పుణ్యస్నాన ఫలం సమానమే. రద్దీ తక్కువగా ఉన్న ఘాట్‌లలో స్నానం చేయడం వల్ల ప్రాణరక్షణతో పాటు దైవకృప లభిస్తుంది.',
    rushHoursNotice: 'ఉదయం 04:30 - 07:30 మరియు సాయంత్రం 04:00 - 07:00 మధ్య అత్యధిక రద్దీ ఉంటుంది. ప్రశాంత స్నానం కోసం మధ్యాహ్నం లేదా ఇతర వేళలు ఎంచుకోండి.',

    settingsTitle: 'సెట్టింగ్‌లు & భాష ఎంపిక',
    settingsSubtitle: 'భద్రతా డిస్‌ప్లే, భాష, వయోవృద్ధుల యాక్సెసిబిలిటీ మరియు నోటిఫికేషన్‌లు',
    languageSelectTitle: 'యాప్ భాషను ఎంచుకోండి',
    languageSelectDesc: 'మొత్తం స్క్రీన్‌లు, నడక మార్గాలు, హెచ్చరికలు మరియు ఆడియో సూచనలు మీరు ఎంచుకున్న భాషలో కనిపిస్తాయి.',
    accessibilityTitle: 'వయోవృద్ధుల మోడ్ (20px+ పెద్ద అక్షరాలు)',
    accessibilityDesc: 'అక్షరాలను కనీసం 20px పరిమాణానికి పెంచుతుంది, నలుపు-బంగారు అధిక కాంట్రాస్ట్ మరియు సులభంగా నొక్కగల పెద్ద బటన్లను అందిస్తుంది.',
    accessibilityEnabled: 'యాక్సెసిబిలిటీ మోడ్ ఆన్‌లో ఉంది (20px+ పెద్ద ఫాంట్)',
    accessibilityDisabled: 'సాధారణ డిస్‌ప్లే మోడ్',
    notificationsTitle: 'రద్దీ & దారి మార్పు పుష్ నోటిఫికేషన్‌లు',
    notificationsDesc: 'ఘాట్‌లలో రద్దీ పెరిగినప్పుడు లేదా బారికేడ్లు మార్చినప్పుడు మీ మొబైల్‌కు తక్షణ హెచ్చరిక వస్తుంది.',
    notificationsActive: 'పుష్ నోటిఫికేషన్‌లు ఆన్‌లో ఉన్నాయి',
    notificationsEnableBtn: 'అలర్ట్‌లు ఆన్ చేయండి',
    appearanceTitle: 'రంగుల థీమ్',
    nightMode: 'రాత్రి సమయం (డార్క్)',
    dayMode: 'పగటి సమయం (లైట్)',
    doneBtn: 'సేవ్ చేసి ముగించు',
  },

  hi: {
    appName: 'पुष्कर सहायक',
    appSubtitle: 'पवित्र नदी महाकुंभ एवं पुष्करालु सुरक्षा मंच',
    govPortalTitle: 'आंध्र प्रदेश सरकार · पुष्करालु एवं कुंभ भीड़ सुरक्षा पोर्टल',
    officialPortalBadge: 'आधिकारिक पोर्टल',
    pilgrimView: 'तीर्थयात्री दृश्य',
    commandDesk: 'कमांड कंट्रोल रूम',
    helplineLabel: '24/7 हेल्पलाइन',
    policeLabel: 'पुलिस',
    ambulanceLabel: 'एम्बुलेंस',
    audioAssistantLabel: 'श्रवण सहायक (Audio TTS)',

    navGhats: 'घाट एवं भीड़ क्षमता',
    navBalancer: 'समय एवं स्थान संतुलन',
    navParking: 'पार्किंग एवं शटल बसें',
    navFactCheck: 'तथ्य-जांच डेस्क',
    navPasses: 'पवित्र स्नान ई-पास',
    navMissing: 'खोया-पाया केंद्र',
    navAudio: 'ऑडियो गाइड एवं उद्घोषणा',
    navCommandOverview: 'कमांड अवलोकन',
    navMultiAgency: '5-विभाग संयुक्त डेस्क',
    navMedicalCorridors: '108 ग्रीन कॉरिडोर',
    navAiAnomaly: 'AI भीड़ विसंगति',
    navIncidentDispatch: 'त्वरित SDRF बचाव',
    navPaMegaphone: 'लाउडस्पीकर घोषणा',
    navVipMovement: 'VIP आवागमन नियंत्रण',
    navFlowScheduler: 'भीड़ प्रवाह शेड्यूलर',
    navGateScanner: 'गेट QR स्कैनर',
    navPilgrimTags: 'संकल्प सुरक्षा टैग्स',
    navLiveRoutes: 'Google लाइव मार्ग',
    navOfflineMap: 'ऑफ़लाइन मैप',
    navEmergencyGuide: 'आपातकालीन गाइड',
    navCrowdFeed: 'लाइव भीड़ फीड',
    navMyProfile: 'मेरी प्रोफाइल',
    navTtsAlerts: 'ऑडियो सुरक्षा अलर्ट (TTS)',
    navSentimentTriage: 'AI खतरा एवं शिकायत विश्लेषण',
    navCrowdForecast: 'AI भीड़ पूर्वानुमान (3 घंटे)',
    navCrowdAnalytics: 'भीड़ विश्लेषण D3',
    navPaBroadcast: 'PA ऑडियो प्रसारण (TTS)',
    navAiThreatTriage: 'AI खतरा विश्लेषण',
    navLostFoundDesk: 'खोया-पाया डेस्क',
    navLiveCorridors: 'लाइव कॉरिडोर',
    navPilgrimTagsCmd: 'यात्री टैग्स',

    sosButton: 'आपातकाल SOS',
    sosTitle: 'आपातकालीन बचाव बीकन',
    sosSubtitle: 'सीधे पुलिस एवं SDRF कंट्रोल रूम को उपग्रह संदेश',
    sosDictateBtn: 'माइक दबाकर बोलें (आवाज से दर्ज करें)',
    sosDictateListening: 'आपकी आवाज सुनी जा रही है... बोलिए',
    sosBroadcastBtn: 'तत्काल सहायता संदेश भेजें',
    sirenLabel: 'तीव्र ध्वनि सायरन (भीड़ हटाने हेतु)',
    sirenDesc: 'भीड़ का रास्ता साफ करने और स्वयंसेवकों को संकेत देने के लिए तेज सायरन बजाता है।',
    sirenStart: 'सायरन बजाएं',
    sirenStop: 'सायरन बंद करें',
    sosLiveLocationLock: 'वर्तमान GPS स्थान:',
    sosModeDistress: 'SOS आपातकाल',
    sosModeRumor: 'अफवाह रिपोर्ट',
    sosModeInfra: 'सुविधा खराबी',
    sosEmergencyTypeLabel: 'गंभीर आपातकाल का प्रकार:',
    sosTypeStampede: 'भगदड़ / अत्यधिक दबाव जोखिम',
    sosTypeMedical: 'गंभीर चिकित्सा / हृदय सहायता',
    sosTypeRiver: 'नदी बहाव / डूबने का खतरा',
    sosTypeMissing: 'लापता बच्चा / बुजुर्ग',
    sosNameLabel: 'आपका नाम (वैकल्पिक)',
    sosPhoneLabel: 'आपका फोन नंबर (कॉल बैक हेतु)',
    sosGhatSelectLabel: 'आप वर्तमान में किस घाट पर हैं?',
    sosDetailsLabel: 'आपात स्थिति का विवरण (या माइक से बोलें)',
    sosTollFree: 'त्वरित टोल-फ्री नंबर:',
    sosAcknowledgedTitle: 'कंट्रोल रूम ने आपका संदेश प्राप्त कर लिया है',
    sosAcknowledgedDesc: 'निकटतम SDRF बचाव दल और मेडिकल टीम को आपकी लोकेशन भेज दी गई है।',
    sosTargetGhat: 'चयनित घाट:',
    sosAssignedUnit: 'नियुक्त बचाव दल:',
    sosReportedGps: 'दर्ज GPS लोकेशन:',
    sosCallPolice: 'पुलिस कॉल (112)',
    sosCallMedical: 'एम्बुलेंस कॉल (108)',
    sosCloseBtn: 'बीकन स्क्रीन बंद करें',

    ghatsTitle: 'नदी घाट एवं लाइव भीड़ घनत्व',
    ghatsSubtitle: 'ऑप्टिकल कैमरों और प्रवेश द्वारों से हर 30 सेकंड में अद्यतन आंकड़े।',
    ghatCardSectionTitle: 'लाइव स्नान घाट एवं सुरक्षा स्थिति',
    monitoredEmbankments: 'निगरानी किए जा रहे घाट',
    refreshEvery4s: 'हर 4 सेकंड में अपडेट',
    lifeguardsActive: 'SDRF गोताखोर एवं सुरक्षा बल सक्रिय',
    filterAllGhats: 'सभी घाट',
    filterFastestSafe: 'कम भीड़ / सबसे सुरक्षित',
    filterSurgeWatch: 'अत्यधिक भीड़ चेतावनी',
    recommendedSafeZone: 'अनुशंसित सुरक्षित स्नान क्षेत्र',
    capacityLoadLabel: 'क्षमता भार',
    pplPerSqm: 'व्यक्ति/वर्ग मी',
    minsUnit: 'मिनट',
    ftUnit: 'फीट',
    bottleneckAvoidLabel: 'बचने योग्य भीड़ मार्ग:',
    statusNominalBadge: 'सामान्य प्रवाह · सुरक्षित स्नान',
    statusModerateBadge: 'मध्यम भीड़ · सुगम स्नान',
    statusCongestedBadge: 'अधिक भीड़ · क्रमिक प्रवेश',
    statusCriticalBadge: 'अत्यधिक भीड़ · मार्ग परिवर्तन',
    safeRouteShort: 'सुरक्षित मार्ग',
    bookPassShort: 'पास बुक करें',
    listenSafetyTooltip: 'अपनी भाषा में इस घाट की सुरक्षा जानकारी सुनें',
    nominalFlow: 'सामान्य प्रवाह (<2 व्यक्ति/वर्ग मी)',
    moderateFlow: 'मध्यम भीड़ (2-3 व्यक्ति/वर्ग मी)',
    congestedFlow: 'अधिक भीड़ (3-4 व्यक्ति/वर्ग मी)',
    surgeCritical: 'अत्यधिक भीड़ खतरा (>4 व्यक्ति/वर्ग मी)',
    crowdDensity: 'भीड़ घनत्व',
    queueWait: 'प्रतीक्षा समय',
    waterSafety: 'जल गहराई',
    safeRouteBtn: 'सुरक्षित पैदल मार्ग',
    bookPassBtn: 'स्नान पास बुक करें',
    instantRedirectBtn: 'तुरंत सुरक्षित घाट पर जाएं',
    overcrowdedAlert: 'गंभीर भीड़ जमाव चेतावनी',
    safeDetourSuggested: 'अनुशंसित वैकल्पिक घाट',

    balancerTitle: 'समय एवं स्थान भीड़ संतुलक',
    equalMeritTitle: 'धार्मिक न्यास परिषद की आधिकारिक वैदिक समपुण्य घोषणा',
    equalMeritQuote: 'स्कंद पुराण एवं राज्य देवस्थान विभाग के अनुसार: पवित्र नदी के सभी प्रतिष्ठित घाटों पर पवित्र स्नान का आध्यात्मिक फल एक समान है। कम भीड़ वाले घाट पर स्नान करने से जान-माल की रक्षा होती है और पुण्य की प्राप्ति होती है।',
    rushHoursNotice: 'सुबह 04:30 - 07:30 और शाम 04:00 - 07:00 बजे सर्वाधिक भीड़ होती है। सुगम एवं सुरक्षित स्नान हेतु दोपहर अथवा अन्य समय चुनें।',

    settingsTitle: 'सेटिंग्स एवं प्राथमिकताएं',
    settingsSubtitle: 'सुरक्षा प्रदर्शन, भाषा, बुजुर्गों के लिए सुगमता और चेतावनी सूचनाएं',
    languageSelectTitle: 'एप्लिकेशन भाषा चुनें',
    languageSelectDesc: 'सभी दिशा-निर्देश, घाटों की स्थिति, नक्शे और घोषणाएं चुनी हुई भाषा में प्रदर्शित होंगी।',
    accessibilityTitle: 'वरिष्ठ नागरिक सुगमता मोड (20px+ बड़े अक्षर)',
    accessibilityDesc: 'अक्षरों का आकार न्यूनतम 20px करता है, गहरा काला व पीला कंट्रास्ट देता है और बड़े 52px बटन उपलब्ध कराता है।',
    accessibilityEnabled: 'सुगमता मोड सक्रिय (20px+ न्यूनतम फॉन्ट)',
    accessibilityDisabled: 'मानक डिस्प्ले मोड',
    notificationsTitle: 'भीड़ वृद्धि एवं मार्ग परिवर्तन पुश नोटिफिकेशन',
    notificationsDesc: 'जब भी किसी घाट पर भीड़ 4.0 व्यक्ति/वर्ग मी से अधिक होगी, आपके मोबाइल पर तुरंत सूचना आएगी।',
    notificationsActive: 'पुश नोटिफिकेशन सक्रिय हैं',
    notificationsEnableBtn: 'अलर्ट चालू करें',
    appearanceTitle: 'रंग स्वरूप',
    nightMode: 'रात्रि स्वरूप (डार्क)',
    dayMode: 'दिन स्वरूप (लाइट)',
    doneBtn: 'सहेजें और बंद करें',
  },

  mr: {
    appName: 'पुष्कर सहायक',
    appSubtitle: 'पवित्र गोदावरी व कुंभमेळा गर्दी सुरक्षा मंच',
    govPortalTitle: 'आंध्र प्रदेश शासन · पुष्करालु व कुंभ गर्दी सुरक्षा पोर्टल',
    officialPortalBadge: 'अधिकृत पोर्टल',
    pilgrimView: 'भाविकांची सुविधा',
    commandDesk: 'नियंत्रण कक्ष',
    helplineLabel: '24/7 हेल्पलाइन',
    policeLabel: 'पोलीस',
    ambulanceLabel: 'रुग्णवाहिका',
    audioAssistantLabel: 'श्रवण सहाय्यक (Audio TTS)',

    navGhats: 'घाट व गर्दी क्षमता',
    navBalancer: 'वेळ व जागा संतुलन',
    navParking: 'पार्किंग व शटल सेवा',
    navFactCheck: 'तथ्य पडताळणी कक्ष',
    navPasses: 'पवित्र स्नान ई-पास',
    navMissing: 'हरवले-सापडले कक्ष',
    navAudio: 'ऑडिओ मार्गदर्शक व सूचना',
    navCommandOverview: 'कमांड आढावा',
    navMultiAgency: '5-विभाग संयुक्त कक्ष',
    navMedicalCorridors: '108 ग्रीन कॉरिडोअर',
    navAiAnomaly: 'AI गर्दी धोका अंदाज',
    navIncidentDispatch: 'SDRF बचाव पथक',
    navPaMegaphone: 'ध्वनिक्षेपक उद्घोषणा',
    navVipMovement: 'VIP हालचाली नियंत्रण',
    navFlowScheduler: 'गर्दी प्रवाह शेड्युलर',
    navGateScanner: 'गेट QR स्कॅनर',
    navPilgrimTags: 'संकल्प सुरक्षा टॅग्स',
    navLiveRoutes: 'Google थेट मार्ग',
    navOfflineMap: 'ऑफलाइन नकाशा',
    navEmergencyGuide: 'आणीबाणी मार्गदर्शक',
    navCrowdFeed: 'थेट गर्दी फीड',
    navMyProfile: 'माझी प्रोफाइल',
    navTtsAlerts: 'ऑडिओ सुरक्षा सूचना (TTS)',
    navSentimentTriage: 'AI धोका व तक्रार विश्लेषण',
    navCrowdForecast: 'AI गर्दी अंदाज (3 तास)',
    navCrowdAnalytics: 'गर्दी विश्लेषण D3',
    navPaBroadcast: 'PA ऑडिओ प्रसारण (TTS)',
    navAiThreatTriage: 'AI धोका विश्लेषण',
    navLostFoundDesk: 'हरवले-सापडले कक्ष',
    navLiveCorridors: 'थेट कॉरिडोअर',
    navPilgrimTagsCmd: 'भाविक टॅग्स',

    sosButton: 'आपत्कालीन SOS',
    sosTitle: 'तातडीचे मदत बीकन',
    sosSubtitle: 'पोलीस व आपत्ती निवारण नियंत्रण कक्षास थेट संदेश',
    sosDictateBtn: 'माइक दाबून बोला (व्हॉइस इनपुट)',
    sosDictateListening: 'तुमचा आवाज ऐकला जात आहे... बोला',
    sosBroadcastBtn: 'तातडीने मदतीचा संदेश पाठवा',
    sirenLabel: 'तीव्र आवाजाचा सायरन (मार्ग मोकळा करण्यासाठी)',
    sirenDesc: 'गर्दीचा रस्ता मोकळा करण्यासाठी आणि स्वयंसेवकांना इशारा देण्यासाठी मोठा आवाज वाजवतो.',
    sirenStart: 'सायरन वाजवा',
    sirenStop: 'सायरन बंद करा',
    sosLiveLocationLock: 'सध्याचे GPS ठिकाण:',
    sosModeDistress: 'SOS आपत्कालीन मदत',
    sosModeRumor: 'अफवा तक्रार',
    sosModeInfra: 'सुविधा त्रुटी',
    sosEmergencyTypeLabel: 'आपत्कालीन परिस्थितीचा प्रकार:',
    sosTypeStampede: 'चेंगराचेंगरी / गर्दीचा धोका',
    sosTypeMedical: 'गंभीर वैद्यकीय मदत',
    sosTypeRiver: 'नदी प्रवाह / पाण्याचा धोका',
    sosTypeMissing: 'हरवलेले मूल / ज्येष्ठ नागरिक',
    sosNameLabel: 'तुमचे नाव (ऐच्छिक)',
    sosPhoneLabel: 'तुमचा फोन नंबर (संपर्कासाठी)',
    sosGhatSelectLabel: 'तुम्ही कोणत्या घाटावर आहात?',
    sosDetailsLabel: 'आपत्कालीन परिस्थितीची माहिती (किंवा व्हॉइसद्वारे बोला)',
    sosTollFree: 'तातडीचे टोल-फ्री क्रमांक:',
    sosAcknowledgedTitle: 'नियंत्रण कक्षाने तुमचा संदेश स्वीकारला आहे',
    sosAcknowledgedDesc: 'जवळच्या SDRF बचाव पथक व वैद्यकीय टीमला तुमचे GPS ठिकाण पाठवले आहे.',
    sosTargetGhat: 'निवडलेला घाट:',
    sosAssignedUnit: 'नियुक्त पथक:',
    sosReportedGps: 'नोंदवलेले GPS:',
    sosCallPolice: 'पोलीस कॉल (112)',
    sosCallMedical: 'रुग्णवाहिका (108)',
    sosCloseBtn: 'बीकन स्क्रीन बंद करा',

    ghatsTitle: 'नदी घाट व थेट गर्दी घनता',
    ghatsSubtitle: 'CCTV कॅमेरे व प्रवेशद्वारांतून दर ३० सेकंदांनी अद्ययावत माहिती.',
    ghatCardSectionTitle: 'थेट स्नान घाट व सुरक्षा स्थिती',
    monitoredEmbankments: 'निरीक्षणाखालील घाट',
    refreshEvery4s: 'दर ४ सेकंदांनी अपडेट',
    lifeguardsActive: 'SDRF जीवरक्षक व सुरक्षा दल तैनात',
    filterAllGhats: 'सर्व घाट',
    filterFastestSafe: 'कमी गर्दी / सुरक्षित',
    filterSurgeWatch: 'जास्त गर्दी इशारा',
    recommendedSafeZone: 'शिफारस केलेले सुरक्षित स्नान क्षेत्र',
    capacityLoadLabel: 'क्षमता भार',
    pplPerSqm: 'व्यक्ती/चौ.मी',
    minsUnit: 'मिनिटे',
    ftUnit: 'फूट',
    bottleneckAvoidLabel: 'टाळावा असा गर्दीचा मार्ग:',
    statusNominalBadge: 'सामान्य प्रवाह · सुरक्षित स्नान',
    statusModerateBadge: 'मध्यम गर्दी · सुरळीत स्नान',
    statusCongestedBadge: 'जास्त गर्दी · टप्प्याटप्प्याने प्रवेश',
    statusCriticalBadge: 'अतिगर्दी · मार्ग बदलला',
    safeRouteShort: 'सुरक्षित मार्ग',
    bookPassShort: 'पास बुक करा',
    listenSafetyTooltip: 'तुमच्या भाषेत घाटाची सुरक्षा माहिती ऐका',
    nominalFlow: 'सामान्य प्रवाह (<२ व्यक्ती/चौ.मी)',
    moderateFlow: 'मध्यम गर्दी (२-३ व्यक्ती/चौ.मी)',
    congestedFlow: 'जास्त गर्दी (३-४ व्यक्ती/चौ.मी)',
    surgeCritical: 'अतिधोकादायक गर्दी (>४ व्यक्ती/चौ.मी)',
    crowdDensity: 'गर्दी घनता',
    queueWait: 'रांगेतील वेळ',
    waterSafety: 'पाण्याची खोली',
    safeRouteBtn: 'सुरक्षित पायी मार्ग',
    bookPassBtn: 'स्नान पास बुक करा',
    instantRedirectBtn: 'सुरक्षित घाटाकडे वळा',
    overcrowdedAlert: 'गंभीर गर्दी चेंगराचेंगरी इशारा',
    safeDetourSuggested: 'पर्यायी सुरक्षित घाट',

    balancerTitle: 'वेळ व जागा गर्दी नियंत्रक',
    equalMeritTitle: 'अधिकृत वैदिक समपुण्य घोषणा',
    equalMeritQuote: 'स्कंद पुराण आणि धार्मिक न्यास प्राधिकरणाच्या नियमानुसार: पवित्र गोदावरी आणि गंगेच्या सर्व पावन घाटांवर स्नान करण्याचे आध्यात्मिक फळ समान आहे. गर्दी नसलेल्या घाटावर स्नान केल्याने जिवाचे रक्षण होते व पुण्य लाभते.',
    rushHoursNotice: 'सकाळी ०४:३० ते ०७:३० आणि संध्याकाळी ०४:०० ते ०७:०० या वेळेत प्रचंड गर्दी होते. शांत व सुरक्षित स्नानासाठी दुपारची वेळ निवडा.',

    settingsTitle: 'सेटिंग्ज व भाषा पर्याय',
    settingsSubtitle: 'सुरक्षा फलक, भाषा, ज्येष्ठ नागरिकांसाठी सुलभता आणि सूचना',
    languageSelectTitle: 'अ‍ॅपची भाषा निवडा',
    languageSelectDesc: 'सर्व दिशा, घाटांची माहिती, नकाशे व ऑडिओ सूचना संपूर्णपणे तुमच्या पसंतीच्या भाषेत दिसतील.',
    accessibilityTitle: 'ज्येष्ठ नागरिक सुलभता मोड (२०px+ मोठी अक्षरे)',
    accessibilityDesc: 'अक्षरांचा आकार किमान २०px करतो, गडद काळा व पिवळा रंग देऊन स्पष्टता वाढवतो आणि मोठी ५२px बटणे उपलब्ध करतो.',
    accessibilityEnabled: 'सुलभता मोड सुरू आहे (२०px+ किमान फॉन्ट)',
    accessibilityDisabled: 'सामान्य डिस्प्ले मोड',
    notificationsTitle: 'गर्दी वाढ व मार्ग बदल पुश नोटिफिकेशन्स',
    notificationsDesc: 'घाटावर गर्दी ४.० पेक्षा जास्त झाल्यास किंवा रस्ता बदलल्यास मोबाईलवर थेट सूचना मिळेल.',
    notificationsActive: 'पुश नोटिफिकेशन्स सक्रिय आहेत',
    notificationsEnableBtn: 'सूचना सुरू करा',
    appearanceTitle: 'रंग स्वरूप',
    nightMode: 'रात्र (डार्क मोड)',
    dayMode: 'दिवस (लाइट मोड)',
    doneBtn: 'जतन करा आणि बंद करा',
  },
};

export const LANGUAGE_OPTIONS: {
  code: Language;
  name: string;
  nativeName: string;
  shortCode: string;
  region: string;
  speechLocale: string;
}[] = [
  {
    code: 'en',
    name: 'English',
    nativeName: 'English',
    shortCode: 'EN',
    region: 'National / Official',
    speechLocale: 'en-IN',
  },
  {
    code: 'te',
    name: 'Telugu',
    nativeName: 'తెలుగు',
    shortCode: 'తె',
    region: 'Andhra Pradesh & Telangana (Godavari Pushkaralu)',
    speechLocale: 'te-IN',
  },
  {
    code: 'hi',
    name: 'Hindi',
    nativeName: 'हिन्दी',
    shortCode: 'हि',
    region: 'North India & Prayagraj (Maha Kumbh)',
    speechLocale: 'hi-IN',
  },
  {
    code: 'mr',
    name: 'Marathi',
    nativeName: 'मराठी',
    shortCode: 'म',
    region: 'Maharashtra (Nashik Trimbakeshwar Godavari Basin & Kumbh)',
    speechLocale: 'mr-IN',
  },
];

/**
 * Translation utility function with safe fallback to English.
 */
export function translate(
  language: Language,
  key: keyof TranslationStrings
): string {
  const activeMap = TRANSLATIONS[language] || TRANSLATIONS.en;
  return activeMap[key] || TRANSLATIONS.en[key] || String(key);
}

/**
 * Creates a bound translator helper for components outside or alongside PushkarContext.
 */
export function createTranslator(language: Language) {
  return (key: keyof TranslationStrings): string => translate(language, key);
}

/**
 * Picks localized inline string from a Partial<Record<Language, string>> map with English fallback.
 */
export function getLocalizedText(
  map: Partial<Record<Language, string>> & { en: string },
  language: Language
): string {
  return map[language] || map.en;
}

/**
 * Returns the localized name of a Ghat sector based on the active interface language.
 */
export function getLocalizedGhatName(
  ghat: {
    name: string;
    teluguName?: string;
    hindiName?: string;
    marathiName?: string;
  },
  language: Language
): string {
  if (language === 'te' && ghat.teluguName) return ghat.teluguName;
  if (language === 'hi' && ghat.hindiName) return ghat.hindiName;
  if (language === 'mr') return ghat.marathiName || ghat.hindiName || ghat.name;
  return ghat.name;
}

/**
 * Returns the localized safety status label for a Ghat status level.
 */
export function getLocalizedStatusLabel(
  status: 'nominal' | 'moderate' | 'congested' | 'surge_critical',
  language: Language
): string {
  switch (status) {
    case 'surge_critical':
      return translate(language, 'statusCriticalBadge');
    case 'congested':
      return translate(language, 'statusCongestedBadge');
    case 'moderate':
      return translate(language, 'statusModerateBadge');
    case 'nominal':
    default:
      return translate(language, 'statusNominalBadge');
  }
}

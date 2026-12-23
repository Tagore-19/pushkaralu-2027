export type EventType = 'godavari' | 'kumbh';

export type Language = 'en' | 'te' | 'hi' | 'mr';

export type CrowdStatus = 'nominal' | 'moderate' | 'congested' | 'surge_critical';

export type GhatGateState = 'open' | 'pulsed_entry' | 'closed_full' | 'vip_hold';

export interface GhatAmenitiesStatus {
  ladiesChanging: 'available' | 'busy' | 'full';
  toilets: 'clean' | 'busy' | 'maintenance';
  drinkingWaterOrs: 'available' | 'low';
  annadanamFood: 'serving' | 'closed';
  wheelchairsAvailable: number;
}

export interface GhatSuitabilityFlags {
  shallowSeniorSteps: boolean;
  pindaPradanamZone: boolean;
  babyFeedingRoom: boolean;
}

export interface GhatSector {
  id: string;
  name: string;
  teluguName: string;
  hindiName: string;
  marathiName?: string;
  river: string;
  locationCity: string;
  capacity: number;
  currentCount: number;
  density: number; // people per sq meter
  status: CrowdStatus;
  waitTimeMins: number;
  waterDepthFt: number;
  waterQualityIndex: number;
  riverCurrent: 'mild' | 'moderate' | 'strong';
  coordinates: { x: number; y: number }; // SVG map percentage coordinates
  mapDescription: string;
  facilities: string[];
  safeWalkingRoute: string[];
  bottlenecksToAvoid: string[];
  nearestParking: string;
  medicalCampDistanceM: number;
  geoCoordinates?: { lat: number; lng: number };
  photoUrl?: string;
  gateState?: GhatGateState;
  bathingSuspended?: boolean;
  riverFlowCumecs?: number;
  dangerWaterMarkFt?: number;
  sdrfBoatsDeployed?: number;
  volunteersOnDuty?: number;
  defaultMeetingPoint?: string;
  amenitiesStatus?: GhatAmenitiesStatus;
  suitabilityFlags?: GhatSuitabilityFlags;
}

export type IncidentPriority = 'low' | 'medium' | 'high' | 'critical';
export type IncidentStatus = 'reported' | 'dispatched' | 'on_scene' | 'resolved';
export type IncidentType =
  | 'stampede_risk'
  | 'medical'
  | 'missing_child'
  | 'river_rescue'
  | 'gate_blockage'
  | 'heat_exhaustion';

export interface EmergencyIncident {
  id: string;
  timestamp: string;
  ghatId: string;
  ghatName: string;
  type: IncidentType;
  priority: IncidentPriority;
  status: IncidentStatus;
  callerName: string;
  callerPhone: string;
  locationDesc: string;
  assignedUnit: string;
  details: string;
  reportedLatLong?: string;
}

export interface MissingPerson {
  id: string;
  name: string;
  age: number;
  gender: 'male' | 'female' | 'child';
  lastSeenGhat: string;
  clothesDescription: string;
  contactPerson: string;
  contactPhone: string;
  photoUrl?: string;
  status: 'searching' | 'located' | 'reunited';
  reportedAt: string;
  spokenLanguages: string[];
  nativePlace: string;
}

export interface HolyDipPass {
  id: string;
  pilgrimName: string;
  pilgrimPhone: string;
  partySize: number;
  date: string;
  timeSlot: string;
  ghatId: string;
  ghatName: string;
  qrCodeString: string;
  verificationCode?: string;
  specialAssistance: boolean;
  preferredLanguage?: Language;
  familyMeetingPoint?: string;
  issuedAt: string;
  status: 'active' | 'scanned_entered' | 'used' | 'cancelled';
  scannedAt?: string;
  scannedBy?: string;
}

export interface AnomalyAnalysisResult {
  riskLevel: 'NOMINAL_FLOW' | 'ELEVATED_RISK' | 'CRITICAL_SURGE';
  riskScore: number;
  primaryHazard: string;
  immediateAction: string;
  diversionRecommendation: string;
  crowdPsychologyNote: string;
}

export interface AnnouncementResult {
  announcement: string;
  englishTranslation?: string;
  recommendedCadence?: string;
  urgency?: 'NORMAL' | 'HIGH' | 'EMERGENCY';
  chime?: string;
}

export interface ParkingVehicleBreakdown {
  twoWheelersFree: number;
  carsAutosFree: number;
  busesFree: number;
  divyangDropBaysFree: number;
}

export interface ParkingFacility {
  id: string;
  name: string;
  location: string;
  totalSlots: number;
  occupiedSlots: number;
  status: 'available' | 'near_capacity' | 'full';
  shuttleNextDepartsInMins: number;
  shuttleFrequencyMins: number;
  targetGhatConnected: string;
  distanceToGhatKm: number;
  vehicleBreakdown?: ParkingVehicleBreakdown;
}

export interface TransitHub {
  id: string;
  name: string;
  type: 'railway' | 'bus_terminal' | 'highway_entry';
  crowdLevel: 'low' | 'moderate' | 'high' | 'surge';
  inflowPerHr: number;
  activeAdvisory: string;
  connectedShuttles: number;
}

export interface VipHoldbackAlert {
  id: string;
  ghatId: string;
  ghatName: string;
  vipNameOrConvoy: string;
  startTime: string;
  holdbackDurationMins: number;
  safeLimitMins: number; // e.g. 15 mins
  isOverLimit: boolean;
  estimatedHeldCrowd: number;
  requiredPulseRelease: string;
}

export interface RumourVerification {
  id: string;
  timestamp: string;
  rumourText: string;
  officialFact: string;
  verdict: 'FALSE_HOAX' | 'OFFICIAL_CONFIRMATION' | 'INVESTIGATING';
  verifiedBy: string;
  source: string;
  audioAnnouncementTe: string;
  audioAnnouncementHi: string;
  audioAnnouncementEn: string;
}

export type DepartmentAgency =
  | 'police_sdrf'
  | 'health_medical'
  | 'transport_apsrtc'
  | 'municipal_corporation'
  | 'endowments_temple';

export interface AuditLogEntry {
  id: string;
  timestamp: string;
  agency: DepartmentAgency;
  officerName: string;
  designation: string;
  action: string;
  sector: string;
  justification: string;
}

export interface EmergencyHospital {
  id: string;
  name: string;
  distanceKm: number;
  greenCorridorStatus: 'clear' | 'slow_traffic' | 'blocked';
  availableEmergencyBeds: number;
  totalBeds: number;
  icuAvailable: number;
  oxygenReady: boolean;
  contactEmergencyPhone: string;
}

export type NotificationType =
  | 'surge_warning'
  | 'surge_critical'
  | 'route_diversion'
  | 'holding_pen_update'
  | 'vip_holdback'
  | 'general';

export interface PushNotificationItem {
  id: string;
  title: string;
  message: string;
  timestamp: string;
  type: NotificationType;
  ghatId?: string;
  read: boolean;
}

export interface VipMovementSchedule {
  id: string;
  dignitaryName: string;
  protocolTier: 'Z+' | 'Y+' | 'Ministerial' | 'Akhara_Peetham' | 'Judiciary';
  targetGhatId: string;
  targetGhatName: string;
  scheduledArrival: string;
  etaMinutes: number;
  securityHoldbackZone: string;
  heldCrowdEstimate: number;
  holdingDurationMins: number;
  status: 'scheduled' | 'approaching' | 'at_ghat' | 'cleared';
  preEmptiveActionTaken: boolean;
  recommendedPulseRelease: string;
}

export interface BarrierReleaseSchedule {
  id: string;
  entryPointName: string;
  ghatId: string;
  currentInflowPpm: number; // people per minute
  suggestedPulseBatchSize: number; // e.g. 250
  suggestedIntervalSeconds: number; // e.g. 180s
  recommendedReleaseTime: string;
  historicalPeakMatch: string;
  bottleneckRiskScore: number; // 0-100%
  status: 'scheduled' | 'in_progress' | 'completed' | 'overridden';
  gateController: string;
}

export interface PilgrimTag {
  tagId: string; // e.g. "TAG-PK27-GODA-9481"
  pilgrimName: string;
  age: number;
  gender: 'male' | 'female' | 'other';
  bloodGroup: string;
  emergencyContactPhone: string;
  emergencyContactName: string;
  homeCityOrDistrict: string;
  assignedGhatId: string;
  assignedGhatName: string;
  holyDipTimeSlot: string;
  isVulnerable: boolean; // elderly > 65, child < 12, PwD
  wristbandColor: 'emerald' | 'amber' | 'azure' | 'purple' | 'crimson';
  medicalNotes?: string;
  familyMeetingPoint?: string;
  preferredLanguage?: Language;
  qrCodeData: string;
  issuedAt: string;
}

export interface TransitGhatRoute {
  id: string;
  title: string;
  fromName: string;
  fromCoordinates: { lat: number; lng: number };
  toGhatId: string;
  toGhatName: string;
  toCoordinates: { lat: number; lng: number };
  walkingDistanceKm: number;
  walkingTimeMins: number;
  crowdFriction: 'clear' | 'moderate' | 'heavy' | 'blocked';
  corridorType: 'dedicated_pedestrian' | 'pontoon_footbridge' | 'arterial_road' | 'vip_restricted';
  colorCode: string;
  directionsSteps: string[];
  googleMapsUrl: string;
}

export interface CrowdPullUpdate {
  id: string;
  timestamp: string;
  ghatId: string;
  ghatName: string;
  crowdLevel: CrowdStatus;
  density: number;
  heading: string;
  announcement: string;
  category: 'surge_warning' | 'detour_route' | 'weather_alert' | 'pontoon_status' | 'water_safety';
  active: boolean;
  actionRecommendation: string;
}

export type LostFoundCategory = 'family_member' | 'missing_item';
export type LostFoundStatus = 'searching' | 'sighted' | 'recovered' | 'reunited';

export interface LostFoundReport {
  id: string;
  category: LostFoundCategory;
  itemType?: string; // e.g. 'Elderly Relative', 'Child', 'Wallet', 'Gold Ornament', 'Mobile Phone', 'Bag/Luggage'
  title: string;
  description: string;
  lastSeenGhat: string;
  contactName: string;
  contactPhone: string;
  status: LostFoundStatus;
  photoDataUrl?: string;
  reportedAt: string;
  spokenLanguages?: string[];
  nativePlace?: string;
  updatedByVolunteer?: string;
}

export interface HistoricalCrowdHourlyData {
  hour: number; // 0 to 23
  hourLabel: string; // e.g. "04:00 AM"
  density2015Pushkar: number; // ppl/m²
  density2025Kumbh: number; // ppl/m²
  projected2027: number; // ppl/m²
  inflowRate: number; // pilgrims/minute
  riskZone: 'safe' | 'caution' | 'critical';
  historicalEventNote?: string;
}

export interface GhatHistoricalAnalytics {
  ghatId: string;
  ghatName: string;
  peakHour: string;
  maxDensity2015: number;
  maxDensity2027Projected: number;
  hourlyTrends: HistoricalCrowdHourlyData[];
  keyRiskBottlenecks: string[];
}

export interface WeatherCondition {
  location: string;
  temperatureC: number;
  feelsLikeC: number;
  condition: 'Sunny' | 'Partly Cloudy' | 'Humid & Overcast' | 'Thunderstorm Alert' | 'Heavy Rain Squall' | 'Chilly Fog';
  humidityPercent: number;
  windSpeedKmh: number;
  uvIndex: number;
  riverWaterTempC: number;
  riverCurrentKnots: number;
  airQualityAqi: number;
  precipitationRiskPercent: number;
  activeAlert?: {
    id: string;
    level: 'advisory' | 'warning' | 'severe';
    title: string;
    description: string;
    crowdImpact: string;
    safetyRecommendation: string;
    effectiveUntil: string;
  };
  hourlyForecast: {
    time: string;
    tempC: number;
    feelsLikeC: number;
    popPercent: number;
    condition: string;
    crowdBehaviorRecommendation: string;
  }[];
}

export interface GhatCrowdPrediction {
  ghatId: string;
  ghatName: string;
  currentDensity: number;
  currentCount: number;
  capacity: number;
  status: CrowdStatus;
  predictions: {
    hoursAhead: number; // 1, 2, 3
    timeLabel: string;
    predictedDensity: number;
    predictedCount: number;
    confidenceScore: number;
    crowdStatus: CrowdStatus;
    inflowTrend: 'rising' | 'peaking' | 'easing' | 'steady';
    isOptimalDipWindow: boolean;
  }[];
  bestTimeToVisit: {
    window: string;
    expectedDensity: number;
    reason: string;
  };
}

export type SafetyTtsLanguage = 'te' | 'hi' | 'mr' | 'en';

export interface CriticalSafetyAlertAnnouncement {
  id: string;
  category: 'stampede_prevention' | 'weather_hazard' | 'heat_hydration' | 'lost_person' | 'safe_diversion' | 'emergency_evacuation';
  urgency: 'critical' | 'high' | 'advisory';
  iconType: string;
  contextNote: string;
  targetGhat?: string;
  recommendedSpeed: number;
  titles: {
    te: string;
    hi: string;
    mr: string;
    en: string;
  };
  scripts: {
    te: string;
    hi: string;
    mr: string;
    en: string;
  };
  chimeSound?: string;
}

export type SosReportCategory =
  | 'widespread_panic'
  | 'viral_rumor'
  | 'infrastructure_complaint'
  | 'medical_emergency'
  | 'missing_person'
  | 'general_feedback';

export type SentimentLevel =
  | 'EXTREME_PANIC'
  | 'HIGH_ANXIETY'
  | 'FRUSTRATED_ANGER'
  | 'UNCERTAIN_RUMOR'
  | 'CALM_CONSTRUCTIVE';

export interface SosSentimentAnalysis {
  category: SosReportCategory;
  categoryLabel: string;
  sentimentLevel: SentimentLevel;
  panicScore: number; // 0-100
  rumorProbability: number; // 0-100
  escalationRisk: 'CRITICAL_URGENT' | 'HIGH_ELEVATED' | 'MODERATE' | 'ROUTINE';
  keyEmotionKeywords: string[];
  threatSummary: string;
  clusterWarning?: string;
  recommendedImmediateAction: string;
  dispatchAgency: 'police_sdrf' | 'health_medical' | 'municipal_corporation' | 'transport_apsrtc' | 'endowments_temple';
  suggestedBroadcastResponse?: {
    te: string;
    hi: string;
    en: string;
  };
}

export interface SosFeedbackReport {
  id: string;
  timestamp: string;
  reportType: 'sos_distress' | 'pilgrim_feedback' | 'rumor_alert';
  callerName: string;
  callerPhone: string;
  ghatId: string;
  ghatName: string;
  rawText: string;
  locationDetails: string;
  reportedLatLong?: string;
  status: 'pending_triage' | 'escalated_investigating' | 'action_dispatched' | 'resolved';
  sentimentAnalysis?: SosSentimentAnalysis;
  officialResolutionNotes?: string;
  upvotesOrCorroborations?: number;
}

export type ShuttleStatus = 'en_route' | 'boarding' | 'delayed' | 'full';

export interface ShuttleStop {
  id: string;
  name: string;
  teluguName: string;
  hindiName?: string;
  locationDesc: string;
  coordinates: { x: number; y: number }; // SVG map percentage coordinates (0-100)
  routesServed: string[];
  nextBusEtaMins: number;
  nearestGhatId: string;
  nearestGhatDistanceM: number;
  amenities: string[];
  waitingDevotees: number;
}

export interface ShuttleBus {
  id: string;
  busNumber: string; // e.g. 'AP-05-Z-2027'
  routeName: string; // e.g. 'Route 1: Arts College ↔ Kotilingala ↔ Pushkar'
  routeId: string;
  routeColor: string;
  status: ShuttleStatus;
  currentCoordinates: { x: number; y: number }; // Current position on map (0-100)
  speedKmH: number;
  currentLocationDesc: string;
  nextStopId: string;
  nextStopName: string;
  etaNextStopMins: number;
  occupancyPercent: number; // 0-100
  availableSeats: number;
  totalSeats: number;
  isFreeService: boolean; // Always true for government free pushkaralu seva
  wheelchairAccessible: boolean;
  driverContact?: string;
  headingDeg?: number;
  currentWaypointIndex: number;
  routeWaypoints: { x: number; y: number }[]; // Coordinates connecting the roads
}

export interface DispersalSlot {
  slotNumber: number;
  timeWindow: string; // e.g. "00:00 - 00:15"
  phaseName: string;
  actionProtocol: string;
  tacticalGates: string;
  targetDensityAtEnd: number; // e.g. 3.2
  estimatedRelocatedCount: number;
  receiverGhatId: string;
  receiverGhatName: string;
}

export interface DispersalBroadcasts {
  publicAddress: {
    te: string;
    hi: string;
    mr?: string;
    en: string;
  };
  policeTacticalOrder: string;
  volunteerActionChecklist: string[];
}

export interface AiCrowdDispersalPlan {
  planId: string;
  targetGhatId: string;
  targetGhatName: string;
  startingDensity: number;
  projectedFinalDensity: number;
  totalEstimatedDurationMinutes: number;
  devoteesToRelocate: number;
  optimalClearingSlots: DispersalSlot[];
  automatedBroadcasts: DispersalBroadcasts;
  safetyPrecautions: string[];
  confidenceScore: number;
  generatedAt: string;
  isAiGenerated?: boolean;
}

export type EvacuationHazardType =
  | 'road_blockage'
  | 'emergency_vehicle_zone'
  | 'barricade_lock'
  | 'vip_sterile_corridor';

export interface EvacuationHazardZone {
  id: string;
  name: string;
  type: EvacuationHazardType;
  blockedEdgeKey: string; // e.g. 'kotilingala-ghat__clock-tower'
  locationDesc: string;
  coordinates: { x: number; y: number };
  severity: 'blocked' | 'sterile_emergency';
  active: boolean;
  notes: string;
}

export interface EvacuationRouteCorridor {
  corridorId: string;
  routeName: string;
  tier: 'primary' | 'secondary_backup';
  destinationSafeZone: string;
  estimatedClearanceMins: number;
  walkingDistanceM: number;
  corridorWidthM: number;
  maxThroughputPpm: number;
  avoidedHazards: string[];
  waypoints: { x: number; y: number; label: string }[];
  turnByTurnDirectives: string[];
  bottleneckCheck: string;
  marshalStationsNeeded: number;
}

export interface AiEvacuationRoutePlan {
  planId: string;
  sourceGhatId: string;
  sourceGhatName: string;
  sourceDensity: number;
  headcountToEvacuate: number;
  urgencyLevel: 'PRE_EMPTIVE' | 'URGENT_DIVERSION' | 'CRITICAL_EVACUATION';
  activeBlockagesCount: number;
  emergencyZonesClearedCount: number;
  primaryCorridor: EvacuationRouteCorridor;
  secondaryCorridor: EvacuationRouteCorridor;
  hazardAvoidanceSummary: string;
  emergencyVehicleClearanceOrder: string;
  multilingualGuidance: {
    te: string;
    hi: string;
    mr: string;
    en: string;
  };
  confidenceScore: number;
  generatedAt: string;
  isAiGenerated?: boolean;
}

export interface EmergencyContactEntry {
  name: string;
  phone: string;
  relation: string;
}

export interface SavedEmergencyContacts {
  primary: EmergencyContactEntry;
  secondary: EmergencyContactEntry;
  updatedAt?: string;
}

export interface RitualReminder {
  id: string;
  ritualId: string;
  ritualTitle: string;
  sankalpaTagId: string;
  sankalpaLabel: string;
  ghatId: string;
  ghatName: string;
  reminderTime: string; // HH:MM (24-hour)
  leadMinutes: number; // 0, 10, 15, 30
  enabled: boolean;
  lastTriggeredDate?: string; // YYYY-MM-DD
}

export type HazardOverlayMode = 'flood' | 'heat' | 'sar' | 'ndvi';

export type VerificationDecision = 'AUTO_VERIFIED' | 'MANUAL_REVIEW' | 'FLAGGED_REJECTED';

export interface ShapContribution {
  feature: string;
  valueLabel: string;
  shapDelta: number; // e.g. +0.28 or -0.11
  description: string;
}

export interface GridCell {
  id: string; // e.g. "CELL-C4"
  row: number;
  col: number;
  wardName: string;
  taluka: string;
  lat: number;
  lon: number;
  // Static NASA SRTM 30m DEM Terrain features
  elevationM: number;
  slopeDeg: number;
  twi: number; // Topographic Wetness Index (4.0 to 16.5)
  distanceToRiverM: number;
  primaryCrop: 'Paddy (Rice)' | 'Sugarcane' | 'Maize' | 'Soybean' | 'Wheat';
  registeredFarmers: number;
  outdoorWorkers: number;
  // Dynamic weather & satellite telemetry
  baseRainfall72hMm: number;
  soilMoisturePct: number;
  sarPreFloodDb: number; // Sentinel-1 VV backscatter baseline (e.g. -11.2 dB)
  sarPostFloodDb: number; // Sentinel-1 VV backscatter current (e.g. -19.8 dB when flooded)
  ndviBaseline: number; // Sentinel-2 L2A pre-event NDVI (e.g. 0.74)
  ndviCurrent: number; // Sentinel-2 L2A post-event NDVI (e.g. 0.36)
}

export interface ComputedGridRisk {
  cell: GridCell;
  effectiveRainfall72hMm: number;
  effectiveTempC: number;
  effectiveHumidityPct: number;
  // XGBoost Flood Susceptibility (0 - 100)
  floodRiskScore: number;
  floodRiskLevel: 'CRITICAL' | 'HIGH' | 'MODERATE' | 'LOW';
  shapBaseValue: number;
  shapContributions: ShapContribution[];
  // Heat-Stress Calculator (Heat Index & WBGT approximation)
  heatIndexC: number;
  wbgtC: number;
  heatStressLevel: 'EXTREME_DANGER' | 'HIGH_CAUTION' | 'MODERATE' | 'SAFE';
  safeWorkWindow: string;
  restRatioRecommendation: string;
  // Satellite Anomaly Signals
  sarDeltaDb: number;
  sarWaterDetected: boolean;
  ndviDropPct: number;
  cropStressConfirmed: boolean;
}

export interface ForensicGateResult {
  score: number; // 0-100
  status: 'PASS' | 'WARN' | 'FAIL';
  exifCameraModel: string;
  exifTimestampIso: string;
  exifGpsLat: number;
  exifGpsLon: number;
  gpsDistanceFromGridM: number;
  pHashHex: string;
  nearestHistoricalPHash: string;
  hammingDistance: number; // 0 = exact duplicate, >12 = unique
  isDuplicateRecycled: boolean;
  screenRecaptureArtifactScore: number; // 0.00 to 1.00 (Moiré / bezel / LCD glare)
  laplacianSharpness: number;
  summary: string;
}

export interface WeatherPhysicsGateResult {
  score: number; // 0-100
  status: 'PASS' | 'WARN' | 'FAIL';
  openMeteo72hRainMm: number;
  openMeteoMaxTempC: number;
  openMeteoSoilMoisturePct: number;
  weatherConsistentWithClaim: boolean;
  solarElevationDeg: number; // Astral solar elevation angle at GPS + timestamp
  solarAzimuthDeg: number;
  daylightState: 'DAYLIGHT' | 'TWILIGHT' | 'NIGHTTIME_DARK';
  imageBrightnessLuma: number; // 0 - 255
  solarPhysicsConsistent: boolean;
  summary: string;
}

export interface SatelliteGateResult {
  score: number; // 0-100
  status: 'PASS' | 'WARN' | 'FAIL';
  sentinel1PassId: string;
  sarPreDb: number;
  sarPostDb: number;
  sarDeltaDb: number;
  standingWaterConfirmed: boolean;
  sentinel2PassId: string;
  ndviPre: number;
  ndviPost: number;
  ndviDeltaPct: number;
  vegetationLossConfirmed: boolean;
  cloudCoverPct: number; // Shows why SAR radar is crucial under 85%+ monsoon cloud cover
  summary: string;
}

export interface VisionAnalysisResult {
  modelUsed: string;
  damageCategory: 'Floodwater Inundation' | 'Bacterial Leaf Blight' | 'Severe Crop Lodging & Waterlogging' | 'Screen Recapture / Unverified Scene';
  detectedCrop: string;
  diseaseOrHazardName: string;
  severityPct: number;
  visionConfidencePct: number;
  agronomicAdvisory: string;
  visualEvidenceNotes: string[];
}

export interface ClaimSubmission {
  id: string;
  claimantName: string;
  stakeholderRole: 'Smallholder Farmer' | 'Marginal Tenant Farmer' | 'Agri-Cooperative Lead';
  phoneMasked: string;
  submissionChannel: 'Mobile Web Portal' | 'Telegram Bot (@SatVerifyBot)' | 'WhatsApp Sandbox';
  submittedAtIso: string;
  gridId: string;
  wardName: string;
  lat: number;
  lon: number;
  cropType: 'Paddy (Rice)' | 'Sugarcane' | 'Maize' | 'Soybean' | 'Wheat';
  claimedHazard: 'Flash Flood Inundation' | 'Bacterial Leaf Blight' | 'Storm Crop Lodging';
  claimedAreaHectares: number;
  estimatedPayoutInr: number;
  imageUrl: string;
  vision: VisionAnalysisResult;
  gate1Forensics: ForensicGateResult;
  gate2WeatherPhysics: WeatherPhysicsGateResult;
  gate3Satellite: SatelliteGateResult;
  trustScore: number; // 0-100 weighted explainable score
  decision: VerificationDecision;
  explainableReasons: string[];
  payoutStatus: 'DISBURSED_DBT' | 'READY_FOR_DISBURSAL' | 'QUEUED_FIELD_AUDIT' | 'BLOCKED_FRAUD_HOLD';
}

export interface StakeholderRecipient {
  id: string;
  name: string;
  role: 'Smallholder Farmer' | 'Outdoor Farm Laborer' | 'Delivery Gig Worker' | 'Construction Crew Lead';
  gridId: string;
  wardName: string;
  lat: number;
  lon: number;
  channel: 'WhatsApp' | 'Telegram';
  preferredLanguage: 'English' | 'Marathi' | 'Hindi';
}

export interface DispatchedAlert {
  id: string;
  timestampIso: string;
  gridId: string;
  wardName: string;
  spatialQuery: string; // e.g. "ST_Within(recipient.geom, grid_cell.geom)"
  hazardType: 'FLOOD_WARNING' | 'HEAT_STRESS_WBGT' | 'SATELLITE_CLAIM_UPDATE';
  severity: 'CRITICAL' | 'HIGH' | 'ADVISORY';
  recipientCount: number;
  language: 'English' | 'Marathi' | 'Hindi';
  messageText: string;
  voiceAdvisoryScript: string;
}

export interface MandiPriceForecastPoint {
  dayLabel: string;
  dateIso: string;
  historicalInrPerQuintal?: number;
  forecastInrPerQuintal: number;
  lowerBoundInr: number;
  upperBoundInr: number;
}

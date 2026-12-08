import {
  ClaimSubmission,
  DispatchedAlert,
  GridCell,
  MandiPriceForecastPoint,
  StakeholderRecipient,
} from '../types/satverify';
import {
  computeGridCellRisk,
  evaluateMultiGateVerification,
} from '../utils/geoPhysicsEngine';

export const SAMPLE_IMAGES = {
  FLOOD_PADDY: '/src/assets/images/sample_flood_paddy_field_1796748481607.jpg',
  LEAF_BLIGHT: '/src/assets/images/sample_crop_leaf_blight_1796748480453.jpg',
  SPOOFED_MONITOR: '/src/assets/images/sample_spoofed_recycled_flood_1796748482827.jpg',
  SEVERE_LODGING: '/src/assets/images/sample_severe_lodging_crop_1796748483495.jpg',
};

const WARD_NAMES: Record<string, { name: string; taluka: string; crop: GridCell['primaryCrop'] }> = {
  'A1': { name: 'Panhala Upland North', taluka: 'Panhala', crop: 'Soybean' },
  'A2': { name: 'Waghbil Terrace Ward 2', taluka: 'Panhala', crop: 'Maize' },
  'A3': { name: 'Kotoli Ridge Sector', taluka: 'Panhala', crop: 'Soybean' },
  'A4': { name: 'Bambavade Foothills', taluka: 'Shahuwadi', crop: 'Wheat' },
  'A5': { name: 'bidri North Plateau', taluka: 'Kagal', crop: 'Soybean' },
  'A6': { name: 'Alate Foothill Grid', taluka: 'Hatkanangale', crop: 'Maize' },
  'A7': { name: 'Rukadi North Terrace', taluka: 'Hatkanangale', crop: 'Soybean' },
  'A8': { name: 'Shirol Upper Canal', taluka: 'Shirol', crop: 'Wheat' },

  'B1': { name: 'Kale Mid-Slope Ward 4', taluka: 'Panhala', crop: 'Maize' },
  'B2': { name: 'Kerle Valley Basin', taluka: 'Karveer', crop: 'Sugarcane' },
  'B3': { name: 'Nigave Floodplain Edge', taluka: 'Karveer', crop: 'Paddy (Rice)' },
  'B4': { name: 'Shiye Lowland Bend', taluka: 'Karveer', crop: 'Paddy (Rice)' },
  'B5': { name: 'Toph Agricultural Zone', taluka: 'Hatkanangale', crop: 'Sugarcane' },
  'B6': { name: 'Atigre Canal Sector', taluka: 'Hatkanangale', crop: 'Maize' },
  'B7': { name: 'Mangaon River Approach', taluka: 'Hatkanangale', crop: 'Paddy (Rice)' },
  'B8': { name: 'Jaysingpur West Grid', taluka: 'Shirol', crop: 'Sugarcane' },

  'C1': { name: 'Balinge River Confluence', taluka: 'Karveer', crop: 'Paddy (Rice)' },
  'C2': { name: 'Chikhali Meander Lowland', taluka: 'Karveer', crop: 'Paddy (Rice)' },
  'C3': { name: 'Prayag Chikhali Basin', taluka: 'Karveer', crop: 'Paddy (Rice)' },
  'C4': { name: 'Panchganga Lowland Ward 14', taluka: 'Karveer', crop: 'Paddy (Rice)' },
  'C5': { name: 'Shiroli Floodplain Core', taluka: 'Hatkanangale', crop: 'Paddy (Rice)' },
  'C6': { name: 'Halondi Oxbow Sector', taluka: 'Hatkanangale', crop: 'Sugarcane' },
  'C7': { name: 'Ingali Riverbank Ward 9', taluka: 'Hatkanangale', crop: 'Paddy (Rice)' },
  'C8': { name: 'Kurundwad Confluence', taluka: 'Shirol', crop: 'Paddy (Rice)' },

  'D1': { name: 'Kuditre Sugar Belt', taluka: 'Karveer', crop: 'Sugarcane' },
  'D2': { name: 'Ambewadi Levee South', taluka: 'Karveer', crop: 'Paddy (Rice)' },
  'D3': { name: 'Wadanage Flood Terrace', taluka: 'Karveer', crop: 'Paddy (Rice)' },
  'D4': { name: 'Uchgaon Agri-Corridor', taluka: 'Karveer', crop: 'Maize' },
  'D5': { name: 'Mudshingi Canal Ward 11', taluka: 'Karveer', crop: 'Sugarcane' },
  'D6': { name: 'Rendal River Meander', taluka: 'Hatkanangale', crop: 'Paddy (Rice)' },
  'D7': { name: 'Hupari Lowland Basin', taluka: 'Hatkanangale', crop: 'Paddy (Rice)' },
  'D8': { name: 'Nrusinhawadi Sangam', taluka: 'Shirol', crop: 'Paddy (Rice)' },

  'E1': { name: 'Parite Southern Slope', taluka: 'Karveer', crop: 'Maize' },
  'E2': { name: 'Ispurlie Terrace Ward', taluka: 'Karveer', crop: 'Soybean' },
  'E3': { name: 'Pachgaon Mid-Elevation', taluka: 'Karveer', crop: 'Wheat' },
  'E4': { name: 'Gokul Shirgaon Plateau', taluka: 'Karveer', crop: 'Maize' },
  'E5': { name: 'Kagal North Irrigation', taluka: 'Kagal', crop: 'Sugarcane' },
  'E6': { name: 'Sangaon Dudhganga Bank', taluka: 'Kagal', crop: 'Paddy (Rice)' },
  'E7': { name: 'Pattankodoli Basin', taluka: 'Hatkanangale', crop: 'Soybean' },
  'E8': { name: 'Dattawad River Bend', taluka: 'Shirol', crop: 'Paddy (Rice)' },

  'F1': { name: 'Radhanagari Feeder Ridge', taluka: 'Radhanagari', crop: 'Soybean' },
  'F2': { name: 'Rashivade Upland Grid', taluka: 'Radhanagari', crop: 'Wheat' },
  'F3': { name: 'Murgud Dryland Sector', taluka: 'Kagal', crop: 'Soybean' },
  'F4': { name: 'Kagal East Agro-Park', taluka: 'Kagal', crop: 'Maize' },
  'F5': { name: 'Kenavade Upper Bench', taluka: 'Kagal', crop: 'Wheat' },
  'F6': { name: 'Sulakud Canal Tail', taluka: 'Kagal', crop: 'Sugarcane' },
  'F7': { name: 'Borgavadi Ridge Ward', taluka: 'Kagal', crop: 'Soybean' },
  'F8': { name: 'akiwat Southern Floodplain', taluka: 'Shirol', crop: 'Paddy (Rice)' },
};

const ROW_LETTERS = ['A', 'B', 'C', 'D', 'E', 'F'];

/**
 * Generates the 48 (6 rows x 8 cols) 1 km x 1 km PostGIS spatial grid cells
 * across the Panchganga-Krishna River Basin (Kolhapur District, Maharashtra).
 * Rows C and D trace the main Panchganga river channel from west to east.
 */
export const DISTRICT_GRID_CELLS: GridCell[] = (() => {
  const cells: GridCell[] = [];
  const baseLat = 16.745; // North edge
  const baseLon = 74.195; // West edge

  for (let r = 0; r < 6; r++) {
    for (let c = 0; c < 8; c++) {
      const code = `${ROW_LETTERS[r]}${c + 1}`;
      const meta = WARD_NAMES[code];
      const lat = Number((baseLat - r * 0.009).toFixed(4)); // ~1 km N-S step
      const lon = Number((baseLon + c * 0.0095).toFixed(4)); // ~1 km E-W step

      // River runs primarily through Row C (r=2) and Row D (r=3), curving down at col 6-7
      const riverCenterRow = c >= 5 ? 2.7 : 2.3;
      const distRows = Math.abs(r - riverCenterRow);
      const distanceToRiverM = Math.max(
        110,
        Math.round(distRows * 920 + ((r * 7 + c * 13) % 190))
      );

      const isRiverChannel = distRows < 0.85;
      const isSecondaryLowland = distRows < 1.55;

      const elevationM = isRiverChannel
        ? 530 + ((c * 3 + r * 2) % 7)
        : isSecondaryLowland
        ? 541 + ((c * 4 + r * 3) % 11)
        : 558 + Math.round(distRows * 14);

      const slopeDeg = isRiverChannel
        ? Number((0.5 + ((c + r) % 4) * 0.2).toFixed(1))
        : isSecondaryLowland
        ? Number((1.4 + ((c + r) % 5) * 0.35).toFixed(1))
        : Number((3.2 + ((c * 2 + r) % 6) * 0.6).toFixed(1));

      const twi = isRiverChannel
        ? Number((13.6 + ((c + r) % 4) * 0.65).toFixed(1))
        : isSecondaryLowland
        ? Number((10.4 + ((c + r) % 4) * 0.55).toFixed(1))
        : Number((6.2 + ((c + r) % 5) * 0.45).toFixed(1));

      const baseRainfall72hMm = isRiverChannel
        ? 172 + ((c * 11 + r * 7) % 46)
        : isSecondaryLowland
        ? 124 + ((c * 9 + r * 5) % 38)
        : 68 + ((c * 7 + r * 3) % 34);

      const soilMoisturePct = isRiverChannel
        ? 86 + ((c + r) % 11)
        : isSecondaryLowland
        ? 71 + ((c * 2 + r) % 12)
        : 48 + ((c * 3 + r) % 15);

      const sarPreFloodDb = Number((-11.1 - ((r + c) % 4) * 0.3).toFixed(1));
      const sarPostFloodDb = isRiverChannel
        ? Number((-18.4 - ((c + r) % 4) * 0.6).toFixed(1))
        : isSecondaryLowland
        ? Number((-14.6 - ((c + r) % 4) * 0.5).toFixed(1))
        : Number((-11.6 - ((c + r) % 3) * 0.3).toFixed(1));

      const ndviBaseline = Number((0.72 + ((c + r) % 5) * 0.02).toFixed(2));
      const ndviCurrent = isRiverChannel
        ? Number((0.33 + ((c + r) % 4) * 0.03).toFixed(2))
        : isSecondaryLowland
        ? Number((0.46 + ((c + r) % 4) * 0.04).toFixed(2))
        : Number((0.66 + ((c + r) % 4) * 0.02).toFixed(2));

      cells.push({
        id: `CELL-${code}`,
        row: r,
        col: c,
        wardName: meta.name,
        taluka: meta.taluka,
        lat,
        lon,
        elevationM,
        slopeDeg,
        twi,
        distanceToRiverM,
        primaryCrop: meta.crop,
        registeredFarmers: 64 + ((r * 19 + c * 23) % 95),
        outdoorWorkers: 38 + ((r * 13 + c * 17) % 72),
        baseRainfall72hMm,
        soilMoisturePct,
        sarPreFloodDb,
        sarPostFloodDb,
        ndviBaseline,
        ndviCurrent,
      });
    }
  }
  return cells;
})();

export const HISTORICAL_PHASH_LEDGER: string[] = [
  '8f3b2190c4e71a6d', // Archived 2024 flood photo used in prior payout
  '4c91e073a5b82d14',
  'd71209f4a8e36b51',
  '19a8c3f204e77b92',
];

export const INITIAL_CLAIMS: ClaimSubmission[] = (() => {
  const cellC4 = DISTRICT_GRID_CELLS.find((c) => c.id === 'CELL-C4')!;
  const cellB5 = DISTRICT_GRID_CELLS.find((c) => c.id === 'CELL-B5')!;
  const cellA3 = DISTRICT_GRID_CELLS.find((c) => c.id === 'CELL-A3')!;
  const cellD6 = DISTRICT_GRID_CELLS.find((c) => c.id === 'CELL-D6')!;

  const riskC4 = computeGridCellRisk(cellC4);
  const riskB5 = computeGridCellRisk(cellB5);
  const riskA3 = computeGridCellRisk(cellA3);
  const riskD6 = computeGridCellRisk(cellD6);

  // Claim 1: Auto-Verified Flash Flood Paddy Inundation at CELL-C4
  const eval1 = evaluateMultiGateVerification({
    gridRisk: riskC4,
    claimedHazard: 'Flash Flood Inundation',
    visionConfidencePct: 95,
    exifCameraModel: 'Xiaomi Redmi Note 13 Pro · f/1.7',
    exifTimestampIso: '2026-08-14T07:42:00Z', // 13:12 IST Daylight
    exifGpsLat: cellC4.lat + 0.0004,
    exifGpsLon: cellC4.lon - 0.0003,
    pHashHex: 'f27a94c138e05b62',
    historicalPHashes: HISTORICAL_PHASH_LEDGER,
    screenRecaptureArtifactScore: 0.04,
    imageBrightnessLuma: 154,
  });

  // Claim 2: Auto-Verified Bacterial Leaf Blight at CELL-B5
  const eval2 = evaluateMultiGateVerification({
    gridRisk: riskB5,
    claimedHazard: 'Bacterial Leaf Blight',
    visionConfidencePct: 92,
    exifCameraModel: 'Samsung Galaxy M34 5G · f/1.8',
    exifTimestampIso: '2026-08-14T05:18:00Z', // 10:48 IST Daylight
    exifGpsLat: cellB5.lat - 0.0002,
    exifGpsLon: cellB5.lon + 0.0005,
    pHashHex: 'a61e80b492c73d19',
    historicalPHashes: HISTORICAL_PHASH_LEDGER,
    screenRecaptureArtifactScore: 0.07,
    imageBrightnessLuma: 142,
  });

  // Claim 3: Flagged / Spoofed Screen-of-Screen Recapture + Recycled pHash + Nighttime Solar Mismatch at CELL-A3
  const eval3 = evaluateMultiGateVerification({
    gridRisk: riskA3,
    claimedHazard: 'Flash Flood Inundation',
    visionConfidencePct: 61,
    exifCameraModel: 'EXIF Metadata Stripped (WhatsApp Re-save)',
    exifTimestampIso: '2026-08-14T20:15:00Z', // 01:45 AM IST Nighttime
    exifGpsLat: cellA3.lat + 0.032, // 3.5 km GPS spoof offset
    exifGpsLon: cellA3.lon - 0.028,
    pHashHex: '8f3b2190c4e71a6c', // 1-bit diff from historical ledger entry '8f3b2190c4e71a6d'
    historicalPHashes: HISTORICAL_PHASH_LEDGER,
    screenRecaptureArtifactScore: 0.89, // High moiré + monitor bezel detected
    imageBrightnessLuma: 164,
  });

  // Claim 4: Manual Review Storm Crop Lodging & Waterlogging at CELL-D6 (Twilight capture + moderate GPS drift)
  const eval4 = evaluateMultiGateVerification({
    gridRisk: riskD6,
    claimedHazard: 'Storm Crop Lodging',
    visionConfidencePct: 87,
    exifCameraModel: 'Realme Narzo 60X · f/1.8',
    exifTimestampIso: '2026-08-14T13:05:00Z', // 18:35 IST Dusk/Twilight
    exifGpsLat: cellD6.lat + 0.011, // ~1.2 km drift
    exifGpsLon: cellD6.lon + 0.008,
    pHashHex: 'c34971a0e85b26f4',
    historicalPHashes: HISTORICAL_PHASH_LEDGER,
    screenRecaptureArtifactScore: 0.19,
    imageBrightnessLuma: 118,
  });

  return [
    {
      id: 'CLM-2026-8419',
      claimantName: 'Dattatray Shankar Patil',
      stakeholderRole: 'Smallholder Farmer',
      phoneMasked: '+91 9823******',
      submissionChannel: 'Telegram Bot (@SatVerifyBot)',
      submittedAtIso: '2026-08-14T07:44:12Z',
      gridId: cellC4.id,
      wardName: cellC4.wardName,
      lat: cellC4.lat,
      lon: cellC4.lon,
      cropType: 'Paddy (Rice)',
      claimedHazard: 'Flash Flood Inundation',
      claimedAreaHectares: 1.45,
      estimatedPayoutInr: 49300,
      imageUrl: SAMPLE_IMAGES.FLOOD_PADDY,
      vision: {
        modelUsed: 'EfficientNet-B4 + Gemini 4 Multimodal Forensics',
        damageCategory: 'Floodwater Inundation',
        detectedCrop: 'Kharif Paddy (Oryza sativa · Tiller Stage)',
        diseaseOrHazardName: 'Riverine Overbank Inundation (>35 cm standing muddy water)',
        severityPct: 84,
        visionConfidencePct: 95,
        agronomicAdvisory:
          'Drain excess standing water via bund breaches within 36 hours once river stage recedes; apply foliar spray of 1% KNO3 to aid root recovery.',
        visualEvidenceNotes: [
          'Continuous turbid floodwater submerging 60–75% of lower paddy canopy',
          'Authentic field perspective with natural raindrop ripples and zero LCD moiré',
          'Submerged earthen bunds match low-slope floodplain parcel geometry',
        ],
      },
      ...eval1,
      payoutStatus: 'DISBURSED_DBT',
    },
    {
      id: 'CLM-2026-8420',
      claimantName: 'Sunita Ramesh Jadhav',
      stakeholderRole: 'Marginal Tenant Farmer',
      phoneMasked: '+91 9422******',
      submissionChannel: 'Mobile Web Portal',
      submittedAtIso: '2026-08-14T05:21:04Z',
      gridId: cellB5.id,
      wardName: cellB5.wardName,
      lat: cellB5.lat,
      lon: cellB5.lon,
      cropType: 'Maize',
      claimedHazard: 'Bacterial Leaf Blight',
      claimedAreaHectares: 0.85,
      estimatedPayoutInr: 23800,
      imageUrl: SAMPLE_IMAGES.LEAF_BLIGHT,
      vision: {
        modelUsed: 'ResNet50-PlantDoc + Gemini 4 Multimodal Forensics',
        damageCategory: 'Bacterial Leaf Blight',
        detectedCrop: 'Foliar Cereal Blade (Maize / Kharif Crop)',
        diseaseOrHazardName: 'Xanthomonas / Helminthosporium Necrotic Leaf Blight',
        severityPct: 68,
        visionConfidencePct: 92,
        agronomicAdvisory:
          'Apply Copper Oxychloride 50% WP (2.5 g/L) mixed with Streptocycline (0.1 g/L); avoid urea top-dressing during active humid spell.',
        visualEvidenceNotes: [
          'Characteristic elongated tan necrotic lesions bordered by yellow chlorotic halos',
          'Macro focus on in-field leaf blade with natural soil backdrop',
          'Consistent with high relative humidity (78%) and Sentinel-2 NDVI chlorophyll drop',
        ],
      },
      ...eval2,
      payoutStatus: 'READY_FOR_DISBURSAL',
    },
    {
      id: 'CLM-2026-8421',
      claimantName: 'Vikramraje Mane (Flagged Account)',
      stakeholderRole: 'Smallholder Farmer',
      phoneMasked: '+91 8805******',
      submissionChannel: 'WhatsApp Sandbox',
      submittedAtIso: '2026-08-14T20:16:30Z',
      gridId: cellA3.id,
      wardName: cellA3.wardName,
      lat: cellA3.lat,
      lon: cellA3.lon,
      cropType: 'Soybean',
      claimedHazard: 'Flash Flood Inundation',
      claimedAreaHectares: 2.8,
      estimatedPayoutInr: 95200,
      imageUrl: SAMPLE_IMAGES.SPOOFED_MONITOR,
      vision: {
        modelUsed: 'EfficientNet-B4 + Gemini 4 Anti-Spoof Classifier',
        damageCategory: 'Screen Recapture / Unverified Scene',
        detectedCrop: 'Indeterminate (Recaptured Desktop LCD Monitor)',
        diseaseOrHazardName: 'FRAUD ALERT: Screen-of-Screen Photography & Recycled Archive Image',
        severityPct: 0,
        visionConfidencePct: 61,
        agronomicAdvisory:
          'Claim automatically blocked. Physical monitor bezel, RGB sub-pixel moiré interference rings, and indoor window reflection detected.',
        visualEvidenceNotes: [
          'Visible black plastic monitor frame on left/bottom edges',
          'Strong rainbow moiré interference pattern across LCD panel glass',
          'Window daylight glare reflected off screen contradicts 01:45 AM EXIF timestamp',
        ],
      },
      ...eval3,
      payoutStatus: 'BLOCKED_FRAUD_HOLD',
    },
    {
      id: 'CLM-2026-8422',
      claimantName: 'Mahadev Tukaram Chavan',
      stakeholderRole: 'Agri-Cooperative Lead',
      phoneMasked: '+91 9766******',
      submissionChannel: 'Telegram Bot (@SatVerifyBot)',
      submittedAtIso: '2026-08-14T13:08:45Z',
      gridId: cellD6.id,
      wardName: cellD6.wardName,
      lat: cellD6.lat,
      lon: cellD6.lon,
      cropType: 'Maize',
      claimedHazard: 'Storm Crop Lodging',
      claimedAreaHectares: 1.6,
      estimatedPayoutInr: 44800,
      imageUrl: SAMPLE_IMAGES.SEVERE_LODGING,
      vision: {
        modelUsed: 'EfficientNet-B4 + Gemini 4 Multimodal Forensics',
        damageCategory: 'Severe Crop Lodging & Waterlogging',
        detectedCrop: 'Kharif Maize (Zea mays · Cob Filling Stage)',
        diseaseOrHazardName: 'Acute Stalk Lodging (>65° stem inclination) with Furrow Ponding',
        severityPct: 74,
        visionConfidencePct: 87,
        agronomicAdvisory:
          'Cut drainage channels at furrow tail-ends immediately; prop partially lodged stalks in clusters of 4 to prevent cob fungal rot.',
        visualEvidenceNotes: [
          'Widespread stalk lodging across multiple contiguous rows with standing furrow water',
          'Captured during dusk twilight (18:35 IST) with 1.2 km EXIF GPS tower drift',
          'Queued for rapid tele-audit due to GPS cell boundary offset',
        ],
      },
      trustScore: 67,
      decision: 'MANUAL_REVIEW',
      payoutStatus: 'QUEUED_FIELD_AUDIT',
      gate1Forensics: {
        ...eval4.gate1Forensics,
        score: 68,
        status: 'WARN',
      },
      gate2WeatherPhysics: {
        ...eval4.gate2WeatherPhysics,
        score: 74,
        status: 'WARN',
      },
      gate3Satellite: eval4.gate3Satellite,
      explainableReasons: eval4.explainableReasons,
    },
  ];
})();

export const REGISTERED_STAKEHOLDERS: StakeholderRecipient[] = [
  {
    id: 'STK-101',
    name: 'Dattatray Shankar Patil',
    role: 'Smallholder Farmer',
    gridId: 'CELL-C4',
    wardName: 'Panchganga Lowland Ward 14',
    lat: 16.727,
    lon: 74.2235,
    channel: 'Telegram',
    preferredLanguage: 'Marathi',
  },
  {
    id: 'STK-102',
    name: 'Kavita Maruti Shinde',
    role: 'Outdoor Farm Laborer',
    gridId: 'CELL-C4',
    wardName: 'Panchganga Lowland Ward 14',
    lat: 16.7268,
    lon: 74.2241,
    channel: 'WhatsApp',
    preferredLanguage: 'Marathi',
  },
  {
    id: 'STK-103',
    name: 'Imran Bashir Shaikh',
    role: 'Delivery Gig Worker',
    gridId: 'CELL-C5',
    wardName: 'Shiroli Floodplain Core',
    lat: 16.727,
    lon: 74.233,
    channel: 'WhatsApp',
    preferredLanguage: 'Hindi',
  },
  {
    id: 'STK-104',
    name: 'Sunita Ramesh Jadhav',
    role: 'Smallholder Farmer',
    gridId: 'CELL-B5',
    wardName: 'Toph Agricultural Zone',
    lat: 16.736,
    lon: 74.233,
    channel: 'WhatsApp',
    preferredLanguage: 'Marathi',
  },
  {
    id: 'STK-105',
    name: 'Santosh Bhimrao Kamble',
    role: 'Construction Crew Lead',
    gridId: 'CELL-C3',
    wardName: 'Prayag Chikhali Basin',
    lat: 16.727,
    lon: 74.214,
    channel: 'Telegram',
    preferredLanguage: 'English',
  },
  {
    id: 'STK-106',
    name: 'Mahadev Tukaram Chavan',
    role: 'Smallholder Farmer',
    gridId: 'CELL-D6',
    wardName: 'Rendal River Meander',
    lat: 16.718,
    lon: 74.2425,
    channel: 'Telegram',
    preferredLanguage: 'Marathi',
  },
  {
    id: 'STK-107',
    name: 'Rekha Balasaheb Pawar',
    role: 'Outdoor Farm Laborer',
    gridId: 'CELL-C7',
    wardName: 'Ingali Riverbank Ward 9',
    lat: 16.727,
    lon: 74.252,
    channel: 'WhatsApp',
    preferredLanguage: 'Marathi',
  },
  {
    id: 'STK-108',
    name: 'Arjun Vishwanath Koli',
    role: 'Delivery Gig Worker',
    gridId: 'CELL-D8',
    wardName: 'Nrusinhawadi Sangam',
    lat: 16.718,
    lon: 74.2615,
    channel: 'WhatsApp',
    preferredLanguage: 'Hindi',
  },
];

export const INITIAL_DISPATCHED_ALERTS: DispatchedAlert[] = [
  {
    id: 'ALT-9041',
    timestampIso: '2026-08-14T08:30:00Z',
    gridId: 'CELL-C4',
    wardName: 'Panchganga Lowland Ward 14',
    spatialQuery:
      "SELECT id, phone, lang FROM stakeholders WHERE ST_Within(geom, (SELECT geom FROM grid_cells WHERE cell_id = 'CELL-C4'))",
    hazardType: 'FLOOD_WARNING',
    severity: 'CRITICAL',
    recipientCount: 228,
    language: 'Marathi',
    messageText:
      'सतर्कता (CELL-C4 · पंचगंगा वॉर्ड १४): पुढील १२ तासांत नदीकाठच्या सखल शेतात पाण्याची पातळी वाढण्याची शक्यता (XGBoost जोखीम 89%). पंप संच व पशुधन सुरक्षित उंच ठिकाणी हलवा.',
    voiceAdvisoryScript:
      'Attention farmers in Panchganga Lowland Ward 14, Grid C4. Flash flood susceptibility has reached 89 percent due to 194 millimeters of 72-hour rainfall and Sentinel-1 river bank saturation. Please move livestock and irrigation pumps to higher ground.',
  },
  {
    id: 'ALT-9040',
    timestampIso: '2026-08-14T07:15:00Z',
    gridId: 'CELL-C5',
    wardName: 'Shiroli Floodplain Core',
    spatialQuery:
      "SELECT id, phone, role FROM stakeholders WHERE ST_DWithin(geom, ST_SetSRID(ST_MakePoint(74.233, 16.727), 4326)::geography, 1000)",
    hazardType: 'HEAT_STRESS_WBGT',
    severity: 'HIGH',
    recipientCount: 164,
    language: 'Hindi',
    messageText:
      'हीट-स्ट्रेस एवं जलभराव अलर्ट (CELL-C5 · शिरोली): दोपहर 11:30 से 15:30 के बीच WBGT ताप सूचकांक 31.4°C है। बाहरी श्रमिक प्रति घंटे 30 मिनट छाया में विश्राम करें एवं निचली पुलिया से बचें।',
    voiceAdvisoryScript:
      'Outdoor worker advisory for Shiroli Floodplain Core, Grid C5. Wet Bulb Globe Temperature has reached 31.4 degrees Celsius. Outdoor farm laborers and delivery riders are advised to shift heavy exertion to early morning hours before 11 AM.',
  },
];

export const MANDI_PRICE_FORECASTS: Record<
  GridCell['primaryCrop'],
  { mandiName: string; currentModalInr: number; trendPct14d: number; points: MandiPriceForecastPoint[] }
> = {
  'Paddy (Rice)': {
    mandiName: 'Kolhapur APMC Mandi (Grade-A Basmati/Jaya)',
    currentModalInr: 2480,
    trendPct14d: 8.4,
    points: [
      { dayLabel: 'D-6', dateIso: 'Aug 08', historicalInrPerQuintal: 2390, forecastInrPerQuintal: 2390, lowerBoundInr: 2370, upperBoundInr: 2410 },
      { dayLabel: 'D-3', dateIso: 'Aug 11', historicalInrPerQuintal: 2435, forecastInrPerQuintal: 2435, lowerBoundInr: 2410, upperBoundInr: 2460 },
      { dayLabel: 'Today', dateIso: 'Aug 14', historicalInrPerQuintal: 2480, forecastInrPerQuintal: 2480, lowerBoundInr: 2460, upperBoundInr: 2500 },
      { dayLabel: '+3d', dateIso: 'Aug 17', forecastInrPerQuintal: 2545, lowerBoundInr: 2495, upperBoundInr: 2595 },
      { dayLabel: '+7d', dateIso: 'Aug 21', forecastInrPerQuintal: 2610, lowerBoundInr: 2540, upperBoundInr: 2680 },
      { dayLabel: '+10d', dateIso: 'Aug 24', forecastInrPerQuintal: 2655, lowerBoundInr: 2575, upperBoundInr: 2735 },
      { dayLabel: '+14d', dateIso: 'Aug 28', forecastInrPerQuintal: 2688, lowerBoundInr: 2590, upperBoundInr: 2785 },
    ],
  },
  'Sugarcane': {
    mandiName: 'Karveer Cooperative Sugar Hub (FRP + Recovery Benchmark)',
    currentModalInr: 3420,
    trendPct14d: 3.8,
    points: [
      { dayLabel: 'D-6', dateIso: 'Aug 08', historicalInrPerQuintal: 3380, forecastInrPerQuintal: 3380, lowerBoundInr: 3360, upperBoundInr: 3400 },
      { dayLabel: 'D-3', dateIso: 'Aug 11', historicalInrPerQuintal: 3400, forecastInrPerQuintal: 3400, lowerBoundInr: 3380, upperBoundInr: 3420 },
      { dayLabel: 'Today', dateIso: 'Aug 14', historicalInrPerQuintal: 3420, forecastInrPerQuintal: 3420, lowerBoundInr: 3400, upperBoundInr: 3440 },
      { dayLabel: '+3d', dateIso: 'Aug 17', forecastInrPerQuintal: 3455, lowerBoundInr: 3415, upperBoundInr: 3495 },
      { dayLabel: '+7d', dateIso: 'Aug 21', forecastInrPerQuintal: 3490, lowerBoundInr: 3440, upperBoundInr: 3540 },
      { dayLabel: '+10d', dateIso: 'Aug 24', forecastInrPerQuintal: 3525, lowerBoundInr: 3465, upperBoundInr: 3585 },
      { dayLabel: '+14d', dateIso: 'Aug 28', forecastInrPerQuintal: 3550, lowerBoundInr: 3480, upperBoundInr: 3620 },
    ],
  },
  'Maize': {
    mandiName: 'Sangli-Hatkanangale Grain APMC',
    currentModalInr: 2210,
    trendPct14d: 6.1,
    points: [
      { dayLabel: 'D-6', dateIso: 'Aug 08', historicalInrPerQuintal: 2150, forecastInrPerQuintal: 2150, lowerBoundInr: 2125, upperBoundInr: 2175 },
      { dayLabel: 'D-3', dateIso: 'Aug 11', historicalInrPerQuintal: 2180, forecastInrPerQuintal: 2180, lowerBoundInr: 2155, upperBoundInr: 2205 },
      { dayLabel: 'Today', dateIso: 'Aug 14', historicalInrPerQuintal: 2210, forecastInrPerQuintal: 2210, lowerBoundInr: 2190, upperBoundInr: 2230 },
      { dayLabel: '+3d', dateIso: 'Aug 17', forecastInrPerQuintal: 2255, lowerBoundInr: 2215, upperBoundInr: 2295 },
      { dayLabel: '+7d', dateIso: 'Aug 21', forecastInrPerQuintal: 2290, lowerBoundInr: 2235, upperBoundInr: 2345 },
      { dayLabel: '+10d', dateIso: 'Aug 24', forecastInrPerQuintal: 2320, lowerBoundInr: 2255, upperBoundInr: 2385 },
      { dayLabel: '+14d', dateIso: 'Aug 28', forecastInrPerQuintal: 2345, lowerBoundInr: 2270, upperBoundInr: 2420 },
    ],
  },
  'Soybean': {
    mandiName: 'Kolhapur Oilseed Mandi (Yellow FAQ)',
    currentModalInr: 4640,
    trendPct14d: 5.2,
    points: [
      { dayLabel: 'D-6', dateIso: 'Aug 08', historicalInrPerQuintal: 4520, forecastInrPerQuintal: 4520, lowerBoundInr: 4480, upperBoundInr: 4560 },
      { dayLabel: 'D-3', dateIso: 'Aug 11', historicalInrPerQuintal: 4585, forecastInrPerQuintal: 4585, lowerBoundInr: 4545, upperBoundInr: 4625 },
      { dayLabel: 'Today', dateIso: 'Aug 14', historicalInrPerQuintal: 4640, forecastInrPerQuintal: 4640, lowerBoundInr: 4600, upperBoundInr: 4680 },
      { dayLabel: '+3d', dateIso: 'Aug 17', forecastInrPerQuintal: 4710, lowerBoundInr: 4640, upperBoundInr: 4780 },
      { dayLabel: '+7d', dateIso: 'Aug 21', forecastInrPerQuintal: 4775, lowerBoundInr: 4685, upperBoundInr: 4865 },
      { dayLabel: '+10d', dateIso: 'Aug 24', forecastInrPerQuintal: 4830, lowerBoundInr: 4725, upperBoundInr: 4935 },
      { dayLabel: '+14d', dateIso: 'Aug 28', forecastInrPerQuintal: 4880, lowerBoundInr: 4760, upperBoundInr: 5000 },
    ],
  },
  'Wheat': {
    mandiName: 'Shirol Regional Grain Market (Lokwan)',
    currentModalInr: 2790,
    trendPct14d: 4.1,
    points: [
      { dayLabel: 'D-6', dateIso: 'Aug 08', historicalInrPerQuintal: 2730, forecastInrPerQuintal: 2730, lowerBoundInr: 2700, upperBoundInr: 2760 },
      { dayLabel: 'D-3', dateIso: 'Aug 11', historicalInrPerQuintal: 2760, forecastInrPerQuintal: 2760, lowerBoundInr: 2730, upperBoundInr: 2790 },
      { dayLabel: 'Today', dateIso: 'Aug 14', historicalInrPerQuintal: 2790, forecastInrPerQuintal: 2790, lowerBoundInr: 2760, upperBoundInr: 2820 },
      { dayLabel: '+3d', dateIso: 'Aug 17', forecastInrPerQuintal: 2825, lowerBoundInr: 2785, upperBoundInr: 2865 },
      { dayLabel: '+7d', dateIso: 'Aug 21', forecastInrPerQuintal: 2860, lowerBoundInr: 2805, upperBoundInr: 2915 },
      { dayLabel: '+10d', dateIso: 'Aug 24', forecastInrPerQuintal: 2885, lowerBoundInr: 2820, upperBoundInr: 2950 },
      { dayLabel: '+14d', dateIso: 'Aug 28', forecastInrPerQuintal: 2905, lowerBoundInr: 2835, upperBoundInr: 2975 },
    ],
  },
};

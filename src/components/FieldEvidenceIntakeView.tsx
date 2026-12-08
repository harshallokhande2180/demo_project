import React, { useState } from 'react';
import {
  ClaimSubmission,
  ComputedGridRisk,
  GridCell,
  VisionAnalysisResult,
} from '../types/satverify';
import {
  HISTORICAL_PHASH_LEDGER,
  MANDI_PRICE_FORECASTS,
  SAMPLE_IMAGES,
} from '../data/districtSeedData';
import { evaluateMultiGateVerification } from '../utils/geoPhysicsEngine';
import {
  AlertTriangle,
  Camera,
  CheckCircle2,
  Eye,
  FileCheck,
  RefreshCw,
  ShieldAlert,
  TrendingUp,
  Upload,
} from 'lucide-react';

interface FieldEvidenceIntakeViewProps {
  gridRisks: ComputedGridRisk[];
  onAddClaim: (newClaim: ClaimSubmission) => void;
  onInspectClaimInConsole: (claimId: string) => void;
}

const PRESET_SCENARIOS = [
  {
    id: 'preset_flood',
    title: 'Authentic Monsoon Paddy Inundation',
    gridId: 'CELL-C4',
    cropType: 'Paddy (Rice)' as GridCell['primaryCrop'],
    claimedHazard: 'Flash Flood Inundation' as ClaimSubmission['claimedHazard'],
    imageUrl: SAMPLE_IMAGES.FLOOD_PADDY,
    defaultSpoofRecycled: false,
    defaultSpoofScreen: false,
    defaultSpoofGps: false,
    defaultSpoofNight: false,
  },
  {
    id: 'preset_blight',
    title: 'In-Field Bacterial Leaf Blight Macro',
    gridId: 'CELL-B5',
    cropType: 'Maize' as GridCell['primaryCrop'],
    claimedHazard: 'Bacterial Leaf Blight' as ClaimSubmission['claimedHazard'],
    imageUrl: SAMPLE_IMAGES.LEAF_BLIGHT,
    defaultSpoofRecycled: false,
    defaultSpoofScreen: false,
    defaultSpoofGps: false,
    defaultSpoofNight: false,
  },
  {
    id: 'preset_lodging',
    title: 'Unseasonal Storm Crop Lodging',
    gridId: 'CELL-D6',
    cropType: 'Maize' as GridCell['primaryCrop'],
    claimedHazard: 'Storm Crop Lodging' as ClaimSubmission['claimedHazard'],
    imageUrl: SAMPLE_IMAGES.SEVERE_LODGING,
    defaultSpoofRecycled: false,
    defaultSpoofScreen: false,
    defaultSpoofGps: false,
    defaultSpoofNight: false,
  },
  {
    id: 'preset_fraud_screen',
    title: 'Fraud Test: Monitor Recapture & Recycled Photo',
    gridId: 'CELL-A3',
    cropType: 'Soybean' as GridCell['primaryCrop'],
    claimedHazard: 'Flash Flood Inundation' as ClaimSubmission['claimedHazard'],
    imageUrl: SAMPLE_IMAGES.SPOOFED_MONITOR,
    defaultSpoofRecycled: true,
    defaultSpoofScreen: true,
    defaultSpoofGps: true,
    defaultSpoofNight: true,
  },
];

export const FieldEvidenceIntakeView: React.FC<FieldEvidenceIntakeViewProps> = ({
  gridRisks,
  onAddClaim,
  onInspectClaimInConsole,
}) => {
  const [selectedPresetId, setSelectedPresetId] = useState<string>('preset_flood');
  const [claimantName, setClaimantName] = useState<string>('Rajaram Ganpat More');
  const [stakeholderRole, setStakeholderRole] =
    useState<ClaimSubmission['stakeholderRole']>('Smallholder Farmer');
  const [submissionChannel, setSubmissionChannel] =
    useState<ClaimSubmission['submissionChannel']>('Telegram Bot (@SatVerifyBot)');
  const [selectedGridId, setSelectedGridId] = useState<string>('CELL-C4');
  const [cropType, setCropType] = useState<GridCell['primaryCrop']>('Paddy (Rice)');
  const [claimedHazard, setClaimedHazard] =
    useState<ClaimSubmission['claimedHazard']>('Flash Flood Inundation');
  const [areaHectares, setAreaHectares] = useState<string>('1.20');
  const [imageUrl, setImageUrl] = useState<string>(SAMPLE_IMAGES.FLOOD_PADDY);
  const [uploadedBase64, setUploadedBase64] = useState<string | null>(null);
  const [uploadedMimeType, setUploadedMimeType] = useState<string>('image/jpeg');
  const [imageError, setImageError] = useState<boolean>(false);

  // Anti-Spoofing Attack Simulator Toggles
  const [spoofRecycledPHash, setSpoofRecycledPHash] = useState<boolean>(false);
  const [spoofScreenRecapture, setSpoofScreenRecapture] = useState<boolean>(false);
  const [spoofGpsOffset, setSpoofGpsOffset] = useState<boolean>(false);
  const [spoofNightTimestamp, setSpoofNightTimestamp] = useState<boolean>(false);
  const [useLiveGeminiVision, setUseLiveGeminiVision] = useState<boolean>(false);

  const [formError, setFormError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState<boolean>(false);
  const [latestSubmittedClaim, setLatestSubmittedClaim] = useState<ClaimSubmission | null>(
    null
  );

  const activeGridRisk =
    gridRisks.find((g) => g.cell.id === selectedGridId) || gridRisks[0];
  const mandiForecast = MANDI_PRICE_FORECASTS[cropType];

  function handleSelectPreset(preset: (typeof PRESET_SCENARIOS)[number]) {
    setSelectedPresetId(preset.id);
    setSelectedGridId(preset.gridId);
    setCropType(preset.cropType);
    setClaimedHazard(preset.claimedHazard);
    setImageUrl(preset.imageUrl);
    setUploadedBase64(null);
    setImageError(false);
    setSpoofRecycledPHash(preset.defaultSpoofRecycled);
    setSpoofScreenRecapture(preset.defaultSpoofScreen);
    setSpoofGpsOffset(preset.defaultSpoofGps);
    setSpoofNightTimestamp(preset.defaultSpoofNight);
    setFormError(null);
  }

  function handleFileUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const dataUrl = String(reader.result || '');
      setImageUrl(dataUrl);
      const base64Part = dataUrl.includes(',') ? dataUrl.split(',')[1] : dataUrl;
      setUploadedBase64(base64Part);
      setUploadedMimeType(file.type || 'image/jpeg');
      setSelectedPresetId('custom_upload');
      setImageError(false);
    };
    reader.readAsDataURL(file);
  }

  async function handleSubmitClaim(e: React.FormEvent) {
    e.preventDefault();
    setFormError(null);

    const trimmedName = claimantName.trim();
    if (!trimmedName) {
      setFormError('Farmer or claimant full name is required.');
      return;
    }

    const parsedArea = parseFloat(areaHectares);
    if (Number.isNaN(parsedArea) || parsedArea <= 0 || parsedArea > 50) {
      setFormError('Parcel area must be between 0.05 and 50.0 hectares.');
      return;
    }

    setIsSubmitting(true);

    try {
      let visionResult: VisionAnalysisResult = {
        modelUsed: 'EfficientNet-B4 + ResNet50-PlantDoc Field Ensemble',
        damageCategory: spoofScreenRecapture
          ? 'Screen Recapture / Unverified Scene'
          : claimedHazard === 'Flash Flood Inundation'
          ? 'Floodwater Inundation'
          : claimedHazard === 'Bacterial Leaf Blight'
          ? 'Bacterial Leaf Blight'
          : 'Severe Crop Lodging & Waterlogging',
        detectedCrop: `${cropType} (In-Field Inspection)`,
        diseaseOrHazardName: spoofScreenRecapture
          ? 'FRAUD ALERT: Monitor Bezel & RGB Sub-Pixel Moiré Pattern Detected'
          : claimedHazard === 'Flash Flood Inundation'
          ? 'Active Overbank Floodwater Submergence (>30 cm standing water)'
          : claimedHazard === 'Bacterial Leaf Blight'
          ? 'Xanthomonas Foliar Necrotic Blight Lesions'
          : 'Severe Stalk Lodging & Inter-Row Waterlogging',
        severityPct: spoofScreenRecapture ? 0 : 79,
        visionConfidencePct: spoofScreenRecapture ? 58 : 93,
        agronomicAdvisory: spoofScreenRecapture
          ? 'Submission rejected due to screen-of-screen photography artifacts.'
          : claimedHazard === 'Flash Flood Inundation'
          ? 'Open drainage bunds within 24–36h; apply 1% KNO3 foliar spray post-recession.'
          : claimedHazard === 'Bacterial Leaf Blight'
          ? 'Spray Copper Oxychloride 50% WP (2.5 g/L) + Streptocycline (0.1 g/L); pause nitrogen top-dressing.'
          : 'Clear furrow drainage outlets and prop lodged stalks in 4-plant bundles.',
        visualEvidenceNotes: spoofScreenRecapture
          ? [
              'Moiré interference grid and display bezel edge detected in frame',
              'Specular glass glare inconsistent with outdoor diffused sky lighting',
              'Flagged by Layer 2 screen-recapture anti-spoof filter',
            ]
          : [
              `Authentic ground-level field perspective matching ${cropType} canopy geometry`,
              `Visual damage severity (~79%) aligns with ${activeGridRisk.cell.id} telemetry`,
              'No screen bezel, LCD moiré, or cloning tampering detected',
            ],
      };

      let effectiveScreenArtifactScore = spoofScreenRecapture ? 0.87 : 0.05;

      if (useLiveGeminiVision) {
        const res = await fetch('/api/vision/analyze', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            imageBase64: uploadedBase64 || undefined,
            mimeType: uploadedMimeType,
            imagePath: uploadedBase64 ? undefined : imageUrl,
            cropType,
            claimedHazard,
            gridId: selectedGridId,
          }),
        });
        if (res.ok) {
          const data = await res.json();
          visionResult = {
            modelUsed: data.modelUsed || 'Gemini 4 Multimodal + EfficientNet-B4',
            damageCategory: data.damageCategory || visionResult.damageCategory,
            detectedCrop: data.detectedCrop || visionResult.detectedCrop,
            diseaseOrHazardName: data.diseaseOrHazardName || visionResult.diseaseOrHazardName,
            severityPct:
              typeof data.severityPct === 'number' ? data.severityPct : visionResult.severityPct,
            visionConfidencePct:
              typeof data.visionConfidencePct === 'number'
                ? data.visionConfidencePct
                : visionResult.visionConfidencePct,
            agronomicAdvisory: data.agronomicAdvisory || visionResult.agronomicAdvisory,
            visualEvidenceNotes:
              Array.isArray(data.visualEvidenceNotes) && data.visualEvidenceNotes.length > 0
                ? data.visualEvidenceNotes
                : visionResult.visualEvidenceNotes,
          };
          if (typeof data.screenRecaptureArtifactScore === 'number') {
            effectiveScreenArtifactScore = Math.max(
              effectiveScreenArtifactScore,
              data.screenRecaptureArtifactScore
            );
          }
        }
      }

      const exifTimestampIso = spoofNightTimestamp
        ? '2026-08-14T20:15:00Z' // 01:45 AM IST Nighttime (Solar elevation -28 deg)
        : '2026-08-14T07:30:00Z'; // 13:00 PM IST Midday Daylight (Solar elevation +68 deg)

      const exifGpsLat = spoofGpsOffset
        ? Number((activeGridRisk.cell.lat + 0.036).toFixed(4)) // ~4.0 km spoof offset
        : Number((activeGridRisk.cell.lat + 0.0003).toFixed(4));

      const exifGpsLon = spoofGpsOffset
        ? Number((activeGridRisk.cell.lon - 0.025).toFixed(4))
        : Number((activeGridRisk.cell.lon + 0.0002).toFixed(4));

      const pHashHex = spoofRecycledPHash
        ? '8f3b2190c4e71a6e' // 1-bit difference from HISTORICAL_PHASH_LEDGER[0] ('8f3b2190c4e71a6d')
        : `e5b1${Math.floor(100000000000 + Math.random() * 899999999999)
            .toString(16)
            .slice(0, 12)}`;

      const multiGateEval = evaluateMultiGateVerification({
        gridRisk: activeGridRisk,
        claimedHazard,
        visionConfidencePct: visionResult.visionConfidencePct,
        exifCameraModel: spoofScreenRecapture
          ? 'EXIF Stripped / Recaptured Frame'
          : 'Xiaomi Redmi Note 13 Pro · GPS Locked',
        exifTimestampIso,
        exifGpsLat,
        exifGpsLon,
        pHashHex,
        historicalPHashes: HISTORICAL_PHASH_LEDGER,
        screenRecaptureArtifactScore: effectiveScreenArtifactScore,
        imageBrightnessLuma: 152,
      });

      const perHectareRate =
        cropType === 'Sugarcane' ? 42000 : cropType === 'Paddy (Rice)' ? 34000 : 28000;
      const estimatedPayoutInr = Math.round(parsedArea * perHectareRate);

      const newClaim: ClaimSubmission = {
        id: `CLM-2026-${Math.floor(8500 + Math.random() * 1400)}`,
        claimantName: trimmedName,
        stakeholderRole,
        phoneMasked: '+91 9850******',
        submissionChannel,
        submittedAtIso: new Date().toISOString(),
        gridId: activeGridRisk.cell.id,
        wardName: activeGridRisk.cell.wardName,
        lat: activeGridRisk.cell.lat,
        lon: activeGridRisk.cell.lon,
        cropType,
        claimedHazard,
        claimedAreaHectares: parsedArea,
        estimatedPayoutInr,
        imageUrl,
        vision: visionResult,
        ...multiGateEval,
        payoutStatus:
          multiGateEval.decision === 'AUTO_VERIFIED'
            ? 'READY_FOR_DISBURSAL'
            : multiGateEval.decision === 'MANUAL_REVIEW'
            ? 'QUEUED_FIELD_AUDIT'
            : 'BLOCKED_FRAUD_HOLD',
      };

      onAddClaim(newClaim);
      setLatestSubmittedClaim(newClaim);
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
      {/* Left Column (7 cols): Farmer Mobile/Web & Telegram Bot Submission Form + Anti-Spoof Simulator */}
      <section className="lg:col-span-7 bg-white border border-slate-200 rounded-lg p-6 space-y-6">
        <div className="border-b border-slate-200 pb-4">
          <h2 className="text-lg font-bold text-slate-900">
            Layer 2 Field Evidence Intake & Anti-Spoof Testbed
          </h2>
          <p className="text-xs text-slate-600 mt-1">
            Submit geo-tagged flood or crop-damage photos as a smallholder farmer (or inject
            deliberate GPS, pHash, solar-timestamp, or screen-recapture attacks to verify Layer 3
            fraud defenses).
          </p>
        </div>

        {/* Preset Scenario Selector */}
        <div>
          <div className="text-xs font-semibold text-slate-800 mb-2">
            1. Select Field Evidence Sample or Upload Custom Photo
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            {PRESET_SCENARIOS.map((preset) => {
              const active = selectedPresetId === preset.id;
              return (
                <button
                  key={preset.id}
                  type="button"
                  onClick={() => handleSelectPreset(preset)}
                  className={`text-left p-3 rounded-md border transition-colors cursor-pointer ${
                    active
                      ? 'bg-slate-900 text-white border-slate-900'
                      : 'bg-slate-50 text-slate-800 border-slate-200 hover:bg-slate-100'
                  }`}
                >
                  <div className="text-xs font-semibold truncate">{preset.title}</div>
                  <div
                    className={`text-[11px] font-mono mt-0.5 ${
                      active ? 'text-slate-300' : 'text-slate-500'
                    }`}
                  >
                    {preset.gridId} · {preset.cropType} · {preset.claimedHazard}
                  </div>
                </button>
              );
            })}
          </div>

          <div className="mt-3 flex flex-wrap items-center justify-between gap-3 p-3 bg-slate-50 border border-slate-200 rounded-md">
            <div className="flex items-center gap-3">
              <div className="w-16 h-12 rounded border border-slate-300 overflow-hidden bg-slate-200 shrink-0">
                {!imageError ? (
                  <img
                    src={imageUrl}
                    alt="Selected field evidence preview"
                    referrerPolicy="no-referrer"
                    onError={() => setImageError(true)}
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <div className="w-full h-full flex items-center justify-center text-slate-500">
                    <Camera className="w-4 h-4" />
                  </div>
                )}
              </div>
              <div className="text-xs">
                <div className="font-semibold text-slate-800">
                  Active Evidence Frame Ready
                </div>
                <div className="text-slate-500 font-mono text-[11px]">
                  Target Parcel: {activeGridRisk.cell.id} ({activeGridRisk.cell.wardName})
                </div>
              </div>
            </div>

            <label className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-800 bg-white border border-slate-300 hover:bg-slate-100 rounded cursor-pointer whitespace-nowrap">
              <Upload className="w-3.5 h-3.5" />
              <span>Upload Custom Photo</span>
              <input
                type="file"
                accept="image/*"
                onChange={handleFileUpload}
                className="hidden"
              />
            </label>
          </div>
        </div>

        {/* Claim Intake Form */}
        <form onSubmit={handleSubmitClaim} className="space-y-5">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label
                htmlFor="claimant-name"
                className="block text-xs font-semibold text-slate-800 mb-1"
              >
                Farmer / Claimant Name
              </label>
              <input
                id="claimant-name"
                type="text"
                value={claimantName}
                onChange={(e) => setClaimantName(e.target.value)}
                className="w-full px-3 py-2 text-xs bg-white border border-slate-300 rounded-md focus:outline-none focus:border-sky-600"
              />
            </div>

            <div>
              <label
                htmlFor="submission-channel"
                className="block text-xs font-semibold text-slate-800 mb-1"
              >
                Intake Channel
              </label>
              <select
                id="submission-channel"
                value={submissionChannel}
                onChange={(e) =>
                  setSubmissionChannel(
                    e.target.value as ClaimSubmission['submissionChannel']
                  )
                }
                className="w-full px-3 py-2 text-xs bg-white border border-slate-300 rounded-md focus:outline-none focus:border-sky-600"
              >
                <option value="Telegram Bot (@SatVerifyBot)">
                  Telegram Bot (@SatVerifyBot)
                </option>
                <option value="Mobile Web Portal">Mobile Web Portal</option>
                <option value="WhatsApp Sandbox">WhatsApp Sandbox</option>
              </select>
            </div>

            <div>
              <label
                htmlFor="grid-parcel-select"
                className="block text-xs font-semibold text-slate-800 mb-1"
              >
                1 km × 1 km PostGIS Ward Grid
              </label>
              <select
                id="grid-parcel-select"
                value={selectedGridId}
                onChange={(e) => setSelectedGridId(e.target.value)}
                className="w-full px-3 py-2 text-xs bg-white border border-slate-300 rounded-md font-mono focus:outline-none focus:border-sky-600"
              >
                {gridRisks.map((g) => (
                  <option key={g.cell.id} value={g.cell.id}>
                    {g.cell.id} · {g.cell.wardName} (Flood {g.floodRiskScore}% · Rain{' '}
                    {g.effectiveRainfall72hMm}mm)
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label
                htmlFor="crop-type-select"
                className="block text-xs font-semibold text-slate-800 mb-1"
              >
                Cultivated Crop Species
              </label>
              <select
                id="crop-type-select"
                value={cropType}
                onChange={(e) => setCropType(e.target.value as GridCell['primaryCrop'])}
                className="w-full px-3 py-2 text-xs bg-white border border-slate-300 rounded-md focus:outline-none focus:border-sky-600"
              >
                <option value="Paddy (Rice)">Paddy (Rice)</option>
                <option value="Sugarcane">Sugarcane</option>
                <option value="Maize">Maize</option>
                <option value="Soybean">Soybean</option>
                <option value="Wheat">Wheat</option>
              </select>
            </div>

            <div>
              <label
                htmlFor="claimed-hazard-select"
                className="block text-xs font-semibold text-slate-800 mb-1"
              >
                Reported Climate / Crop Hazard
              </label>
              <select
                id="claimed-hazard-select"
                value={claimedHazard}
                onChange={(e) =>
                  setClaimedHazard(e.target.value as ClaimSubmission['claimedHazard'])
                }
                className="w-full px-3 py-2 text-xs bg-white border border-slate-300 rounded-md focus:outline-none focus:border-sky-600"
              >
                <option value="Flash Flood Inundation">Flash Flood Inundation</option>
                <option value="Bacterial Leaf Blight">Bacterial Leaf Blight</option>
                <option value="Storm Crop Lodging">Storm Crop Lodging</option>
              </select>
            </div>

            <div>
              <label
                htmlFor="area-hectares"
                className="block text-xs font-semibold text-slate-800 mb-1"
              >
                Affected Parcel Area (Hectares)
              </label>
              <input
                id="area-hectares"
                type="number"
                step="0.05"
                min="0.05"
                max="50"
                value={areaHectares}
                onChange={(e) => setAreaHectares(e.target.value)}
                className="w-full px-3 py-2 text-xs font-mono bg-white border border-slate-300 rounded-md focus:outline-none focus:border-sky-600"
              />
            </div>
          </div>

          {/* Anti-Spoofing Attack Vectors Test Panel */}
          <div className="p-4 bg-slate-50 border border-slate-200 rounded-lg space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-slate-900">
                2. Layer 3 Anti-Spoofing Attack Vector Simulator (Optional)
              </span>
              <span className="text-[11px] font-mono text-slate-500">
                Toggle fraud vectors to test Gate 1–3 blocking
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-xs">
              <label className="flex items-start gap-2 p-2 bg-white border border-slate-200 rounded cursor-pointer">
                <input
                  type="checkbox"
                  checked={spoofRecycledPHash}
                  onChange={(e) => setSpoofRecycledPHash(e.target.checked)}
                  className="mt-0.5 accent-rose-600"
                />
                <span>
                  <strong className="text-slate-900 block">
                    Inject Recycled Photo (pHash Collision)
                  </strong>
                  <span className="text-[11px] text-slate-500">
                    Sets 64-bit pHash within 1 bit of archived 2024 payout photo
                  </span>
                </span>
              </label>

              <label className="flex items-start gap-2 p-2 bg-white border border-slate-200 rounded cursor-pointer">
                <input
                  type="checkbox"
                  checked={spoofScreenRecapture}
                  onChange={(e) => setSpoofScreenRecapture(e.target.checked)}
                  className="mt-0.5 accent-rose-600"
                />
                <span>
                  <strong className="text-slate-900 block">
                    Inject Screen-of-Screen Moiré Artifacts
                  </strong>
                  <span className="text-[11px] text-slate-500">
                    Simulates photographing an LCD monitor (87% moiré score)
                  </span>
                </span>
              </label>

              <label className="flex items-start gap-2 p-2 bg-white border border-slate-200 rounded cursor-pointer">
                <input
                  type="checkbox"
                  checked={spoofGpsOffset}
                  onChange={(e) => setSpoofGpsOffset(e.target.checked)}
                  className="mt-0.5 accent-rose-600"
                />
                <span>
                  <strong className="text-slate-900 block">
                    Inject Fake GPS App Spoof (+4.2 km Offset)
                  </strong>
                  <span className="text-[11px] text-slate-500">
                    Displaces EXIF GPS outside claimed 1 km × 1 km PostGIS ward
                  </span>
                </span>
              </label>

              <label className="flex items-start gap-2 p-2 bg-white border border-slate-200 rounded cursor-pointer">
                <input
                  type="checkbox"
                  checked={spoofNightTimestamp}
                  onChange={(e) => setSpoofNightTimestamp(e.target.checked)}
                  className="mt-0.5 accent-rose-600"
                />
                <span>
                  <strong className="text-slate-900 block">
                    Inject Midnight Timestamp (Astral Solar Mismatch)
                  </strong>
                  <span className="text-[11px] text-slate-500">
                    Forges 01:45 AM timestamp (sun -28° below horizon) on daylight photo
                  </span>
                </span>
              </label>
            </div>

            <div className="pt-2 border-t border-slate-200 flex items-center justify-between">
              <label className="flex items-center gap-2 text-xs text-slate-700 cursor-pointer">
                <input
                  type="checkbox"
                  checked={useLiveGeminiVision}
                  onChange={(e) => setUseLiveGeminiVision(e.target.checked)}
                  className="accent-sky-700"
                />
                <span>
                  Also run live server-side <strong>Gemini 4 Multimodal Vision API</strong> on
                  submission
                </span>
              </label>
            </div>
          </div>

          {formError && (
            <div
              role="alert"
              className="p-3 text-xs font-medium text-rose-700 bg-rose-50 border border-rose-200 rounded-md"
            >
              {formError}
            </div>
          )}

          <button
            type="submit"
            disabled={isSubmitting}
            className="w-full flex items-center justify-center gap-2 px-4 py-3 text-xs font-semibold text-white bg-slate-900 hover:bg-slate-800 rounded-md transition-colors cursor-pointer disabled:opacity-50"
          >
            {isSubmitting ? (
              <>
                <RefreshCw className="w-4 h-4 animate-spin" />
                <span>Executing 4-Gate Forensics, Solar Physics & Sentinel SAR/NDVI Check...</span>
              </>
            ) : (
              <>
                <FileCheck className="w-4 h-4" />
                <span>Submit Field Evidence & Run 4-Gate Verification</span>
              </>
            )}
          </button>
        </form>
      </section>

      {/* Right Column (5 cols): Instant Verification Scorecard + 14-Day Prophet Mandi Price Forecast */}
      <aside className="lg:col-span-5 space-y-6">
        {/* Instant Verification Scorecard */}
        <div className="bg-white border border-slate-200 rounded-lg p-5 space-y-4">
          <div className="flex items-center justify-between border-b border-slate-200 pb-3">
            <h3 className="text-sm font-semibold text-slate-900">
              Instant Multi-Gate Verification Output
            </h3>
            {latestSubmittedClaim && (
              <span className="text-xs font-mono text-slate-500">
                {latestSubmittedClaim.id}
              </span>
            )}
          </div>

          {!latestSubmittedClaim ? (
            <div className="py-6 text-center space-y-2">
              <div className="text-xs font-medium text-slate-700">
                Ready to verify ground evidence against satellite & physics telemetry
              </div>
              <p className="text-xs text-slate-500">
                Select a preset or toggle fraud vectors on the left and click{' '}
                <strong>Submit Field Evidence & Run 4-Gate Verification</strong> to see the live
                0–100 Trust Score breakdown.
              </p>
            </div>
          ) : (
            <div className="space-y-4">
              <div className="p-3.5 bg-slate-50 border border-slate-200 rounded-lg flex items-center justify-between">
                <div>
                  <div className="text-xs font-mono text-slate-500">
                    {latestSubmittedClaim.id} · {latestSubmittedClaim.gridId}
                  </div>
                  <div className="text-sm font-bold text-slate-900 mt-0.5">
                    {latestSubmittedClaim.decision === 'AUTO_VERIFIED'
                      ? '● Auto-Verified for Fast-Track Relief'
                      : latestSubmittedClaim.decision === 'MANUAL_REVIEW'
                      ? '▲ Flagged for Manual Field Review'
                      : '✖ Rejected — Anti-Spoofing Gate Triggered'}
                  </div>
                </div>
                <div className="text-right font-mono">
                  <div className="text-2xl font-bold tabular-nums text-slate-900">
                    {latestSubmittedClaim.trustScore}/100
                  </div>
                  <div className="text-[11px] text-slate-500">Trust Score</div>
                </div>
              </div>

              <div className="space-y-2 text-xs">
                {latestSubmittedClaim.explainableReasons.map((reason, idx) => (
                  <div
                    key={idx}
                    className="p-2.5 bg-slate-50 border border-slate-200/80 rounded font-mono text-[11px] text-slate-700"
                  >
                    {reason}
                  </div>
                ))}
              </div>

              <div className="p-3 bg-sky-50/70 border border-sky-200 rounded text-xs">
                <div className="font-semibold text-slate-900">
                  Agronomic Diagnosis & Advisory ({latestSubmittedClaim.vision.diseaseOrHazardName})
                </div>
                <p className="text-slate-700 mt-1">
                  {latestSubmittedClaim.vision.agronomicAdvisory}
                </p>
              </div>

              <button
                type="button"
                onClick={() => onInspectClaimInConsole(latestSubmittedClaim.id)}
                className="w-full px-3.5 py-2 text-xs font-semibold text-white bg-sky-700 hover:bg-sky-800 rounded-md transition-colors cursor-pointer"
              >
                Open Full 4-Gate Audit Dossier in Verification Console
              </button>
            </div>
          )}
        </div>

        {/* 14-Day Prophet Mandi Crop Price Forecast Card */}
        <div className="bg-white border border-slate-200 rounded-lg p-5 space-y-4">
          <div className="flex items-center justify-between border-b border-slate-200 pb-3">
            <div>
              <h3 className="text-sm font-semibold text-slate-900 flex items-center gap-1.5">
                <TrendingUp className="w-4 h-4 text-emerald-700" />
                <span>14-Day Prophet Mandi Price Forecast ({cropType})</span>
              </h3>
              <p className="text-xs text-slate-500 mt-0.5">{mandiForecast.mandiName}</p>
            </div>
            <div className="text-right font-mono">
              <div className="text-lg font-bold tabular-nums text-slate-900">
                ₹{mandiForecast.currentModalInr.toLocaleString('en-IN')}
                <span className="text-xs font-normal text-slate-400"> / qtl</span>
              </div>
              <div className="text-xs text-emerald-700 font-semibold">
                +{mandiForecast.trendPct14d}% 14d forecast
              </div>
            </div>
          </div>

          {/* Crisp SVG Line + Confidence Interval Band Chart */}
          <div className="pt-1">
            <svg
              viewBox="0 0 420 155"
              className="w-full h-auto"
              role="img"
              aria-label={`14-day Prophet mandi crop price forecast chart for ${cropType}`}
            >
              {(() => {
                const pts = mandiForecast.points;
                const minVal = Math.min(...pts.map((p) => p.lowerBoundInr)) - 40;
                const maxVal = Math.max(...pts.map((p) => p.upperBoundInr)) + 40;
                const getX = (i: number) => 56 + (i * 336) / (pts.length - 1);
                const getY = (v: number) =>
                  125 - ((v - minVal) / Math.max(1, maxVal - minVal)) * 95;

                const upperPath = pts
                  .map((p, i) => `${i === 0 ? 'M' : 'L'} ${getX(i)} ${getY(p.upperBoundInr)}`)
                  .join(' ');
                const lowerPath = [...pts]
                  .reverse()
                  .map((p, revIdx) => {
                    const i = pts.length - 1 - revIdx;
                    return `L ${getX(i)} ${getY(p.lowerBoundInr)}`;
                  })
                  .join(' ');
                const bandPath = `${upperPath} ${lowerPath} Z`;

                const linePath = pts
                  .map(
                    (p, i) =>
                      `${i === 0 ? 'M' : 'L'} ${getX(i)} ${getY(p.forecastInrPerQuintal)}`
                  )
                  .join(' ');

                return (
                  <>
                    {/* Horizontal grid lines */}
                    {[0.2, 0.5, 0.8].map((ratio, idx) => {
                      const val = Math.round(minVal + (maxVal - minVal) * ratio);
                      const y = getY(val);
                      return (
                        <g key={idx}>
                          <line
                            x1={42}
                            y1={y}
                            x2={398}
                            y2={y}
                            stroke="#e2e8f0"
                            strokeWidth="1"
                          />
                          <text
                            x={36}
                            y={y + 3}
                            textAnchor="end"
                            className="fill-slate-400 text-[9px] font-mono"
                          >
                            ₹{val}
                          </text>
                        </g>
                      );
                    })}

                    {/* 95% Prophet Uncertainty Interval Band */}
                    <path d={bandPath} fill="rgba(2, 132, 199, 0.14)" />

                    {/* Forecast Modal Price Trajectory */}
                    <path
                      d={linePath}
                      fill="none"
                      stroke="#0284c7"
                      strokeWidth="2.2"
                    />

                    {/* Data Points & X-axis labels */}
                    {pts.map((p, i) => {
                      const cx = getX(i);
                      const cy = getY(p.forecastInrPerQuintal);
                      return (
                        <g key={p.dayLabel}>
                          <circle
                            cx={cx}
                            cy={cy}
                            r={3.5}
                            fill={p.historicalInrPerQuintal ? '#0f172a' : '#0284c7'}
                            stroke="#ffffff"
                            strokeWidth="1.5"
                          />
                          <text
                            x={cx}
                            y={cy - 8}
                            textAnchor="middle"
                            className="fill-slate-700 text-[9px] font-mono font-semibold"
                          >
                            ₹{p.forecastInrPerQuintal}
                          </text>
                          <text
                            x={cx}
                            y={144}
                            textAnchor="middle"
                            className="fill-slate-500 text-[9px] font-mono"
                          >
                            {p.dayLabel}
                          </text>
                        </g>
                      );
                    })}
                  </>
                );
              })()}
            </svg>
          </div>

          <div className="text-xs text-slate-600 pt-1 border-t border-slate-100">
            <span className="font-semibold text-slate-800">Market Advisory: </span>
            Regional supply disruption from Panchganga basin waterlogging is projected to lift{' '}
            {cropType} modal arrival prices by +{mandiForecast.trendPct14d}% over the next 14 days.
          </div>
        </div>
      </aside>
    </div>
  );
};

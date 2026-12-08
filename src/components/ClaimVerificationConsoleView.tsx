import React, { useState } from 'react';
import { ClaimSubmission, VerificationDecision } from '../types/satverify';
import {
  CheckCircle2,
  Eye,
  FileSearch,
  RefreshCw,
  Satellite,
  Search,
  ShieldAlert,
  Sparkles,
  Sun,
} from 'lucide-react';

interface ClaimVerificationConsoleViewProps {
  claims: ClaimSubmission[];
  selectedClaimId: string;
  onSelectClaim: (claimId: string) => void;
  onUpdateClaimDecision: (
    claimId: string,
    newDecision: VerificationDecision,
    newPayoutStatus: ClaimSubmission['payoutStatus']
  ) => void;
  onRunLiveGeminiAudit: (claimId: string) => Promise<void>;
  auditingClaimId: string | null;
  auditError: string | null;
}

export const ClaimVerificationConsoleView: React.FC<ClaimVerificationConsoleViewProps> = ({
  claims,
  selectedClaimId,
  onSelectClaim,
  onUpdateClaimDecision,
  onRunLiveGeminiAudit,
  auditingClaimId,
  auditError,
}) => {
  const [statusFilter, setStatusFilter] = useState<'ALL' | VerificationDecision>('ALL');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [imageErrors, setImageErrors] = useState<Record<string, boolean>>({});

  const filteredClaims = claims.filter((clm) => {
    const matchesStatus = statusFilter === 'ALL' || clm.decision === statusFilter;
    const q = searchQuery.trim().toLowerCase();
    const matchesSearch =
      !q ||
      clm.id.toLowerCase().includes(q) ||
      clm.claimantName.toLowerCase().includes(q) ||
      clm.gridId.toLowerCase().includes(q) ||
      clm.wardName.toLowerCase().includes(q) ||
      clm.claimedHazard.toLowerCase().includes(q);
    return matchesStatus && matchesSearch;
  });

  const selectedClaim =
    claims.find((c) => c.id === selectedClaimId) || filteredClaims[0] || claims[0];

  const autoVerifiedCount = claims.filter((c) => c.decision === 'AUTO_VERIFIED').length;
  const manualReviewCount = claims.filter((c) => c.decision === 'MANUAL_REVIEW').length;
  const flaggedCount = claims.filter((c) => c.decision === 'FLAGGED_REJECTED').length;
  const blockedFraudInr = claims
    .filter((c) => c.decision === 'FLAGGED_REJECTED')
    .reduce((acc, c) => acc + c.estimatedPayoutInr, 0);

  function formatDecisionText(decision: VerificationDecision): {
    glyph: string;
    label: string;
    colorClass: string;
  } {
    if (decision === 'AUTO_VERIFIED') {
      return {
        glyph: '●',
        label: 'Auto-Verified (DBT Eligible)',
        colorClass: 'text-emerald-700 font-semibold',
      };
    }
    if (decision === 'MANUAL_REVIEW') {
      return {
        glyph: '▲',
        label: 'Manual Review Required',
        colorClass: 'text-amber-700 font-semibold',
      };
    }
    return {
      glyph: '✖',
      label: 'Flagged / Spoof Rejected',
      colorClass: 'text-rose-700 font-semibold',
    };
  }

  function formatGateStatus(status: 'PASS' | 'WARN' | 'FAIL') {
    if (status === 'PASS') return { text: '● PASS', cls: 'text-emerald-700 font-semibold' };
    if (status === 'WARN') return { text: '▲ WARN', cls: 'text-amber-700 font-semibold' };
    return { text: '✖ FAIL', cls: 'text-rose-700 font-semibold' };
  }

  return (
    <div className="space-y-6">
      {/* Top Summary Strip */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white border border-slate-200 rounded-lg p-4">
          <div className="text-xs font-medium text-slate-500">
            Total Ground Claims Audited
          </div>
          <div className="mt-1.5 flex items-baseline justify-between">
            <span className="text-2xl font-semibold font-mono tabular-nums text-slate-900">
              {claims.length}
            </span>
            <span className="text-xs font-mono text-slate-500">
              4-Gate Anti-Spoof Pipeline
            </span>
          </div>
          <div className="mt-1 text-xs text-slate-500">
            Web Portal, Telegram Bot & WhatsApp intakes
          </div>
        </div>

        <div className="bg-white border border-slate-200 rounded-lg p-4">
          <div className="text-xs font-medium text-slate-500">
            Auto-Verified (Trust Score ≥ 75)
          </div>
          <div className="mt-1.5 flex items-baseline justify-between">
            <span className="text-2xl font-semibold font-mono tabular-nums text-emerald-700">
              {autoVerifiedCount}
            </span>
            <span className="text-xs font-mono text-emerald-700">
              ● SAR + NDVI Confirmed
            </span>
          </div>
          <div className="mt-1 text-xs text-slate-500">
            Cleared for instant Direct Benefit Transfer
          </div>
        </div>

        <div className="bg-white border border-slate-200 rounded-lg p-4">
          <div className="text-xs font-medium text-slate-500">
            Queued for Manual Review (45–74)
          </div>
          <div className="mt-1.5 flex items-baseline justify-between">
            <span className="text-2xl font-semibold font-mono tabular-nums text-amber-700">
              {manualReviewCount}
            </span>
            <span className="text-xs font-mono text-amber-700">
              ▲ Partial GPS / Dusk Drift
            </span>
          </div>
          <div className="mt-1 text-xs text-slate-500">
            Targeted tele-verification queue
          </div>
        </div>

        <div className="bg-white border border-slate-200 rounded-lg p-4">
          <div className="text-xs font-medium text-slate-500">
            Spoofed Claims Blocked (&lt; 45)
          </div>
          <div className="mt-1.5 flex items-baseline justify-between">
            <span className="text-2xl font-semibold font-mono tabular-nums text-rose-700">
              ₹{blockedFraudInr.toLocaleString('en-IN')}
            </span>
            <span className="text-xs font-mono text-rose-700">
              ✖ {flaggedCount} Fraud Blocked
            </span>
          </div>
          <div className="mt-1 text-xs text-slate-500">
            Prevented pHash recycle & screen-of-screen spoofing
          </div>
        </div>
      </div>

      {/* Filter & Search Toolbar */}
      <div className="bg-white border border-slate-200 rounded-lg p-4 flex flex-wrap items-center justify-between gap-4">
        <div className="flex flex-wrap items-center gap-1 p-1 bg-slate-100 rounded-lg">
          {(
            [
              { id: 'ALL', label: `All Claims (${claims.length})` },
              { id: 'AUTO_VERIFIED', label: `Auto-Verified (${autoVerifiedCount})` },
              { id: 'MANUAL_REVIEW', label: `Manual Review (${manualReviewCount})` },
              { id: 'FLAGGED_REJECTED', label: `Flagged / Spoofed (${flaggedCount})` },
            ] as const
          ).map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setStatusFilter(tab.id)}
              className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                statusFilter === tab.id
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <div className="relative min-w-[260px] flex-1 max-w-sm">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Filter by claim ID, farmer, ward, or grid..."
            aria-label="Filter claims by ID, farmer name, ward, or grid"
            className="w-full pl-9 pr-3 py-1.5 text-xs bg-slate-50 border border-slate-200 rounded-md focus:outline-none focus:border-sky-600"
          />
        </div>
      </div>

      {/* Main Split Verification Console */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left Column (5 cols): Claims Ledger List */}
        <div className="lg:col-span-5 bg-white border border-slate-200 rounded-lg overflow-hidden">
          <div className="px-4 py-3 border-b border-slate-200 flex items-center justify-between">
            <h2 className="text-sm font-semibold text-slate-900">
              Field Evidence Claims Queue
            </h2>
            <span className="text-xs font-mono text-slate-500">
              Showing {filteredClaims.length} of {claims.length}
            </span>
          </div>

          {filteredClaims.length === 0 ? (
            <div className="p-8 text-center space-y-2">
              <div className="text-sm font-medium text-slate-700">
                No claims match the active filter
              </div>
              <p className="text-xs text-slate-500">
                Reset the status filter or search query to inspect verified and flagged submissions.
              </p>
              <button
                type="button"
                onClick={() => {
                  setStatusFilter('ALL');
                  setSearchQuery('');
                }}
                className="mt-2 px-3 py-1.5 text-xs font-medium text-white bg-slate-900 rounded-md cursor-pointer"
              >
                Show All Claims
              </button>
            </div>
          ) : (
            <div className="divide-y divide-slate-200">
              {filteredClaims.map((clm) => {
                const isSelected = selectedClaim?.id === clm.id;
                const statusInfo = formatDecisionText(clm.decision);
                return (
                  <button
                    key={clm.id}
                    type="button"
                    onClick={() => onSelectClaim(clm.id)}
                    className={`w-full text-left p-4 transition-colors cursor-pointer flex items-start gap-3.5 ${
                      isSelected ? 'bg-sky-50/70' : 'hover:bg-slate-50'
                    }`}
                  >
                    {/* Thumbnail with mandatory zero-broken-image fallback */}
                    <div className="w-20 h-16 rounded border border-slate-200 overflow-hidden shrink-0 bg-slate-100 relative">
                      {!imageErrors[clm.id] ? (
                        <img
                          src={clm.imageUrl}
                          alt={`${clm.claimedHazard} submitted by ${clm.claimantName}`}
                          referrerPolicy="no-referrer"
                          onError={() =>
                            setImageErrors((prev) => ({ ...prev, [clm.id]: true }))
                          }
                          className="w-full h-full object-cover"
                        />
                      ) : (
                        <div className="w-full h-full flex flex-col items-center justify-center bg-slate-200 text-slate-600 p-1 text-center">
                          <Eye className="w-4 h-4" />
                          <span className="text-[9px] font-mono mt-0.5">{clm.gridId}</span>
                        </div>
                      )}
                    </div>

                    <div className="flex-1 min-w-0">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-xs font-mono font-semibold text-slate-900">
                          {clm.id} · {clm.gridId}
                        </span>
                        <span className="text-sm font-mono font-bold tabular-nums text-slate-900">
                          {clm.trustScore}/100
                        </span>
                      </div>

                      <div className="text-sm font-semibold text-slate-900 truncate mt-0.5">
                        {clm.claimantName}
                      </div>

                      <div className="text-xs text-slate-600 mt-0.5 truncate">
                        {clm.claimedHazard} · {clm.cropType} · {clm.claimedAreaHectares} ha
                      </div>

                      <div className="mt-1.5 flex items-center justify-between text-xs font-mono">
                        <span className={statusInfo.colorClass}>
                          {statusInfo.glyph} {statusInfo.label}
                        </span>
                        <span className="text-slate-500 tabular-nums">
                          ₹{clm.estimatedPayoutInr.toLocaleString('en-IN')}
                        </span>
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>
          )}
        </div>

        {/* Right Column (7 cols): 4-Gate Deep-Dive Verification Inspector */}
        {selectedClaim && (
          <div className="lg:col-span-7 bg-white border border-slate-200 rounded-lg p-6 space-y-6">
            {/* Top Claim Header & Explainable Trust Score Banner */}
            <div className="flex flex-wrap items-start justify-between gap-4 border-b border-slate-200 pb-5">
              <div>
                <div className="flex items-center gap-2 text-xs font-mono text-slate-500">
                  <span>{selectedClaim.id}</span>
                  <span aria-hidden="true">·</span>
                  <span>{selectedClaim.submissionChannel}</span>
                  <span aria-hidden="true">·</span>
                  <span>{selectedClaim.gridId} ({selectedClaim.wardName})</span>
                </div>
                <h2 className="text-xl font-bold text-slate-900 mt-1">
                  {selectedClaim.claimantName} — {selectedClaim.claimedHazard}
                </h2>
                <div className="mt-1 text-xs text-slate-600">
                  <span>{selectedClaim.stakeholderRole}</span>
                  <span className="mx-1.5">·</span>
                  <span>Crop: {selectedClaim.cropType}</span>
                  <span className="mx-1.5">·</span>
                  <span>Parcel Area: {selectedClaim.claimedAreaHectares} Hectares</span>
                  <span className="mx-1.5">·</span>
                  <span className="font-mono font-semibold text-slate-900">
                    Claimed Relief: ₹{selectedClaim.estimatedPayoutInr.toLocaleString('en-IN')}
                  </span>
                </div>
              </div>

              <div className="text-right">
                <div className="text-xs font-mono text-slate-500">
                  EXPLAINABLE TRUST SCORE
                </div>
                <div className="text-3xl font-mono font-bold tabular-nums text-slate-900 mt-0.5">
                  {selectedClaim.trustScore}
                  <span className="text-sm font-normal text-slate-400"> / 100</span>
                </div>
                <div className={`text-xs font-mono mt-0.5 ${formatDecisionText(selectedClaim.decision).colorClass}`}>
                  {formatDecisionText(selectedClaim.decision).glyph}{' '}
                  {formatDecisionText(selectedClaim.decision).label}
                </div>
              </div>
            </div>

            {/* Evidence Image + Layer 2 Vision CNN / Gemini Multimodal Analysis */}
            <div className="grid grid-cols-1 md:grid-cols-12 gap-5 items-stretch">
              <div className="md:col-span-5 rounded-lg border border-slate-200 overflow-hidden bg-slate-900 flex flex-col justify-between">
                <div className="relative h-48 bg-slate-950">
                  {!imageErrors[selectedClaim.id] ? (
                    <img
                      src={selectedClaim.imageUrl}
                      alt={`Evidence for ${selectedClaim.id}`}
                      referrerPolicy="no-referrer"
                      onError={() =>
                        setImageErrors((prev) => ({ ...prev, [selectedClaim.id]: true }))
                      }
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <div className="w-full h-full flex flex-col items-center justify-center text-slate-400 p-4 text-center">
                      <Eye className="w-6 h-6 mb-1" />
                      <span className="text-xs font-mono">
                        Field Evidence Frame · {selectedClaim.gridId}
                      </span>
                    </div>
                  )}
                </div>
                <div className="p-3 bg-slate-900 text-slate-200 text-xs font-mono space-y-1">
                  <div className="flex justify-between">
                    <span className="text-slate-400">EXIF GPS:</span>
                    <span>
                      {selectedClaim.gate1Forensics.exifGpsLat.toFixed(4)}°N,{' '}
                      {selectedClaim.gate1Forensics.exifGpsLon.toFixed(4)}°E
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-400">64-bit pHash:</span>
                    <span>0x{selectedClaim.gate1Forensics.pHashHex}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-400">Capture UTC:</span>
                    <span>{selectedClaim.gate1Forensics.exifTimestampIso}</span>
                  </div>
                </div>
              </div>

              <div className="md:col-span-7 bg-slate-50 border border-slate-200 rounded-lg p-4 flex flex-col justify-between space-y-3">
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-semibold text-slate-900">
                      Layer 2 Vision CNN & Multimodal Diagnosis
                    </span>
                    <span className="text-xs font-mono text-sky-700 font-semibold">
                      Confidence: {selectedClaim.vision.visionConfidencePct}%
                    </span>
                  </div>
                  <div className="text-sm font-semibold text-slate-900 mt-1">
                    {selectedClaim.vision.diseaseOrHazardName}
                  </div>
                  <div className="text-xs text-slate-600 mt-0.5">
                    Detected Species: {selectedClaim.vision.detectedCrop} · Damage Severity:{' '}
                    <span className="font-mono font-semibold text-slate-900">
                      {selectedClaim.vision.severityPct}%
                    </span>
                  </div>

                  <ul className="mt-2.5 space-y-1 text-xs text-slate-700 list-disc list-inside">
                    {selectedClaim.vision.visualEvidenceNotes.map((note, idx) => (
                      <li key={idx}>{note}</li>
                    ))}
                  </ul>
                </div>

                <div className="pt-2.5 border-t border-slate-200 text-xs">
                  <span className="font-semibold text-slate-800">Agronomic / Fraud Advisory: </span>
                  <span className="text-slate-600">{selectedClaim.vision.agronomicAdvisory}</span>
                </div>

                <div className="pt-1 flex items-center justify-between gap-2">
                  <span className="text-[11px] font-mono text-slate-500 truncate">
                    Engine: {selectedClaim.vision.modelUsed}
                  </span>
                  <button
                    type="button"
                    onClick={() => onRunLiveGeminiAudit(selectedClaim.id)}
                    disabled={auditingClaimId === selectedClaim.id}
                    className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-white bg-sky-700 hover:bg-sky-800 rounded cursor-pointer disabled:opacity-50 whitespace-nowrap shrink-0"
                  >
                    <RefreshCw
                      className={`w-3.5 h-3.5 ${
                        auditingClaimId === selectedClaim.id ? 'animate-spin' : ''
                      }`}
                    />
                    <span>
                      {auditingClaimId === selectedClaim.id
                        ? 'Running Gemini Vision...'
                        : 'Re-Verify Image with Gemini 4'}
                    </span>
                  </button>
                </div>
                {auditError && (
                  <div className="text-xs font-mono text-rose-700 bg-rose-50 border border-rose-200 rounded px-2.5 py-1.5">
                    {auditError}
                  </div>
                )}
              </div>
            </div>

            {/* 4-Gate Anti-Spoofing & Satellite Verification Matrix */}
            <div className="space-y-4">
              <h3 className="text-sm font-semibold text-slate-900">
                Layer 3 Multi-Gate Anti-Spoofing & Satellite Cross-Verification Breakdown
              </h3>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                {/* Gate 1: Digital Forensics & pHash */}
                <div className="p-4 bg-slate-50 border border-slate-200 rounded-lg space-y-2.5">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-semibold text-slate-900 flex items-center gap-1.5">
                      <FileSearch className="w-3.5 h-3.5 text-sky-700" />
                      <span>Gate 1: Forensics & pHash</span>
                    </span>
                    <span
                      className={`text-xs font-mono ${
                        formatGateStatus(selectedClaim.gate1Forensics.status).cls
                      }`}
                    >
                      {formatGateStatus(selectedClaim.gate1Forensics.status).text} ({selectedClaim.gate1Forensics.score}/100)
                    </span>
                  </div>

                  <div className="text-xs space-y-1 font-mono text-slate-700">
                    <div className="flex justify-between">
                      <span className="text-slate-500">pHash Hamming Dist:</span>
                      <span
                        className={
                          selectedClaim.gate1Forensics.isDuplicateRecycled
                            ? 'text-rose-700 font-bold'
                            : 'text-emerald-700'
                        }
                      >
                        {selectedClaim.gate1Forensics.hammingDistance} bits{' '}
                        {selectedClaim.gate1Forensics.isDuplicateRecycled ? '(RECYCLED)' : '(Unique)'}
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-slate-500">Screen Moiré Score:</span>
                      <span
                        className={
                          selectedClaim.gate1Forensics.screenRecaptureArtifactScore >= 0.45
                            ? 'text-rose-700 font-bold'
                            : 'text-slate-900'
                        }
                      >
                        {(selectedClaim.gate1Forensics.screenRecaptureArtifactScore * 100).toFixed(0)}%
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-slate-500">GPS Parcel Offset:</span>
                      <span
                        className={
                          selectedClaim.gate1Forensics.gpsDistanceFromGridM > 2000
                            ? 'text-rose-700 font-bold'
                            : 'text-slate-900'
                        }
                      >
                        {selectedClaim.gate1Forensics.gpsDistanceFromGridM} m
                      </span>
                    </div>
                    <div className="text-[11px] text-slate-500 truncate">
                      Device: {selectedClaim.gate1Forensics.exifCameraModel}
                    </div>
                  </div>

                  <p className="text-xs text-slate-600 pt-1 border-t border-slate-200">
                    {selectedClaim.gate1Forensics.summary}
                  </p>
                </div>

                {/* Gate 2: Weather & Solar Physics */}
                <div className="p-4 bg-slate-50 border border-slate-200 rounded-lg space-y-2.5">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-semibold text-slate-900 flex items-center gap-1.5">
                      <Sun className="w-3.5 h-3.5 text-amber-600" />
                      <span>Gate 2: Weather & Solar</span>
                    </span>
                    <span
                      className={`text-xs font-mono ${
                        formatGateStatus(selectedClaim.gate2WeatherPhysics.status).cls
                      }`}
                    >
                      {formatGateStatus(selectedClaim.gate2WeatherPhysics.status).text} ({selectedClaim.gate2WeatherPhysics.score}/100)
                    </span>
                  </div>

                  <div className="text-xs space-y-1 font-mono text-slate-700">
                    <div className="flex justify-between">
                      <span className="text-slate-500">Open-Meteo 72h Rain:</span>
                      <span className="text-slate-900 font-semibold">
                        {selectedClaim.gate2WeatherPhysics.openMeteo72hRainMm} mm
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-slate-500">Soil Moisture:</span>
                      <span className="text-slate-900">
                        {selectedClaim.gate2WeatherPhysics.openMeteoSoilMoisturePct}%
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-slate-500">Astral Sun Elevation:</span>
                      <span
                        className={
                          !selectedClaim.gate2WeatherPhysics.solarPhysicsConsistent
                            ? 'text-rose-700 font-bold'
                            : 'text-emerald-700'
                        }
                      >
                        {selectedClaim.gate2WeatherPhysics.solarElevationDeg}° ({selectedClaim.gate2WeatherPhysics.daylightState})
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-slate-500">Scene Luma Match:</span>
                      <span>
                        {selectedClaim.gate2WeatherPhysics.imageBrightnessLuma}/255{' '}
                        {selectedClaim.gate2WeatherPhysics.solarPhysicsConsistent ? '✓' : '✕ MISMATCH'}
                      </span>
                    </div>
                  </div>

                  <p className="text-xs text-slate-600 pt-1 border-t border-slate-200">
                    {selectedClaim.gate2WeatherPhysics.summary}
                  </p>
                </div>

                {/* Gate 3: Cloud-Penetrating Satellite SAR & NDVI */}
                <div className="p-4 bg-slate-50 border border-slate-200 rounded-lg space-y-2.5">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-semibold text-slate-900 flex items-center gap-1.5">
                      <Satellite className="w-3.5 h-3.5 text-sky-700" />
                      <span>Gate 3: Sentinel SAR/NDVI</span>
                    </span>
                    <span
                      className={`text-xs font-mono ${
                        formatGateStatus(selectedClaim.gate3Satellite.status).cls
                      }`}
                    >
                      {formatGateStatus(selectedClaim.gate3Satellite.status).text} ({selectedClaim.gate3Satellite.score}/100)
                    </span>
                  </div>

                  <div className="text-xs space-y-1 font-mono text-slate-700">
                    <div className="flex justify-between">
                      <span className="text-slate-500">Sentinel-1 VV ΔdB:</span>
                      <span
                        className={
                          selectedClaim.gate3Satellite.standingWaterConfirmed
                            ? 'text-sky-700 font-semibold'
                            : 'text-slate-900'
                        }
                      >
                        {selectedClaim.gate3Satellite.sarPreDb} → {selectedClaim.gate3Satellite.sarPostDb} dB ({selectedClaim.gate3Satellite.sarDeltaDb} dB)
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-slate-500">Sentinel-2 NDVI Drop:</span>
                      <span
                        className={
                          selectedClaim.gate3Satellite.vegetationLossConfirmed
                            ? 'text-emerald-700 font-semibold'
                            : 'text-slate-900'
                        }
                      >
                        {selectedClaim.gate3Satellite.ndviPre} → {selectedClaim.gate3Satellite.ndviPost} (-{selectedClaim.gate3Satellite.ndviDeltaPct}%)
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-slate-500">Monsoon Cloud Cover:</span>
                      <span>{selectedClaim.gate3Satellite.cloudCoverPct}% (SAR Penetrated)</span>
                    </div>
                    <div className="text-[11px] text-slate-500 truncate">
                      Pass: {selectedClaim.gate3Satellite.sentinel1PassId}
                    </div>
                  </div>

                  <p className="text-xs text-slate-600 pt-1 border-t border-slate-200">
                    {selectedClaim.gate3Satellite.summary}
                  </p>
                </div>
              </div>
            </div>

            {/* District Authority / Crop Insurer Decision Override Bar */}
            <div className="border-t border-slate-200 pt-4 flex flex-wrap items-center justify-between gap-3">
              <div className="text-xs text-slate-600">
                <span className="font-semibold text-slate-900">Payout Settlement State: </span>
                <span className="font-mono text-slate-800">
                  {selectedClaim.payoutStatus.replace(/_/g, ' ')}
                </span>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() =>
                    onUpdateClaimDecision(
                      selectedClaim.id,
                      'AUTO_VERIFIED',
                      'DISBURSED_DBT'
                    )
                  }
                  className="px-3.5 py-2 text-xs font-medium text-white bg-emerald-700 hover:bg-emerald-800 rounded-md transition-colors cursor-pointer whitespace-nowrap"
                >
                  Approve & Disburse DBT Payout (₹{selectedClaim.estimatedPayoutInr.toLocaleString('en-IN')})
                </button>
                <button
                  type="button"
                  onClick={() =>
                    onUpdateClaimDecision(
                      selectedClaim.id,
                      'MANUAL_REVIEW',
                      'QUEUED_FIELD_AUDIT'
                    )
                  }
                  className="px-3 py-2 text-xs font-medium text-slate-800 bg-slate-100 hover:bg-slate-200 rounded-md transition-colors cursor-pointer whitespace-nowrap"
                >
                  Queue Manual Field Audit
                </button>
                <button
                  type="button"
                  onClick={() =>
                    onUpdateClaimDecision(
                      selectedClaim.id,
                      'FLAGGED_REJECTED',
                      'BLOCKED_FRAUD_HOLD'
                    )
                  }
                  className="px-3 py-2 text-xs font-medium text-rose-700 bg-rose-50 hover:bg-rose-100 border border-rose-200 rounded-md transition-colors cursor-pointer whitespace-nowrap"
                >
                  Block & Flag Fraud
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

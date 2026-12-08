import React, { useState } from 'react';
import {
  ClaimSubmission,
  ComputedGridRisk,
  HazardOverlayMode,
} from '../types/satverify';
import {
  CloudRain,
  Compass,
  Layers,
  Maximize2,
  Radio,
  RefreshCw,
  Send,
  Sliders,
  Sun,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';

interface SpatialDigitalTwinViewProps {
  gridRisks: ComputedGridRisk[];
  selectedGridId: string;
  onSelectGrid: (gridId: string) => void;
  overlayMode: HazardOverlayMode;
  onChangeOverlayMode: (mode: HazardOverlayMode) => void;
  rainfallMultiplier: number;
  onChangeRainfallMultiplier: (val: number) => void;
  ambientTempC: number;
  onChangeAmbientTempC: (val: number) => void;
  ambientHumidityPct: number;
  onChangeAmbientHumidityPct: (val: number) => void;
  onResetWeatherBaseline: () => void;
  onSyncLiveOpenMeteo: () => Promise<void>;
  isSyncingWeather: boolean;
  weatherSyncStatus: string | null;
  claims: ClaimSubmission[];
  onInspectClaim: (claimId: string) => void;
  onBroadcastDangerZoneAlerts: (gridId?: string) => void;
}

export const SpatialDigitalTwinView: React.FC<SpatialDigitalTwinViewProps> = ({
  gridRisks,
  selectedGridId,
  onSelectGrid,
  overlayMode,
  onChangeOverlayMode,
  rainfallMultiplier,
  onChangeRainfallMultiplier,
  ambientTempC,
  onChangeAmbientTempC,
  ambientHumidityPct,
  onChangeAmbientHumidityPct,
  onResetWeatherBaseline,
  onSyncLiveOpenMeteo,
  isSyncingWeather,
  weatherSyncStatus,
  claims,
  onInspectClaim,
  onBroadcastDangerZoneAlerts,
}) => {
  const [gridFilter, setGridFilter] = useState<'ALL' | 'CRITICAL_FLOOD' | 'SAR_WATER' | 'CLAIMS'>('ALL');
  const [zoomLevel, setZoomLevel] = useState<number>(1);
  const [hoveredCellId, setHoveredCellId] = useState<string | null>(null);

  const selectedRisk =
    gridRisks.find((g) => g.cell.id === selectedGridId) || gridRisks[0];
  const hoveredRisk = hoveredCellId
    ? gridRisks.find((g) => g.cell.id === hoveredCellId) || selectedRisk
    : selectedRisk;

  const criticalFloodCount = gridRisks.filter((g) => g.floodRiskLevel === 'CRITICAL').length;
  const highHeatCount = gridRisks.filter(
    (g) => g.heatStressLevel === 'EXTREME_DANGER' || g.heatStressLevel === 'HIGH_CAUTION'
  ).length;
  const sarFloodedCount = gridRisks.filter((g) => g.sarWaterDetected).length;
  const exposedFarmersCount = gridRisks
    .filter((g) => g.floodRiskLevel === 'CRITICAL' || g.floodRiskLevel === 'HIGH')
    .reduce((acc, g) => acc + g.cell.registeredFarmers + g.cell.outdoorWorkers, 0);

  function getCellFillColor(risk: ComputedGridRisk): string {
    if (overlayMode === 'flood') {
      if (risk.floodRiskScore >= 78) return '#dc2626'; // Critical Red
      if (risk.floodRiskScore >= 58) return '#ea580c'; // High Orange
      if (risk.floodRiskScore >= 36) return '#eab308'; // Moderate Amber
      return '#0ea5e9'; // Low Safe Sky/Slate
    }
    if (overlayMode === 'heat') {
      if (risk.wbgtC >= 32.0) return '#be123c'; // Extreme Danger Rose
      if (risk.wbgtC >= 29.0) return '#ea580c'; // High Caution Orange
      if (risk.wbgtC >= 26.5) return '#f59e0b'; // Moderate Amber
      return '#10b981'; // Safe Emerald
    }
    if (overlayMode === 'sar') {
      // Sentinel-1 SAR Backscatter change (radar water mask)
      if (risk.sarDeltaDb <= -6.0) return '#0284c7'; // Deep standing water cyan-blue
      if (risk.sarDeltaDb <= -4.5) return '#38bdf8'; // Shallow inundation
      if (risk.sarDeltaDb <= -2.5) return '#64748b'; // Moist soil
      return '#334155'; // Dry baseline backscatter
    }
    // overlayMode === 'ndvi' (Sentinel-2 Crop Health)
    if (risk.ndviDropPct >= 35) return '#b91c1c'; // Severe crop loss
    if (risk.ndviDropPct >= 22) return '#d97706'; // Moderate stress
    return '#15803d'; // Healthy canopy chlorophyll
  }

  function getCellMetricLabel(risk: ComputedGridRisk): string {
    if (overlayMode === 'flood') return `${risk.floodRiskScore}%`;
    if (overlayMode === 'heat') return `${risk.wbgtC}°C`;
    if (overlayMode === 'sar') return `${risk.sarDeltaDb}dB`;
    return `-${risk.ndviDropPct}%`;
  }

  function matchesFilter(risk: ComputedGridRisk): boolean {
    if (gridFilter === 'CRITICAL_FLOOD') return risk.floodRiskLevel === 'CRITICAL';
    if (gridFilter === 'SAR_WATER') return risk.sarWaterDetected;
    if (gridFilter === 'CLAIMS') {
      return claims.some((c) => c.gridId === risk.cell.id);
    }
    return true;
  }

  return (
    <div className="space-y-6">
      {/* Top District Situation Summary Bar */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white border border-slate-200 rounded-lg p-4">
          <div className="text-xs font-medium text-slate-500">
            PostGIS 1 km × 1 km Critical Flood Cells
          </div>
          <div className="mt-1.5 flex items-baseline justify-between">
            <span className="text-2xl font-semibold font-mono tabular-nums text-slate-900">
              {criticalFloodCount}
              <span className="text-xs font-normal text-slate-400 ml-1.5">/ 48 grids</span>
            </span>
            <span className="text-xs font-mono text-rose-700">
              ▲ XGBoost ≥ 78%
            </span>
          </div>
          <div className="mt-1 text-xs text-slate-500">
            Panchganga–Krishna river corridor wards
          </div>
        </div>

        <div className="bg-white border border-slate-200 rounded-lg p-4">
          <div className="text-xs font-medium text-slate-500">
            Sentinel-1 SAR Standing Water Mask
          </div>
          <div className="mt-1.5 flex items-baseline justify-between">
            <span className="text-2xl font-semibold font-mono tabular-nums text-slate-900">
              {sarFloodedCount}
              <span className="text-xs font-normal text-slate-400 ml-1.5">km² inundated</span>
            </span>
            <span className="text-xs font-mono text-sky-700">
              ● ΔVV ≤ -4.5 dB
            </span>
          </div>
          <div className="mt-1 text-xs text-slate-500">
            Cloud-penetrating C-band synthetic aperture radar
          </div>
        </div>

        <div className="bg-white border border-slate-200 rounded-lg p-4">
          <div className="text-xs font-medium text-slate-500">
            Outdoor Worker Heat-Stress (WBGT)
          </div>
          <div className="mt-1.5 flex items-baseline justify-between">
            <span className="text-2xl font-semibold font-mono tabular-nums text-slate-900">
              {selectedRisk.wbgtC}
              <span className="text-xs font-normal text-slate-400 ml-1">°C WBGT</span>
            </span>
            <span
              className={`text-xs font-mono ${
                highHeatCount > 0 ? 'text-amber-700' : 'text-emerald-700'
              }`}
            >
              {highHeatCount} wards caution
            </span>
          </div>
          <div className="mt-1 text-xs text-slate-500">
            Safe window: {selectedRisk.safeWorkWindow.split('(')[0].trim()}
          </div>
        </div>

        <div className="bg-white border border-slate-200 rounded-lg p-4">
          <div className="text-xs font-medium text-slate-500">
            Stakeholders in Active Hazard Zones
          </div>
          <div className="mt-1.5 flex items-baseline justify-between">
            <span className="text-2xl font-semibold font-mono tabular-nums text-slate-900">
              {exposedFarmersCount.toLocaleString()}
              <span className="text-xs font-normal text-slate-400 ml-1.5">registered</span>
            </span>
            <button
              type="button"
              onClick={() => onBroadcastDangerZoneAlerts()}
              className="text-xs font-medium text-sky-700 hover:text-sky-900 underline underline-offset-2 cursor-pointer whitespace-nowrap shrink-0"
            >
              Dispatch ST_Within Alerts
            </button>
          </div>
          <div className="mt-1 text-xs text-slate-500">
            Farmers, farm laborers & delivery riders
          </div>
        </div>
      </div>

      {/* Main 3-Column Asymmetric Scientific Console */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Column 1 (3 cols): Layer Controls & Atmospheric Physics Scrubbers */}
        <aside className="lg:col-span-3 bg-white border border-slate-200 rounded-lg p-5 space-y-6">
          <div>
            <h2 className="text-sm font-semibold text-slate-900 flex items-center gap-2">
              <Layers className="w-4 h-4 text-sky-700" />
              <span>Remote Sensing & Risk Layer</span>
            </h2>
            <p className="text-xs text-slate-500 mt-1">
              Toggle spatial telemetry across 48 PostGIS 1 km × 1 km district cells.
            </p>
            <div className="mt-3 space-y-1.5" role="radiogroup" aria-label="GIS Map Layer">
              {(
                [
                  {
                    id: 'flood',
                    label: 'Flood Susceptibility (XGBoost)',
                    sub: 'SRTM DEM + 72h Rain + SHAP',
                  },
                  {
                    id: 'heat',
                    label: 'Heat-Stress Index (WBGT °C)',
                    sub: 'Outdoor worker thermal safety',
                  },
                  {
                    id: 'sar',
                    label: 'Sentinel-1 SAR Radar Water',
                    sub: 'Cloud-penetrating VV ΔdB shift',
                  },
                  {
                    id: 'ndvi',
                    label: 'Sentinel-2 NDVI Crop Anomaly',
                    sub: '10m optical chlorophyll drop %',
                  },
                ] as const
              ).map((item) => {
                const active = overlayMode === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => onChangeOverlayMode(item.id)}
                    className={`w-full text-left px-3 py-2.5 rounded-md border transition-colors cursor-pointer ${
                      active
                        ? 'bg-slate-900 text-white border-slate-900'
                        : 'bg-slate-50/70 text-slate-800 border-slate-200 hover:bg-slate-100'
                    }`}
                  >
                    <div className="text-xs font-semibold whitespace-nowrap truncate">
                      {item.label}
                    </div>
                    <div
                      className={`text-[11px] mt-0.5 ${
                        active ? 'text-slate-300' : 'text-slate-500'
                      }`}
                    >
                      {item.sub}
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="border-t border-slate-200 pt-5">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-semibold text-slate-900 flex items-center gap-2">
                <Sliders className="w-4 h-4 text-sky-700" />
                <span>Weather Physics Forcing</span>
              </h2>
              <button
                type="button"
                onClick={onResetWeatherBaseline}
                className="text-xs text-slate-500 hover:text-slate-900 underline cursor-pointer whitespace-nowrap"
              >
                Reset
              </button>
            </div>
            <p className="text-xs text-slate-500 mt-1">
              Simulate monsoon surge or heatwave forcing to test real-time XGBoost & WBGT response.
            </p>

            <div className="mt-4 space-y-4">
              <div>
                <div className="flex justify-between text-xs">
                  <label htmlFor="rain-slider" className="font-medium text-slate-700">
                    72h Rainfall Intensity
                  </label>
                  <span className="font-mono tabular-nums font-semibold text-slate-900">
                    {Math.round(rainfallMultiplier * 100)}% ({selectedRisk.effectiveRainfall72hMm} mm)
                  </span>
                </div>
                <input
                  id="rain-slider"
                  type="range"
                  min={0.2}
                  max={1.6}
                  step={0.05}
                  value={rainfallMultiplier}
                  onChange={(e) => onChangeRainfallMultiplier(parseFloat(e.target.value))}
                  className="w-full mt-1.5 accent-sky-700 cursor-pointer"
                />
                <div className="flex justify-between text-[11px] text-slate-400 font-mono">
                  <span>Dry Spell (20%)</span>
                  <span>Baseline</span>
                  <span>Monsoon Peak (160%)</span>
                </div>
              </div>

              <div>
                <div className="flex justify-between text-xs">
                  <label htmlFor="temp-slider" className="font-medium text-slate-700">
                    Ambient Air Temperature
                  </label>
                  <span className="font-mono tabular-nums font-semibold text-slate-900">
                    {ambientTempC.toFixed(1)} °C
                  </span>
                </div>
                <input
                  id="temp-slider"
                  type="range"
                  min={24}
                  max={43}
                  step={0.5}
                  value={ambientTempC}
                  onChange={(e) => onChangeAmbientTempC(parseFloat(e.target.value))}
                  className="w-full mt-1.5 accent-sky-700 cursor-pointer"
                />
              </div>

              <div>
                <div className="flex justify-between text-xs">
                  <label htmlFor="humidity-slider" className="font-medium text-slate-700">
                    Relative Humidity
                  </label>
                  <span className="font-mono tabular-nums font-semibold text-slate-900">
                    {ambientHumidityPct}%
                  </span>
                </div>
                <input
                  id="humidity-slider"
                  type="range"
                  min={30}
                  max={96}
                  step={1}
                  value={ambientHumidityPct}
                  onChange={(e) => onChangeAmbientHumidityPct(parseInt(e.target.value, 10))}
                  className="w-full mt-1.5 accent-sky-700 cursor-pointer"
                />
              </div>
            </div>

            <div className="mt-4 pt-3 border-t border-slate-100">
              <button
                type="button"
                onClick={onSyncLiveOpenMeteo}
                disabled={isSyncingWeather}
                className="w-full flex items-center justify-center gap-2 px-3 py-2 text-xs font-medium text-slate-800 bg-slate-100 hover:bg-slate-200 rounded-md transition-colors cursor-pointer disabled:opacity-50 whitespace-nowrap"
              >
                <RefreshCw className={`w-3.5 h-3.5 ${isSyncingWeather ? 'animate-spin' : ''}`} />
                <span>
                  {isSyncingWeather
                    ? 'Querying Open-Meteo Telemetry...'
                    : 'Sync Live Open-Meteo Telemetry'}
                </span>
              </button>
              {weatherSyncStatus && (
                <div className="mt-2 text-[11px] font-mono text-slate-600">
                  {weatherSyncStatus}
                </div>
              )}
            </div>
          </div>

          <div className="border-t border-slate-200 pt-5">
            <h3 className="text-xs font-semibold text-slate-900">
              PostGIS Spatial Query Filter
            </h3>
            <div className="mt-2 grid grid-cols-2 gap-1.5 p-1 bg-slate-100 rounded-lg">
              {(
                [
                  { id: 'ALL', label: 'All 48 Grids' },
                  { id: 'CRITICAL_FLOOD', label: 'Critical Flood' },
                  { id: 'SAR_WATER', label: 'SAR Water Mask' },
                  { id: 'CLAIMS', label: 'Claim Parcels' },
                ] as const
              ).map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setGridFilter(tab.id)}
                  className={`px-2.5 py-1.5 text-xs font-medium rounded-md transition-colors cursor-pointer whitespace-nowrap truncate ${
                    gridFilter === tab.id
                      ? 'bg-white text-slate-900 shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>
          </div>
        </aside>

        {/* Column 2 (5 cols): Interactive 1 km x 1 km Spatial Digital Twin Map */}
        <section className="lg:col-span-5 bg-slate-900 border border-slate-800 rounded-lg overflow-hidden text-slate-100">
          {/* Map Top Telemetry Ribbon */}
          <div className="flex flex-wrap items-center justify-between gap-2 px-4 py-3 bg-slate-950 border-b border-slate-800">
            <div className="flex items-center gap-2 text-xs font-mono text-slate-300">
              <Compass className="w-3.5 h-3.5 text-sky-400 shrink-0" />
              <span>CRS: EPSG:4326 / UTM 43N</span>
              <span aria-hidden="true">·</span>
              <span>
                {hoveredRisk.cell.lat.toFixed(4)}°N, {hoveredRisk.cell.lon.toFixed(4)}°E
              </span>
            </div>
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => setZoomLevel((z) => Math.max(1, Number((z - 0.15).toFixed(2))))}
                aria-label="Zoom out spatial grid"
                className="p-1.5 text-slate-300 hover:text-white bg-slate-800 hover:bg-slate-700 rounded cursor-pointer"
              >
                <ZoomOut className="w-3.5 h-3.5" />
              </button>
              <span className="text-xs font-mono px-1.5 text-slate-300 tabular-nums">
                {Math.round(zoomLevel * 100)}%
              </span>
              <button
                type="button"
                onClick={() => setZoomLevel((z) => Math.min(1.45, Number((z + 0.15).toFixed(2))))}
                aria-label="Zoom in spatial grid"
                className="p-1.5 text-slate-300 hover:text-white bg-slate-800 hover:bg-slate-700 rounded cursor-pointer"
              >
                <ZoomIn className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                onClick={() => setZoomLevel(1)}
                aria-label="Reset map zoom"
                className="p-1.5 text-slate-300 hover:text-white bg-slate-800 hover:bg-slate-700 rounded cursor-pointer"
              >
                <Maximize2 className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>

          {/* Interactive SVG Spatial Grid Viewport */}
          <div className="relative p-4 bg-slate-900 overflow-x-auto">
            <svg
              viewBox="0 0 680 510"
              className="w-full h-auto select-none cursor-crosshair"
              style={{
                transform: `scale(${zoomLevel})`,
                transformOrigin: 'center center',
                transition: 'transform 150ms cubic-bezier(0.16, 1, 0.3, 1)',
              }}
              role="img"
              aria-label="Interactive 1 km by 1 km PostGIS Spatial Digital Twin Grid of Panchganga River Basin"
            >
              <defs>
                <pattern
                  id="sarSpecklePattern"
                  width="8"
                  height="8"
                  patternUnits="userSpaceOnUse"
                >
                  <rect width="2" height="2" x="1" y="1" fill="rgba(255,255,255,0.16)" />
                  <rect width="1.5" height="1.5" x="5" y="4" fill="rgba(56,189,248,0.25)" />
                </pattern>
              </defs>

              {/* Coordinate Axis Header Labels (Columns 1-8) */}
              {[1, 2, 3, 4, 5, 6, 7, 8].map((colNum, idx) => (
                <text
                  key={`col-lbl-${colNum}`}
                  x={52 + idx * 76 + 37}
                  y={20}
                  textAnchor="middle"
                  className="fill-slate-400 text-[11px] font-mono"
                >
                  {`74.${195 + idx * 9}°E`}
                </text>
              ))}

              {/* Coordinate Axis Row Labels (Rows A-F) */}
              {['A', 'B', 'C', 'D', 'E', 'F'].map((rowLetter, rIdx) => (
                <text
                  key={`row-lbl-${rowLetter}`}
                  x={24}
                  y={32 + rIdx * 74 + 40}
                  textAnchor="middle"
                  className="fill-slate-400 text-[11px] font-mono"
                >
                  {rowLetter}
                </text>
              ))}

              {/* Background Topographic Contour Lines (NASA SRTM 30m DEM) */}
              <path
                d="M 48 95 Q 240 115, 420 98 T 655 125"
                fill="none"
                stroke="#334155"
                strokeWidth="1"
                strokeDasharray="4 4"
              />
              <path
                d="M 48 415 Q 260 390, 450 420 T 655 400"
                fill="none"
                stroke="#334155"
                strokeWidth="1"
                strokeDasharray="4 4"
              />

              {/* 48 1km x 1km PostGIS Spatial Grid Polygons */}
              {gridRisks.map((risk) => {
                const { cell } = risk;
                const x = 50 + cell.col * 76;
                const y = 32 + cell.row * 74;
                const isSelected = cell.id === selectedGridId;
                const isVisible = matchesFilter(risk);
                const fillColor = getCellFillColor(risk);
                const cellClaims = claims.filter((c) => c.gridId === cell.id);

                return (
                  <g
                    key={cell.id}
                    onClick={() => onSelectGrid(cell.id)}
                    onMouseEnter={() => setHoveredCellId(cell.id)}
                    onMouseLeave={() => setHoveredCellId(null)}
                    className="cursor-pointer"
                    style={{ opacity: isVisible ? 1 : 0.22 }}
                  >
                    <rect
                      x={x}
                      y={y}
                      width={72}
                      height={70}
                      rx={4}
                      fill={fillColor}
                      fillOpacity={isSelected ? 0.92 : 0.74}
                      stroke={isSelected ? '#ffffff' : '#0f172a'}
                      strokeWidth={isSelected ? 2.5 : 1}
                    />

                    {/* Sentinel-1 SAR radar texture overlay on flooded cells */}
                    {risk.sarWaterDetected && (
                      <rect
                        x={x}
                        y={y}
                        width={72}
                        height={70}
                        rx={4}
                        fill="url(#sarSpecklePattern)"
                        pointerEvents="none"
                      />
                    )}

                    {/* Cell ID Label */}
                    <text
                      x={x + 6}
                      y={y + 15}
                      className="fill-white/90 text-[10px] font-mono font-semibold"
                    >
                      {cell.id.replace('CELL-', '')}
                    </text>

                    {/* Primary Cell Telemetry Metric */}
                    <text
                      x={x + 36}
                      y={y + 41}
                      textAnchor="middle"
                      className="fill-white text-[13px] font-mono font-bold"
                    >
                      {getCellMetricLabel(risk)}
                    </text>

                    {/* Elevation / TWI Footer inside cell */}
                    <text
                      x={x + 36}
                      y={y + 59}
                      textAnchor="middle"
                      className="fill-white/80 text-[8.5px] font-mono"
                    >
                      {`${cell.elevationM}m · TWI ${Math.round(cell.twi)}`}
                    </text>

                    {/* Claim Evidence Pin Indicator if a claim exists in this grid cell */}
                    {cellClaims.map((clm, cIdx) => {
                      const pinColor =
                        clm.decision === 'AUTO_VERIFIED'
                          ? '#10b981'
                          : clm.decision === 'MANUAL_REVIEW'
                          ? '#f59e0b'
                          : '#f43f5e';
                      const symbol =
                        clm.decision === 'AUTO_VERIFIED'
                          ? '✓'
                          : clm.decision === 'MANUAL_REVIEW'
                          ? '!'
                          : '✕';
                      return (
                        <g
                          key={clm.id}
                          transform={`translate(${x + 58 - cIdx * 16}, ${y + 13})`}
                        >
                          <circle
                            r={8}
                            fill={pinColor}
                            stroke="#0f172a"
                            strokeWidth={1.5}
                          />
                          <text
                            y={3.5}
                            textAnchor="middle"
                            className="fill-slate-950 text-[10px] font-mono font-bold"
                          >
                            {symbol}
                          </text>
                        </g>
                      );
                    })}
                  </g>
                );
              })}

              {/* Panchganga - Krishna River Channel Vector Overlay */}
              <path
                d="M 46 218 C 165 202, 245 234, 355 224 C 460 214, 520 258, 658 274"
                fill="none"
                stroke="#38bdf8"
                strokeWidth="7"
                strokeLinecap="round"
                strokeOpacity="0.55"
                pointerEvents="none"
              />
              <path
                d="M 46 218 C 165 202, 245 234, 355 224 C 460 214, 520 258, 658 274"
                fill="none"
                stroke="#bae6fd"
                strokeWidth="2"
                strokeDasharray="6 4"
                strokeLinecap="round"
                pointerEvents="none"
              />
            </svg>

            {/* Quick Grid Selector Buttons for Accessibility & Instant Inspection */}
            <div className="mt-3 pt-3 border-t border-slate-800 flex flex-wrap items-center justify-between gap-2">
              <div className="text-xs text-slate-400 font-mono">
                Quick Jump Ward:
              </div>
              <div className="flex flex-wrap items-center gap-1.5">
                {[
                  { id: 'CELL-C4', label: 'CELL-C4 (Panchganga Flood Core)' },
                  { id: 'CELL-B5', label: 'CELL-B5 (Toph Leaf Blight)' },
                  { id: 'CELL-A3', label: 'CELL-A3 (Kotoli Spoof Test)' },
                  { id: 'CELL-D6', label: 'CELL-D6 (Rendal Storm Lodging)' },
                ].map((quick) => (
                  <button
                    key={quick.id}
                    type="button"
                    onClick={() => onSelectGrid(quick.id)}
                    className={`px-2.5 py-1 text-xs font-mono rounded transition-colors cursor-pointer whitespace-nowrap ${
                      selectedGridId === quick.id
                        ? 'bg-sky-500 text-slate-950 font-semibold'
                        : 'bg-slate-800 text-slate-300 hover:bg-slate-700'
                    }`}
                  >
                    {quick.label}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Map Legend Bar */}
          <div className="px-4 py-3 bg-slate-950 border-t border-slate-800 flex flex-wrap items-center justify-between gap-3 text-xs text-slate-300">
            <div className="flex items-center gap-3 font-mono">
              {overlayMode === 'flood' && (
                <>
                  <span>● Critical ≥78% (Red)</span>
                  <span>·</span>
                  <span>High 58–77% (Orange)</span>
                  <span>·</span>
                  <span>Mod 36–57% (Amber)</span>
                  <span>·</span>
                  <span>Low &lt;36% (Blue)</span>
                </>
              )}
              {overlayMode === 'heat' && (
                <>
                  <span>● Extreme WBGT ≥32°C</span>
                  <span>·</span>
                  <span>High Caution 29–31.9°C</span>
                  <span>·</span>
                  <span>Safe &lt;26.5°C</span>
                </>
              )}
              {overlayMode === 'sar' && (
                <>
                  <span>● Standing Water ΔVV ≤ -4.5 dB</span>
                  <span>·</span>
                  <span>Moist Soil -2.5 to -4.4 dB</span>
                  <span>·</span>
                  <span>Dry Baseline</span>
                </>
              )}
              {overlayMode === 'ndvi' && (
                <>
                  <span>● Severe Loss ΔNDVI ≥35%</span>
                  <span>·</span>
                  <span>Moderate Stress 22–34%</span>
                  <span>·</span>
                  <span>Healthy Canopy</span>
                </>
              )}
            </div>
            <div className="font-mono text-[11px] text-slate-400">
              Claim Pins: ✓ Auto-Verified · ! Manual Review · ✕ Flagged Spoof
            </div>
          </div>
        </section>

        {/* Column 3 (4 cols): Selected Grid Telemetry, XGBoost SHAP Waterfall & Outdoor Worker Guidance */}
        <aside className="lg:col-span-4 bg-white border border-slate-200 rounded-lg p-5 space-y-5">
          {/* Selected Grid Header */}
          <div className="border-b border-slate-200 pb-4">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-mono text-slate-500 whitespace-nowrap truncate">
                {selectedRisk.cell.id} · {selectedRisk.cell.taluka} (1 km²)
              </span>
              <span
                className={`text-xs font-mono font-semibold whitespace-nowrap shrink-0 ${
                  selectedRisk.floodRiskLevel === 'CRITICAL'
                    ? 'text-rose-700'
                    : selectedRisk.floodRiskLevel === 'HIGH'
                    ? 'text-amber-700'
                    : 'text-emerald-700'
                }`}
              >
                {selectedRisk.floodRiskLevel === 'CRITICAL'
                  ? '✖ CRITICAL FLOOD RISK'
                  : selectedRisk.floodRiskLevel === 'HIGH'
                  ? '▲ HIGH FLOOD RISK'
                  : '● MODERATE / NOMINAL'}
              </span>
            </div>
            <h2 className="text-lg font-semibold text-slate-900 mt-1">
              {selectedRisk.cell.wardName}
            </h2>
            <div className="mt-1 text-xs text-slate-500 font-mono">
              Centroid: {selectedRisk.cell.lat.toFixed(4)}°N, {selectedRisk.cell.lon.toFixed(4)}°E · Crop: {selectedRisk.cell.primaryCrop}
            </div>
          </div>

          {/* Static Terrain (SRTM 30m DEM) + Dynamic Telemetry Grid */}
          <div className="grid grid-cols-2 gap-3 text-xs">
            <div className="p-2.5 bg-slate-50 border border-slate-200/80 rounded">
              <div className="text-slate-500">SRTM 30m Elevation & Slope</div>
              <div className="font-mono font-semibold text-slate-900 mt-0.5 tabular-nums">
                {selectedRisk.cell.elevationM} m ASL · {selectedRisk.cell.slopeDeg}°
              </div>
            </div>
            <div className="p-2.5 bg-slate-50 border border-slate-200/80 rounded">
              <div className="text-slate-500">Topographic Wetness (TWI)</div>
              <div className="font-mono font-semibold text-slate-900 mt-0.5 tabular-nums">
                {selectedRisk.cell.twi.toFixed(1)} · River {selectedRisk.cell.distanceToRiverM} m
              </div>
            </div>
            <div className="p-2.5 bg-slate-50 border border-slate-200/80 rounded">
              <div className="text-slate-500">Sentinel-1 SAR Backscatter</div>
              <div className="font-mono font-semibold text-slate-900 mt-0.5 tabular-nums">
                {selectedRisk.cell.sarPostFloodDb} dB (Δ {selectedRisk.sarDeltaDb} dB)
              </div>
            </div>
            <div className="p-2.5 bg-slate-50 border border-slate-200/80 rounded">
              <div className="text-slate-500">Sentinel-2 NDVI Drop</div>
              <div className="font-mono font-semibold text-slate-900 mt-0.5 tabular-nums">
                {selectedRisk.cell.ndviBaseline} → {selectedRisk.cell.ndviCurrent} (-{selectedRisk.ndviDropPct}%)
              </div>
            </div>
          </div>

          {/* XGBoost SHAP Explainability Waterfall */}
          <div className="border-t border-slate-200 pt-4">
            <div className="flex items-center justify-between">
              <h3 className="text-xs font-semibold text-slate-900">
                XGBoost Flood Risk & SHAP Attribution
              </h3>
              <span className="text-sm font-mono font-bold text-slate-900 tabular-nums">
                {selectedRisk.floodRiskScore}% Susceptibility
              </span>
            </div>
            <p className="text-xs text-slate-500 mt-0.5">
              Additive SHAP values explaining why {selectedRisk.cell.id} is scored at{' '}
              {selectedRisk.floodRiskScore}% from a 22% district prior:
            </p>

            <div className="mt-3 space-y-2.5">
              {selectedRisk.shapContributions.map((item) => {
                const isPositive = item.shapDelta >= 0;
                const widthPct = Math.min(100, Math.max(8, Math.round(Math.abs(item.shapDelta) * 240)));
                return (
                  <div key={item.feature} className="text-xs">
                    <div className="flex items-center justify-between font-mono">
                      <span className="text-slate-700 font-sans font-medium">
                        {item.feature}{' '}
                        <span className="text-slate-400 font-mono">({item.valueLabel})</span>
                      </span>
                      <span
                        className={`font-semibold tabular-nums ${
                          isPositive ? 'text-rose-700' : 'text-emerald-700'
                        }`}
                      >
                        {isPositive ? `+${(item.shapDelta * 100).toFixed(0)}%` : `${(item.shapDelta * 100).toFixed(0)}%`}
                      </span>
                    </div>
                    <div className="mt-1 h-2 bg-slate-100 rounded-sm overflow-hidden flex">
                      <div
                        className={`h-full ${
                          isPositive ? 'bg-rose-600' : 'bg-emerald-600'
                        }`}
                        style={{ width: `${widthPct}%` }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Outdoor & Gig Worker Heat-Stress Advisory Card */}
          <div className="border-t border-slate-200 pt-4">
            <div className="flex items-center justify-between">
              <h3 className="text-xs font-semibold text-slate-900 flex items-center gap-1.5">
                <Sun className="w-3.5 h-3.5 text-amber-600" />
                <span>Outdoor Worker Heat-Stress Guidance</span>
              </h3>
              <span className="text-xs font-mono font-semibold text-slate-900 tabular-nums">
                WBGT {selectedRisk.wbgtC}°C · HI {selectedRisk.heatIndexC}°C
              </span>
            </div>
            <div className="mt-2 p-3 bg-slate-50 border border-slate-200 rounded text-xs space-y-1.5">
              <div>
                <span className="font-semibold text-slate-700">Safe Working Hours: </span>
                <span className="font-mono text-slate-900">{selectedRisk.safeWorkWindow}</span>
              </div>
              <div>
                <span className="font-semibold text-slate-700">Work / Rest Protocol: </span>
                <span className="text-slate-600">{selectedRisk.restRatioRecommendation}</span>
              </div>
              <div className="text-slate-500">
                Covers {selectedRisk.cell.registeredFarmers} farmers & {selectedRisk.cell.outdoorWorkers} outdoor/gig workers in {selectedRisk.cell.id}.
              </div>
            </div>
          </div>

          {/* Active Claims in Selected Grid or Alert Broadcast CTA */}
          <div className="border-t border-slate-200 pt-4 flex flex-col gap-2">
            {claims
              .filter((c) => c.gridId === selectedRisk.cell.id)
              .map((clm) => (
                <div
                  key={clm.id}
                  className="p-3 bg-slate-50 border border-slate-200 rounded flex items-center justify-between gap-3"
                >
                  <div className="min-w-0">
                    <div className="text-xs font-semibold text-slate-900 truncate">
                      {clm.id} · {clm.claimantName}
                    </div>
                    <div className="text-[11px] font-mono text-slate-600 mt-0.5">
                      Trust Score: {clm.trustScore}/100 · {clm.decision.replace('_', ' ')}
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => onInspectClaim(clm.id)}
                    className="px-2.5 py-1.5 text-xs font-medium text-white bg-slate-900 hover:bg-slate-800 rounded cursor-pointer whitespace-nowrap shrink-0"
                  >
                    Inspect 4-Gate Audit
                  </button>
                </div>
              ))}

            <button
              type="button"
              onClick={() => onBroadcastDangerZoneAlerts(selectedRisk.cell.id)}
              className="w-full flex items-center justify-center gap-2 px-4 py-2.5 text-xs font-semibold text-white bg-sky-700 hover:bg-sky-800 rounded-md transition-colors cursor-pointer whitespace-nowrap"
            >
              <Send className="w-3.5 h-3.5" />
              <span>
                Dispatch Ward Alert to {selectedRisk.cell.id} ({selectedRisk.cell.registeredFarmers + selectedRisk.cell.outdoorWorkers} Recipients)
              </span>
            </button>
          </div>
        </aside>
      </div>
    </div>
  );
};

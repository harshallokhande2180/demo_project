import test from 'node:test';
import assert from 'node:assert/strict';
import {
  calculateGpsDistanceMeters,
  calculateHeatStressMetrics,
  calculateSolarElevationDeg,
  computeGridCellRisk,
  computePHashHammingDistance,
  evaluateMultiGateVerification,
} from './geoPhysicsEngine';
import { GridCell } from '../types/satverify';

const sampleFloodCell: GridCell = {
  id: 'CELL-C4',
  row: 2,
  col: 3,
  wardName: 'Panchganga Lowland Ward 14',
  taluka: 'Karveer',
  lat: 16.705,
  lon: 74.243,
  elevationM: 532,
  slopeDeg: 0.8,
  twi: 14.8,
  distanceToRiverM: 180,
  primaryCrop: 'Paddy (Rice)',
  registeredFarmers: 142,
  outdoorWorkers: 86,
  baseRainfall72hMm: 194,
  soilMoisturePct: 91,
  sarPreFloodDb: -11.4,
  sarPostFloodDb: -19.6,
  ndviBaseline: 0.76,
  ndviCurrent: 0.34,
};

test('pHash Hamming distance detects identical and near-duplicate recycled photos', () => {
  assert.equal(computePHashHammingDistance('a9f4c21088e3b701', 'a9f4c21088e3b701'), 0);
  // Single bit flip in last nibble (1 vs 0)
  assert.equal(computePHashHammingDistance('a9f4c21088e3b701', 'a9f4c21088e3b700'), 1);
  // Completely distinct image hash has large Hamming distance (>15)
  const distDistinct = computePHashHammingDistance('a9f4c21088e3b701', '560b3def771c48fe');
  assert.ok(distDistinct > 20);
});

test('Astral solar elevation distinguishes midday sun from pitch-dark midnight at Indian farm coordinates', () => {
  // 07:00 UTC is 12:30 IST (Solar midday in Kolhapur, India: lat 16.7, lon 74.24)
  const midday = calculateSolarElevationDeg(16.705, 74.243, '2026-08-14T07:00:00Z');
  assert.equal(midday.daylightState, 'DAYLIGHT');
  assert.ok(midday.elevationDeg > 50, `Expected high sun elevation, got ${midday.elevationDeg}`);

  // 20:00 UTC is 01:30 IST (Middle of the night)
  const midnight = calculateSolarElevationDeg(16.705, 74.243, '2026-08-14T20:00:00Z');
  assert.equal(midnight.daylightState, 'NIGHTTIME_DARK');
  assert.ok(midnight.elevationDeg < -20, `Expected negative sun elevation, got ${midnight.elevationDeg}`);
});

test('Layer 1 XGBoost flood risk and SHAP contributions identify critical floodplain cells', () => {
  const risk = computeGridCellRisk(sampleFloodCell, 1.0, 35.0, 78);
  assert.equal(risk.floodRiskLevel, 'CRITICAL');
  assert.ok(risk.floodRiskScore >= 80);
  assert.equal(risk.sarWaterDetected, true);
  assert.equal(risk.cropStressConfirmed, true);
  assert.equal(risk.shapContributions.length, 5);
});

test('Layer 1 WBGT Heat-Stress calculator flags extreme outdoor worker danger under high heat and humidity', () => {
  const extreme = calculateHeatStressMetrics(38.5, 82);
  assert.equal(extreme.heatStressLevel, 'EXTREME_DANGER');
  assert.ok(extreme.wbgtC >= 32.0);

  const safe = calculateHeatStressMetrics(25.0, 45);
  assert.equal(safe.heatStressLevel, 'SAFE');
  assert.ok(safe.wbgtC < 26.5);
});

test('Layer 3 Multi-Gate Verification auto-verifies authentic satellite-backed flood claim and flags spoofed claims', () => {
  const gridRisk = computeGridCellRisk(sampleFloodCell, 1.0, 33.0, 76);

  // 1. Authentic flood submission
  const genuineResult = evaluateMultiGateVerification({
    gridRisk,
    claimedHazard: 'Flash Flood Inundation',
    visionConfidencePct: 94,
    exifCameraModel: 'Xiaomi Redmi Note 13 Pro',
    exifTimestampIso: '2026-08-14T08:15:00Z', // 13:45 IST Daylight
    exifGpsLat: 16.7055,
    exifGpsLon: 74.2434,
    pHashHex: 'f39a81c472e019b5',
    historicalPHashes: ['1029384756abcdef'],
    screenRecaptureArtifactScore: 0.06,
    imageBrightnessLuma: 148,
  });

  assert.equal(genuineResult.decision, 'AUTO_VERIFIED');
  assert.ok(genuineResult.trustScore >= 85);
  assert.equal(genuineResult.gate1Forensics.status, 'PASS');
  assert.equal(genuineResult.gate2WeatherPhysics.status, 'PASS');
  assert.equal(genuineResult.gate3Satellite.status, 'PASS');

  // 2. Spoofed claim (recycled pHash + screen-of-screen recapture + midnight timestamp)
  const spoofedResult = evaluateMultiGateVerification({
    gridRisk,
    claimedHazard: 'Flash Flood Inundation',
    visionConfidencePct: 78,
    exifCameraModel: 'EXIF Stripped / Unknown',
    exifTimestampIso: '2026-08-14T20:15:00Z', // 01:45 AM IST Nighttime
    exifGpsLat: 16.735,
    exifGpsLon: 74.285,
    pHashHex: '1029384756abcdee', // 1 bit difference from existing historical pHash
    historicalPHashes: ['1029384756abcdef'],
    screenRecaptureArtifactScore: 0.84,
    imageBrightnessLuma: 162,
  });

  assert.equal(spoofedResult.decision, 'FLAGGED_REJECTED');
  assert.ok(spoofedResult.trustScore < 35);
  assert.equal(spoofedResult.gate1Forensics.isDuplicateRecycled, true);
  assert.equal(spoofedResult.gate2WeatherPhysics.solarPhysicsConsistent, false);
});

test('Haversine GPS distance calculation returns accurate distance in meters', () => {
  const distZero = calculateGpsDistanceMeters(16.705, 74.243, 16.705, 74.243);
  assert.equal(distZero, 0);
  const distOneKm = calculateGpsDistanceMeters(16.705, 74.243, 16.714, 74.243);
  assert.ok(distOneKm >= 950 && distOneKm <= 1050);
});

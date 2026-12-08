import React, { useState } from 'react';
import {
  ComputedGridRisk,
  DispatchedAlert,
  StakeholderRecipient,
} from '../types/satverify';
import {
  Bell,
  Database,
  MessageSquare,
  Radio,
  Send,
  Volume2,
  VolumeX,
} from 'lucide-react';

interface AlertDispatcherViewProps {
  gridRisks: ComputedGridRisk[];
  stakeholders: StakeholderRecipient[];
  dispatchedAlerts: DispatchedAlert[];
  onDispatchNewAlert: (alert: DispatchedAlert) => void;
}

export const AlertDispatcherView: React.FC<AlertDispatcherViewProps> = ({
  gridRisks,
  stakeholders,
  dispatchedAlerts,
  onDispatchNewAlert,
}) => {
  const [targetGridId, setTargetGridId] = useState<string>('CELL-C4');
  const [hazardType, setHazardType] =
    useState<DispatchedAlert['hazardType']>('FLOOD_WARNING');
  const [language, setLanguage] =
    useState<DispatchedAlert['language']>('Marathi');
  const [spatialOperator, setSpatialOperator] = useState<'ST_Within' | 'ST_DWithin'>('ST_Within');
  const [radiusMeters, setRadiusMeters] = useState<number>(1000);
  const [speakingAlertId, setSpeakingAlertId] = useState<string | null>(null);

  const selectedRisk =
    gridRisks.find((g) => g.cell.id === targetGridId) || gridRisks[0];

  const generatedSqlQuery =
    spatialOperator === 'ST_Within'
      ? `SELECT s.id, s.name, s.role, s.channel, s.lang FROM stakeholders s JOIN postgis_grid_cells g ON ST_Within(s.geom, g.geom) WHERE g.cell_id = '${selectedRisk.cell.id}' AND g.flood_score >= ${selectedRisk.floodRiskScore};`
      : `SELECT s.id, s.name, s.role, s.channel, s.lang FROM stakeholders s WHERE ST_DWithin(s.geom::geography, ST_SetSRID(ST_MakePoint(${selectedRisk.cell.lon}, ${selectedRisk.cell.lat}), 4326)::geography, ${radiusMeters});`;

  function buildMultilingualMessage(
    risk: ComputedGridRisk,
    hType: DispatchedAlert['hazardType'],
    lang: DispatchedAlert['language']
  ): { text: string; voiceScript: string } {
    if (hType === 'FLOOD_WARNING') {
      if (lang === 'Marathi') {
        return {
          text: `सतर्कता (${risk.cell.id} · ${risk.cell.wardName}): XGBoost पूर जोखीम ${risk.floodRiskScore}% आणि मागील ७२ तासांत ${risk.effectiveRainfall72hMm} मिमी पाऊस नोंदवला गेला आहे. नदीकाठच्या सखल भागातील शेतकऱ्यांनी पंप व पशुधन तातडीने सुरक्षित स्थळी हलवावे.`,
          voiceScript: `Emergency flood alert for ${risk.cell.wardName}, Grid ${risk.cell.id}. Flood susceptibility has reached ${risk.floodRiskScore} percent after ${risk.effectiveRainfall72hMm} millimeters of rainfall. Evacuate low-lying river parcels immediately.`,
        };
      }
      if (lang === 'Hindi') {
        return {
          text: `बाढ़ चेतावनी (${risk.cell.id} · ${risk.cell.wardName}): पिछले 72 घंटों में ${risk.effectiveRainfall72hMm} मिमी वर्षा एवं Sentinel-1 SAR जलभराव पुष्टि के कारण बाढ़ जोखिम ${risk.floodRiskScore}% है। निचले खेतों से कृषि उपकरण सुरक्षित स्थान पर ले जाएं।`,
          voiceScript: `Flood warning for ${risk.cell.wardName}, Grid ${risk.cell.id}. Flood risk is at ${risk.floodRiskScore} percent with ${risk.effectiveRainfall72hMm} millimeters of 72 hour rainfall. Please move farm equipment and livestock to elevated ground.`,
        };
      }
      return {
        text: `FLOOD ALERT (${risk.cell.id} · ${risk.cell.wardName}): XGBoost flood risk is ${risk.floodRiskScore}% with ${risk.effectiveRainfall72hMm} mm 72h rainfall and Sentinel-1 SAR backscatter drop (${risk.sarDeltaDb} dB). Secure pumps, grain stock, and livestock immediately.`,
        voiceScript: `Flood alert for ${risk.cell.wardName}, Grid ${risk.cell.id}. XGBoost flood risk is ${risk.floodRiskScore} percent with ${risk.effectiveRainfall72hMm} millimeters of rainfall. Secure pumps and livestock immediately.`,
      };
    }

    if (hType === 'HEAT_STRESS_WBGT') {
      if (lang === 'Marathi') {
        return {
          text: `उष्णता निर्देशांक इशारा (${risk.cell.id} · ${risk.cell.wardName}): WBGT निर्देशांक ${risk.wbgtC}°C वर पोहोचला आहे. शेतमजूर आणि डिलिव्हरी कर्मचाऱ्यांनी सुरक्षित कामाच्या वेळा (${risk.safeWorkWindow}) पाळाव्यात.`,
          voiceScript: `Heat stress advisory for outdoor workers in ${risk.cell.wardName}. Wet Bulb Globe Temperature is ${risk.wbgtC} degrees Celsius. Follow safe work hours: ${risk.safeWorkWindow}.`,
        };
      }
      if (lang === 'Hindi') {
        return {
          text: `हीट-स्ट्रेस अलर्ट (${risk.cell.id} · ${risk.cell.wardName}): WBGT ताप सूचकांक ${risk.wbgtC}°C है। बाहरी श्रमिक एवं डिलीवरी राइडर्स सुरक्षित कार्य समय (${risk.safeWorkWindow}) का पालन करें।`,
          voiceScript: `Heat stress warning for outdoor workers in ${risk.cell.wardName}. WBGT is ${risk.wbgtC} degrees Celsius. Recommended safe working window is ${risk.safeWorkWindow}.`,
        };
      }
      return {
        text: `HEAT-STRESS WBGT ALERT (${risk.cell.id} · ${risk.cell.wardName}): WBGT is ${risk.wbgtC}°C (Heat Index ${risk.heatIndexC}°C). Safe working hours: ${risk.safeWorkWindow}. Protocol: ${risk.restRatioRecommendation}.`,
        voiceScript: `Heat stress advisory for ${risk.cell.wardName}. Wet Bulb Globe Temperature is ${risk.wbgtC} degrees Celsius. Safe work window is ${risk.safeWorkWindow}.`,
      };
    }

    return {
      text: `SATELLITE CLAIM VERIFICATION (${risk.cell.id} · ${risk.cell.wardName}): Sentinel-1 SAR (${risk.sarDeltaDb} dB) & Sentinel-2 NDVI (-${risk.ndviDropPct}%) pass completed. Auto-verified crop relief payouts are queued for DBT settlement.`,
      voiceScript: `Satellite verification update for ${risk.cell.wardName}. Sentinel-1 radar and Sentinel-2 NDVI passes have confirmed crop damage for fast-track relief payout.`,
    };
  }

  const previewMsg = buildMultilingualMessage(selectedRisk, hazardType, language);

  function handleDispatch(e: React.FormEvent) {
    e.preventDefault();
    const recipientCount =
      selectedRisk.cell.registeredFarmers + selectedRisk.cell.outdoorWorkers;

    const newAlert: DispatchedAlert = {
      id: `ALT-${Math.floor(9050 + Math.random() * 900)}`,
      timestampIso: new Date().toISOString(),
      gridId: selectedRisk.cell.id,
      wardName: selectedRisk.cell.wardName,
      spatialQuery: generatedSqlQuery,
      hazardType,
      severity:
        selectedRisk.floodRiskLevel === 'CRITICAL' ||
        selectedRisk.heatStressLevel === 'EXTREME_DANGER'
          ? 'CRITICAL'
          : 'HIGH',
      recipientCount,
      language,
      messageText: previewMsg.text,
      voiceAdvisoryScript: previewMsg.voiceScript,
    };

    onDispatchNewAlert(newAlert);
  }

  function handlePlayVoiceAdvisory(alertItem: DispatchedAlert) {
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) {
      return;
    }
    if (speakingAlertId === alertItem.id) {
      window.speechSynthesis.cancel();
      setSpeakingAlertId(null);
      return;
    }
    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(alertItem.voiceAdvisoryScript);
    utterance.rate = 0.96;
    utterance.onend = () => setSpeakingAlertId(null);
    utterance.onerror = () => setSpeakingAlertId(null);
    setSpeakingAlertId(alertItem.id);
    window.speechSynthesis.speak(utterance);
  }

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
      {/* Left Column (5 cols): Concurrent Go Worker & PostGIS Spatial Alert Broadcaster */}
      <section className="lg:col-span-5 bg-white border border-slate-200 rounded-lg p-6 space-y-5">
        <div className="border-b border-slate-200 pb-4">
          <h2 className="text-lg font-bold text-slate-900">
            Layer 4 PostGIS Spatial Alert Dispatcher
          </h2>
          <p className="text-xs text-slate-600 mt-1">
            Execute spatial containment queries (<code className="font-mono">ST_Within</code> /{' '}
            <code className="font-mono">ST_DWithin</code>) to push hyper-local WhatsApp & Telegram
            text and voice advisories to farmers and outdoor gig workers.
          </p>
        </div>

        <form onSubmit={handleDispatch} className="space-y-4">
          <div>
            <label
              htmlFor="alert-grid-select"
              className="block text-xs font-semibold text-slate-800 mb-1"
            >
              Target 1 km × 1 km PostGIS Polygon
            </label>
            <select
              id="alert-grid-select"
              value={targetGridId}
              onChange={(e) => setTargetGridId(e.target.value)}
              className="w-full px-3 py-2 text-xs font-mono bg-white border border-slate-300 rounded-md focus:outline-none focus:border-sky-600"
            >
              {gridRisks.map((g) => (
                <option key={g.cell.id} value={g.cell.id}>
                  {g.cell.id} · {g.cell.wardName} (Flood {g.floodRiskScore}% · WBGT {g.wbgtC}°C)
                </option>
              ))}
            </select>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label
                htmlFor="spatial-op-select"
                className="block text-xs font-semibold text-slate-800 mb-1"
              >
                PostGIS Spatial Predicate
              </label>
              <select
                id="spatial-op-select"
                value={spatialOperator}
                onChange={(e) =>
                  setSpatialOperator(e.target.value as 'ST_Within' | 'ST_DWithin')
                }
                className="w-full px-3 py-2 text-xs font-mono bg-white border border-slate-300 rounded-md"
              >
                <option value="ST_Within">ST_Within (Grid Polygon)</option>
                <option value="ST_DWithin">ST_DWithin (Radius Buffer)</option>
              </select>
            </div>

            <div>
              <label
                htmlFor="hazard-type-select"
                className="block text-xs font-semibold text-slate-800 mb-1"
              >
                Advisory Classification
              </label>
              <select
                id="hazard-type-select"
                value={hazardType}
                onChange={(e) =>
                  setHazardType(e.target.value as DispatchedAlert['hazardType'])
                }
                className="w-full px-3 py-2 text-xs bg-white border border-slate-300 rounded-md"
              >
                <option value="FLOOD_WARNING">Flash Flood Early Warning</option>
                <option value="HEAT_STRESS_WBGT">Outdoor Worker Heat-Stress (WBGT)</option>
                <option value="SATELLITE_CLAIM_UPDATE">Satellite Claim Verification</option>
              </select>
            </div>
          </div>

          {spatialOperator === 'ST_DWithin' && (
            <div>
              <div className="flex justify-between text-xs">
                <label htmlFor="buffer-radius" className="font-medium text-slate-700">
                  Geofence Buffer Radius (meters)
                </label>
                <span className="font-mono font-semibold text-slate-900">
                  {radiusMeters} m
                </span>
              </div>
              <input
                id="buffer-radius"
                type="range"
                min={500}
                max={3000}
                step={250}
                value={radiusMeters}
                onChange={(e) => setRadiusMeters(parseInt(e.target.value, 10))}
                className="w-full mt-1 accent-sky-700"
              />
            </div>
          )}

          <div>
            <span className="block text-xs font-semibold text-slate-800 mb-1.5">
              Advisory Language & Voice TTS Locale
            </span>
            <div className="grid grid-cols-3 gap-1.5 p-1 bg-slate-100 rounded-lg">
              {(['Marathi', 'Hindi', 'English'] as const).map((lang) => (
                <button
                  key={lang}
                  type="button"
                  onClick={() => setLanguage(lang)}
                  className={`py-1.5 text-xs font-medium rounded-md transition-colors cursor-pointer ${
                    language === lang
                      ? 'bg-white text-slate-900 shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {lang}
                </button>
              ))}
            </div>
          </div>

          {/* Live PostGIS Query Readout */}
          <div className="p-3 bg-slate-900 text-slate-200 rounded-md font-mono text-[11px] space-y-1">
            <div className="text-sky-400 font-semibold flex items-center justify-between">
              <span>PostGIS Spatial Query Plan</span>
              <span>
                Matches: {selectedRisk.cell.registeredFarmers + selectedRisk.cell.outdoorWorkers}
              </span>
            </div>
            <div className="break-all text-slate-300 leading-relaxed">
              {generatedSqlQuery}
            </div>
          </div>

          {/* Message Preview */}
          <div className="p-3.5 bg-slate-50 border border-slate-200 rounded-md space-y-1.5">
            <div className="text-xs font-semibold text-slate-800">
              WhatsApp / Telegram Payload Preview ({language})
            </div>
            <p className="text-xs text-slate-700 leading-relaxed">{previewMsg.text}</p>
          </div>

          <button
            type="submit"
            className="w-full flex items-center justify-center gap-2 px-4 py-2.5 text-xs font-semibold text-white bg-sky-700 hover:bg-sky-800 rounded-md transition-colors cursor-pointer"
          >
            <Send className="w-3.5 h-3.5" />
            <span>
              Broadcast Alert to {selectedRisk.cell.registeredFarmers + selectedRisk.cell.outdoorWorkers}{' '}
              Stakeholders in {selectedRisk.cell.id}
            </span>
          </button>
        </form>
      </section>

      {/* Right Column (7 cols): Live Dispatched Alert Feed + Registered Stakeholder Spatial Table */}
      <div className="lg:col-span-7 space-y-6">
        {/* Dispatched Alert Log */}
        <section className="bg-white border border-slate-200 rounded-lg p-6 space-y-4">
          <div className="flex items-center justify-between border-b border-slate-200 pb-3">
            <h3 className="text-sm font-semibold text-slate-900">
              Dispatched Multilingual Advisories ({dispatchedAlerts.length})
            </h3>
            <span className="text-xs font-mono text-slate-500">
              Telegram Bot API & Twilio WhatsApp Sandbox + gTTS Voice
            </span>
          </div>

          <div className="divide-y divide-slate-200">
            {dispatchedAlerts.map((alt) => (
              <div key={alt.id} className="py-4 first:pt-0 last:pb-0 space-y-2">
                <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-mono">
                  <div className="flex items-center gap-2">
                    <span className="font-semibold text-slate-900">
                      {alt.id} · {alt.gridId} ({alt.wardName})
                    </span>
                    <span>·</span>
                    <span
                      className={
                        alt.severity === 'CRITICAL'
                          ? 'text-rose-700 font-semibold'
                          : 'text-amber-700 font-semibold'
                      }
                    >
                      {alt.severity === 'CRITICAL' ? '✖ CRITICAL' : '▲ HIGH'} · {alt.hazardType.replace(/_/g, ' ')}
                    </span>
                  </div>
                  <span className="text-slate-500">
                    {alt.recipientCount} recipients · {alt.language}
                  </span>
                </div>

                <p className="text-xs text-slate-800 bg-slate-50 border border-slate-200/80 rounded p-3 leading-relaxed">
                  {alt.messageText}
                </p>

                <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                  <code className="text-[11px] font-mono text-slate-500 truncate max-w-md">
                    {alt.spatialQuery}
                  </code>
                  <button
                    type="button"
                    onClick={() => handlePlayVoiceAdvisory(alt)}
                    className="inline-flex items-center gap-1.5 px-2.5 py-1 text-xs font-medium text-slate-800 bg-slate-100 hover:bg-slate-200 rounded cursor-pointer whitespace-nowrap"
                  >
                    {speakingAlertId === alt.id ? (
                      <>
                        <VolumeX className="w-3.5 h-3.5 text-rose-700" />
                        <span>Stop Voice Advisory</span>
                      </>
                    ) : (
                      <>
                        <Volume2 className="w-3.5 h-3.5 text-sky-700" />
                        <span>Play Audio Advisory (TTS)</span>
                      </>
                    )}
                  </button>
                </div>
              </div>
            ))}
          </div>
        </section>

        {/* Registered Stakeholders Inside Monitored Grid Polygons */}
        <section className="bg-white border border-slate-200 rounded-lg overflow-hidden">
          <div className="px-5 py-3.5 border-b border-slate-200 flex items-center justify-between">
            <h3 className="text-sm font-semibold text-slate-900">
              Registered Farmers & Outdoor Workers in Monitored Wards
            </h3>
            <span className="text-xs font-mono text-slate-500">
              PostGIS Point-in-Polygon Registry
            </span>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50 text-slate-500 font-mono text-[11px]">
                  <th className="py-2.5 px-4">Stakeholder Name</th>
                  <th className="py-2.5 px-4">Group / Occupation</th>
                  <th className="py-2.5 px-4">Grid Cell & Ward</th>
                  <th className="py-2.5 px-4">Channel & Language</th>
                  <th className="py-2.5 px-4 text-right">Coordinates</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200">
                {stakeholders.map((stk) => (
                  <tr
                    key={stk.id}
                    onClick={() => setTargetGridId(stk.gridId)}
                    className="hover:bg-slate-50 cursor-pointer"
                  >
                    <td className="py-2.5 px-4 font-semibold text-slate-900">
                      {stk.name}
                    </td>
                    <td className="py-2.5 px-4 text-slate-600">{stk.role}</td>
                    <td className="py-2.5 px-4 font-mono text-slate-800">
                      {stk.gridId} · {stk.wardName}
                    </td>
                    <td className="py-2.5 px-4 text-slate-600">
                      {stk.channel} · {stk.preferredLanguage}
                    </td>
                    <td className="py-2.5 px-4 text-right font-mono tabular-nums text-slate-500">
                      {stk.lat.toFixed(4)}°N, {stk.lon.toFixed(4)}°E
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      </div>
    </div>
  );
};

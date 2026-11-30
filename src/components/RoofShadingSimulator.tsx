import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  Building2,
  CheckCircle2,
  Compass,
  Droplets,
  Pause,
  Play,
  RotateCcw,
  SlidersHorizontal,
  Sun,
} from 'lucide-react';
import {
  CalculatorInput,
  FullSolarFeasibilityResult,
  formatNumber,
} from '../utils/calculatorEngine';
import {
  NeighborBuildingObstacle,
  NeighborDirection,
  ParapetObstacle,
  ROOF_DEPTH_M,
  ROOF_WIDTH_M,
  RoofTankObstacle,
  SeasonProfileId,
  ShadingSimulationConfig,
  formatSolarHour,
  runShadingSimulation,
} from '../utils/solarShadingSimulation';

interface RoofShadingSimulatorProps {
  input: CalculatorInput;
  result: FullSolarFeasibilityResult;
  onChangeInput: (patch: Partial<CalculatorInput>) => void;
}

const DEFAULT_TANKS: RoofTankObstacle[] = [
  {
    id: 'tank-1',
    labelAr: 'خزان مياه 1',
    enabled: true,
    xM: 5.2,
    yM: 8.6,
    widthM: 1.6,
    depthM: 1.6,
    heightM: 1.8,
  },
  {
    id: 'tank-2',
    labelAr: 'سخان شمسي / خزان 2',
    enabled: false,
    xM: 9.2,
    yM: 8.8,
    widthM: 1.8,
    depthM: 1.4,
    heightM: 1.7,
  },
];

const DEFAULT_NEIGHBOR: NeighborBuildingObstacle = {
  enabled: true,
  direction: 'south',
  heightAboveRoofM: 4.5,
  distanceM: 5.0,
};

const DEFAULT_PARAPET: ParapetObstacle = {
  enabled: true,
  heightM: 0.9,
};

const SEASON_LABELS: Array<{ id: SeasonProfileId; labelAr: string; hintAr: string }> = [
  { id: 'winter', labelAr: 'الشتاء (21 ديسمبر)', hintAr: 'أطول ظلال في السنة' },
  { id: 'equinox', labelAr: 'الاعتدال (مارس / سبتمبر)', hintAr: 'المتوسط الفصلي' },
  { id: 'summer', labelAr: 'الصيف (21 يونيو)', hintAr: 'أعلى ارتفاع للشمس' },
];

export const RoofShadingSimulator: React.FC<RoofShadingSimulatorProps> = ({
  input,
  result,
  onChangeInput,
}) => {
  const [season, setSeason] = useState<SeasonProfileId>('winter');
  const [solarHour, setSolarHour] = useState<number>(10.5);
  const [isPlaying, setIsPlaying] = useState<boolean>(false);
  const [autoSync, setAutoSync] = useState<boolean>(false);

  const [tanks, setTanks] = useState<RoofTankObstacle[]>(DEFAULT_TANKS);
  const [neighbor, setNeighbor] = useState<NeighborBuildingObstacle>(DEFAULT_NEIGHBOR);
  const [parapet, setParapet] = useState<ParapetObstacle>(DEFAULT_PARAPET);
  const [draggingTankId, setDraggingTankId] = useState<string | null>(null);

  const svgRef = useRef<SVGSVGElement | null>(null);

  // Daily Sun-Path Animation loop
  useEffect(() => {
    if (!isPlaying) return;
    const interval = window.setInterval(() => {
      setSolarHour((prev) => {
        const next = prev + 0.25;
        return next > 17.5 ? 6.5 : next;
      });
    }, 180);
    return () => window.clearInterval(interval);
  }, [isPlaying]);

  const config: ShadingSimulationConfig = useMemo(
    () => ({
      latitudeDeg: result.governorate.lat,
      mountingType: input.mountingType,
      requiredAreaM2: result.requiredAreaM2,
      panelAzimuthDeg: input.azimuthDeg ?? 180,
      tanks,
      neighbor,
      parapet,
    }),
    [
      result.governorate.lat,
      result.requiredAreaM2,
      input.mountingType,
      input.azimuthDeg,
      tanks,
      neighbor,
      parapet,
    ]
  );

  const snapshot = useMemo(
    () => runShadingSimulation(config, season, solarHour),
    [config, season, solarHour]
  );

  useEffect(() => {
    if (autoSync && input.shadingLossPct !== snapshot.annualWeightedShadingLossPct) {
      onChangeInput({ shadingLossPct: snapshot.annualWeightedShadingLossPct });
    }
  }, [autoSync, snapshot.annualWeightedShadingLossPct, input.shadingLossPct, onChangeInput]);

  // SVG viewport padding (meters around 14m x 12m roof so adjacent building & sun arc show cleanly)
  const PAD_X = 3.2;
  const PAD_Y = 3.0;
  const VB_W = ROOF_WIDTH_M + PAD_X * 2;
  const VB_H = ROOF_DEPTH_M + PAD_Y * 2;

  const toSvgX = (xM: number) => xM + PAD_X;
  const toSvgY = (yM: number) => yM + PAD_Y;

  const handleSvgPointerMove = (e: React.PointerEvent<SVGSVGElement>) => {
    if (!draggingTankId || !svgRef.current) return;
    const rect = svgRef.current.getBoundingClientRect();
    const normX = (e.clientX - rect.left) / rect.width;
    const normY = (e.clientY - rect.top) / rect.height;
    const roofX = normX * VB_W - PAD_X;
    const roofY = normY * VB_H - PAD_Y;

    setTanks((prev) =>
      prev.map((t) => {
        if (t.id !== draggingTankId) return t;
        const clampedX = Math.max(t.widthM / 2 + 0.3, Math.min(ROOF_WIDTH_M - t.widthM / 2 - 0.3, roofX));
        const clampedY = Math.max(t.depthM / 2 + 0.3, Math.min(ROOF_DEPTH_M - t.depthM / 2 - 0.3, roofY));
        return {
          ...t,
          xM: Number(clampedX.toFixed(1)),
          yM: Number(clampedY.toFixed(1)),
        };
      })
    );
  };

  const stopDragging = () => setDraggingTankId(null);

  const applyPreset = (presetId: 'standard' | 'dense_neighbor' | 'open_roof') => {
    if (presetId === 'open_roof') {
      setTanks((prev) => prev.map((t) => ({ ...t, enabled: false })));
      setNeighbor((prev) => ({ ...prev, enabled: false }));
      setParapet({ enabled: false, heightM: 0.4 });
    } else if (presetId === 'dense_neighbor') {
      setTanks([
        { ...DEFAULT_TANKS[0], enabled: true, xM: 4.5, yM: 8.0, heightM: 2.0 },
        { ...DEFAULT_TANKS[1], enabled: true, xM: 9.6, yM: 8.2, heightM: 1.8 },
      ]);
      setNeighbor({ enabled: true, direction: 'south', heightAboveRoofM: 8.5, distanceM: 3.5 });
      setParapet({ enabled: true, heightM: 1.1 });
    } else {
      setTanks(DEFAULT_TANKS);
      setNeighbor(DEFAULT_NEIGHBOR);
      setParapet(DEFAULT_PARAPET);
    }
  };

  const resetAll = () => {
    setSeason('winter');
    setSolarHour(10.5);
    setIsPlaying(false);
    applyPreset('standard');
  };

  // Compute Sun Orb position around roof perimeter in SVG coordinates
  const sunAzRad = (snapshot.solarPos.azimuthDeg * Math.PI) / 180;
  const sunOrbitR = 7.4;
  const roofCenterSvgX = toSvgX(ROOF_WIDTH_M / 2);
  const roofCenterSvgY = toSvgY(ROOF_DEPTH_M / 2);
  const sunOrbX = roofCenterSvgX + sunOrbitR * Math.sin(sunAzRad);
  const sunOrbY = roofCenterSvgY - sunOrbitR * Math.cos(sunAzRad);

  const isSynced = (input.shadingLossPct ?? 0) === snapshot.annualWeightedShadingLossPct;

  return (
    <div className="space-y-5">
      {/* Header & Preset Bar */}
      <div className="bg-white border border-slate-200 rounded-2xl p-5 sm:p-6 space-y-4">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <p className="text-xs font-semibold text-amber-700 mb-1 flex items-center gap-1.5">
              <Sun className="w-3.5 h-3.5" aria-hidden="true" />
              <span>محاكاة فيزيائية ثنائية الأبعاد لمسار الشمس ({result.governorate.nameAr} · {result.governorate.lat.toFixed(2)}°N)</span>
            </p>
            <h3 className="font-display text-lg sm:text-xl font-extrabold text-slate-900">
              محاكي ظلال خزانات المياه والأبنية المجاورة على السطح
            </h3>
            <p className="text-xs text-slate-600 mt-1">
              اسحب خزانات المياه مباشرة فوق مخطط السطح أو اضبط ارتفاع البناء المجاور والتصوينة لقياس معامل الفواقد السنوي المرجح بالإشعاع بدقة.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            <button
              type="button"
              onClick={() => applyPreset('standard')}
              className="px-2.5 py-1.5 text-xs font-semibold rounded-lg border border-slate-200 bg-slate-50 hover:bg-slate-100 text-slate-700 cursor-pointer"
            >
              سطح أردني قياسي
            </button>
            <button
              type="button"
              onClick={() => applyPreset('dense_neighbor')}
              className="px-2.5 py-1.5 text-xs font-semibold rounded-lg border border-amber-200 bg-amber-50/70 hover:bg-amber-100/70 text-amber-950 cursor-pointer"
            >
              بناء مجاور مرتفع
            </button>
            <button
              type="button"
              onClick={() => applyPreset('open_roof')}
              className="px-2.5 py-1.5 text-xs font-semibold rounded-lg border border-emerald-200 bg-emerald-50/60 hover:bg-emerald-100/60 text-emerald-900 cursor-pointer"
            >
              سطح مفتوح (0%)
            </button>
          </div>
        </div>

        {/* KPI Summary Strip */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-2 border-t border-slate-100">
          <div className="bg-slate-50 border border-slate-200 rounded-xl p-3">
            <div className="text-[11px] text-slate-500">معامل الفواقد السنوي المرجّح</div>
            <div className="font-mono-num text-xl font-extrabold text-amber-700 mt-0.5">
              {snapshot.annualWeightedShadingLossPct}%
            </div>
            <div className="text-[10px] text-slate-500">
              مطبّق بالحاسبة: {input.shadingLossPct ?? 0}%
            </div>
          </div>

          <div className="bg-slate-50 border border-slate-200 rounded-xl p-3">
            <div className="text-[11px] text-slate-500">التظليل اللحظي ({formatSolarHour(solarHour)})</div>
            <div className="font-mono-num text-xl font-extrabold text-slate-900 mt-0.5">
              {snapshot.instantShadedPct}%
            </div>
            <div className="text-[10px] text-slate-500">
              أثر على السلسلة: {snapshot.instantEffectiveLossPct}%
            </div>
          </div>

          <div className="bg-slate-50 border border-slate-200 rounded-xl p-3">
            <div className="text-[11px] text-slate-500">موقع الشمس الآن</div>
            <div className="font-mono-num text-base font-extrabold text-slate-900 mt-0.5">
              {snapshot.solarPos.isDaylight
                ? `ارتفاع ${snapshot.solarPos.altitudeDeg}°`
                : 'ما بعد الغروب'}
            </div>
            <div className="text-[10px] font-mono-num text-slate-500">
              سمت: {snapshot.solarPos.azimuthDeg}°
            </div>
          </div>

          <div className="bg-slate-50 border border-slate-200 rounded-xl p-3">
            <div className="text-[11px] text-slate-500">مسافة الأمان خلف الخزان شتاءً</div>
            <div className="font-mono-num text-xl font-extrabold text-emerald-700 mt-0.5">
              ≥ {snapshot.recommendedTankClearanceM} م
            </div>
            <div className="text-[10px] font-mono-num text-slate-500">
              نسبة الظل الشتوي: {snapshot.winterNoonShadowRatio}×
            </div>
          </div>
        </div>

        {/* Apply / Auto-sync Bar */}
        <div className="flex flex-wrap items-center justify-between gap-3 bg-slate-900 text-white rounded-xl px-4 py-3">
          <div className="text-xs sm:text-sm flex items-center gap-2">
            {isSynced ? (
              <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" aria-hidden="true" />
            ) : (
              <AlertTriangle className="w-4 h-4 text-amber-400 shrink-0" aria-hidden="true" />
            )}
            <span>
              {isSynced
                ? `معامل فواقد الظل (${snapshot.annualWeightedShadingLossPct}%) معتمد حالياً في حسابات المنظومة (PR = ${result.performanceRatio}).`
                : `تم تقدير فواقد الظلال السنوية عند ${snapshot.annualWeightedShadingLossPct}% (القيمة الحالية بالحاسبة ${input.shadingLossPct ?? 0}%).`}
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <label className="inline-flex items-center gap-1.5 text-xs text-slate-200 cursor-pointer select-none">
              <input
                type="checkbox"
                checked={autoSync}
                onChange={(e) => setAutoSync(e.target.checked)}
                className="accent-amber-400 rounded cursor-pointer"
              />
              <span>مزامنة تلقائية</span>
            </label>

            <button
              type="button"
              onClick={() =>
                onChangeInput({ shadingLossPct: snapshot.annualWeightedShadingLossPct })
              }
              className="px-3.5 py-1.5 text-xs font-bold text-slate-950 bg-amber-400 hover:bg-amber-500 rounded-lg transition-colors whitespace-nowrap cursor-pointer"
            >
              اعتماد {snapshot.annualWeightedShadingLossPct}% في الحاسبة
            </button>
          </div>
        </div>
      </div>

      {/* Two-Zone Sandbox Layout: Interactive SVG Stage + Obstacle & Time Control Deck */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-5 items-start">
        {/* Zone 1: Interactive Roof Shadow Canvas + Sun Time Controls */}
        <div className="xl:col-span-7 bg-white border border-slate-200 rounded-2xl p-4 sm:p-5 space-y-4">
          {/* Season + Play Controls */}
          <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-slate-100">
            <div className="flex flex-wrap gap-1 p-1 bg-slate-100 rounded-xl">
              {SEASON_LABELS.map((s) => (
                <button
                  key={s.id}
                  type="button"
                  onClick={() => setSeason(s.id)}
                  className={`px-2.5 py-1.5 text-xs font-semibold rounded-lg transition-all cursor-pointer ${
                    season === s.id
                      ? 'bg-white text-slate-900 shadow-sm'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {s.labelAr}
                </button>
              ))}
            </div>

            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => setIsPlaying((p) => !p)}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-bold bg-slate-900 text-white hover:bg-slate-800 rounded-lg transition-colors cursor-pointer"
              >
                {isPlaying ? (
                  <>
                    <Pause className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>إيقاف</span>
                  </>
                ) : (
                  <>
                    <Play className="w-3.5 h-3.5 text-amber-400" aria-hidden="true" />
                    <span>تشغيل مسار الشمس</span>
                  </>
                )}
              </button>
              <button
                type="button"
                onClick={resetAll}
                className="p-1.5 text-slate-600 hover:text-slate-900 border border-slate-200 rounded-lg hover:bg-slate-50 cursor-pointer"
                aria-label="إعادة ضبط المحاكاة"
                title="إعادة ضبط"
              >
                <RotateCcw className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* Interactive SVG Roof Blueprint */}
          <div className="relative rounded-xl border border-slate-200 bg-slate-50 overflow-hidden select-none">
            <svg
              ref={svgRef}
              viewBox={`0 0 ${VB_W} ${VB_H}`}
              onPointerMove={handleSvgPointerMove}
              onPointerUp={stopDragging}
              onPointerLeave={stopDragging}
              className={`w-full h-auto block touch-none ${
                draggingTankId ? 'cursor-grabbing' : 'cursor-default'
              }`}
              role="img"
              aria-label="مخطط تفاعلي لسطح المبنى يوضح مسار الشمس والظلال الناتجة عن الخزانات والأبنية المجاورة"
            >
              <defs>
                <pattern
                  id="roof-meter-grid"
                  width="1"
                  height="1"
                  patternUnits="userSpaceOnUse"
                >
                  <path
                    d="M 1 0 L 0 0 0 1"
                    fill="none"
                    stroke="#e2e8f0"
                    strokeWidth="0.04"
                  />
                </pattern>
                <pattern
                  id="shade-hatch"
                  width="0.4"
                  height="0.4"
                  patternUnits="userSpaceOnUse"
                  patternTransform="rotate(45)"
                >
                  <line
                    x1="0"
                    y1="0"
                    x2="0"
                    y2="0.4"
                    stroke="#1e293b"
                    strokeWidth="0.08"
                    strokeOpacity="0.28"
                  />
                </pattern>
              </defs>

              {/* Outer Backdrop */}
              <rect x="0" y="0" width={VB_W} height={VB_H} fill="#f8fafc" />

              {/* Compass Labels */}
              <text
                x={toSvgX(ROOF_WIDTH_M / 2)}
                y={0.85}
                textAnchor="middle"
                fontSize="0.52"
                fontWeight="700"
                fill="#475569"
              >
                شمال (N · 0°)
              </text>
              <text
                x={toSvgX(ROOF_WIDTH_M / 2)}
                y={VB_H - 0.55}
                textAnchor="middle"
                fontSize="0.52"
                fontWeight="700"
                fill="#b45309"
              >
                جنوب (S · 180°)
              </text>
              <text
                x={VB_W - 1.1}
                y={toSvgY(ROOF_DEPTH_M / 2)}
                textAnchor="middle"
                fontSize="0.5"
                fontWeight="700"
                fill="#475569"
              >
                شرق E
              </text>
              <text
                x={1.1}
                y={toSvgY(ROOF_DEPTH_M / 2)}
                textAnchor="middle"
                fontSize="0.5"
                fontWeight="700"
                fill="#475569"
              >
                غرب W
              </text>

              {/* Roof Footprint */}
              <rect
                x={toSvgX(0)}
                y={toSvgY(0)}
                width={ROOF_WIDTH_M}
                height={ROOF_DEPTH_M}
                fill="#ffffff"
                stroke="#64748b"
                strokeWidth="0.12"
                rx="0.2"
              />
              <rect
                x={toSvgX(0)}
                y={toSvgY(0)}
                width={ROOF_WIDTH_M}
                height={ROOF_DEPTH_M}
                fill="url(#roof-meter-grid)"
              />

              {/* Parapet Wall Rim if Enabled */}
              {parapet.enabled && (
                <rect
                  x={toSvgX(0)}
                  y={toSvgY(0)}
                  width={ROOF_WIDTH_M}
                  height={ROOF_DEPTH_M}
                  fill="none"
                  stroke="#334155"
                  strokeWidth="0.26"
                  rx="0.15"
                />
              )}

              {/* Neighbor Building Footprint */}
              {neighbor.enabled && (
                <g>
                  {neighbor.direction === 'south' && (
                    <rect
                      x={toSvgX(0.5)}
                      y={toSvgY(ROOF_DEPTH_M + neighbor.distanceM)}
                      width={ROOF_WIDTH_M - 1}
                      height={2.2}
                      fill="#94a3b8"
                      stroke="#475569"
                      strokeWidth="0.08"
                      rx="0.15"
                    />
                  )}
                  {neighbor.direction === 'east' && (
                    <rect
                      x={toSvgX(ROOF_WIDTH_M + neighbor.distanceM)}
                      y={toSvgY(0.5)}
                      width={2.2}
                      height={ROOF_DEPTH_M - 1}
                      fill="#94a3b8"
                      stroke="#475569"
                      strokeWidth="0.08"
                      rx="0.15"
                    />
                  )}
                  {neighbor.direction === 'west' && (
                    <rect
                      x={toSvgX(-neighbor.distanceM - 2.2)}
                      y={toSvgY(0.5)}
                      width={2.2}
                      height={ROOF_DEPTH_M - 1}
                      fill="#94a3b8"
                      stroke="#475569"
                      strokeWidth="0.08"
                      rx="0.15"
                    />
                  )}
                  <text
                    x={
                      neighbor.direction === 'south'
                        ? toSvgX(ROOF_WIDTH_M / 2)
                        : neighbor.direction === 'east'
                          ? toSvgX(ROOF_WIDTH_M + neighbor.distanceM + 1.1)
                          : toSvgX(-neighbor.distanceM - 1.1)
                    }
                    y={
                      neighbor.direction === 'south'
                        ? toSvgY(ROOF_DEPTH_M + neighbor.distanceM + 1.25)
                        : toSvgY(ROOF_DEPTH_M / 2)
                    }
                    textAnchor="middle"
                    fontSize="0.46"
                    fontWeight="700"
                    fill="#ffffff"
                  >
                    بناء مجاور ({neighbor.heightAboveRoofM}م)
                  </text>
                </g>
              )}

              {/* PV Array Cells */}
              <g>
                <rect
                  x={toSvgX(snapshot.arrayBounds.x1) - 0.12}
                  y={toSvgY(snapshot.arrayBounds.y1) - 0.12}
                  width={snapshot.arrayBounds.x2 - snapshot.arrayBounds.x1 + 0.24}
                  height={snapshot.arrayBounds.y2 - snapshot.arrayBounds.y1 + 0.24}
                  fill="#0f172a"
                  fillOpacity="0.06"
                  stroke="#0284c7"
                  strokeWidth="0.08"
                  rx="0.15"
                />
                {snapshot.panelCells.map((cell, idx) => (
                  <rect
                    key={idx}
                    x={toSvgX(cell.x) + 0.03}
                    y={toSvgY(cell.y) + 0.03}
                    width={Math.max(0.1, cell.w - 0.06)}
                    height={Math.max(0.1, cell.h - 0.06)}
                    fill={cell.shaded ? '#334155' : '#0369a1'}
                    fillOpacity={cell.shaded ? 0.85 : 0.88}
                    stroke={cell.shaded ? '#f59e0b' : '#bae6fd'}
                    strokeWidth={cell.shaded ? '0.05' : '0.03'}
                    rx="0.05"
                  />
                ))}
                <text
                  x={toSvgX((snapshot.arrayBounds.x1 + snapshot.arrayBounds.x2) / 2)}
                  y={toSvgY(snapshot.arrayBounds.y1) - 0.3}
                  textAnchor="middle"
                  fontSize="0.44"
                  fontWeight="700"
                  fill="#0f172a"
                >
                  مصفوفة الألواح ({result.panelCount} لوح · {result.systemSizeKwp} kWp ·{' '}
                  {input.mountingType === 'elevated' ? 'مظلة 2.1م' : 'سطح 0.35م'})
                </text>
              </g>

              {/* Cast Shadow Polygons (Clipped visually to Roof Bounds for clean blueprint look) */}
              <clipPath id="roof-clip">
                <rect
                  x={toSvgX(0)}
                  y={toSvgY(0)}
                  width={ROOF_WIDTH_M}
                  height={ROOF_DEPTH_M}
                />
              </clipPath>
              <g clipPath="url(#roof-clip)">
                {snapshot.castShadows.map((shadow) => {
                  const ptsStr = shadow.polygon
                    .map((p) => `${toSvgX(p.x).toFixed(2)},${toSvgY(p.y).toFixed(2)}`)
                    .join(' ');
                  return (
                    <g key={shadow.obstacleId}>
                      <polygon
                        points={ptsStr}
                        fill="#0f172a"
                        fillOpacity="0.34"
                        stroke="#0f172a"
                        strokeOpacity="0.4"
                        strokeWidth="0.04"
                      />
                      <polygon points={ptsStr} fill="url(#shade-hatch)" />
                    </g>
                  );
                })}
              </g>

              {/* Draggable Water Tanks */}
              {tanks.map((tank) => {
                if (!tank.enabled) return null;
                const x = toSvgX(tank.xM - tank.widthM / 2);
                const y = toSvgY(tank.yM - tank.depthM / 2);
                const isDragging = draggingTankId === tank.id;
                return (
                  <g
                    key={tank.id}
                    onPointerDown={(e) => {
                      e.stopPropagation();
                      (e.target as Element).releasePointerCapture?.(e.pointerId);
                      setDraggingTankId(tank.id);
                    }}
                    className="cursor-grab active:cursor-grabbing"
                  >
                    <rect
                      x={x}
                      y={y}
                      width={tank.widthM}
                      height={tank.depthM}
                      fill="#0284c7"
                      stroke={isDragging ? '#f59e0b' : '#0f172a'}
                      strokeWidth={isDragging ? '0.14' : '0.09'}
                      rx="0.25"
                    />
                    <circle
                      cx={toSvgX(tank.xM)}
                      cy={toSvgY(tank.yM)}
                      r={Math.min(tank.widthM, tank.depthM) * 0.28}
                      fill="#e0f2fe"
                      fillOpacity="0.35"
                    />
                    <text
                      x={toSvgX(tank.xM)}
                      y={toSvgY(tank.yM) + 0.14}
                      textAnchor="middle"
                      fontSize="0.4"
                      fontWeight="700"
                      fill="#ffffff"
                      pointerEvents="none"
                    >
                      {tank.heightM}م
                    </text>
                  </g>
                );
              })}

              {/* Sun Path Celestial Arc & Live Sun Orb */}
              {snapshot.solarPos.isDaylight && (
                <g pointerEvents="none">
                  <line
                    x1={sunOrbX}
                    y1={sunOrbY}
                    x2={roofCenterSvgX}
                    y2={roofCenterSvgY}
                    stroke="#f59e0b"
                    strokeWidth="0.08"
                    strokeDasharray="0.25 0.2"
                    strokeOpacity="0.7"
                  />
                  <circle
                    cx={sunOrbX}
                    cy={sunOrbY}
                    r="0.75"
                    fill="#fbbf24"
                    fillOpacity="0.28"
                  />
                  <circle
                    cx={sunOrbX}
                    cy={sunOrbY}
                    r="0.46"
                    fill="#f59e0b"
                    stroke="#fffbeb"
                    strokeWidth="0.09"
                  />
                </g>
              )}
            </svg>
          </div>

          {/* Solar Hour Scrubber + Legend */}
          <div className="space-y-3">
            <div>
              <div className="flex items-center justify-between text-xs mb-1">
                <span className="font-bold text-slate-800">
                  ساعة اليوم (مسار الشمس من الشروق للغروب)
                </span>
                <span className="font-mono-num font-bold text-amber-800">
                  {formatSolarHour(solarHour)} · ارتفاع الشمس {snapshot.solarPos.altitudeDeg}°
                </span>
              </div>
              <input
                type="range"
                aria-label="تحديد ساعة اليوم لمحاكاة مسار الشمس"
                min={6.0}
                max={18.0}
                step={0.25}
                value={solarHour}
                onChange={(e) => {
                  setIsPlaying(false);
                  setSolarHour(Number(e.target.value));
                }}
                className="w-full accent-amber-500 cursor-pointer"
              />
              <div className="flex justify-between text-[10px] font-mono-num text-slate-500">
                <span>06:00 شروق</span>
                <span>09:00 صباحاً</span>
                <span>12:00 الظهر</span>
                <span>15:00 عصراً</span>
                <span>18:00 غروب</span>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-4 text-[11px] text-slate-600 pt-1 border-t border-slate-100">
              <span className="inline-flex items-center gap-1.5">
                <span className="w-3 h-3 rounded-xs bg-sky-700 inline-block" />
                ألواح مضيئة (توليد كامل)
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="w-3 h-3 rounded-xs bg-slate-700 border border-amber-400 inline-block" />
                خلايا مظللة
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="w-3 h-3 rounded-xs bg-sky-600 inline-block" />
                خزان مياه (اسحبه على المخطط)
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="w-3 h-3 rounded-xs bg-slate-900/35 inline-block" />
                مساحة الظل المسقط
              </span>
            </div>
          </div>

          {/* Hourly Yield vs Shading Timeline */}
          <div className="pt-2 border-t border-slate-100 space-y-2">
            <div className="flex items-center justify-between text-xs">
              <span className="font-bold text-slate-800">
                تأثير الظلال على الإنتاجية بالساعة ({SEASON_LABELS.find((s) => s.id === season)?.labelAr})
              </span>
              <span className="font-mono-num text-slate-500">
                فاقد الفصل: {snapshot.seasonalLosses[season]}%
              </span>
            </div>
            <div className="grid grid-cols-13 gap-1 items-end h-20 pt-2">
              {snapshot.hourlyProfile.map((pt) => {
                const isSelectedHour = Math.abs(pt.hour - solarHour) < 0.5;
                return (
                  <button
                    key={pt.hour}
                    type="button"
                    onClick={() => {
                      setIsPlaying(false);
                      setSolarHour(pt.hour);
                    }}
                    title={`${pt.hourLabel} · إنتاج فعلي ${pt.effectiveYieldPct}% · تظليل ${pt.shadedArrayPct}%`}
                    className="flex flex-col items-center gap-1 h-full justify-end cursor-pointer group"
                  >
                    <div className="w-full h-14 bg-slate-100 rounded-t-sm relative overflow-hidden flex items-end">
                      {/* Clear-sky potential */}
                      <div
                        style={{ height: `${pt.clearSkyWeight}%` }}
                        className="w-full bg-amber-200/70 absolute bottom-0 inset-x-0"
                      />
                      {/* Effective unshaded yield */}
                      <div
                        style={{ height: `${pt.effectiveYieldPct}%` }}
                        className={`w-full relative z-10 transition-colors ${
                          isSelectedHour
                            ? 'bg-slate-900'
                            : pt.shadedArrayPct > 15
                              ? 'bg-amber-600'
                              : 'bg-emerald-600 group-hover:bg-emerald-700'
                        }`}
                      />
                    </div>
                    <span
                      className={`text-[9px] font-mono-num ${
                        isSelectedHour ? 'font-extrabold text-slate-900' : 'text-slate-500'
                      }`}
                    >
                      {pt.hour}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        {/* Zone 2: Obstacles Parameter Control Deck */}
        <div className="xl:col-span-5 bg-white border border-slate-200 rounded-2xl p-4 sm:p-5 space-y-4">
          <div className="flex items-center justify-between pb-2.5 border-b border-slate-100">
            <div className="flex items-center gap-2 font-display font-bold text-sm text-slate-900">
              <SlidersHorizontal className="w-4 h-4 text-amber-600" aria-hidden="true" />
              <span>ضبط العوائق على السطح ومحيط المبنى</span>
            </div>
            <span className="text-[11px] text-slate-500 font-mono-num">14م × 12م</span>
          </div>

          {/* Tanks Controls */}
          <div className="space-y-3">
            {tanks.map((tank) => (
              <div
                key={tank.id}
                className={`rounded-xl border p-3.5 space-y-2.5 ${
                  tank.enabled ? 'bg-slate-50 border-slate-200' : 'bg-white border-slate-200/70 opacity-75'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <label className="inline-flex items-center gap-2 text-xs font-bold text-slate-900 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={tank.enabled}
                      onChange={(e) =>
                        setTanks((prev) =>
                          prev.map((item) =>
                            item.id === tank.id ? { ...item, enabled: e.target.checked } : item
                          )
                        )
                      }
                      className="accent-sky-600 cursor-pointer"
                    />
                    <Droplets className="w-3.5 h-3.5 text-sky-600" aria-hidden="true" />
                    <span>{tank.labelAr}</span>
                  </label>
                  <span className="text-[11px] font-mono-num text-slate-600">
                    ارتفاع {tank.heightM}م · موقع ({tank.xM}, {tank.yM})
                  </span>
                </div>

                {tank.enabled && (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 pt-1">
                    <div>
                      <div className="flex justify-between text-[11px] text-slate-600 mb-0.5">
                        <span>ارتفاع الخزان (م)</span>
                        <span className="font-mono-num font-bold text-slate-900">{tank.heightM} م</span>
                      </div>
                      <input
                        type="range"
                        min={0.8}
                        max={3.2}
                        step={0.1}
                        value={tank.heightM}
                        onChange={(e) =>
                          setTanks((prev) =>
                            prev.map((item) =>
                              item.id === tank.id ? { ...item, heightM: Number(e.target.value) } : item
                            )
                          )
                        }
                        className="w-full accent-sky-600 cursor-pointer"
                      />
                    </div>
                    <div>
                      <div className="flex justify-between text-[11px] text-slate-600 mb-0.5">
                        <span>البعد نحو الجنوب (م)</span>
                        <span className="font-mono-num font-bold text-slate-900">{tank.yM} م</span>
                      </div>
                      <input
                        type="range"
                        min={1.2}
                        max={11.0}
                        step={0.2}
                        value={tank.yM}
                        onChange={(e) =>
                          setTanks((prev) =>
                            prev.map((item) =>
                              item.id === tank.id ? { ...item, yM: Number(e.target.value) } : item
                            )
                          )
                        }
                        className="w-full accent-sky-600 cursor-pointer"
                      />
                    </div>
                  </div>
                )}
              </div>
            ))}
          </div>

          {/* Adjacent Neighbor Building Controls */}
          <div
            className={`rounded-xl border p-3.5 space-y-3 ${
              neighbor.enabled ? 'bg-slate-50 border-slate-200' : 'bg-white border-slate-200/70 opacity-75'
            }`}
          >
            <div className="flex items-center justify-between gap-2">
              <label className="inline-flex items-center gap-2 text-xs font-bold text-slate-900 cursor-pointer">
                <input
                  type="checkbox"
                  checked={neighbor.enabled}
                  onChange={(e) => setNeighbor((prev) => ({ ...prev, enabled: e.target.checked }))}
                  className="accent-amber-600 cursor-pointer"
                />
                <Building2 className="w-3.5 h-3.5 text-slate-700" aria-hidden="true" />
                <span>بناء مجاور أعلى من السطح</span>
              </label>
              {neighbor.enabled && (
                <span className="text-[11px] font-mono-num font-semibold text-slate-700">
                  +{neighbor.heightAboveRoofM}م على بُعد {neighbor.distanceM}م
                </span>
              )}
            </div>

            {neighbor.enabled && (
              <div className="space-y-2.5">
                <div className="grid grid-cols-3 gap-1.5">
                  {(
                    [
                      { id: 'south', label: 'جنوب (الأكثر ظلاً)' },
                      { id: 'east', label: 'شرق (ظل صباحي)' },
                      { id: 'west', label: 'غرب (ظل مسائي)' },
                    ] as Array<{ id: NeighborDirection; label: string }>
                  ).map((dir) => (
                    <button
                      key={dir.id}
                      type="button"
                      onClick={() => setNeighbor((prev) => ({ ...prev, direction: dir.id }))}
                      className={`py-1.5 px-2 text-[11px] font-semibold rounded-lg border cursor-pointer transition-colors ${
                        neighbor.direction === dir.id
                          ? 'bg-slate-900 text-white border-slate-900'
                          : 'bg-white text-slate-700 border-slate-200 hover:border-slate-300'
                      }`}
                    >
                      {dir.label}
                    </button>
                  ))}
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  <div>
                    <div className="flex justify-between text-[11px] text-slate-600 mb-0.5">
                      <span>فرق الارتفاع فوق سطحك (م)</span>
                      <span className="font-mono-num font-bold text-slate-900">
                        {neighbor.heightAboveRoofM} م
                      </span>
                    </div>
                    <input
                      type="range"
                      min={1.5}
                      max={14.0}
                      step={0.5}
                      value={neighbor.heightAboveRoofM}
                      onChange={(e) =>
                        setNeighbor((prev) => ({
                          ...prev,
                          heightAboveRoofM: Number(e.target.value),
                        }))
                      }
                      className="w-full accent-amber-600 cursor-pointer"
                    />
                  </div>
                  <div>
                    <div className="flex justify-between text-[11px] text-slate-600 mb-0.5">
                      <span>المسافة الفاصلة عن المبنى (م)</span>
                      <span className="font-mono-num font-bold text-slate-900">
                        {neighbor.distanceM} م
                      </span>
                    </div>
                    <input
                      type="range"
                      min={1.5}
                      max={12.0}
                      step={0.5}
                      value={neighbor.distanceM}
                      onChange={(e) =>
                        setNeighbor((prev) => ({
                          ...prev,
                          distanceM: Number(e.target.value),
                        }))
                      }
                      className="w-full accent-amber-600 cursor-pointer"
                    />
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* Roof Parapet Wall */}
          <div
            className={`rounded-xl border p-3.5 space-y-2 ${
              parapet.enabled ? 'bg-slate-50 border-slate-200' : 'bg-white border-slate-200/70 opacity-75'
            }`}
          >
            <div className="flex items-center justify-between gap-2">
              <label className="inline-flex items-center gap-2 text-xs font-bold text-slate-900 cursor-pointer">
                <input
                  type="checkbox"
                  checked={parapet.enabled}
                  onChange={(e) => setParapet((prev) => ({ ...prev, enabled: e.target.checked }))}
                  className="accent-slate-700 cursor-pointer"
                />
                <Compass className="w-3.5 h-3.5 text-slate-700" aria-hidden="true" />
                <span>ستارة / تصوينة السطح المحيطة</span>
              </label>
              <span className="text-[11px] font-mono-num font-bold text-slate-800">
                {parapet.heightM} م
              </span>
            </div>

            {parapet.enabled && (
              <input
                type="range"
                aria-label="ارتفاع تصوينة السطح بالمتر"
                min={0.3}
                max={1.8}
                step={0.1}
                value={parapet.heightM}
                onChange={(e) => setParapet((prev) => ({ ...prev, heightM: Number(e.target.value) }))}
                className="w-full accent-slate-700 cursor-pointer"
              />
            )}
          </div>

          {/* Engineering Tip based on Mounting Type */}
          <div className="bg-amber-50/70 border border-amber-200 rounded-xl p-3 text-xs text-amber-950 leading-relaxed">
            <strong>ملاحظة هندسية:</strong>{' '}
            {input.mountingType === 'elevated'
              ? 'بما أنك اخترت «هيكل مظلة» بارتفاع ~2.1م، يتلاشى تأثير ظلال التصوينة وخزانات المياه المنخفضة تقريباً مقارنة بالتركيب المباشر على السطح.'
              : `للحفاظ على فاقد ظلال منخفض في محافظة ${result.governorate.nameAr}، اترك مسافة لا تقل عن ${snapshot.recommendedTankClearanceM}م شمال الخزان، أو جرّب التبديل إلى «هيكل مظلة» لتقليص الظل.`}{' '}
            (الفاقد الشتوي: <span className="font-mono-num font-bold">{snapshot.seasonalLosses.winter}%</span> · الصيفي:{' '}
            <span className="font-mono-num font-bold">{snapshot.seasonalLosses.summer}%</span>).
          </div>
        </div>
      </div>
    </div>
  );
};

export default RoofShadingSimulator;

import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Building,
  Building2,
  CheckCircle2,
  Compass,
  Droplets,
  Eraser,
  Layers,
  Pause,
  Play,
  RotateCcw,
  Square,
  Sun,
} from 'lucide-react';
import {
  RoofBlockKind,
  RoofGridBlock,
  SeasonProfileId,
  createSampleRoofGridBlocks,
  evaluateCustomRoofGrid,
  formatSolarHour,
} from '../utils/solarShadingSimulation';

export interface ShadingMapperProps {
  governorateNameAr: string;
  latitudeDeg: number;
  mountingType: 'rooftop' | 'elevated';
  requiredAreaM2: number;
  availableRoofAreaM2?: number | null;
  panelCount: number;
  panelWattage: number;
  panelAzimuthDeg?: number;
  panelTiltDeg?: number;
  roofWidthM?: number;
  roofDepthM?: number;
  gridBlocks: RoofGridBlock[];
  activeShadingLossPct: number;
  onChangeGridBlocks: (blocks: RoofGridBlock[], weightedShadingLossPct: number) => void;
  onResizeRoof?: (roofWidthM: number, roofDepthM: number) => void;
  onApplyShadingLoss: (shadingLossPct: number) => void;
  disableAutoSyncEffect?: boolean;
  compact?: boolean;
}

type BrushTool = RoofBlockKind | 'eraser';

interface BrushPreset {
  id: RoofBlockKind;
  labelAr: string;
  defaultHeightM: number;
  cellFill: string;
  cellBorder: string;
  shortGlyph: string;
}

const BRUSH_PRESETS: BrushPreset[] = [
  {
    id: 'water_tank',
    labelAr: 'خزان مياه',
    defaultHeightM: 2.0,
    cellFill: 'bg-sky-500/85 text-white',
    cellBorder: 'border-sky-700',
    shortGlyph: 'خ',
  },
  {
    id: 'stairwell',
    labelAr: 'غرفة درج',
    defaultHeightM: 3.0,
    cellFill: 'bg-slate-700 text-white',
    cellBorder: 'border-slate-900',
    shortGlyph: 'د',
  },
  {
    id: 'neighbor_building',
    labelAr: 'بناء مجاور',
    defaultHeightM: 5.5,
    cellFill: 'bg-amber-700 text-white',
    cellBorder: 'border-amber-900',
    shortGlyph: 'ج',
  },
  {
    id: 'parapet_wall',
    labelAr: 'تصوينة / ساتر',
    defaultHeightM: 1.35,
    cellFill: 'bg-stone-600 text-white',
    cellBorder: 'border-stone-800',
    shortGlyph: 'س',
  },
];

const SEASON_ITEMS: Array<{ id: SeasonProfileId; labelAr: string; shortAr: string }> = [
  { id: 'winter', labelAr: 'الشتاء (21 كانون الأول)', shortAr: 'الشتاء' },
  { id: 'spring', labelAr: 'الربيع (آذار / نيسان)', shortAr: 'الربيع' },
  { id: 'summer', labelAr: 'الصيف (21 حزيران)', shortAr: 'الصيف' },
  { id: 'autumn', labelAr: 'الخريف (أيلول / تشرين)', shortAr: 'الخريف' },
];

function getBlockMeta(kind: RoofBlockKind): BrushPreset {
  return BRUSH_PRESETS.find((b) => b.id === kind) ?? BRUSH_PRESETS[0];
}

export const ShadingMapper: React.FC<ShadingMapperProps> = ({
  governorateNameAr,
  latitudeDeg,
  mountingType,
  requiredAreaM2,
  availableRoofAreaM2,
  panelCount,
  panelWattage,
  panelAzimuthDeg = 180,
  panelTiltDeg = 28,
  roofWidthM = 14,
  roofDepthM = 12,
  gridBlocks,
  activeShadingLossPct,
  onChangeGridBlocks,
  onResizeRoof,
  onApplyShadingLoss,
  disableAutoSyncEffect = false,
  compact = false,
}) => {
  const [activeTool, setActiveTool] = useState<BrushTool>('water_tank');
  const [brushHeightM, setBrushHeightM] = useState<number>(2.0);
  const [season, setSeason] = useState<SeasonProfileId>('winter');
  const [solarHour, setSolarHour] = useState<number>(10.5);
  const [isPlaying, setIsPlaying] = useState<boolean>(false);
  const [arrayOffsetXM, setArrayOffsetXM] = useState<number>(0);
  const [arrayOffsetYM, setArrayOffsetYM] = useState<number>(0);
  const [autoSync, setAutoSync] = useState<boolean>(true);
  const [isPointerPainting, setIsPointerPainting] = useState<boolean>(false);
  const [hoverCoords, setHoverCoords] = useState<{ gx: number; gy: number } | null>(null);

  const lastPaintedKeyRef = useRef<string | null>(null);
  const hasInteractedRef = useRef<boolean>(false);

  const safeW = Math.max(8, Math.min(24, Math.round(roofWidthM)));
  const safeD = Math.max(8, Math.min(20, Math.round(roofDepthM)));

  useEffect(() => {
    if (!isPlaying) return;
    const timer = window.setInterval(() => {
      setSolarHour((prev) => {
        const next = prev + 0.25;
        return next > 17.5 ? 6.5 : next;
      });
    }, 180);
    return () => window.clearInterval(timer);
  }, [isPlaying]);

  useEffect(() => {
    const handleGlobalUp = () => {
      setIsPointerPainting(false);
      lastPaintedKeyRef.current = null;
    };
    window.addEventListener('pointerup', handleGlobalUp);
    return () => window.removeEventListener('pointerup', handleGlobalUp);
  }, []);

  const evalForBlocks = (blocksToEvaluate: RoofGridBlock[]) =>
    evaluateCustomRoofGrid({
      roofWidthM: safeW,
      roofDepthM: safeD,
      gridBlocks: blocksToEvaluate,
      latitudeDeg,
      mountingType,
      requiredAreaM2,
      panelCount,
      panelWattage,
      panelAzimuthDeg,
      panelTiltDeg,
      arrayOffsetXM,
      arrayOffsetYM,
      season,
      solarHour,
    });

  const gridEval = useMemo(
    () =>
      evaluateCustomRoofGrid({
        roofWidthM: safeW,
        roofDepthM: safeD,
        gridBlocks,
        latitudeDeg,
        mountingType,
        requiredAreaM2,
        panelCount,
        panelWattage,
        panelAzimuthDeg,
        panelTiltDeg,
        arrayOffsetXM,
        arrayOffsetYM,
        season,
        solarHour,
      }),
    [
      safeW,
      safeD,
      gridBlocks,
      latitudeDeg,
      mountingType,
      requiredAreaM2,
      panelCount,
      panelWattage,
      panelAzimuthDeg,
      panelTiltDeg,
      arrayOffsetXM,
      arrayOffsetYM,
      season,
      solarHour,
    ]
  );

  const { snapshot } = gridEval;

  // Automatically sync Weighted Shading Loss into calculator shadingLossPct
  useEffect(() => {
    if (
      !disableAutoSyncEffect &&
      autoSync &&
      (gridBlocks.length > 0 || hasInteractedRef.current) &&
      activeShadingLossPct !== snapshot.annualWeightedShadingLossPct
    ) {
      onApplyShadingLoss(snapshot.annualWeightedShadingLossPct);
    }
  }, [
    disableAutoSyncEffect,
    autoSync,
    gridBlocks.length,
    snapshot.annualWeightedShadingLossPct,
    activeShadingLossPct,
    onApplyShadingLoss,
  ]);

  const blockMap = useMemo(() => {
    const m = new Map<string, RoofGridBlock>();
    for (const blk of gridBlocks) {
      m.set(`${blk.gx},${blk.gy}`, blk);
    }
    return m;
  }, [gridBlocks]);

  const paintCell = (gx: number, gy: number) => {
    const key = `${gx},${gy}`;
    if (lastPaintedKeyRef.current === key) return;
    lastPaintedKeyRef.current = key;
    hasInteractedRef.current = true;

    let nextBlocks: RoofGridBlock[];
    if (activeTool === 'eraser') {
      if (!blockMap.has(key)) return;
      nextBlocks = gridBlocks.filter((b) => !(b.gx === gx && b.gy === gy));
    } else {
      const preset = getBlockMeta(activeTool);
      const existing = blockMap.get(key);
      const updatedBlock: RoofGridBlock = {
        id: `blk-${gx}-${gy}`,
        gx,
        gy,
        kind: activeTool,
        heightM: brushHeightM,
        labelAr: preset.labelAr,
      };
      if (existing) {
        if (existing.kind === updatedBlock.kind && existing.heightM === updatedBlock.heightM) {
          nextBlocks = gridBlocks.filter((b) => !(b.gx === gx && b.gy === gy));
        } else {
          nextBlocks = gridBlocks.map((b) => (b.gx === gx && b.gy === gy ? updatedBlock : b));
        }
      } else {
        nextBlocks = [...gridBlocks, updatedBlock];
      }
    }

    const nextEval = evalForBlocks(nextBlocks);
    onChangeGridBlocks(nextBlocks, nextEval.snapshot.annualWeightedShadingLossPct);
    if (autoSync) {
      onApplyShadingLoss(nextEval.snapshot.annualWeightedShadingLossPct);
    }
  };

  const applySamplePreset = (preset: 'jordan_typical' | 'dense_obstacles' | 'empty') => {
    hasInteractedRef.current = true;
    const sample = createSampleRoofGridBlocks(preset, safeW, safeD);
    const nextEval = evalForBlocks(sample);
    onChangeGridBlocks(sample, nextEval.snapshot.annualWeightedShadingLossPct);
    if (autoSync) {
      onApplyShadingLoss(nextEval.snapshot.annualWeightedShadingLossPct);
    }
  };

  const handleFitAvailableRoofArea = () => {
    if (!onResizeRoof || !availableRoofAreaM2 || availableRoofAreaM2 < 40) return;
    const targetW = Math.max(8, Math.min(24, Math.round(Math.sqrt(availableRoofAreaM2 * 1.18))));
    const targetD = Math.max(8, Math.min(20, Math.round(availableRoofAreaM2 / targetW)));
    onResizeRoof(targetW, targetD);
  };

  const handleSelectBrush = (tool: BrushTool) => {
    setActiveTool(tool);
    if (tool !== 'eraser') {
      setBrushHeightM(getBlockMeta(tool).defaultHeightM);
    }
  };

  const isSynced = activeShadingLossPct === snapshot.annualWeightedShadingLossPct;

  const sunAzRad = (snapshot.solarPos.azimuthDeg * Math.PI) / 180;
  const sunVecX = Math.sin(sunAzRad);
  const sunVecY = -Math.cos(sunAzRad);

  const blockCounts = useMemo(() => {
    const counts: Record<RoofBlockKind, number> = {
      water_tank: 0,
      stairwell: 0,
      neighbor_building: 0,
      ac_unit: 0,
      parapet_wall: 0,
      custom_block: 0,
    };
    for (const b of gridBlocks) {
      counts[b.kind] = (counts[b.kind] || 0) + 1;
    }
    return counts;
  }, [gridBlocks]);

  const netUsableRoofM2 = Math.max(0, gridEval.totalRoofAreaM2 - gridEval.blockedAreaM2);

  return (
    <div className="bg-white border border-slate-200 rounded-2xl p-4 sm:p-5 space-y-4">
      {/* Header & Presets */}
      <div className="flex flex-wrap items-start justify-between gap-3 pb-3 border-b border-slate-100">
        <div>
          <div className="text-xs font-semibold text-amber-700 flex items-center gap-1.5 mb-1">
            <Compass className="w-3.5 h-3.5" aria-hidden="true" />
            <span>
              راسم الظلال الجغرافي للأردن ({governorateNameAr} ·{' '}
              <span className="font-mono-num tabular-nums">{latitudeDeg.toFixed(2)}°N</span>)
            </span>
          </div>
          <h4
            className={`font-display font-extrabold text-slate-900 ${
              compact ? 'text-sm sm:text-base' : 'text-base sm:text-lg'
            }`}
          >
            خريطة الظلال الشبكية (ShadingMapper): رسم الكتل وحساب الفاقد المرجّح
          </h4>
          <p className="text-xs text-slate-600 mt-0.5">
            ارسم خزانات المياه أو غرف الدرج أو الأبنية المجاورة على شبكة مساحة السطح المتاحة ليتم حساب معامل الفاقد المرجح وتحديث الحاسبة تلقائياً.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          {availableRoofAreaM2 && availableRoofAreaM2 >= 40 && onResizeRoof && (
            <button
              type="button"
              onClick={handleFitAvailableRoofArea}
              className="px-2.5 py-1.5 text-xs font-bold rounded-lg border border-sky-200 bg-sky-50 hover:bg-sky-100 text-sky-900 cursor-pointer whitespace-nowrap"
            >
              مطابقة مساحة السطح ({availableRoofAreaM2} م²)
            </button>
          )}
          <button
            type="button"
            onClick={() => applySamplePreset('jordan_typical')}
            className="px-2.5 py-1.5 text-xs font-semibold rounded-lg border border-slate-200 bg-slate-50 hover:bg-slate-100 text-slate-800 cursor-pointer whitespace-nowrap"
          >
            نموذج خزانات + بيت درج
          </button>
          <button
            type="button"
            onClick={() => applySamplePreset('dense_obstacles')}
            className="px-2.5 py-1.5 text-xs font-semibold rounded-lg border border-amber-200 bg-amber-50 hover:bg-amber-100/70 text-amber-950 cursor-pointer whitespace-nowrap"
          >
            خزانات + بناء مجاور
          </button>
          <button
            type="button"
            onClick={() => applySamplePreset('empty')}
            className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-semibold rounded-lg border border-slate-200 bg-white hover:bg-rose-50 hover:text-rose-700 hover:border-rose-200 text-slate-600 cursor-pointer whitespace-nowrap"
          >
            <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
            <span>تفريغ الشبكة</span>
          </button>
        </div>
      </div>

      {/* Weighted Shading Loss & Geographical Solar Angles Telemetry Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <div className="bg-slate-900 text-white rounded-xl p-3">
          <div className="text-[11px] text-slate-300">معامل الفاقد المرجّح (Weighted Loss)</div>
          <div className="font-mono-num tabular-nums text-2xl font-extrabold text-amber-400 mt-0.5">
            {snapshot.annualWeightedShadingLossPct}%
          </div>
          <div className="text-[10px] text-slate-400 font-mono-num tabular-nums mt-0.5">
            شتاء {snapshot.seasonalLosses.winter}% · ربيع {snapshot.seasonalLosses.spring}% · صيف{' '}
            {snapshot.seasonalLosses.summer}% · خريف {snapshot.seasonalLosses.autumn}%
          </div>
        </div>

        <div className="bg-slate-50 border border-slate-200 rounded-xl p-3">
          <div className="text-[11px] text-slate-500">
            الفاقد اللحظي ({formatSolarHour(solarHour)})
          </div>
          <div className="font-mono-num tabular-nums text-2xl font-extrabold text-slate-900 mt-0.5">
            {snapshot.instantEffectiveLossPct}%
          </div>
          <div className="text-[10px] text-slate-500 font-mono-num tabular-nums mt-0.5">
            ظل هندسي {snapshot.instantShadedPct}% على {gridEval.totalPvGridCellsCount} م² ألواح
          </div>
        </div>

        <div className="bg-slate-50 border border-slate-200 rounded-xl p-3">
          <div className="text-[11px] text-slate-500">زوايا الشمس في {governorateNameAr}</div>
          <div className="font-mono-num tabular-nums text-base sm:text-lg font-extrabold text-slate-900 mt-0.5">
            {snapshot.solarPos.isDaylight
              ? `سمت ${snapshot.solarPos.azimuthDeg}° · ارتفاع ${snapshot.solarPos.altitudeDeg}°`
              : 'ما بعد الغروب'}
          </div>
          <div className="text-[10px] text-slate-500 font-mono-num tabular-nums mt-0.5">
            معامل الظل الشتوي ظهراً: {snapshot.winterNoonShadowRatio}× الارتفاع
          </div>
        </div>

        <div className="bg-slate-50 border border-slate-200 rounded-xl p-3">
          <div className="text-[11px] text-slate-500">مساحة السطح المتاحة والصافية</div>
          <div className="font-mono-num tabular-nums text-2xl font-extrabold text-slate-900 mt-0.5">
            {netUsableRoofM2} <span className="text-xs font-semibold text-slate-500">م² صافي</span>
          </div>
          <div className="text-[10px] text-slate-500 font-mono-num tabular-nums mt-0.5">
            إجمالي {gridEval.totalRoofAreaM2} م² · كتل مرسومة: {gridBlocks.length} م²
          </div>
        </div>
      </div>

      {/* Main Split Workspace: Block Tools + Interactive Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
        {/* Brush & Solar Controls Column */}
        <div className="lg:col-span-4 space-y-3 bg-slate-50 border border-slate-200 rounded-xl p-3.5 text-xs">
          <div>
            <div className="font-extrabold text-slate-900 mb-2 flex items-center gap-1.5">
              <Layers className="w-3.5 h-3.5 text-amber-700" aria-hidden="true" />
              <span>1. اختر نوع الكتلة للرسم على الشبكة</span>
            </div>
            <div className="grid grid-cols-2 gap-1.5">
              {BRUSH_PRESETS.map((tool) => {
                const isActive = activeTool === tool.id;
                const Icon =
                  tool.id === 'water_tank'
                    ? Droplets
                    : tool.id === 'stairwell'
                      ? Building2
                      : tool.id === 'neighbor_building'
                        ? Building
                        : Square;
                return (
                  <button
                    key={tool.id}
                    type="button"
                    onClick={() => handleSelectBrush(tool.id)}
                    className={`p-2 rounded-lg border text-right flex items-center justify-between gap-1.5 cursor-pointer transition-colors ${
                      isActive
                        ? 'bg-slate-900 text-white border-slate-900'
                        : 'bg-white text-slate-700 border-slate-200 hover:border-slate-300'
                    }`}
                  >
                    <span className="inline-flex items-center gap-1.5 font-bold truncate">
                      <Icon className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                      <span className="truncate">{tool.labelAr}</span>
                    </span>
                    <span
                      className={`font-mono-num text-[10px] shrink-0 ${
                        isActive ? 'text-amber-300' : 'text-slate-400'
                      }`}
                    >
                      {blockCounts[tool.id] > 0 ? blockCounts[tool.id] : `${tool.defaultHeightM}م`}
                    </span>
                  </button>
                );
              })}

              <button
                type="button"
                onClick={() => handleSelectBrush('eraser')}
                className={`col-span-2 p-2 rounded-lg border text-right flex items-center justify-between gap-1.5 cursor-pointer transition-colors ${
                  activeTool === 'eraser'
                    ? 'bg-rose-700 text-white border-rose-800'
                    : 'bg-white text-rose-700 border-slate-200 hover:border-rose-300'
                }`}
              >
                <span className="inline-flex items-center gap-1.5 font-bold">
                  <Eraser className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                  <span>ممحاة (مسح الكتل)</span>
                </span>
                <span className="text-[10px] opacity-80">انقر أو اسحب للمسح</span>
              </button>
            </div>
          </div>

          {/* Active Block Height Slider */}
          {activeTool !== 'eraser' && (
            <div className="pt-2.5 border-t border-slate-200 space-y-1.5">
              <div className="flex items-center justify-between">
                <span className="font-bold text-slate-800">ارتفاع الكتلة فوق السطح</span>
                <span className="font-mono-num font-extrabold text-amber-800">
                  {brushHeightM.toFixed(1)} م
                </span>
              </div>
              <input
                type="range"
                min={0.6}
                max={12.0}
                step={0.1}
                value={brushHeightM}
                onChange={(e) => setBrushHeightM(Number(e.target.value))}
                className="w-full accent-amber-600 cursor-pointer"
                aria-label="ارتفاع الكتلة بالمتر"
              />
              <div className="flex justify-between text-[10px] text-slate-500 font-mono-num">
                <span>0.6 م (ساتر)</span>
                <span>3.0 م (درج)</span>
                <span>12.0 م (بناء مجاور)</span>
              </div>
            </div>
          )}

          {/* Available Roof Area Dimensions & PV Array Position */}
          <div className="pt-2.5 border-t border-slate-200 space-y-2">
            <div className="font-bold text-slate-800">2. أبعاد مساحة السطح المتاحة وموضع الألواح</div>
            {onResizeRoof && (
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <div className="flex justify-between text-[11px] text-slate-600">
                    <span>عرض السطح</span>
                    <strong className="font-mono-num">{safeW} م</strong>
                  </div>
                  <input
                    type="range"
                    min={8}
                    max={24}
                    step={1}
                    value={safeW}
                    onChange={(e) => onResizeRoof(Number(e.target.value), safeD)}
                    className="w-full accent-slate-800 cursor-pointer"
                  />
                </div>
                <div>
                  <div className="flex justify-between text-[11px] text-slate-600">
                    <span>عمق السطح</span>
                    <strong className="font-mono-num">{safeD} م</strong>
                  </div>
                  <input
                    type="range"
                    min={8}
                    max={20}
                    step={1}
                    value={safeD}
                    onChange={(e) => onResizeRoof(safeW, Number(e.target.value))}
                    className="w-full accent-slate-800 cursor-pointer"
                  />
                </div>
              </div>
            )}

            <div className="grid grid-cols-2 gap-2">
              <div>
                <div className="flex justify-between text-[11px] text-slate-600">
                  <span>إزاحة الألواح X</span>
                  <strong className="font-mono-num">{arrayOffsetXM} م</strong>
                </div>
                <input
                  type="range"
                  min={-Math.floor(safeW * 0.35)}
                  max={Math.floor(safeW * 0.35)}
                  step={0.5}
                  value={arrayOffsetXM}
                  onChange={(e) => setArrayOffsetXM(Number(e.target.value))}
                  className="w-full accent-sky-700 cursor-pointer"
                />
              </div>
              <div>
                <div className="flex justify-between text-[11px] text-slate-600">
                  <span>إزاحة الألواح Y</span>
                  <strong className="font-mono-num">{arrayOffsetYM} م</strong>
                </div>
                <input
                  type="range"
                  min={-1}
                  max={Math.floor(safeD * 0.4)}
                  step={0.5}
                  value={arrayOffsetYM}
                  onChange={(e) => setArrayOffsetYM(Number(e.target.value))}
                  className="w-full accent-sky-700 cursor-pointer"
                />
              </div>
            </div>
          </div>

          {/* Jordan Solar Angles & Sun Sweep */}
          <div className="pt-2.5 border-t border-slate-200 space-y-2">
            <div className="flex items-center justify-between">
              <span className="font-bold text-slate-800">3. زوايا الشمس في الأردن</span>
              <button
                type="button"
                onClick={() => setIsPlaying((p) => !p)}
                className="inline-flex items-center gap-1 px-2 py-1 text-[11px] font-bold bg-slate-900 text-white rounded-md hover:bg-slate-800 cursor-pointer"
              >
                {isPlaying ? (
                  <>
                    <Pause className="w-3 h-3" aria-hidden="true" />
                    <span>إيقاف</span>
                  </>
                ) : (
                  <>
                    <Play className="w-3 h-3 text-amber-400" aria-hidden="true" />
                    <span>تحريك الشمس</span>
                  </>
                )}
              </button>
            </div>

            <div className="grid grid-cols-3 gap-1">
              {SEASON_ITEMS.map((s) => (
                <button
                  key={s.id}
                  type="button"
                  onClick={() => setSeason(s.id)}
                  className={`py-1 px-1 text-[10px] font-bold rounded-md border cursor-pointer truncate ${
                    season === s.id
                      ? 'bg-amber-100 border-amber-400 text-amber-950'
                      : 'bg-white border-slate-200 text-slate-600 hover:border-slate-300'
                  }`}
                  title={s.labelAr}
                >
                  {s.shortAr}
                </button>
              ))}
            </div>

            <div>
              <div className="flex justify-between text-[11px] text-slate-600 mb-1">
                <span>الساعة الشمسية</span>
                <strong className="font-mono-num text-amber-800">{formatSolarHour(solarHour)}</strong>
              </div>
              <input
                type="range"
                min={6.5}
                max={17.5}
                step={0.25}
                value={solarHour}
                onChange={(e) => {
                  setIsPlaying(false);
                  setSolarHour(Number(e.target.value));
                }}
                className="w-full accent-amber-600 cursor-pointer"
                aria-label="الساعة الشمسية"
              />
            </div>
          </div>
        </div>

        {/* Interactive 1m x 1m Roof Grid Canvas */}
        <div className="lg:col-span-8 space-y-2.5">
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-600">
            <span className="font-bold text-slate-900">
              شبكة مساحة السطح ({safeW}م × {safeD}م · {gridEval.totalRoofAreaM2} م²)
            </span>
            <span className="font-mono-num text-[11px] text-slate-500">
              {hoverCoords
                ? `إحداثي المربع: X=${hoverCoords.gx + 1}م · Y=${hoverCoords.gy + 1}م`
                : 'انقر أو اسحب بالماوس لرسم الكتل على الشبكة'}
            </span>
          </div>

          <div
            dir="ltr"
            className="relative bg-slate-100 border border-slate-200 rounded-xl p-3 sm:p-4 select-none"
          >
            <div className="flex items-center justify-between text-[11px] font-bold text-slate-600 mb-1.5 px-4">
              <span>NW</span>
              <span className="text-slate-900">شمال N · 0°</span>
              <span className="font-mono-num text-amber-800 flex items-center gap-1">
                <Sun className="w-3.5 h-3.5 text-amber-600" aria-hidden="true" />
                <span>
                  {snapshot.solarPos.isDaylight
                    ? `سمت ${snapshot.solarPos.azimuthDeg}°`
                    : 'ليل'}
                </span>
              </span>
            </div>

            <div className="flex items-center gap-1.5">
              <div className="text-[10px] font-bold text-slate-600 shrink-0">غرب W</div>

              <div
                className="relative flex-1 bg-white border-2 border-slate-400 rounded-md overflow-hidden touch-none cursor-crosshair"
                style={{ aspectRatio: `${safeW} / ${safeD}` }}
                onPointerLeave={() => setHoverCoords(null)}
              >
                <div
                  className="grid w-full h-full"
                  style={{
                    gridTemplateColumns: `repeat(${safeW}, minmax(0, 1fr))`,
                    gridTemplateRows: `repeat(${safeD}, minmax(0, 1fr))`,
                  }}
                >
                  {Array.from({ length: safeD }).map((_, gy) =>
                    Array.from({ length: safeW }).map((__, gx) => {
                      const blk = blockMap.get(`${gx},${gy}`);
                      const isPv = gridEval.pvCellMask[gy]?.[gx] ?? false;
                      const isShaded = gridEval.shadedRoofCells[gy]?.[gx] ?? false;
                      const meta = blk ? getBlockMeta(blk.kind) : null;

                      let cellClass = 'bg-white hover:bg-amber-50';
                      if (blk && meta) {
                        cellClass = `${meta.cellFill} ${meta.cellBorder}`;
                      } else if (isPv && isShaded) {
                        cellClass = 'bg-rose-600/85 text-white';
                      } else if (isPv) {
                        cellClass = 'bg-blue-900/85 text-blue-100';
                      } else if (isShaded) {
                        cellClass = 'bg-slate-700/35';
                      }

                      return (
                        <button
                          key={`${gx}-${gy}`}
                          type="button"
                          onPointerDown={(e) => {
                            e.preventDefault();
                            setIsPointerPainting(true);
                            lastPaintedKeyRef.current = null;
                            paintCell(gx, gy);
                          }}
                          onPointerEnter={() => {
                            setHoverCoords({ gx, gy });
                            if (isPointerPainting) {
                              paintCell(gx, gy);
                            }
                          }}
                          title={
                            blk
                              ? `${meta?.labelAr} (${blk.heightM}م) في [${gx + 1}, ${gy + 1}]`
                              : isPv
                                ? isShaded
                                  ? `خلية ألواح مظللة [${gx + 1}, ${gy + 1}]`
                                  : `خلية ألواح شمسية [${gx + 1}, ${gy + 1}]`
                                : `مساحة فارغة 1م² [${gx + 1}, ${gy + 1}]`
                          }
                          className={`border border-slate-200/75 flex flex-col items-center justify-center text-[9px] leading-none font-mono-num transition-colors ${cellClass}`}
                        >
                          {blk && meta ? (
                            <>
                              <span className="font-bold">{meta.shortGlyph}</span>
                              <span className="text-[7px] opacity-90">{blk.heightM}</span>
                            </>
                          ) : isPv ? (
                            <span className="text-[8px] font-bold opacity-75">
                              {isShaded ? '!' : 'PV'}
                            </span>
                          ) : null}
                        </button>
                      );
                    })
                  )}
                </div>

                {/* Shadow Polygon Projection + Sun Vector Overlay */}
                <svg
                  viewBox={`0 0 ${safeW} ${safeD}`}
                  className="absolute inset-0 w-full h-full pointer-events-none"
                  aria-hidden="true"
                >
                  {snapshot.castShadows.map((sh) => (
                    <polygon
                      key={sh.obstacleId}
                      points={sh.polygon.map((p) => `${p.x},${p.y}`).join(' ')}
                      fill="#0f172a"
                      fillOpacity="0.24"
                      stroke="#0f172a"
                      strokeOpacity="0.32"
                      strokeWidth="0.04"
                    />
                  ))}

                  <rect
                    x={snapshot.arrayBounds.x1}
                    y={snapshot.arrayBounds.y1}
                    width={snapshot.arrayBounds.x2 - snapshot.arrayBounds.x1}
                    height={snapshot.arrayBounds.y2 - snapshot.arrayBounds.y1}
                    fill="none"
                    stroke="#0284c7"
                    strokeWidth="0.08"
                    strokeDasharray="0.2 0.12"
                  />

                  {snapshot.solarPos.isDaylight && (
                    <g>
                      <line
                        x1={safeW / 2 + sunVecX * (Math.min(safeW, safeD) * 0.42)}
                        y1={safeD / 2 + sunVecY * (Math.min(safeW, safeD) * 0.42)}
                        x2={safeW / 2}
                        y2={safeD / 2}
                        stroke="#f59e0b"
                        strokeWidth="0.11"
                        strokeDasharray="0.22 0.14"
                      />
                      <circle
                        cx={safeW / 2 + sunVecX * (Math.min(safeW, safeD) * 0.42)}
                        cy={safeD / 2 + sunVecY * (Math.min(safeW, safeD) * 0.42)}
                        r="0.28"
                        fill="#f59e0b"
                        stroke="#ffffff"
                        strokeWidth="0.06"
                      />
                    </g>
                  )}
                </svg>
              </div>

              <div className="text-[10px] font-bold text-slate-600 shrink-0">شرق E</div>
            </div>

            <div className="text-center text-[11px] font-extrabold text-amber-800 mt-1.5">
              جنوب S · 180° (اتجاه استقبال الشمس القياسي في الأردن)
            </div>
          </div>

          <div
            dir="rtl"
            className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-600 px-1"
          >
            <div className="flex flex-wrap items-center gap-3">
              <span className="inline-flex items-center gap-1">
                <span className="w-2.5 h-2.5 bg-sky-500 inline-block" />
                <span>خزان مياه</span>
              </span>
              <span className="inline-flex items-center gap-1">
                <span className="w-2.5 h-2.5 bg-slate-700 inline-block" />
                <span>غرفة درج</span>
              </span>
              <span className="inline-flex items-center gap-1">
                <span className="w-2.5 h-2.5 bg-amber-700 inline-block" />
                <span>بناء مجاور</span>
              </span>
              <span className="inline-flex items-center gap-1">
                <span className="w-2.5 h-2.5 bg-blue-900 inline-block" />
                <span>مصفوفة الألواح (PV)</span>
              </span>
              <span className="inline-flex items-center gap-1">
                <span className="w-2.5 h-2.5 bg-rose-600 inline-block" />
                <span>ألواح مظللة</span>
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* Auto-sync Weighted Shading Loss Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 bg-slate-900 text-white rounded-xl px-4 py-3 text-xs">
        <div className="flex items-center gap-2">
          <CheckCircle2
            className={`w-4 h-4 shrink-0 ${isSynced ? 'text-emerald-400' : 'text-amber-400'}`}
            aria-hidden="true"
          />
          <span>
            {gridBlocks.length === 0
              ? 'ارسم كتلاً على الشبكة أو اختر نموذجاً جاهزاً لحساب معامل الفاقد المرجّح وتحديث الحاسبة تلقائياً.'
              : isSynced
                ? `تم تحديث معامل الفاقد المرجّح (shadingLossPct = ${snapshot.annualWeightedShadingLossPct}%) تلقائياً في الحاسبة.`
                : `معامل الفاقد المرجّح المحسوب ${snapshot.annualWeightedShadingLossPct}% (المعتمد حالياً بالحاسبة ${activeShadingLossPct}%).`}
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <label className="inline-flex items-center gap-1.5 text-slate-200 cursor-pointer select-none">
            <input
              type="checkbox"
              checked={autoSync}
              onChange={(e) => setAutoSync(e.target.checked)}
              className="accent-amber-400 cursor-pointer"
            />
            <span>تحديث تلقائي لقيمة shadingLossPct</span>
          </label>

          {!isSynced && (
            <button
              type="button"
              onClick={() => onApplyShadingLoss(snapshot.annualWeightedShadingLossPct)}
              className="px-3.5 py-1.5 font-bold text-slate-950 bg-amber-400 hover:bg-amber-500 rounded-lg cursor-pointer whitespace-nowrap"
            >
              اعتماد {snapshot.annualWeightedShadingLossPct}% الآن
            </button>
          )}
        </div>
      </div>
    </div>
  );
};

export default ShadingMapper;

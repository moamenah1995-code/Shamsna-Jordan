import React, { Suspense, lazy, useEffect, useMemo, useRef, useState } from 'react';
import { toJpeg } from 'html-to-image';
import { jsPDF } from 'jspdf';
import {
  AlertTriangle,
  Building2,
  CheckCircle2,
  Compass,
  Download,
  Droplets,
  Layers,
  LayoutGrid,
  Loader2,
  Pause,
  Play,
  Plus,
  RotateCcw,
  SlidersHorizontal,
  Sun,
  Trash2,
  Zap,
} from 'lucide-react';
import { formatJod, formatNumber } from '../utils/calculatorEngine';
import {
  CardinalDirection4,
  RoofTankObstacle,
  SeasonProfileId,
  ShadingPresetId,
  ShadingSimulationConfig,
  ShadingSimulationUserState,
  createDefaultShadingState,
  createPresetShadingState,
  formatSolarHour,
  runShadingSimulation,
} from '../utils/solarShadingSimulation';
import {
  renderProceduralSunPathSnapshot,
  setLatestShading3dSnapshot,
} from '../utils/shadingReportExport';

import { ShadingMapper } from './ShadingMapper';
import { SeasonalShadingAnalytics } from './SeasonalShadingAnalytics';
import { ShadingAnalysisReportSection } from './ShadingAnalysisReportSection';
import type { RoofShading3DViewportHandle } from './RoofShading3DViewport';

const RoofShading3DViewport = lazy(() =>
  import('./RoofShading3DViewport').then((m) => ({ default: m.RoofShading3DViewport }))
);

export interface ShadingSimulatorInputAdapter {
  mountingType: 'rooftop' | 'elevated';
  azimuthDeg?: number;
  tiltDeg?: number;
  shadingLossPct?: number;
  hasPartialShading?: boolean;
  availableRoofAreaM2?: number | null;
  shadingSimConfig?: ShadingSimulationUserState;
}

export interface ShadingSimulatorResultAdapter {
  governorate: {
    nameAr: string;
    lat: number;
    optimalTiltDeg: number;
  };
  requiredAreaM2: number;
  panelCount: number;
  panelWattage: number;
  systemSizeKwp: number;
  annualGenerationKwh: number;
  performanceRatio: number;
  effectiveTariffJod?: number;
  thermalPrBreakdown: {
    baseSystemPrPct: number;
  };
}

interface RoofShadingSimulatorProps {
  input: ShadingSimulatorInputAdapter;
  result: ShadingSimulatorResultAdapter;
  onChangeInput: (patch: Partial<ShadingSimulatorInputAdapter>) => void;
  compactHeader?: boolean;
}

type ViewMode = 'dual' | '2d' | '3d';
type ControlDeckTab = 'tanks_roof' | 'neighbors_4' | 'seasonal_analytics' | 'grid_blocks';
type DragTarget =
  | { kind: 'tank'; id: string }
  | { kind: 'bulkhead' }
  | { kind: 'array'; startPointerX: number; startPointerY: number; startOffX: number; startOffY: number };

const SEASON_LABELS: Array<{ id: SeasonProfileId; labelAr: string; shortAr: string }> = [
  { id: 'winter', labelAr: 'الشتاء (21 ك1)', shortAr: 'الشتاء' },
  { id: 'spring', labelAr: 'الربيع (آذار/نيسان)', shortAr: 'الربيع' },
  { id: 'summer', labelAr: 'الصيف (21 حزيران)', shortAr: 'الصيف' },
  { id: 'autumn', labelAr: 'الخريف (أيلول/تشرين)', shortAr: 'الخريف' },
];

const NEIGHBOR_DIRECTIONS: Array<{
  dir: CardinalDirection4;
  titleAr: string;
  impactHintAr: string;
}> = [
  { dir: 'south', titleAr: 'البناء المجاور جنوباً', impactHintAr: 'الأكثر تأثيراً شتاءً طوال النهار' },
  { dir: 'east', titleAr: 'البناء المجاور شرقاً', impactHintAr: 'يؤثر على إنتاج ساعات الصباح' },
  { dir: 'west', titleAr: 'البناء المجاور غرباً', impactHintAr: 'يؤثر على إنتاج ساعات العصر' },
  { dir: 'north', titleAr: 'البناء المجاور شمالاً', impactHintAr: 'تأثير محدود صيفاً عند الشروق/الغروب' },
];

export const RoofShadingSimulator: React.FC<RoofShadingSimulatorProps> = ({
  input,
  result,
  onChangeInput,
  compactHeader = false,
}) => {
  const [season, setSeason] = useState<SeasonProfileId>('winter');
  const [solarHour, setSolarHour] = useState<number>(10.5);
  const [isPlaying, setIsPlaying] = useState<boolean>(false);
  const [viewMode, setViewMode] = useState<ViewMode>('dual');
  const [deckTab, setDeckTab] = useState<ControlDeckTab>('tanks_roof');
  const [dragTarget, setDragTarget] = useState<DragTarget | null>(null);
  const [isExportingShadingPdf, setIsExportingShadingPdf] = useState(false);
  const [exportSnapshotUrl, setExportSnapshotUrl] = useState<string | null>(null);
  const [shadingPdfError, setShadingPdfError] = useState('');

  const svgRef = useRef<SVGSVGElement | null>(null);
  const viewport3DRef = useRef<RoofShading3DViewportHandle | null>(null);
  const shadingPdfStageRef = useRef<HTMLDivElement | null>(null);

  const simState: ShadingSimulationUserState = useMemo(
    () => input.shadingSimConfig ?? createDefaultShadingState(),
    [input.shadingSimConfig]
  );

  const [selectedTankId, setSelectedTankId] = useState<string | null>(
    () => simState.tanks[0]?.id ?? null
  );

  const updateSimState = (updater: (prev: ShadingSimulationUserState) => ShadingSimulationUserState) => {
    const next = updater(simState);
    onChangeInput({ shadingSimConfig: next });
  };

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
      ...simState,
      latitudeDeg: result.governorate.lat,
      mountingType: input.mountingType,
      requiredAreaM2: result.requiredAreaM2,
      panelCount: result.panelCount,
      panelWattage: result.panelWattage,
      panelAzimuthDeg: input.azimuthDeg ?? 180,
      panelTiltDeg: input.tiltDeg ?? result.governorate.optimalTiltDeg,
    }),
    [
      simState,
      result.governorate.lat,
      result.governorate.optimalTiltDeg,
      result.requiredAreaM2,
      result.panelCount,
      result.panelWattage,
      input.mountingType,
      input.azimuthDeg,
      input.tiltDeg,
    ]
  );

  const snapshot = useMemo(
    () => runShadingSimulation(config, season, solarHour),
    [config, season, solarHour]
  );

  // Auto-sync annual solar-weighted shading loss (all 5 obstacle sources + bypass diodes) into calculator
  useEffect(() => {
    if (
      simState.autoSync &&
      input.shadingLossPct !== snapshot.annualWeightedShadingLossPct
    ) {
      onChangeInput({
        shadingLossPct: snapshot.annualWeightedShadingLossPct,
        hasPartialShading: snapshot.annualWeightedShadingLossPct > 0,
      });
    }
  }, [
    simState.autoSync,
    snapshot.annualWeightedShadingLossPct,
    input.shadingLossPct,
    onChangeInput,
  ]);

  // 2D SVG coordinate frame
  const PAD_X = 3.6;
  const PAD_Y = 3.2;
  const VB_W = simState.roofWidthM + PAD_X * 2;
  const VB_H = simState.roofDepthM + PAD_Y * 2;
  const toSvgX = (xM: number) => xM + PAD_X;
  const toSvgY = (yM: number) => yM + PAD_Y;

  const clientToRoofMeters = (clientX: number, clientY: number) => {
    if (!svgRef.current) return { x: 0, y: 0 };
    const rect = svgRef.current.getBoundingClientRect();
    const normX = (clientX - rect.left) / rect.width;
    const normY = (clientY - rect.top) / rect.height;
    return {
      x: normX * VB_W - PAD_X,
      y: normY * VB_H - PAD_Y,
    };
  };

  const handleSvgPointerMove = (e: React.PointerEvent<SVGSVGElement>) => {
    if (!dragTarget) return;
    const roofPt = clientToRoofMeters(e.clientX, e.clientY);

    if (dragTarget.kind === 'tank') {
      updateSimState((prev) => ({
        ...prev,
        tanks: prev.tanks.map((t) => {
          if (t.id !== dragTarget.id) return t;
          const halfW = t.widthM / 2 + 0.3;
          const halfD = (t.shape === 'cylinder' ? t.widthM : t.depthM) / 2 + 0.3;
          const clampedX = Math.max(halfW, Math.min(prev.roofWidthM - halfW, roofPt.x));
          const clampedY = Math.max(halfD, Math.min(prev.roofDepthM - halfD, roofPt.y));
          return {
            ...t,
            xM: Number(clampedX.toFixed(1)),
            yM: Number(clampedY.toFixed(1)),
          };
        }),
      }));
    } else if (dragTarget.kind === 'bulkhead') {
      updateSimState((prev) => {
        const halfW = prev.bulkhead.widthM / 2 + 0.25;
        const halfD = prev.bulkhead.depthM / 2 + 0.25;
        const clampedX = Math.max(halfW, Math.min(prev.roofWidthM - halfW, roofPt.x));
        const clampedY = Math.max(halfD, Math.min(prev.roofDepthM - halfD, roofPt.y));
        return {
          ...prev,
          bulkhead: {
            ...prev.bulkhead,
            xM: Number(clampedX.toFixed(1)),
            yM: Number(clampedY.toFixed(1)),
          },
        };
      });
    } else if (dragTarget.kind === 'array') {
      const dx = roofPt.x - dragTarget.startPointerX;
      const dy = roofPt.y - dragTarget.startPointerY;
      updateSimState((prev) => ({
        ...prev,
        arrayOffsetXM: Number(
          Math.max(-prev.roofWidthM * 0.35, Math.min(prev.roofWidthM * 0.35, dragTarget.startOffX + dx)).toFixed(1)
        ),
        arrayOffsetYM: Number(
          Math.max(-1.2, Math.min(prev.roofDepthM * 0.45, dragTarget.startOffY + dy)).toFixed(1)
        ),
      }));
    }
  };

  const stopDragging = () => setDragTarget(null);

  const applyPreset = (presetId: ShadingPresetId) => {
    const next = createPresetShadingState(presetId);
    next.autoSync = simState.autoSync;
    const snap = runShadingSimulation({ ...config, ...next }, season, solarHour);
    onChangeInput({
      shadingSimConfig: next,
      ...(simState.autoSync
        ? {
            shadingLossPct: snap.annualWeightedShadingLossPct,
            hasPartialShading: snap.annualWeightedShadingLossPct > 0,
          }
        : {}),
    });
    setSelectedTankId(next.tanks[0]?.id ?? null);
  };

  const resetAll = () => {
    setSeason('winter');
    setSolarHour(10.5);
    setIsPlaying(false);
    applyPreset('standard_amman');
  };

  const handleAddTank = () => {
    if (simState.tanks.length >= 6) return;
    const newId = `tank-${Date.now().toString().slice(-4)}`;
    const idx = simState.tanks.length + 1;
    const newTank: RoofTankObstacle = {
      id: newId,
      labelAr: `خزان مياه ${idx}`,
      enabled: true,
      shape: idx % 2 === 0 ? 'rect' : 'cylinder',
      xM: Number(Math.min(simState.roofWidthM - 1.5, 2.5 + idx * 1.4).toFixed(1)),
      yM: Number(Math.max(2.0, simState.roofDepthM - 2.6).toFixed(1)),
      widthM: 1.5,
      depthM: 1.5,
      heightM: 2.0,
      standHeightM: 0.4,
    };
    updateSimState((prev) => ({ ...prev, tanks: [...prev.tanks, newTank] }));
    setSelectedTankId(newId);
  };

  const handleDeleteTank = (tankId: string) => {
    if (simState.tanks.length <= 1) return;
    updateSimState((prev) => {
      const remaining = prev.tanks.filter((t) => t.id !== tankId);
      if (selectedTankId === tankId) {
        setSelectedTankId(remaining[0]?.id ?? null);
      }
      return { ...prev, tanks: remaining };
    });
  };

  const selectedTank = simState.tanks.find((t) => t.id === selectedTankId) ?? simState.tanks[0] ?? null;

  // 2D Sun Orb Coordinates
  const sunAzRad = (snapshot.solarPos.azimuthDeg * Math.PI) / 180;
  const sunOrbitR = Math.max(simState.roofWidthM, simState.roofDepthM) * 0.56 + 1.5;
  const roofCenterSvgX = toSvgX(simState.roofWidthM / 2);
  const roofCenterSvgY = toSvgY(simState.roofDepthM / 2);
  const sunOrbX = roofCenterSvgX + sunOrbitR * Math.sin(sunAzRad);
  const sunOrbY = roofCenterSvgY - sunOrbitR * Math.cos(sunAzRad);

  const isSynced = (input.shadingLossPct ?? 0) === snapshot.annualWeightedShadingLossPct;

  const handleExportShadingPdf = async () => {
    if (isExportingShadingPdf) return;
    setShadingPdfError('');

    const liveCapture = viewport3DRef.current?.captureSnapshot() ?? null;
    const resolvedCapture =
      liveCapture ?? renderProceduralSunPathSnapshot(config, snapshot, season, solarHour);

    if (liveCapture) {
      setLatestShading3dSnapshot({
        dataUrl: liveCapture,
        season,
        solarHour,
        capturedAt: Date.now(),
      });
    }
    setExportSnapshotUrl(resolvedCapture);
    setIsExportingShadingPdf(true);

    try {
      if (document.fonts?.ready) {
        await document.fonts.ready;
      }
      await new Promise((resolve) => setTimeout(resolve, 420));

      const stageEl = shadingPdfStageRef.current;
      if (!stageEl) {
        throw new Error('تعذر تجهيز صفحة تقرير الظلال للطباعة.');
      }

      const dataUrl = await toJpeg(stageEl, {
        quality: 0.94,
        pixelRatio: 2,
        backgroundColor: '#ffffff',
        width: 794,
        cacheBust: false,
      });

      const pdf = new jsPDF({
        orientation: 'portrait',
        unit: 'mm',
        format: 'a4',
        compress: true,
      });

      const pageW = 210;
      const pageH = 297;
      const imgProps = pdf.getImageProperties(dataUrl);
      const naturalH = (imgProps.height * pageW) / imgProps.width;
      let renderW = pageW;
      let renderH = naturalH;
      let xOffset = 0;

      if (naturalH > pageH) {
        const ratio = pageH / naturalH;
        renderH = pageH;
        renderW = pageW * ratio;
        xOffset = (pageW - renderW) / 2;
      }

      pdf.addImage(dataUrl, 'JPEG', xOffset, 0, renderW, renderH, undefined, 'FAST');
      pdf.save(`shamsna-3d-shading-report-${result.governorate.nameAr}.pdf`);
    } catch (err) {
      console.error('3D Shading PDF export failed:', err);
      setShadingPdfError('تعذر توليد ملف PDF لتقرير الظلال حالياً، يرجى المحاولة مرة أخرى.');
    } finally {
      setIsExportingShadingPdf(false);
    }
  };

  return (
    <div className="space-y-5">
      {/* Header, Presets, KPI Strip & Auto-Sync Bar */}
      <div className="bg-white border border-slate-200 rounded-2xl p-5 sm:p-6 space-y-4">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <p className="text-xs font-semibold text-amber-700 mb-1 flex items-center gap-1.5">
              <Sun className="w-3.5 h-3.5" aria-hidden="true" />
              <span>
                استوديو محاكاة الظلال ثنائي وثلاثي الأبعاد ({result.governorate.nameAr} · {result.governorate.lat.toFixed(2)}°N)
              </span>
            </p>
            <h3 className={`font-display font-extrabold text-slate-900 ${compactHeader ? 'text-base sm:text-lg' : 'text-lg sm:text-xl'}`}>
              محاكي مسار الشمس وظلال الخزانات وبيت الدرج والأبنية المجاورة
            </h3>
            <p className="text-xs text-slate-600 mt-1">
              اسحب خزانات المياه أو بيت الدرج أو مصفوفة الألواح على المخطط ثنائي الأبعاد وشاهد الإسقاط ثلاثي الأبعاد والدايودات تتحدث لحظياً.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            <button
              type="button"
              onClick={() => applyPreset('standard_amman')}
              className="px-2.5 py-1.5 text-xs font-semibold rounded-lg border border-slate-200 bg-slate-50 hover:bg-slate-100 text-slate-700 cursor-pointer whitespace-nowrap"
            >
              سطح عمّاني قياسي
            </button>
            <button
              type="button"
              onClick={() => applyPreset('dense_urban')}
              className="px-2.5 py-1.5 text-xs font-semibold rounded-lg border border-amber-200 bg-amber-50/70 hover:bg-amber-100/70 text-amber-950 cursor-pointer whitespace-nowrap"
            >
              عمارة محاطة (4 جهات)
            </button>
            <button
              type="button"
              onClick={() => applyPreset('aqaba_coastal')}
              className="px-2.5 py-1.5 text-xs font-semibold rounded-lg border border-sky-200 bg-sky-50/70 hover:bg-sky-100/70 text-sky-950 cursor-pointer whitespace-nowrap"
            >
              سطح واسع / العقبة
            </button>
            <button
              type="button"
              onClick={() => applyPreset('open_roof')}
              className="px-2.5 py-1.5 text-xs font-semibold rounded-lg border border-emerald-200 bg-emerald-50/60 hover:bg-emerald-100/60 text-emerald-900 cursor-pointer whitespace-nowrap"
            >
              سطح مفتوح (0%)
            </button>
          </div>
        </div>

        {/* Tabular KPI Strip */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-2 border-t border-slate-100">
          <div className="bg-slate-50 border border-slate-200 rounded-xl p-3">
            <div className="text-[11px] text-slate-500">معامل الفواقد السنوي المرجّح</div>
            <div className="font-mono-num text-xl font-extrabold text-amber-700 mt-0.5 tabular-nums">
              {snapshot.annualWeightedShadingLossPct}%
            </div>
            <div className="text-[10px] text-slate-500 tabular-nums">
              المعتمد بالحاسبة: {input.shadingLossPct ?? 0}%
            </div>
          </div>

          <div className="bg-slate-50 border border-slate-200 rounded-xl p-3">
            <div className="text-[11px] text-slate-500">الفاقد الكهربائي ({formatSolarHour(solarHour)})</div>
            <div className="font-mono-num text-xl font-extrabold text-slate-900 mt-0.5 tabular-nums">
              {snapshot.instantEffectiveLossPct}%
            </div>
            <div className="text-[10px] text-slate-500 tabular-nums">
              ظل هندسي {snapshot.instantShadedPct}% · {snapshot.numberOfStrings} سلاسل
            </div>
          </div>

          <div className="bg-slate-50 border border-slate-200 rounded-xl p-3">
            <div className="text-[11px] text-slate-500">زاوية الشمس الحالية</div>
            <div className="font-mono-num text-base font-extrabold text-slate-900 mt-0.5 tabular-nums">
              {snapshot.solarPos.isDaylight
                ? `ارتفاع ${snapshot.solarPos.altitudeDeg}°`
                : 'ما بعد الغروب'}
            </div>
            <div className="text-[10px] font-mono-num text-slate-500 tabular-nums">
              السمت: {snapshot.solarPos.azimuthDeg}°
            </div>
          </div>

          <div className="bg-slate-50 border border-slate-200 rounded-xl p-3">
            <div className="text-[11px] text-slate-500">ارتداد الأمان خلف الخزان شتاءً</div>
            <div className="font-mono-num text-xl font-extrabold text-emerald-700 mt-0.5 tabular-nums">
              ≥ {snapshot.recommendedTankClearanceM} م
            </div>
            <div className="text-[10px] font-mono-num text-slate-500 tabular-nums">
              خلف بيت الدرج: ≥ {snapshot.recommendedBulkheadClearanceM} م
            </div>
          </div>
        </div>

        {/* Always-Visible 4-Season Shading Loss Bar */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
          {snapshot.seasonalDetails.map((sd) => {
            const isSel = season === sd.season;
            return (
              <button
                key={sd.season}
                type="button"
                onClick={() => setSeason(sd.season)}
                className={`flex items-center justify-between px-3 py-2 rounded-xl border text-xs transition-colors cursor-pointer ${
                  isSel
                    ? 'bg-amber-50 border-amber-400 text-amber-950 font-extrabold'
                    : 'bg-white border-slate-200 text-slate-700 hover:border-slate-300'
                }`}
              >
                <span>فقد {sd.shortAr}</span>
                <span className="font-mono-num font-extrabold tabular-nums">
                  {sd.electricalLossPct}%
                </span>
              </button>
            );
          })}
        </div>

        {/* Auto-Sync Bar */}
        <div className="flex flex-wrap items-center justify-between gap-3 bg-slate-900 text-white rounded-xl px-4 py-3">
          <div className="text-xs sm:text-sm flex items-center gap-2">
            {isSynced ? (
              <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" aria-hidden="true" />
            ) : (
              <AlertTriangle className="w-4 h-4 text-amber-400 shrink-0" aria-hidden="true" />
            )}
            <span>
              {isSynced
                ? `تحديث فوري فعّال: PR أساسي ${result.thermalPrBreakdown.baseSystemPrPct}% − فاقد الظلال ${snapshot.annualWeightedShadingLossPct}% = PR فعال ${Math.round(result.performanceRatio * 100)}% (إنتاج ${formatJod(result.annualGenerationKwh)} kWh/سنة).`
                : `تقدير المحاكي ${snapshot.annualWeightedShadingLossPct}% بينما القيمة المثبتة يدوياً بالحاسبة ${input.shadingLossPct ?? 0}% (PR فعال = ${Math.round(result.performanceRatio * 100)}%).`}
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <label className="inline-flex items-center gap-1.5 text-xs text-slate-200 cursor-pointer select-none">
              <input
                type="checkbox"
                checked={simState.autoSync}
                onChange={(e) =>
                  updateSimState((prev) => ({ ...prev, autoSync: e.target.checked }))
                }
                className="accent-amber-400 rounded cursor-pointer"
              />
              <span>تحديث تلقائي مع السلاسل والدايود</span>
            </label>

            {!isSynced && (
              <button
                type="button"
                onClick={() =>
                  onChangeInput({ shadingLossPct: snapshot.annualWeightedShadingLossPct })
                }
                className="px-3.5 py-1.5 text-xs font-bold text-slate-950 bg-amber-400 hover:bg-amber-500 rounded-lg transition-colors whitespace-nowrap cursor-pointer"
              >
                اعتماد {snapshot.annualWeightedShadingLossPct}% الآن
              </button>
            )}

            <button
              type="button"
              onClick={() => void handleExportShadingPdf()}
              disabled={isExportingShadingPdf}
              className="inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-bold text-white bg-emerald-600 hover:bg-emerald-700 disabled:opacity-65 rounded-lg transition-colors whitespace-nowrap cursor-pointer"
            >
              {isExportingShadingPdf ? (
                <>
                  <Loader2 className="w-3.5 h-3.5 animate-spin" aria-hidden="true" />
                  <span>جاري تصدير تقرير الظلال...</span>
                </>
              ) : (
                <>
                  <Download className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>تصدير تقرير الظلال 3D (PDF)</span>
                </>
              )}
            </button>
          </div>
        </div>

        {shadingPdfError && (
          <div className="bg-rose-50 border border-rose-200 text-rose-800 text-xs rounded-xl px-3.5 py-2.5">
            {shadingPdfError}
          </div>
        )}
      </div>

      {/* Dual 2D CAD + 3D Sun-Path Stage */}
      <div className="bg-white border border-slate-200 rounded-2xl p-4 sm:p-5 space-y-4">
        {/* Top Stage Toolbar: View Mode + Seasons + Play/Pause */}
        <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-slate-100">
          <div className="flex flex-wrap items-center gap-2">
            {/* Dual / 2D / 3D Switch */}
            <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-xl">
              {(
                [
                  { id: 'dual', label: 'عرض مزدوج 2D + 3D' },
                  { id: '2d', label: 'مخطط 2D' },
                  { id: '3d', label: 'مشهد 3D' },
                ] as Array<{ id: ViewMode; label: string }>
              ).map((vm) => (
                <button
                  key={vm.id}
                  type="button"
                  onClick={() => setViewMode(vm.id)}
                  className={`px-2.5 py-1.5 text-xs font-bold rounded-lg transition-all whitespace-nowrap cursor-pointer ${
                    viewMode === vm.id
                      ? 'bg-slate-900 text-white shadow-sm'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {vm.label}
                </button>
              ))}
            </div>

            {/* Season Profile Selector */}
            <div className="flex flex-wrap gap-1 p-1 bg-slate-100 rounded-xl">
              {SEASON_LABELS.map((s) => (
                <button
                  key={s.id}
                  type="button"
                  onClick={() => setSeason(s.id)}
                  className={`px-2.5 py-1.5 text-xs font-semibold rounded-lg transition-all whitespace-nowrap cursor-pointer ${
                    season === s.id
                      ? 'bg-white text-slate-900 shadow-sm'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {s.labelAr}
                </button>
              ))}
            </div>
          </div>

          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => setIsPlaying((p) => !p)}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-bold bg-slate-900 text-white hover:bg-slate-800 rounded-lg transition-colors whitespace-nowrap cursor-pointer"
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

        {/* Synchronized Dual Viewports */}
        <div
          className={`grid gap-4 items-stretch ${
            viewMode === 'dual' ? 'grid-cols-1 lg:grid-cols-2' : 'grid-cols-1'
          }`}
        >
          {/* PANE 1: Interactive 2D CAD Blueprint */}
          {(viewMode === 'dual' || viewMode === '2d') && (
            <div className="flex flex-col space-y-2">
              <div className="flex items-center justify-between text-xs text-slate-600 px-1">
                <span className="font-bold text-slate-900">
                  المخطط الهندسي التفاعلي (2D CAD · {simState.roofWidthM}×{simState.roofDepthM} م)
                </span>
                <span className="text-[11px] text-slate-500">
                  اسحب الخزانات أو بيت الدرج أو الألواح مباشرة
                </span>
              </div>

              <div className="relative rounded-xl border border-slate-200 bg-slate-50 overflow-hidden select-none flex-1 flex items-center">
                <svg
                  ref={svgRef}
                  viewBox={`0 0 ${VB_W} ${VB_H}`}
                  onPointerMove={handleSvgPointerMove}
                  onPointerUp={stopDragging}
                  onPointerLeave={stopDragging}
                  className={`w-full h-full max-h-[430px] block touch-none ${
                    dragTarget ? 'cursor-grabbing' : 'cursor-default'
                  }`}
                  role="img"
                  aria-label="مخطط هندسي ثنائي الأبعاد للسطح يوضح الخزانات وبيت الدرج والأبنية المجاورة والظلال الحية"
                >
                  <defs>
                    <pattern id="roof-meter-grid-v2" width="1" height="1" patternUnits="userSpaceOnUse">
                      <path d="M 1 0 L 0 0 0 1" fill="none" stroke="#e2e8f0" strokeWidth="0.045" />
                    </pattern>
                    <pattern
                      id="shade-hatch-v2"
                      width="0.45"
                      height="0.45"
                      patternUnits="userSpaceOnUse"
                      patternTransform="rotate(45)"
                    >
                      <line
                        x1="0"
                        y1="0"
                        x2="0"
                        y2="0.45"
                        stroke="#0f172a"
                        strokeWidth="0.09"
                        strokeOpacity="0.32"
                      />
                    </pattern>
                  </defs>

                  <rect x="0" y="0" width={VB_W} height={VB_H} fill="#f8fafc" />

                  {/* Compass Labels */}
                  <text
                    x={toSvgX(simState.roofWidthM / 2)}
                    y={0.95}
                    textAnchor="middle"
                    fontSize="0.52"
                    fontWeight="700"
                    fill="#475569"
                  >
                    شمال N · 0°
                  </text>
                  <text
                    x={toSvgX(simState.roofWidthM / 2)}
                    y={VB_H - 0.55}
                    textAnchor="middle"
                    fontSize="0.52"
                    fontWeight="700"
                    fill="#b45309"
                  >
                    جنوب S · 180°
                  </text>
                  <text
                    x={VB_W - 1.15}
                    y={toSvgY(simState.roofDepthM / 2)}
                    textAnchor="middle"
                    fontSize="0.48"
                    fontWeight="700"
                    fill="#475569"
                  >
                    شرق E
                  </text>
                  <text
                    x={1.15}
                    y={toSvgY(simState.roofDepthM / 2)}
                    textAnchor="middle"
                    fontSize="0.48"
                    fontWeight="700"
                    fill="#475569"
                  >
                    غرب W
                  </text>

                  {/* 4-Sided Neighbor Building Footprints */}
                  {(['south', 'north', 'east', 'west'] as CardinalDirection4[]).map((dir) => {
                    const nb = simState.neighbors[dir];
                    if (!nb || !nb.enabled) return null;
                    const cov = Math.max(0.35, Math.min(1, nb.coveragePct / 100));
                    const d = Math.min(2.6, Math.max(1.0, nb.distanceM));
                    if (dir === 'south') {
                      const span = simState.roofWidthM * cov;
                      const mx = (simState.roofWidthM - span) / 2;
                      return (
                        <g key={dir}>
                          <rect
                            x={toSvgX(mx)}
                            y={toSvgY(simState.roofDepthM + Math.min(1.6, d * 0.35))}
                            width={span}
                            height={1.4}
                            fill="#94a3b8"
                            stroke="#475569"
                            strokeWidth="0.08"
                            rx="0.12"
                          />
                          <text
                            x={toSvgX(simState.roofWidthM / 2)}
                            y={toSvgY(simState.roofDepthM + Math.min(1.6, d * 0.35) + 0.88)}
                            textAnchor="middle"
                            fontSize="0.46"
                            fontWeight="700"
                            fill="#ffffff"
                          >
                            جار جنوبي (+{nb.heightAboveRoofM}م / {nb.distanceM}م)
                          </text>
                        </g>
                      );
                    }
                    if (dir === 'north') {
                      const span = simState.roofWidthM * cov;
                      const mx = (simState.roofWidthM - span) / 2;
                      return (
                        <g key={dir}>
                          <rect
                            x={toSvgX(mx)}
                            y={toSvgY(-Math.min(1.6, d * 0.35) - 1.35)}
                            width={span}
                            height={1.35}
                            fill="#94a3b8"
                            stroke="#475569"
                            strokeWidth="0.08"
                            rx="0.12"
                          />
                          <text
                            x={toSvgX(simState.roofWidthM / 2)}
                            y={toSvgY(-Math.min(1.6, d * 0.35) - 0.5)}
                            textAnchor="middle"
                            fontSize="0.44"
                            fontWeight="700"
                            fill="#ffffff"
                          >
                            جار شمالي (+{nb.heightAboveRoofM}م)
                          </text>
                        </g>
                      );
                    }
                    if (dir === 'east') {
                      const span = simState.roofDepthM * cov;
                      const my = (simState.roofDepthM - span) / 2;
                      return (
                        <g key={dir}>
                          <rect
                            x={toSvgX(simState.roofWidthM + Math.min(1.6, d * 0.35))}
                            y={toSvgY(my)}
                            width={1.35}
                            height={span}
                            fill="#94a3b8"
                            stroke="#475569"
                            strokeWidth="0.08"
                            rx="0.12"
                          />
                        </g>
                      );
                    }
                    const span = simState.roofDepthM * cov;
                    const my = (simState.roofDepthM - span) / 2;
                    return (
                      <g key={dir}>
                        <rect
                          x={toSvgX(-Math.min(1.6, d * 0.35) - 1.35)}
                          y={toSvgY(my)}
                          width={1.35}
                          height={span}
                          fill="#94a3b8"
                          stroke="#475569"
                          strokeWidth="0.08"
                          rx="0.12"
                        />
                      </g>
                    );
                  })}

                  {/* Roof Footprint */}
                  <rect
                    x={toSvgX(0)}
                    y={toSvgY(0)}
                    width={simState.roofWidthM}
                    height={simState.roofDepthM}
                    fill="#ffffff"
                    stroke="#64748b"
                    strokeWidth="0.12"
                    rx="0.18"
                  />
                  <rect
                    x={toSvgX(0)}
                    y={toSvgY(0)}
                    width={simState.roofWidthM}
                    height={simState.roofDepthM}
                    fill="url(#roof-meter-grid-v2)"
                  />

                  {/* Parapet Sides */}
                  {simState.parapet.enabled && (
                    <g stroke="#334155" strokeWidth="0.24" strokeLinecap="square">
                      {simState.parapet.sides.north && (
                        <line x1={toSvgX(0)} y1={toSvgY(0)} x2={toSvgX(simState.roofWidthM)} y2={toSvgY(0)} />
                      )}
                      {simState.parapet.sides.south && (
                        <line
                          x1={toSvgX(0)}
                          y1={toSvgY(simState.roofDepthM)}
                          x2={toSvgX(simState.roofWidthM)}
                          y2={toSvgY(simState.roofDepthM)}
                        />
                      )}
                      {simState.parapet.sides.west && (
                        <line x1={toSvgX(0)} y1={toSvgY(0)} x2={toSvgX(0)} y2={toSvgY(simState.roofDepthM)} />
                      )}
                      {simState.parapet.sides.east && (
                        <line
                          x1={toSvgX(simState.roofWidthM)}
                          y1={toSvgY(0)}
                          x2={toSvgX(simState.roofWidthM)}
                          y2={toSvgY(simState.roofDepthM)}
                        />
                      )}
                    </g>
                  )}

                  {/* Cast Shadow Polygons Clipped to Roof Area */}
                  <clipPath id="roof-clip-v2">
                    <rect
                      x={toSvgX(0)}
                      y={toSvgY(0)}
                      width={simState.roofWidthM}
                      height={simState.roofDepthM}
                    />
                  </clipPath>
                  <g clipPath="url(#roof-clip-v2)">
                    {snapshot.castShadows.map((sh) => (
                      <polygon
                        key={sh.obstacleId}
                        points={sh.polygon.map((p) => `${toSvgX(p.x)},${toSvgY(p.y)}`).join(' ')}
                        fill={sh.kind === 'neighbor' ? '#1e293b' : '#334155'}
                        fillOpacity={sh.kind === 'neighbor' ? 0.28 : 0.34}
                        stroke="#0f172a"
                        strokeOpacity="0.22"
                        strokeWidth="0.05"
                      />
                    ))}
                  </g>

                  {/* Draggable PV Solar Array with 3-Substring Bypass Diode Coloring */}
                  <g
                    className="cursor-grab"
                    onPointerDown={(e) => {
                      e.stopPropagation();
                      const pt = clientToRoofMeters(e.clientX, e.clientY);
                      setDragTarget({
                        kind: 'array',
                        startPointerX: pt.x,
                        startPointerY: pt.y,
                        startOffX: simState.arrayOffsetXM,
                        startOffY: simState.arrayOffsetYM,
                      });
                    }}
                  >
                    <rect
                      x={toSvgX(snapshot.arrayBounds.x1 - 0.14)}
                      y={toSvgY(snapshot.arrayBounds.y1 - 0.14)}
                      width={snapshot.arrayBounds.x2 - snapshot.arrayBounds.x1 + 0.28}
                      height={snapshot.arrayBounds.y2 - snapshot.arrayBounds.y1 + 0.28}
                      fill="none"
                      stroke="#0284c7"
                      strokeWidth="0.08"
                      strokeDasharray="0.22 0.14"
                      rx="0.16"
                    />
                    {snapshot.panelCells.map((cell) => {
                      const fill =
                        cell.shadedSubstrings >= 2
                          ? '#dc2626'
                          : cell.shadedSubstrings === 1
                            ? '#d97706'
                            : '#1e3a8a';
                      return (
                        <g key={cell.index}>
                          <rect
                            x={toSvgX(cell.x + 0.04)}
                            y={toSvgY(cell.y + 0.04)}
                            width={Math.max(0.15, cell.w - 0.08)}
                            height={Math.max(0.15, cell.h - 0.08)}
                            fill={fill}
                            fillOpacity={cell.shaded ? 0.92 : 0.88}
                            stroke="#bfdbfe"
                            strokeWidth="0.04"
                            rx="0.06"
                          />
                        </g>
                      );
                    })}
                    <text
                      x={toSvgX((snapshot.arrayBounds.x1 + snapshot.arrayBounds.x2) / 2)}
                      y={toSvgY(snapshot.arrayBounds.y1 - 0.28)}
                      textAnchor="middle"
                      fontSize="0.44"
                      fontWeight="700"
                      fill="#0369a1"
                    >
                      مصفوفة الألواح ({result.systemSizeKwp} kWp · {snapshot.numberOfStrings} سلاسل)
                    </text>
                  </g>

                  {/* Draggable Stairwell / Elevator Bulkhead */}
                  {simState.bulkhead.enabled && (
                    <g
                      className="cursor-grab"
                      onPointerDown={(e) => {
                        e.stopPropagation();
                        setDragTarget({ kind: 'bulkhead' });
                      }}
                    >
                      <rect
                        x={toSvgX(simState.bulkhead.xM - simState.bulkhead.widthM / 2)}
                        y={toSvgY(simState.bulkhead.yM - simState.bulkhead.depthM / 2)}
                        width={simState.bulkhead.widthM}
                        height={simState.bulkhead.depthM}
                        fill="#cbd5e1"
                        stroke="#334155"
                        strokeWidth="0.12"
                        rx="0.14"
                      />
                      <rect
                        x={toSvgX(simState.bulkhead.xM - simState.bulkhead.widthM / 2 + 0.2)}
                        y={toSvgY(simState.bulkhead.yM - simState.bulkhead.depthM / 2 + 0.2)}
                        width={Math.max(0.4, simState.bulkhead.widthM - 0.4)}
                        height={Math.max(0.4, simState.bulkhead.depthM - 0.4)}
                        fill="#94a3b8"
                        fillOpacity="0.4"
                        rx="0.08"
                      />
                      <text
                        x={toSvgX(simState.bulkhead.xM)}
                        y={toSvgY(simState.bulkhead.yM + 0.12)}
                        textAnchor="middle"
                        fontSize="0.44"
                        fontWeight="700"
                        fill="#0f172a"
                      >
                        بيت الدرج ({simState.bulkhead.heightM}م)
                      </text>
                    </g>
                  )}

                  {/* Draggable Water Tanks (Circular & Rectangular) */}
                  {simState.tanks.map((tank) => {
                    if (!tank.enabled) return null;
                    const isSelected = selectedTank?.id === tank.id;
                    const strokeColor = isSelected ? '#d97706' : '#0284c7';
                    return (
                      <g
                        key={tank.id}
                        className="cursor-grab"
                        onPointerDown={(e) => {
                          e.stopPropagation();
                          setSelectedTankId(tank.id);
                          setDragTarget({ kind: 'tank', id: tank.id });
                        }}
                      >
                        {tank.shape === 'cylinder' ? (
                          <circle
                            cx={toSvgX(tank.xM)}
                            cy={toSvgY(tank.yM)}
                            r={tank.widthM / 2}
                            fill="#e0f2fe"
                            stroke={strokeColor}
                            strokeWidth={isSelected ? '0.15' : '0.1'}
                          />
                        ) : (
                          <rect
                            x={toSvgX(tank.xM - tank.widthM / 2)}
                            y={toSvgY(tank.yM - tank.depthM / 2)}
                            width={tank.widthM}
                            height={tank.depthM}
                            fill="#e0f2fe"
                            stroke={strokeColor}
                            strokeWidth={isSelected ? '0.15' : '0.1'}
                            rx="0.15"
                          />
                        )}
                        <text
                          x={toSvgX(tank.xM)}
                          y={toSvgY(tank.yM + (tank.shape === 'cylinder' ? tank.widthM / 2 : tank.depthM / 2) + 0.52)}
                          textAnchor="middle"
                          fontSize="0.42"
                          fontWeight="700"
                          fill="#0f172a"
                        >
                          {tank.labelAr} ({tank.heightM}م)
                        </text>
                      </g>
                    );
                  })}

                  {/* User-Drawn Grid Blocks on 2D CAD Blueprint */}
                  {(simState.gridBlocks ?? []).map((blk) => (
                    <g key={blk.id}>
                      {blk.kind === 'water_tank' ? (
                        <circle
                          cx={toSvgX(blk.gx + 0.5)}
                          cy={toSvgY(blk.gy + 0.5)}
                          r={0.45}
                          fill="#38bdf8"
                          fillOpacity="0.82"
                          stroke="#0369a1"
                          strokeWidth="0.08"
                        />
                      ) : (
                        <rect
                          x={toSvgX(blk.gx + 0.04)}
                          y={toSvgY(blk.gy + 0.04)}
                          width={0.92}
                          height={0.92}
                          fill={
                            blk.kind === 'neighbor_building'
                              ? '#b45309'
                              : blk.kind === 'stairwell'
                                ? '#475569'
                                : '#6366f1'
                          }
                          fillOpacity="0.82"
                          stroke="#0f172a"
                          strokeWidth="0.06"
                          rx="0.08"
                        />
                      )}
                    </g>
                  ))}

                  {/* Sun Ray & Solar Orb */}
                  {snapshot.solarPos.isDaylight && (
                    <g className="pointer-events-none">
                      <line
                        x1={sunOrbX}
                        y1={sunOrbY}
                        x2={roofCenterSvgX}
                        y2={roofCenterSvgY}
                        stroke="#f59e0b"
                        strokeWidth="0.09"
                        strokeDasharray="0.28 0.2"
                      />
                      <circle
                        cx={sunOrbX}
                        cy={sunOrbY}
                        r="0.58"
                        fill="#f59e0b"
                        stroke="#fef3c7"
                        strokeWidth="0.16"
                      />
                      <text
                        x={sunOrbX}
                        y={sunOrbY - 0.78}
                        textAnchor="middle"
                        fontSize="0.44"
                        fontWeight="800"
                        fill="#b45309"
                      >
                        ☀ {formatSolarHour(solarHour)}
                      </text>
                    </g>
                  )}
                </svg>
              </div>

              {/* Legend */}
              <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-600 px-1">
                <div className="flex flex-wrap items-center gap-3">
                  <span className="inline-flex items-center gap-1">
                    <span className="w-2.5 h-2.5 rounded-xs bg-blue-900 inline-block" />
                    <span>إنتاج كامل</span>
                  </span>
                  <span className="inline-flex items-center gap-1">
                    <span className="w-2.5 h-2.5 rounded-xs bg-amber-600 inline-block" />
                    <span>دايود نشط (ظل جزئي)</span>
                  </span>
                  <span className="inline-flex items-center gap-1">
                    <span className="w-2.5 h-2.5 rounded-xs bg-red-600 inline-block" />
                    <span>تظليل مرتفع</span>
                  </span>
                </div>
                <span className="font-mono-num text-slate-500">
                  ظل شتوي: {snapshot.winterNoonShadowRatio}× ارتفاع العائق
                </span>
              </div>
            </div>
          )}

          {/* PANE 2: Interactive 3D WebGL Sun-Path Viewport */}
          {(viewMode === 'dual' || viewMode === '3d') && (
            <div className="flex flex-col space-y-2">
              <div className="flex items-center justify-between text-xs text-slate-600 px-1">
                <span className="font-bold text-slate-900">
                  المشهد التفاعلي ثلاثي الأبعاد (3D Sun-Path & Shadows)
                </span>
                <span className="text-[11px] text-slate-500">
                  اسحب للتدوير · عجلة الماوس للتقريب · انقر على الخزان لتحديده
                </span>
              </div>

              <Suspense
                fallback={
                  <div className="h-[380px] sm:h-[430px] rounded-xl border border-slate-200 bg-slate-100 flex items-center justify-center text-xs font-semibold text-slate-600">
                    جاري تهيئة المشهد ثلاثي الأبعاد والظلال الشمسية...
                  </div>
                }
              >
                <RoofShading3DViewport
                  ref={viewport3DRef}
                  config={config}
                  snapshot={snapshot}
                  season={season}
                  solarHour={solarHour}
                  selectedTankId={selectedTank?.id ?? null}
                  onSelectTank={(id) => {
                    setSelectedTankId(id);
                    setDeckTab('tanks_roof');
                  }}
                  onSnapshotCaptured={(dataUrl) =>
                    setLatestShading3dSnapshot({
                      dataUrl,
                      season,
                      solarHour,
                      capturedAt: Date.now(),
                    })
                  }
                />
              </Suspense>

              <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-600 px-1">
                <span>
                  ارتفاع التركيب:{' '}
                  <strong className="text-slate-900">
                    {input.mountingType === 'elevated' ? 'هيكل مظلة (2.1م)' : 'على السطح (0.35م)'}
                  </strong>
                </span>
                <span className="font-mono-num text-slate-500">
                  ميل الألواح: {config.panelTiltDeg}° · السمت: {config.panelAzimuthDeg}°
                </span>
              </div>
            </div>
          )}
        </div>

        {/* Daily Solar Hour Scrubber */}
        <div className="bg-slate-50 border border-slate-200 rounded-xl p-3.5 space-y-2">
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
            <span className="font-bold text-slate-800">
              التوقيت الشمسي خلال اليوم: <span className="font-mono-num text-amber-700">{formatSolarHour(solarHour)}</span>
            </span>
            <div className="flex items-center gap-1.5">
              {[
                { h: 8.0, label: '08:00 ص' },
                { h: 10.5, label: '10:30 ص' },
                { h: 12.0, label: '12:00 ظ' },
                { h: 15.5, label: '03:30 ع' },
              ].map((q) => (
                <button
                  key={q.h}
                  type="button"
                  onClick={() => {
                    setIsPlaying(false);
                    setSolarHour(q.h);
                  }}
                  className={`px-2 py-1 text-[11px] font-mono-num font-semibold rounded-md border cursor-pointer ${
                    Math.abs(solarHour - q.h) < 0.15
                      ? 'bg-slate-900 text-white border-slate-900'
                      : 'bg-white text-slate-600 border-slate-200 hover:border-slate-300'
                  }`}
                >
                  {q.label}
                </button>
              ))}
            </div>
          </div>
          <input
            type="range"
            min={6}
            max={18}
            step={0.25}
            value={solarHour}
            onChange={(e) => {
              setIsPlaying(false);
              setSolarHour(Number(e.target.value));
            }}
            className="w-full accent-amber-600 cursor-pointer"
            aria-label="توقيت الشمس خلال اليوم"
          />
        </div>
      </div>

      {/* Obstacle & Seasonal Loss Diagnostics Control Deck */}
      <div className="bg-white border border-slate-200 rounded-2xl p-4 sm:p-5 space-y-4">
        <div className="flex flex-wrap items-center gap-1.5 p-1 bg-slate-100 rounded-xl">
          <button
            type="button"
            onClick={() => setDeckTab('tanks_roof')}
            className={`flex-1 min-w-[155px] py-2 px-3 rounded-lg text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer transition-colors ${
              deckTab === 'tanks_roof'
                ? 'bg-slate-900 text-white shadow-sm'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <Droplets className="w-3.5 h-3.5 text-sky-400" aria-hidden="true" />
            <span>الخزانات والتصوينة وبيت الدرج ({simState.tanks.filter((t) => t.enabled).length})</span>
          </button>

          <button
            type="button"
            onClick={() => setDeckTab('neighbors_4')}
            className={`flex-1 min-w-[140px] py-2 px-3 rounded-lg text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer transition-colors ${
              deckTab === 'neighbors_4'
                ? 'bg-slate-900 text-white shadow-sm'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <Building2 className="w-3.5 h-3.5 text-amber-400" aria-hidden="true" />
            <span>
              الأبنية المجاورة 4 جهات (
              {Object.values(simState.neighbors).filter((n) => n.enabled).length}/4)
            </span>
          </button>

          <button
            type="button"
            onClick={() => setDeckTab('seasonal_analytics')}
            className={`flex-1 min-w-[155px] py-2 px-3 rounded-lg text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer transition-colors ${
              deckTab === 'seasonal_analytics'
                ? 'bg-slate-900 text-white shadow-sm'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <Zap className="w-3.5 h-3.5 text-emerald-400" aria-hidden="true" />
            <span>الفواقد الفصلية والدايود والسلاسل</span>
          </button>

          <button
            type="button"
            onClick={() => setDeckTab('grid_blocks')}
            className={`flex-1 min-w-[145px] py-2 px-3 rounded-lg text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer transition-colors ${
              deckTab === 'grid_blocks'
                ? 'bg-slate-900 text-white shadow-sm'
                : 'text-slate-700 hover:text-slate-900'
            }`}
          >
            <LayoutGrid className="w-3.5 h-3.5 text-amber-400" aria-hidden="true" />
            <span>رسم كتل على الشبكة ({(simState.gridBlocks ?? []).length})</span>
          </button>
        </div>

        {/* DECK TAB 0: Interactive 1m x 1m ShadingMapper Block Drawing Tool */}
        {deckTab === 'grid_blocks' && (
          <ShadingMapper
            governorateNameAr={result.governorate.nameAr}
            latitudeDeg={result.governorate.lat}
            mountingType={input.mountingType}
            requiredAreaM2={result.requiredAreaM2}
            availableRoofAreaM2={input.availableRoofAreaM2}
            panelCount={result.panelCount}
            panelWattage={result.panelWattage}
            panelAzimuthDeg={input.azimuthDeg ?? 180}
            panelTiltDeg={input.tiltDeg ?? result.governorate.optimalTiltDeg}
            roofWidthM={simState.roofWidthM}
            roofDepthM={simState.roofDepthM}
            gridBlocks={simState.gridBlocks ?? []}
            activeShadingLossPct={input.shadingLossPct ?? 0}
            disableAutoSyncEffect={true}
            onChangeGridBlocks={(blocks) => {
              updateSimState((prev) => ({
                ...prev,
                gridBlocks: blocks,
              }));
            }}
            onResizeRoof={(w, d) => {
              updateSimState((prev) => ({
                ...prev,
                roofWidthM: w,
                roofDepthM: d,
                gridBlocks: (prev.gridBlocks ?? []).filter((b) => b.gx < w && b.gy < d),
              }));
            }}
            onApplyShadingLoss={(lossPct) =>
              onChangeInput({
                shadingLossPct: lossPct,
                hasPartialShading: lossPct > 0,
              })
            }
          />
        )}

        {/* DECK TAB 1: Multi-Tank + Stairwell + Parapet + Roof Size */}
        {deckTab === 'tanks_roof' && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 pt-1">
            {/* Tanks List & Editor */}
            <div className="lg:col-span-7 space-y-3">
              <div className="flex items-center justify-between">
                <h4 className="font-display text-sm font-extrabold text-slate-900 flex items-center gap-1.5">
                  <SlidersHorizontal className="w-4 h-4 text-sky-600" aria-hidden="true" />
                  <span>إدارة خزانات المياه على السطح (حتى 6 خزانات)</span>
                </h4>
                <button
                  type="button"
                  onClick={handleAddTank}
                  disabled={simState.tanks.length >= 6}
                  className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-bold bg-slate-900 text-white hover:bg-slate-800 disabled:opacity-40 rounded-lg cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>إضافة خزان</span>
                </button>
              </div>

              <div className="flex flex-wrap gap-1.5">
                {simState.tanks.map((tank) => {
                  const isSel = selectedTank?.id === tank.id;
                  return (
                    <button
                      key={tank.id}
                      type="button"
                      onClick={() => setSelectedTankId(tank.id)}
                      className={`px-3 py-1.5 rounded-lg border text-xs font-semibold flex items-center gap-1.5 cursor-pointer ${
                        isSel
                          ? 'bg-sky-50 border-sky-500 text-sky-950 font-bold'
                          : 'bg-slate-50 border-slate-200 text-slate-700 hover:border-slate-300'
                      }`}
                    >
                      <span>{tank.labelAr}</span>
                      {!tank.enabled && <span className="text-[10px] text-slate-400">(معطل)</span>}
                    </button>
                  );
                })}
              </div>

              {selectedTank && (
                <div className="bg-slate-50 border border-slate-200 rounded-xl p-4 space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <label className="inline-flex items-center gap-2 text-xs font-bold text-slate-900 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={selectedTank.enabled}
                        onChange={(e) =>
                          updateSimState((prev) => ({
                            ...prev,
                            tanks: prev.tanks.map((t) =>
                              t.id === selectedTank.id ? { ...t, enabled: e.target.checked } : t
                            ),
                          }))
                        }
                        className="accent-sky-600 cursor-pointer"
                      />
                      <span>تفعيل «{selectedTank.labelAr}»</span>
                    </label>

                    <div className="flex items-center gap-2">
                      <div className="flex items-center gap-1 bg-white border border-slate-200 rounded-lg p-0.5 text-[11px]">
                        <button
                          type="button"
                          onClick={() =>
                            updateSimState((prev) => ({
                              ...prev,
                              tanks: prev.tanks.map((t) =>
                                t.id === selectedTank.id ? { ...t, shape: 'cylinder' } : t
                              ),
                            }))
                          }
                          className={`px-2 py-1 rounded-md font-semibold cursor-pointer ${
                            selectedTank.shape === 'cylinder'
                              ? 'bg-slate-900 text-white'
                              : 'text-slate-600'
                          }`}
                        >
                          أسطواني
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            updateSimState((prev) => ({
                              ...prev,
                              tanks: prev.tanks.map((t) =>
                                t.id === selectedTank.id ? { ...t, shape: 'rect' } : t
                              ),
                            }))
                          }
                          className={`px-2 py-1 rounded-md font-semibold cursor-pointer ${
                            selectedTank.shape === 'rect'
                              ? 'bg-slate-900 text-white'
                              : 'text-slate-600'
                          }`}
                        >
                          مستطيل / سخان
                        </button>
                      </div>

                      {simState.tanks.length > 1 && (
                        <button
                          type="button"
                          onClick={() => handleDeleteTank(selectedTank.id)}
                          className="p-1.5 text-rose-600 hover:bg-rose-50 rounded-lg cursor-pointer"
                          title="حذف الخزان"
                          aria-label="حذف الخزان"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
                    <div>
                      <div className="flex justify-between mb-1">
                        <span className="text-slate-600">الارتفاع الكلي</span>
                        <strong className="font-mono-num">{selectedTank.heightM} م</strong>
                      </div>
                      <input
                        type="range"
                        min={1.0}
                        max={3.5}
                        step={0.1}
                        value={selectedTank.heightM}
                        onChange={(e) => {
                          const h = Number(e.target.value);
                          updateSimState((prev) => ({
                            ...prev,
                            tanks: prev.tanks.map((t) =>
                              t.id === selectedTank.id ? { ...t, heightM: h } : t
                            ),
                          }));
                        }}
                        className="w-full accent-sky-600 cursor-pointer"
                      />
                    </div>

                    <div>
                      <div className="flex justify-between mb-1">
                        <span className="text-slate-600">ارتفاع القاعدة</span>
                        <strong className="font-mono-num">{selectedTank.standHeightM} م</strong>
                      </div>
                      <input
                        type="range"
                        min={0.1}
                        max={1.4}
                        step={0.05}
                        value={selectedTank.standHeightM}
                        onChange={(e) => {
                          const sh = Number(e.target.value);
                          updateSimState((prev) => ({
                            ...prev,
                            tanks: prev.tanks.map((t) =>
                              t.id === selectedTank.id ? { ...t, standHeightM: sh } : t
                            ),
                          }));
                        }}
                        className="w-full accent-sky-600 cursor-pointer"
                      />
                    </div>

                    <div>
                      <div className="flex justify-between mb-1">
                        <span className="text-slate-600">
                          {selectedTank.shape === 'cylinder' ? 'القطر' : 'العرض'}
                        </span>
                        <strong className="font-mono-num">{selectedTank.widthM} م</strong>
                      </div>
                      <input
                        type="range"
                        min={0.8}
                        max={3.0}
                        step={0.1}
                        value={selectedTank.widthM}
                        onChange={(e) => {
                          const w = Number(e.target.value);
                          updateSimState((prev) => ({
                            ...prev,
                            tanks: prev.tanks.map((t) =>
                              t.id === selectedTank.id
                                ? {
                                    ...t,
                                    widthM: w,
                                    depthM: t.shape === 'cylinder' ? w : t.depthM,
                                  }
                                : t
                            ),
                          }));
                        }}
                        className="w-full accent-sky-600 cursor-pointer"
                      />
                    </div>
                  </div>
                </div>
              )}
            </div>

            {/* Bulkhead (Stairwell), Parapet & Roof Dimensions */}
            <div className="lg:col-span-5 space-y-3 border-t lg:border-t-0 lg:border-r border-slate-200 pt-3 lg:pt-0 lg:pr-5">
              {/* Stairwell Bulkhead */}
              <div className="bg-slate-50 border border-slate-200 rounded-xl p-3.5 space-y-2.5 text-xs">
                <div className="flex items-center justify-between">
                  <label className="inline-flex items-center gap-2 font-bold text-slate-900 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={simState.bulkhead.enabled}
                      onChange={(e) =>
                        updateSimState((prev) => ({
                          ...prev,
                          bulkhead: { ...prev.bulkhead, enabled: e.target.checked },
                        }))
                      }
                      className="accent-slate-900 cursor-pointer"
                    />
                    <span>بيت الدرج / غرفة المصعد</span>
                  </label>
                  <span className="font-mono-num text-slate-600">
                    {simState.bulkhead.widthM}×{simState.bulkhead.depthM}×{simState.bulkhead.heightM}م
                  </span>
                </div>

                {simState.bulkhead.enabled && (
                  <div className="grid grid-cols-3 gap-2">
                    <div>
                      <div className="flex justify-between text-[11px] text-slate-600">
                        <span>ارتفاع</span>
                        <span className="font-mono-num">{simState.bulkhead.heightM}م</span>
                      </div>
                      <input
                        type="range"
                        min={1.8}
                        max={4.6}
                        step={0.1}
                        value={simState.bulkhead.heightM}
                        onChange={(e) =>
                          updateSimState((prev) => ({
                            ...prev,
                            bulkhead: { ...prev.bulkhead, heightM: Number(e.target.value) },
                          }))
                        }
                        className="w-full accent-slate-800 cursor-pointer"
                      />
                    </div>
                    <div>
                      <div className="flex justify-between text-[11px] text-slate-600">
                        <span>عرض</span>
                        <span className="font-mono-num">{simState.bulkhead.widthM}م</span>
                      </div>
                      <input
                        type="range"
                        min={2.0}
                        max={5.0}
                        step={0.1}
                        value={simState.bulkhead.widthM}
                        onChange={(e) =>
                          updateSimState((prev) => ({
                            ...prev,
                            bulkhead: { ...prev.bulkhead, widthM: Number(e.target.value) },
                          }))
                        }
                        className="w-full accent-slate-800 cursor-pointer"
                      />
                    </div>
                    <div>
                      <div className="flex justify-between text-[11px] text-slate-600">
                        <span>عمق</span>
                        <span className="font-mono-num">{simState.bulkhead.depthM}م</span>
                      </div>
                      <input
                        type="range"
                        min={2.0}
                        max={5.0}
                        step={0.1}
                        value={simState.bulkhead.depthM}
                        onChange={(e) =>
                          updateSimState((prev) => ({
                            ...prev,
                            bulkhead: { ...prev.bulkhead, depthM: Number(e.target.value) },
                          }))
                        }
                        className="w-full accent-slate-800 cursor-pointer"
                      />
                    </div>
                  </div>
                )}
              </div>

              {/* Parapet + Roof Dimensions */}
              <div className="bg-slate-50 border border-slate-200 rounded-xl p-3.5 space-y-2.5 text-xs">
                <div className="flex items-center justify-between">
                  <label className="inline-flex items-center gap-2 font-bold text-slate-900 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={simState.parapet.enabled}
                      onChange={(e) =>
                        updateSimState((prev) => ({
                          ...prev,
                          parapet: { ...prev.parapet, enabled: e.target.checked },
                        }))
                      }
                      className="accent-slate-900 cursor-pointer"
                    />
                    <span>ستارة السطح (التصوينة)</span>
                  </label>
                  <span className="font-mono-num font-bold text-slate-700">
                    {simState.parapet.heightM} م
                  </span>
                </div>

                {simState.parapet.enabled && (
                  <>
                    <input
                      type="range"
                      min={0.3}
                      max={1.8}
                      step={0.05}
                      value={simState.parapet.heightM}
                      onChange={(e) =>
                        updateSimState((prev) => ({
                          ...prev,
                          parapet: { ...prev.parapet, heightM: Number(e.target.value) },
                        }))
                      }
                      className="w-full accent-slate-800 cursor-pointer"
                    />
                    <div className="flex flex-wrap gap-2 text-[11px]">
                      {(
                        [
                          { dir: 'south', label: 'جنوب' },
                          { dir: 'east', label: 'شرق' },
                          { dir: 'west', label: 'غرب' },
                          { dir: 'north', label: 'شمال' },
                        ] as Array<{ dir: CardinalDirection4; label: string }>
                      ).map((side) => (
                        <label
                          key={side.dir}
                          className="inline-flex items-center gap-1 cursor-pointer text-slate-700"
                        >
                          <input
                            type="checkbox"
                            checked={simState.parapet.sides[side.dir]}
                            onChange={(e) =>
                              updateSimState((prev) => ({
                                ...prev,
                                parapet: {
                                  ...prev.parapet,
                                  sides: { ...prev.parapet.sides, [side.dir]: e.target.checked },
                                },
                              }))
                            }
                            className="accent-slate-900 cursor-pointer"
                          />
                          <span>{side.label}</span>
                        </label>
                      ))}
                    </div>
                  </>
                )}

                <div className="pt-2 border-t border-slate-200 space-y-2">
                  <div className="grid grid-cols-2 gap-2">
                    <div>
                      <div className="flex justify-between text-[11px] text-slate-600">
                        <span>عرض السطح</span>
                        <span className="font-mono-num font-bold">{simState.roofWidthM}م</span>
                      </div>
                      <input
                        type="range"
                        min={10}
                        max={28}
                        step={1}
                        value={simState.roofWidthM}
                        onChange={(e) => {
                          const w = Number(e.target.value);
                          updateSimState((prev) => ({
                            ...prev,
                            roofWidthM: w,
                            tanks: prev.tanks.map((t) => ({
                              ...t,
                              xM: Math.min(w - t.widthM / 2 - 0.3, t.xM),
                            })),
                            bulkhead: {
                              ...prev.bulkhead,
                              xM: Math.min(w - prev.bulkhead.widthM / 2 - 0.3, prev.bulkhead.xM),
                            },
                          }));
                        }}
                        className="w-full accent-amber-600 cursor-pointer"
                      />
                    </div>
                    <div>
                      <div className="flex justify-between text-[11px] text-slate-600">
                        <span>عمق السطح</span>
                        <span className="font-mono-num font-bold">{simState.roofDepthM}م</span>
                      </div>
                      <input
                        type="range"
                        min={9}
                        max={24}
                        step={1}
                        value={simState.roofDepthM}
                        onChange={(e) => {
                          const d = Number(e.target.value);
                          updateSimState((prev) => ({
                            ...prev,
                            roofDepthM: d,
                            tanks: prev.tanks.map((t) => ({
                              ...t,
                              yM: Math.min(d - t.depthM / 2 - 0.3, t.yM),
                            })),
                            bulkhead: {
                              ...prev.bulkhead,
                              yM: Math.min(d - prev.bulkhead.depthM / 2 - 0.3, prev.bulkhead.yM),
                            },
                          }));
                        }}
                        className="w-full accent-amber-600 cursor-pointer"
                      />
                    </div>
                  </div>
                  {input.availableRoofAreaM2 && input.availableRoofAreaM2 >= 80 && (
                    <button
                      type="button"
                      onClick={() => {
                        const area = input.availableRoofAreaM2 ?? 168;
                        const w = Math.max(10, Math.min(28, Math.round(Math.sqrt(area * 1.18))));
                        const d = Math.max(9, Math.min(24, Math.round(area / w)));
                        updateSimState((prev) => ({
                          ...prev,
                          roofWidthM: w,
                          roofDepthM: d,
                          tanks: prev.tanks.map((t) => ({
                            ...t,
                            xM: Number(Math.min(w - t.widthM / 2 - 0.4, t.xM).toFixed(1)),
                            yM: Number(Math.min(d - t.depthM / 2 - 0.4, t.yM).toFixed(1)),
                          })),
                          bulkhead: {
                            ...prev.bulkhead,
                            xM: Number(Math.min(w - prev.bulkhead.widthM / 2 - 0.4, prev.bulkhead.xM).toFixed(1)),
                            yM: Number(Math.min(d - prev.bulkhead.depthM / 2 - 0.4, prev.bulkhead.yM).toFixed(1)),
                          },
                        }));
                      }}
                      className="w-full py-1.5 px-2.5 text-[11px] font-bold text-amber-900 bg-amber-100/70 hover:bg-amber-200/70 border border-amber-300 rounded-lg cursor-pointer"
                    >
                      ضبط الأبعاد حسب مساحة الخريطة ({input.availableRoofAreaM2} م²)
                    </button>
                  )}
                </div>
              </div>
            </div>
          </div>
        )}

        {/* DECK TAB 2: Neighbor Buildings on All 4 Cardinal Sides */}
        {deckTab === 'neighbors_4' && (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5 pt-1">
            {NEIGHBOR_DIRECTIONS.map(({ dir, titleAr, impactHintAr }) => {
              const nb = simState.neighbors[dir];
              const winterReach = Number(
                (
                  Math.max(0, nb.heightAboveRoofM - (input.mountingType === 'elevated' ? 2.1 : 0.35)) *
                  snapshot.winterNoonShadowRatio
                ).toFixed(1)
              );
              return (
                <div
                  key={dir}
                  className={`rounded-xl border p-4 space-y-3 text-xs transition-colors ${
                    nb.enabled ? 'bg-amber-50/40 border-amber-300' : 'bg-slate-50 border-slate-200'
                  }`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <label className="inline-flex items-center gap-2 font-bold text-slate-900 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={nb.enabled}
                        onChange={(e) =>
                          updateSimState((prev) => ({
                            ...prev,
                            neighbors: {
                              ...prev.neighbors,
                              [dir]: { ...prev.neighbors[dir], enabled: e.target.checked },
                            },
                          }))
                        }
                        className="accent-amber-600 cursor-pointer"
                      />
                      <span>{titleAr}</span>
                    </label>
                    <span className="text-[11px] text-slate-500">{impactHintAr}</span>
                  </div>

                  {nb.enabled && (
                    <div className="space-y-2.5">
                      <div className="grid grid-cols-2 gap-3">
                        <div>
                          <div className="flex justify-between mb-1">
                            <span className="text-slate-600">الارتفاع فوق السطح</span>
                            <strong className="font-mono-num text-slate-900">
                              +{nb.heightAboveRoofM} م
                            </strong>
                          </div>
                          <input
                            type="range"
                            min={1}
                            max={18}
                            step={0.5}
                            value={nb.heightAboveRoofM}
                            onChange={(e) =>
                              updateSimState((prev) => ({
                                ...prev,
                                neighbors: {
                                  ...prev.neighbors,
                                  [dir]: {
                                    ...prev.neighbors[dir],
                                    heightAboveRoofM: Number(e.target.value),
                                  },
                                },
                              }))
                            }
                            className="w-full accent-amber-600 cursor-pointer"
                          />
                        </div>

                        <div>
                          <div className="flex justify-between mb-1">
                            <span className="text-slate-600">مسافة الارتداد</span>
                            <strong className="font-mono-num text-slate-900">
                              {nb.distanceM} م
                            </strong>
                          </div>
                          <input
                            type="range"
                            min={1}
                            max={15}
                            step={0.5}
                            value={nb.distanceM}
                            onChange={(e) =>
                              updateSimState((prev) => ({
                                ...prev,
                                neighbors: {
                                  ...prev.neighbors,
                                  [dir]: {
                                    ...prev.neighbors[dir],
                                    distanceM: Number(e.target.value),
                                  },
                                },
                              }))
                            }
                            className="w-full accent-amber-600 cursor-pointer"
                          />
                        </div>
                      </div>

                      <div className="flex items-center justify-between text-[11px] text-slate-600 pt-1 border-t border-amber-200/60">
                        <span>طول الظل الشتوي التقديري:</span>
                        <strong className="font-mono-num text-amber-900">
                          {winterReach} م {winterReach > nb.distanceM ? '(يصل للسطح)' : '(خارج السطح ظهراً)'}
                        </strong>
                      </div>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}

        {/* DECK TAB 3: 4-Season Shading Losses, Attribution & String/Bypass-Diode Diagnostics */}
        {deckTab === 'seasonal_analytics' && (
          <div className="space-y-6 pt-1">
            <SeasonalShadingAnalytics
              snapshot={snapshot}
              activeSeason={season}
              onSelectSeason={(nextSeason) => {
                setIsPlaying(false);
                setSeason(nextSeason);
              }}
              annualGenerationKwh={result.annualGenerationKwh}
              effectiveTariffJod={result.effectiveTariffJod ?? 0.12}
              mountingType={input.mountingType}
              onSwitchToElevated={() => onChangeInput({ mountingType: 'elevated' })}
            />

            {/* String & Bypass Diode Breakdown */}
            <div className="space-y-2.5 pt-2 border-t border-slate-200">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h4 className="font-display text-sm font-extrabold text-slate-900 flex items-center gap-1.5">
                  <Layers className="w-4 h-4 text-emerald-600" aria-hidden="true" />
                  <span>تشخيص السلاسل الكهربائية والدايودات الالتفافية (3 Bypass Diodes / لوح)</span>
                </h4>
                <span className="text-xs font-mono-num text-slate-600">
                  الشتاء {snapshot.seasonalLosses.winter}% · الربيع {snapshot.seasonalLosses.spring}% · الصيف{' '}
                  {snapshot.seasonalLosses.summer}% · الخريف {snapshot.seasonalLosses.autumn}%
                </span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                {snapshot.stringDiagnostics.map((st) => {
                  const statusLabel =
                    st.status === 'string_collapse'
                      ? 'هبوط جهد السلسلة'
                      : st.status === 'bypass_active'
                        ? 'دايود التفافي نشط'
                        : 'أداء مثالي';
                  const statusClass =
                    st.status === 'string_collapse'
                      ? 'bg-rose-50 border-rose-200 text-rose-900'
                      : st.status === 'bypass_active'
                        ? 'bg-amber-50 border-amber-200 text-amber-950'
                        : 'bg-emerald-50/70 border-emerald-200 text-emerald-900';

                  return (
                    <div key={st.stringIndex} className={`rounded-xl border p-3.5 space-y-1.5 text-xs ${statusClass}`}>
                      <div className="flex items-center justify-between font-bold">
                        <span>السلسلة #{st.stringIndex}</span>
                        <span className="font-mono-num">{st.stringLossPct}% فاقد</span>
                      </div>
                      <div className="text-[11px] font-semibold">{statusLabel}</div>
                      <div className="text-[11px] opacity-85 font-mono-num flex justify-between pt-1 border-t border-black/10">
                        <span>ألواح متأثرة: {st.shadedPanelCount}/{st.panelCount}</span>
                        <span>دايودات: {st.activatedBypassDiodes}/{st.totalBypassDiodes}</span>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Hourly Sun-Path Clear Sky vs Shaded Yield Chart */}
            <div className="bg-slate-50 border border-slate-200 rounded-xl p-4 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="font-display text-xs sm:text-sm font-extrabold text-slate-900 flex items-center gap-1.5">
                  <Compass className="w-4 h-4 text-amber-600" aria-hidden="true" />
                  <span>منحنى الإنتاجية الساعي ({SEASON_LABELS.find((s) => s.id === season)?.labelAr})</span>
                </span>
                <span className="text-[11px] text-slate-500">
                  الذهبي: إنتاج فعلي بعد الظل والدايود · الرمادي: سماء صافية مثالية
                </span>
              </div>

              <div className="grid grid-cols-13 gap-1.5 items-end h-32 pt-3 border-b border-slate-200 pb-2">
                {snapshot.hourlyProfile.map((pt) => {
                  const activeHour = Math.abs(solarHour - pt.hour) < 0.45;
                  return (
                    <button
                      key={pt.hour}
                      type="button"
                      onClick={() => {
                        setIsPlaying(false);
                        setSolarHour(pt.hour);
                      }}
                      title={`${pt.hourLabel} | سماء صافية ${pt.clearSkyWeight}% | إنتاج فعلي ${pt.effectiveYieldPct}% (فاقد كهربائي ${pt.electricalLossPct}%)`}
                      className="flex flex-col items-center justify-end h-full group cursor-pointer"
                    >
                      <div className="relative w-full h-24 flex items-end justify-center">
                        <div
                          style={{ height: `${Math.max(4, pt.clearSkyWeight)}%` }}
                          className="w-2.5 sm:w-3.5 bg-slate-200 rounded-t-sm absolute bottom-0"
                        />
                        <div
                          style={{ height: `${Math.max(4, pt.effectiveYieldPct)}%` }}
                          className={`w-2.5 sm:w-3.5 rounded-t-sm relative z-10 transition-colors ${
                            activeHour
                              ? 'bg-amber-500 ring-2 ring-amber-300'
                              : pt.electricalLossPct > 15
                                ? 'bg-rose-500/85 group-hover:bg-rose-600'
                                : 'bg-emerald-500/85 group-hover:bg-emerald-600'
                          }`}
                        />
                      </div>
                      <span
                        className={`mt-1 text-[9px] font-mono-num ${
                          activeHour ? 'font-extrabold text-amber-800' : 'text-slate-500'
                        }`}
                      >
                        {pt.hour}
                      </span>
                    </button>
                  );
                })}
              </div>

              <div className="text-xs text-slate-700 leading-relaxed flex flex-wrap items-center justify-between gap-2">
                <span>
                  الفاقد المرجّح السنوي المدمج حالياً بالحاسبة:{' '}
                  <strong className="font-mono-num text-amber-800">{snapshot.annualWeightedShadingLossPct}%</strong>{' '}
                  (تقليص تقديري ≈{' '}
                  <strong className="font-mono-num text-slate-900">
                    {formatNumber((result.annualGenerationKwh * snapshot.annualWeightedShadingLossPct) / 100, 0)} kWh/سنة
                  </strong>
                  ).
                </span>
                {snapshot.annualWeightedShadingLossPct >= 8 && input.mountingType === 'rooftop' && (
                  <button
                    type="button"
                    onClick={() => onChangeInput({ mountingType: 'elevated' })}
                    className="text-xs font-bold text-amber-800 hover:text-amber-950 underline cursor-pointer"
                  >
                    تجربة «هيكل مظلة 2.1م» لتقليل ظل الخزانات والتصوينة
                  </button>
                )}
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Hidden A4 Capture Stage for Standalone 3D Shading Analysis PDF Export */}
      {isExportingShadingPdf && (
        <div
          ref={shadingPdfStageRef}
          aria-hidden="true"
          dir="rtl"
          style={{
            position: 'fixed',
            top: 0,
            left: '-12000px',
            width: '794px',
            minHeight: '1122px',
            backgroundColor: '#ffffff',
            padding: '28px 34px',
            boxSizing: 'border-box',
            pointerEvents: 'none',
            zIndex: -1,
          }}
        >
          <ShadingAnalysisReportSection
            mode="standalone_a4"
            governorateNameAr={result.governorate.nameAr}
            systemSizeKwp={result.systemSizeKwp}
            annualGenerationKwh={result.annualGenerationKwh}
            effectiveTariffJod={result.effectiveTariffJod ?? 0.12}
            config={config}
            snapshot={snapshot}
            season={season}
            solarHour={solarHour}
            snapshotImageDataUrl={exportSnapshotUrl}
            forCapture
          />
        </div>
      )}
    </div>
  );
};

export default RoofShadingSimulator;

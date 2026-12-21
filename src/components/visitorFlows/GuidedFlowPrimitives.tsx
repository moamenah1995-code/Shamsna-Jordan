import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useLanguage } from '../../context/LanguageContext';
import {
  APIProvider,
  AdvancedMarker,
  Map,
  type MapMouseEvent,
  Pin,
  useMap,
} from '@vis.gl/react-google-maps';
import {
  ArrowLeft,
  ArrowRight,
  Building2,
  Camera,
  CheckCircle2,
  Compass,
  Crosshair,
  ExternalLink,
  Layers,
  Loader2,
  MapPin,
  PenTool,
  RotateCcw,
  Ruler,
  Search,
  Sparkles,
  Sun,
  Trash2,
  Undo2,
  X,
} from 'lucide-react';
import { Cell, Pie, PieChart, ResponsiveContainer, Tooltip } from 'recharts';
import { JORDAN_GOVERNORATES, type RoofObstacleId } from '../../data/jordanSolarData';
import { useGoogleMapsApiKey } from '../../lib/hooks/useGoogleMapsApiKey';
import { formatJod, formatNumber } from '../../utils/calculatorEngine';
import {
  type LatLngPoint,
  type MeasuredRoofZone,
  analyzePolygonRoofGeometry,
  estimateRoofSolarCapacity,
} from '../../utils/roofGeometryMeasure';
import {
  ROOF_OBSTACLE_OPTIONS,
  SHADING_DIRECTION_OPTIONS,
  SURROUNDING_BUILDING_OPTIONS,
  type RoofMapTypeId,
  type ShadingDirectionId,
  type SurroundingBuildingsLevel,
  computeEstimatedShadingLossPct,
  formatAzimuthDirectionAr,
  resolveLocationByPin,
} from '../../utils/visitorFlowStorage';
import {
  type MeasuredBearingResult,
  RoofAreaMeasureLayer,
  type RoofMapInteractionMode,
} from '../RoofAreaMeasureLayer';
import { InteractiveSatelliteFallbackMap } from '../InteractiveSatelliteFallbackMap';

interface GuidedFlowHeaderProgressProps {
  sectorTitleAr: string;
  currentStep: number;
  totalSteps: number;
  stepLabels: string[];
  onBackToPortal: () => void;
  onResetDraft: () => void;
}

export const GuidedFlowHeaderProgress: React.FC<GuidedFlowHeaderProgressProps> = ({
  sectorTitleAr,
  currentStep,
  totalSteps,
  stepLabels,
  onBackToPortal,
  onResetDraft,
}) => {
  const { t, isEn } = useLanguage();
  const progressPct = Math.round((currentStep / Math.max(1, totalSteps)) * 100);
  const currentStepTitle = stepLabels[currentStep - 1] ?? '';

  return (
    <div className="bg-white border border-slate-200 rounded-2xl p-5 sm:p-6 space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500">
          <button
            type="button"
            onClick={onBackToPortal}
            className="inline-flex items-center gap-1.5 font-bold text-slate-900 hover:text-amber-800 cursor-pointer"
          >
            {isEn ? (
              <ArrowLeft className="w-3.5 h-3.5" aria-hidden="true" />
            ) : (
              <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
            )}
            <span>{t('اختيار القطاع', 'Select Sector')}</span>
          </button>
          <span aria-hidden="true" className="text-slate-300">
            ·
          </span>
          <span className="font-bold text-amber-800">{sectorTitleAr}</span>
        </div>

        <div className="flex items-center gap-3 text-xs">
          <span className="text-emerald-700 font-semibold">
            {t('حفظ تلقائي مفعّل', 'Auto-save active')}
          </span>
          <span aria-hidden="true" className="text-slate-300">·</span>
          <button
            type="button"
            onClick={onResetDraft}
            className="inline-flex items-center gap-1 text-slate-600 hover:text-slate-900 font-semibold cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
            <span>{t('البدء من جديد', 'Start Over')}</span>
          </button>
        </div>
      </div>

      <div className="space-y-2">
        <div className="flex items-baseline justify-between gap-2">
          <h1 className="font-display text-lg sm:text-xl font-extrabold text-slate-900">
            {currentStepTitle}
          </h1>
          <span className="font-mono-num text-xs sm:text-sm font-extrabold text-amber-800 whitespace-nowrap tabular-nums">
            {t(`الخطوة ${currentStep} من ${totalSteps}`, `Step ${currentStep} of ${totalSteps}`)}
          </span>
        </div>

        <div
          className="w-full h-2.5 bg-slate-100 rounded-full overflow-hidden"
          role="progressbar"
          aria-valuenow={currentStep}
          aria-valuemin={1}
          aria-valuemax={totalSteps}
          aria-label={t(`الخطوة ${currentStep} من ${totalSteps}`, `Step ${currentStep} of ${totalSteps}`)}
        >
          <div
            className="h-full bg-amber-400 transition-all duration-300 rounded-full"
            style={{ width: `${progressPct}%` }}
          />
        </div>

        <div className="hidden sm:grid grid-cols-4 gap-2 pt-1" style={{ gridTemplateColumns: `repeat(${totalSteps}, minmax(0, 1fr))` }}>
          {stepLabels.map((label, idx) => {
            const stepNum = idx + 1;
            const active = stepNum === currentStep;
            const done = stepNum < currentStep;
            return (
              <div
                key={label}
                className={`text-[11px] truncate ${
                  active
                    ? 'font-extrabold text-slate-900'
                    : done
                      ? 'font-semibold text-emerald-700'
                      : 'text-slate-400'
                }`}
              >
                {stepNum}. {label}
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};

interface VisitorPieBreakdownChartProps {
  annualSavingsJod: number;
  annualRemainingGridBillJod: number;
  titleAr?: string;
}

export const VisitorPieBreakdownChart: React.FC<VisitorPieBreakdownChartProps> = ({
  annualSavingsJod,
  annualRemainingGridBillJod,
  titleAr = 'التوزيع السنوي: كم ستوفر من الشمس مقابل ما ستدفعه للشبكة',
}) => {
  const safeSavings = Math.max(0, Math.round(annualSavingsJod));
  const safeGrid = Math.max(0, Math.round(annualRemainingGridBillJod));
  const total = Math.max(1, safeSavings + safeGrid);
  const savingsPct = Math.round((safeSavings / total) * 100);
  const gridPct = Math.max(0, 100 - savingsPct);

  const chartData = [
    { name: 'ما ستوفره من الشمس', value: safeSavings, color: '#059669' },
    { name: 'ما ستدفعه للشبكة', value: safeGrid, color: '#334155' },
  ];

  return (
    <div className="bg-white border border-slate-200 rounded-2xl p-5 sm:p-6 space-y-4">
      <div className="space-y-1">
        <h3 className="font-display text-base font-extrabold text-slate-900">
          {titleAr}
        </h3>
        <p className="text-xs text-slate-600">
          مقارنة بصرية مباشرة لتوضيح أثر المنظومة الشمسية على فاتورة الكهرباء السنوية
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-12 gap-4 items-center">
        <div className="md:col-span-6 h-56">
          <ResponsiveContainer width="100%" height="100%">
            <PieChart>
              <Pie
                data={chartData}
                dataKey="value"
                nameKey="name"
                cx="50%"
                cy="50%"
                innerRadius={52}
                outerRadius={84}
                paddingAngle={3}
              >
                {chartData.map((entry) => (
                  <Cell key={entry.name} fill={entry.color} />
                ))}
              </Pie>
              <Tooltip
                formatter={(value) => [`${formatJod(Number(value ?? 0))} د.أ / سنة`, '']}
              />
            </PieChart>
          </ResponsiveContainer>
        </div>

        <div className="md:col-span-6 space-y-3">
          <div className="bg-emerald-50/70 border border-emerald-200 rounded-xl p-3.5 flex items-center justify-between gap-3">
            <div className="space-y-0.5">
              <div className="text-xs font-bold text-emerald-900">
                ما ستوفره من الشمس سنوياً
              </div>
              <div className="font-mono-num text-xs text-emerald-700 tabular-nums">
                {savingsPct}% من تكلفة الكهرباء قبل التركيب
              </div>
            </div>
            <div className="font-mono-num text-lg font-extrabold text-emerald-800 tabular-nums whitespace-nowrap">
              {formatJod(safeSavings)} د.أ
            </div>
          </div>

          <div className="bg-slate-50 border border-slate-200 rounded-xl p-3.5 flex items-center justify-between gap-3">
            <div className="space-y-0.5">
              <div className="text-xs font-bold text-slate-900">
                ما ستدفعه لشركة الكهرباء سنوياً
              </div>
              <div className="font-mono-num text-xs text-slate-600 tabular-nums">
                {gridPct}% (رسوم ثابتة وفارق صافي الفوترة)
              </div>
            </div>
            <div className="font-mono-num text-lg font-extrabold text-slate-800 tabular-nums whitespace-nowrap">
              {formatJod(safeGrid)} د.أ
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

interface BillOcrUploadBoxProps {
  onExtracted: (patch: {
    monthlyKwh?: number;
    monthlyBillJod?: number;
    inputMode?: 'bill' | 'kwh';
    tariffSector?: 'residential_subsidized' | 'residential_unsubsidized';
    phase?: '1_phase' | '3_phase';
    noteAr?: string;
  }) => void;
}

export const BillOcrUploadBox: React.FC<BillOcrUploadBoxProps> = ({ onExtracted }) => {
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  const handleFileSelected = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;

    if (!file.type.startsWith('image/')) {
      setErrorMsg('يرجى اختيار صورة واضحة لفاتورة الكهرباء (JPG أو PNG).');
      return;
    }

    setLoading(true);
    setErrorMsg(null);
    setSuccessMsg(null);

    try {
      const dataUrl = await new Promise<string>((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => resolve(String(reader.result ?? ''));
        reader.onerror = () => reject(new Error('تعذر قراءة ملف الصورة.'));
        reader.readAsDataURL(file);
      });

      const resp = await fetch('/api/bill/extract', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          imageBase64: dataUrl,
          mimeType: file.type,
        }),
      });

      const data = (await resp.json()) as {
        error?: string;
        monthlyKwh?: number;
        billJod?: number;
        tariffSectorGuess?: string;
        meterPhaseGuess?: string;
        notesAr?: string;
      };

      if (!resp.ok) {
        setErrorMsg(
          data.error || 'تعذر تحليل صورة الفاتورة حالياً. يمكنك إدخال القيمة يدوياً.'
        );
        return;
      }

      const hasKwh = typeof data.monthlyKwh === 'number' && data.monthlyKwh > 0;
      const hasBill = typeof data.billJod === 'number' && data.billJod > 0;

      if (!hasKwh && !hasBill) {
        setErrorMsg(
          data.notesAr || 'الصورة غير واضحة بما يكفي لقراءة الاستهلاك. يرجى إدخال الرقم يدوياً.'
        );
        return;
      }

      const bits: string[] = [];
      if (hasKwh) bits.push(`${Math.round(data.monthlyKwh!)} kWh`);
      if (hasBill) bits.push(`${Math.round(data.billJod!)} د.أ`);

      onExtracted({
        monthlyKwh: hasKwh ? Math.round(data.monthlyKwh!) : undefined,
        monthlyBillJod: hasBill ? Math.round(data.billJod!) : undefined,
        inputMode: hasKwh ? 'kwh' : 'bill',
        tariffSector:
          data.tariffSectorGuess === 'residential_unsubsidized'
            ? 'residential_unsubsidized'
            : data.tariffSectorGuess === 'residential_subsidized'
              ? 'residential_subsidized'
              : undefined,
        phase:
          data.meterPhaseGuess === '3_phase'
            ? '3_phase'
            : data.meterPhaseGuess === '1_phase'
              ? '1_phase'
              : undefined,
        noteAr: data.notesAr,
      });

      setSuccessMsg(`تمت قراءة الفاتورة تلقائياً (${bits.join(' · ')})`);
    } catch {
      setErrorMsg('حدث خطأ أثناء رفع الفاتورة. يمكنك متابعة الإدخال يدوياً.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="bg-slate-50 border border-slate-200 rounded-xl p-4 space-y-2.5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="space-y-0.5">
          <div className="text-xs font-extrabold text-slate-900">
            قراءة فاتورة الكهرباء تلقائياً (OCR)
          </div>
          <p className="text-[11px] text-slate-600">
            ارفع صورة فاتورة JEPCO أو IDECO أو EDCO لاستخراج الاستهلاك والمبلغ تلقائياً
          </p>
        </div>

        <input
          ref={fileInputRef}
          type="file"
          accept="image/*"
          onChange={handleFileSelected}
          className="hidden"
        />

        <button
          type="button"
          onClick={() => fileInputRef.current?.click()}
          disabled={loading}
          className="inline-flex items-center gap-2 min-h-[40px] px-4 py-2 text-xs font-extrabold text-slate-900 bg-white border border-slate-300 hover:border-amber-500 rounded-xl transition-colors cursor-pointer disabled:opacity-60"
        >
          {loading ? (
            <Loader2 className="w-4 h-4 animate-spin text-amber-700" aria-hidden="true" />
          ) : (
            <Camera className="w-4 h-4 text-amber-700" aria-hidden="true" />
          )}
          <span>{loading ? 'جاري قراءة الفاتورة...' : 'رفع صورة الفاتورة'}</span>
        </button>
      </div>

      {successMsg && (
        <div className="flex items-center gap-2 text-xs font-bold text-emerald-700">
          <CheckCircle2 className="w-4 h-4 shrink-0" aria-hidden="true" />
          <span>{successMsg}</span>
        </div>
      )}

      {errorMsg && (
        <p className="text-xs font-semibold text-amber-800">{errorMsg}</p>
      )}
    </div>
  );
};

export interface RoofInspectionPayload {
  resolved: ReturnType<typeof resolveLocationByPin>;
  siteAddressAr: string;
  roofAreaM2: number | null;
  roofAzimuthDeg: number;
  buildingFloors: number;
  buildingHeightM: number;
  obstacles: RoofObstacleId[];
  surroundingBuildings: SurroundingBuildingsLevel;
  shadingDirection: ShadingDirectionId;
  shadingLossPct: number;
  roofPolygon: LatLngPoint[];
  preferredMapType: RoofMapTypeId;
}

interface SimplifiedGpsMapModalProps {
  isOpen: boolean;
  initialLat: number;
  initialLng: number;
  initialRoofAreaM2?: number | null;
  initialAzimuthDeg?: number;
  initialFloors?: number;
  initialHeightM?: number;
  initialObstacles?: RoofObstacleId[];
  initialSurroundingBuildings?: SurroundingBuildingsLevel;
  initialShadingDirection?: ShadingDirectionId;
  initialRoofPolygon?: LatLngPoint[];
  initialMapType?: RoofMapTypeId;
  onClose: () => void;
  onConfirmLocation: (payload: RoofInspectionPayload) => void;
}

interface SolarAnalyzeSnapshot {
  formattedAddress?: string;
  municipalityAr?: string | null;
  buildingPolygon?: LatLngPoint[];
  buildingAreaM2?: number | null;
  solarCoverage?: 'available' | 'unavailable' | 'no_key';
  solarPotential?: {
    maxArrayPanelsCount?: number | null;
    maxArrayAreaMeters2?: number | null;
    maxSunshineHoursPerYear?: number | null;
    wholeRoofAreaM2?: number | null;
    roofSegments?: Array<{
      index: number;
      pitchDegrees: number;
      azimuthDegrees: number;
      areaMeters2: number;
    }>;
  } | null;
}

const MAP_LAYER_OPTIONS: Array<{ id: RoofMapTypeId; labelAr: string; hintAr: string }> = [
  { id: 'hybrid', labelAr: 'هجين', hintAr: 'أقمار صناعية + أسماء شوارع' },
  { id: 'satellite', labelAr: 'قمر صناعي', hintAr: 'رؤية صافية للسطح والظل' },
  { id: 'roadmap', labelAr: 'خرائط جوجل', hintAr: 'الشوارع والمباني والخدمات' },
  { id: 'terrain', labelAr: 'التضاريس', hintAr: 'الارتفاعات والانحدارات المحيطة' },
];

const AZIMUTH_PRESETS: Array<{ deg: number; labelAr: string }> = [
  { deg: 180, labelAr: 'جنوب 180°' },
  { deg: 135, labelAr: 'جنوب شرق 135°' },
  { deg: 225, labelAr: 'جنوب غرب 225°' },
  { deg: 90, labelAr: 'شرق 90°' },
  { deg: 270, labelAr: 'غرب 270°' },
];

const MapViewportSync: React.FC<{
  targetCenter: LatLngPoint;
  targetZoom: number;
  panTrigger: number;
  mapType: RoofMapTypeId;
  tilt45: boolean;
}> = ({ targetCenter, targetZoom, panTrigger, mapType, tilt45 }) => {
  const map = useMap();

  useEffect(() => {
    if (!map) return;
    map.setMapTypeId(mapType);
  }, [map, mapType]);

  useEffect(() => {
    if (!map) return;
    map.setTilt(tilt45 ? 45 : 0);
  }, [map, tilt45]);

  useEffect(() => {
    if (!map || panTrigger === 0) return;
    map.panTo(targetCenter);
    map.setZoom(targetZoom);
  }, [map, targetCenter, targetZoom, panTrigger]);

  return null;
};

function buildZoneFromPolygon(id: string, labelAr: string, path: LatLngPoint[]): MeasuredRoofZone {
  const geom = analyzePolygonRoofGeometry(path);
  return {
    id,
    labelAr,
    path,
    grossAreaM2: geom.grossAreaM2,
    perimeterM: geom.perimeterM,
    longestEdgeM: geom.longestEdgeM,
    suggestedAzimuthDeg: geom.suggestedAzimuthDeg,
    wallBearingDeg: geom.wallBearingDeg,
  };
}

export const SimplifiedGpsMapModal: React.FC<SimplifiedGpsMapModalProps> = ({
  isOpen,
  initialLat,
  initialLng,
  initialRoofAreaM2 = null,
  initialAzimuthDeg = 180,
  initialFloors = 2,
  initialHeightM = 6.6,
  initialObstacles = [],
  initialSurroundingBuildings = 'none',
  initialShadingDirection = 'none',
  initialRoofPolygon = [],
  initialMapType = 'hybrid',
  onClose,
  onConfirmLocation,
}) => {
  const { apiKey, isResolving } = useGoogleMapsApiKey();
  const [pinPos, setPinPos] = useState<LatLngPoint>({ lat: initialLat, lng: initialLng });
  const [panTarget, setPanTarget] = useState<LatLngPoint>({ lat: initialLat, lng: initialLng });
  const [panZoom, setPanZoom] = useState(18);
  const [panTrigger, setPanTrigger] = useState(0);

  const [mapType, setMapType] = useState<RoofMapTypeId>(initialMapType);
  const [tilt45, setTilt45] = useState(false);
  const [interactionMode, setInteractionMode] = useState<RoofMapInteractionMode>('pin');
  const [searchQuery, setSearchQuery] = useState('');
  const [searching, setSearching] = useState(false);
  const [locatingGps, setLocatingGps] = useState(false);
  const [statusNote, setStatusNote] = useState<string | null>(null);
  const [mapLoadFailed, setMapLoadFailed] = useState<boolean>(() =>
    Boolean((window as unknown as Record<string, unknown>).__gmpAuthFailed)
  );
  const [googleRetryKey, setGoogleRetryKey] = useState(0);

  // Roof geometry drawing & measurements
  const [draftPath, setDraftPath] = useState<LatLngPoint[]>([]);
  const [roofZones, setRoofZones] = useState<MeasuredRoofZone[]>([]);
  const [activeZoneId, setActiveZoneId] = useState<string | null>(null);
  const [bearingLine, setBearingLine] = useState<MeasuredBearingResult | null>(null);
  const [hasUserDrawnPolygon, setHasUserDrawnPolygon] = useState(false);

  // Roof inspection telemetry
  const [roofAreaM2, setRoofAreaM2] = useState<number | null>(initialRoofAreaM2);
  const [roofAzimuthDeg, setRoofAzimuthDeg] = useState<number>(initialAzimuthDeg);
  const [buildingFloors, setBuildingFloors] = useState<number>(initialFloors);
  const [buildingHeightM, setBuildingHeightM] = useState<number>(initialHeightM);
  const [obstacles, setObstacles] = useState<RoofObstacleId[]>(initialObstacles);
  const [surroundingBuildings, setSurroundingBuildings] =
    useState<SurroundingBuildingsLevel>(initialSurroundingBuildings);
  const [shadingDirection, setShadingDirection] =
    useState<ShadingDirectionId>(initialShadingDirection);

  // Automatic building footprint & Solar API snapshot
  const [analyzingSite, setAnalyzingSite] = useState(false);
  const [siteSnapshot, setSiteSnapshot] = useState<SolarAnalyzeSnapshot | null>(null);
  const analyzeReqRef = useRef(0);

  const triggerPan = useCallback((pt: LatLngPoint, zoom = 19) => {
    setPanTarget(pt);
    setPanZoom(zoom);
    setPanTrigger((n) => n + 1);
  }, []);

  useEffect(() => {
    if (!isOpen) return;
    setPinPos({ lat: initialLat, lng: initialLng });
    setPanTarget({ lat: initialLat, lng: initialLng });
    setPanZoom(18);
    setPanTrigger(1);
    setMapType(initialMapType);
    setTilt45(false);
    setInteractionMode('pin');
    setStatusNote(null);
    setMapLoadFailed(Boolean((window as unknown as Record<string, unknown>).__gmpAuthFailed));
    setDraftPath([]);
    setBearingLine(null);
    setSiteSnapshot(null);

    if (initialRoofPolygon && initialRoofPolygon.length >= 3) {
      const existing = buildZoneFromPolygon('user_roof', 'سطح المنزل المحدد', initialRoofPolygon);
      setRoofZones([existing]);
      setActiveZoneId('user_roof');
      setHasUserDrawnPolygon(true);
      setRoofAreaM2(initialRoofAreaM2 ?? Math.round(existing.grossAreaM2));
    } else {
      setRoofZones([]);
      setActiveZoneId(null);
      setHasUserDrawnPolygon(false);
      setRoofAreaM2(initialRoofAreaM2);
    }

    setRoofAzimuthDeg(initialAzimuthDeg);
    setBuildingFloors(initialFloors);
    setBuildingHeightM(initialHeightM);
    setObstacles(initialObstacles);
    setSurroundingBuildings(initialSurroundingBuildings);
    setShadingDirection(initialShadingDirection);
  }, [
    isOpen,
    initialLat,
    initialLng,
    initialMapType,
    initialRoofAreaM2,
    initialAzimuthDeg,
    initialFloors,
    initialHeightM,
    initialObstacles,
    initialSurroundingBuildings,
    initialShadingDirection,
    initialRoofPolygon,
  ]);

  useEffect(() => {
    const handleAuthFailure = () => setMapLoadFailed(true);
    window.addEventListener('gmp-auth-failure', handleAuthFailure);
    window.addEventListener('gmp-quota-exceeded', handleAuthFailure);
    return () => {
      window.removeEventListener('gmp-auth-failure', handleAuthFailure);
      window.removeEventListener('gmp-quota-exceeded', handleAuthFailure);
    };
  }, []);

  // Automatically analyze building footprint, address & solar potential around the selected pin
  useEffect(() => {
    if (!isOpen) return;
    const reqId = ++analyzeReqRef.current;
    const controller = new AbortController();
    const timer = window.setTimeout(async () => {
      setAnalyzingSite(true);
      try {
        const resp = await fetch('/api/solar/analyze', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          signal: controller.signal,
          body: JSON.stringify({ lat: pinPos.lat, lng: pinPos.lng }),
        });
        if (!resp.ok || reqId !== analyzeReqRef.current) return;
        const data = (await resp.json()) as SolarAnalyzeSnapshot;
        if (reqId !== analyzeReqRef.current) return;
        setSiteSnapshot(data);

        // If user hasn't manually drawn a roof polygon yet, show detected building footprint as preview
        if (
          !hasUserDrawnPolygon &&
          Array.isArray(data.buildingPolygon) &&
          data.buildingPolygon.length >= 3
        ) {
          const detectedZone = buildZoneFromPolygon(
            'detected_building',
            'حدود المبنى المكتشفة',
            data.buildingPolygon
          );
          setRoofZones([detectedZone]);
          setActiveZoneId('detected_building');
        }
      } catch {
        // Non-blocking enrichment; local fallback coordinates & manual tools keep working
      } finally {
        if (reqId === analyzeReqRef.current) {
          setAnalyzingSite(false);
        }
      }
    }, 380);

    return () => {
      window.clearTimeout(timer);
      controller.abort();
    };
  }, [isOpen, pinPos.lat, pinPos.lng, hasUserDrawnPolygon]);

  const previewResolved = useMemo(
    () => resolveLocationByPin(pinPos.lat, pinPos.lng),
    [pinPos.lat, pinPos.lng]
  );

  const activeZone = useMemo(
    () => roofZones.find((z) => z.id === activeZoneId) ?? roofZones[0] ?? null,
    [roofZones, activeZoneId]
  );

  const roofCapacityPreview = useMemo(() => {
    const areaToEstimate = roofAreaM2 ?? (activeZone ? activeZone.grossAreaM2 : 0);
    if (!areaToEstimate || areaToEstimate < 10) return null;
    return estimateRoofSolarCapacity({
      grossAreaM2: areaToEstimate,
      usableRatio: 0.85,
      panelWattage: 610,
      tiltDeg: previewResolved.optimalTiltDeg,
      latitudeDeg: pinPos.lat,
    });
  }, [roofAreaM2, activeZone, previewResolved.optimalTiltDeg, pinPos.lat]);

  const estimatedShadingLossPct = useMemo(
    () =>
      computeEstimatedShadingLossPct({
        surroundingBuildings,
        shadingDirection: surroundingBuildings === 'none' ? 'none' : shadingDirection,
        obstacles,
      }),
    [surroundingBuildings, shadingDirection, obstacles]
  );

  const toggleObstacle = (id: RoofObstacleId) => {
    setObstacles((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const handleUseBrowserGps = useCallback(() => {
    if (!navigator.geolocation) {
      setStatusNote('المتصفح لا يدعم تحديد الموقع التلقائي؛ انقر على الخريطة أو اختر المحافظة.');
      return;
    }
    setLocatingGps(true);
    setStatusNote(null);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const nextPt = {
          lat: Number(pos.coords.latitude.toFixed(6)),
          lng: Number(pos.coords.longitude.toFixed(6)),
        };
        setPinPos(nextPt);
        triggerPan(nextPt, 19);
        setLocatingGps(false);
        setStatusNote('تم التقاط موقعك الجغرافي وتكبير الخريطة لمعاينة السطح.');
      },
      () => {
        setLocatingGps(false);
        setStatusNote('تعذر الوصول إلى GPS؛ ابحث عن اسم الحي أو انقر مباشرة فوق سطح منزلك.');
      },
      { enableHighAccuracy: true, timeout: 9000 }
    );
  }, [triggerPan]);

  const handleSearchAddress = async (e: React.FormEvent) => {
    e.preventDefault();
    const q = searchQuery.trim();
    if (!q) return;
    setSearching(true);
    setStatusNote(null);
    try {
      const resp = await fetch(`/api/solar/search?q=${encodeURIComponent(q)}`);
      if (resp.ok) {
        const data = (await resp.json()) as {
          results?: Array<{ lat: number; lng: number; formattedAddress?: string }>;
        };
        const first = data.results?.[0];
        if (first && Number.isFinite(first.lat) && Number.isFinite(first.lng)) {
          const nextPt = { lat: first.lat, lng: first.lng };
          setPinPos(nextPt);
          triggerPan(nextPt, 19);
          setStatusNote(first.formattedAddress || `تم تحديد: ${q}`);
          return;
        }
      }
      setStatusNote('لم يتم العثور على نتيجة مطابقة؛ انقر مباشرة فوق موقع منزلك.');
    } catch {
      setStatusNote('تعذر البحث الآن؛ يمكنك النقر فوق الخريطة أو اختيار المحافظة.');
    } finally {
      setSearching(false);
    }
  };

  const handleCompletePolygon = useCallback((path: LatLngPoint[]) => {
    if (path.length < 3) return;
    const zone = buildZoneFromPolygon('user_roof', 'سطح المنزل المحدد', path);
    setRoofZones([zone]);
    setActiveZoneId('user_roof');
    setDraftPath([]);
    setHasUserDrawnPolygon(true);
    setRoofAreaM2(Math.round(zone.grossAreaM2));
    setRoofAzimuthDeg(zone.suggestedAzimuthDeg);
    setInteractionMode('pin');
    setStatusNote(
      `تم قياس سطح المنزل: ~${Math.round(zone.grossAreaM2)} م² · الاتجاه المقترح ${formatAzimuthDirectionAr(
        zone.suggestedAzimuthDeg
      )}`
    );
  }, []);

  const handleUpdateZonePath = useCallback((zoneId: string, nextPath: LatLngPoint[]) => {
    const updated = buildZoneFromPolygon(zoneId, 'سطح المنزل المحدد', nextPath);
    setRoofZones([updated]);
    setHasUserDrawnPolygon(true);
    setRoofAreaM2(Math.round(updated.grossAreaM2));
    setRoofAzimuthDeg(updated.suggestedAzimuthDeg);
  }, []);

  const handleClearRoofSelection = () => {
    setDraftPath([]);
    setRoofZones([]);
    setActiveZoneId(null);
    setBearingLine(null);
    setHasUserDrawnPolygon(false);
    setRoofAreaM2(null);
    setStatusNote('تم مسح حدود السطح. يمكنك إعادة الرسم أو إدخال المساحة يدوياً.');
  };

  const handleApplyDetectedBuilding = () => {
    const detectedArea =
      siteSnapshot?.buildingAreaM2 ?? siteSnapshot?.solarPotential?.wholeRoofAreaM2 ?? null;
    if (detectedArea && detectedArea > 15) {
      setRoofAreaM2(Math.round(detectedArea));
    }
    const firstSeg = siteSnapshot?.solarPotential?.roofSegments?.[0];
    if (firstSeg && Number.isFinite(firstSeg.azimuthDegrees)) {
      setRoofAzimuthDeg(Math.round(firstSeg.azimuthDegrees));
    } else if (activeZone) {
      setRoofAzimuthDeg(activeZone.suggestedAzimuthDeg);
    }
    setStatusNote('تم تطبيق مساحة واتجاه المبنى المكتشف تلقائياً.');
  };

  if (!isOpen) return null;

  const detectedAreaAvailable =
    siteSnapshot?.buildingAreaM2 ?? siteSnapshot?.solarPotential?.wholeRoofAreaM2 ?? null;
  const siteAddressResolved =
    siteSnapshot?.formattedAddress ||
    `${previewResolved.governorateNameAr} - ${previewResolved.municipalityAr}`;

  return (
    <div
      dir="rtl"
      className="fixed inset-0 z-50 bg-slate-950/70 flex items-center justify-center p-2 sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-label="تحديد موقع المنزل ومعاينة السطح والظل على خرائط جوجل"
    >
      <div className="bg-white border border-slate-200 rounded-2xl w-full max-w-6xl overflow-hidden flex flex-col max-h-[94vh]">
        {/* Header */}
        <div className="shrink-0 px-4 sm:px-6 py-3.5 border-b border-slate-200 flex items-center justify-between gap-3">
          <div>
            <h2 className="font-display text-base sm:text-lg font-extrabold text-slate-900">
              تحديد موقع المنزل ومعاينة السطح، العوائق، والظل
            </h2>
            <p className="text-xs text-slate-600">
              بدّل بين القمر الصناعي والخرائط والتضاريس، حدّد حدود السطح، وسجّل الخزانات والارتفاع والمباني المجاورة
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="إغلاق الخريطة"
            className="w-9 h-9 rounded-lg border border-slate-200 flex items-center justify-center text-slate-600 hover:text-slate-900 cursor-pointer shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto p-4 sm:p-5">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 lg:gap-5 items-start">
            {/* Right / Main Column: Interactive Map (sticky on desktop so roof stays visible) */}
            <div className="lg:col-span-7 lg:sticky lg:top-0 space-y-2.5">
              {/* Search & GPS Bar */}
              <div className="flex flex-col sm:flex-row gap-2">
                <form onSubmit={handleSearchAddress} className="flex-1 flex gap-2">
                  <div className="relative flex-1">
                    <Search
                      className="w-4 h-4 text-slate-400 absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none"
                      aria-hidden="true"
                    />
                    <input
                      type="text"
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      placeholder="ابحث عن الحي أو الشارع (مثلاً: خلدا، عمّان)"
                      className="w-full pr-9 pl-3 py-2 text-xs sm:text-sm bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-amber-500"
                    />
                  </div>
                  <button
                    type="submit"
                    disabled={searching}
                    className="px-3.5 py-2 text-xs font-extrabold text-slate-900 bg-slate-100 hover:bg-slate-200 border border-slate-300 rounded-xl cursor-pointer whitespace-nowrap"
                  >
                    {searching ? 'بحث...' : 'بحث'}
                  </button>
                </form>

                <button
                  type="button"
                  onClick={handleUseBrowserGps}
                  disabled={locatingGps}
                  className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2 text-xs font-extrabold text-slate-950 bg-amber-400 hover:bg-amber-500 rounded-xl cursor-pointer whitespace-nowrap"
                >
                  {locatingGps ? (
                    <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />
                  ) : (
                    <Crosshair className="w-4 h-4" aria-hidden="true" />
                  )}
                  <span>موقعي (GPS)</span>
                </button>
              </div>

              {/* Map Layers & Tools Bar */}
              <div className="flex flex-wrap items-center justify-between gap-2 bg-slate-50 border border-slate-200 rounded-xl p-2">
                {/* 4 Map Type Layers */}
                <div className="flex flex-wrap items-center gap-1" role="group" aria-label="طبقات خرائط جوجل">
                  <span className="inline-flex items-center gap-1 text-[11px] font-bold text-slate-500 px-1.5">
                    <Layers className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>العرض:</span>
                  </span>
                  {MAP_LAYER_OPTIONS.map((layer) => (
                    <button
                      key={layer.id}
                      type="button"
                      title={layer.hintAr}
                      onClick={() => setMapType(layer.id)}
                      className={`px-2.5 py-1 rounded-lg text-[11px] font-extrabold border transition-colors cursor-pointer ${
                        mapType === layer.id
                          ? 'bg-slate-900 text-white border-slate-900'
                          : 'bg-white text-slate-700 border-slate-200 hover:border-amber-500'
                      }`}
                    >
                      {layer.labelAr}
                    </button>
                  ))}
                  <button
                    type="button"
                    onClick={() => setTilt45((v) => !v)}
                    title="تبديل المنظور المائل 45° لرؤية الارتفاعات والمباني المجاورة"
                    className={`px-2 py-1 rounded-lg text-[11px] font-bold border transition-colors cursor-pointer ${
                      tilt45
                        ? 'bg-amber-400 text-slate-950 border-amber-500'
                        : 'bg-white text-slate-600 border-slate-200 hover:border-slate-400'
                    }`}
                  >
                    منظور 45°
                  </button>
                </div>

                {/* Zoom Presets */}
                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    onClick={() => triggerPan(pinPos, 16)}
                    className="px-2 py-1 rounded-lg text-[11px] font-bold bg-white border border-slate-200 text-slate-700 hover:border-slate-400 cursor-pointer"
                  >
                    الحي المحيط
                  </button>
                  <button
                    type="button"
                    onClick={() => triggerPan(pinPos, 19)}
                    className="px-2 py-1 rounded-lg text-[11px] font-bold bg-white border border-slate-200 text-slate-700 hover:border-slate-400 cursor-pointer"
                  >
                    تقريب السطح
                  </button>
                </div>
              </div>

              {/* Interaction Modes Bar (Pin / Draw Roof / Measure Direction) */}
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-wrap items-center gap-1.5" role="group" aria-label="أدوات التحديد على الخريطة">
                  <button
                    type="button"
                    onClick={() => {
                      setInteractionMode('pin');
                      setDraftPath([]);
                    }}
                    className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-extrabold border cursor-pointer ${
                      interactionMode === 'pin'
                        ? 'bg-amber-50 text-amber-950 border-amber-500'
                        : 'bg-white text-slate-700 border-slate-200 hover:border-slate-400'
                    }`}
                  >
                    <MapPin className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>تثبيت الموقع</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setInteractionMode('draw_area');
                      setDraftPath([]);
                      setStatusNote('انقر على زوايا سطح منزلك ثم أغلق المضلع بالنقر على النقطة الخضراء الأولى.');
                    }}
                    className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-extrabold border cursor-pointer ${
                      interactionMode === 'draw_area'
                        ? 'bg-emerald-50 text-emerald-950 border-emerald-500'
                        : 'bg-white text-slate-700 border-slate-200 hover:border-slate-400'
                    }`}
                  >
                    <PenTool className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>تحديد حدود السطح</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setInteractionMode('measure_azimuth');
                      setDraftPath([]);
                      setStatusNote('انقر نقطتين على حافة السطح أو السور لقياس الاتجاه الشمسي الأمثل.');
                    }}
                    className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-extrabold border cursor-pointer ${
                      interactionMode === 'measure_azimuth'
                        ? 'bg-sky-50 text-sky-950 border-sky-500'
                        : 'bg-white text-slate-700 border-slate-200 hover:border-slate-400'
                    }`}
                  >
                    <Ruler className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>قياس الاتجاه</span>
                  </button>
                </div>

                {(draftPath.length > 0 || roofZones.length > 0 || bearingLine) && (
                  <div className="flex items-center gap-1.5">
                    {interactionMode === 'draw_area' && draftPath.length > 0 && (
                      <button
                        type="button"
                        onClick={() => setDraftPath((prev) => prev.slice(0, -1))}
                        className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-[11px] font-bold text-slate-700 bg-slate-100 hover:bg-slate-200 cursor-pointer"
                      >
                        <Undo2 className="w-3 h-3" aria-hidden="true" />
                        <span>تراجع</span>
                      </button>
                    )}
                    {interactionMode === 'draw_area' && draftPath.length >= 3 && (
                      <button
                        type="button"
                        onClick={() => handleCompletePolygon(draftPath)}
                        className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-[11px] font-extrabold text-white bg-emerald-600 hover:bg-emerald-700 cursor-pointer"
                      >
                        <CheckCircle2 className="w-3 h-3" aria-hidden="true" />
                        <span>إنهاء المضلع</span>
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={handleClearRoofSelection}
                      className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-[11px] font-bold text-rose-700 bg-rose-50 hover:bg-rose-100 border border-rose-200 cursor-pointer"
                    >
                      <Trash2 className="w-3 h-3" aria-hidden="true" />
                      <span>مسح التحديد</span>
                    </button>
                  </div>
                )}
              </div>

              {/* Interactive Satellite / Google Map Container */}
              <div className="h-80 sm:h-[400px] w-full rounded-xl overflow-hidden border border-slate-200 bg-slate-100 relative">
                {isResolving ? (
                  <div className="h-full flex items-center justify-center text-xs font-semibold text-slate-600">
                    جاري تحميل صور الأقمار الصناعية والخريطة...
                  </div>
                ) : apiKey && !mapLoadFailed ? (
                  <APIProvider
                    key={`visitor-gmp-${googleRetryKey}`}
                    apiKey={apiKey}
                    language="ar"
                    region="JO"
                    libraries={['places', 'marker', 'geometry']}
                    onError={() => setMapLoadFailed(true)}
                  >
                    <Map
                      defaultCenter={pinPos}
                      defaultZoom={18}
                      mapTypeId={mapType}
                      mapId="DEMO_MAP_ID"
                      gestureHandling="greedy"
                      mapTypeControl={false}
                      zoomControl={true}
                      rotateControl={true}
                      streetViewControl={true}
                      fullscreenControl={true}
                      internalUsageAttributionIds={['gmp_mcp_codeassist_v1_aistudio']}
                      onClick={(ev: MapMouseEvent) => {
                        if (interactionMode !== 'pin') return;
                        const ll = ev.detail.latLng;
                        if (ll) {
                          setPinPos({
                            lat: Number(ll.lat.toFixed(6)),
                            lng: Number(ll.lng.toFixed(6)),
                          });
                        }
                      }}
                    >
                      <MapViewportSync
                        targetCenter={panTarget}
                        targetZoom={panZoom}
                        panTrigger={panTrigger}
                        mapType={mapType}
                        tilt45={tilt45}
                      />

                      <AdvancedMarker position={pinPos} title="موقع المنزل">
                        <Pin background="#f59e0b" borderColor="#0f172a" glyphColor="#0f172a" />
                      </AdvancedMarker>

                      <RoofAreaMeasureLayer
                        mode={interactionMode}
                        zones={roofZones}
                        activeZoneId={activeZoneId}
                        draftPath={draftPath}
                        bearingLine={bearingLine}
                        onDraftPathChange={setDraftPath}
                        onCompletePolygon={handleCompletePolygon}
                        onSelectZone={setActiveZoneId}
                        onUpdateZonePath={handleUpdateZonePath}
                        onMeasuredBearingChange={(bearing) => {
                          setBearingLine(bearing);
                          if (bearing) {
                            setRoofAzimuthDeg(bearing.suggestedAzimuthDeg);
                            setStatusNote(
                              `طول الحافة ${formatNumber(bearing.lengthM, 1)} م · الاتجاه المقترح للألواح ${formatAzimuthDirectionAr(
                                bearing.suggestedAzimuthDeg
                              )}`
                            );
                          }
                        }}
                        onCancelDraft={() => {
                          setDraftPath([]);
                          setInteractionMode('pin');
                        }}
                      />
                    </Map>
                  </APIProvider>
                ) : (
                  <InteractiveSatelliteFallbackMap
                    pinPos={pinPos}
                    panTarget={panTarget}
                    panZoom={panZoom}
                    panTrigger={panTrigger}
                    mapType={mapType}
                    mode={interactionMode}
                    zones={roofZones}
                    activeZoneId={activeZoneId}
                    draftPath={draftPath}
                    bearingLine={bearingLine}
                    onPinChange={(pt) => setPinPos(pt)}
                    onDraftPathChange={setDraftPath}
                    onCompletePolygon={handleCompletePolygon}
                    onSelectZone={setActiveZoneId}
                    onMeasuredBearingChange={(bearing) => {
                      setBearingLine(bearing);
                      if (bearing) {
                        setRoofAzimuthDeg(bearing.suggestedAzimuthDeg);
                        setStatusNote(
                          `طول الحافة ${formatNumber(bearing.lengthM, 1)} م · الاتجاه المقترح للألواح ${formatAzimuthDirectionAr(
                            bearing.suggestedAzimuthDeg
                          )}`
                        );
                      }
                    }}
                  />
                )}

                {analyzingSite && (
                  <div className="absolute bottom-3 right-3 z-[400] bg-white/95 border border-slate-200 rounded-lg px-2.5 py-1.5 text-[11px] font-bold text-slate-700 flex items-center gap-1.5">
                    <Loader2 className="w-3.5 h-3.5 animate-spin text-amber-600" aria-hidden="true" />
                    <span>جاري تحليل المبنى والبيانات الشمسية...</span>
                  </div>
                )}
              </div>

              {/* Compact Quick Governorate Bar + Google Maps External Satellite Link */}
              <div className="flex flex-wrap items-center justify-between gap-2 text-[11px]">
                <div className="flex flex-wrap items-center gap-1">
                  <span className="text-slate-500 font-bold ml-1">انتقال سريع:</span>
                  {JORDAN_GOVERNORATES.slice(0, 6).map((g) => (
                    <button
                      key={g.id}
                      type="button"
                      onClick={() => {
                        const pt = { lat: g.lat, lng: g.lng };
                        setPinPos(pt);
                        triggerPan(pt, 15);
                      }}
                      className={`px-2 py-0.5 rounded-md font-bold border cursor-pointer ${
                        previewResolved.governorateId === g.id
                          ? 'bg-slate-900 text-white border-slate-900'
                          : 'bg-white text-slate-600 border-slate-200 hover:border-amber-500'
                      }`}
                    >
                      {g.nameAr}
                    </button>
                  ))}
                  <select
                    aria-label="المزيد من المحافظات"
                    value={previewResolved.governorateId}
                    onChange={(e) => {
                      const g = JORDAN_GOVERNORATES.find((item) => item.id === e.target.value);
                      if (g) {
                        const pt = { lat: g.lat, lng: g.lng };
                        setPinPos(pt);
                        triggerPan(pt, 15);
                      }
                    }}
                    className="px-2 py-0.5 rounded-md text-[11px] font-bold bg-white border border-slate-200 text-slate-700 cursor-pointer"
                  >
                    {JORDAN_GOVERNORATES.map((g) => (
                      <option key={g.id} value={g.id}>
                        {g.nameAr}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="flex items-center gap-2.5">
                  {mapLoadFailed && apiKey && (
                    <button
                      type="button"
                      onClick={() => {
                        (window as unknown as Record<string, unknown>).__gmpAuthFailed = false;
                        setMapLoadFailed(false);
                        setGoogleRetryKey((k) => k + 1);
                      }}
                      className="text-slate-600 hover:text-slate-900 font-bold underline underline-offset-2 cursor-pointer"
                    >
                      إعادة تجربة طبقة Google
                    </button>
                  )}
                  <a
                    href={`https://www.google.com/maps/@${pinPos.lat},${pinPos.lng},19z/data=!3m1!1e3`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 font-extrabold text-sky-800 hover:text-sky-950"
                  >
                    <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>فتح في خرائط جوجل</span>
                  </a>
                </div>
              </div>

              {mapLoadFailed && (
                <p className="text-[11px] text-slate-600 bg-slate-50 border border-slate-200 rounded-lg px-3 py-1.5">
                  تم تفعيل صور الأقمار الصناعية التفاعلية البديلة تلقائياً (Esri / OpenStreetMap) بسبب تقييد مفتاح Google Maps JS في هذا النطاق، وتعمل جميع أدوات التحديد والقياس ومسح السطح بالكامل.
                </p>
              )}

              {statusNote && (
                <p className="text-xs font-semibold text-emerald-700">{statusNote}</p>
              )}

              {/* Auto-Detected Building / Solar API Hint */}
              {(detectedAreaAvailable || siteSnapshot?.solarCoverage === 'available') && (
                <div className="bg-sky-50/70 border border-sky-200 rounded-xl p-3 flex flex-wrap items-center justify-between gap-2 text-xs">
                  <div className="flex items-start gap-2 text-sky-950">
                    <Sparkles className="w-4 h-4 text-sky-700 shrink-0 mt-0.5" aria-hidden="true" />
                    <div>
                      <span className="font-extrabold">بيانات المبنى المكتشفة: </span>
                      {detectedAreaAvailable ? (
                        <span className="font-mono-num font-bold tabular-nums">
                          مساحة تقريبية {Math.round(detectedAreaAvailable)} م²
                        </span>
                      ) : null}
                      {siteSnapshot?.solarPotential?.maxArrayPanelsCount ? (
                        <span>
                          {' '}· سعة مرصودة حتى {siteSnapshot.solarPotential.maxArrayPanelsCount} لوحاً
                        </span>
                      ) : null}
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={handleApplyDetectedBuilding}
                    className="px-3 py-1.5 rounded-lg text-[11px] font-extrabold text-sky-950 bg-white border border-sky-300 hover:bg-sky-100 cursor-pointer"
                  >
                    اعتماد القيم المكتشفة
                  </button>
                </div>
              )}

              {/* Location Telemetry Strip */}
              <div className="bg-slate-50 border border-slate-200 rounded-xl p-3 space-y-2 text-xs">
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                  <div>
                    <div className="text-slate-500">المحافظة</div>
                    <div className="font-bold text-slate-900 mt-0.5">
                      {previewResolved.governorateNameAr}
                    </div>
                  </div>
                  <div>
                    <div className="text-slate-500">شركة التوزيع</div>
                    <div className="font-mono-num font-extrabold text-amber-800 mt-0.5">
                      {previewResolved.utilityId}
                    </div>
                  </div>
                  <div>
                    <div className="text-slate-500">الميل الأمثل</div>
                    <div className="font-mono-num font-extrabold text-emerald-700 mt-0.5 tabular-nums">
                      {previewResolved.optimalTiltDeg}° جنوباً
                    </div>
                  </div>
                  <div>
                    <div className="text-slate-500">الإحداثيات</div>
                    <div dir="ltr" className="font-mono-num font-bold text-slate-800 mt-0.5 tabular-nums">
                      {formatNumber(pinPos.lat, 4)}, {formatNumber(pinPos.lng, 4)}
                    </div>
                  </div>
                </div>
                <div className="pt-2 border-t border-slate-200 flex items-center justify-between gap-2 text-[11px]">
                  <span className="text-slate-500 shrink-0">العنوان المقروء تلقائياً:</span>
                  <span className="font-bold text-slate-800 truncate">{siteAddressResolved}</span>
                </div>
              </div>
            </div>

            {/* Left Column: Roof Details, Obstacles, Height & Neighboring Shading */}
            <div className="lg:col-span-5 space-y-3.5">
              {/* 1. Area & Azimuth Direction */}
              <div className="bg-slate-50 border border-slate-200 rounded-xl p-4 space-y-3">
                <div className="flex items-center gap-2 text-xs font-extrabold text-slate-900">
                  <Compass className="w-4 h-4 text-amber-700" aria-hidden="true" />
                  <span>1. مساحة السطح واتجاه الألواح</span>
                </div>

                <div className="grid grid-cols-2 gap-2.5">
                  <label className="block space-y-1">
                    <span className="text-[11px] font-bold text-slate-700">
                      مساحة السطح الصافية (م²)
                    </span>
                    <input
                      type="number"
                      min={10}
                      max={5000}
                      placeholder="مثال: 120"
                      value={roofAreaM2 ?? ''}
                      onChange={(e) => {
                        const raw = e.target.value;
                        setRoofAreaM2(raw === '' ? null : Math.max(10, Number(raw) || 0));
                      }}
                      className="w-full px-3 py-2 font-mono-num text-xs font-extrabold text-slate-900 bg-white border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-amber-500 tabular-nums"
                    />
                  </label>

                  <label className="block space-y-1">
                    <span className="text-[11px] font-bold text-slate-700">
                      زاوية الاتجاه (Azimuth°)
                    </span>
                    <input
                      type="number"
                      min={0}
                      max={359}
                      value={roofAzimuthDeg}
                      onChange={(e) =>
                        setRoofAzimuthDeg(Math.max(0, Math.min(359, Number(e.target.value) || 180)))
                      }
                      className="w-full px-3 py-2 font-mono-num text-xs font-extrabold text-slate-900 bg-white border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-amber-500 tabular-nums"
                    />
                  </label>
                </div>

                <div className="flex flex-wrap gap-1.5">
                  {AZIMUTH_PRESETS.map((preset) => (
                    <button
                      key={preset.deg}
                      type="button"
                      onClick={() => setRoofAzimuthDeg(preset.deg)}
                      className={`px-2 py-1 rounded-md text-[10px] font-bold border cursor-pointer ${
                        Math.abs(roofAzimuthDeg - preset.deg) <= 10
                          ? 'bg-slate-900 text-white border-slate-900'
                          : 'bg-white text-slate-700 border-slate-200 hover:border-amber-500'
                      }`}
                    >
                      {preset.labelAr}
                    </button>
                  ))}
                </div>

                {roofCapacityPreview && (
                  <div className="text-[11px] text-emerald-800 bg-emerald-50 border border-emerald-200 rounded-lg px-2.5 py-1.5 font-semibold">
                    المساحة المتاحة تتسع لنحو{' '}
                    <span className="font-mono-num font-extrabold tabular-nums">
                      {roofCapacityPreview.maxPanelsCount}
                    </span>{' '}
                    لوحاً (~
                    <span className="font-mono-num font-extrabold tabular-nums">
                      {formatNumber(roofCapacityPreview.maxCapacityKwp, 1)} kWp
                    </span>
                    ) بمسافة صفوف{' '}
                    <span className="font-mono-num font-bold tabular-nums">
                      {roofCapacityPreview.rowPitchM} م
                    </span>
                  </div>
                )}
              </div>

              {/* 2. Building Height / Floors */}
              <div className="bg-slate-50 border border-slate-200 rounded-xl p-4 space-y-2.5">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2 text-xs font-extrabold text-slate-900">
                    <Building2 className="w-4 h-4 text-slate-700" aria-hidden="true" />
                    <span>2. ارتفاع المبنى</span>
                  </div>
                  <span className="font-mono-num text-[11px] font-bold text-slate-600 tabular-nums">
                    ~{formatNumber(buildingHeightM, 1)} متر
                  </span>
                </div>

                <div className="grid grid-cols-2 gap-2.5">
                  <label className="block space-y-1">
                    <span className="text-[11px] font-bold text-slate-700">عدد الطوابق</span>
                    <select
                      value={buildingFloors}
                      onChange={(e) => {
                        const fl = Number(e.target.value) || 2;
                        setBuildingFloors(fl);
                        setBuildingHeightM(Number((fl * 3.3).toFixed(1)));
                      }}
                      className="w-full px-2.5 py-2 text-xs font-bold text-slate-900 bg-white border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-amber-500"
                    >
                      {[1, 2, 3, 4, 5, 6, 7, 8].map((n) => (
                        <option key={n} value={n}>
                          {n === 1 ? 'طابق واحد' : n === 2 ? 'طابقان' : `${n} طوابق`} (~{(n * 3.3).toFixed(1)} م)
                        </option>
                      ))}
                    </select>
                  </label>

                  <label className="block space-y-1">
                    <span className="text-[11px] font-bold text-slate-700">ارتفاع السطح (م)</span>
                    <input
                      type="number"
                      min={2.5}
                      max={40}
                      step={0.5}
                      value={buildingHeightM}
                      onChange={(e) =>
                        setBuildingHeightM(Math.max(2.5, Math.min(40, Number(e.target.value) || 6.6)))
                      }
                      className="w-full px-2.5 py-2 font-mono-num text-xs font-extrabold text-slate-900 bg-white border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-amber-500 tabular-nums"
                    />
                  </label>
                </div>
              </div>

              {/* 3. Rooftop Obstacles (Water Tanks, Solar Heater, Parapet, HVAC) */}
              <div className="bg-slate-50 border border-slate-200 rounded-xl p-4 space-y-2.5">
                <div className="text-xs font-extrabold text-slate-900">
                  3. ما الموجود على السطح؟ (خزانات، سخان، سور...)
                </div>
                <div className="grid grid-cols-2 gap-2">
                  {ROOF_OBSTACLE_OPTIONS.map((opt) => {
                    const selected = obstacles.includes(opt.id);
                    return (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => toggleObstacle(opt.id)}
                        className={`text-right p-2.5 rounded-lg border transition-colors cursor-pointer ${
                          selected
                            ? 'bg-amber-50 border-amber-500 text-slate-950'
                            : 'bg-white border-slate-200 text-slate-700 hover:border-slate-400'
                        }`}
                      >
                        <div className="text-[11px] font-extrabold">{opt.labelAr}</div>
                        <div className="text-[10px] text-slate-500 mt-0.5 leading-snug">
                          {opt.hintAr}
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* 4. Surrounding Buildings & Shadow Assessment */}
              <div className="bg-slate-50 border border-slate-200 rounded-xl p-4 space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2 text-xs font-extrabold text-slate-900">
                    <Sun className="w-4 h-4 text-amber-700" aria-hidden="true" />
                    <span>4. المباني المجاورة وتقدير الظل</span>
                  </div>
                  <span
                    className={`font-mono-num text-[11px] font-extrabold tabular-nums ${
                      estimatedShadingLossPct >= 10
                        ? 'text-rose-700'
                        : estimatedShadingLossPct >= 4
                          ? 'text-amber-800'
                          : 'text-emerald-700'
                    }`}
                  >
                    فاقد ظل: {estimatedShadingLossPct}%
                  </span>
                </div>

                <div className="space-y-1.5">
                  {SURROUNDING_BUILDING_OPTIONS.map((opt) => {
                    const active = surroundingBuildings === opt.id;
                    return (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => {
                          setSurroundingBuildings(opt.id);
                          if (opt.id === 'none') {
                            setShadingDirection('none');
                          } else if (shadingDirection === 'none') {
                            setShadingDirection('south');
                          }
                        }}
                        className={`w-full text-right px-3 py-2 rounded-lg border transition-colors cursor-pointer ${
                          active
                            ? 'bg-amber-50 border-amber-500 text-slate-950'
                            : 'bg-white border-slate-200 text-slate-700 hover:border-slate-400'
                        }`}
                      >
                        <div className="text-[11px] font-extrabold">{opt.labelAr}</div>
                        <div className="text-[10px] text-slate-500">{opt.descAr}</div>
                      </button>
                    );
                  })}
                </div>

                {surroundingBuildings !== 'none' && (
                  <label className="block space-y-1 pt-1">
                    <span className="text-[11px] font-bold text-slate-700">
                      من أي جهة تقع المباني القريبة أو الظل؟
                    </span>
                    <select
                      value={shadingDirection === 'none' ? 'south' : shadingDirection}
                      onChange={(e) => setShadingDirection(e.target.value as ShadingDirectionId)}
                      className="w-full px-2.5 py-2 text-xs font-bold text-slate-900 bg-white border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-amber-500"
                    >
                      {SHADING_DIRECTION_OPTIONS.map((dir) => (
                        <option key={dir.id} value={dir.id}>
                          {dir.labelAr}
                        </option>
                      ))}
                    </select>
                  </label>
                )}

                {estimatedShadingLossPct >= 10 && (
                  <p className="text-[11px] font-semibold text-amber-900 bg-amber-50 border border-amber-300 rounded-lg px-2.5 py-1.5">
                    يُنصح بدراسة موضع الألواح أو رفع الهيكل المعدني (أو استخدام Optimizers) لتقليل فاقد الظل من المباني المجاورة.
                  </p>
                )}
              </div>
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="shrink-0 px-4 sm:px-6 py-3.5 border-t border-slate-200 flex flex-wrap items-center justify-between gap-2.5 bg-slate-50">
          <div className="text-[11px] text-slate-600">
            يُحتسب تأثير المساحة، الاتجاه، العوائق، ونسبة الظل تلقائياً في نتائج الحاسبة.
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-xs sm:text-sm font-bold text-slate-700 bg-white border border-slate-300 rounded-xl hover:bg-slate-100 cursor-pointer"
            >
              إلغاء
            </button>
            <button
              type="button"
              onClick={() => {
                const confirmedPolygon = hasUserDrawnPolygon
                  ? activeZone?.path ?? []
                  : [];
                const resolvedMunicipality =
                  siteSnapshot?.municipalityAr?.trim() || previewResolved.municipalityAr;
                onConfirmLocation({
                  resolved: {
                    ...previewResolved,
                    municipalityAr: resolvedMunicipality,
                  },
                  siteAddressAr: siteAddressResolved,
                  roofAreaM2:
                    roofAreaM2 ??
                    (detectedAreaAvailable ? Math.round(detectedAreaAvailable) : null),
                  roofAzimuthDeg,
                  buildingFloors,
                  buildingHeightM,
                  obstacles,
                  surroundingBuildings,
                  shadingDirection:
                    surroundingBuildings === 'none' ? 'none' : shadingDirection,
                  shadingLossPct: estimatedShadingLossPct,
                  roofPolygon: confirmedPolygon,
                  preferredMapType: mapType,
                });
                onClose();
              }}
              className="px-5 py-2 text-xs sm:text-sm font-extrabold text-slate-950 bg-amber-400 hover:bg-amber-500 rounded-xl cursor-pointer"
            >
              اعتماد الموقع وتفاصيل السطح
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

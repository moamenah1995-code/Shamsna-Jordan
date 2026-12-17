import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  APIProvider,
  AdvancedMarker,
  Map,
  type MapMouseEvent,
  Pin,
} from '@vis.gl/react-google-maps';
import {
  ArrowRight,
  Camera,
  CheckCircle2,
  Crosshair,
  Loader2,
  MapPin,
  RotateCcw,
  Search,
  X,
} from 'lucide-react';
import { Cell, Pie, PieChart, ResponsiveContainer, Tooltip } from 'recharts';
import { JORDAN_GOVERNORATES } from '../../data/jordanSolarData';
import { useGoogleMapsApiKey } from '../../lib/hooks/useGoogleMapsApiKey';
import { formatJod, formatNumber } from '../../utils/calculatorEngine';
import { resolveLocationByPin } from '../../utils/visitorFlowStorage';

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
            <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
            <span>اختيار القطاع</span>
          </button>
          <span aria-hidden="true" className="text-slate-300">
            ·
          </span>
          <span className="font-bold text-amber-800">{sectorTitleAr}</span>
        </div>

        <div className="flex items-center gap-3 text-xs">
          <span className="text-emerald-700 font-semibold">حفظ تلقائي مفعّل</span>
          <span aria-hidden="true" className="text-slate-300">·</span>
          <button
            type="button"
            onClick={onResetDraft}
            className="inline-flex items-center gap-1 text-slate-600 hover:text-slate-900 font-semibold cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
            <span>البدء من جديد</span>
          </button>
        </div>
      </div>

      <div className="space-y-2">
        <div className="flex items-baseline justify-between gap-2">
          <h1 className="font-display text-lg sm:text-xl font-extrabold text-slate-900">
            {currentStepTitle}
          </h1>
          <span className="font-mono-num text-xs sm:text-sm font-extrabold text-amber-800 whitespace-nowrap tabular-nums">
            الخطوة {currentStep} من {totalSteps}
          </span>
        </div>

        <div
          className="w-full h-2.5 bg-slate-100 rounded-full overflow-hidden"
          role="progressbar"
          aria-valuenow={currentStep}
          aria-valuemin={1}
          aria-valuemax={totalSteps}
          aria-label={`الخطوة ${currentStep} من ${totalSteps}`}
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

interface SimplifiedGpsMapModalProps {
  isOpen: boolean;
  initialLat: number;
  initialLng: number;
  onClose: () => void;
  onConfirmLocation: (resolved: ReturnType<typeof resolveLocationByPin>) => void;
}

export const SimplifiedGpsMapModal: React.FC<SimplifiedGpsMapModalProps> = ({
  isOpen,
  initialLat,
  initialLng,
  onClose,
  onConfirmLocation,
}) => {
  const { apiKey, isResolving } = useGoogleMapsApiKey();
  const [pinPos, setPinPos] = useState<{ lat: number; lng: number }>({
    lat: initialLat,
    lng: initialLng,
  });
  const [searchQuery, setSearchQuery] = useState('');
  const [searching, setSearching] = useState(false);
  const [locatingGps, setLocatingGps] = useState(false);
  const [statusNote, setStatusNote] = useState<string | null>(null);
  const [mapLoadFailed, setMapLoadFailed] = useState(false);

  useEffect(() => {
    if (isOpen) {
      setPinPos({ lat: initialLat, lng: initialLng });
      setStatusNote(null);
      setMapLoadFailed(false);
    }
  }, [isOpen, initialLat, initialLng]);

  useEffect(() => {
    const handleAuthFailure = () => setMapLoadFailed(true);
    window.addEventListener('gmp-auth-failure', handleAuthFailure);
    window.addEventListener('gmp-quota-exceeded', handleAuthFailure);
    return () => {
      window.removeEventListener('gmp-auth-failure', handleAuthFailure);
      window.removeEventListener('gmp-quota-exceeded', handleAuthFailure);
    };
  }, []);

  const previewResolved = resolveLocationByPin(pinPos.lat, pinPos.lng);

  const handleUseBrowserGps = useCallback(() => {
    if (!navigator.geolocation) {
      setStatusNote('المتصفح لا يدعم تحديد الموقع التلقائي؛ انقر على الخريطة أو اختر المحافظة.');
      return;
    }
    setLocatingGps(true);
    setStatusNote(null);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const lat = Number(pos.coords.latitude.toFixed(6));
        const lng = Number(pos.coords.longitude.toFixed(6));
        setPinPos({ lat, lng });
        setLocatingGps(false);
        setStatusNote('تم التقاط موقعك الجغرافي الحالي بنجاح.');
      },
      () => {
        setLocatingGps(false);
        setStatusNote('تعذر الوصول إلى GPS؛ يمكنك البحث عن اسم الحي أو النقر مباشرة على الخريطة.');
      },
      { enableHighAccuracy: true, timeout: 9000 }
    );
  }, []);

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
          setPinPos({ lat: first.lat, lng: first.lng });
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

  if (!isOpen) return null;

  return (
    <div
      dir="rtl"
      className="fixed inset-0 z-50 bg-slate-950/65 flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-label="تحديد موقع المنزل على الخريطة"
    >
      <div className="bg-white border border-slate-200 rounded-2xl w-full max-w-3xl overflow-hidden flex flex-col max-h-[90vh]">
        <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between gap-3">
          <div>
            <h2 className="font-display text-base sm:text-lg font-extrabold text-slate-900">
              تحديد موقع المنزل لتعيين شركة التوزيع وزاوية الميل
            </h2>
            <p className="text-xs text-slate-600">
              انقر فوق سطح منزلك أو استخدم GPS لاستخراج الإحداثيات تلقائياً
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="إغلاق الخريطة"
            className="w-9 h-9 rounded-lg border border-slate-200 flex items-center justify-center text-slate-600 hover:text-slate-900 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-4 sm:p-5 space-y-4 overflow-y-auto">
          <div className="flex flex-col sm:flex-row gap-2.5">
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
                  placeholder="ابحث عن المنطقة أو الحي (مثلاً: خلدا، عمّان)"
                  className="w-full pr-9 pl-3 py-2 text-xs sm:text-sm bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-amber-500"
                />
              </div>
              <button
                type="submit"
                disabled={searching}
                className="px-4 py-2 text-xs font-extrabold text-slate-900 bg-slate-100 hover:bg-slate-200 border border-slate-300 rounded-xl cursor-pointer whitespace-nowrap"
              >
                {searching ? 'بحث...' : 'بحث'}
              </button>
            </form>

            <button
              type="button"
              onClick={handleUseBrowserGps}
              disabled={locatingGps}
              className="inline-flex items-center justify-center gap-2 px-4 py-2 text-xs font-extrabold text-slate-950 bg-amber-400 hover:bg-amber-500 rounded-xl cursor-pointer whitespace-nowrap"
            >
              {locatingGps ? (
                <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />
              ) : (
                <Crosshair className="w-4 h-4" aria-hidden="true" />
              )}
              <span>موقعي الحالي (GPS)</span>
            </button>
          </div>

          <div className="h-72 sm:h-80 w-full rounded-xl overflow-hidden border border-slate-200 bg-slate-100">
            {isResolving ? (
              <div className="h-full flex items-center justify-center text-xs font-semibold text-slate-600">
                جاري تحميل خرائط الأقمار الصناعية...
              </div>
            ) : apiKey && !mapLoadFailed ? (
              <APIProvider apiKey={apiKey} onError={() => setMapLoadFailed(true)}>
                <Map
                  center={pinPos}
                  defaultZoom={16}
                  mapTypeId="hybrid"
                  mapId="shamsuna_visitor_pin_map"
                  gestureHandling="greedy"
                  onClick={(ev: MapMouseEvent) => {
                    const ll = ev.detail.latLng;
                    if (ll) {
                      setPinPos({
                        lat: Number(ll.lat.toFixed(6)),
                        lng: Number(ll.lng.toFixed(6)),
                      });
                    }
                  }}
                >
                  <AdvancedMarker position={pinPos}>
                    <Pin background="#f59e0b" borderColor="#0f172a" glyphColor="#0f172a" />
                  </AdvancedMarker>
                </Map>
              </APIProvider>
            ) : (
              <div className="h-full p-4 flex flex-col justify-center items-center text-center space-y-3">
                <MapPin className="w-8 h-8 text-amber-700" aria-hidden="true" />
                <p className="text-xs font-bold text-slate-700">
                  اختر موقعاً تقريبياً من مراكز المحافظات التالية أو استخدم GPS أعلاه:
                </p>
                <div className="flex flex-wrap justify-center gap-1.5 max-w-lg">
                  {JORDAN_GOVERNORATES.map((g) => (
                    <button
                      key={g.id}
                      type="button"
                      onClick={() => setPinPos({ lat: g.lat, lng: g.lng })}
                      className={`px-2.5 py-1 rounded-lg text-xs font-bold border cursor-pointer ${
                        previewResolved.governorateId === g.id
                          ? 'bg-slate-900 text-white border-slate-900'
                          : 'bg-white text-slate-700 border-slate-200 hover:border-amber-500'
                      }`}
                    >
                      {g.nameAr}
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>

          {statusNote && (
            <p className="text-xs font-semibold text-emerald-700">{statusNote}</p>
          )}

          {/* Extracted Telemetry Preview */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 bg-slate-50 border border-slate-200 rounded-xl p-3 text-xs">
            <div>
              <div className="text-slate-500">المحافظة / المنطقة</div>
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
              <div className="text-slate-500">زاوية الميل المثلى</div>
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
        </div>

        <div className="px-5 py-4 border-t border-slate-200 flex items-center justify-end gap-2.5 bg-slate-50">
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
              onConfirmLocation(previewResolved);
              onClose();
            }}
            className="px-5 py-2 text-xs sm:text-sm font-extrabold text-slate-950 bg-amber-400 hover:bg-amber-500 rounded-xl cursor-pointer"
          >
            اعتماد الموقع وتطبيق الإحداثيات
          </button>
        </div>
      </div>
    </div>
  );
};

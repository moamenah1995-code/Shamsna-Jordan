import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  BatteryCharging,
  CheckCircle2,
  Cpu,
  Gauge,
  Plus,
  ShieldAlert,
  Trash2,
  Zap,
} from 'lucide-react';

interface SurgeLoadItem {
  id: string;
  nameAr: string;
  runningWatts: number;
  qty: number;
  surgeMultiplier: number;
  isInductive: boolean;
  enabled: boolean;
}

const DEFAULT_SURGE_LOADS: SurgeLoadItem[] = [
  {
    id: 'submersible-pump-2hp',
    nameAr: 'مضخة مياه غاطسة (2 حصان)',
    runningWatts: 1500,
    qty: 1,
    surgeMultiplier: 3.5,
    isInductive: true,
    enabled: true,
  },
  {
    id: 'ac-non-inverter-15t',
    nameAr: 'مكيف تقليدي (1.5 طن Non-Inverter)',
    runningWatts: 1800,
    qty: 1,
    surgeMultiplier: 3.0,
    isInductive: true,
    enabled: true,
  },
  {
    id: 'ac-inverter-15t',
    nameAr: 'مكيف انفيرتر موفر (1.5 طن)',
    runningWatts: 1200,
    qty: 1,
    surgeMultiplier: 1.35,
    isInductive: true,
    enabled: false,
  },
  {
    id: 'surface-pump-1hp',
    nameAr: 'مضخة مياه منزلية سطحية (1 حصان)',
    runningWatts: 750,
    qty: 1,
    surgeMultiplier: 3.2,
    isInductive: true,
    enabled: false,
  },
  {
    id: 'fridge-freezer',
    nameAr: 'ثلاجة / فريزر منزلي',
    runningWatts: 250,
    qty: 1,
    surgeMultiplier: 2.8,
    isInductive: true,
    enabled: true,
  },
  {
    id: 'air-compressor-3hp',
    nameAr: 'كمبريسور هواء ورشة (3 حصان)',
    runningWatts: 2200,
    qty: 1,
    surgeMultiplier: 3.6,
    isInductive: true,
    enabled: false,
  },
  {
    id: 'base-resistive',
    nameAr: 'إنارة + تلفاز + راوتر (أحمال مستمرة)',
    runningWatts: 450,
    qty: 1,
    surgeMultiplier: 1.0,
    isInductive: false,
    enabled: true,
  },
];

const fmt = (val: number, decimals = 1) =>
  new Intl.NumberFormat('en-US', {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  }).format(val);

export const SurgeLoadCalculator: React.FC = () => {
  const [loads, setLoads] = useState<SurgeLoadItem[]>(DEFAULT_SURGE_LOADS);
  const [phaseMode, setPhaseMode] = useState<'1p_230v' | '3p_400v'>('1p_230v');
  const [simultaneityMode, setSimultaneityMode] = useState<'single_max' | 'two_motors'>('single_max');
  const [useSoftStarterVfd, setUseSoftStarterVfd] = useState<boolean>(false);

  const [inverterRatedKw, setInverterRatedKw] = useState<number>(8);
  const [inverterSurgeFactor, setInverterSurgeFactor] = useState<number>(2.0);
  const [batteryBusV, setBatteryBusV] = useState<51.2 | 400>(51.2);
  const [hasBackupGenerator, setHasBackupGenerator] = useState<boolean>(true);
  const [generatorKva, setGeneratorKva] = useState<number>(15);

  const [customName, setCustomName] = useState<string>('');
  const [customWatts, setCustomWatts] = useState<number>(1100);
  const [customSurge, setCustomSurge] = useState<number>(3.2);

  const handleToggleLoad = (id: string) => {
    setLoads((prev) =>
      prev.map((item) => (item.id === id ? { ...item, enabled: !item.enabled } : item))
    );
  };

  const handleUpdateQty = (id: string, qty: number) => {
    setLoads((prev) =>
      prev.map((item) =>
        item.id === id ? { ...item, qty: Math.max(1, Math.min(10, Math.round(qty) || 1)) } : item
      )
    );
  };

  const handleRemoveLoad = (id: string) => {
    setLoads((prev) => prev.filter((item) => item.id !== id));
  };

  const handleAddCustom = (e: React.FormEvent) => {
    e.preventDefault();
    const label = customName.trim() || 'حمل حثي / محرك مخصص';
    const next: SurgeLoadItem = {
      id: `surge-custom-${Date.now()}`,
      nameAr: label,
      runningWatts: Math.max(50, Math.min(30000, Number(customWatts) || 500)),
      qty: 1,
      surgeMultiplier: Math.max(1.0, Math.min(5.0, Number(customSurge) || 1.0)),
      isInductive: customSurge > 1.1,
      enabled: true,
    };
    setLoads((prev) => [...prev, next]);
    setCustomName('');
  };

  const calc = useMemo(() => {
    const active = loads.filter((l) => l.enabled);

    const totalRunningW = active.reduce((sum, l) => sum + l.runningWatts * l.qty, 0);

    // Individual motor starting surge deltas (extra watts above steady-state running watts)
    const unitDeltas: Array<{ nameAr: string; deltaW: number; effectiveFactor: number }> = [];
    for (const item of active) {
      const effectiveFactor =
        item.isInductive && useSoftStarterVfd && item.surgeMultiplier > 1.5
          ? 1.45
          : item.surgeMultiplier;
      const singleUnitDelta = Math.max(0, item.runningWatts * (effectiveFactor - 1));
      for (let q = 0; q < item.qty; q++) {
        unitDeltas.push({
          nameAr: item.nameAr,
          deltaW: singleUnitDelta,
          effectiveFactor,
        });
      }
    }

    unitDeltas.sort((a, b) => b.deltaW - a.deltaW);
    const maxDelta1 = unitDeltas[0]?.deltaW ?? 0;
    const maxDelta2 = unitDeltas[1]?.deltaW ?? 0;
    const appliedSurgeDeltaW =
      simultaneityMode === 'two_motors' ? maxDelta1 + maxDelta2 : maxDelta1;

    const peakSurgeW = totalRunningW + appliedSurgeDeltaW;
    const totalRunningKw = totalRunningW / 1000;
    const peakSurgeKw = peakSurgeW / 1000;

    // AC Current (PF 0.85 for inductive mix)
    const pf = 0.85;
    const runningAmpsAc =
      phaseMode === '1p_230v'
        ? totalRunningW / (230 * pf)
        : totalRunningW / (Math.sqrt(3) * 400 * pf);
    const peakSurgeAmpsAc =
      phaseMode === '1p_230v'
        ? peakSurgeW / (230 * 0.72) // lower starting PF during LRA
        : peakSurgeW / (Math.sqrt(3) * 400 * 0.72);

    // Battery DC Current during Surge (assuming 92% inverter DC->AC surge efficiency)
    const dcBatterySurgeAmps = peakSurgeW / 0.92 / batteryBusV;

    // Inverter verification
    const inverterPeakCapacityKw = inverterRatedKw * inverterSurgeFactor;
    const inverterContinuousOk = inverterRatedKw >= totalRunningKw * 1.1; // 10% headroom
    const inverterSurgeOk = inverterPeakCapacityKw >= peakSurgeKw;

    // Minimum recommended inverter (continuous >= running*1.25 AND rated*surgeFactor >= peakSurge*1.15)
    const minInverterContinuousKw = totalRunningKw * 1.25;
    const minInverterForSurgeKw = (peakSurgeKw * 1.15) / inverterSurgeFactor;
    const recommendedMinInverterKw = Math.ceil(
      Math.max(minInverterContinuousKw, minInverterForSurgeKw)
    );

    // Backup Generator verification (PF 0.8 -> continuous kW = kVA*0.8; step surge ~ kVA*1.10)
    const genContinuousKw = generatorKva * 0.8;
    const genSurgeCapKw = generatorKva * 1.15;
    const generatorOk = genContinuousKw >= totalRunningKw && genSurgeCapKw >= peakSurgeKw;
    const recommendedMinGeneratorKva = Math.ceil(
      Math.max(totalRunningKw / 0.75, peakSurgeKw / 1.1)
    );

    // Potential savings if VFD/Soft-Starter enabled
    const rawDeltaWithoutVfd = active.reduce((maxD, item) => {
      const d = Math.max(0, item.runningWatts * (item.surgeMultiplier - 1));
      return Math.max(maxD, d);
    }, 0);
    const vfdSavingKw = Math.max(0, (rawDeltaWithoutVfd - maxDelta1) / 1000);

    return {
      activeCount: active.length,
      totalRunningKw,
      peakSurgeKw,
      runningAmpsAc,
      peakSurgeAmpsAc,
      dcBatterySurgeAmps,
      inverterPeakCapacityKw,
      inverterContinuousOk,
      inverterSurgeOk,
      recommendedMinInverterKw,
      genContinuousKw,
      genSurgeCapKw,
      generatorOk,
      recommendedMinGeneratorKva,
      dominantMotorName: unitDeltas[0]?.nameAr ?? 'لا يوجد',
      vfdSavingKw,
    };
  }, [
    loads,
    phaseMode,
    simultaneityMode,
    useSoftStarterVfd,
    inverterRatedKw,
    inverterSurgeFactor,
    batteryBusV,
    generatorKva,
  ]);

  const overallPass =
    calc.inverterContinuousOk &&
    calc.inverterSurgeOk &&
    (!hasBackupGenerator || calc.generatorOk);

  return (
    <div id="surge-load-calculator" className="space-y-6">
      {/* Header Banner */}
      <div className="bg-white border border-slate-200 rounded-2xl p-5 sm:p-6 space-y-4">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="space-y-1">
            <div className="text-xs font-extrabold text-amber-800 flex items-center gap-1.5">
              <Zap className="w-4 h-4 text-amber-700" aria-hidden="true" />
              <span>حاسبة أحمال بدء التشغيل (Surge Load Calculator) للأحمال الحثية</span>
            </div>
            <h3 className="font-display text-lg sm:text-xl font-extrabold text-slate-900">
              فحص قدرة العاكس والمولد على إقلاع المضخات والمكيفات (Off-Grid &amp; Hybrid Backup)
            </h3>
            <p className="text-xs sm:text-sm text-slate-600 max-w-2xl">
              تسحب المحركات الحثية لحظة الإقلاع تياراً يتجاوز تيار التشغيل بـ 3 إلى 4 أضعاف (Locked Rotor Amps). تحقّق هنا من عدم هبوط الجهد أو فصل العاكس (Overload Trip) عند تشغيل المضخات أو المكيفات.
            </p>
          </div>

          <div
            className={`rounded-xl px-4 py-3 border flex items-center gap-2.5 shrink-0 ${
              overallPass
                ? 'bg-emerald-50 border-emerald-200 text-emerald-900'
                : 'bg-rose-50 border-rose-200 text-rose-900'
            }`}
          >
            {overallPass ? (
              <CheckCircle2 className="w-5 h-5 text-emerald-700 shrink-0" aria-hidden="true" />
            ) : (
              <AlertTriangle className="w-5 h-5 text-rose-700 shrink-0" aria-hidden="true" />
            )}
            <div className="text-xs">
              <div className="font-extrabold">
                {overallPass ? 'النظام يتحمل ذروة الإقلاع بأمان' : 'تحذير: ذروة الإقلاع تتجاوز قدرة العاكس أو المولد'}
              </div>
              <div className="font-mono-num">
                العاكس الأدنى الموصى به: {calc.recommendedMinInverterKw} kW
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Main 12-Col Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left: Loads & System Settings (lg:col-span-7) */}
        <div className="lg:col-span-7 space-y-5">
          {/* Electrical & Scenario Settings */}
          <div className="bg-white border border-slate-200 rounded-2xl p-5 space-y-4">
            <div className="text-xs font-extrabold text-slate-900 flex items-center gap-2">
              <Cpu className="w-4 h-4 text-amber-700" aria-hidden="true" />
              <span>إعدادات الشبكة وسيناريو التشغيل المتزامن</span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
              <div className="space-y-1.5">
                <span className="font-bold text-slate-700 block">جهد وطور التشغيل:</span>
                <div className="grid grid-cols-2 gap-1.5">
                  <button
                    type="button"
                    onClick={() => setPhaseMode('1p_230v')}
                    className={`py-2 px-2 rounded-lg font-bold border cursor-pointer ${
                      phaseMode === '1p_230v'
                        ? 'bg-slate-900 text-white border-slate-900'
                        : 'bg-slate-50 text-slate-700 border-slate-200'
                    }`}
                  >
                    1 فاز (230V)
                  </button>
                  <button
                    type="button"
                    onClick={() => setPhaseMode('3p_400v')}
                    className={`py-2 px-2 rounded-lg font-bold border cursor-pointer ${
                      phaseMode === '3p_400v'
                        ? 'bg-slate-900 text-white border-slate-900'
                        : 'bg-slate-50 text-slate-700 border-slate-200'
                    }`}
                  >
                    3 فاز (400V)
                  </button>
                </div>
              </div>

              <div className="space-y-1.5">
                <span className="font-bold text-slate-700 block">سيناريو الإقلاع:</span>
                <div className="grid grid-cols-2 gap-1.5">
                  <button
                    type="button"
                    onClick={() => setSimultaneityMode('single_max')}
                    className={`py-2 px-2 rounded-lg font-bold border cursor-pointer ${
                      simultaneityMode === 'single_max'
                        ? 'bg-slate-900 text-white border-slate-900'
                        : 'bg-slate-50 text-slate-700 border-slate-200'
                    }`}
                  >
                    أكبر محرك منفرد
                  </button>
                  <button
                    type="button"
                    onClick={() => setSimultaneityMode('two_motors')}
                    className={`py-2 px-2 rounded-lg font-bold border cursor-pointer ${
                      simultaneityMode === 'two_motors'
                        ? 'bg-amber-400 text-slate-950 border-amber-500'
                        : 'bg-slate-50 text-slate-700 border-slate-200'
                    }`}
                  >
                    تزامن محركين
                  </button>
                </div>
              </div>

              <div className="space-y-1.5">
                <span className="font-bold text-slate-700 block">مخفض إقلاع (VFD / Soft-Start):</span>
                <button
                  type="button"
                  onClick={() => setUseSoftStarterVfd((v) => !v)}
                  className={`w-full py-2 px-3 rounded-lg font-bold border transition-colors cursor-pointer ${
                    useSoftStarterVfd
                      ? 'bg-emerald-700 text-white border-emerald-700'
                      : 'bg-slate-50 text-slate-700 border-slate-200 hover:border-slate-400'
                  }`}
                >
                  {useSoftStarterVfd ? 'مُفعّل (يخفض Surge لـ 1.45×)' : 'إقلاع مباشر DOL (بدون مخفض)'}
                </button>
              </div>
            </div>
          </div>

          {/* Inductive Loads Checklist */}
          <div className="bg-white border border-slate-200 rounded-2xl p-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h4 className="font-display text-sm sm:text-base font-extrabold text-slate-900">
                الأحمال والمحركات المتصلة ({calc.activeCount} مفعّلة)
              </h4>
              <span className="text-[11px] text-slate-500">
                فعّل الأجهزة التي تعمل بالتوازي مع إقلاع المضخة أو المكيف
              </span>
            </div>

            <div className="space-y-2.5">
              {loads.map((item) => {
                const effFactor =
                  item.isInductive && useSoftStarterVfd && item.surgeMultiplier > 1.5
                    ? 1.45
                    : item.surgeMultiplier;
                const surgeW = Math.round(item.runningWatts * effFactor);
                return (
                  <div
                    key={item.id}
                    className={`rounded-xl p-3 border transition-colors flex flex-col sm:flex-row sm:items-center justify-between gap-3 ${
                      item.enabled
                        ? 'bg-amber-50/40 border-amber-300'
                        : 'bg-slate-50 border-slate-200 opacity-75'
                    }`}
                  >
                    <label className="flex items-start gap-2.5 cursor-pointer flex-1">
                      <input
                        type="checkbox"
                        checked={item.enabled}
                        onChange={() => handleToggleLoad(item.id)}
                        className="mt-1 w-4 h-4 accent-slate-900 rounded cursor-pointer"
                      />
                      <div className="space-y-0.5">
                        <div className="text-xs sm:text-sm font-bold text-slate-900">
                          {item.nameAr}
                        </div>
                        <div className="flex flex-wrap items-center gap-x-3 gap-y-0.5 text-[11px] font-mono-num text-slate-600">
                          <span>تشغيل: {item.runningWatts} W</span>
                          <span className={effFactor >= 2.5 ? 'font-bold text-amber-800' : ''}>
                            معامل الإقلاع: {effFactor.toFixed(2)}× ({surgeW} W)
                          </span>
                        </div>
                      </div>
                    </label>

                    <div className="flex items-center gap-2 self-end sm:self-center shrink-0">
                      <span className="text-[11px] text-slate-500">العدد:</span>
                      <input
                        type="number"
                        min={1}
                        max={10}
                        value={item.qty}
                        onChange={(e) => handleUpdateQty(item.id, Number(e.target.value))}
                        aria-label={`عدد ${item.nameAr}`}
                        className="w-14 px-2 py-1 text-xs font-mono-num font-bold text-center bg-white border border-slate-300 rounded-lg text-slate-900"
                      />
                      {item.id.startsWith('surge-custom-') && (
                        <button
                          type="button"
                          onClick={() => handleRemoveLoad(item.id)}
                          className="p-1.5 text-slate-400 hover:text-rose-600 cursor-pointer"
                          aria-label={`حذف ${item.nameAr}`}
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Add Custom Inductive Load */}
            <form
              onSubmit={handleAddCustom}
              className="pt-3 border-t border-slate-200 grid grid-cols-12 gap-2 items-end text-xs"
            >
              <div className="col-span-12 sm:col-span-5 space-y-1">
                <label className="text-[11px] font-bold text-slate-600 block">
                  إضافة مضخة أو جهاز آخر
                </label>
                <input
                  type="text"
                  value={customName}
                  onChange={(e) => setCustomName(e.target.value)}
                  placeholder="مثلاً: مضخة غاطسة 3 حصان"
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-lg text-slate-900"
                />
              </div>
              <div className="col-span-5 sm:col-span-3 space-y-1">
                <label className="text-[11px] font-bold text-slate-600 block">القدرة (W)</label>
                <input
                  type="number"
                  min={50}
                  max={30000}
                  value={customWatts}
                  onChange={(e) => setCustomWatts(Number(e.target.value))}
                  className="w-full px-2.5 py-2 font-mono-num bg-slate-50 border border-slate-300 rounded-lg text-slate-900"
                />
              </div>
              <div className="col-span-5 sm:col-span-3 space-y-1">
                <label className="text-[11px] font-bold text-slate-600 block">معامل الإقلاع</label>
                <select
                  value={customSurge}
                  onChange={(e) => setCustomSurge(Number(e.target.value))}
                  className="w-full px-2 py-2 font-mono-num bg-slate-50 border border-slate-300 rounded-lg text-slate-900"
                >
                  <option value={1.0}>1.0× (مقاومي)</option>
                  <option value={1.35}>1.35× (انفيرتر)</option>
                  <option value={2.8}>2.8× (ثلاجة/فريزر)</option>
                  <option value={3.5}>3.5× (مضخة/كمبريسور)</option>
                  <option value={4.2}>4.2× (محرك ثقيل DOL)</option>
                </select>
              </div>
              <div className="col-span-2 sm:col-span-1">
                <button
                  type="submit"
                  aria-label="إضافة حمل مخصص"
                  className="w-full min-h-[36px] inline-flex items-center justify-center bg-slate-900 hover:bg-slate-800 text-white rounded-lg cursor-pointer"
                >
                  <Plus className="w-4 h-4" />
                </button>
              </div>
            </form>
          </div>
        </div>

        {/* Right: Inverter + Generator Check & Results (lg:col-span-5) */}
        <div className="lg:col-span-5 space-y-5">
          {/* Inverter & Generator Specs Input */}
          <div className="bg-white border border-slate-200 rounded-2xl p-5 space-y-4">
            <div className="text-xs font-extrabold text-slate-900 flex items-center gap-2">
              <Gauge className="w-4 h-4 text-amber-700" aria-hidden="true" />
              <span>مواصفات العاكس والبطارية والمولد للمطابقة</span>
            </div>

            <div className="grid grid-cols-2 gap-3 text-xs">
              <div className="space-y-1">
                <label className="font-bold text-slate-700 block">قدرة العاكس المستمرة (kW)</label>
                <select
                  value={inverterRatedKw}
                  onChange={(e) => setInverterRatedKw(Number(e.target.value))}
                  className="w-full px-3 py-2 font-mono-num font-bold bg-slate-50 border border-slate-300 rounded-lg text-slate-900"
                >
                  {[3, 5, 6, 8, 10, 12, 15, 20, 30].map((kw) => (
                    <option key={kw} value={kw}>
                      {kw} kW
                    </option>
                  ))}
                </select>
              </div>

              <div className="space-y-1">
                <label className="font-bold text-slate-700 block">تحمل ذروة العاكس (5 ثوانٍ)</label>
                <select
                  value={inverterSurgeFactor}
                  onChange={(e) => setInverterSurgeFactor(Number(e.target.value))}
                  className="w-full px-3 py-2 font-mono-num font-bold bg-slate-50 border border-slate-300 rounded-lg text-slate-900"
                >
                  <option value={1.5}>1.5× ({fmt(inverterRatedKw * 1.5, 1)} kW)</option>
                  <option value={2.0}>2.0× ({fmt(inverterRatedKw * 2.0, 1)} kW قياسي)</option>
                </select>
              </div>

              <div className="space-y-1">
                <label className="font-bold text-slate-700 block">جهد بنك البطاريات (DC Bus)</label>
                <select
                  value={batteryBusV}
                  onChange={(e) => setBatteryBusV(Number(e.target.value) as 51.2 | 400)}
                  className="w-full px-3 py-2 font-mono-num font-bold bg-slate-50 border border-slate-300 rounded-lg text-slate-900"
                >
                  <option value={51.2}>51.2V (LV LiFePO4)</option>
                  <option value={400}>400V (HV LiFePO4)</option>
                </select>
              </div>

              <div className="space-y-1">
                <label className="flex items-center gap-1.5 font-bold text-slate-700 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={hasBackupGenerator}
                    onChange={(e) => setHasBackupGenerator(e.target.checked)}
                    className="accent-slate-900 cursor-pointer"
                  />
                  <span>مولد احتياطي (kVA)</span>
                </label>
                <select
                  disabled={!hasBackupGenerator}
                  value={generatorKva}
                  onChange={(e) => setGeneratorKva(Number(e.target.value))}
                  className="w-full px-3 py-2 font-mono-num font-bold bg-slate-50 border border-slate-300 rounded-lg text-slate-900 disabled:opacity-45"
                >
                  {[5, 7.5, 10, 15, 20, 30, 45, 60].map((kva) => (
                    <option key={kva} value={kva}>
                      {kva} kVA ({fmt(kva * 0.8, 1)} kW)
                    </option>
                  ))}
                </select>
              </div>
            </div>
          </div>

          {/* Real-Time Results Cards */}
          <div className="bg-slate-900 text-white rounded-2xl p-5 sm:p-6 space-y-5">
            <div className="grid grid-cols-2 gap-3">
              <div className="bg-slate-800/80 border border-slate-700 rounded-xl p-3.5 space-y-1">
                <div className="text-[11px] text-slate-300">الحمل المستمر (Running)</div>
                <div className="font-mono-num text-2xl font-extrabold text-white">
                  {fmt(calc.totalRunningKw, 2)} <span className="text-xs font-normal">kW</span>
                </div>
                <div className="font-mono-num text-[11px] text-slate-400">
                  {fmt(calc.runningAmpsAc, 1)} A AC
                </div>
              </div>

              <div className="bg-slate-800/80 border border-amber-500/40 rounded-xl p-3.5 space-y-1">
                <div className="text-[11px] text-amber-300 font-bold">ذروة الإقلاع (Peak Surge)</div>
                <div className="font-mono-num text-2xl font-extrabold text-amber-400">
                  {fmt(calc.peakSurgeKw, 2)} <span className="text-xs font-normal">kW</span>
                </div>
                <div className="font-mono-num text-[11px] text-amber-200/80">
                  LRA ~ {fmt(calc.peakSurgeAmpsAc, 1)} A AC
                </div>
              </div>
            </div>

            {/* Inverter + Battery + Generator Verdict Breakdown */}
            <div className="space-y-3 text-xs">
              <div
                className={`rounded-xl p-3.5 border flex items-start justify-between gap-3 ${
                  calc.inverterContinuousOk && calc.inverterSurgeOk
                    ? 'bg-emerald-950/50 border-emerald-500/40'
                    : 'bg-rose-950/60 border-rose-500/50'
                }`}
              >
                <div className="space-y-1">
                  <div className="font-extrabold text-white">
                    تحقق العاكس ({inverterRatedKw} kW · ذروة {fmt(calc.inverterPeakCapacityKw, 1)} kW)
                  </div>
                  <div className="text-slate-300">
                    {!calc.inverterContinuousOk
                      ? 'الحمل المستمر يتجاوز هامش أمان العاكس (تحتاج لترقية القدرة المستمرة).'
                      : !calc.inverterSurgeOk
                        ? `تيار إقلاع "${calc.dominantMotorName}" يتجاوز تحمل الذروة للعاكس!`
                        : 'يتحمل الحمل المستمر وذروة الإقلاع اللحظية بنجاح.'}
                  </div>
                </div>
                <span className="font-mono-num font-extrabold shrink-0 text-amber-300">
                  {calc.inverterContinuousOk && calc.inverterSurgeOk ? 'PASS' : 'FAIL'}
                </span>
              </div>

              <div className="bg-slate-800/60 border border-slate-700 rounded-xl p-3.5 flex items-start justify-between gap-3">
                <div className="space-y-1">
                  <div className="font-extrabold text-white flex items-center gap-1.5">
                    <BatteryCharging className="w-3.5 h-3.5 text-emerald-400" aria-hidden="true" />
                    <span>تيار السحب اللحظي من البطارية ({batteryBusV}V)</span>
                  </div>
                  <div className="text-slate-300">
                    تأكد أن حد الفصل الفوري في BMS للبطارية وقاطع DC يتحمل هذا التيار لمدة 3–5 ثوانٍ.
                  </div>
                </div>
                <span className="font-mono-num text-sm font-extrabold text-emerald-300 shrink-0">
                  {fmt(calc.dcBatterySurgeAmps, 0)} A DC
                </span>
              </div>

              {hasBackupGenerator && (
                <div
                  className={`rounded-xl p-3.5 border flex items-start justify-between gap-3 ${
                    calc.generatorOk
                      ? 'bg-emerald-950/50 border-emerald-500/40'
                      : 'bg-rose-950/60 border-rose-500/50'
                  }`}
                >
                  <div className="space-y-1">
                    <div className="font-extrabold text-white">
                      تحقق المولد الاحتياطي ({generatorKva} kVA ≈ {fmt(calc.genContinuousKw, 1)} kW)
                    </div>
                    <div className="text-slate-300">
                      {calc.generatorOk
                        ? 'المولد قادر على إقلاع المحرك دون هبوط حاد في التردد أو الجهد.'
                        : `المولد الحالي صغير على ذروة الإقلاع؛ الموصى به ≥ ${calc.recommendedMinGeneratorKva} kVA.`}
                    </div>
                  </div>
                  <span className="font-mono-num font-extrabold shrink-0 text-amber-300">
                    {calc.generatorOk ? 'PASS' : 'FAIL'}
                  </span>
                </div>
              )}
            </div>

            {/* Engineering Recommendation */}
            <div className="bg-slate-800 border border-slate-700 rounded-xl p-4 space-y-1.5 text-xs">
              <div className="font-extrabold text-amber-300 flex items-center gap-1.5">
                <ShieldAlert className="w-4 h-4 shrink-0" aria-hidden="true" />
                <span>التوصية الهندسية لمضخات ومكيفات الأنظمة المستقلة:</span>
              </div>
              <p className="text-slate-200 leading-relaxed">
                العاكس الموصى به لهذا الملف هو <strong className="text-white">{calc.recommendedMinInverterKw} kW</strong>
                {hasBackupGenerator ? (
                  <>
                    {' '}ومولد لا يقل عن <strong className="text-white">{calc.recommendedMinGeneratorKva} kVA</strong>
                  </>
                ) : null}
                .{' '}
                {!useSoftStarterVfd && calc.vfdSavingKw >= 1.5
                  ? `تركيب جهاز Soft-Starter أو VFD على "${calc.dominantMotorName}" يخفض ذروة الإقلاع بنحو ${fmt(calc.vfdSavingKw, 1)} kW ويوفر عليك تكبير العاكس والبطارية.`
                  : 'احرص على عدم تشغيل المضخات والمكيفات التقليدية في نفس الثانية، واستخدم مؤقت تأخير زمني (Time Delay Relay) بمقدار 30–60 ثانية بين الأجهزة.'}
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default SurgeLoadCalculator;

import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  Cpu,
  RotateCcw,
  ShieldAlert,
  ShieldCheck,
} from 'lucide-react';
import {
  JORDAN_INVERTERS_CATALOG,
  JORDAN_PV_MODULES_CATALOG,
} from '../data/jordanEquipmentCatalog';
import {
  calculateDynamicElectricalDesign,
  getGovernorateTMinSiteC,
  type SystemArchitecture,
} from '../utils/calculatorEngine';
import { InverterMarketComparisonPanel } from './InverterMarketComparisonPanel';

interface InverterStringAnalysisPanelProps {
  panelCount: number;
  panelWattage: number;
  systemSizeKwp: number;
  inverterCapacityKw: number;
  isThreePhaseSystem: boolean;
  governorateId: string;
  governorateNameAr: string;
  cellSummerMaxTempC?: number;
  systemArchitecture?: SystemArchitecture;
  annualYieldKwhBaseline?: number;
}

export const InverterStringAnalysisPanel: React.FC<InverterStringAnalysisPanelProps> = ({
  panelCount,
  panelWattage,
  systemSizeKwp,
  inverterCapacityKw,
  isThreePhaseSystem,
  governorateId,
  governorateNameAr,
  cellSummerMaxTempC = 65,
  systemArchitecture,
  annualYieldKwhBaseline,
}) => {
  const [inverterBrandId, setInverterBrandId] = useState<string>('auto');
  const [inverterMaxDcLimitOverrideV, setInverterMaxDcLimitOverrideV] = useState<number | undefined>(
    undefined
  );
  const [mpptMinVOverride, setMpptMinVOverride] = useState<number | undefined>(undefined);
  const [mpptMaxVOverride, setMpptMaxVOverride] = useState<number | undefined>(undefined);

  const [pvModuleBrandId, setPvModuleBrandId] = useState<string>('default');
  const [vocStcOverride, setVocStcOverride] = useState<number | undefined>(undefined);
  const [vmpStcOverride, setVmpStcOverride] = useState<number | undefined>(undefined);
  const [betaVocPctPerCOverride, setBetaVocPctPerCOverride] = useState<number | undefined>(undefined);
  const [betaVmpPctPerCOverride, setBetaVmpPctPerCOverride] = useState<number | undefined>(undefined);
  const [tMinSiteCOverride, setTMinSiteCOverride] = useState<number | undefined>(undefined);
  const [panelsPerStringOverride, setPanelsPerStringOverride] = useState<number | undefined>(
    undefined
  );

  const siteDefaultTMinC = useMemo(
    () => getGovernorateTMinSiteC(governorateId),
    [governorateId]
  );
  const effectiveTMinC = tMinSiteCOverride ?? siteDefaultTMinC;

  const electricalDesign = useMemo(
    () =>
      calculateDynamicElectricalDesign({
        panelCount,
        panelWattage,
        systemSizeKwp,
        inverterCapacityKw,
        isThreePhaseSystem,
        tMinSiteC: effectiveTMinC,
        cellSummerMaxTempC,
        vocStc: vocStcOverride,
        vmpStc: vmpStcOverride,
        betaVocPctPerC: betaVocPctPerCOverride,
        betaVmpPctPerC: betaVmpPctPerCOverride,
        inverterMaxDcLimitOverrideV,
        mpptMinV: mpptMinVOverride,
        mpptMaxV: mpptMaxVOverride,
        panelsPerStringOverride,
        inverterBrandId:
          inverterBrandId !== 'auto' && inverterBrandId !== 'custom'
            ? inverterBrandId
            : undefined,
        pvModuleBrandId: pvModuleBrandId !== 'default' ? pvModuleBrandId : undefined,
      }),
    [
      panelCount,
      panelWattage,
      systemSizeKwp,
      inverterCapacityKw,
      isThreePhaseSystem,
      effectiveTMinC,
      cellSummerMaxTempC,
      vocStcOverride,
      vmpStcOverride,
      betaVocPctPerCOverride,
      betaVmpPctPerCOverride,
      inverterMaxDcLimitOverrideV,
      mpptMinVOverride,
      mpptMaxVOverride,
      panelsPerStringOverride,
      inverterBrandId,
      pvModuleBrandId,
    ]
  );

  const hasOverrides =
    inverterBrandId !== 'auto' ||
    inverterMaxDcLimitOverrideV !== undefined ||
    mpptMinVOverride !== undefined ||
    mpptMaxVOverride !== undefined ||
    pvModuleBrandId !== 'default' ||
    vocStcOverride !== undefined ||
    tMinSiteCOverride !== undefined ||
    panelsPerStringOverride !== undefined;

  const handleResetAll = () => {
    setInverterBrandId('auto');
    setInverterMaxDcLimitOverrideV(undefined);
    setMpptMinVOverride(undefined);
    setMpptMaxVOverride(undefined);
    setPvModuleBrandId('default');
    setVocStcOverride(undefined);
    setVmpStcOverride(undefined);
    setBetaVocPctPerCOverride(undefined);
    setBetaVmpPctPerCOverride(undefined);
    setTMinSiteCOverride(undefined);
    setPanelsPerStringOverride(undefined);
  };

  return (
    <div className="bg-white border border-slate-200 rounded-2xl p-5 sm:p-6 space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-slate-100">
        <div className="flex items-center gap-2">
          <Cpu className="w-5 h-5 text-amber-600 shrink-0" aria-hidden="true" />
          <div>
            <h3 className="font-display text-base sm:text-lg font-extrabold text-slate-900">
              تحليل العاكس: أطوال السلاسل (String Lengths) والتحقق من Voc_max
            </h3>
            <p className="text-[11px] text-slate-500">
              محافظة {governorateNameAr} (T_min = {electricalDesign.tMinSiteC}°C) · {panelCount} لوح ({panelWattage}W) · عاكس {inverterCapacityKw} kW ({isThreePhaseSystem ? '3 فاز' : '1 فاز'})
            </p>
          </div>
        </div>
        {hasOverrides && (
          <button
            type="button"
            onClick={handleResetAll}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-bold text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg cursor-pointer whitespace-nowrap shrink-0"
          >
            <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
            <span>إعادة ضبط تلقائي</span>
          </button>
        )}
      </div>

      {/* Inverter, PV Module, Temperature & String Sizing Controls */}
      <div className="bg-slate-50 border border-slate-200 rounded-xl p-4 space-y-3 text-xs">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          <div>
            <label htmlFor="pro-inv-brand" className="block text-[11px] font-semibold text-slate-600 mb-1">
              طراز العاكس المرجعي
            </label>
            <select
              id="pro-inv-brand"
              value={inverterBrandId}
              onChange={(e) => {
                const id = e.target.value;
                setInverterBrandId(id);
                if (id === 'auto') {
                  setInverterMaxDcLimitOverrideV(undefined);
                  setMpptMinVOverride(undefined);
                  setMpptMaxVOverride(undefined);
                  return;
                }
                if (id === 'custom') {
                  setInverterMaxDcLimitOverrideV(
                    inverterMaxDcLimitOverrideV ?? electricalDesign.inverterMaxDcLimitV
                  );
                  setMpptMinVOverride(mpptMinVOverride ?? electricalDesign.mpptMinV);
                  setMpptMaxVOverride(mpptMaxVOverride ?? electricalDesign.mpptMaxV);
                  return;
                }
                const spec = JORDAN_INVERTERS_CATALOG.find((i) => i.id === id);
                if (spec) {
                  setInverterMaxDcLimitOverrideV(
                    isThreePhaseSystem ? spec.maxDcInputVoltageV : spec.maxDcInputVoltage1P_V
                  );
                  setMpptMinVOverride(isThreePhaseSystem ? spec.mpptMinV_3P : spec.mpptMinV_1P);
                  setMpptMaxVOverride(isThreePhaseSystem ? spec.mpptMaxV_3P : spec.mpptMaxV_1P);
                }
              }}
              className="w-full px-2.5 py-2 font-semibold text-slate-900 bg-white border border-slate-200 rounded-lg cursor-pointer"
            >
              <option value="auto">
                تلقائي ({isThreePhaseSystem ? '1000V — 3 فاز' : '600V — 1 فاز'})
              </option>
              {JORDAN_INVERTERS_CATALOG.map((inv) => (
                <option key={inv.id} value={inv.id}>
                  {inv.brand} ({isThreePhaseSystem ? `${inv.maxDcInputVoltageV}V` : `${inv.maxDcInputVoltage1P_V}V`})
                </option>
              ))}
              <option value="custom">مخصص (تعديل يدوي)</option>
            </select>
          </div>

          <div>
            <label htmlFor="pro-inv-vmax" className="block text-[11px] font-semibold text-slate-600 mb-1">
              حد DC الأقصى (V_dc,max)
            </label>
            <select
              id="pro-inv-vmax"
              value={inverterMaxDcLimitOverrideV ?? 0}
              onChange={(e) => {
                const v = Number(e.target.value);
                if (v > 0) {
                  if (inverterBrandId === 'auto') setInverterBrandId('custom');
                  setInverterMaxDcLimitOverrideV(v);
                } else {
                  setInverterMaxDcLimitOverrideV(undefined);
                }
              }}
              className="w-full px-2.5 py-2 font-mono-num font-bold text-slate-900 bg-white border border-slate-200 rounded-lg cursor-pointer"
            >
              <option value={0}>
                تلقائي ({isThreePhaseSystem ? '1000V' : '600V'})
              </option>
              <option value={500}>500V (Deye 1P)</option>
              <option value={600}>600V (قياسي 1P)</option>
              <option value={800}>800V (Deye LV 3P)</option>
              <option value={1000}>1000V (SMA / قياسي 3P)</option>
              <option value={1100}>1100V (Huawei / Sungrow)</option>
            </select>
          </div>

          <div>
            <label htmlFor="pro-pv-brand" className="block text-[11px] font-semibold text-slate-600 mb-1">
              مرجع اللوح (Voc_stc / β_Voc)
            </label>
            <select
              id="pro-pv-brand"
              value={pvModuleBrandId}
              onChange={(e) => {
                const id = e.target.value;
                setPvModuleBrandId(id);
                if (id === 'default') {
                  setVocStcOverride(undefined);
                  setVmpStcOverride(undefined);
                  setBetaVocPctPerCOverride(undefined);
                  setBetaVmpPctPerCOverride(undefined);
                  return;
                }
                const mod = JORDAN_PV_MODULES_CATALOG.find((m) => m.id === id);
                if (mod) {
                  setVocStcOverride(mod.vocStc);
                  setVmpStcOverride(mod.vmpStc);
                  setBetaVocPctPerCOverride(mod.betaVocPctPerC);
                  setBetaVmpPctPerCOverride(mod.betaVmpPctPerC);
                }
              }}
              className="w-full px-2.5 py-2 font-semibold text-slate-900 bg-white border border-slate-200 rounded-lg cursor-pointer"
            >
              <option value="default">قياسي (51.8V / -0.25%)</option>
              {JORDAN_PV_MODULES_CATALOG.map((m) => (
                <option key={m.id} value={m.id}>
                  {m.brand} ({m.vocStc}V)
                </option>
              ))}
            </select>
          </div>

          <div>
            <label htmlFor="pro-string-len" className="block text-[11px] font-semibold text-slate-600 mb-1">
              طول السلسلة المختبر (String)
            </label>
            <div className="flex items-center gap-1.5">
              <select
                id="pro-string-len"
                value={panelsPerStringOverride ?? 0}
                onChange={(e) => {
                  const v = Number(e.target.value);
                  setPanelsPerStringOverride(v > 0 ? v : undefined);
                }}
                className="flex-1 px-2 py-2 font-mono-num font-bold text-slate-900 bg-white border border-slate-200 rounded-lg cursor-pointer"
              >
                <option value={0}>
                  تلقائي ({electricalDesign.autoRecommendedPanelsPerString} لوح)
                </option>
                {Array.from({ length: panelCount }, (_, idx) => idx + 1).map((n) => (
                  <option key={n} value={n}>
                    {n} لوح ({Math.ceil(panelCount / n)} سلاسل)
                  </option>
                ))}
              </select>
              <button
                type="button"
                disabled={electricalDesign.recommendedPanelsPerString <= 1}
                onClick={() =>
                  setPanelsPerStringOverride(Math.max(1, electricalDesign.recommendedPanelsPerString - 1))
                }
                aria-label="تقليل طول السلسلة"
                className="px-2.5 py-2 font-mono-num font-extrabold bg-white border border-slate-200 rounded-lg hover:border-slate-400 disabled:opacity-40 cursor-pointer"
              >
                −
              </button>
              <button
                type="button"
                disabled={electricalDesign.recommendedPanelsPerString >= panelCount}
                onClick={() =>
                  setPanelsPerStringOverride(
                    Math.min(panelCount, electricalDesign.recommendedPanelsPerString + 1)
                  )
                }
                aria-label="زيادة طول السلسلة"
                className="px-2.5 py-2 font-mono-num font-extrabold bg-white border border-slate-200 rounded-lg hover:border-slate-400 disabled:opacity-40 cursor-pointer"
              >
                +
              </button>
            </div>
          </div>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-5 gap-2.5 pt-2 border-t border-slate-200/80">
          <div>
            <label htmlFor="pro-mppt-min" className="block text-[10px] font-semibold text-slate-600 mb-1">
              أدنى MPPT (V)
            </label>
            <input
              id="pro-mppt-min"
              type="number"
              min={60}
              max={400}
              step={5}
              value={electricalDesign.mpptMinV}
              onChange={(e) => {
                if (inverterBrandId === 'auto') setInverterBrandId('custom');
                setMpptMinVOverride(Math.max(60, Number(e.target.value) || 90));
              }}
              className="w-full px-2.5 py-1.5 font-mono-num font-bold text-slate-900 bg-white border border-slate-200 rounded-lg"
            />
          </div>
          <div>
            <label htmlFor="pro-mppt-max" className="block text-[10px] font-semibold text-slate-600 mb-1">
              أعلى MPPT (V)
            </label>
            <input
              id="pro-mppt-max"
              type="number"
              min={300}
              max={1050}
              step={10}
              value={electricalDesign.mpptMaxV}
              onChange={(e) => {
                if (inverterBrandId === 'auto') setInverterBrandId('custom');
                setMpptMaxVOverride(Math.max(300, Number(e.target.value) || 550));
              }}
              className="w-full px-2.5 py-1.5 font-mono-num font-bold text-slate-900 bg-white border border-slate-200 rounded-lg"
            />
          </div>
          <div>
            <label htmlFor="pro-voc-stc" className="block text-[10px] font-semibold text-slate-600 mb-1">
              Voc_stc للوح (V)
            </label>
            <input
              id="pro-voc-stc"
              type="number"
              min={30}
              max={75}
              step={0.1}
              value={electricalDesign.vocStcPerPanel}
              onChange={(e) => setVocStcOverride(Math.max(30, Number(e.target.value) || 51.8))}
              className="w-full px-2.5 py-1.5 font-mono-num font-bold text-slate-900 bg-white border border-slate-200 rounded-lg"
            />
          </div>
          <div>
            <label htmlFor="pro-beta-voc" className="block text-[10px] font-semibold text-slate-600 mb-1">
              معامل β_Voc (%/°C)
            </label>
            <input
              id="pro-beta-voc"
              type="number"
              min={-0.6}
              max={-0.1}
              step={0.01}
              value={electricalDesign.betaVocPctPerC}
              onChange={(e) => {
                const v = Number(e.target.value);
                if (Number.isFinite(v)) setBetaVocPctPerCOverride(v > 0 ? -v : v);
              }}
              className="w-full px-2.5 py-1.5 font-mono-num font-bold text-slate-900 bg-white border border-slate-200 rounded-lg"
            />
          </div>
          <div>
            <label htmlFor="pro-tmin" className="block text-[10px] font-semibold text-slate-600 mb-1">
              حرارة التصميم T_min (°C)
            </label>
            <input
              id="pro-tmin"
              type="number"
              min={-15}
              max={15}
              step={1}
              value={electricalDesign.tMinSiteC}
              onChange={(e) => {
                const v = Number(e.target.value);
                if (Number.isFinite(v)) setTMinSiteCOverride(Math.max(-15, Math.min(15, v)));
              }}
              className="w-full px-2.5 py-1.5 font-mono-num font-bold text-slate-900 bg-white border border-slate-200 rounded-lg"
            />
          </div>
        </div>
      </div>

      {/* Alerts */}
      {(!electricalDesign.isWithinInverterVocLimit || electricalDesign.vocAlertAr) && (
        <div className="bg-rose-50 border-2 border-rose-500 text-rose-950 rounded-xl p-3 flex items-start gap-2.5 text-xs">
          <ShieldAlert className="w-4 h-4 text-rose-700 shrink-0 mt-0.5" aria-hidden="true" />
          <div>
            <div className="font-extrabold text-rose-900">
              تحذير حرج: تجاوز حد جهد الدائرة المفتوحة الشتوي (Voc_max)
            </div>
            <p className="mt-0.5 leading-relaxed">{electricalDesign.vocAlertAr}</p>
          </div>
        </div>
      )}

      {electricalDesign.unevenStringWarningAr && (
        <div className="bg-amber-50 border border-amber-300 text-amber-950 rounded-xl p-3 flex items-start gap-2.5 text-xs">
          <AlertTriangle className="w-4 h-4 text-amber-700 shrink-0 mt-0.5" aria-hidden="true" />
          <div>
            <div className="font-extrabold text-amber-900">تنبيه موازنة السلاسل على مداخل MPPT</div>
            <p className="mt-0.5 leading-relaxed">{electricalDesign.unevenStringWarningAr}</p>
          </div>
        </div>
      )}

      {electricalDesign.impossibleWindowAlertAr && (
        <div className="bg-rose-50 border-2 border-rose-500 text-rose-950 rounded-xl p-3 flex items-start gap-2.5 text-xs">
          <ShieldAlert className="w-4 h-4 text-rose-700 shrink-0 mt-0.5" aria-hidden="true" />
          <div>
            <div className="font-extrabold text-rose-900">تعارض نافذة الجهد (Impossible String Window)</div>
            <p className="mt-0.5 leading-relaxed">{electricalDesign.impossibleWindowAlertAr}</p>
          </div>
        </div>
      )}

      {electricalDesign.currentAlertAr && (
        <div className="bg-rose-50 border border-rose-400 text-rose-950 rounded-xl p-3 flex items-start gap-2.5 text-xs">
          <ShieldAlert className="w-4 h-4 text-rose-700 shrink-0 mt-0.5" aria-hidden="true" />
          <div>
            <div className="font-extrabold text-rose-900">تحذير تجاوز تيار مدخل MPPT المسموح</div>
            <p className="mt-0.5 leading-relaxed">{electricalDesign.currentAlertAr}</p>
          </div>
        </div>
      )}

      {electricalDesign.iscAlertAr && (
        <div className="bg-rose-50 border border-rose-400 text-rose-950 rounded-xl p-3 flex items-start gap-2.5 text-xs">
          <ShieldAlert className="w-4 h-4 text-rose-700 shrink-0 mt-0.5" aria-hidden="true" />
          <div>
            <div className="font-extrabold text-rose-900">تحذير تجاوز تيار القصر (Isc_max) لمدخل العاكس</div>
            <p className="mt-0.5 leading-relaxed">{electricalDesign.iscAlertAr}</p>
          </div>
        </div>
      )}

      {electricalDesign.maxPowerAlertAr && (
        <div className="bg-rose-50 border border-rose-400 text-rose-950 rounded-xl p-3 flex items-start gap-2.5 text-xs">
          <ShieldAlert className="w-4 h-4 text-rose-700 shrink-0 mt-0.5" aria-hidden="true" />
          <div>
            <div className="font-extrabold text-rose-900">تجاوز قدرة المدخل DC القصوى للعاكس</div>
            <p className="mt-0.5 leading-relaxed">{electricalDesign.maxPowerAlertAr}</p>
          </div>
        </div>
      )}

      {electricalDesign.dcAcAlertAr && (
        <div className="bg-amber-50 border border-amber-300 text-amber-950 rounded-xl p-3 flex items-start gap-2.5 text-xs">
          <AlertTriangle className="w-4 h-4 text-amber-700 shrink-0 mt-0.5" aria-hidden="true" />
          <div>
            <div className="font-extrabold text-amber-900">مراجعة نسبة التحميل DC/AC</div>
            <p className="mt-0.5 leading-relaxed">{electricalDesign.dcAcAlertAr}</p>
          </div>
        </div>
      )}

      {/* Verification Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs">
        <div
          className={`rounded-xl border p-3.5 ${
            electricalDesign.isWithinInverterVocLimit
              ? 'bg-white border-slate-200'
              : 'bg-rose-50 border-rose-300'
          }`}
        >
          <div className="flex items-center justify-between gap-2 text-[11px] text-slate-500">
            <span>جهد السلسلة الشتوي Voc_max ({electricalDesign.tMinSiteC}°C)</span>
            <span
              className={`font-bold px-2 py-0.5 rounded text-[10px] whitespace-nowrap shrink-0 ${
                electricalDesign.stringVoltageLimitStatus === 'exceeded'
                  ? 'bg-rose-100 text-rose-800'
                  : electricalDesign.stringVoltageLimitStatus === 'near_limit'
                    ? 'bg-amber-100 text-amber-800'
                    : 'bg-emerald-100 text-emerald-800'
              }`}
            >
              {electricalDesign.stringVoltageLimitStatus === 'exceeded'
                ? 'تجاوز الحد'
                : electricalDesign.stringVoltageLimitStatus === 'near_limit'
                  ? 'هامش ضيق'
                  : 'ضمن الحد الآمن'}
            </span>
          </div>
          <div
            className={`font-mono-num font-extrabold text-base mt-1 tabular-nums ${
              electricalDesign.isWithinInverterVocLimit ? 'text-emerald-700' : 'text-rose-700'
            }`}
          >
            {electricalDesign.totalStringVocColdV}V / {electricalDesign.inverterMaxDcLimitV}V
          </div>
          <div className="text-[11px] text-slate-600 mt-1">
            التوزيع الفعال: <strong className="font-mono-num text-slate-900">{electricalDesign.stringDivisionLabelAr}</strong> · الحد الأقصى الآمن:{' '}
            <strong className="font-mono-num">{electricalDesign.maxSafePanelsPerString} ألواح</strong> · هامش{' '}
            <strong className="font-mono-num">{electricalDesign.vocSafetyMarginPct}%</strong>
          </div>
          <div dir="ltr" className="font-mono-num text-[10px] text-slate-500 mt-1 text-right">
            Voc_max = {electricalDesign.vocColdFormulaBreakdownAr}
          </div>
        </div>

        <div
          className={`rounded-xl border p-3.5 ${
            electricalDesign.isWithinMpptWindow
              ? 'bg-white border-slate-200'
              : 'bg-amber-50 border-amber-300'
          }`}
        >
          <div className="flex items-center justify-between gap-2 text-[11px] text-slate-500">
            <span>مطابقة نافذة جهد MPPT صيفاً ({electricalDesign.cellSummerMaxTempC}°C)</span>
            <span
              className={`font-bold px-2 py-0.5 rounded text-[10px] whitespace-nowrap shrink-0 ${
                electricalDesign.isWithinMpptWindow
                  ? 'bg-emerald-100 text-emerald-800'
                  : 'bg-amber-100 text-amber-900'
              }`}
            >
              {electricalDesign.mpptStatus === 'within_window'
                ? 'داخل نافذة MPPT'
                : electricalDesign.mpptStatus === 'below_min'
                  ? 'أدنى من MPPT'
                  : 'أعلى من MPPT'}
            </span>
          </div>
          <div
            className={`font-mono-num font-extrabold text-base mt-1 tabular-nums ${
              electricalDesign.isWithinMpptWindow ? 'text-emerald-700' : 'text-amber-800'
            }`}
          >
            {electricalDesign.totalStringVmpHotV}V (النطاق {electricalDesign.mpptMinV}–{electricalDesign.mpptMaxV}V)
          </div>
          <div className="text-[11px] text-slate-600 mt-1">
            الحد الأدنى لتشغيل MPPT: <strong className="font-mono-num">{electricalDesign.minMpptPanelsPerString} ألواح/سلسلة</strong> · {electricalDesign.mpptAlertAr}
          </div>
        </div>

        <div
          className={`rounded-xl border p-3.5 ${
            electricalDesign.isCurrentWithinMpptLimit && electricalDesign.isIscWithinLimit
              ? 'bg-white border-slate-200'
              : 'bg-rose-50 border-rose-300'
          }`}
        >
          <div className="text-[11px] text-slate-500 mb-1">
            تيار التشغيل وتيار القصر (Imp / Isc per MPPT)
          </div>
          <div className="font-mono-num font-bold text-slate-900 tabular-nums">
            Imp: {electricalDesign.totalImpPerMpptA}A / {electricalDesign.maxMpptCurrentA}A · Isc: {electricalDesign.totalIscPerMpptA}A / {electricalDesign.maxMpptIscA}A
          </div>
          <div className="text-[11px] text-slate-600 mt-0.5">
            {electricalDesign.stringsPerMppt} سلسلة/مدخل · Imp اللوح {electricalDesign.pvImpA}A / Isc {electricalDesign.pvIscA}A
          </div>
        </div>

        <div
          className={`rounded-xl border p-3.5 ${
            electricalDesign.isPowerWithinInverterLimit
              ? 'bg-white border-slate-200'
              : 'bg-rose-50 border-rose-300'
          }`}
        >
          <div className="text-[11px] text-slate-500 mb-1">
            قدرة المدخل DC العظمى ونسبة DC/AC
          </div>
          <div className="font-mono-num font-bold text-slate-900 tabular-nums">
            {systemSizeKwp} kWp / حد {electricalDesign.maxDcInputPowerKw} kWp · DC/AC = {electricalDesign.dcAcRatio}
          </div>
          <div className="text-[11px] text-slate-600 mt-0.5">
            {electricalDesign.isPowerWithinInverterLimit
              ? 'ضمن قدرة الدخل الاسمية الآمنة للعاكس'
              : 'تتجاوز قدرة المدخل DC القصوى المسموحة'}
          </div>
        </div>
      </div>

      {/* Per-String Individual Verification Breakdown */}
      {electricalDesign.stringDetails.length > 0 && (
        <div className="border border-slate-200 rounded-xl p-3.5 space-y-2">
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
            <span className="font-extrabold text-slate-900">
              التدقيق الهندسي المنفرد لكل سلسلة ({electricalDesign.stringDetails.length} سلاسل فعلية)
            </span>
            <span
              className={`font-mono-num font-bold ${
                electricalDesign.invalidStringsCount === 0 ? 'text-emerald-700' : 'text-rose-700'
              }`}
            >
              {electricalDesign.invalidStringsCount === 0
                ? 'جميع السلاسل مطابقة'
                : `${electricalDesign.invalidStringsCount} سلسلة غير مطابقة`}
            </span>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-right border-collapse text-[11px]">
              <thead>
                <tr className="border-b border-slate-200 text-slate-500 font-semibold">
                  <th className="py-1.5 px-2 whitespace-nowrap">السلسلة</th>
                  <th className="py-1.5 px-2 whitespace-nowrap">الألواح</th>
                  <th className="py-1.5 px-2 whitespace-nowrap">مدخل MPPT</th>
                  <th className="py-1.5 px-2 whitespace-nowrap">Voc شتاءً</th>
                  <th className="py-1.5 px-2 whitespace-nowrap">Vmp صيفاً</th>
                  <th className="py-1.5 px-2 whitespace-nowrap">التيار (Imp/Isc)</th>
                  <th className="py-1.5 px-2 whitespace-nowrap">الحالة</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {electricalDesign.stringDetails.map((st) => (
                  <tr key={st.stringNo} className={st.isValid ? '' : 'bg-rose-50/70'}>
                    <td className="py-1.5 px-2 font-mono-num font-bold text-slate-900 whitespace-nowrap">
                      String #{st.stringNo}
                    </td>
                    <td className="py-1.5 px-2 font-mono-num whitespace-nowrap">{st.panelsCount} لوح</td>
                    <td className="py-1.5 px-2 font-mono-num whitespace-nowrap">MPPT {st.assignedMppt}</td>
                    <td className={`py-1.5 px-2 font-mono-num font-bold whitespace-nowrap ${st.isVocValid ? 'text-slate-900' : 'text-rose-700'}`}>
                      {st.vocWinterV}V
                    </td>
                    <td className={`py-1.5 px-2 font-mono-num whitespace-nowrap ${st.isMpptMinValid && st.isMpptMaxValid ? 'text-slate-800' : 'text-amber-800 font-bold'}`}>
                      {st.vmpSummerV}V
                    </td>
                    <td className="py-1.5 px-2 font-mono-num text-slate-700 whitespace-nowrap">
                      {st.impA}A / {st.iscA}A
                    </td>
                    <td className="py-1.5 px-2 whitespace-nowrap">
                      {st.isValid ? (
                        <span className="inline-flex items-center gap-1 font-bold text-emerald-700">
                          <CheckCircle2 className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                          <span>صحيحة</span>
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 font-bold text-rose-700">
                          <ShieldAlert className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                          <span>{st.errorsAr[0] ?? 'خارج الحدود'}</span>
                        </span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Interactive String Lengths Verification Table */}
      <div className="border border-slate-200 rounded-xl p-3.5 space-y-2">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-1.5 text-xs font-extrabold text-slate-900">
            <ShieldCheck className="w-4 h-4 text-emerald-700 shrink-0" aria-hidden="true" />
            <span>مصفوفة مقارنة أطوال السلاسل المحتملة والتحقق من Voc_max</span>
          </div>
          <span className="text-[11px] font-mono-num text-slate-500">
            المجال الآمن الموصى: {electricalDesign.minMpptPanelsPerString}–{electricalDesign.maxSafePanelsPerString} لوح/سلسلة
          </span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-right border-collapse text-[11px]">
            <thead>
              <tr className="border-b border-slate-200 text-slate-500 font-semibold">
                <th className="py-2 px-2 whitespace-nowrap">طول السلسلة</th>
                <th className="py-2 px-2 whitespace-nowrap">التوزيع</th>
                <th className="py-2 px-2 whitespace-nowrap">Voc البارد ({electricalDesign.tMinSiteC}°C)</th>
                <th className="py-2 px-2 whitespace-nowrap">هامش Voc</th>
                <th className="py-2 px-2 whitespace-nowrap">Vmp صيفاً ({electricalDesign.cellSummerMaxTempC}°C)</th>
                <th className="py-2 px-2 whitespace-nowrap">المطابقة الهندسية</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {electricalDesign.stringLengthOptions.map((row) => (
                <tr
                  key={row.panelsPerString}
                  onClick={() =>
                    setPanelsPerStringOverride(
                      row.isRecommended && panelsPerStringOverride === undefined
                        ? undefined
                        : row.panelsPerString
                    )
                  }
                  className={`cursor-pointer transition-colors ${
                    row.isSelected ? 'bg-amber-50/90 font-semibold' : 'hover:bg-slate-50'
                  }`}
                >
                  <td className="py-2 px-2 font-mono-num whitespace-nowrap">
                    <span className="font-bold text-slate-900">{row.panelsPerString} لوح</span>
                    {row.isSelected && (
                      <span className="mr-1.5 inline-block px-1.5 py-0.5 text-[10px] font-bold bg-slate-900 text-white rounded">
                        المُختار
                      </span>
                    )}
                    {row.isRecommended && !row.isSelected && (
                      <span className="mr-1.5 inline-block px-1.5 py-0.5 text-[10px] font-bold bg-emerald-100 text-emerald-800 rounded">
                        موصى به
                      </span>
                    )}
                  </td>
                  <td className="py-2 px-2 font-mono-num text-slate-700 whitespace-nowrap">
                    <span>{row.remainderLabelAr}</span>
                    {row.hasUnevenRemainder && (
                      <span className="mr-1 text-[10px] text-amber-700 font-bold">(غير متساوٍ)</span>
                    )}
                  </td>
                  <td
                    className={`py-2 px-2 font-mono-num font-bold whitespace-nowrap ${
                      row.vocStatus === 'exceeded'
                        ? 'text-rose-700'
                        : row.vocStatus === 'near_limit'
                          ? 'text-amber-700'
                          : 'text-slate-900'
                    }`}
                  >
                    {row.vocMaxColdV}V
                  </td>
                  <td
                    className={`py-2 px-2 font-mono-num whitespace-nowrap ${
                      row.vocStatus === 'exceeded'
                        ? 'text-rose-700 font-bold'
                        : row.vocStatus === 'near_limit'
                          ? 'text-amber-700'
                          : 'text-emerald-700'
                    }`}
                  >
                    {row.safetyMarginV >= 0 ? `+${row.safetyMarginV}V` : `${row.safetyMarginV}V`} ({row.safetyMarginPct}%)
                  </td>
                  <td
                    className={`py-2 px-2 font-mono-num whitespace-nowrap ${
                      row.mpptStatus === 'within_window' ? 'text-slate-800' : 'text-amber-800 font-bold'
                    }`}
                  >
                    {row.vmpHotV}V
                  </td>
                  <td className="py-2 px-2 whitespace-nowrap">
                    {row.vocStatus === 'exceeded' ? (
                      <span className="inline-flex items-center gap-1 font-bold text-rose-700">
                        <ShieldAlert className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                        <span>تجاوز Voc_max</span>
                      </span>
                    ) : row.mpptStatus !== 'within_window' ? (
                      <span className="inline-flex items-center gap-1 font-bold text-amber-800">
                        <AlertTriangle className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                        <span>{row.mpptStatus === 'below_min' ? 'أدنى من MPPT' : 'أعلى من MPPT'}</span>
                      </span>
                    ) : row.vocStatus === 'near_limit' ? (
                      <span className="inline-flex items-center gap-1 font-bold text-amber-800">
                        <AlertTriangle className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                        <span>آمن بهامش ضيق</span>
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1 font-bold text-emerald-700">
                        <CheckCircle2 className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                        <span>آمن ومطابق</span>
                      </span>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Detailed Jordan Market Inverter Comparison Synced with String Length Tester */}
      <div className="pt-2">
        <InverterMarketComparisonPanel
          inverterCapacityKw={inverterCapacityKw}
          isThreePhaseSystem={isThreePhaseSystem}
          systemArchitecture={systemArchitecture}
          selectedInverterId={inverterBrandId === 'auto' || inverterBrandId === 'custom' ? undefined : inverterBrandId}
          systemSizeKwp={systemSizeKwp}
          annualYieldKwhBaseline={annualYieldKwhBaseline}
          compact
          onSelectInverter={(inv) => {
            setInverterBrandId(inv.id);
            setInverterMaxDcLimitOverrideV(
              isThreePhaseSystem ? inv.maxDcInputVoltageV : inv.maxDcInputVoltage1P_V
            );
            setMpptMinVOverride(isThreePhaseSystem ? inv.mpptMinV_3P : inv.mpptMinV_1P);
            setMpptMaxVOverride(isThreePhaseSystem ? inv.mpptMaxV_3P : inv.mpptMaxV_1P);
          }}
        />
      </div>
    </div>
  );
};

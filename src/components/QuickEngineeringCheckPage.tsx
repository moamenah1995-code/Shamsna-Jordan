import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  Cable,
  CheckCircle2,
  Printer,
  ShieldCheck,
  Wind,
  X,
} from 'lucide-react';
import { Link } from 'react-router-dom';
import {
  MANDATORY_ENGINEERING_DISCLAIMER_AR,
  MANDATORY_ENGINEERING_DISCLAIMER_EN,
} from '../constants/engineeringDisclaimer';
import { useLanguage } from '../context/LanguageContext';
import { formatNumber } from '../utils/calculatorEngine';

type ToolTab = 'voltage_drop' | 'breakers_spd' | 'wind_load';

/** Copper resistance Ohm/m at 70°C operating temperature: rho = 0.0211 Ohm·mm²/m */
const COPPER_R_AT_70C: Record<number, number> = {
  4: 0.0211 / 4,
  6: 0.0211 / 6,
  10: 0.0211 / 10,
  16: 0.0211 / 16,
};

const STANDARD_BREAKER_AMPS = [10, 16, 20, 25, 32, 40, 50, 63, 80, 100, 125, 160, 200, 250];

interface QuickEngineeringCheckPageProps {
  onBackHome?: () => void;
}

export const QuickEngineeringCheckPage: React.FC<QuickEngineeringCheckPageProps> = ({
  onBackHome,
}) => {
  const { t, dir, isEn } = useLanguage();
  const [activeTab, setActiveTab] = useState<ToolTab>('voltage_drop');
  const [showPdfPreview, setShowPdfPreview] = useState(false);

  // Voltage Drop State
  const [side, setSide] = useState<'dc' | 'ac'>('dc');
  const [cableLengthM, setCableLengthM] = useState(65);
  const [currentAmp, setCurrentAmp] = useState(14);
  const [voltageV, setVoltageV] = useState(680);
  const [cableMm2, setCableMm2] = useState<4 | 6 | 10 | 16>(6);

  // Breaker & SPD State
  const [loadKind, setLoadKind] = useState<'resistive' | 'general_inverter' | 'motor_heavy'>('general_inverter');
  const [phaseMode, setPhaseMode] = useState<'1_phase' | '3_phase'>('3_phase');
  const [powerKw, setPowerKw] = useState(15);
  const [powerFactor, setPowerFactor] = useState(0.95);

  // Wind Load State
  const [windSpeedKmh, setWindSpeedKmh] = useState(135);
  const [roofKind, setRoofKind] = useState<'concrete' | 'sandwich_panel' | 'tile' | 'open_land'>('sandwich_panel');
  const [tiltDeg, setTiltDeg] = useState(18);
  const [isAqaba, setIsAqaba] = useState(false);

  // Voltage drop computation
  const vdResult = useMemo(() => {
    const r = COPPER_R_AT_70C[cableMm2] ?? COPPER_R_AT_70C[6];
    const factor = side === 'dc' ? 2 : 1.732;
    const dropV = (factor * cableLengthM * currentAmp * r);
    const dropPct = voltageV > 0 ? (dropV / voltageV) * 100 : 0;
    const limitPct = side === 'dc' ? 1.5 : 1.0;
    const maxLimitPct = side === 'dc' ? 2.0 : 1.0;
    const pass = dropPct <= maxLimitPct;
    const recommendedMm2 = ([4, 6, 10, 16] as const).find((mm2) => {
      const pct = voltageV > 0 ? ((factor * cableLengthM * currentAmp * COPPER_R_AT_70C[mm2]) / voltageV) * 100 : 0;
      return pct <= maxLimitPct;
    }) ?? 16;
    return { dropV, dropPct, limitPct, maxLimitPct, pass, recommendedMm2, rOhmPerM: r };
  }, [side, cableLengthM, currentAmp, voltageV, cableMm2]);

  // Breaker computation
  const breakerResult = useMemo(() => {
    const lineV = phaseMode === '3_phase' ? 400 : 230;
    const denom = phaseMode === '3_phase' ? 1.732 * lineV * powerFactor : lineV * powerFactor;
    const loadAmps = denom > 0 ? (powerKw * 1000) / denom : 0;
    const designAmps = loadAmps * 1.25;
    const ratedAmps = STANDARD_BREAKER_AMPS.find((a) => a >= designAmps) ?? 250;
    const curve = loadKind === 'resistive' ? 'B' : loadKind === 'general_inverter' ? 'C' : 'D';
    const curveNoteAr =
      curve === 'B'
        ? 'أحمال مقاومة وسكنية بسيطة (3–5 × In)'
        : curve === 'C'
          ? 'عاكسات، إنارة، وأحمال تجارية عامة (5–10 × In)'
          : 'محركات ثقيلة، ضواغط، وتيار إقلاع عالٍ (10–20 × In)';
    const curveNoteEn =
      curve === 'B'
        ? 'Resistive & light domestic loads (3–5 × In)'
        : curve === 'C'
          ? 'Inverters, lighting & general commercial (5–10 × In)'
          : 'Heavy motors, compressors & high inrush (10–20 × In)';
    return { loadAmps, designAmps, ratedAmps, curve, curveNoteAr, curveNoteEn, lineV };
  }, [loadKind, phaseMode, powerKw, powerFactor]);

  // Wind pressure computation (q = 0.613 * V^2, V in m/s)
  const windResult = useMemo(() => {
    const vMs = windSpeedKmh / 3.6;
    const pressurePa = 0.613 * vMs * vMs;
    const pressureKnM2 = pressurePa / 1000;
    const tiltFactor = 0.6 + Math.sin((tiltDeg * Math.PI) / 180) * 0.9;
    const panelAreaM2 = 2.58; // Typical 580-610W module
    const upliftKgPerPanel = ((pressurePa * tiltFactor * panelAreaM2) / 9.81);
    const highWindAlert = windSpeedKmh >= 120;
    const fastenerGrade = isAqaba ? 'SS316 (Marine / Aqaba)' : 'SS304 (Inland)';
    return { vMs, pressurePa, pressureKnM2, upliftKgPerPanel, highWindAlert, fastenerGrade };
  }, [windSpeedKmh, tiltDeg, isAqaba]);

  return (
    <section dir={dir} className="py-10 sm:py-14 bg-slate-50 min-h-[75vh]">
      <div className="max-w-5xl mx-auto px-4 sm:px-6 space-y-6">
        {/* Header */}
        <div className="space-y-2 border-b border-slate-200 pb-6">
          <div className="flex flex-wrap items-center gap-2 text-xs text-slate-600">
            {onBackHome ? (
              <button
                type="button"
                onClick={onBackHome}
                className="inline-flex items-center gap-1 font-bold text-slate-800 hover:text-amber-700 cursor-pointer"
              >
                {isEn ? (
                  <ArrowLeft className="w-3.5 h-3.5" aria-hidden="true" />
                ) : (
                  <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                )}
                <span>{t('الرئيسية', 'Home')}</span>
              </button>
            ) : (
              <Link to="/" className="font-bold text-slate-800 hover:text-amber-700">
                {t('الرئيسية', 'Home')}
              </Link>
            )}
            <span aria-hidden="true" className="text-slate-300">·</span>
            <span className="font-bold text-amber-800">
              {t('فحص الكوابل والقواطع والرياح', 'Cables, Breakers & Wind Check')}
            </span>
          </div>

          <div className="flex flex-wrap items-end justify-between gap-4">
            <div className="space-y-1">
              <h1 className="font-display text-2xl sm:text-3xl font-extrabold text-slate-900">
                {t(
                  'أداة الفحص السريع: هبوط الجهد (H1Z2Z2-K)، قواطع B/C/D، وأحمال الرياح',
                  'Quick Check: Voltage Drop (H1Z2Z2-K), B/C/D Breakers & Wind Load'
                )}
              </h1>
              <p className="text-sm text-slate-600 max-w-3xl">
                {t(
                  'حاسبات مرجعية سريعة للتقدير الأولي قبل إعداد الدراسة المختومة والمخططات التنفيذية.',
                  'Fast preliminary reference calculators prior to stamped executive design and drawings.'
                )}
              </p>
            </div>
            <button
              type="button"
              onClick={() => setShowPdfPreview(true)}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-amber-400 hover:bg-amber-500 text-xs font-extrabold text-slate-950 cursor-pointer"
            >
              <Printer className="w-4 h-4" aria-hidden="true" />
              <span>{t('ملخص PDF قابل للطباعة', 'Printable PDF Summary')}</span>
            </button>
          </div>
        </div>

        {/* Tabs */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
          {[
            { id: 'voltage_drop' as const, icon: Cable, labelAr: 'هبوط الجهد (H1Z2Z2-K)', labelEn: 'Voltage Drop (H1Z2Z2-K)' },
            { id: 'breakers_spd' as const, icon: ShieldCheck, labelAr: 'قواطع B/C/D و SPD Type 2', labelEn: 'B/C/D Breakers & SPD' },
            { id: 'wind_load' as const, icon: Wind, labelAr: 'أحمال الرياح والساندويش بانل', labelEn: 'Wind Load & Sandwich Panel' },
          ].map((tab) => {
            const Icon = tab.icon;
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                className={`flex items-center justify-center gap-2 px-4 py-3 rounded-xl border text-xs sm:text-sm font-extrabold transition-colors cursor-pointer ${
                  active
                    ? 'bg-slate-900 border-slate-900 text-amber-300'
                    : 'bg-white border-slate-200 text-slate-700 hover:border-slate-400'
                }`}
              >
                <Icon className="w-4 h-4" aria-hidden="true" />
                <span>{t(tab.labelAr, tab.labelEn)}</span>
              </button>
            );
          })}
        </div>

        {/* Tab 1: Voltage Drop */}
        {activeTab === 'voltage_drop' && (
          <div className="bg-white border border-slate-200 rounded-2xl p-6 space-y-5">
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3 text-xs">
              <label className="space-y-1">
                <span className="font-bold text-slate-800">{t('الجانب', 'Side')}</span>
                <select
                  value={side}
                  onChange={(e) => setSide(e.target.value as 'dc' | 'ac')}
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-lg font-bold"
                >
                  <option value="dc">{t('DC (الحد ≤ 1.5–2%)', 'DC (limit ≤ 1.5–2%)')}</option>
                  <option value="ac">{t('AC ثلاثي الطور (≤ 1%)', 'AC 3-Phase (≤ 1%)')}</option>
                </select>
              </label>
              <label className="space-y-1">
                <span className="font-bold text-slate-800">{t('طول المسار الأحادي (متر)', 'One-Way Length (m)')}</span>
                <input
                  type="number"
                  dir="ltr"
                  min={1}
                  value={cableLengthM}
                  onChange={(e) => setCableLengthM(Math.max(1, Number(e.target.value)))}
                  className="w-full px-3 py-2 font-mono-num bg-slate-50 border border-slate-300 rounded-lg"
                />
              </label>
              <label className="space-y-1">
                <span className="font-bold text-slate-800">{t('التيار (أمبير)', 'Current (A)')}</span>
                <input
                  type="number"
                  dir="ltr"
                  min={1}
                  value={currentAmp}
                  onChange={(e) => setCurrentAmp(Math.max(1, Number(e.target.value)))}
                  className="w-full px-3 py-2 font-mono-num bg-slate-50 border border-slate-300 rounded-lg"
                />
              </label>
              <label className="space-y-1">
                <span className="font-bold text-slate-800">{t('جهد النظام (فولت)', 'System Voltage (V)')}</span>
                <input
                  type="number"
                  dir="ltr"
                  min={12}
                  value={voltageV}
                  onChange={(e) => setVoltageV(Math.max(12, Number(e.target.value)))}
                  className="w-full px-3 py-2 font-mono-num bg-slate-50 border border-slate-300 rounded-lg"
                />
              </label>
              <label className="space-y-1">
                <span className="font-bold text-slate-800">{t('مقطع الكابل (H1Z2Z2-K)', 'Cable Section (mm²)')}</span>
                <select
                  value={cableMm2}
                  onChange={(e) => setCableMm2(Number(e.target.value) as 4 | 6 | 10 | 16)}
                  className="w-full px-3 py-2 font-mono-num bg-slate-50 border border-slate-300 rounded-lg font-bold"
                >
                  <option value={4}>4 mm²</option>
                  <option value={6}>6 mm² (UV Standard)</option>
                  <option value={10}>10 mm²</option>
                  <option value={16}>16 mm²</option>
                </select>
              </label>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
              <div
                className={`rounded-xl p-4 border ${
                  vdResult.pass
                    ? 'bg-emerald-50 border-emerald-300 text-emerald-950'
                    : 'bg-rose-50 border-rose-300 text-rose-950'
                }`}
              >
                <div className="font-bold flex items-center gap-1.5">
                  {vdResult.pass ? (
                    <CheckCircle2 className="w-4 h-4 text-emerald-700" aria-hidden="true" />
                  ) : (
                    <AlertTriangle className="w-4 h-4 text-rose-700" aria-hidden="true" />
                  )}
                  <span>{t('نسبة هبوط الجهد', 'Voltage Drop %')}</span>
                </div>
                <div dir="ltr" className="font-mono-num text-2xl font-extrabold mt-1">
                  {formatNumber(vdResult.dropPct, 2)}%
                </div>
                <div className="mt-0.5 text-[11px]">
                  {vdResult.pass
                    ? t(`مطابق للحد (≤ ${vdResult.maxLimitPct}%)`, `Within limit (≤ ${vdResult.maxLimitPct}%)`)
                    : t(`يتجاوز الحد المسموح (${vdResult.maxLimitPct}%)`, `Exceeds limit (${vdResult.maxLimitPct}%)`)}
                </div>
              </div>

              <div className="bg-slate-50 border border-slate-200 rounded-xl p-4">
                <div className="text-slate-600">{t('الهبوط المطلق بالفولت', 'Absolute Drop (V)')}</div>
                <div dir="ltr" className="font-mono-num text-2xl font-extrabold text-slate-900 mt-1">
                  {formatNumber(vdResult.dropV, 1)} V
                </div>
                <div className="text-[11px] text-slate-500 mt-0.5">
                  {t('محسوب عند حرارة كابل 70°م', 'Calculated at 70°C copper temp')}
                </div>
              </div>

              <div className="bg-slate-900 text-white rounded-xl p-4">
                <div className="text-slate-300">{t('المقطع الأدنى الموصى به', 'Recommended Minimum')}</div>
                <div dir="ltr" className="font-mono-num text-2xl font-extrabold text-amber-300 mt-1">
                  {vdResult.recommendedMm2} mm²
                </div>
                <div className="text-[11px] text-slate-300 mt-0.5">
                  {t('نوع H1Z2Z2-K مقاوم للأشعة UV', 'UV-resistant H1Z2Z2-K')}
                </div>
              </div>
            </div>

            <div dir="ltr" className="bg-slate-900 text-slate-200 rounded-xl p-3 font-mono-num text-[11px]">
              V_drop (%) = ({side === 'dc' ? '2' : '√3'} × {cableLengthM}m × {currentAmp}A × {formatNumber(vdResult.rOhmPerM, 5)} Ω/m) / {voltageV}V × 100 = {formatNumber(vdResult.dropPct, 2)}%
            </div>
          </div>
        )}

        {/* Tab 2: Breakers B/C/D & SPD */}
        {activeTab === 'breakers_spd' && (
          <div className="bg-white border border-slate-200 rounded-2xl p-6 space-y-5">
            <div className="grid grid-cols-1 sm:grid-cols-4 gap-3 text-xs">
              <label className="space-y-1">
                <span className="font-bold text-slate-800">{t('طبيعة الحمل', 'Load Type')}</span>
                <select
                  value={loadKind}
                  onChange={(e) => setLoadKind(e.target.value as 'resistive' | 'general_inverter' | 'motor_heavy')}
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-lg font-bold"
                >
                  <option value="resistive">{t('مقاوم / منزلي بسيط (B)', 'Resistive / Domestic (B)')}</option>
                  <option value="general_inverter">{t('عاكسات / تجاري عام (C)', 'Inverters / General (C)')}</option>
                  <option value="motor_heavy">{t('محركات وضواغط ثقيلة (D)', 'Heavy Motors / Inductive (D)')}</option>
                </select>
              </label>
              <label className="space-y-1">
                <span className="font-bold text-slate-800">{t('نظام الطور', 'Phase')}</span>
                <select
                  value={phaseMode}
                  onChange={(e) => setPhaseMode(e.target.value as '1_phase' | '3_phase')}
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-lg font-bold"
                >
                  <option value="1_phase">{t('أحادي الطور (230V)', '1-Phase (230V)')}</option>
                  <option value="3_phase">{t('ثلاثي الطور (400V)', '3-Phase (400V)')}</option>
                </select>
              </label>
              <label className="space-y-1">
                <span className="font-bold text-slate-800">{t('القدرة (kW)', 'Power (kW)')}</span>
                <input
                  type="number"
                  dir="ltr"
                  min={1}
                  value={powerKw}
                  onChange={(e) => setPowerKw(Math.max(1, Number(e.target.value)))}
                  className="w-full px-3 py-2 font-mono-num bg-slate-50 border border-slate-300 rounded-lg"
                />
              </label>
              <label className="space-y-1">
                <span className="font-bold text-slate-800">{t('معامل القدرة (PF)', 'Power Factor')}</span>
                <input
                  type="number"
                  dir="ltr"
                  min={0.6}
                  max={1}
                  step={0.01}
                  value={powerFactor}
                  onChange={(e) => setPowerFactor(Math.min(1, Math.max(0.6, Number(e.target.value))))}
                  className="w-full px-3 py-2 font-mono-num bg-slate-50 border border-slate-300 rounded-lg"
                />
              </label>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
              <div className="bg-slate-900 text-white rounded-xl p-4">
                <div className="text-slate-300">{t('القاطع المقترح', 'Suggested AC Breaker')}</div>
                <div dir="ltr" className="font-mono-num text-2xl font-extrabold text-amber-300 mt-1">
                  {breakerResult.curve}{breakerResult.ratedAmps} A
                </div>
                <div className="text-[11px] text-slate-300 mt-0.5">
                  {phaseMode === '3_phase' ? '4-Pole / 3-Pole' : '2-Pole'} · {t('قدرة قطع 6–10 kA', '6–10 kA breaking')}
                </div>
              </div>
              <div className="bg-slate-50 border border-slate-200 rounded-xl p-4">
                <div className="text-slate-600">{t('تيار التشغيل / التصميم (×1.25)', 'Load / Design Current')}</div>
                <div dir="ltr" className="font-mono-num text-xl font-extrabold text-slate-900 mt-1">
                  {formatNumber(breakerResult.loadAmps, 1)} A → {formatNumber(breakerResult.designAmps, 1)} A
                </div>
                <div className="text-[11px] text-slate-500 mt-0.5">
                  {t(breakerResult.curveNoteAr, breakerResult.curveNoteEn)}
                </div>
              </div>
              <div className="bg-emerald-50 border border-emerald-200 rounded-xl p-4">
                <div className="font-bold text-emerald-900">{t('الحماية الإلزامية المرافقة', 'Mandatory Companion Protection')}</div>
                <p className="text-[11px] text-emerald-950 mt-1 leading-relaxed">
                  {t(
                    'SPD Type 2 لجانبي DC و AC + عوازل DC مخصصة (ممنوع استخدام قاطع AC على خطوط DC) + مقاومة تأريض ≤ 5–10 Ω.',
                    'SPD Type 2 on both DC & AC sides + dedicated DC isolators (never AC breakers on DC) + earth resistance ≤ 5–10 Ω.'
                  )}
                </p>
              </div>
            </div>
          </div>
        )}

        {/* Tab 3: Wind Load & Sandwich Panel */}
        {activeTab === 'wind_load' && (
          <div className="bg-white border border-slate-200 rounded-2xl p-6 space-y-5">
            <div className="grid grid-cols-1 sm:grid-cols-4 gap-3 text-xs">
              <label className="space-y-1">
                <span className="font-bold text-slate-800">{t('سرعة الرياح التصميمية (كم/س)', 'Design Wind Speed (km/h)')}</span>
                <input
                  type="number"
                  dir="ltr"
                  min={80}
                  max={180}
                  value={windSpeedKmh}
                  onChange={(e) => setWindSpeedKmh(Math.min(180, Math.max(80, Number(e.target.value))))}
                  className="w-full px-3 py-2 font-mono-num bg-slate-50 border border-slate-300 rounded-lg"
                />
              </label>
              <label className="space-y-1">
                <span className="font-bold text-slate-800">{t('نوع السطح', 'Roof Type')}</span>
                <select
                  value={roofKind}
                  onChange={(e) => setRoofKind(e.target.value as 'concrete' | 'sandwich_panel' | 'tile' | 'open_land')}
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-lg font-bold"
                >
                  <option value="sandwich_panel">{t('ساندويش بانل صناعي (سحاب/ماركا)', 'Industrial Sandwich Panel')}</option>
                  <option value="concrete">{t('سطح باطون مستوٍ', 'Flat Concrete Roof')}</option>
                  <option value="tile">{t('قرميد مائل', 'Pitched Tile Roof')}</option>
                  <option value="open_land">{t('أرض مفتوحة', 'Open Ground')}</option>
                </select>
              </label>
              <label className="space-y-1">
                <span className="font-bold text-slate-800">{t('زاوية ميل الألواح (°)', 'Tilt Angle (°)')}</span>
                <input
                  type="number"
                  dir="ltr"
                  min={0}
                  max={45}
                  value={tiltDeg}
                  onChange={(e) => setTiltDeg(Math.min(45, Math.max(0, Number(e.target.value))))}
                  className="w-full px-3 py-2 font-mono-num bg-slate-50 border border-slate-300 rounded-lg"
                />
              </label>
              <label className="flex items-center gap-2 pt-5 font-bold text-slate-800 cursor-pointer">
                <input
                  type="checkbox"
                  checked={isAqaba}
                  onChange={(e) => setIsAqaba(e.target.checked)}
                  className="w-4 h-4 accent-amber-500"
                />
                <span>{t('منطقة العقبة / بيئة ملحية', 'Aqaba / Corrosive Zone')}</span>
              </label>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
              <div className="bg-slate-900 text-white rounded-xl p-4">
                <div className="text-slate-300">{t('ضغط الرياح (q = 0.613 × V²)', 'Wind Pressure')}</div>
                <div dir="ltr" className="font-mono-num text-2xl font-extrabold text-amber-300 mt-1">
                  {formatNumber(windResult.pressureKnM2, 2)} kN/m²
                </div>
                <div className="text-[11px] text-slate-300 mt-0.5">
                  {formatNumber(windResult.pressurePa, 0)} Pa ({formatNumber(windResult.vMs, 1)} m/s)
                </div>
              </div>
              <div className="bg-slate-50 border border-slate-200 rounded-xl p-4">
                <div className="text-slate-600">{t('قوة الرفع التقديرية لكل لوح (~2.58 م²)', 'Est. Uplift per Module')}</div>
                <div dir="ltr" className="font-mono-num text-2xl font-extrabold text-slate-900 mt-1">
                  ~{formatNumber(windResult.upliftKgPerPanel, 0)} kgf
                </div>
                <div className="text-[11px] text-slate-500 mt-0.5">
                  {t('معامل ميل تقريبي — يتطلب تدقيق مهندس إنشائي', 'Preliminary — structural engineer audit required')}
                </div>
              </div>
              <div className="bg-slate-50 border border-slate-200 rounded-xl p-4">
                <div className="text-slate-600">{t('مادة الهيكل والبراغي المقترحة', 'Structure & Fasteners')}</div>
                <div className="font-extrabold text-slate-900 mt-1">
                  AL6005-T5 / HDG Steel
                </div>
                <div dir="ltr" className="font-mono-num text-[11px] text-emerald-700 font-bold mt-0.5">
                  {windResult.fastenerGrade}
                </div>
              </div>
            </div>

            {roofKind === 'sandwich_panel' && (
              <div className="bg-amber-50 border border-amber-300 rounded-xl p-3.5 flex items-start gap-2 text-xs text-amber-950 leading-relaxed">
                <AlertTriangle className="w-4 h-4 text-amber-700 shrink-0 mt-0.5" aria-hidden="true" />
                <span>
                  <strong>{t('تنبيه أسطح الساندويش بانل (سحاب / ماركا / المصانع): ', 'Sandwich Panel Warning: ')}</strong>
                  {t(
                    'ممنوع التثبيت على صفيح الساندويش بانل وحده دون فحص سماكة الصاج والمدادات الحديدية (Purlins) وقدرة التحمّل الإنشائية وفق كود الأبنية الأردني لرياح 120–150 كم/ساعة مع عزل EPDM ضد التسريب.',
                    'Never anchor to sandwich panel skin alone without verifying purlin spacing, gauge, and structural load rating per Jordan Building Code (120–150 km/h) with EPDM waterproofing.'
                  )}
                </span>
              </div>
            )}
          </div>
        )}

        {/* Verbatim Disclaimer Banner */}
        <div className="bg-amber-50 border border-amber-300 rounded-2xl p-4 text-xs text-amber-950 leading-relaxed">
          <strong className="text-slate-900 block mb-0.5">
            {t('إخلاء مسؤولية هندسي:', 'Engineering Disclaimer:')}
          </strong>
          {t(MANDATORY_ENGINEERING_DISCLAIMER_AR, MANDATORY_ENGINEERING_DISCLAIMER_EN)}
        </div>
      </div>

      {/* Printable PDF Modal */}
      {showPdfPreview && (
        <div
          dir={dir}
          className="fixed inset-0 z-50 bg-slate-950/75 overflow-y-auto p-3 sm:p-6 flex items-start justify-center"
          role="dialog"
          aria-modal="true"
        >
          <div className="bg-white rounded-2xl w-full max-w-3xl overflow-hidden shadow-2xl my-auto">
            <div className="no-print px-5 py-3.5 bg-slate-900 text-white flex items-center justify-between gap-3">
              <span className="font-display text-sm font-extrabold">
                {t('ملخص الفحص الفني السريع (PDF)', 'Quick Engineering Check Summary (PDF)')}
              </span>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => window.print()}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-amber-400 hover:bg-amber-500 text-xs font-extrabold text-slate-950 cursor-pointer"
                >
                  <Printer className="w-4 h-4" aria-hidden="true" />
                  <span>{t('طباعة / حفظ PDF', 'Print / Save PDF')}</span>
                </button>
                <button
                  type="button"
                  onClick={() => setShowPdfPreview(false)}
                  aria-label={t('إغلاق', 'Close')}
                  className="w-8 h-8 rounded-lg border border-slate-700 flex items-center justify-center cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>
            <div className="p-6 space-y-4 text-xs">
              <h2 className="font-display text-lg font-extrabold text-slate-900 border-b border-slate-200 pb-2">
                {t('شمسنا الأردن — ملخص الفحص الهندسي الأولي', 'Shamsna Jordan — Preliminary Engineering Check')}
              </h2>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div className="border border-slate-200 rounded-xl p-3 space-y-1">
                  <div className="font-bold text-slate-900">{t('هبوط الجهد (H1Z2Z2-K)', 'Voltage Drop')}</div>
                  <div dir="ltr" className="font-mono-num">{side.toUpperCase()} · {cableLengthM}m · {currentAmp}A @ {voltageV}V · {cableMm2}mm²</div>
                  <div dir="ltr" className="font-mono-num font-bold text-amber-800">{formatNumber(vdResult.dropPct, 2)}% (Rec: ≥{vdResult.recommendedMm2}mm²)</div>
                </div>
                <div className="border border-slate-200 rounded-xl p-3 space-y-1">
                  <div className="font-bold text-slate-900">{t('قاطع AC مقترح', 'AC Breaker')}</div>
                  <div dir="ltr" className="font-mono-num">{powerKw} kW · {phaseMode === '3_phase' ? '3-Ph' : '1-Ph'} · PF {powerFactor}</div>
                  <div dir="ltr" className="font-mono-num font-bold text-emerald-700">{breakerResult.curve}{breakerResult.ratedAmps} A + SPD Type 2</div>
                </div>
                <div className="border border-slate-200 rounded-xl p-3 space-y-1">
                  <div className="font-bold text-slate-900">{t('أحمال الرياح', 'Wind Load')}</div>
                  <div dir="ltr" className="font-mono-num">{windSpeedKmh} km/h · Tilt {tiltDeg}°</div>
                  <div dir="ltr" className="font-mono-num font-bold text-slate-900">{formatNumber(windResult.pressureKnM2, 2)} kN/m² (~{formatNumber(windResult.upliftKgPerPanel, 0)} kgf/panel)</div>
                </div>
              </div>
              <div className="bg-amber-50 border border-amber-300 rounded-xl p-3 text-[10.5px] text-amber-950 leading-relaxed">
                <strong className="text-slate-900 block mb-0.5">{t('إخلاء مسؤولية هندسي:', 'Engineering Disclaimer:')}</strong>
                {t(MANDATORY_ENGINEERING_DISCLAIMER_AR, MANDATORY_ENGINEERING_DISCLAIMER_EN)}
              </div>
            </div>
          </div>
        </div>
      )}
    </section>
  );
};

export default QuickEngineeringCheckPage;

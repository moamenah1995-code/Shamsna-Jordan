import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  Award,
  CheckCircle2,
  ClipboardCheck,
  ShieldAlert,
  ThermometerSnowflake,
  XCircle,
  Zap,
} from 'lucide-react';
import { formatJod } from '../../utils/calculatorEngine';
import {
  COPPER_CABLE_GAUGES_MM2,
  evaluatePrecisionEngineering,
  type CableGaugeMm2,
} from '../../utils/enterprisePrecisionEngine';
import type { EnterpriseRoofTypeId, IndustrialActivityId } from '../../utils/visitorFlowStorage';

interface EnterprisePrecisionAuditPanelProps {
  sector: 'commercial' | 'industrial';
  governorateId: string;
  utilityId: string;
  systemSizeKwp: number;
  inverterAcKw: number;
  capexJod: number;
  roofType: EnterpriseRoofTypeId;
  tiltDeg: number;
  isTier1Equipment: boolean;
  transformerOk: boolean;
  powerFactorOk: boolean;
  hasMaintenanceInFinance: boolean;
  industryType?: IndustrialActivityId;
}

export const EnterprisePrecisionAuditPanel: React.FC<
  EnterprisePrecisionAuditPanelProps
> = (props) => {
  const [dcCableLengthM, setDcCableLengthM] = useState(
    props.sector === 'industrial' ? 65 : 28
  );
  const [acCableLengthM, setAcCableLengthM] = useState(
    props.sector === 'industrial' ? 40 : 18
  );
  const [dcCableGaugeMm2, setDcCableGaugeMm2] = useState<CableGaugeMm2>(6);
  const [acCableGaugeMm2, setAcCableGaugeMm2] = useState<CableGaugeMm2>(
    props.sector === 'industrial' ? 25 : 10
  );
  const [modulesPerString, setModulesPerString] = useState(18);
  const [moduleIscA, setModuleIscA] = useState(13.0);
  const [moduleVocV, setModuleVocV] = useState(49.5);
  const [moduleVmpV, setModuleVmpV] = useState(41.2);
  const [inverterMaxInputV, setInverterMaxInputV] = useState(1100);
  const [inverterMinMpptV, setInverterMinMpptV] = useState(200);
  const [isCorrosiveChemEnv, setIsCorrosiveChemEnv] = useState(
    props.industryType === 'chemical_plant' || props.industryType === 'cement_materials'
  );
  const [hasEarthingAndSpdConfirmed, setHasEarthingAndSpdConfirmed] = useState(true);

  const audit = useMemo(
    () =>
      evaluatePrecisionEngineering({
        sector: props.sector,
        governorateId: props.governorateId,
        utilityId: props.utilityId,
        systemSizeKwp: props.systemSizeKwp,
        inverterAcKw: props.inverterAcKw,
        capexJod: props.capexJod,
        roofType: props.roofType,
        tiltDeg: props.tiltDeg,
        dcCableLengthM,
        acCableLengthM,
        dcCableGaugeMm2,
        acCableGaugeMm2,
        moduleIscA,
        moduleImpA: Number((moduleIscA * 0.94).toFixed(2)),
        moduleVocV,
        moduleVmpV,
        betaVocPctPerC: -0.3,
        modulesPerString,
        inverterMaxInputV,
        inverterMinMpptV,
        panelLengthM: 2.278,
        isTier1Equipment: props.isTier1Equipment,
        isCorrosiveChemEnv,
        hasMaintenanceInFinance: props.hasMaintenanceInFinance,
        transformerOk: props.transformerOk,
        powerFactorOk: props.powerFactorOk,
        hasEarthingAndSpdConfirmed,
        hasPermitsPlanned: true,
        industryType: props.industryType,
      }),
    [
      props,
      dcCableLengthM,
      acCableLengthM,
      dcCableGaugeMm2,
      acCableGaugeMm2,
      modulesPerString,
      moduleIscA,
      moduleVocV,
      moduleVmpV,
      inverterMaxInputV,
      inverterMinMpptV,
      isCorrosiveChemEnv,
      hasEarthingAndSpdConfirmed,
    ]
  );

  const oqiBarColor =
    audit.oqi.totalScore >= 85
      ? 'bg-emerald-500'
      : audit.oqi.totalScore >= 80
        ? 'bg-amber-500'
        : 'bg-rose-500';

  return (
    <div className="bg-white border-2 border-slate-900 rounded-2xl p-5 sm:p-6 space-y-6 text-xs">
      {/* Header */}
      <div className="flex flex-wrap items-start justify-between gap-3 border-b border-slate-200 pb-3">
        <div className="space-y-0.5">
          <div className="text-[11px] font-bold text-amber-800">
            وحدة الحسابات الدقيقة وكشف التركات الفنية ومؤشر الجودة الشاملة
          </div>
          <h3 className="font-display text-base sm:text-lg font-extrabold text-slate-900">
            التدقيق الكهربائي والحراري والإنشائي المتقدم (Engineering Precision Gate)
          </h3>
        </div>
        <div
          className={`px-3.5 py-2 rounded-xl border font-mono-num font-extrabold tabular-nums text-sm ${
            audit.oqi.needsReview
              ? 'bg-rose-50 border-rose-300 text-rose-800'
              : 'bg-emerald-50 border-emerald-300 text-emerald-800'
          }`}
        >
          OQI: {audit.oqi.totalScore}%
        </div>
      </div>

      {/* Interactive Precision Inputs */}
      <div className="bg-slate-50 border border-slate-200 rounded-xl p-4 space-y-3">
        <div className="font-extrabold text-slate-900">
          مدخلات الكوابل والسلسلة (String) والعاكس للمطابقة الدقيقة
        </div>
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
          <label className="block space-y-1">
            <span className="text-[10px] font-bold text-slate-700">طول كابل DC (متر)</span>
            <input
              type="number"
              min={5}
              max={300}
              value={dcCableLengthM}
              onChange={(e) => setDcCableLengthM(Math.max(5, Number(e.target.value) || 5))}
              className="w-full px-2.5 py-1.5 font-mono-num font-bold bg-white border border-slate-300 rounded-lg"
            />
          </label>
          <label className="block space-y-1">
            <span className="text-[10px] font-bold text-slate-700">مقطع كابل DC (mm²)</span>
            <select
              value={dcCableGaugeMm2}
              onChange={(e) => setDcCableGaugeMm2(Number(e.target.value) as CableGaugeMm2)}
              className="w-full px-2.5 py-1.5 font-mono-num font-bold bg-white border border-slate-300 rounded-lg"
            >
              {COPPER_CABLE_GAUGES_MM2.filter((g) => g <= 16).map((g) => (
                <option key={g} value={g}>
                  {g} mm²
                </option>
              ))}
            </select>
          </label>
          <label className="block space-y-1">
            <span className="text-[10px] font-bold text-slate-700">طول كابل AC (متر)</span>
            <input
              type="number"
              min={5}
              max={300}
              value={acCableLengthM}
              onChange={(e) => setAcCableLengthM(Math.max(5, Number(e.target.value) || 5))}
              className="w-full px-2.5 py-1.5 font-mono-num font-bold bg-white border border-slate-300 rounded-lg"
            />
          </label>
          <label className="block space-y-1">
            <span className="text-[10px] font-bold text-slate-700">مقطع كابل AC (mm²)</span>
            <select
              value={acCableGaugeMm2}
              onChange={(e) => setAcCableGaugeMm2(Number(e.target.value) as CableGaugeMm2)}
              className="w-full px-2.5 py-1.5 font-mono-num font-bold bg-white border border-slate-300 rounded-lg"
            >
              {COPPER_CABLE_GAUGES_MM2.map((g) => (
                <option key={g} value={g}>
                  {g} mm²
                </option>
              ))}
            </select>
          </label>
          <label className="block space-y-1">
            <span className="text-[10px] font-bold text-slate-700">عدد الألواح بالسلسلة</span>
            <input
              type="number"
              min={6}
              max={30}
              value={modulesPerString}
              onChange={(e) => setModulesPerString(Math.max(6, Math.min(30, Number(e.target.value) || 18)))}
              className="w-full px-2.5 py-1.5 font-mono-num font-bold bg-white border border-slate-300 rounded-lg"
            />
          </label>
          <label className="block space-y-1">
            <span className="text-[10px] font-bold text-slate-700">تيار القصر Isc (A)</span>
            <input
              type="number"
              min={8}
              max={25}
              step={0.1}
              value={moduleIscA}
              onChange={(e) => setModuleIscA(Math.max(8, Number(e.target.value) || 13))}
              className="w-full px-2.5 py-1.5 font-mono-num font-bold bg-white border border-slate-300 rounded-lg"
            />
          </label>
          <label className="block space-y-1">
            <span className="text-[10px] font-bold text-slate-700">Voc اللوح STC (V)</span>
            <input
              type="number"
              min={30}
              max={70}
              step={0.5}
              value={moduleVocV}
              onChange={(e) => setModuleVocV(Math.max(30, Number(e.target.value) || 49.5))}
              className="w-full px-2.5 py-1.5 font-mono-num font-bold bg-white border border-slate-300 rounded-lg"
            />
          </label>
          <label className="block space-y-1">
            <span className="text-[10px] font-bold text-slate-700">Vmp اللوح STC (V)</span>
            <input
              type="number"
              min={24}
              max={60}
              step={0.5}
              value={moduleVmpV}
              onChange={(e) => setModuleVmpV(Math.max(24, Number(e.target.value) || 41.2))}
              className="w-full px-2.5 py-1.5 font-mono-num font-bold bg-white border border-slate-300 rounded-lg"
            />
          </label>
          <label className="block space-y-1">
            <span className="text-[10px] font-bold text-slate-700">Max Input للعاكس (V)</span>
            <input
              type="number"
              min={500}
              max={1500}
              step={50}
              value={inverterMaxInputV}
              onChange={(e) => setInverterMaxInputV(Math.max(500, Number(e.target.value) || 1100))}
              className="w-full px-2.5 py-1.5 font-mono-num font-bold bg-white border border-slate-300 rounded-lg"
            />
          </label>
          <label className="block space-y-1">
            <span className="text-[10px] font-bold text-slate-700">Min MPPT للعاكس (V)</span>
            <input
              type="number"
              min={80}
              max={400}
              step={10}
              value={inverterMinMpptV}
              onChange={(e) => setInverterMinMpptV(Math.max(80, Number(e.target.value) || 200))}
              className="w-full px-2.5 py-1.5 font-mono-num font-bold bg-white border border-slate-300 rounded-lg"
            />
          </label>
        </div>

        <div className="flex flex-wrap gap-5 pt-2 border-t border-slate-200">
          <label className="inline-flex items-center gap-2 cursor-pointer font-bold text-slate-800">
            <input
              type="checkbox"
              checked={isCorrosiveChemEnv}
              onChange={(e) => setIsCorrosiveChemEnv(e.target.checked)}
              className="w-4 h-4 accent-amber-500"
            />
            <span>بيئة ملوثة/كيميائية/أسمنتية (ترقية البراغي إلى SS316)</span>
          </label>
          <label className="inline-flex items-center gap-2 cursor-pointer font-bold text-slate-800">
            <input
              type="checkbox"
              checked={hasEarthingAndSpdConfirmed}
              onChange={(e) => setHasEarthingAndSpdConfirmed(e.target.checked)}
              className="w-4 h-4 accent-emerald-600"
            />
            <span>اعتماد بئر تأريض &lt; 5Ω وSPD Type 1+2 وصناديق IP65</span>
          </label>
        </div>
      </div>

      {/* 4 Precision Calculations Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
        {/* Voltage Drop */}
        <div
          className={`rounded-xl p-4 border space-y-1.5 ${
            audit.voltageDrop.dcDropOk && audit.voltageDrop.acDropOk
              ? 'bg-emerald-50/60 border-emerald-200'
              : 'bg-rose-50/70 border-rose-300'
          }`}
        >
          <div className="font-extrabold text-slate-900 flex items-center justify-between gap-2">
            <span className="inline-flex items-center gap-1.5">
              <Zap className="w-4 h-4 text-amber-700" aria-hidden="true" />
              هبوط الجهد الدقيق (DC / AC)
            </span>
            <span dir="ltr" className="font-mono-num">
              DC {audit.voltageDrop.dcDropPct}% · AC {audit.voltageDrop.acDropPct}%
            </span>
          </div>
          <div dir="ltr" className="font-mono-num text-[10px] text-slate-600">
            V_drop(%) = (2 × L × I × R) / V_system × 100 | R(70°C) = {audit.voltageDrop.dcResistanceOhmPerM} Ω/m
          </div>
          {audit.voltageDrop.dcUpgradeAlertAr && (
            <p className="font-bold text-rose-900">{audit.voltageDrop.dcUpgradeAlertAr}</p>
          )}
          {audit.voltageDrop.acUpgradeAlertAr && (
            <p className="font-bold text-amber-900">{audit.voltageDrop.acUpgradeAlertAr}</p>
          )}
          <p className="text-[11px] text-slate-700">{audit.voltageDrop.cableSpecNoteAr}</p>
        </div>

        {/* Imax & Breakers */}
        <div className="bg-slate-50 border border-slate-200 rounded-xl p-4 space-y-1.5">
          <div className="font-extrabold text-slate-900 flex items-center justify-between gap-2">
            <span>التيار القصوي للدائرة (Imax = Isc × 1.56)</span>
            <span dir="ltr" className="font-mono-num text-amber-800">
              {audit.currentProtection.imaxA} A
            </span>
          </div>
          <div className="font-mono-num text-[11px] font-bold text-slate-800">
            قاطع DC المقترح: ≥ {audit.currentProtection.recommendedDcBreakerA} A · قاطع AC: ≥{' '}
            {audit.currentProtection.recommendedAcBreakerA} A
          </div>
          <p className="text-[11px] text-slate-600 leading-relaxed">
            {audit.currentProtection.deratingNoteAr}
          </p>
        </div>

        {/* Temperature Extremes */}
        <div
          className={`rounded-xl p-4 border space-y-1.5 ${
            audit.temperatureExtremes.vocColdOk && audit.temperatureExtremes.vmpHotOk
              ? 'bg-emerald-50/60 border-emerald-200'
              : 'bg-rose-50/70 border-rose-300'
          }`}
        >
          <div className="font-extrabold text-slate-900 flex items-center justify-between gap-2">
            <span className="inline-flex items-center gap-1.5">
              <ThermometerSnowflake className="w-4 h-4 text-sky-700" aria-hidden="true" />
              الجهود في درجات الحرارة القصوى
            </span>
            <span dir="ltr" className="font-mono-num">
              {audit.temperatureExtremes.tMinC}°C / {audit.temperatureExtremes.tCellMaxC}°C
            </span>
          </div>
          <div className="font-mono-num text-[11px] font-bold text-slate-800">
            Voc_cold = {audit.temperatureExtremes.stringVocColdV}V (حد ≤{' '}
            {audit.temperatureExtremes.maxSafeModulesPerString} لوح) · Vmp_hot ={' '}
            {audit.temperatureExtremes.stringVmpHotV}V (حد ≥{' '}
            {audit.temperatureExtremes.minSafeModulesPerString} لوح)
          </div>
          {audit.temperatureExtremes.vocColdAlertAr && (
            <p className="font-bold text-rose-900">{audit.temperatureExtremes.vocColdAlertAr}</p>
          )}
          {audit.temperatureExtremes.vmpHotAlertAr && (
            <p className="font-bold text-amber-900">{audit.temperatureExtremes.vmpHotAlertAr}</p>
          )}
        </div>

        {/* Row Spacing & DC/AC Oversizing */}
        <div className="bg-slate-50 border border-slate-200 rounded-xl p-4 space-y-2">
          <div className="font-extrabold text-slate-900 flex items-center justify-between gap-2">
            <span>المسافة بين الصفوف وتضخيم القدرة</span>
            <span dir="ltr" className="font-mono-num text-amber-800">
              D ≈ {audit.rowSpacing.calculatedSpacingM} m · DC/AC {audit.oversizing.dcAcRatio}
            </span>
          </div>
          <p className="text-[11px] text-slate-700 leading-relaxed">
            {audit.rowSpacing.warningAr}
          </p>
          <p
            className={`text-[11px] leading-relaxed font-semibold ${
              audit.oversizing.status === 'high_clipping' ? 'text-rose-800' : 'text-emerald-800'
            }`}
          >
            {audit.oversizing.messageAr}
          </p>
        </div>
      </div>

      {/* Market Pitfalls & Industrial Specifics */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-3.5">
        <div className="bg-amber-50/50 border border-amber-200 rounded-xl p-4 space-y-2">
          <div className="font-extrabold text-amber-950 flex items-center gap-1.5">
            <ShieldAlert className="w-4 h-4 text-amber-700" aria-hidden="true" />
            <span>كشف التركات الفنية والسوقية (لحماية العميل)</span>
          </div>
          {audit.marketPitfalls.map((p) => (
            <div key={p.titleAr} className="text-[11px] text-slate-800 leading-relaxed">
              <strong>{p.titleAr}:</strong> {p.detailAr}
            </div>
          ))}
        </div>

        <div className="bg-slate-50 border border-slate-200 rounded-xl p-4 space-y-2">
          <div className="font-extrabold text-slate-900">
            اعتبارات خاصة بالمنشآت الصناعية والربط القانوني
          </div>
          <p className="text-[11px] text-slate-700 leading-relaxed">
            • {audit.industrialSpecifics.stepLoadNoteAr}
          </p>
          <p className="text-[11px] text-slate-700 leading-relaxed">
            • {audit.industrialSpecifics.emcNoteAr}
          </p>
          <p className="text-[11px] text-slate-700 leading-relaxed">
            • <strong>البراغي والهياكل ({audit.industrialSpecifics.fastenerGrade}):</strong>{' '}
            {audit.industrialSpecifics.corrosiveNoteAr}
          </p>
        </div>
      </div>

      {/* Tax/Customs Split + All Risk Insurance + Warranty Warning */}
      <div className="bg-slate-50 border border-slate-200 rounded-xl p-4 grid grid-cols-1 md:grid-cols-3 gap-3 text-[11px]">
        <div>
          <div className="font-extrabold text-slate-900 mb-1">تفصيل الضرائب والجمارك</div>
          <p className="text-slate-700">
            معفى (0% ألواح وعواكس): <strong>{formatJod(audit.legalFinancialAudit.exemptCapexJod)} د.أ</strong>
            <br />
            خاضع (16% هيكل وكوابل ولوحات): <strong>{formatJod(audit.legalFinancialAudit.taxableNetJod)}</strong> + ضريبة{' '}
            <strong>{formatJod(audit.legalFinancialAudit.estimatedVat16Jod)} د.أ</strong>
          </p>
        </div>
        <div>
          <div className="font-extrabold text-slate-900 mb-1">تأمين All Risk السنوي</div>
          <p className="text-slate-700 leading-relaxed">{audit.legalFinancialAudit.insuranceNoteAr}</p>
        </div>
        <div>
          <div className="font-extrabold text-rose-900 mb-1">تنبيه عقد الربط والضمان</div>
          <p className="text-rose-950 leading-relaxed">
            {audit.legalFinancialAudit.interconnectionWarrantyNoteAr}
          </p>
        </div>
      </div>

      {/* Final Engineer's 10-Point Verification Gate */}
      <div className="space-y-2.5">
        <div className="flex items-center gap-1.5 font-extrabold text-slate-900">
          <ClipboardCheck className="w-4 h-4 text-emerald-700" aria-hidden="true" />
          <span>قائمة التحقق النهائية للمهندس المدقق (10 نقاط إلزامية)</span>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
          {audit.checklist.map((item) => (
            <div
              key={item.id}
              className={`p-2.5 rounded-lg border flex items-start gap-2 ${
                item.status === 'pass'
                  ? 'bg-emerald-50/50 border-emerald-200'
                  : item.status === 'warn'
                    ? 'bg-amber-50/70 border-amber-300'
                    : 'bg-rose-50/70 border-rose-300'
              }`}
            >
              {item.status === 'pass' ? (
                <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" aria-hidden="true" />
              ) : item.status === 'warn' ? (
                <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" aria-hidden="true" />
              ) : (
                <XCircle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" aria-hidden="true" />
              )}
              <div className="text-[11px]">
                <div className="font-bold text-slate-900">{item.labelAr}</div>
                <div className="text-slate-600">{item.detailAr}</div>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Overall Quality Index (OQI / 100%) */}
      <div
        className={`rounded-xl p-4 border-2 space-y-2.5 ${
          audit.oqi.needsReview
            ? 'bg-rose-50 border-rose-400 text-rose-950'
            : 'bg-slate-900 border-slate-900 text-white'
        }`}
      >
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2 font-display text-sm sm:text-base font-extrabold">
            <Award className="w-5 h-5 text-amber-400 shrink-0" aria-hidden="true" />
            <span>مؤشر الجودة الشاملة للتصميم (OQI)</span>
          </div>
          <span className="font-mono-num text-xl font-extrabold tabular-nums">
            {audit.oqi.totalScore} / 100%
          </span>
        </div>

        <div className="w-full h-3 bg-slate-700/30 rounded-full overflow-hidden">
          <div
            className={`h-full rounded-full transition-all duration-300 ${oqiBarColor}`}
            style={{ width: `${audit.oqi.totalScore}%` }}
          />
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-[11px] font-mono-num">
          <div>المعدات (40%): {audit.oqi.equipmentScore}/40</div>
          <div>الحسابات (30%): {audit.oqi.calculationsScore}/30</div>
          <div>السلامة والربط (20%): {audit.oqi.complianceScore}/20</div>
          <div>الشفافية المالية (10%): {audit.oqi.financialScore}/10</div>
        </div>

        <p className="text-xs font-bold leading-relaxed pt-1">{audit.oqi.verdictAr}</p>
      </div>
    </div>
  );
};

import React, { useRef, useState } from 'react';
import {
  CheckCircle2,
  Download,
  Eye,
  EyeOff,
  Loader2,
  User,
} from 'lucide-react';
import { BRAND_LOGO_SRC, BrandLogo } from './BrandLogo';
import {
  CalculatorInput,
  FullSolarFeasibilityResult,
  formatJod,
  formatNumber,
  getMonthlyProductionSimulation,
} from '../utils/calculatorEngine';
import { generateSolarMaintenancePlan } from '../utils/maintenanceSchedule';
import { buildShadingReportData } from '../utils/shadingReportExport';
import { ShadingAnalysisReportSection } from './ShadingAnalysisReportSection';

export interface SolarPdfReportProps {
  input?: CalculatorInput;
  result: FullSolarFeasibilityResult;
  clientName?: string;
  governorateLabel?: string;
  isUnlocked?: boolean;
  onRequestUnlock?: () => void;
}

export const SolarPdfReport: React.FC<SolarPdfReportProps> = ({
  input,
  result,
  clientName = 'عميلنا العزيز',
  governorateLabel,
  isUnlocked = true,
}) => {
  const reportRef = useRef<HTMLDivElement>(null);
  const [isGenerating, setIsGenerating] = useState(false);
  const [showPreview, setShowPreview] = useState(true);
  const [customClientName, setCustomClientName] = useState('');

  const resolvedClientName = customClientName.trim() || clientName || 'عميلنا العزيز';
  const resolvedGovLabel = governorateLabel || result.governorate.nameAr;
  const referenceNumber = `SHJ-${new Date().getFullYear()}-${result.governorate.id.slice(0, 3).toUpperCase()}-${Math.round(result.systemSizeKwp * 10)}P${result.panelCount}`;
  const hasBatteries = result.systemArchitecture === 'hybrid' || result.systemArchitecture === 'off_grid';
  const solarArrayCostJod = Math.max(
    0,
    result.estimatedCostAvgJod -
      result.hybridInverterExtraCostJod -
      result.batteryCostJod -
      result.gridConnectionFeeJod -
      result.threePhaseUpgradeCostJod
  );

  const breakEvenRow = result.cashFlow25Years.find(
    (p) => p.year >= 1 && p.netPositionJod >= 0
  );
  const breakEvenYear = breakEvenRow?.year ?? result.breakEvenYear;

  const keyMilestoneYears = Array.from(
    new Set([
      1,
      ...(breakEvenYear !== null ? [Math.max(1, breakEvenYear - 1), breakEvenYear] : []),
      5,
      10,
      ...(hasBatteries ? [result.batteryReplacementYear] : []),
      12,
      15,
      20,
      25,
    ])
  ).sort((a, b) => a - b);

  const summaryRows = result.cashFlow25Years.filter((p) =>
    keyMilestoneYears.includes(p.year)
  );

  const todayDate = new Date().toLocaleDateString('ar-JO', {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  });

  const resolvedInput: CalculatorInput = input ?? {
    inputMode: 'kwh',
    monthlyBillJod: result.monthlyBillJod,
    monthlyKwh: result.monthlyKwh,
    governorateId: result.governorate.id,
    sector: 'residential_subsidized',
    mountingType: 'rooftop',
    panelWattage: result.panelWattage,
    systemArchitecture: result.systemArchitecture,
    batteryKwh: result.batteryKwh,
  };
  const maintenancePlan = generateSolarMaintenancePlan(resolvedInput, result, 'standard');
  const monthlySimulation = getMonthlyProductionSimulation(
    result.systemSizeKwp,
    result.governorate.psh,
    result.monthlyKwh,
    result.performanceRatio,
    result.governorate.id
  );
  const peakSimMonth = monthlySimulation.reduce(
    (best, cur) => (cur.estimatedGenerationKwh > best.estimatedGenerationKwh ? cur : best),
    monthlySimulation[0]
  );
  const lowSimMonth = monthlySimulation.reduce(
    (low, cur) => (cur.estimatedGenerationKwh < low.estimatedGenerationKwh ? cur : low),
    monthlySimulation[0]
  );
  const maxChartKwh = Math.max(
    1,
    ...monthlySimulation.map((m) =>
      Math.max(m.estimatedGenerationKwh, m.estimatedConsumptionKwh)
    )
  );
  const isCoastal = result.governorate.isCoastalMarine || result.governorate.id === 'aqaba';
  const mountingLabelAr = isCoastal
    ? 'هياكل ألمنيوم مؤكسد / حديد مجلفن + براغي بحرية SS316'
    : 'حديد مجلفن على الساخن (HDG ≥ 85µm) / ألمنيوم مؤكسد 6005-T5';
  const techAssumptions = result.engineeringAssumptions;

  const shadingData = buildShadingReportData({
    latitudeDeg: result.governorate.lat,
    optimalTiltDeg: result.governorate.optimalTiltDeg,
    mountingType: resolvedInput.mountingType,
    requiredAreaM2: result.requiredAreaM2,
    panelCount: result.panelCount,
    panelWattage: result.panelWattage,
    azimuthDeg: result.azimuthDeg,
    tiltDeg: result.tiltDeg,
    shadingSimConfig: resolvedInput.shadingSimConfig,
  });

  const handleDownloadPdf = async () => {
    if (!reportRef.current || isGenerating) return;
    setIsGenerating(true);

    try {
      if (document.fonts?.ready) {
        await document.fonts.ready;
      }

      const html2pdf = (await import('html2pdf.js')).default;
      const element = reportRef.current;

      const options = {
        margin: [10, 10, 10, 10] as [number, number, number, number],
        filename: `دراسة-جدوى-طاقة-شمسية-${formatNumber(result.systemSizeKwp, 1)}kWp.pdf`,
        image: { type: 'jpeg' as const, quality: 0.98 },
        html2canvas: {
          scale: 2,
          useCORS: true,
          letterRendering: false,
          backgroundColor: '#ffffff',
        },
        jsPDF: {
          unit: 'mm',
          format: 'a4',
          orientation: 'portrait' as const,
        },
        pagebreak: { mode: ['avoid-all', 'css', 'legacy'] },
      };

      await html2pdf().set(options).from(element).save();
    } catch (error) {
      console.error('خطأ أثناء توليد ملف PDF:', error);
      window.print();
    } finally {
      setIsGenerating(false);
    }
  };

  const renderA4Sheet = () => (
    <div
      ref={reportRef}
      dir="rtl"
      style={{
        width: '210mm',
        minHeight: '297mm',
        fontFamily: "'Cairo', 'Tajawal', sans-serif",
        backgroundColor: '#ffffff',
        color: '#1e293b',
        padding: '28px',
        marginLeft: 'auto',
        marginRight: 'auto',
        boxSizing: 'border-box',
      }}
      className="space-y-5"
    >
      {/* 1. ترويسة التقرير */}
      <div
        style={{
          borderBottom: '2px solid #0f172a',
          paddingBottom: '14px',
          breakInside: 'avoid',
        }}
        className="flex justify-between items-start gap-4"
      >
        <div className="flex items-center gap-3.5">
          <img
            src={BRAND_LOGO_SRC}
            alt="الشعار الرسمي لمنصة شمسنا الأردن"
            width={68}
            height={68}
            decoding="async"
            style={{
              width: '68px',
              height: '68px',
              objectFit: 'contain',
              padding: '3px',
              borderRadius: '12px',
              border: '1.5px solid #f59e0b',
              backgroundColor: '#ffffff',
              flexShrink: 0,
            }}
          />
          <div>
            <div style={{ fontSize: '11px', fontWeight: 700, color: '#b45309', marginBottom: '4px' }}>
              شمسنا الأردن — دراسة جدوى فنية ومالية
            </div>
            <h1 style={{ fontSize: '21px', fontWeight: 800, color: '#0f172a', margin: 0 }}>
              تقرير دراسة الجدوى الهندسية والمالية
            </h1>
            <p style={{ fontSize: '12px', color: '#475569', marginTop: '4px' }}>
              أنظمة الطاقة الشمسية الكهروضوئية — المملكة الأردنية الهاشمية
            </p>
          </div>
        </div>
        <div
          style={{
            textAlign: 'left',
            fontSize: '11px',
            color: '#475569',
            lineHeight: 1.7,
          }}
        >
          <div>المرجع: <span dir="ltr" style={{ fontWeight: 700, color: '#0f172a' }}>{referenceNumber}</span></div>
          <div>تاريخ الإصدار: {todayDate}</div>
          <div>المحافظة: {resolvedGovLabel}</div>
          <div>أُعدّ لـ: <strong style={{ color: '#0f172a' }}>{resolvedClientName}</strong></div>
        </div>
      </div>

      {/* 2. ملخص المواصفات الهندسية */}
      <div style={{ breakInside: 'avoid' }}>
        <h2
          style={{
            fontSize: '14px',
            fontWeight: 800,
            color: '#0f172a',
            backgroundColor: '#f1f5f9',
            padding: '7px 12px',
            borderRadius: '6px',
            marginBottom: '10px',
          }}
        >
          أولاً: التحجيم الهندسي ومكونات النظام المقترح
        </h2>
        <table
          style={{
            width: '100%',
            fontSize: '12px',
            borderCollapse: 'collapse',
            border: '1px solid #cbd5e1',
          }}
        >
          <tbody>
            <tr style={{ backgroundColor: '#f8fafc' }}>
              <td style={{ border: '1px solid #cbd5e1', padding: '8px 10px', fontWeight: 700, width: '36%' }}>
                نوع النظام
              </td>
              <td style={{ border: '1px solid #cbd5e1', padding: '8px 10px', fontWeight: 700, color: '#0f172a' }}>
                {result.systemArchitecture === 'off_grid'
                  ? `نظام مستقل عن الشبكة (Off-Grid + ${result.batteryKwh} kWh)`
                  : hasBatteries
                    ? `نظام هجين مع بطاريات ليثيوم (Hybrid + ${result.batteryKwh} kWh)`
                    : 'نظام متصل بالشبكة (On-Grid)'}
              </td>
            </tr>
            <tr>
              <td style={{ border: '1px solid #cbd5e1', padding: '8px 10px', fontWeight: 700 }}>
                القدرة الإجمالية للنظام
              </td>
              <td style={{ border: '1px solid #cbd5e1', padding: '8px 10px', fontWeight: 700 }}>
                {formatNumber(result.systemSizeKwp, 1)} kWp ({result.panelCount} لوح شمسي بقدرة {result.panelWattage}W)
              </td>
            </tr>
            <tr style={{ backgroundColor: '#f8fafc' }}>
              <td style={{ border: '1px solid #cbd5e1', padding: '8px 10px', fontWeight: 700 }}>
                قدرة ونوع الإنفيرتر
              </td>
              <td style={{ border: '1px solid #cbd5e1', padding: '8px 10px' }}>
                {result.inverterCapacityKw} kW (
                {result.isThreePhaseSystem ? '3 فاز (3-Phase)' : '1 فاز'}) · DC/AC {result.dcAcRatio} ·{' '}
                {result.utility.shortName}
              </td>
            </tr>
            <tr>
              <td style={{ border: '1px solid #cbd5e1', padding: '8px 10px', fontWeight: 700 }}>
                المساحة الصافية المطلوبة
              </td>
              <td style={{ border: '1px solid #cbd5e1', padding: '8px 10px' }}>
                {result.requiredAreaM2} متر مربع
              </td>
            </tr>
            <tr style={{ backgroundColor: '#f8fafc' }}>
              <td style={{ border: '1px solid #cbd5e1', padding: '8px 10px', fontWeight: 700 }}>
                معامل الأداء والظلال والحرارة الصيفية
              </td>
              <td style={{ border: '1px solid #cbd5e1', padding: '8px 10px' }}>
                PR أساسي {result.thermalPrBreakdown.baseSystemPrPct}% − ظلال {result.shadingLossPct}% = PR فعال {result.thermalPrBreakdown.effectivePrPct}% ({result.performanceRatio}) · فقد حرارة الصيف ({result.thermalPrBreakdown.cellSummerMaxTempC}°C): {result.thermalPrBreakdown.summerPeakThermalLossPct}% · مصدر الإشعاع: PVGIS 5.3 / Global Solar Atlas
              </td>
            </tr>
            <tr>
              <td style={{ border: '1px solid #cbd5e1', padding: '8px 10px', fontWeight: 700 }}>
                فحص الجهد البارد ونافذة MPPT والكوابل
              </td>
              <td style={{ border: '1px solid #cbd5e1', padding: '8px 10px' }}>
                {result.electricalDesign.numberOfStrings} سلسلة × {result.electricalDesign.recommendedPanelsPerString} لوح · Voc البارد ({result.electricalDesign.tMinSiteC}°C): {result.electricalDesign.totalStringVocColdV}V / {result.electricalDesign.inverterMaxDcLimitV}V · Vmp صيفاً: {result.electricalDesign.totalStringVmpHotV}V ({result.electricalDesign.mpptMinV}–{result.electricalDesign.mpptMaxV}V) · DC {result.electricalDesign.dcCableMm2}mm² / AC {result.electricalDesign.acCableMm2}mm²
              </td>
            </tr>
            {hasBatteries && (
              <>
                <tr style={{ backgroundColor: '#fffbeb' }}>
                  <td style={{ border: '1px solid #cbd5e1', padding: '8px 10px', fontWeight: 700, color: '#78350f' }}>
                    سعة التخزين الفعلية (LiFePO4)
                  </td>
                  <td style={{ border: '1px solid #cbd5e1', padding: '8px 10px', fontWeight: 600, color: '#92400e' }}>
                    {result.batteryUsableKwh} kWh صافي (DoD {result.batteryLifecycle.dodPct}% · كفاءة {result.batteryLifecycle.roundTripEfficiencyPct}% · {result.batteryLifecycle.cycleLife} دورة · استبدال السنة {result.batteryReplacementYear})
                  </td>
                </tr>
                <tr>
                  <td style={{ border: '1px solid #cbd5e1', padding: '8px 10px', fontWeight: 700 }}>
                    نسبة الاستقلالية والتشغيل الاحتياطي
                  </td>
                  <td style={{ border: '1px solid #cbd5e1', padding: '8px 10px' }}>
                    {result.selfSufficiencyPct}% استهلاك ذاتي — تشغيل احتياطي ~
                    {result.backupAutonomyHours} ساعة عند الانقطاع
                  </td>
                </tr>
              </>
            )}
          </tbody>
        </table>
      </div>

      {/* 2b. محاكاة الإنتاج الشمسي الشهري مقابل الاستهلاك (12 شهراً - PVGIS 5.3) */}
      <div style={{ breakInside: 'avoid' }}>
        <h2
          style={{
            fontSize: '14px',
            fontWeight: 800,
            color: '#0f172a',
            backgroundColor: '#f1f5f9',
            padding: '7px 12px',
            borderRadius: '6px',
            marginBottom: '8px',
          }}
        >
          ثانياً (أ): محاكاة الإنتاج الشمسي الشهري مقابل الاستهلاك (12 شهراً)
        </h2>
        <div
          style={{
            border: '1px solid #cbd5e1',
            borderRadius: '8px',
            padding: '10px 12px',
            backgroundColor: '#ffffff',
          }}
        >
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: '11px', marginBottom: '6px', color: '#334155' }}>
            <div>
              <strong>ذروة الإنتاج:</strong> {peakSimMonth?.monthNameAr} ({formatJod(peakSimMonth?.estimatedGenerationKwh ?? 0)} kWh) ·{' '}
              <strong>أدنى إنتاج:</strong> {lowSimMonth?.monthNameAr} ({formatJod(lowSimMonth?.estimatedGenerationKwh ?? 0)} kWh)
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '10px', fontSize: '10.5px' }}>
              <span style={{ display: 'inline-flex', alignItems: 'center', gap: '4px' }}>
                <span style={{ width: '10px', height: '10px', backgroundColor: '#f59e0b', display: 'inline-block', borderRadius: '2px' }} />
                الإنتاج الشمسي (kWh)
              </span>
              <span style={{ display: 'inline-flex', alignItems: 'center', gap: '4px' }}>
                <span style={{ width: '10px', height: '10px', backgroundColor: '#334155', display: 'inline-block', borderRadius: '2px' }} />
                الاستهلاك التقديري (kWh)
              </span>
            </div>
          </div>
          <svg viewBox="0 0 680 185" width="100%" height="185" style={{ display: 'block' }}>
            {[0.25, 0.5, 0.75, 1].map((ratio) => {
              const y = 148 - ratio * 124;
              const val = Math.round(maxChartKwh * ratio);
              return (
                <g key={ratio}>
                  <line x1="42" y1={y} x2="668" y2={y} stroke="#e2e8f0" strokeWidth="1" />
                  <text x="36" y={y + 3} textAnchor="end" fontSize="9" fill="#64748b">
                    {val}
                  </text>
                </g>
              );
            })}
            <line x1="42" y1="148" x2="668" y2="148" stroke="#94a3b8" strokeWidth="1" />
            {monthlySimulation.map((m, idx) => {
              const slotW = 51.5;
              const baseX = 46 + idx * slotW;
              const genH = Math.max(2, (m.estimatedGenerationKwh / maxChartKwh) * 124);
              const consH = Math.max(2, (m.estimatedConsumptionKwh / maxChartKwh) * 124);
              const shortMonths = ['ك2', 'شباط', 'آذار', 'نيسان', 'أيار', 'حزيران', 'تموز', 'آب', 'أيلول', 'ت1', 'ت2', 'ك1'];
              return (
                <g key={m.monthIndex}>
                  <rect
                    x={baseX + 4}
                    y={148 - genH}
                    width="18"
                    height={genH}
                    rx="2"
                    fill="#f59e0b"
                  />
                  <rect
                    x={baseX + 24}
                    y={148 - consH}
                    width="14"
                    height={consH}
                    rx="2"
                    fill="#334155"
                    opacity="0.85"
                  />
                  <text x={baseX + 13} y={144 - genH} textAnchor="middle" fontSize="8" fontWeight="700" fill="#92400e">
                    {m.estimatedGenerationKwh}
                  </text>
                  <text x={baseX + 21} y="164" textAnchor="middle" fontSize="9" fontWeight="600" fill="#1e293b">
                    {shortMonths[idx] ?? m.monthNameAr}
                  </text>
                </g>
              );
            })}
          </svg>
          <div style={{ fontSize: '10px', color: '#64748b', marginTop: '4px' }}>
            معادلة المحاكاة: الإنتاج الشهري = القدرة المركبة ({formatNumber(result.systemSizeKwp, 1)} kWp) × الإشعاع الشهري على السطح (PVGIS POA) × معامل الأداء الديناميكي ({Math.round(result.performanceRatio * 100)}%).
          </div>
        </div>
      </div>

      {/* 2c. جدول المكونات المقترحة والتبرير الهندسي (لماذا نستخدم هذه المكونات؟) */}
      <div style={{ breakInside: 'avoid' }}>
        <h2
          style={{
            fontSize: '14px',
            fontWeight: 800,
            color: '#0f172a',
            backgroundColor: '#f1f5f9',
            padding: '7px 12px',
            borderRadius: '6px',
            marginBottom: '8px',
          }}
        >
          ثانياً (ب): جدول المكونات المقترحة والتبرير الهندسي (BOQ)
        </h2>
        <table
          style={{
            width: '100%',
            fontSize: '11px',
            borderCollapse: 'collapse',
            border: '1px solid #cbd5e1',
          }}
        >
          <thead>
            <tr style={{ backgroundColor: '#0f172a', color: '#ffffff' }}>
              <th style={{ border: '1px solid #0f172a', padding: '7px 8px', textAlign: 'right', width: '20%' }}>المكوّن</th>
              <th style={{ border: '1px solid #0f172a', padding: '7px 8px', textAlign: 'right', width: '32%' }}>المواصفة الفنية المقترحة</th>
              <th style={{ border: '1px solid #0f172a', padding: '7px 8px', textAlign: 'right', width: '48%' }}>لماذا نستخدمه؟ (التبرير الهندسي)</th>
            </tr>
          </thead>
          <tbody>
            <tr>
              <td style={{ border: '1px solid #cbd5e1', padding: '6px 8px', fontWeight: 700 }}>الألواح الشمسية</td>
              <td style={{ border: '1px solid #cbd5e1', padding: '6px 8px' }}>
                {result.panelCount} × {result.panelWattage}W ({techAssumptions.panelTechnologyLabelAr.split('(')[0].trim()} · كفاءة {techAssumptions.panelEfficiencyPct}% · NOCT {techAssumptions.panelNoctC}°C)
              </td>
              <td style={{ border: '1px solid #cbd5e1', padding: '6px 8px', color: '#334155' }}>
                معامل حرارة محسن ({techAssumptions.panelTempCoeffPmaxPctPerC}%/°C) يحد من فقد الطاقة في صيف {resolvedGovLabel}، مع ضمان خطي 25 سنة.
              </td>
            </tr>
            <tr style={{ backgroundColor: '#f8fafc' }}>
              <td style={{ border: '1px solid #cbd5e1', padding: '6px 8px', fontWeight: 700 }}>العاكس (Inverter)</td>
              <td style={{ border: '1px solid #cbd5e1', padding: '6px 8px' }}>
                {result.inverterCapacityKw} kW {result.systemArchitecture === 'hybrid' ? 'Hybrid' : result.systemArchitecture === 'off_grid' ? 'Off-Grid' : 'On-Grid'} ({result.isThreePhaseSystem ? '3-Phase' : '1-Phase'} · كفاءة {techAssumptions.inverterEfficiencyPct}% · IP65)
              </td>
              <td style={{ border: '1px solid #cbd5e1', padding: '6px 8px', color: '#334155' }}>
                متوافق مع صافي الفوترة ومعتمد لدى {result.utility.shortName} مع حماية Anti-Islanding ومراقبة تتبع MPPT متعددة.
              </td>
            </tr>
            <tr>
              <td style={{ border: '1px solid #cbd5e1', padding: '6px 8px', fontWeight: 700 }}>هياكل التثبيت</td>
              <td style={{ border: '1px solid #cbd5e1', padding: '6px 8px' }}>{mountingLabelAr}</td>
              <td style={{ border: '1px solid #cbd5e1', padding: '6px 8px', color: '#334155' }}>
                مقاومة الصدأ والتآكل +25 سنة وتحمل سرعة رياح التصميم في {resolvedGovLabel} ({result.windStructural.designWindKmh} كم/س).
              </td>
            </tr>
            <tr style={{ backgroundColor: '#f8fafc' }}>
              <td style={{ border: '1px solid #cbd5e1', padding: '6px 8px', fontWeight: 700 }}>قواطع العزل DC/AC</td>
              <td style={{ border: '1px solid #cbd5e1', padding: '6px 8px' }}>
                قواطع DC 1000V ({result.electricalDesign.dcBreakerAmp}A 2-Pole) + قاطع AC + RCCB
              </td>
              <td style={{ border: '1px solid #cbd5e1', padding: '6px 8px', color: '#334155' }}>
                فصل آمن ومستقل للتيار المستمر والمتناوب أثناء الصيانة والطوارئ ومنع القوس الكهربائي طبقاً لكود الكهرباء الأردني.
              </td>
            </tr>
            <tr>
              <td style={{ border: '1px solid #cbd5e1', padding: '6px 8px', fontWeight: 700 }}>مانعات الصواعق (SPD)</td>
              <td style={{ border: '1px solid #cbd5e1', padding: '6px 8px' }}>Type 2 DC SPD + Type 2 AC SPD</td>
              <td style={{ border: '1px solid #cbd5e1', padding: '6px 8px', color: '#334155' }}>
                حماية العاكس والألواح من ارتفاعات الجهد المفاجئة في الشبكة وتفريغ شحنات الصواعق إلى الأرضي.
              </td>
            </tr>
            <tr style={{ backgroundColor: '#f8fafc' }}>
              <td style={{ border: '1px solid #cbd5e1', padding: '6px 8px', fontWeight: 700 }}>الكوابل والموصلات</td>
              <td style={{ border: '1px solid #cbd5e1', padding: '6px 8px' }}>
                PV1-F TÜV (DC {result.electricalDesign.dcCableMm2}mm² / AC {result.electricalDesign.acCableMm2}mm²) + Stäubli MC4
              </td>
              <td style={{ border: '1px solid #cbd5e1', padding: '6px 8px', color: '#334155' }}>
                عزل مزدوج مقاوم للأشعة فوق البنفسجية 25 عاماً مع تحجيم يمنع هبوط الجهد ({result.electricalDesign.dcVoltageDropPct}% DC).
              </td>
            </tr>
            <tr>
              <td style={{ border: '1px solid #cbd5e1', padding: '6px 8px', fontWeight: 700 }}>نظام التأريض</td>
              <td style={{ border: '1px solid #cbd5e1', padding: '6px 8px' }}>قضيب نحاسي + موصل نحاسي معزول (&lt; 5 Ω)</td>
              <td style={{ border: '1px solid #cbd5e1', padding: '6px 8px', color: '#334155' }}>
                حماية الأشخاص والمعدات من الصعق الكهربائي وشرط إلزامي لاجتياز فحص {result.utility.shortName}.
              </td>
            </tr>
          </tbody>
        </table>
      </div>

      {/* 3. التحليل المالي والتسعير */}
      <div style={{ breakInside: 'avoid' }}>
        <h2
          style={{
            fontSize: '14px',
            fontWeight: 800,
            color: '#0f172a',
            backgroundColor: '#f1f5f9',
            padding: '7px 12px',
            borderRadius: '6px',
            marginBottom: '10px',
          }}
        >
          ثانياً: التكلفة الرأسمالية والعائد المالي (بالدينار الأردني)
        </h2>
        <table
          style={{
            width: '100%',
            fontSize: '12px',
            borderCollapse: 'collapse',
            border: '1px solid #cbd5e1',
          }}
        >
          <thead>
            <tr style={{ backgroundColor: '#0f172a', color: '#ffffff' }}>
              <th style={{ border: '1px solid #0f172a', padding: '8px 10px', textAlign: 'right' }}>
                البند المالي
              </th>
              <th style={{ border: '1px solid #0f172a', padding: '8px 10px', textAlign: 'left' }}>
                القيمة التقديرية
              </th>
            </tr>
          </thead>
          <tbody>
            <tr>
              <td style={{ border: '1px solid #cbd5e1', padding: '8px 10px' }}>
                تكلفة الألواح والهياكل والتركيب
              </td>
              <td style={{ border: '1px solid #cbd5e1', padding: '8px 10px', textAlign: 'left', fontWeight: 600 }}>
                {formatJod(solarArrayCostJod)} دينار
              </td>
            </tr>
            {result.gridConnectionFeeJod > 0 && (
              <tr style={{ backgroundColor: '#f8fafc' }}>
                <td style={{ border: '1px solid #cbd5e1', padding: '8px 10px' }}>
                  رسوم المعاملات والعداد ثنائي الاتجاه ({result.utility.shortName})
                </td>
                <td style={{ border: '1px solid #cbd5e1', padding: '8px 10px', textAlign: 'left', fontWeight: 600 }}>
                  {formatJod(result.gridConnectionFeeJod)} دينار
                </td>
              </tr>
            )}
            {result.threePhaseUpgradeCostJod > 0 && (
              <tr style={{ backgroundColor: '#f8fafc' }}>
                <td style={{ border: '1px solid #cbd5e1', padding: '8px 10px' }}>
                  ترقية اشتراك 3 فاز (رسوم تقديرية لشركة التوزيع وقد تختلف حسب حالة العداد الحالي والموقع)
                </td>
                <td style={{ border: '1px solid #cbd5e1', padding: '8px 10px', textAlign: 'left', fontWeight: 600 }}>
                  {formatJod(result.threePhaseUpgradeCostJod)} دينار
                </td>
              </tr>
            )}
            {hasBatteries && (
              <>
                <tr style={{ backgroundColor: '#f8fafc' }}>
                  <td style={{ border: '1px solid #cbd5e1', padding: '8px 10px' }}>
                    {result.systemArchitecture === 'off_grid' ? 'فرق تكلفة عاكس Off-Grid' : 'فرق تكلفة الإنفيرتر الهجين'}
                  </td>
                  <td style={{ border: '1px solid #cbd5e1', padding: '8px 10px', textAlign: 'left', fontWeight: 600 }}>
                    {formatJod(result.hybridInverterExtraCostJod)} دينار
                  </td>
                </tr>
                <tr>
                  <td style={{ border: '1px solid #cbd5e1', padding: '8px 10px' }}>
                    بطاريات الليثيوم ({result.batteryKwh} kWh)
                  </td>
                  <td style={{ border: '1px solid #cbd5e1', padding: '8px 10px', textAlign: 'left', fontWeight: 600 }}>
                    {formatJod(result.batteryCostJod)} دينار
                  </td>
                </tr>
              </>
            )}
            <tr style={{ backgroundColor: '#fef3c7', fontWeight: 800, color: '#0f172a' }}>
              <td style={{ border: '1px solid #cbd5e1', padding: '9px 10px' }}>
                إجمالي الاستثمار الأولي (CAPEX)
              </td>
              <td style={{ border: '1px solid #cbd5e1', padding: '9px 10px', textAlign: 'left', fontSize: '13px' }}>
                {formatJod(result.estimatedCostAvgJod)} دينار أردني
              </td>
            </tr>
            <tr>
              <td style={{ border: '1px solid #cbd5e1', padding: '8px 10px' }}>
                التوفير السنوي المتوقع (السنة الأولى)
              </td>
              <td style={{ border: '1px solid #cbd5e1', padding: '8px 10px', textAlign: 'left', color: '#047857', fontWeight: 700 }}>
                {formatJod(result.annualSavingsJod)} دينار / سنة
              </td>
            </tr>
            <tr style={{ backgroundColor: '#f8fafc' }}>
              <td style={{ border: '1px solid #cbd5e1', padding: '8px 10px' }}>
                فترة الاسترداد (البسيطة / المخصومة)
              </td>
              <td style={{ border: '1px solid #cbd5e1', padding: '8px 10px', textAlign: 'left', fontWeight: 700 }}>
                {result.paybackYears !== null
                  ? `${formatNumber(result.paybackYears, 1)} سنة${
                      result.discountedPaybackYears !== null
                        ? ` (مخصومة ${formatNumber(result.discountedPaybackYears, 1)} سنة)`
                        : ''
                    }`
                  : 'تتجاوز 25 سنة'}
              </td>
            </tr>
            <tr>
              <td style={{ border: '1px solid #cbd5e1', padding: '8px 10px' }}>
                صافي القيمة الحالية (NPV) والعائد الداخلي (IRR) والتكلفة المستوية (LCOE)
              </td>
              <td style={{ border: '1px solid #cbd5e1', padding: '8px 10px', textAlign: 'left', fontWeight: 700 }}>
                NPV {formatJod(result.npv25YearsJod)} د.أ · IRR{' '}
                {result.irrPercent !== null ? `${formatNumber(result.irrPercent, 1)}%` : 'غير متاح'} · LCOE{' '}
                {result.lcoeFilsPerKwh} فلس/kWh
              </td>
            </tr>
            <tr>
              <td style={{ border: '1px solid #cbd5e1', padding: '8px 10px' }}>
                صافي الربح التراكمي خلال 25 سنة
              </td>
              <td style={{ border: '1px solid #cbd5e1', padding: '8px 10px', textAlign: 'left', color: result.twentyFiveYearNetProfitJod >= 0 ? '#047857' : '#b45309', fontWeight: 700 }}>
                {result.twentyFiveYearNetProfitJod >= 0 ? '+' : ''}
                {formatJod(result.twentyFiveYearNetProfitJod)} دينار ({formatJod(result.roi25YearsPercentage)}% ROI)
              </td>
            </tr>
          </tbody>
        </table>
      </div>

      {/* 4. ملخص التدفقات النقدية لـ 25 سنة */}
      <div style={{ breakInside: 'avoid' }}>
        <h2
          style={{
            fontSize: '14px',
            fontWeight: 800,
            color: '#0f172a',
            backgroundColor: '#f1f5f9',
            padding: '7px 12px',
            borderRadius: '6px',
            marginBottom: '10px',
          }}
        >
          ثالثاً: ملخص الأداء والتدفق النقدي التراكمي (25 سنة)
        </h2>

        {/* Dynamic Break-even Summary Banner */}
        <div
          style={{
            backgroundColor: breakEvenRow ? '#ecfdf5' : '#fffbeb',
            border: breakEvenRow ? '1px solid #a7f3d0' : '1px solid #fde68a',
            borderRadius: '8px',
            padding: '10px 12px',
            marginBottom: '10px',
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            gap: '12px',
            fontSize: '12px',
          }}
        >
          <div>
            <div style={{ fontWeight: 800, color: breakEvenRow ? '#065f46' : '#92400e' }}>
              {breakEvenRow
                ? `نقطة التعادل واسترداد الاستثمار: السنة ${breakEvenYear} · Break-even reached in Year ${breakEvenYear}`
                : 'فترة الاسترداد تتجاوز 25 سنة للوضع المختار'}
            </div>
            <div style={{ fontSize: '11px', color: breakEvenRow ? '#047857' : '#b45309', marginTop: '2px' }}>
              {breakEvenRow
                ? `يتحول صافي التدفق التراكمي إلى قيمة موجبة في السنة ${breakEvenYear} بتوفير تراكمي ${formatJod(breakEvenRow.cumulativeSavingsJod)} د.أ مقابل تكلفة نظام ${formatJod(result.estimatedCostAvgJod)} د.أ`
                : `التكلفة الأولية (${formatJod(result.estimatedCostAvgJod)} د.أ) أعلى من صافي التوفير التراكمي خلال 25 سنة.`}
            </div>
          </div>
          <div style={{ textAlign: 'left', fontWeight: 800, color: breakEvenRow ? '#065f46' : '#92400e', whiteSpace: 'nowrap' }}>
            {result.paybackYears !== null
              ? `${formatNumber(result.paybackYears, 1)} سنوات استرداد`
              : 'أكثر من 25 سنة'}
          </div>
        </div>

        <table
          style={{
            width: '100%',
            fontSize: '12px',
            borderCollapse: 'collapse',
            border: '1px solid #cbd5e1',
            textAlign: 'center',
          }}
        >
          <thead>
            <tr style={{ backgroundColor: '#e2e8f0', color: '#0f172a' }}>
              <th style={{ border: '1px solid #cbd5e1', padding: '8px' }}>السنة</th>
              <th style={{ border: '1px solid #cbd5e1', padding: '8px' }}>كفاءة الألواح</th>
              <th style={{ border: '1px solid #cbd5e1', padding: '8px' }}>الإنتاج السنوي (kWh)</th>
              <th style={{ border: '1px solid #cbd5e1', padding: '8px' }}>التوفير السنوي (د.أ)</th>
              <th style={{ border: '1px solid #cbd5e1', padding: '8px' }}>التوفير التراكمي (د.أ)</th>
              <th style={{ border: '1px solid #cbd5e1', padding: '8px' }}>صافي التدفق التراكمي (د.أ)</th>
            </tr>
          </thead>
          <tbody>
            {summaryRows.map((row) => {
              const isBreakEvenRow = breakEvenYear !== null && row.year === breakEvenYear;
              const isBatteryRow =
                hasBatteries && result.batteryReplacementCostJod > 0 && row.year === result.batteryReplacementYear;
              const isInverterRow = row.year === 12;
              const noteParts = [
                isBreakEvenRow ? 'نقطة التعادل' : null,
                isInverterRow && isBatteryRow
                  ? 'استبدال عاكس + بطارية'
                  : isInverterRow
                    ? 'استبدال عاكس'
                    : isBatteryRow
                      ? 'استبدال بطارية'
                      : null,
              ].filter(Boolean);
              return (
                <tr
                  key={row.year}
                  style={{
                    backgroundColor: isBreakEvenRow ? '#fef3c7' : '#ffffff',
                  }}
                >
                  <td
                    style={{
                      border: '1px solid #cbd5e1',
                      padding: '7px 8px',
                      fontWeight: 800,
                      color: isBreakEvenRow ? '#92400e' : '#0f172a',
                    }}
                  >
                    السنة {row.year}
                    {noteParts.length > 0 ? ` (${noteParts.join(' · ')})` : ''}
                  </td>
                  <td style={{ border: '1px solid #cbd5e1', padding: '7px 8px', color: '#475569' }}>
                    {formatNumber(row.panelEfficiencyPct, 1)}%
                  </td>
                  <td style={{ border: '1px solid #cbd5e1', padding: '7px 8px' }}>
                    {formatJod(row.generationKwh)}
                  </td>
                  <td
                    style={{
                      border: '1px solid #cbd5e1',
                      padding: '7px 8px',
                      color: row.annualSavingsJod >= 0 ? '#047857' : '#b45309',
                      fontWeight: 600,
                    }}
                  >
                    {formatJod(row.annualSavingsJod)}
                  </td>
                  <td style={{ border: '1px solid #cbd5e1', padding: '7px 8px', color: '#0f172a', fontWeight: 600 }}>
                    {formatJod(row.cumulativeSavingsJod)}
                  </td>
                  <td
                    style={{
                      border: '1px solid #cbd5e1',
                      padding: '7px 8px',
                      fontWeight: 800,
                      color: row.netPositionJod >= 0 ? '#047857' : '#b45309',
                    }}
                  >
                    {row.netPositionJod >= 0 ? `+${formatJod(row.netPositionJod)}` : formatJod(row.netPositionJod)}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      {/* 4b. المواصفات الفنية المقترحة للتركيب وقائمة الفحص الميداني */}
      <div
        style={{
          marginBottom: '20px',
          border: '1px solid #cbd5e1',
          borderRadius: '10px',
          padding: '14px 16px',
          backgroundColor: '#f8fafc',
          breakInside: 'avoid',
        }}
      >
        <div
          style={{
            fontSize: '14px',
            fontWeight: 800,
            color: '#0f172a',
            marginBottom: '10px',
          }}
        >
          المواصفات الفنية المقترحة للتركيب وقائمة الاستلام الميداني (QA/QC)
        </div>

        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(2, 1fr)',
            gap: '8px',
            fontSize: '11.5px',
            color: '#1e293b',
            marginBottom: '12px',
          }}
        >
          <div style={{ background: '#ffffff', border: '1px solid #e2e8f0', borderRadius: '6px', padding: '8px 10px' }}>
            <div style={{ color: '#64748b', fontSize: '10.5px' }}>كابلات التيار المستمر (DC Cable — H1Z2Z2-K)</div>
            <div style={{ fontWeight: 700, marginTop: '2px' }}>
              H1Z2Z2-K مقاومة للأشعة UV · مقطع {result.electricalDesign.dcCableMm2}mm² (6 مم² كحد أدنى للمسافات الطويلة · فقد {result.electricalDesign.dcVoltageDropPct}% &lt; 1.5%) · AC {result.electricalDesign.acCableMm2}mm²
            </div>
          </div>
          <div style={{ background: '#ffffff', border: '1px solid #e2e8f0', borderRadius: '6px', padding: '8px 10px' }}>
            <div style={{ color: '#64748b', fontSize: '10.5px' }}>هياكل التركيب وأحمال الرياح (كود الأبنية الأردني)</div>
            <div style={{ fontWeight: 700, marginTop: '2px' }}>
              {result.windStructural.steelGrade} / ألمنيوم مؤكسد AL6005-T5 · رياح 120–150 كم/س (تصميمي {result.windStructural.designWindKmh} كم/س) · ثقل {result.windStructural.ballastKgPerLeg} كغم/رجل
            </div>
          </div>
          <div style={{ background: '#ffffff', border: '1px solid #e2e8f0', borderRadius: '6px', padding: '8px 10px' }}>
            <div style={{ color: '#64748b', fontSize: '10.5px' }}>الحماية الكهربائية (SPD &amp; Breakers) والتأريض</div>
            <div style={{ fontWeight: 700, marginTop: '2px' }}>
              SPD Type 2 (DC &amp; AC) · قاطع DC ({result.electricalDesign.dcBreakerAmp}A) · قواطع AC منحنى B/C/D حسب الحمل · تأريض &lt; 5Ω (أو 10Ω حسب {result.utility.shortName})
            </div>
          </div>
          <div style={{ background: '#ffffff', border: '1px solid #e2e8f0', borderRadius: '6px', padding: '8px 10px' }}>
            <div style={{ color: '#64748b', fontSize: '10.5px' }}>شركة التوزيع والعداد</div>
            <div style={{ fontWeight: 700, marginTop: '2px' }}>
              {result.systemArchitecture === 'off_grid'
                ? 'نظام مستقل Off-Grid (معزول)'
                : `${result.utility.shortName} · ${result.isThreePhaseSystem ? 'عداد 3 فاز (3-Phase)' : 'عداد 1 فاز'} (صافي الفوترة)`}
            </div>
          </div>
        </div>

        <div style={{ fontSize: '11px', color: '#334155', lineHeight: 1.75 }}>
          <strong style={{ color: '#0f172a', display: 'block', marginBottom: '4px' }}>
            قائمة التحقق الملزمة للمقاول قبل استلام المشروع:
          </strong>
          <div>□ لوحات حماية DC مزودة بقواطع 2-Pole 1000V DC ({result.electricalDesign.dcBreakerAmp}A) ومانعات صواعق SPD Type 2 (DC &amp; AC) وقواطع تسربي (RCCB) لموافقة {result.utility.shortName}.</div>
          <div>□ كوابل شمسية معتمدة TÜV (PV1-F / H1Z2Z2-K ≥ 6mm²) في مواسير مستقلة (UV-PVC أو EMT) مع فصل DC عن AC وعمل حلقات تنقيط (Drip Loops).</div>
          <div>□ استخدام موصلات Stäubli MC4 الأصلية وكبسها حصراً بأداة الكبس المعيارية (MC4 Crimping Tool) ورفعها أسفل إطار الألواح بعيداً عن مياه الأمطار.</div>
          <div>□ التحقق من التثبيت بمادة الإيبوكسي الكيميائي Hilti HIT-HY 200 وعزل بولي يوريثان (Sikalastic) ومنع استخدام السيليكون العادي.</div>
          <div>□ ترك تهوية 15–20 سم خلف الألواح، فحص مقاومة التأريض (&lt; 5Ω) والعزل (&gt; 1 MΩ)، ومراعاة بنوك المكثفات (Power Factor) للأحمال الحثية العالية.</div>
          {hasBatteries && (
            <div>□ نظام تخزين/هجين: تفعيل ربط المحايد بالأرضي (N-PE Bonding)، مفتاح Bypass (I-0-II)، وكابل BMS مع ضبط DoD {result.batteryLifecycle.dodPct}% (Cutoff {100 - result.batteryLifecycle.dodPct}%).</div>
          )}
        </div>
      </div>

      {/* 4c. جدول الصيانة الدورية الموصى به لمحافظة الموقع */}
      <div style={{ breakInside: 'avoid' }}>
        <h2
          style={{
            fontSize: '14px',
            fontWeight: 800,
            color: '#0f172a',
            backgroundColor: '#f1f5f9',
            padding: '7px 12px',
            borderRadius: '6px',
            marginBottom: '8px',
          }}
        >
          رابعاً: برنامج الصيانة الدورية الموصى به ({maintenancePlan.profile.governorateNameAr} · {maintenancePlan.profile.zoneTitleAr})
        </h2>
        <table
          style={{
            width: '100%',
            fontSize: '11.5px',
            borderCollapse: 'collapse',
            border: '1px solid #cbd5e1',
          }}
        >
          <thead>
            <tr style={{ backgroundColor: '#e2e8f0', color: '#0f172a' }}>
              <th style={{ border: '1px solid #cbd5e1', padding: '7px 8px', textAlign: 'right' }}>بند الصيانة</th>
              <th style={{ border: '1px solid #cbd5e1', padding: '7px 8px', textAlign: 'right' }}>التكرار الموصى به</th>
              <th style={{ border: '1px solid #cbd5e1', padding: '7px 8px', textAlign: 'right' }}>الأشهر والتوقيت</th>
            </tr>
          </thead>
          <tbody>
            {maintenancePlan.tasks.slice(0, 5).map((task, idx) => (
              <tr key={task.id} style={{ backgroundColor: idx % 2 === 1 ? '#f8fafc' : '#ffffff' }}>
                <td style={{ border: '1px solid #cbd5e1', padding: '7px 8px', fontWeight: 700, color: '#0f172a' }}>
                  {task.titleAr}
                </td>
                <td style={{ border: '1px solid #cbd5e1', padding: '7px 8px', color: '#334155' }}>
                  {task.frequencyAr}
                </td>
                <td style={{ border: '1px solid #cbd5e1', padding: '7px 8px', color: '#475569' }}>
                  {task.recommendedMonthsAr} ({task.bestTimeWindowAr})
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        <div style={{ fontSize: '10.5px', color: '#475569', marginTop: '6px' }}>
          الالتزام بهذا الجدول يحمي نحو {maintenancePlan.protectedYieldPct}% من الإنتاج السنوي (~{formatJod(maintenancePlan.protectedKwhPerYear)} kWh / {formatJod(maintenancePlan.protectedJodPerYear)} د.أ سنوياً).
        </div>
      </div>

      {/* 4.5 ملحق تحليل الظلال ثلاثي الأبعاد والفواقد الفصلية */}
      <ShadingAnalysisReportSection
        mode="compact_inline"
        governorateNameAr={resolvedGovLabel}
        systemSizeKwp={result.systemSizeKwp}
        annualGenerationKwh={result.annualGenerationKwh}
        effectiveTariffJod={result.effectiveTariffJodPerKwh}
        config={shadingData.config}
        snapshot={shadingData.snapshot}
        season={shadingData.season}
        solarHour={shadingData.solarHour}
      />

      {/* 5. تذييل هندسي وختم المنصة الرسمي */}
      <div
        style={{
          paddingTop: '12px',
          borderTop: '1px solid #cbd5e1',
          fontSize: '11px',
          color: '#64748b',
          lineHeight: 1.7,
          breakInside: 'avoid',
        }}
      >
        {/* المتطلبات التنظيمية والفنية (NEPCO Grid Code) وتحذير التظليل */}
        <div
          style={{
            backgroundColor: '#f8fafc',
            border: '1px solid #cbd5e1',
            borderRadius: '8px',
            padding: '10px 12px',
            marginBottom: '10px',
            fontSize: '10.5px',
            color: '#1e293b',
            lineHeight: 1.65,
          }}
        >
          <div style={{ fontWeight: 800, color: '#0f172a', marginBottom: '4px' }}>
            المتطلبات التنظيمية والفنية (NEPCO Grid Code &amp; EMRC):
          </div>
          <div>• يجب أن يكون العاكس المقترح مدرجاً في قائمة العواكس المعتمدة حديثاً من شركة الكهرباء الوطنية (NEPCO Approved Inverters List).</div>
          <div>• إلزامية حماية الفصل التلقائي من الجزر (Anti-Islanding) عند انقطاع الشبكة العامة.</div>
          {result.systemSizeKwp >= 30 && (
            <div>• للمشاريع التجارية والصناعية (&gt; 30 كيلوواط): يلزم النظام توفير قدرة على التحكم بمعامل القدرة (Power Factor / Reactive Power) ضمن النطاق المسموح به من هيئة تنظيم قطاع الطاقة والمعادن (EMRC/ERC).</div>
          )}
          <div>• مقاومة التأريض ≤ 5 أوم (أو 10 أوم حسب مواصفات {result.utility.shortName}) · تخضع أنظمة صافي الفوترة/القياس لرسوم استخدام الشبكة ومدة صلاحية الرصيد المرحّل وفق أحدث تعليمات EMRC.</div>
          <div style={{ marginTop: '4px', color: '#92400e', fontWeight: 700 }}>
            تحذير التظليل الجزئي: هذا الحساب يفترض غياب التظليل. وجود خزانات مياه، جدران مجاورة، أو أشجار يقلل الإنتاج بنسب غير خطية تتطلب تحليلاً بظلال ثلاثي الأبعاد (3D Shading Analysis).
          </div>
        </div>

        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: '12px',
            backgroundColor: '#f8fafc',
            border: '1px solid #e2e8f0',
            borderRadius: '8px',
            padding: '10px 12px',
            marginBottom: '10px',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
            <img
              src={BRAND_LOGO_SRC}
              alt="شعار منصة شمسنا الأردن"
              width={44}
              height={44}
              decoding="async"
              style={{
                width: '44px',
                height: '44px',
                objectFit: 'contain',
                padding: '2px',
                borderRadius: '8px',
                border: '1px solid #f59e0b',
                backgroundColor: '#ffffff',
                flexShrink: 0,
              }}
            />
            <div>
              <div style={{ fontWeight: 800, color: '#0f172a', fontSize: '11.5px' }}>
                تقرير تقديري أولي صادر عبر منصة «شمسنا الأردن»
              </div>
              <div style={{ color: '#475569', fontSize: '10.5px' }}>
                إعداد وإشراف: م. مؤمنة أحمد العليمات · بكالوريوس هندسة صناعية · ماجستير هندسة طاقة متجددة · نقابة المهندسين الأردنيين
              </div>
            </div>
          </div>
          <div style={{ fontWeight: 700, color: '#065f46', fontSize: '10.5px', whiteSpace: 'nowrap' }}>
            PVGIS 5.3 · IEC 61724
          </div>
        </div>
        <div
          style={{
            backgroundColor: '#fffbeb',
            border: '1px solid #f59e0b',
            borderRadius: '8px',
            padding: '10px 12px',
            color: '#451a03',
            fontSize: '10.5px',
            lineHeight: 1.7,
          }}
        >
          <strong style={{ color: '#0f172a', display: 'block', marginBottom: '2px' }}>
            إخلاء مسؤولية هندسي:
          </strong>
          هذا التقرير هو دراسة جدوى أولية وتقديرية لأغراض الاستشارة والتوجيه فقط، بناءً على مدخلات المستخدم والبيانات المناخية العامة. لا يغني هذا التقرير عن الدراسة الهندسية التنفيذية المختومة من مهندس مختص، ولا يعتبر وثيقة تنفيذية أو عقداً. يجب التحقق ميدانياً من: قدرة تحمل السقف الإنشائية، خلو الموقع من التظليل، ومطابقة جميع المعدات المختارة مع أحدث القوائم المعتمدة من هيئة تنظيم قطاع الطاقة والمعادن (EMRC/ERC) وشركة الكهرباء الوطنية (NEPCO). منصة شمسنا الأردن لا تتحمل أي مسؤولية قانونية أو فنية عن قرارات الشراء أو التنفيذ المبنية على هذه التقديرات الأولية.
        </div>
        <div style={{ marginTop: '6px', color: '#475569', fontSize: '10px' }}>
          الافتراضات المستخدمة: {result.marketPriceIndex.labelAr} ({result.marketPriceIndex.indexCode}) · PR = {Math.round(result.performanceRatio * 100)}% (فقد حرارة صيف {result.thermalPrBreakdown.cellSummerMaxTempC}°C بنحو {result.thermalPrBreakdown.summerPeakThermalLossPct}%) · تدهور 0.5%/سنة · استبدال عاكس سنة 12 ({result.marketPriceIndex.year12InverterReservePerKwJod} د.أ/kW){hasBatteries ? ` + بطارية سنة ${result.batteryReplacementYear}` : ''} · التواصل: +962 77 079 5947 · moamenah1995@gmail.com.
        </div>
      </div>
    </div>
  );

  return (
    <div dir="rtl" className="bg-white border border-slate-200 rounded-2xl p-5 sm:p-6 space-y-4">
      {/* Status & Action Header */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-start gap-3">
          <BrandLogo
            variant="seal"
            sizeClass="w-10 h-10"
            alt="شعار شمسنا الأردن"
          />
          <div>
            <h4 className="font-display font-extrabold text-slate-900 text-sm sm:text-base">
              التقرير الهندسي والمالي المفصل (A4 PDF)
            </h4>
            <p className="text-xs text-slate-500 mt-0.5">
              {isUnlocked
                ? 'التقرير متاح مجاناً 100% وجاهز للتحميل والطباعة بمقاس A4 بدون أي رسوم'
                : 'متاح مجاناً بالكامل بصيغة A4 PDF'}
            </p>
          </div>
        </div>

          <div className="flex flex-wrap items-center gap-2">
          <div className="flex items-center gap-1.5 bg-slate-50 border border-slate-200 rounded-xl px-2.5 py-1.5">
            <User className="w-3.5 h-3.5 text-slate-500 shrink-0" aria-hidden="true" />
            <label htmlFor="pdf-client-name" className="sr-only">
              اسم العميل في التقرير
            </label>
            <input
              id="pdf-client-name"
              type="text"
              value={customClientName}
              onChange={(e) => setCustomClientName(e.target.value)}
              placeholder="اسم العميل (اختياري)..."
              className="w-36 sm:w-44 bg-transparent text-xs font-semibold text-slate-900 placeholder:text-slate-400 focus:outline-none"
            />
          </div>

          <button
            type="button"
            onClick={() => setShowPreview((prev) => !prev)}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-xl transition-colors cursor-pointer whitespace-nowrap"
          >
            {showPreview ? (
              <>
                <EyeOff className="w-3.5 h-3.5" aria-hidden="true" />
                <span>إخفاء المعاينة</span>
              </>
            ) : (
              <>
                <Eye className="w-3.5 h-3.5" aria-hidden="true" />
                <span>معاينة التقرير A4</span>
              </>
            )}
          </button>

          <button
            type="button"
            onClick={() => void handleDownloadPdf()}
            disabled={isGenerating}
            className="inline-flex items-center gap-2 px-4 py-2.5 text-xs sm:text-sm font-bold text-white bg-emerald-600 hover:bg-emerald-700 disabled:opacity-60 rounded-xl transition-colors cursor-pointer whitespace-nowrap"
          >
            {isGenerating ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />
                <span>جاري التجهيز...</span>
              </>
            ) : (
              <>
                <Download className="w-4 h-4" aria-hidden="true" />
                <span>تحميل التقرير الهندسي والمالي المفصل (PDF) - مجاني بالكامل</span>
              </>
            )}
          </button>
        </div>
      </div>

      {/* Report Preview: Always crisp and 100% free */}
      {showPreview ? (
        <div className="relative overflow-x-auto border border-slate-200 rounded-xl bg-slate-100 p-4">
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2 text-xs text-emerald-900 bg-emerald-50 border border-emerald-200 rounded-lg px-3 py-2">
            <span className="inline-flex items-center gap-1.5 font-semibold">
              <CheckCircle2 className="w-4 h-4 text-emerald-700 shrink-0" aria-hidden="true" />
              <span>
                هذه الأداة الهندسية مقدمة مجاناً 100% لتعزيز الشفافية في قطاع الطاقة الشمسية الأردني. لا توجد رسوم خفية، ولا يتم بيع بياناتك.
              </span>
            </span>
          </div>

          {renderA4Sheet()}
        </div>
      ) : (
        <div
          aria-hidden="true"
          style={{
            position: 'fixed',
            top: 0,
            left: '-14000px',
            pointerEvents: 'none',
            zIndex: -1,
          }}
        >
          {renderA4Sheet()}
        </div>
      )}
    </div>
  );
};

export default SolarPdfReport;

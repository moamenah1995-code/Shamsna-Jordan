import React, { useRef, useState } from 'react';
import {
  CheckCircle2,
  Download,
  Eye,
  EyeOff,
  FileText,
  Loader2,
  Lock,
} from 'lucide-react';
import {
  CalculatorInput,
  FullSolarFeasibilityResult,
  formatJod,
  formatNumber,
} from '../utils/calculatorEngine';
import { generateSolarMaintenancePlan } from '../utils/maintenanceSchedule';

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
  isUnlocked = false,
  onRequestUnlock,
}) => {
  const reportRef = useRef<HTMLDivElement>(null);
  const [isGenerating, setIsGenerating] = useState(false);
  const [showPreview, setShowPreview] = useState(true);

  const resolvedGovLabel = governorateLabel || result.governorate.nameAr;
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
      Math.max(1, breakEvenYear - 1),
      breakEvenYear,
      5,
      10,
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

  const handleDownloadPdf = async () => {
    if (!isUnlocked) {
      onRequestUnlock?.();
      return;
    }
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
        <div
          style={{
            textAlign: 'left',
            fontSize: '11px',
            color: '#475569',
            lineHeight: 1.7,
          }}
        >
          <div>تاريخ الإصدار: {todayDate}</div>
          <div>المحافظة: {resolvedGovLabel}</div>
          <div>أُعدّ لـ: {clientName}</div>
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
                معامل الأداء والظلال والإشعاع
              </td>
              <td style={{ border: '1px solid #cbd5e1', padding: '8px 10px' }}>
                Performance Ratio (PR) = {Math.round(result.performanceRatio * 100)}% ({result.performanceRatio} · قياسي 75%–85%) · ظلال {result.shadingLossPct}% · مصدر الإشعاع: PVGIS 5.3 / Global Solar Atlas
              </td>
            </tr>
            {hasBatteries && (
              <>
                <tr style={{ backgroundColor: '#fffbeb' }}>
                  <td style={{ border: '1px solid #cbd5e1', padding: '8px 10px', fontWeight: 700, color: '#78350f' }}>
                    سعة التخزين الفعلية (LiFePO4)
                  </td>
                  <td style={{ border: '1px solid #cbd5e1', padding: '8px 10px', fontWeight: 600, color: '#92400e' }}>
                    {result.batteryUsableKwh} kWh صافي (بعمق تفريغ 90% وكفاءة 95%)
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
                  ترقية وتجهيز اشتراك 3 فاز (3-Phase) تقديري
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
                فترة استرداد رأس المال
              </td>
              <td style={{ border: '1px solid #cbd5e1', padding: '8px 10px', textAlign: 'left', fontWeight: 700 }}>
                {formatNumber(result.paybackYears, 1)} سنوات
              </td>
            </tr>
            <tr>
              <td style={{ border: '1px solid #cbd5e1', padding: '8px 10px' }}>
                صافي الربح التراكمي خلال 25 سنة
              </td>
              <td style={{ border: '1px solid #cbd5e1', padding: '8px 10px', textAlign: 'left', color: '#047857', fontWeight: 700 }}>
                +{formatJod(result.twentyFiveYearNetProfitJod)} دينار ({formatJod(result.roi25YearsPercentage)}% ROI)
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
            {formatNumber(result.paybackYears, 1)} سنوات استرداد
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
              const isBreakEvenRow = row.year === breakEvenYear;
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
                    {isBreakEvenRow ? ' (نقطة التعادل)' : ''}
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
            <div style={{ color: '#64748b', fontSize: '10.5px' }}>مقطع كابل الـ DC (EN 50618 XLPO)</div>
            <div style={{ fontWeight: 700, marginTop: '2px' }}>
              {result.systemSizeKwp <= 6 ? '4 مم² نحاس مقصدر' : '6 مم² نحاس مقصدر'} (فقد جهد &lt; 1.5%)
            </div>
          </div>
          <div style={{ background: '#ffffff', border: '1px solid #e2e8f0', borderRadius: '6px', padding: '8px 10px' }}>
            <div style={{ color: '#64748b', fontSize: '10.5px' }}>درجة البراغي والمرابط المعدنية</div>
            <div style={{ fontWeight: 700, marginTop: '2px' }}>
              {result.governorate.isCoastalMarine || result.governorate.id === 'aqaba'
                ? 'SS 316 Marine Grade (إلزامي لبيئة العقبة الرطبة)'
                : 'SS 304 Stainless Steel + هيكل HDG ≥ 85µm'}
            </div>
          </div>
          <div style={{ background: '#ffffff', border: '1px solid #e2e8f0', borderRadius: '6px', padding: '8px 10px' }}>
            <div style={{ color: '#64748b', fontSize: '10.5px' }}>عزم الشد والتأريض المطلوب</div>
            <div style={{ fontWeight: 700, marginTop: '2px' }}>
              25–30 N·m (M10) · 14–16 N·m (M8) · أرضي &lt; 5 Ω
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
            قائمة التحقق للعميل قبل استلام المشروع:
          </strong>
          <div>□ فصل مسارات كابلات DC عن AC في مواسير مستقلة (UV-PVC أو EMT) مع عمل حلقات تنقيط (Drip Loops).</div>
          <div>□ رفع موصلات Stäubli MC4 الأصلية وتثبيتها أسفل إطار الألواح بعيداً عن مياه الأمطار.</div>
          <div>□ التحقق من العزل المائي (بولي يوريثان Sikalastic / إيبوكسي Hilti) ومنع استخدام السيليكون العادي.</div>
          <div>□ ترك تهوية 15–20 سم خلف الألواح، وفحص مقاومة التأريض (&lt; 5Ω) وفحص العزل (&gt; 1 MΩ).</div>
          {hasBatteries && (
            <div>□ نظام تخزين/هجين: التحقق من تفعيل ربط المحايد بالأرضي (N-PE Bonding)، مفتاح Bypass (I-0-II)، وكابل BMS مع ضبط Cutoff 20%.</div>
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

      {/* 5. تذييل هندسي */}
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
        <strong style={{ color: '#0f172a' }}>إخلاء المسؤولية الهندسية:</strong> تمثل هذه الدراسة تقديرات هندسية عالية الدقة وليست قيماً نهائية، اعتماداً على مصدر بيانات الإشعاع (PVGIS 5.3 / Global Solar Atlas)، ومعامل أداء فعلي (PR = {Math.round(result.performanceRatio * 100)}% ضمن النطاق القياسي 75%–85%)، وتدهور سنوي (0.5%)، وصيانة سنوية (12 د.أ/kWp)، واستبدال العاكس في السنة 12 (95 د.أ/kW{hasBatteries ? ' + البطاريات 140 د.أ/kWh' : ''})، ونظام {result.systemArchitecture === 'off_grid' ? 'مستقل Off-Grid' : result.billingScheme === 'net_billing' ? 'صافي الفوترة' : 'صافي القياس'} لدى EMRC؛ بإشراف المهندس: م. مؤمنه العليمات (بكالوريوس هندسة صناعية · ماجستير هندسة طاقة متجددة · هاتف: 0770795947)، ويحتاج التصميم النهائي إلى كشف ميداني للسطح ولوحة الكهرباء.
      </div>
    </div>
  );

  return (
    <div dir="rtl" className="bg-white border border-slate-200 rounded-2xl p-5 sm:p-6 space-y-4">
      {/* Status & Action Header */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-start gap-3">
          <div className="w-9 h-9 rounded-xl bg-slate-100 text-slate-900 flex items-center justify-center shrink-0">
            <FileText className="w-4 h-4 text-amber-600" aria-hidden="true" />
          </div>
          <div>
            <h4 className="font-display font-extrabold text-slate-900 text-sm sm:text-base">
              التقرير الهندسي والمالي المفصل (A4 PDF)
            </h4>
            <p className="text-xs text-slate-500 mt-0.5">
              {isUnlocked
                ? 'التقرير مفعّل وجاهز للتحميل والطباعة بمقاس A4'
                : 'يتضمن المواصفات الفنية، تحليل البطاريات، وجدول التدفقات النقدية لـ 25 سنة'}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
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

          {isUnlocked ? (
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
                  <span>تحميل التقرير الهندسي PDF</span>
                </>
              )}
            </button>
          ) : (
            <button
              type="button"
              onClick={onRequestUnlock}
              className="inline-flex items-center gap-2 px-4 py-2.5 text-xs sm:text-sm font-extrabold text-slate-950 bg-amber-400 hover:bg-amber-500 rounded-xl transition-colors cursor-pointer whitespace-nowrap"
            >
              <Lock className="w-4 h-4" aria-hidden="true" />
              <span>تفعيل وتحميل التقرير (CliQ)</span>
            </button>
          )}
        </div>
      </div>

      {/* Report Preview: Crisp when unlocked, frosted conversion gate before payment */}
      {showPreview ? (
        <div
          className={`relative overflow-x-auto border border-slate-200 rounded-xl bg-slate-100 p-4 ${
            !isUnlocked ? 'max-h-[380px] overflow-y-hidden' : ''
          }`}
        >
          {!isUnlocked && (
            <div className="absolute inset-0 z-10 bg-white/60 backdrop-blur-[3px] flex flex-col items-center justify-center p-6 text-center">
              <div className="bg-slate-900 text-white p-6 rounded-2xl shadow-xl max-w-sm space-y-3 border border-slate-800">
                <div className="inline-flex items-center gap-1.5 text-amber-400 font-display font-extrabold text-base">
                  <Lock className="w-4 h-4" aria-hidden="true" />
                  <span>معاينة التقرير الهندسي المفصل</span>
                </div>
                <p className="text-xs text-slate-200 leading-relaxed">
                  أدخل رمز التفعيل المستلم بعد التحويل عبر CliQ أو اطلب تفعيل النسخة الكاملة بصيغة PDF القابلة للطباعة.
                </p>
                <button
                  type="button"
                  onClick={onRequestUnlock}
                  className="w-full bg-amber-400 hover:bg-amber-500 text-slate-950 font-extrabold text-xs py-2.5 px-4 rounded-xl transition-colors cursor-pointer"
                >
                  إدخال رمز التفعيل / الدفع عبر CliQ
                </button>
              </div>
            </div>
          )}

          {isUnlocked && (
            <div className="mb-3 flex items-center justify-between text-xs text-emerald-800 bg-emerald-50 border border-emerald-200 rounded-lg px-3 py-2">
              <span className="inline-flex items-center gap-1.5 font-semibold">
                <CheckCircle2 className="w-4 h-4 text-emerald-700" aria-hidden="true" />
                <span>النسخة الكاملة مفعّلة — يمكنك المعاينة أو التحميل المباشر بصيغة A4 PDF</span>
              </span>
            </div>
          )}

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

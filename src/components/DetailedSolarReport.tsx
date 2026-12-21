import React, { useEffect, useRef, useState } from 'react';
import {
  MANDATORY_ENGINEERING_DISCLAIMER_AR,
  SHADING_3D_WARNING_AR,
} from '../constants/engineeringDisclaimer';
import { toJpeg } from 'html-to-image';
import { jsPDF } from 'jspdf';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  ResponsiveContainer,
  XAxis,
  YAxis,
} from 'recharts';
import {
  ArrowRight,
  CheckCircle2,
  Compass,
  Download,
  FileCheck2,
  Leaf,
  Loader2,
  Printer,
  ShieldCheck,
} from 'lucide-react';
import { BrandLogo } from './BrandLogo';
import { SiteWatermark } from './SiteWatermark';
import {
  MountingType,
  SECTOR_OPTIONS,
  SectorType,
} from '../data/jordanSolarData';
import {
  FullSolarFeasibilityResult,
  formatJod,
  formatNumber,
  getMonthlyProductionSimulation,
  getTariffBracketBreakdown,
} from '../utils/calculatorEngine';
import type { ShadingSimulationUserState } from '../utils/solarShadingSimulation';
import { buildShadingReportData } from '../utils/shadingReportExport';
import { ShadingAnalysisReportSection } from './ShadingAnalysisReportSection';

export interface ReportPersonalization {
  customerName: string;
  neighborhood: string;
  phone: string;
  accessMode: 'free' | 'code' | 'demo' | 'cliq';
  referenceCode: string;
  accessCode?: string;
  orderId?: string;
}

interface DetailedSolarReportProps {
  isOpen: boolean;
  onClose: () => void;
  result: FullSolarFeasibilityResult;
  sector: SectorType;
  mountingType: MountingType;
  personalization: ReportPersonalization;
  shadingSimConfig?: ShadingSimulationUserState;
}

export const DetailedSolarReport: React.FC<DetailedSolarReportProps> = ({
  isOpen,
  onClose,
  result,
  sector,
  mountingType,
  personalization,
  shadingSimConfig,
}) => {
  const [isExportingPdf, setIsExportingPdf] = useState(false);
  const [pdfProgress, setPdfProgress] = useState(0);
  const [pdfError, setPdfError] = useState('');
  const captureStageRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !isExportingPdf) onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen, isExportingPdf, onClose]);

  if (!isOpen) return null;

  const sectorInfo =
    SECTOR_OPTIONS.find((s) => s.id === sector) ?? SECTOR_OPTIONS[0];
  const tariffBreakdown = getTariffBracketBreakdown(result.monthlyKwh, sector);
  const monthlySimulation = getMonthlyProductionSimulation(
    result.systemSizeKwp,
    result.governorate.psh,
    result.monthlyKwh,
    result.performanceRatio,
    result.governorate.id
  );

  const shadingData = buildShadingReportData({
    latitudeDeg: result.governorate.lat,
    optimalTiltDeg: result.governorate.optimalTiltDeg,
    mountingType,
    requiredAreaM2: result.requiredAreaM2,
    panelCount: result.panelCount,
    panelWattage: result.panelWattage,
    azimuthDeg: result.azimuthDeg,
    tiltDeg: result.tiltDeg,
    shadingSimConfig,
  });

  const todayFormatted = new Intl.DateTimeFormat('ar-JO', {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  }).format(new Date());

  const customerLabel = personalization.customerName.trim() || 'عميل منصة شمسنا الأردن';
  const locationLabel = personalization.neighborhood.trim()
    ? `${personalization.neighborhood.trim()} — محافظة ${result.governorate.nameAr}`
    : result.siteLocation?.addressAr
      ? `${result.siteLocation.addressAr} (${result.governorate.nameAr})`
      : `محافظة ${result.governorate.nameAr} (${result.governorate.regionAr})`;

  const architectureLabel =
    result.systemArchitecture === 'off_grid'
      ? `نظام مستقل عن الشبكة Off-Grid + بطاريات ${result.batteryKwh} kWh`
      : result.systemArchitecture === 'hybrid'
        ? `نظام هجين + بطاريات ${result.batteryKwh} kWh`
        : 'نظام متصل بالشبكة (On-Grid)';

  const billingLabel =
    result.systemArchitecture === 'off_grid'
      ? 'تغذية ذاتية مستقلة 100%'
      : result.billingScheme === 'net_billing'
        ? `صافي الفوترة (${result.selfConsumptionRatioPct}% نهاري)`
        : 'صافي القياس (1:1)';

  const gridPhaseLabel =
    result.gridLimitStatus === 'three_phase_required'
      ? 'يتطلب عداد 3 فاز (3-Phase)'
      : result.gridLimitStatus === 'single_phase_borderline'
        ? `عاكس 5 kW (1 فاز · DC/AC ${result.dcAcRatio})`
        : 'متوافق مع عداد 1 فاز';

  // Automated Engineering Feasibility Verdict
  const getFeasibilityVerdict = () => {
    const pbText =
      result.paybackYears !== null
        ? `${formatNumber(result.paybackYears, 1)} سنة`
        : 'أكثر من 25 سنة';
    const irrText =
      result.irrPercent !== null
        ? `${formatNumber(result.irrPercent, 1)}%`
        : 'أقل من 0%';
    if (result.paybackYears !== null && result.paybackYears <= 3.8) {
      return {
        rating: 'جدوى اقتصادية واستثمارية استثنائية',
        summary: `نظراً لوقوع استهلاكك ضمن شرائح التعرفة المرتفعة (${sectorInfo.labelAr}) وارتفاع الإشعاع الشمسي في ${result.governorate.nameAr} (${result.governorate.psh} ساعة ذروة يومية)، فإن ${architectureLabel} بقدرة ${formatNumber(result.systemSizeKwp, 1)} كيلوواط يسترد تكلفته خلال ${pbText} فقط وفق ${billingLabel}، بمعدل عائد داخلي (IRR) يبلغ ${irrText}.`,
      };
    }
    if (result.paybackYears !== null && result.paybackYears <= 6.2) {
      return {
        rating: 'جدوى اقتصادية قوية ومستدامة',
        summary: `تُظهر الحسابات الهندسية أن تركيب ${architectureLabel} بقدرة ${formatNumber(result.systemSizeKwp, 1)} كيلوواط في ${result.governorate.nameAr} يقلص فاتورة الكهرباء الشهرية بنحو ${Math.round(((result.monthlyBillJod - result.postSolarMonthlyBillJod) / Math.max(1, result.monthlyBillJod)) * 100)}%، مع استرداد رأس المال خلال ${pbText} وصافي ربح تراكمي يتجاوز ${formatJod(result.twentyFiveYearNetProfitJod)} دينار خلال 25 عاماً.`,
      };
    }
    return {
      rating:
        result.paybackYears === null
          ? 'فترة استرداد طويلة (> 25 سنة) في الوضع الحالي'
          : 'جدوى مستدامة على المدى المتوسط والطويل',
      summary: `رغم استفادتك من الشرائح المدعومة أو احتساب تكلفة التخزين/صافي الفوترة، تبلغ فترة الاسترداد التقديرية ${pbText} بعائد داخلي ${irrText}، ويبقى التقييم مرتبطاً بتطور الاستهلاك المنزلي وتعديلات شرائح التعرفة مستقبلاً.`,
    };
  };

  const verdict = getFeasibilityVerdict();
  const billReductionPct = Math.max(
    0,
    Math.min(
      98,
      Math.round(
        ((result.monthlyBillJod - result.postSolarMonthlyBillJod) /
          Math.max(1, result.monthlyBillJod)) *
          100
      )
    )
  );
  const annualCo2 = result.co2SavedTonsPerYear;
  const total25YrCo2 = Number((annualCo2 * 25 * 0.94).toFixed(1));
  const dynamicBreakEvenRow = result.cashFlow25Years.find(
    (row) => row.year >= 1 && row.netPositionJod >= 0
  );
  const dynamicBreakEvenYear = dynamicBreakEvenRow?.year ?? result.breakEvenYear;

  const handleDownloadPdf = async () => {
    if (isExportingPdf) return;
    setPdfError('');
    setPdfProgress(0);
    setIsExportingPdf(true);

    try {
      if (document.fonts?.ready) {
        await document.fonts.ready;
      }
      // Allow off-screen 794px stage and Recharts SVGs to paint completely
      await new Promise((resolve) => setTimeout(resolve, 480));

      const stage = captureStageRef.current;
      if (!stage) {
        throw new Error('لم يتم تجهيز مساحة التصدير.');
      }

      const pageElements = Array.from(
        stage.querySelectorAll<HTMLElement>('.report-capture-page')
      );
      if (pageElements.length === 0) {
        throw new Error('لم يتم العثور على صفحات التقرير.');
      }

      const pdf = new jsPDF({
        orientation: 'portrait',
        unit: 'mm',
        format: 'a4',
        compress: true,
      });

      const pageW = 210;
      const pageH = 297;

      for (let i = 0; i < pageElements.length; i++) {
        setPdfProgress(i + 1);
        const el = pageElements[i];

        const dataUrl = await toJpeg(el, {
          quality: 0.93,
          pixelRatio: 2,
          backgroundColor: '#ffffff',
          width: 794,
          cacheBust: false,
        });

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

        if (i > 0) {
          pdf.addPage('a4', 'portrait');
        }
        pdf.addImage(dataUrl, 'JPEG', xOffset, 0, renderW, renderH, undefined, 'FAST');
      }

      pdf.save(`shamsna-solar-report-${personalization.referenceCode}.pdf`);
    } catch (err) {
      console.error('PDF export failed:', err);
      setPdfError('تعذر إنشاء ملف PDF تلقائياً في هذا المتصفح. يمكنك استخدام زر «طباعة» واختيار حفظ بتنسيق PDF.');
    } finally {
      setIsExportingPdf(false);
      setPdfProgress(0);
    }
  };

  const renderPageFooter = (pageNum: number) => (
    <div className="mt-auto pt-3 border-t border-slate-200 flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-500">
      <div className="flex items-center gap-2">
        <BrandLogo
          variant="icon"
          sizeClass="w-5 h-5"
          alt="شعار شمسنا الأردن"
        />
        <span>
          شمسنا الأردن · دراسة هندسية ومالية مجانية 100% ({personalization.referenceCode})
        </span>
      </div>
      <span className="font-mono-num">صفحة {pageNum} من 8</span>
    </div>
  );

  const renderPages = (forCaptureStage: boolean) => {
    const pageClass = forCaptureStage
      ? 'report-capture-page relative overflow-hidden bg-white p-9 min-h-[1122px] w-[794px] flex flex-col justify-between border-b border-slate-200'
      : 'report-page relative overflow-hidden bg-white border border-slate-300 rounded-xl shadow-sm p-5 sm:p-10 min-h-[275mm] flex flex-col justify-between';

    const gridCols2 = forCaptureStage ? 'grid-cols-2' : 'grid-cols-1 sm:grid-cols-2';
    const gridCols3 = forCaptureStage ? 'grid-cols-3' : 'grid-cols-1 sm:grid-cols-3';
    const gridCols4 = forCaptureStage ? 'grid-cols-4' : 'grid-cols-2 sm:grid-cols-4';
    const kpiGrid3 = forCaptureStage ? 'grid-cols-3' : 'grid-cols-2 sm:grid-cols-3';

    return (
      <>
        {/* ================= PAGE 1: الغلاف والملخص التنفيذي ================= */}
        <article className={pageClass}>
          <SiteWatermark variant="report" />
          <div>
            {/* Masthead */}
            <div className="flex items-start justify-between gap-4 pb-6 border-b-2 border-slate-900">
              <div className="flex items-start gap-4">
                <BrandLogo
                  variant="seal"
                  sizeClass="w-20 h-20"
                  className="shadow-xs"
                  alt="الشعار الرسمي لمنصة شمسنا الأردن"
                />
                <div>
                  <div className="text-amber-700 text-xs font-bold mb-1">
                    شمسنا الأردن · وحدة الدراسات الهندسية والمالية
                  </div>
                  <h1 className="font-display text-2xl sm:text-3xl font-extrabold text-slate-900 leading-tight">
                    الدراسة الهندسية والمالية المفصلة لمنظومة الطاقة الشمسية
                  </h1>
                  <p className="text-sm text-slate-600 mt-1.5">
                    تقييم الجدوى الفنية، التحجيم الهندسي، صافي الفوترة، والتدفق النقدي لـ 25 عاماً في الأردن
                  </p>
                </div>
              </div>
              <div className="text-left shrink-0 bg-slate-50 border border-slate-200 rounded-xl p-3 text-xs space-y-1">
                <div className="text-slate-500">رقم المرجع</div>
                <div className="font-mono-num font-bold text-slate-900">
                  {personalization.referenceCode}
                </div>
                <div className="text-slate-500 pt-1">تاريخ الإصدار</div>
                <div className="font-semibold text-slate-800">{todayFormatted}</div>
              </div>
            </div>

            {/* Client & Site Metadata */}
            <div className={`grid ${gridCols4} gap-4 py-4 px-4 bg-slate-50 border border-slate-200 rounded-xl my-5 text-xs`}>
              <div>
                <div className="text-slate-500 mb-0.5">أُعدت الدراسة لـ</div>
                <div className="font-bold text-slate-900">{customerLabel}</div>
              </div>
              <div>
                <div className="text-slate-500 mb-0.5">الموقع الجغرافي</div>
                <div className="font-bold text-slate-900">{locationLabel}</div>
              </div>
              <div>
                <div className="text-slate-500 mb-0.5">شركة التوزيع والربط</div>
                <div className="font-bold text-slate-900">
                  {result.utility.shortName} · {gridPhaseLabel}
                </div>
              </div>
              <div>
                <div className="text-slate-500 mb-0.5">التعرفة والمحاسبة</div>
                <div className="font-bold text-slate-900">
                  {sectorInfo.labelAr} · {billingLabel}
                </div>
              </div>
            </div>

            {/* Executive 6 KPI Cards */}
            <h2 className="font-display text-base font-extrabold text-slate-900 mb-3">
              أولاً: الملخص التنفيذي للمؤشرات الرئيسية ({architectureLabel})
            </h2>
            <div className={`grid ${kpiGrid3} gap-3.5 mb-5`}>
              <div className="border border-slate-200 rounded-xl p-4 bg-white">
                <div className="text-xs text-slate-500 mb-1">حجم النظام المقترح</div>
                <div className="font-mono-num text-2xl font-extrabold text-slate-900">
                  {formatNumber(result.systemSizeKwp, 1)} <span className="text-xs font-semibold">kWp</span>
                </div>
                <div className="text-[11px] text-slate-500 mt-1">
                  تغطية {result.coverageTargetPct}% · PR = {Math.round(result.performanceRatio * 100)}% ({result.performanceRatio})
                </div>
              </div>

              <div className="border border-slate-200 rounded-xl p-4 bg-white">
                <div className="text-xs text-slate-500 mb-1">عدد الألواح والمعدات</div>
                <div className="font-mono-num text-2xl font-extrabold text-slate-900">
                  {result.panelCount} <span className="text-xs font-semibold">لوح</span>
                </div>
                <div className="text-[11px] text-slate-500 mt-1">
                  قدرة {result.panelWattage}W · عاكس {result.inverterCapacityKw} kW (DC/AC {result.dcAcRatio})
                </div>
              </div>

              <div className="border border-slate-200 rounded-xl p-4 bg-white">
                <div className="text-xs text-slate-500 mb-1">
                  {result.systemArchitecture === 'hybrid' || result.systemArchitecture === 'off_grid'
                    ? 'البطارية والاستقلالية'
                    : 'المساحة المطلوبة على السطح'}
                </div>
                <div className="font-mono-num text-2xl font-extrabold text-slate-900">
                  {result.systemArchitecture === 'hybrid' || result.systemArchitecture === 'off_grid'
                    ? `${result.batteryUsableKwh} kWh`
                    : `${result.requiredAreaM2} م²`}
                </div>
                <div className="text-[11px] text-slate-500 mt-1">
                  {result.systemArchitecture === 'hybrid' || result.systemArchitecture === 'off_grid'
                    ? `اسمي ${result.batteryKwh} kWh (DoD ${result.batteryLifecycle.dodPct}%) · استقلالية ${result.selfSufficiencyPct}% · ${result.backupAutonomyHours} س`
                    : mountingType === 'rooftop'
                      ? 'تركيب مباشر على السطح'
                      : 'هيكل مرتفع / مظلة'}
                </div>
              </div>

              <div className="border border-slate-200 rounded-xl p-4 bg-white">
                <div className="text-xs text-slate-500 mb-1">التكلفة التقديرية (تقدير هندسي أولي)</div>
                <div className="font-mono-num text-lg font-extrabold text-slate-900">
                  {formatJod(result.estimatedCostMinJod)} – {formatJod(result.estimatedCostMaxJod)}{' '}
                  <span className="text-xs font-semibold">د.أ</span>
                </div>
                <div className="text-[11px] text-slate-500 mt-1">
                  المتوسط: {formatJod(result.estimatedCostAvgJod)} د.أ · {result.marketPriceIndex.indexCode}
                </div>
              </div>

              <div className="border border-amber-300 bg-amber-50/50 rounded-xl p-4">
                <div className="text-xs text-amber-800 mb-1">فترة استرداد رأس المال</div>
                <div className="font-mono-num text-2xl font-extrabold text-amber-700">
                  {result.paybackYears !== null ? (
                    <>
                      {formatNumber(result.paybackYears, 1)}{' '}
                      <span className="text-xs font-semibold">سنة</span>
                    </>
                  ) : (
                    <span className="text-base">&gt; 25 سنة</span>
                  )}
                </div>
                <div className="text-[11px] text-amber-800 mt-1">
                  {result.breakEvenYear !== null
                    ? `نقطة التعادل في السنة ${result.breakEvenYear}`
                    : 'لا يُسترد رأس المال خلال 25 سنة'}
                  {result.discountedPaybackYears !== null
                    ? ` · مخصومة ${formatNumber(result.discountedPaybackYears, 1)} س`
                    : ''}
                </div>
              </div>

              <div className="border border-emerald-300 bg-emerald-50/50 rounded-xl p-4">
                <div className="text-xs text-emerald-800 mb-1">صافي التوفير خلال 25 عاماً</div>
                <div className="font-mono-num text-2xl font-extrabold text-emerald-700">
                  {formatJod(result.twentyFiveYearNetProfitJod)}{' '}
                  <span className="text-xs font-semibold">د.أ</span>
                </div>
                <div className="text-[11px] text-emerald-800 mt-1">
                  IRR: {result.irrPercent !== null ? `${formatNumber(result.irrPercent, 1)}%` : 'غير متاح'} · LCOE: {result.lcoeFilsPerKwh} فلس/kWh
                </div>
              </div>
            </div>

            {/* Automated Engineering Feasibility Verdict */}
            <div className="border border-slate-300 bg-slate-50 rounded-xl p-4 mb-4">
              <div className="flex items-center gap-2 text-emerald-800 font-display font-extrabold text-sm mb-1.5">
                <CheckCircle2 className="w-4 h-4 shrink-0" />
                <span>الخلاصة والتوصية الهندسية: {verdict.rating}</span>
              </div>
              <p className="text-xs sm:text-sm text-slate-700 leading-relaxed">{verdict.summary}</p>
              {result.systemArchitecture === 'hybrid' && (
                <p className="text-xs text-amber-900 bg-amber-50 border border-amber-200 rounded-lg px-3 py-2 mt-2.5">
                  مقارنة بالنظام المتصل بالشبكة ({formatJod(result.onGridComparison.onGridCostAvgJod)} د.أ / استرداد{' '}
                  {result.onGridComparison.onGridPaybackYears !== null
                    ? `${formatNumber(result.onGridComparison.onGridPaybackYears, 1)} سنة`
                    : '> 25 سنة'}
                  )، يضيف النظام الهجين استقلالية بنسبة {result.selfSufficiencyPct}% وتشغيلاً احتياطياً لنحو {result.backupAutonomyHours} ساعة عند الانقطاع
                  {result.onGridComparison.paybackDeltaYears !== null
                    ? ` بزيادة استرداد ${formatNumber(result.onGridComparison.paybackDeltaYears, 1)} سنة`
                    : ''}
                  .
                </p>
              )}
            </div>

            {/* Supervising Engineer Signature Strip */}
            <div className="border border-slate-200 rounded-xl p-3.5 bg-white mb-4 flex flex-wrap items-center justify-between gap-3 text-xs">
              <div>
                <span className="font-bold text-slate-900">إشراف ومراجعة: م. مؤمنة أحمد العليمات</span>
                <span className="text-slate-600 mr-2">
                  · بكالوريوس هندسة صناعية · ماجستير هندسة طاقة متجددة · هاتف/واتساب:{' '}
                  <span dir="ltr" className="font-mono-num font-bold text-slate-800">
                    +962 77 079 5947
                  </span>{' '}
                  ·{' '}
                  <span dir="ltr" className="font-mono-num text-slate-700">
                    moamenah1995@gmail.com
                  </span>
                </span>
              </div>
              <span className="font-mono-num text-emerald-700 font-bold">
                نسخة مجانية بالكامل (100%)
              </span>
            </div>

            {/* Contents Overview */}
            <div className="text-xs text-slate-600 grid grid-cols-2 gap-1.5 pt-1">
              <div>· صفحة 2: شرائح التعرفة وصافي الفوترة</div>
              <div>· صفحة 5: التدفق النقدي لـ 25 عاماً</div>
              <div>· صفحة 3: التصميم الهندسي والمواصفات (BOM)</div>
              <div>· صفحة 6: تحليل الحساسية والأثر البيئي</div>
              <div>· صفحة 4: محاكاة الإنتاجية الشهرية (12 شهراً)</div>
              <div>· صفحة 7: دليل الربط مع {result.utility.shortName} وخطة التنفيذ</div>
            </div>
          </div>

          {renderPageFooter(1)}
        </article>

        {/* ================= PAGE 2: تحليل الاستهلاك الكهربائي والتعرفة الأردنية ================= */}
        <article className={pageClass}>
          <SiteWatermark variant="report" />
          <div>
            <div className="pb-4 border-b border-slate-200 mb-5 flex items-center justify-between">
              <div>
                <span className="text-xs font-semibold text-amber-700">القسم الثاني</span>
                <h2 className="font-display text-xl font-extrabold text-slate-900">
                  تحليل الاستهلاك وشرائح التعرفة وآلية {result.billingScheme === 'net_billing' ? 'صافي الفوترة' : 'صافي القياس'}
                </h2>
              </div>
              <span className="text-xs font-mono-num text-slate-500">{sectorInfo.labelAr}</span>
            </div>

            <p className="text-xs sm:text-sm text-slate-600 leading-relaxed mb-4">
              يعتمد هذا التحليل على شرائح التعرفة التصاعدية المعتمدة من هيئة تنظيم قطاع الطاقة والمعادن في الأردن (EMRC). يوضح الجدول توزيع استهلاكك البالغ{' '}
              <strong className="font-mono-num text-slate-900">
                {formatJod(result.monthlyKwh)} كيلوواط/ساعة
              </strong>{' '}
              شهرياً وقيمة كل شريحة بالدينار الأردني.
            </p>

            {/* Tariff Brackets Table */}
            <div className="border border-slate-200 rounded-xl overflow-x-auto mb-5">
              <table className="w-full text-xs sm:text-sm text-right">
                <thead className="bg-slate-100 text-slate-700 border-b border-slate-200">
                  <tr>
                    <th className="py-2.5 px-3 font-bold">الشريحة الكهربائية</th>
                    <th className="py-2.5 px-3 font-bold">نطاق الشريحة</th>
                    <th className="py-2.5 px-3 font-bold">الاستهلاك</th>
                    <th className="py-2.5 px-3 font-bold">التعرفة</th>
                    <th className="py-2.5 px-3 font-bold">التكلفة</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {tariffBreakdown.brackets.map((b, i) => (
                    <tr key={i} className={b.kwhUsed > 0 ? 'bg-white' : 'bg-slate-50/50 text-slate-400'}>
                      <td className="py-2.5 px-3 font-semibold">{b.labelAr}</td>
                      <td className="py-2.5 px-3 font-mono-num">{b.rangeAr}</td>
                      <td className="py-2.5 px-3 font-mono-num font-semibold">
                        {formatJod(b.kwhUsed)} kWh
                      </td>
                      <td className="py-2.5 px-3 font-mono-num">
                        {Math.round(b.rateJodPerKwh * 1000)} فلس
                      </td>
                      <td className="py-2.5 px-3 font-mono-num font-bold">
                        {formatNumber(b.costJod, 2)} د.أ
                      </td>
                    </tr>
                  ))}
                  <tr className="bg-slate-50">
                    <td className="py-2.5 px-3 font-semibold text-slate-700" colSpan={4}>
                      رسوم العداد الثابتة وفلس الريف وبدل الخدمات التقديري
                    </td>
                    <td className="py-2.5 px-3 font-mono-num font-bold text-slate-800">
                      {formatNumber(tariffBreakdown.fixedFeesJod, 2)} د.أ
                    </td>
                  </tr>
                </tbody>
                <tfoot className="bg-slate-900 text-white">
                  <tr>
                    <td className="py-2.5 px-3 font-bold" colSpan={2}>
                      إجمالي الفاتورة الشهرية الحالية
                    </td>
                    <td className="py-2.5 px-3 font-mono-num font-bold">
                      {formatJod(result.monthlyKwh)} kWh
                    </td>
                    <td className="py-2.5 px-3 font-mono-num text-amber-300">
                      متوسط {Math.round(tariffBreakdown.effectiveAvgRateJod * 1000)} فلس
                    </td>
                    <td className="py-2.5 px-3 font-mono-num font-extrabold text-amber-300">
                      {formatNumber(result.monthlyBillJod, 1)} د.أ
                    </td>
                  </tr>
                </tfoot>
              </table>
            </div>

            {/* Before vs After Solar Comparison */}
            <h3 className="font-display text-sm font-extrabold text-slate-900 mb-3">
              مقارنة العبء المالي وتدفق الطاقة السنوي ({billingLabel})
            </h3>
            <div className={`grid ${gridCols2} gap-4 mb-5`}>
              <div className="border border-slate-200 rounded-xl p-4 bg-slate-50 space-y-3">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-bold text-slate-700">الفاتورة قبل النظام</span>
                  <span className="font-mono-num font-extrabold text-slate-900 text-base">
                    {formatNumber(result.monthlyBillJod, 1)} د.أ
                  </span>
                </div>
                <div className="w-full h-2.5 bg-slate-200 rounded-full overflow-hidden">
                  <div className="h-full bg-slate-700 rounded-full" style={{ width: '100%' }} />
                </div>
                <div className="flex items-center justify-between text-xs">
                  <span className="font-bold text-emerald-800">الفاتورة المتبقية بعد النظام</span>
                  <span className="font-mono-num font-extrabold text-emerald-700 text-base">
                    {formatNumber(result.postSolarMonthlyBillJod, 1)} د.أ
                  </span>
                </div>
                <div className="w-full h-2.5 bg-slate-200 rounded-full overflow-hidden">
                  <div
                    className="h-full bg-emerald-600 rounded-full"
                    style={{ width: `${Math.max(4, 100 - billReductionPct)}%` }}
                  />
                </div>
              </div>

              <div className="border border-emerald-200 bg-emerald-50/50 rounded-xl p-4 flex flex-col justify-center space-y-1.5">
                <div className="text-xs text-emerald-800 font-semibold">نسبة التوفير المباشر في الفاتورة</div>
                <div className="font-mono-num text-3xl font-extrabold text-emerald-700">
                  {billReductionPct}%
                </div>
                <p className="text-xs text-slate-700 leading-relaxed">
                  توفير سنوي فعلي{' '}
                  <strong className="font-mono-num">{formatJod(result.annualSavingsJod)} د.أ</strong>{' '}
                  بتغطية مستهدفة {result.coverageTargetPct}%.
                </p>
              </div>
            </div>

            {/* Net Billing Flow Breakdown */}
            <div className={`grid ${gridCols3} gap-3 mb-5 text-xs`}>
              <div className="border border-slate-200 rounded-xl p-3 bg-white">
                <div className="text-slate-500">استهلاك نهاري مباشر</div>
                <div className="font-mono-num font-extrabold text-emerald-700 text-base mt-0.5">
                  {formatJod(result.selfConsumedKwhPerYear)} kWh/سنة
                </div>
              </div>
              <div className="border border-slate-200 rounded-xl p-3 bg-white">
                <div className="text-slate-500">الفائض المُصدّر للشبكة</div>
                <div className="font-mono-num font-extrabold text-slate-900 text-base mt-0.5">
                  {formatJod(result.exportedKwhPerYear)} kWh/سنة
                </div>
                <div className="text-[11px] text-slate-500">
                  {result.billingScheme === 'net_billing'
                    ? `رصيد تصدير: ${formatJod(result.annualExportCreditJod)} د.أ`
                    : 'مقاصة 1:1'}
                </div>
              </div>
              <div className="border border-slate-200 rounded-xl p-3 bg-white">
                <div className="text-slate-500">سحب ليلي من الشبكة</div>
                <div className="font-mono-num font-extrabold text-slate-900 text-base mt-0.5">
                  {formatJod(result.gridImportKwhPerYear)} kWh/سنة
                </div>
              </div>
            </div>

            <div className="border border-slate-200 rounded-xl p-4 bg-white text-xs text-slate-600 leading-relaxed space-y-2">
              <div>
                <strong className="text-slate-900">ملاحظة تنظيمية (تعليمات EMRC في الأردن):</strong>{' '}
                {result.systemArchitecture === 'off_grid'
                  ? 'النظام المستقل عن الشبكة (Off-Grid) لا يرتبط بشركة التوزيع ولا يخضع لتعرفة التصدير أو صافي الفوترة، مع اعتماد تغذية ذاتية 100%.'
                  : result.billingScheme === 'net_billing'
                    ? `بموجب نظام صافي الفوترة، الاستهلاك النهاري المباشر (${result.selfConsumptionRatioPct}%) يطفئ أعلى الشرائح فوراً، بينما يُقاص الفائض المُصدّر بقيمة تقديرية (${Math.round(result.exportTariffJodPerKwh * 1000)} فلس/kWh)؛ سعر تصدير الفائض هو تقدير بناءً على متوسط تعرفة صافي الفوترة المعتمد من هيئة تنظيم قطاع الطاقة والمعادن (EMRC) وقد يخضع للتحديث حسب أحدث التعليمات أو نوع عقد الربط.`
                    : 'في نظام صافي القياس الكلاسيكي تُقاص الطاقة المصدرة للشبكة مقابل المسحوبة ليلاً بنسبة 1:1 مع بقاء الرسوم الثابتة.'}
              </div>
              <div className="pt-2 border-t border-slate-100 text-amber-950">
                <strong>تحذير الأحمال الحثية (للورش والمصانع والمضخات):</strong>{' '}
                في حال وجود أحمال حثية عالية (مضخات كبيرة، مكيفات مركزية)، يجب أخذ عامل القدرة (Power Factor) في الاعتبار، وقد يتطلب الأمر بنوك مكثفات (Capacitor Banks)؛ كما لا يشمل الحساب تعرفة الحمل الأقصى (Maximum Demand Charge).
              </div>
            </div>
          </div>

          {renderPageFooter(2)}
        </article>

        {/* ================= PAGE 3: التصميم الهندسي المقترح ومعايير الموقع ================= */}
        <article className={pageClass}>
          <SiteWatermark variant="report" />
          <div>
            <div className="pb-4 border-b border-slate-200 mb-5 flex items-center justify-between">
              <div>
                <span className="text-xs font-semibold text-amber-700">القسم الثالث</span>
                <h2 className="font-display text-xl font-extrabold text-slate-900">
                  التصميم الهندسي المقترح والمواصفات الفنية (BOM)
                </h2>
              </div>
              <span className="text-xs font-mono-num text-slate-500">
                {formatNumber(result.systemSizeKwp, 1)} kWp · {architectureLabel}
              </span>
            </div>

            {/* BOM Table */}
            <h3 className="font-display text-sm font-extrabold text-slate-900 mb-3">
              جدول المواد والمعدات المعتمدة للتركيب في الأردن
            </h3>
            <div className="border border-slate-200 rounded-xl overflow-x-auto mb-5">
              <table className="w-full text-xs text-right">
                <thead className="bg-slate-100 text-slate-700 border-b border-slate-200">
                  <tr>
                    <th className="py-2.5 px-3.5 font-bold">البند</th>
                    <th className="py-2.5 px-3.5 font-bold">المواصفة الهندسية الموصى بها</th>
                    <th className="py-2.5 px-3.5 font-bold">الكمية / السعة</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  <tr>
                    <td className="py-3 px-3.5 font-bold text-slate-900">الألواح الشمسية</td>
                    <td className="py-3 px-3.5 text-slate-700">
                      Tier-1 N-Type TOPCon Bifacial ثنائية الوجه، كفاءة ≥ 22.3%، معامل تدهور ≤ 0.5%/سنة، ضمان أداء 25 عاماً
                    </td>
                    <td className="py-3 px-3.5 font-mono-num font-bold text-slate-900 whitespace-nowrap">
                      {result.panelCount} × {result.panelWattage}W
                    </td>
                  </tr>
                  <tr>
                    <td className="py-3 px-3.5 font-bold text-slate-900">العاكس (Inverter)</td>
                    <td className="py-3 px-3.5 text-slate-700">
                      {result.systemArchitecture === 'off_grid'
                        ? `عاكس مستقل Off-Grid Solar Inverter (موجة جيبية نقية، IP65/IP21، منظم شحن MPPT مزدوج، نسبة تحميل DC/AC ${result.dcAcRatio}، فرق سعر +${formatJod(result.hybridInverterExtraCostJod)} د.أ، معزول عن الشبكة)`
                        : result.systemArchitecture === 'hybrid'
                          ? `عاكس هجين Hybrid Inverter معتمد من ${result.utility.shortName} (IP65، تتبع MPPT مزدوج، نسبة تحميل DC/AC ${result.dcAcRatio}، لوحة ATS/Changeover للحماية عند الانقطاع، فرق سعر +${formatJod(result.hybridInverterExtraCostJod)} د.أ، ${result.isThreePhaseSystem ? 'ربط 3 فاز (3-Phase)' : '1 فاز'})`
                          : `عاكس On-Grid String Inverter معتمد من ${result.utility.shortName} (كفاءة ≥ 98%، IP65، تتبع MPPT مزدوج، نسبة تحميل DC/AC ${result.dcAcRatio}، ${result.isThreePhaseSystem ? 'ربط 3 فاز (3-Phase) إلزامي' : '1 فاز'})`}
                    </td>
                    <td className="py-3 px-3.5 font-mono-num font-bold text-slate-900 whitespace-nowrap">
                      {result.inverterCapacityKw} kW
                    </td>
                  </tr>
                  {(result.systemArchitecture === 'hybrid' || result.systemArchitecture === 'off_grid') && (
                    <tr className="bg-amber-50/40">
                      <td className="py-3 px-3.5 font-bold text-slate-900">بطاريات الليثيوم</td>
                      <td className="py-3 px-3.5 text-slate-700">
                        حزمة بطاريات LiFePO4 ({result.batteryLifecycle.cycleLife} دورة شحن، عمق تفريغ DoD {result.batteryLifecycle.dodPct}%، كفاءة {result.batteryLifecycle.roundTripEfficiencyPct}%، صافي مستفاد {result.batteryUsableKwh} kWh، تشغيل احتياطي ~{result.backupAutonomyHours} ساعة، استبدال متوقع في السنة {result.batteryReplacementYear}، تقدير السوق {formatJod(result.batteryCostJod)} د.أ بمعدل 185 د.أ/kWh)
                      </td>
                      <td className="py-3 px-3.5 font-mono-num font-bold text-amber-800 whitespace-nowrap">
                        {result.batteryKwh} kWh
                      </td>
                    </tr>
                  )}
                  <tr>
                    <td className="py-3 px-3.5 font-bold text-slate-900">الهيكل المعدني والتثبيت</td>
                    <td className="py-3 px-3.5 text-slate-700">
                      {mountingType === 'elevated'
                        ? `هيكل حديدي مجلفن على الساخن (HDG ≥ 85µm) بارتفاع مظلة (2.4–3.0م) مصمم لسرعة رياح ${result.windStructural.designWindKmh} كم/س + ${result.windStructural.anchorBoltSpecAr} + ${result.windStructural.chemicalAdhesiveAr}`
                        : `قواعد ألمنيوم مؤكسد / HDG مقاوم لسرعة رياح ${result.windStructural.designWindKmh} كم/س (ثقل خرساني ${result.windStructural.ballastKgPerLeg} كغم/رجل بإجمالي ${formatJod(result.windStructural.totalBallastKg)} كغم أو ${result.windStructural.anchorBoltSpecAr}) مع إيبوكسي Hilti HIT-HY 200 وعزل مائي بولي يوريثان`}
                    </td>
                    <td className="py-3 px-3.5 font-mono-num font-bold text-slate-900 whitespace-nowrap">
                      {result.requiredAreaM2} م²
                    </td>
                  </tr>
                  <tr>
                    <td className="py-3 px-3.5 font-bold text-slate-900">لوحات الحماية والكوابل (BOS) والرسوم</td>
                    <td className="py-3 px-3.5 text-slate-700">
                      يشمل العرض كوابل شمسية معتمدة TÜV من نوع PV1-F / H1Z2Z2-K بمقطع DC {result.electricalDesign.dcCableMm2}mm² (≥ 6mm² · فقد {result.electricalDesign.dcVoltageDropPct}% &lt; 1%) وكابل AC نحاسي {result.electricalDesign.acCableMm2}mm² (فقد {result.electricalDesign.acVoltageDropPct}% &lt; 2%) + {result.electricalDesign.dcBreakerSpecAr} + مانعات صواعق SPD Type 2 (DC &amp; AC) وقواطع تسربي RCCB لموافقة ({result.utility.shortName}) + موصلات Stäubli MC4 الأصلية مع أداة الكبس المعيارية (MC4 Crimping Tool) + تأريض &lt; 5 أوم
                      {result.gridConnectionFeeJod > 0 ? ` + رسوم معاملات وعدّاد ثنائي الاتجاه (${result.gridConnectionFeeJod} د.أ)` : ''}
                      {result.threePhaseUpgradeCostJod > 0 ? ` + ترقية 3 فاز (${result.threePhaseUpgradeCostJod} د.أ رسوم تقديرية لشركة التوزيع وقد تختلف حسب حالة العداد الحالي والموقع)` : ''}
                    </td>
                    <td className="py-3 px-3.5 font-semibold text-slate-800 whitespace-nowrap">
                      طقم كامل
                    </td>
                  </tr>
                </tbody>
              </table>
            </div>

            {/* Mounting Comparison & Tilt/Azimuth */}
            <div className={`grid ${gridCols2} gap-4 mb-4`}>
              <div className="border border-slate-200 rounded-xl p-4 bg-slate-50">
                <div className="flex items-center gap-2 font-display font-bold text-sm text-slate-900 mb-2">
                  <Compass className="w-4 h-4 text-amber-600" />
                  <span>معايير الميل والتوجيه والظل في {result.governorate.nameAr}</span>
                </div>
                <ul className="space-y-2 text-xs text-slate-700">
                  <li className="flex justify-between border-b border-slate-200 pb-1.5">
                    <span>زاوية الميل المعتمدة (Tilt):</span>
                    <strong className="font-mono-num text-amber-700">
                      {result.tiltDeg}° (المثلى {result.governorate.optimalTiltDeg}°)
                    </strong>
                  </li>
                  <li className="flex justify-between border-b border-slate-200 pb-1.5">
                    <span>الزاوية الأفقية (Azimuth):</span>
                    <strong className="font-mono-num text-slate-900">
                      {result.azimuthDeg}° (كفاءة {result.orientationEfficiencyPct}%)
                    </strong>
                  </li>
                  <li className="flex justify-between border-b border-slate-200 pb-1.5">
                    <span>معامل الأداء (PR) والظلال والحرارة الصيفية:</span>
                    <strong className="font-mono-num text-slate-900">
                      أساسي {result.thermalPrBreakdown.baseSystemPrPct}% − ظلال {result.shadingLossPct}% = {result.thermalPrBreakdown.effectivePrPct}% · فقد حرارة {result.thermalPrBreakdown.cellSummerMaxTempC}°C: {result.thermalPrBreakdown.summerPeakThermalLossPct}%
                    </strong>
                  </li>
                  <li className="flex justify-between border-b border-slate-200 pb-1.5">
                    <span>أمان السلسلة البارد ({result.electricalDesign.tMinSiteC}°C) ونافذة MPPT صيفاً:</span>
                    <strong className={`font-mono-num ${result.electricalDesign.isWithinInverterVocLimit && result.electricalDesign.isWithinMpptWindow ? 'text-emerald-700' : 'text-red-700'}`}>
                      Voc {result.electricalDesign.totalStringVocColdV}V / {result.electricalDesign.inverterMaxDcLimitV}V · Vmp {result.electricalDesign.totalStringVmpHotV}V ({result.electricalDesign.mpptMinV}–{result.electricalDesign.mpptMaxV}V)
                    </strong>
                  </li>
                  <li className="flex justify-between border-b border-slate-200 pb-1.5">
                    <span>ساعات الذروة (PVGIS 5.3 / Global Solar Atlas):</span>
                    <strong className="font-mono-num text-slate-900">
                      {result.governorate.psh} ساعة/يوم
                    </strong>
                  </li>
                  <li className="flex justify-between">
                    <span>
                      {result.siteLocation ? 'إحداثيات الموقع المرصود:' : 'الإشعاع السنوي الكلي (GHI):'}
                    </span>
                    <strong className="font-mono-num text-slate-900">
                      {result.siteLocation
                        ? `${result.siteLocation.lat.toFixed(4)}, ${result.siteLocation.lng.toFixed(4)}`
                        : `${formatJod(result.governorate.avgAnnualIrradianceKwhM2)} kWh/m²`}
                    </strong>
                  </li>
                </ul>
              </div>

              <div className="border border-slate-200 rounded-xl p-4 bg-white">
                <div className="font-display font-bold text-sm text-slate-900 mb-2">
                  أثر الانحراف عن الجنوب (Azimuth) على الإنتاج
                </div>
                <table className="w-full text-xs text-right">
                  <thead className="text-slate-500 border-b border-slate-200">
                    <tr>
                      <th className="pb-1.5 font-semibold">التوجيه</th>
                      <th className="pb-1.5 font-semibold">نسبة الإنتاجية</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    <tr>
                      <td className="py-1.5 font-semibold text-emerald-700">جنوب مباشر (0°)</td>
                      <td className="py-1.5 font-mono-num font-bold text-emerald-700">100.0%</td>
                    </tr>
                    <tr>
                      <td className="py-1.5 text-slate-700">انحراف ±15° (جنوب شرق/غرب)</td>
                      <td className="py-1.5 font-mono-num text-slate-800">98.2%</td>
                    </tr>
                    <tr>
                      <td className="py-1.5 text-slate-700">انحراف ±30°</td>
                      <td className="py-1.5 font-mono-num text-slate-800">95.5%</td>
                    </tr>
                    <tr>
                      <td className="py-1.5 text-slate-700">توجيه شرق – غرب مزدوج (10°)</td>
                      <td className="py-1.5 font-mono-num text-slate-800">91.0% (استغلال أوسع للسطح)</td>
                    </tr>
                  </tbody>
                </table>
              </div>
            </div>

            <div className="border border-slate-200 rounded-xl p-3.5 bg-slate-50 text-xs text-slate-700 leading-relaxed">
              <strong className="text-slate-900">مقارنة نوع التركيب المختار:</strong>{' '}
              {mountingType === 'rooftop'
                ? 'اختيارك للتركيب المباشر على السطح يخفض التكلفة الإجمالية بمقدار 75 دينار/كيلوواط ويسهّل الصيانة الدورية، مع ضرورة ترك مسافة 1.3–1.6 متر بين الصفوف لتجنب التظليل في شهر كانون الأول.'
                : 'اختيارك للهيكل المرتفع (المظلة) يستفيد من مساحة السطح بالكامل كمنطقة مظللة أو موقف سيارات، ويزيد التكلفة بنحو 75 دينار/كيلوواط مقابل تدفق هواء أفضل يبرّد الألواح صيفاً.'}
            </div>
          </div>

          {renderPageFooter(3)}
        </article>

        {/* ================= PAGE 4: تحليل الظلال ثلاثي الأبعاد ومسار الشمس الفصلي ================= */}
        <article className={pageClass}>
          <SiteWatermark variant="report" />
          <ShadingAnalysisReportSection
            mode="embedded_page"
            governorateNameAr={result.governorate.nameAr}
            systemSizeKwp={result.systemSizeKwp}
            annualGenerationKwh={result.annualGenerationKwh}
            effectiveTariffJod={result.effectiveTariffJodPerKwh}
            config={shadingData.config}
            snapshot={shadingData.snapshot}
            season={shadingData.season}
            solarHour={shadingData.solarHour}
            forCapture={forCaptureStage}
          />

          {renderPageFooter(4)}
        </article>

        {/* ================= PAGE 5: محاكاة الإنتاجية الشهرية (12 شهراً) ================= */}
        <article className={pageClass}>
          <SiteWatermark variant="report" />
          <div>
            <div className="pb-4 border-b border-slate-200 mb-5 flex items-center justify-between">
              <div>
                <span className="text-xs font-semibold text-amber-700">القسم الخامس</span>
                <h2 className="font-display text-xl font-extrabold text-slate-900">
                  محاكاة الإنتاجية الشهرية على مدار 12 شهراً في {result.governorate.nameAr}
                </h2>
              </div>
              <span className="text-xs font-mono-num text-slate-500">
                الإنتاج السنوي: {formatJod(result.annualGenerationKwh)} kWh
              </span>
            </div>

            {/* Print-safe BarChart (isAnimationActive=false so PDF prints/exports immediately) */}
            <div className="border border-slate-200 rounded-xl p-4 mb-5 bg-white">
              <div className="text-xs font-bold text-slate-800 mb-2">
                مقارنة الإنتاج الشمسي المتوقع مقابل الاستهلاك الشهري (kWh)
              </div>
              <div dir="ltr" className="w-full h-56">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart
                    data={monthlySimulation}
                    margin={{ top: 8, right: 10, left: 0, bottom: 4 }}
                  >
                    <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
                    <XAxis
                      dataKey="monthNameAr"
                      tick={{ fontSize: 10, fill: '#475569' }}
                      tickLine={false}
                    />
                    <YAxis
                      tick={{ fontSize: 10, fill: '#475569' }}
                      tickLine={false}
                      axisLine={false}
                      width={44}
                    />
                    <Legend wrapperStyle={{ fontSize: '11px' }} />
                    <Bar
                      dataKey="estimatedGenerationKwh"
                      name="الإنتاج المتوقع (kWh)"
                      fill="#059669"
                      radius={[4, 4, 0, 0]}
                      isAnimationActive={false}
                    />
                    <Bar
                      dataKey="estimatedConsumptionKwh"
                      name="الاستهلاك الشهري (kWh)"
                      fill="#cbd5e1"
                      radius={[4, 4, 0, 0]}
                      isAnimationActive={false}
                    />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>

            {/* 12-Month Table */}
            <div className="border border-slate-200 rounded-xl overflow-x-auto">
              <table className="w-full text-[11px] sm:text-xs text-right">
                <thead className="bg-slate-100 text-slate-700 border-b border-slate-200">
                  <tr>
                    <th className="py-2 px-3 font-bold">الشهر</th>
                    <th className="py-2 px-3 font-bold">معامل السطوع</th>
                    <th className="py-2 px-3 font-bold">الإنتاج المتوقع</th>
                    <th className="py-2 px-3 font-bold">الاستهلاك</th>
                    <th className="py-2 px-3 font-bold">الرصيد (فائض / عجز)</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {monthlySimulation.map((m) => (
                    <tr key={m.monthIndex}>
                      <td className="py-1.5 px-3 font-semibold text-slate-900">{m.monthNameAr}</td>
                      <td className="py-1.5 px-3 font-mono-num text-slate-500">
                        {Math.round(m.seasonFactor * 100)}%
                      </td>
                      <td className="py-1.5 px-3 font-mono-num font-bold text-emerald-700">
                        {formatJod(m.estimatedGenerationKwh)} kWh
                      </td>
                      <td className="py-1.5 px-3 font-mono-num text-slate-700">
                        {formatJod(m.estimatedConsumptionKwh)} kWh
                      </td>
                      <td
                        className={`py-1.5 px-3 font-mono-num font-bold ${
                          m.netBalanceKwh >= 0 ? 'text-emerald-700' : 'text-amber-700'
                        }`}
                      >
                        {m.netBalanceKwh >= 0
                          ? `+${formatJod(m.netBalanceKwh)} فائض`
                          : `${formatJod(m.netBalanceKwh)} سحب`}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          {renderPageFooter(5)}
        </article>

        {/* ================= PAGE 6: التدفق النقدي التفصيلي لـ 25 عاماً ================= */}
        <article className={pageClass}>
          <SiteWatermark variant="report" />
          <div>
            <div className="pb-4 border-b border-slate-200 mb-4 flex items-center justify-between">
              <div>
                <span className="text-xs font-semibold text-amber-700">القسم السادس</span>
                <h2 className="font-display text-xl font-extrabold text-slate-900">
                  جدول التدفق النقدي التفصيلي لـ 25 عاماً (تدهور 0.5% سنوياً)
                </h2>
              </div>
              <span className="text-xs font-mono-num text-emerald-700 font-bold">
                IRR: {result.irrPercent !== null ? `${formatNumber(result.irrPercent, 1)}%` : 'غير متاح'} · NPV: {formatJod(result.npv25YearsJod)} د.أ · LCOE: {result.lcoeFilsPerKwh} فلس
              </span>
            </div>

            {/* Dynamic Break-Even & Payback Summary Strip */}
            <div className="border border-emerald-200 bg-emerald-50/70 rounded-xl px-4 py-3 mb-3 flex flex-wrap items-center justify-between gap-3 text-xs">
              <div>
                <div className="font-display font-extrabold text-emerald-950">
                  {dynamicBreakEvenYear !== null
                    ? `نقطة التعادل واسترداد تكلفة النظام: السنة ${dynamicBreakEvenYear} · Break-even reached in Year ${dynamicBreakEvenYear}`
                    : 'فترة الاسترداد تتجاوز 25 عاماً وفق المعطيات الحالية'}
                </div>
                <p className="text-[11px] text-emerald-800 mt-0.5">
                  {dynamicBreakEvenRow ? (
                    <>
                      في هذه السنة يتحول صافي التدفق المالي التراكمي إلى موجب (
                      <span className="font-mono-num font-bold">
                        +{formatJod(dynamicBreakEvenRow.netPositionJod)} د.أ
                      </span>
                      ) بعد تغطية الاستثمار البالغ{' '}
                    </>
                  ) : (
                    'تتجاوز تكلفة الاستثمار '
                  )}
                  <span className="font-mono-num font-bold">{formatJod(result.estimatedCostAvgJod)} د.أ</span>.
                </p>
              </div>
              <div className="font-mono-num text-left shrink-0">
                <div className="text-[11px] text-emerald-800">فترة الاسترداد الفعلية</div>
                <div className="text-sm font-extrabold text-emerald-900">
                  {result.paybackYears !== null ? `${formatNumber(result.paybackYears, 1)} سنة` : '> 25 سنة'}
                </div>
              </div>
            </div>

            <div className="border border-slate-200 rounded-xl overflow-x-auto mb-3">
              <table className="w-full text-[11px] text-right">
                <thead className="bg-slate-100 text-slate-700 border-b border-slate-200">
                  <tr>
                    <th className="py-1.5 px-2.5 font-bold">السنة</th>
                    <th className="py-1.5 px-2.5 font-bold">كفاءة الألواح</th>
                    <th className="py-1.5 px-2.5 font-bold">الإنتاج (kWh)</th>
                    <th className="py-1.5 px-2.5 font-bold">التوفير الصافي (د.أ)</th>
                    <th className="py-1.5 px-2.5 font-bold">التراكمي (د.أ)</th>
                    <th className="py-1.5 px-2.5 font-bold">الموقف المالي</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {result.cashFlow25Years.slice(1).map((row) => {
                    const isBreakEven = row.year === dynamicBreakEvenYear;
                    const isInverterYear = row.year === 12;
                    const isBatteryYear =
                      result.batteryReplacementCostJod > 0 && row.year === result.batteryReplacementYear;
                    const replacementLabel =
                      isInverterYear && isBatteryYear
                        ? 'استبدال عاكس + بطارية'
                        : isInverterYear
                          ? 'استبدال عاكس'
                          : isBatteryYear
                            ? 'استبدال بطارية'
                            : null;
                    return (
                      <tr
                        key={row.year}
                        className={
                          isBreakEven
                            ? 'bg-amber-50 font-semibold'
                            : isInverterYear || isBatteryYear
                              ? 'bg-slate-50'
                              : ''
                        }
                      >
                        <td className="py-1 px-2.5 text-slate-900">
                          {row.yearLabel}
                          {isBreakEven && (
                            <span className="text-[10px] font-bold text-amber-800 mr-1">
                              (نقطة التعادل · موجب)
                            </span>
                          )}
                          {replacementLabel && (
                            <span className="text-[10px] text-slate-500 mr-1">
                              ({replacementLabel})
                            </span>
                          )}
                        </td>
                        <td className="py-1 px-2.5 font-mono-num text-slate-600">
                          {formatNumber(row.panelEfficiencyPct, 1)}%
                        </td>
                        <td className="py-1 px-2.5 font-mono-num text-slate-700">
                          {formatJod(row.generationKwh)}
                        </td>
                        <td
                          className={`py-1 px-2.5 font-mono-num font-semibold ${
                            row.annualSavingsJod >= 0 ? 'text-emerald-700' : 'text-amber-700'
                          }`}
                        >
                          {formatJod(row.annualSavingsJod)}
                        </td>
                        <td className="py-1 px-2.5 font-mono-num text-slate-900 font-semibold">
                          {formatJod(row.cumulativeSavingsJod)}
                        </td>
                        <td
                          className={`py-1 px-2.5 font-mono-num font-bold ${
                            row.netPositionJod >= 0 ? 'text-emerald-700' : 'text-amber-700'
                          }`}
                        >
                          {row.netPositionJod >= 0
                            ? `+${formatJod(row.netPositionJod)}`
                            : formatJod(row.netPositionJod)}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            <p className="text-[11px] text-slate-500 leading-relaxed">
              تتضمن الحسابات: تدهور كفاءة الألواح بنسبة 0.5% سنوياً، تكلفة تنظيف وصيانة وغسيل سنوية (12 د.أ/kWp = {formatJod(result.annualOmCostJod)} د.أ/سنة)، ومخصص استبدال العاكس في السنة 12 (115 د.أ/kW ضمن هامش أمان 110–120 د.أ/kW = {formatJod(result.year12InverterReplacementJod)} د.أ)
              {result.batteryReplacementCostJod > 0
                ? ` + استبدال بطاريات الليثيوم (DoD ${result.batteryLifecycle.dodPct}%) في السنة ${result.batteryReplacementYear} (140 د.أ/kWh = ${formatJod(result.batteryReplacementCostJod)} د.أ)`
                : ''}
              ، مع معدل خصم 6% لحساب صافي القيمة الحالية (NPV).
            </p>
          </div>

          {renderPageFooter(6)}
        </article>

        {/* ================= PAGE 7: تحليل الحساسية والأثر البيئي ================= */}
        <article className={pageClass}>
          <SiteWatermark variant="report" />
          <div>
            <div className="pb-4 border-b border-slate-200 mb-6 flex items-center justify-between">
              <div>
                <span className="text-xs font-semibold text-amber-700">القسم السابع</span>
                <h2 className="font-display text-xl font-extrabold text-slate-900">
                  تحليل الحساسية المالية ومؤشرات الأثر البيئي
                </h2>
              </div>
              <span className="text-xs text-slate-500">محاكاة المخاطر والعوائد</span>
            </div>

            <h3 className="font-display text-sm font-extrabold text-slate-900 mb-3">
              أولاً: مصفوفة تحليل الحساسية لتغير التعرفة أو ارتفاع الاستهلاك مستقبلاً
            </h3>
            <p className="text-xs sm:text-sm text-slate-600 leading-relaxed mb-4">
              يوضح الجدول التالي كيف تتأثر فترة الاسترداد والعائد الداخلي (IRR) وصافي القيمة الحالية (NPV) إذا بقيت تعرفة الكهرباء ثابتة تماماً مقابل سيناريوهات ارتفاع تكلفة الطاقة أو زيادة الاستهلاك المنزلي والتجاري مستقبلاً:
            </p>

            <div className="border border-slate-200 rounded-xl overflow-x-auto mb-7">
              <table className="w-full text-xs sm:text-sm text-right">
                <thead className="bg-slate-100 text-slate-700 border-b border-slate-200">
                  <tr>
                    <th className="py-3 px-4 font-bold">السيناريو الاقتصادي</th>
                    <th className="py-3 px-4 font-bold">نمو التعرفة</th>
                    <th className="py-3 px-4 font-bold">فترة الاسترداد</th>
                    <th className="py-3 px-4 font-bold">صافي القيمة (NPV)</th>
                    <th className="py-3 px-4 font-bold">العائد (IRR)</th>
                    <th className="py-3 px-4 font-bold">إجمالي 25 عاماً</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {result.sensitivityScenarios.map((sc) => (
                    <tr key={sc.id} className={sc.id === 'base' ? 'bg-emerald-50/40' : ''}>
                      <td className="py-3 px-4 font-bold text-slate-900">{sc.labelAr}</td>
                      <td className="py-3 px-4 font-mono-num text-slate-600">
                        +{formatNumber(sc.tariffEscalationPct, 1)}%
                      </td>
                      <td className="py-3 px-4 font-mono-num font-bold text-amber-700">
                        {sc.paybackYears !== null ? `${formatNumber(sc.paybackYears, 1)} سنة` : '> 25 سنة'}
                      </td>
                      <td className="py-3 px-4 font-mono-num font-bold text-emerald-700">
                        {formatJod(sc.npv25YearsJod)} د.أ
                      </td>
                      <td className="py-3 px-4 font-mono-num font-bold text-slate-900">
                        {sc.irrPercent !== null ? `${formatNumber(sc.irrPercent, 1)}%` : 'غير متاح'}
                      </td>
                      <td className="py-3 px-4 font-mono-num font-bold text-slate-900">
                        {formatJod(sc.totalSavings25YearsJod)} د.أ
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <h3 className="font-display text-sm font-extrabold text-slate-900 mb-3">
              ثانياً: الأثر البيئي وخفض الانبعاثات الكربونية في الأردن
            </h3>
            <div className={`grid ${gridCols3} gap-4 mb-6`}>
              <div className="border border-emerald-200 bg-emerald-50/50 rounded-xl p-4">
                <div className="flex items-center gap-1.5 text-emerald-800 text-xs font-bold mb-1">
                  <Leaf className="w-4 h-4" />
                  <span>الخفض السنوي لـ CO₂</span>
                </div>
                <div className="font-mono-num text-2xl font-extrabold text-emerald-700">
                  {formatNumber(annualCo2, 2)} <span className="text-xs">طن/سنة</span>
                </div>
                <div className="text-[11px] text-slate-600 mt-1">
                  بمعامل شبكة الأردن 0.62 كغم/ك.و.س
                </div>
              </div>

              <div className="border border-slate-200 bg-white rounded-xl p-4">
                <div className="text-slate-600 text-xs font-bold mb-1">
                  إجمالي الخفض خلال 25 عاماً
                </div>
                <div className="font-mono-num text-2xl font-extrabold text-slate-900">
                  {formatNumber(total25YrCo2, 1)} <span className="text-xs">طن CO₂</span>
                </div>
                <div className="text-[11px] text-slate-500 mt-1">
                  يعادل إزالة ~{Math.round(total25YrCo2 / 4.6)} سيارة سنوياً
                </div>
              </div>

              <div className="border border-slate-200 bg-white rounded-xl p-4">
                <div className="text-slate-600 text-xs font-bold mb-1">
                  المكافئ البيئي للأشجار
                </div>
                <div className="font-mono-num text-2xl font-extrabold text-slate-900">
                  {formatJod(result.treesEquivalent)} <span className="text-xs">شجرة</span>
                </div>
                <div className="text-[11px] text-slate-500 mt-1">
                  قدرة امتصاص سنوية مكافئة
                </div>
              </div>
            </div>

            <div className="border border-slate-200 rounded-xl p-4 bg-slate-50 text-xs text-slate-700 leading-relaxed">
              <strong className="text-slate-900">أثر معامل التدهور (0.5% سنوياً):</strong>{' '}
              حرصنا في هذه الدراسة على احتساب الانخفاض الفيزيائي التدريجي في إنتاج الخلايا الشمسية بنسبة 0.5% سنوياً، مما يعني فارقاً تراكمياً قدره{' '}
              <strong className="font-mono-num">{formatJod(result.totalDegradationImpactJod)} د.أ</strong>{' '}
              مقارنة بالحسابات النظرية التي تفترض ثبات كفاءة الألواح بنسبة 100% طوال 25 عاماً، وهو ما يمنحك توقعات مالية واقعية وقابلة للتحقق.
            </div>
          </div>

          {renderPageFooter(7)}
        </article>

        {/* ================= PAGE 8: دليل الربط مع شركة التوزيع وخطة التنفيذ ================= */}
        <article className={pageClass}>
          <SiteWatermark variant="report" />
          <div>
            <div className="pb-4 border-b border-slate-200 mb-6 flex items-center justify-between">
              <div>
                <span className="text-xs font-semibold text-amber-700">القسم الثامن</span>
                <h2 className="font-display text-xl font-extrabold text-slate-900">
                  دليل الربط مع {result.utility.nameAr} ({result.utility.shortName}) وخطة التنفيذ
                </h2>
              </div>
              <span className="text-xs text-slate-500">
                المدة: {result.utility.connectionTimeline}
              </span>
            </div>

            {/* Utility Checklist */}
            <h3 className="font-display text-sm font-extrabold text-slate-900 mb-3">
              أولاً: قائمة التحقق الرسمية لمتطلبات الربط على الشبكة
            </h3>
            <div className="border border-slate-200 rounded-xl p-5 bg-slate-50 mb-6 space-y-3">
              {result.utility.stepsChecklist.map((step, idx) => (
                <div key={idx} className="flex items-start gap-3 text-xs sm:text-sm text-slate-800">
                  <span className="font-mono-num font-bold text-amber-700 shrink-0">
                    0{idx + 1}.
                  </span>
                  <span>{step}</span>
                </div>
              ))}
              <div className="pt-3 border-t border-slate-200 text-xs text-slate-600">
                <strong className="text-slate-900">ملاحظة فنية خاصة بقدرة نظامك ({gridPhaseLabel}):</strong>{' '}
                {result.utility.threePhaseNotes}
              </div>
            </div>

            {/* Pre-Contract Verification */}
            <h3 className="font-display text-sm font-extrabold text-slate-900 mb-3">
              ثانياً: بنود يجب التأكد منها في عقد شركة التركيب قبل التوقيع
            </h3>
            <div className={`grid ${gridCols2} gap-3.5 mb-6 text-xs`}>
              <div className="border border-slate-200 rounded-xl p-3.5 flex items-start gap-2.5">
                <ShieldCheck className="w-4 h-4 text-emerald-700 shrink-0 mt-0.5" />
                <div>
                  <div className="font-bold text-slate-900 mb-1">ترخيص هيئة تنظيم قطاع الطاقة</div>
                  <p className="text-slate-600 leading-relaxed">
                    تأكد من أن الشركة حاصلة على رخصة سارية المفعول من EMRC ومؤهلة لتقديم المعاملات لدى {result.utility.shortName}.
                  </p>
                </div>
              </div>
              <div className="border border-slate-200 rounded-xl p-3.5 flex items-start gap-2.5">
                <FileCheck2 className="w-4 h-4 text-emerald-700 shrink-0 mt-0.5" />
                <div>
                  <div className="font-bold text-slate-900 mb-1">الرقم التسلسلي وشهادات الضمان</div>
                  <p className="text-slate-600 leading-relaxed">
                    إلزام المقاول بتسليم شهادة المنشأ والضمان الخطي للألواح (25 سنة) والعاكس (5–10 سنوات) قبل الدفعة النهائية.
                  </p>
                </div>
              </div>
            </div>

            {/* Maintenance Schedule */}
            <h3 className="font-display text-sm font-extrabold text-slate-900 mb-3">
              ثالثاً: جدول الصيانة الوقائية الموصى به في مناخ الأردن
            </h3>
            <div className="border border-slate-200 rounded-xl overflow-x-auto text-xs">
              <table className="w-full text-right">
                <thead className="bg-slate-100 text-slate-700 border-b border-slate-200">
                  <tr>
                    <th className="py-2.5 px-4 font-bold">الإجراء</th>
                    <th className="py-2.5 px-4 font-bold">التكرار الموصى به</th>
                    <th className="py-2.5 px-4 font-bold">الغرض الفني</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  <tr>
                    <td className="py-2.5 px-4 font-semibold text-slate-900">تنظيف الألواح بالماء العذب</td>
                    <td className="py-2.5 px-4 text-slate-700">كل 3–4 أسابيع (صيفاً)</td>
                    <td className="py-2.5 px-4 text-slate-600">إزالة الغبار والرمال الصحراوية ومنع هبوط الإنتاج 5%–12%</td>
                  </tr>
                  <tr>
                    <td className="py-2.5 px-4 font-semibold text-slate-900">فحص تطبيق المراقبة (Wi-Fi)</td>
                    <td className="py-2.5 px-4 text-slate-700">شهرياً</td>
                    <td className="py-2.5 px-4 text-slate-600">التأكد من عدم وجود أعطال أو انقطاع في أي سلسلة (String)</td>
                  </tr>
                  <tr>
                    <td className="py-2.5 px-4 font-semibold text-slate-900">فحص القواطع والهيكل</td>
                    <td className="py-2.5 px-4 text-slate-700">مرة كل عام</td>
                    <td className="py-2.5 px-4 text-slate-600">فحص شد البراغي، سلامة التأريض، وعوازل الكوابل الشمسية</td>
                  </tr>
                </tbody>
              </table>
            </div>

            <div className="mt-5 bg-slate-50 border border-slate-200 rounded-xl p-4 space-y-2.5">
              <div className="bg-white border border-slate-200 rounded-lg p-3 text-[11px] text-slate-700 leading-relaxed space-y-1">
                <div className="font-extrabold text-slate-900">
                  المتطلبات التنظيمية والفنية (NEPCO Grid Code &amp; EMRC):
                </div>
                <div>• يجب أن يكون العاكس المقترح مدرجاً في قائمة العواكس المعتمدة حديثاً من شركة الكهرباء الوطنية (NEPCO Approved Inverters List).</div>
                <div>• إلزامية الحماية من الجزر (Anti-Islanding) · للمشاريع فوق 30 kW يلزم التحكم بمعامل القدرة (Reactive Power) حسب تعليمات EMRC/ERC.</div>
                <div>• مقاومة التأريض ≤ 5 أوم (أو 10 أوم حسب الشركة الموزعة) · أحمال رياح 120–150 كم/ساعة وفق كود الأبنية الأردني.</div>
                <div className="text-amber-900 font-bold pt-1">
                  تحذير التظليل الجزئي: {SHADING_3D_WARNING_AR}
                </div>
              </div>
              <div className="flex items-center justify-between gap-4">
                <div className="flex items-center gap-3">
                  <BrandLogo variant="seal" sizeClass="w-14 h-14" alt="شعار منصة شمسنا الأردن" />
                  <div className="space-y-0.5 text-xs">
                    <div className="font-extrabold text-slate-900">
                      تقرير تقديري أولي صادر عبر منصة «شمسنا الأردن»
                    </div>
                    <div className="text-slate-600">
                      الإشراف الهندسي: <strong>م. مؤمنة أحمد العليمات</strong> · مرجع{' '}
                      <span className="font-mono-num">{personalization.referenceCode}</span>
                    </div>
                  </div>
                </div>
                <div className="font-mono-num text-[11px] font-bold text-emerald-800 shrink-0">
                  PVGIS 5.3 · IEC 61724
                </div>
              </div>
              <div className="bg-amber-50 border border-amber-300 rounded-lg p-3 text-[10.5px] text-amber-950 leading-relaxed">
                <strong className="text-slate-900 block mb-0.5">إخلاء مسؤولية هندسي:</strong>
                {MANDATORY_ENGINEERING_DISCLAIMER_AR}
              </div>
            </div>
          </div>

          {renderPageFooter(8)}
        </article>
      </>
    );
  };

  return (
    <div
      className="report-print-root fixed inset-0 z-50 bg-slate-200/95 overflow-y-auto"
      dir="rtl"
      role="dialog"
      aria-modal="true"
      aria-label="التقرير الهندسي والمالي المفصل PDF"
    >
      {/* Top Action Bar (hidden during print) */}
      <div className="no-print sticky top-0 z-20 bg-slate-900 text-white border-b border-slate-800 px-3 sm:px-6 py-3">
        <div className="max-w-5xl mx-auto flex flex-wrap items-center justify-between gap-2.5">
          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={onClose}
              disabled={isExportingPdf}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs sm:text-sm font-semibold text-slate-200 hover:text-white bg-slate-800 hover:bg-slate-700 rounded-lg transition-colors cursor-pointer"
            >
              <ArrowRight className="w-4 h-4" />
              <span>العودة</span>
            </button>
            <BrandLogo
              variant="icon"
              sizeClass="w-8 h-8"
              className="hidden sm:inline-flex border-slate-700"
              alt="شعار شمسنا الأردن"
            />
            <div className="text-xs sm:text-sm">
              <span className="font-display font-bold">التقرير الهندسي الشامل (8 صفحات)</span>
              <span className="text-slate-400 mx-1.5">·</span>
              <span className="font-mono-num text-amber-300">{personalization.referenceCode}</span>
              {personalization.accessCode && (
                <span className="hidden sm:inline font-mono-num text-emerald-300 mr-2">
                  ({personalization.accessCode})
                </span>
              )}
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => window.print()}
              disabled={isExportingPdf}
              className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold text-slate-200 hover:text-white bg-slate-800 hover:bg-slate-700 border border-slate-700 rounded-lg transition-colors cursor-pointer whitespace-nowrap"
            >
              <Printer className="w-4 h-4" />
              <span className="hidden sm:inline">طباعة</span>
            </button>
            <button
              type="button"
              onClick={() => void handleDownloadPdf()}
              disabled={isExportingPdf}
              className="inline-flex items-center gap-2 px-4 py-2 text-xs sm:text-sm font-bold text-slate-950 bg-amber-400 hover:bg-amber-500 disabled:opacity-75 rounded-lg transition-colors cursor-pointer whitespace-nowrap"
            >
              {isExportingPdf ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  <span>جاري إنشاء PDF ({pdfProgress}/8)...</span>
                </>
              ) : (
                <>
                  <Download className="w-4 h-4" />
                  <span>تنزيل ملف PDF مباشرة</span>
                </>
              )}
            </button>
          </div>
        </div>

        {pdfError && (
          <div className="max-w-5xl mx-auto mt-2 bg-red-950/90 border border-red-700 text-red-100 text-xs px-3 py-2 rounded-lg">
            {pdfError}
          </div>
        )}
      </div>

      {/* Responsive Interactive Preview Container */}
      <div className="max-w-[210mm] mx-auto py-5 px-3 sm:px-0 space-y-6 print:space-y-0 print:p-0">
        {renderPages(false)}
      </div>

      {/* Fixed 794px Desktop A4 Capture Stage (mounted only during PDF generation for mobile-proof output) */}
      {isExportingPdf && (
        <div
          ref={captureStageRef}
          aria-hidden="true"
          dir="rtl"
          style={{
            position: 'fixed',
            top: 0,
            left: '-12000px',
            width: '794px',
            backgroundColor: '#ffffff',
            pointerEvents: 'none',
            zIndex: -1,
          }}
        >
          {renderPages(true)}
        </div>
      )}
    </div>
  );
};

import React, { useRef, useState } from 'react';
import { toJpeg } from 'html-to-image';
import { jsPDF } from 'jspdf';
import {
  AlertTriangle,
  CheckCircle2,
  ClipboardCheck,
  Download,
  Flame,
  Loader2,
  Printer,
  RotateCcw,
  ShieldAlert,
  Sparkles,
  Wrench,
} from 'lucide-react';
import { BRAND_LOGO_SRC } from './BrandLogo';

interface ChecklistItem {
  id: string;
  phase: 'pre_sign' | 'field_install' | 'handover';
  titleAr: string;
  detailAr: string;
}

const CONTRACTOR_CHECKLIST_ITEMS: ChecklistItem[] = [
  {
    id: 'boq_brands',
    phase: 'pre_sign',
    titleAr: 'طلب جدول كميات (BOQ) مفصّل بالماركة والموديل لكل قطعة',
    detailAr:
      'عدم الاكتفاء بسعر الواط (JOD/Wp) فقط؛ يُلزم المقاول بذكر موديل الألواح، العاكس، سماكة الحديد (≥ 1.5 مم)، ماركة القواطع ومانعات الصواعق، وقطر الكابلات في العقد.',
  },
  {
    id: 'mfg_warranty',
    phase: 'pre_sign',
    titleAr: 'شهادة ضمان المصنع الرسمية (الألواح 25–30 سنة والعاكس 5–10 سنوات)',
    detailAr:
      'اشتراط ضمان مصنع أو وكيل معتمد داخل الأردن برقم تسلسلي (Serial Number)، وليس ورقة ضمان صادرة من شركة التركيب فقط.',
  },
  {
    id: 'utility_permit_clause',
    phase: 'pre_sign',
    titleAr: 'بند تعاقدي واضح لموافقة الربط (JEPCO / IDECO / EDCO)',
    detailAr:
      'تحديد مسؤولية الشركة عن استصدار الموافقة المبدئية، تقديم المخطط أحادي الخط (SLD)، وإنجاز الفحص الفني وتركيب العداد ثنائي الاتجاه.',
  },
  {
    id: 'dc_xlpo_cables',
    phase: 'field_install',
    titleAr: 'التأكد من كابلات XLPO (H1Z2Z2-K) للـ DC ورفض PVC العادي',
    detailAr:
      'فحص الكتابة المطبوعة على غلاف كابل الألواح للتأكد من أنه H1Z2Z2-K / EN 50618 مقاوم للأشعة فوق البنفسجية والحرارة، مع مرورها داخل مجاري أو أنابيب محمية.',
  },
  {
    id: 'earthing_rocky_soil',
    phase: 'field_install',
    titleAr: 'تأريض مستقل (< 5 أوم) — ومعالجة التربة الصخرية كيميائياً',
    detailAr:
      'في المناطق الصخرية (عمّان، البلقاء، الكرك)، التأريض بسيخ واحد غير كافٍ؛ يُطلب تأريض كيميائي أو عدة أقطاب متصلة مع قياس المقاومة بجهاز Earth Tester.',
  },
  {
    id: 'spd_and_isolators',
    phase: 'field_install',
    titleAr: 'تركيب مانعات صواعق Type 2 SPD وقواطع عزل DC و AC',
    detailAr:
      'التأكد من وجود صندوق حماية DC (Isolator + SPD 1000V) وصندوق حماية AC (MCB/MCCB + SPD 275V/440V) مع ملصق "مصدر تغذية مزدوج".',
  },
  {
    id: 'shading_and_roof',
    phase: 'field_install',
    titleAr: 'التحقق من تثبيت السطح (EPDM / عزم الشد) ومعالجة الظلال الجزئية',
    detailAr:
      'لأسقف الساندوتش بانل: براغي بحشيات EPDM وعزم شد محدد دون المشي على الألواح. وللأسطح المظللة في الأحياء المكتظة: Optimizers أو Micro-inverters.',
  },
  {
    id: 'monitoring_app_benchmark',
    phase: 'handover',
    titleAr: 'تفعيل تطبيق المراقبة (Monitoring App) ومقارنة الإنتاج بتوقعات الموقع',
    detailAr:
      'ربط العاكس بالإنترنت قبل الدفعة النهائية، ومقارنة الإنتاج الشهري بتقدير «شمسنا الأردن»؛ أي انحراف يتجاوز 15% يستوجب فحص الظلال أو الأوساخ أو العطل.',
  },
];

const PRE_SIGNING_ADVICE_CARDS = [
  {
    titleAr: '1. لا تركز على «سعر الواط» فقط',
    detailAr:
      'بعض الشركات تخفّض السعر على حساب مكونات الحماية والتركيب (كابلات رقيقة، قواطع غير معتمدة، أو هياكل حديدية أقل من 1.5 مم). اطلب جدول كميات (BOQ) مفصلاً بالماركة والموديل قبل الدفع.',
  },
  {
    titleAr: '2. اشترط شهادة ضمان المصنع والوكيل',
    detailAr:
      'تأكد أن ضمان الأداء للألواح (25–30 سنة) وضمان العاكس (5–10 سنوات) موثقان برقم تسلسلي لدى المصنع أو وكيله المعتمد في الأردن، وليس مجرد تعهد ورقي من شركة قد تغلق مستقبلاً.',
  },
  {
    titleAr: '3. راقب الأداء الفعلي بعد التشغيل (حد 15%)',
    detailAr:
      'اطلب من الفني تفعيل تطبيق المراقبة (Monitoring App) على هاتفك. قارن الإنتاج الشهري مع تقدير شمسنا الأردن (مع مراعاة الشتاء)؛ الانحراف بأكثر من 15% يعني ظلالاً غير محسوبة أو غباراً أو خللاً فنياً.',
  },
];

const HIDDEN_JORDAN_FIELD_ALERTS = [
  {
    id: 'cheap_dc_cables',
    badgeAr: 'خطر حريق وهبوط جهد',
    titleAr: 'خطر كابلات الـ DC الرخيصة (PVC مقابل XLPO)',
    detailAr:
      'تأكد أن كابلات الألواح من نوع XLPO (H1Z2Z2-K) المقاومة للأشعة فوق البنفسجية والحرارة، وليست كابلات نحاسية عادية معزولة بـ PVC؛ فالعزل العادي يتشقق تحت شمس الأردن خلال سنتين مسبباً هبوط جهد حاداً أو قوساً كهربائياً وحرائق.',
  },
  {
    id: 'rocky_earthing',
    badgeAr: 'عمّان · البلقاء · الكرك',
    titleAr: 'التأريض في المناطق الصخرية عالية المقاومة',
    detailAr:
      'في المناطق الصخرية بعمّان والبلقاء والكرك، وتد الحديد الواحد لن يحقق مقاومة أقل من 5 أوم. يجب اشتراط نظام تأريض كيميائي (بنتونيت/أملاح) أو عدة أقطاب نحاسية مترابطة لحماية العاكس من الصواعق.',
  },
  {
    id: 'urban_shading',
    badgeAr: 'أحياء عمّان وإربد',
    titleAr: 'معالجة الظل المتحرك في الأحياء المكتظة',
    detailAr:
      'الأبنية المجاورة وتصاوين الأسطح وخزانات المياه تسبب ظلاً جزئياً متحركاً. لا تكتفِ بالعاكس التقليدي عند وجود ظل؛ استخدم محسنات الأداء (Optimizers مثل Huawei أو SolarEdge) أو العواكس المصغرة حتى لا يسحب لوح مظلل إنتاج السلسلة كلها.',
  },
  {
    id: 'sandwich_panel',
    badgeAr: 'المصانع والمستودعات',
    titleAr: 'تثبيت الهياكل على أسقف الساندوتش بانل ومنع المشي',
    detailAr:
      'في المصانع والمستودعات يجب استخدام براغي تثبيت مخصصة مع حشيات مطاطية (EPDM Washers) وعزم شد محدد لمنع التسريب، مع حظر المشي المباشر على الألواح أثناء التركيب أو التنظيف لتفادي التشققات الدقيقة (Micro-cracks) التي تدمر الأداء بصمت.',
  },
];

interface ContractorChecklistAndFieldAlertsProps {
  systemSizeKwp?: number;
  utilityNameAr?: string;
}

export const ContractorChecklistAndFieldAlerts: React.FC<
  ContractorChecklistAndFieldAlertsProps
> = ({ systemSizeKwp = 5.5, utilityNameAr = 'JEPCO' }) => {
  const [checkedIds, setCheckedIds] = useState<Record<string, boolean>>({});
  const [projectTitle, setProjectTitle] = useState<string>('');
  const [isExportingPdf, setIsExportingPdf] = useState(false);
  const pdfStageRef = useRef<HTMLDivElement | null>(null);

  const toggleItem = (id: string) => {
    setCheckedIds((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  const completedCount = CONTRACTOR_CHECKLIST_ITEMS.filter((i) => checkedIds[i.id]).length;

  const handleExportChecklistPdf = async () => {
    if (isExportingPdf) return;
    setIsExportingPdf(true);
    try {
      if (document.fonts?.ready) {
        await document.fonts.ready;
      }
      await new Promise((r) => setTimeout(r, 380));
      const stage = pdfStageRef.current;
      if (!stage) throw new Error('Checklist PDF stage unavailable');

      const imgData = await toJpeg(stage, {
        quality: 0.94,
        pixelRatio: 2,
        backgroundColor: '#ffffff',
        width: 794,
        cacheBust: false,
      });

      const pdf = new jsPDF('p', 'mm', 'a4');
      const pageW = 210;
      const pageH = 297;
      const props = pdf.getImageProperties(imgData);
      const renderedH = (props.height * pageW) / props.width;
      let heightLeft = renderedH;
      let position = 0;

      pdf.addImage(imgData, 'JPEG', 0, position, pageW, renderedH, undefined, 'FAST');
      heightLeft -= pageH;

      while (heightLeft > 4) {
        position = heightLeft - renderedH;
        pdf.addPage();
        pdf.addImage(imgData, 'JPEG', 0, position, pageW, renderedH, undefined, 'FAST');
        heightLeft -= pageH;
      }

      pdf.save(`shamsna-contractor-checklist-${systemSizeKwp.toFixed(1)}kWp.pdf`);
    } finally {
      setIsExportingPdf(false);
    }
  };

  return (
    <div id="contractor-checklist" className="space-y-6">
      {/* 1. Practical Pre-Signing Buyer Advice */}
      <div className="bg-white border border-slate-200 rounded-2xl p-5 sm:p-7 space-y-5">
        <div className="space-y-1">
          <div className="text-xs font-extrabold text-amber-800 flex items-center gap-1.5">
            <Sparkles className="w-4 h-4 text-amber-700" aria-hidden="true" />
            <span>دليل حماية المستهلك الهندسي قبل التعاقد</span>
          </div>
          <h3 className="font-display text-lg sm:text-xl font-extrabold text-slate-900">
            نصائح عملية للعملاء قبل التوقيع مع أي شركة تركيب في الأردن
          </h3>
          <p className="text-xs sm:text-sm text-slate-600">
            حتى مع أدق الحسابات الهندسية، جودة التنفيذ وموثوقية الضمان هما المعيار الحقيقي لعمر منظومتك لـ 25 سنة.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {PRE_SIGNING_ADVICE_CARDS.map((card) => (
            <div
              key={card.titleAr}
              className="bg-slate-50 border border-slate-200 rounded-xl p-4 space-y-2"
            >
              <div className="font-display text-sm font-extrabold text-slate-900">
                {card.titleAr}
              </div>
              <p className="text-xs text-slate-700 leading-relaxed">{card.detailAr}</p>
            </div>
          ))}
        </div>
      </div>

      {/* 2. 4 Hidden Field Engineering Alerts in Jordan */}
      <div className="bg-amber-50/55 border border-amber-200 rounded-2xl p-5 sm:p-7 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="space-y-1">
            <div className="text-xs font-extrabold text-rose-800 flex items-center gap-1.5">
              <Flame className="w-4 h-4 text-rose-700" aria-hidden="true" />
              <span>تنبيهات هندسية ميدانية «خفية» في السوق الأردني</span>
            </div>
            <h3 className="font-display text-lg sm:text-xl font-extrabold text-slate-900">
              تفاصيل تفصل بين التركيب «الهواة» والتركيب «الاحترافي» الآمن
            </h3>
          </div>
          <span className="text-[11px] font-bold text-amber-900 bg-white border border-amber-300 rounded-lg px-3 py-1.5">
            تأكد منها قبل وأثناء التركيب
          </span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {HIDDEN_JORDAN_FIELD_ALERTS.map((alert) => (
            <div
              key={alert.id}
              className="bg-white border border-amber-200 rounded-xl p-4 sm:p-5 space-y-2"
            >
              <div className="flex items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1.5 font-display text-sm font-extrabold text-slate-900">
                  <ShieldAlert className="w-4 h-4 text-rose-700 shrink-0" aria-hidden="true" />
                  <span>{alert.titleAr}</span>
                </span>
                <span className="text-[10px] font-bold text-amber-900 bg-amber-100/80 border border-amber-200 rounded px-2 py-0.5 shrink-0">
                  {alert.badgeAr}
                </span>
              </div>
              <p className="text-xs text-slate-700 leading-relaxed">{alert.detailAr}</p>
            </div>
          ))}
        </div>
      </div>

      {/* 3. Printable & Interactive Contractor Verification Checklist */}
      <div className="bg-white border border-slate-200 rounded-2xl overflow-hidden">
        <div className="px-5 py-4 bg-slate-900 text-white flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="space-y-1">
            <div className="flex items-center gap-2 text-xs font-extrabold text-amber-400">
              <ClipboardCheck className="w-4 h-4" aria-hidden="true" />
              <span>قائمة تدقيق المقاول للمعاينة الميدانية والتعاقد (Contractor Checklist)</span>
            </div>
            <p className="text-xs text-slate-300">
              اطبع هذه القائمة أو احفظها PDF واصطحبها عند معاينة السطح أو مراجعة عرض السعر ({completedCount}/{CONTRACTOR_CHECKLIST_ITEMS.length} بند مراجع).
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => void handleExportChecklistPdf()}
              disabled={isExportingPdf}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-extrabold bg-amber-400 hover:bg-amber-300 disabled:opacity-60 text-slate-950 rounded-lg transition-colors cursor-pointer"
            >
              {isExportingPdf ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin" aria-hidden="true" />
              ) : (
                <Download className="w-3.5 h-3.5" aria-hidden="true" />
              )}
              <span>{isExportingPdf ? 'جاري التجهيز...' : 'تحميل القائمة PDF'}</span>
            </button>

            <button
              type="button"
              onClick={() => window.print()}
              className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-bold bg-slate-800 hover:bg-slate-700 text-white border border-slate-700 rounded-lg transition-colors cursor-pointer"
            >
              <Printer className="w-3.5 h-3.5" aria-hidden="true" />
              <span>طباعة</span>
            </button>

            {completedCount > 0 && (
              <button
                type="button"
                onClick={() => setCheckedIds({})}
                className="inline-flex items-center gap-1 px-2.5 py-2 text-xs font-bold text-slate-300 hover:text-white cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
                <span>إعادة</span>
              </button>
            )}
          </div>
        </div>

        <div className="p-5 sm:p-6 space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-slate-50 border border-slate-200 rounded-xl p-3.5">
            <div className="flex items-center gap-2 text-xs font-bold text-slate-700">
              <Wrench className="w-4 h-4 text-amber-700" aria-hidden="true" />
              <span>النظام المرجعي: {systemSizeKwp.toFixed(1)} kWp · شركة {utilityNameAr}</span>
            </div>
            <input
              type="text"
              value={projectTitle}
              onChange={(e) => setProjectTitle(e.target.value)}
              placeholder="اسم المشروع أو شركة التركيب المراد تدقيقها (اختياري للطباعة)..."
              className="w-full sm:w-80 px-3 py-1.5 text-xs bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-amber-500"
            />
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {CONTRACTOR_CHECKLIST_ITEMS.map((item, idx) => {
              const checked = Boolean(checkedIds[item.id]);
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => toggleItem(item.id)}
                  className={`text-right p-4 rounded-xl border transition-colors cursor-pointer flex items-start gap-3 ${
                    checked
                      ? 'bg-emerald-50/70 border-emerald-400'
                      : 'bg-white border-slate-200 hover:border-slate-400'
                  }`}
                >
                  <div
                    className={`w-5 h-5 rounded-md border flex items-center justify-center shrink-0 mt-0.5 ${
                      checked
                        ? 'bg-emerald-700 border-emerald-700 text-white'
                        : 'bg-slate-50 border-slate-300 text-transparent'
                    }`}
                    aria-hidden="true"
                  >
                    <CheckCircle2 className="w-3.5 h-3.5" />
                  </div>
                  <div className="space-y-1">
                    <div className="text-xs sm:text-sm font-extrabold text-slate-900">
                      <span className="font-mono-num text-amber-800 ml-1">{idx + 1}.</span>
                      {item.titleAr}
                    </div>
                    <p className="text-xs text-slate-600 leading-relaxed">{item.detailAr}</p>
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* Offscreen Fixed 794px A4 PDF Stage */}
      {isExportingPdf && (
        <div
          ref={pdfStageRef}
          aria-hidden="true"
          dir="rtl"
          style={{
            position: 'fixed',
            top: 0,
            left: '-12000px',
            width: '794px',
            backgroundColor: '#ffffff',
            padding: '28px 32px',
            boxSizing: 'border-box',
            pointerEvents: 'none',
            zIndex: -1,
          }}
          className="space-y-4"
        >
          <div className="flex items-center justify-between border-b-2 border-slate-900 pb-3">
            <div className="flex items-center gap-3">
              <img
                src={BRAND_LOGO_SRC}
                alt="شعار شمسنا الأردن"
                width={56}
                height={56}
                decoding="async"
                className="w-14 h-14 rounded-xl object-cover border border-slate-200"
              />
              <div>
                <div className="text-xs font-bold text-amber-700">
                  شمسنا الأردن · بطاقة التدقيق الهندسي والتعاقدي للمقاولين
                </div>
                <h2 className="font-display text-lg font-extrabold text-slate-900">
                  قائمة فحص مواصفات التركيب والسلامة قبل التوقيع والاستلام
                </h2>
              </div>
            </div>
            <div className="text-left text-xs font-mono-num text-slate-700">
              <div className="font-bold text-slate-900">{systemSizeKwp.toFixed(1)} kWp · {utilityNameAr}</div>
              <div>{projectTitle || 'نسخة معاينة ميدانية'}</div>
            </div>
          </div>

          <div className="border border-slate-300 rounded-xl overflow-hidden">
            <table className="w-full text-[11px] text-right">
              <thead className="bg-slate-900 text-white">
                <tr>
                  <th className="py-2 px-2.5 w-8 text-center">✓</th>
                  <th className="py-2 px-2.5">البند والمواصفة الإلزامية</th>
                  <th className="py-2 px-2.5">التحقق الميداني / التعاقدي</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200">
                {CONTRACTOR_CHECKLIST_ITEMS.map((item, idx) => (
                  <tr key={item.id}>
                    <td className="py-2 px-2.5 text-center font-mono-num font-bold">
                      {checkedIds[item.id] ? '☑' : '☐'}
                    </td>
                    <td className="py-2 px-2.5 font-bold text-slate-900 w-56">
                      {idx + 1}. {item.titleAr}
                    </td>
                    <td className="py-2 px-2.5 text-slate-700 leading-snug">{item.detailAr}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="bg-amber-50 border border-amber-300 rounded-xl p-3 text-[11px] text-slate-800 space-y-1">
            <div className="font-extrabold text-amber-950 flex items-center gap-1">
              <AlertTriangle className="w-3.5 h-3.5" aria-hidden="true" />
              <span>تنبيهات ميدانية حرجة في الأردن:</span>
            </div>
            <p>
              • كابلات DC حصراً XLPO (H1Z2Z2-K) وليست PVC. • المناطق الصخرية (عمّان/البلقاء/الكرك) تتطلب تأريضاً كيميائياً أو متعدد الأقطاب (&lt; 5 Ω). • عند وجود ظل جزئي يُشترط Optimizers أو Micro-inverters. • يُمنع المشي على الألواح وتُثبت أسقف الساندوتش بانل بمسامير EPDM وعزم محدد. • راقب تطبيق الإنتاج وراجع الشركة عند انحراف &gt; 15%.
            </p>
          </div>
        </div>
      )}
    </div>
  );
};

export default ContractorChecklistAndFieldAlerts;

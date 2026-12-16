import React from 'react';
import {
  AlertTriangle,
  ArrowLeft,
  Banknote,
  Cable,
  CheckCircle2,
  ClipboardCheck,
  Info,
  Layers,
  ShieldCheck,
} from 'lucide-react';
import { AccordionCard } from './AccordionCard';
import { PreContractChecklist } from './PreContractChecklist';

interface HomeownerMarketGuideSectionProps {
  onOpenCalculator?: () => void;
  compact?: boolean;
  showPricing?: boolean;
  showQualityIndicators?: boolean;
  showLicensingSteps?: boolean;
}

const TIERED_PRICING_ROWS = [
  {
    tier: 'أنظمة صغيرة (< 3 kW)',
    phase: '1 فاز',
    priceRange: '0.56 – 0.65 JOD/Wp',
    exampleCost: '1,450 – 1,750 د.أ (2.5 kW)',
    note: 'ترتفع تكلفة الواط بسبب المصاريف الثابتة (المخطط SLD، لوحات الحماية، التأريض، المعاملة).',
    tone: 'text-rose-800',
  },
  {
    tier: 'أنظمة منزلية قياسية (3 – 10 kW)',
    phase: '1 فاز أو 3 فاز',
    priceRange: '0.43 – 0.55 JOD/Wp',
    exampleCost: '2,350 – 2,850 د.أ (5 kW)',
    note: 'تسعير السوق الأردني اليوم بألواح Tier-1 N-Type وعاكس صيني معتمد على سطح خرساني (ترتفع مع العواكس الأوروبية أو المظلات المرتفعة).',
    tone: 'text-amber-800',
  },
  {
    tier: 'أنظمة كبيرة وتجارية (> 10 kW)',
    phase: '3 فاز',
    priceRange: '0.34 – 0.42 JOD/Wp',
    exampleCost: '7,000 – 8,400 د.أ (20 kW)',
    note: 'وفورات الحجم (Economies of Scale) تخفض تكلفة كل واط تسليم مفتاح.',
    tone: 'text-emerald-800',
  },
  {
    tier: 'أنظمة هجينة (Hybrid + بطاريات)',
    phase: '1 فاز أو 3 فاز',
    priceRange: '0.72 – 1.05+ JOD/Wp',
    exampleCost: 'تُضاف ~175 – 245 د.أ لكل kWh بطارية',
    note: 'تشمل فرق العاكس الهجين (+350–750 د.أ) وسعة بطاريات LiFePO4 وجهدها (LV / HV).',
    tone: 'text-slate-900',
  },
];

const SYSTEM_COMPARISON_ROWS = [
  {
    feature: 'الربط بالشبكة',
    onGrid: 'متصل بالشبكة (صافي القياس / الفوترة)',
    hybrid: 'متصل بالشبكة + بطاريات ليثيوم',
    offGrid: 'منفصل تماماً عن الشبكة',
  },
  {
    feature: 'عند انقطاع الكهرباء',
    onGrid: 'يتوقف تلقائياً لحماية الفنيين (Anti-Islanding)',
    hybrid: 'يعمل فوراً للأحمال الأساسية عبر ATS',
    offGrid: 'يعمل باستمرار حسب شحن البطاريات',
  },
  {
    feature: 'الحاجة لبطاريات',
    onGrid: 'لا يحتاج بطاريات (الأقل كلفة)',
    hybrid: 'يحتاج بطاريات LiFePO4 (كلفة متوسطة–عالية)',
    offGrid: 'يحتاج بنك بطاريات كبير (الكلفة الأعلى)',
  },
  {
    feature: 'الصيانة والعمر',
    onGrid: 'بسيطة (تنظيف دوري + صيانة العاكس)',
    hybrid: 'متوسطة (فحص البطاريات والتطبيق)',
    offGrid: 'أعلى (إدارة عمق التفريغ DoD والمولد الاحتياطي)',
  },
  {
    feature: 'الاستخدام الأنسب بالأردن',
    onGrid: 'المنازل والمحال المخدومة بكهرباء مستقرة',
    hybrid: 'المناطق ذات الانقطاعات أو الأحمال الحساسة',
    offGrid: 'المزارع النائية والمواقع غير المخدومة بالشبكة',
  },
];

const QUALITY_INDICATORS = [
  {
    num: '01',
    titleAr: 'الألواح الشمسية (Tier-1)',
    badgeText: 'Mono-PERC / TOPCon · >19%',
    descAr:
      'ألواح مصنفة Tier-1 فقط (مثل Jinko وLongi وJA Solar وCanadian Solar)، بكفاءة ≥19% (والموصى به حديثاً ≥20%–22.5%)، معامل حرارة أفضل من -0.35%/°C، وضمان خطي ≥80.2% بعد 25 سنة.',
  },
  {
    num: '02',
    titleAr: 'العواكس (Inverters)',
    badgeText: 'كفاءة >96% · IP65',
    descAr:
      'عواكس معتمدة لدى EMRC وشركات التوزيع (JEPCO/IDECO/EDCO) مثل Huawei وSungrow وGoodWe وDeye، بدرجة حماية IP65 للتركيب الخارجي وتوافق كامل مع Anti-Islanding.',
  },
  {
    num: '03',
    titleAr: 'الكوابل والحماية والتأريض (BOS)',
    badgeText: '6mm² / 10mm² · <5 Ω',
    descAr:
      'كوابل شمسية DC مقاومة للأشعة فوق البنفسجية (6mm² لمسافة <10م، و10mm² لمسافة >10م)، قواطع عزل DC/AC، مانعات صواعق SPD Type 2، قاطع تفاضلي ELCB/RCCB، وتأريض <5 أوم مع لوحات تحذير التغذية المزدوجة.',
  },
];

const LEGAL_STEPS = [
  {
    step: '01',
    titleAr: 'الاستشارة والكشف الميداني',
    descAr:
      'ابدأ بالتقدير الأولي عبر الحاسبة وفق استهلاكك الفعلي (kWh)، ثم نفّذ كشفاً ميدانياً لقياس الظلال وزاوية السقف.',
  },
  {
    step: '02',
    titleAr: 'تقديم الطلب والمخططات',
    descAr:
      'تُقدَّم الوثائق (الهوية، سند الملكية، أحدث فاتورة، ومخطط SLD مختوم من مهندس معتمد) لدى JEPCO أو IDECO أو EDCO.',
  },
  {
    step: '03',
    titleAr: 'التركيب والفحص الفني',
    descAr:
      'تنفيذ التركيب وفق كود الكهرباء الأردني (التأريض، الحماية، لوحات التحذير)، ثم فحص فريق شركة التوزيع.',
  },
  {
    step: '04',
    titleAr: 'العداد الثنائي والتشغيل',
    descAr:
      'تركيب العداد الذكي ثنائي الاتجاه (Bi-directional Meter) وتفعيل المقاصة الرسمية لبدء التوفير الفعلي.',
  },
];

const QUOTE_RED_FLAGS = [
  {
    num: '01',
    titleAr: 'عدم تحديد موديل الإنفيرتر أو مدة الكفالة',
    riskAr: 'خطر تركيب إنفيرتر رخيص أو غير معتمد لدى شركة التوزيع يفقد كفاءته سريعاً دون ضمان محلي.',
    askAr: 'ماذا تسأل؟ «ما رقم الموديل الدقيق للإنفيرتر؟ وكم سنة كفالة المصنع ومن الوكيل المعتمد في الأردن؟»',
  },
  {
    num: '02',
    titleAr: 'استخدام حديد عادي غير مجلفن (أو غياب SS316 في العقبة)',
    riskAr: 'يصدأ الهيكل خلال 2–5 سنوات تحت الأمطار والرطوبة وقد يهدد سلامة السطح وتثبيت الألواح.',
    askAr: 'ماذا تسأل؟ «هل الهيكل ألمنيوم 6005-T5 أو حديد مجلفن على الساخن HDG ≥ 85µm وبراغي SS304/SS316؟»',
  },
  {
    num: '03',
    titleAr: 'غياب قواطع حماية التيار المستمر (DC Breakers 1000V)',
    riskAr: 'غياب قاطع DC مخصص يرفع خطر القوس الكهربائي والحرائق ويمنع فنيي الصيانة من العزل الآمن.',
    askAr: 'ماذا تسأل؟ «هل يشمل العرض لوحة حماية DC بقواطع 2-Pole 1000V DC مخصصة لكل سلسلة؟»',
  },
  {
    num: '04',
    titleAr: 'إهمال مانع الصواعق المزدوج (SPD Type 2 DC & AC)',
    riskAr: 'ضربة برق أو ارتفاع جهد مفاجئ في الشبكة قد يتلف العاكس بالكامل خارج تغطية الضمان.',
    askAr: 'ماذا تسأل؟ «هل تتضمن اللوحات مانعات صواعق Type 2 لجهتي DC و AC موصولة بأرضي < 5 أوم؟»',
  },
  {
    num: '05',
    titleAr: 'سعر أقل من 0.39 JOD/Wp للأنظمة المنزلية (3–10 kW)',
    riskAr: 'المتوسط الهندسي المعتمد اليوم في الأردن هو 0.43–0.55 د.أ/واط (ويصل إلى 0.65 للأنظمة <3 kW)؛ السعر المنخفض بشكل مريب يعني غالباً ألواحاً درجة ثانية أو كوابل مقلدة أو غياب قواطع SPD والتأريض ورسوم المعاملة.',
    askAr: 'ماذا تسأل؟ «هل السعر يشمل ألواح Tier-1 N-Type، لوحات الحماية والتأريض، كوابل 6mm²/10mm²، مخطط SLD المختوم، والعداد ثنائي الاتجاه؟»',
  },
];

export const HomeownerMarketGuideSection: React.FC<HomeownerMarketGuideSectionProps> = ({
  onOpenCalculator,
  compact = false,
  showPricing = true,
  showQualityIndicators = true,
  showLicensingSteps = true,
}) => {
  return (
    <div className="space-y-4" dir="rtl">
      {/* 1. جدول التسعير المتدرج وفترة الاسترداد الواقعية */}
      {showPricing && (
        <div className="bg-white border border-slate-200 rounded-2xl p-6 sm:p-8 space-y-5">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="space-y-1">
              <div className="flex items-center gap-2 text-xs font-bold text-amber-700">
                <Banknote className="w-4 h-4 shrink-0" aria-hidden="true" />
                <span>دليل العميل والسوق · التسعير المتدرج حسب القدرة</span>
              </div>
              <h3 className="font-display text-lg sm:text-xl font-extrabold text-slate-900">
                كم يكلف النظام الشمسي في الأردن؟ (جدول التسعير المتدرج 2026)
              </h3>
            </div>
            {onOpenCalculator && (
              <button
                type="button"
                onClick={onOpenCalculator}
                className="inline-flex items-center justify-center gap-2 px-4 py-2.5 text-xs sm:text-sm font-extrabold text-slate-950 bg-amber-400 hover:bg-amber-500 rounded-xl transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <span>احسب نظامك بدقة</span>
                <ArrowLeft className="w-4 h-4" aria-hidden="true" />
              </button>
            )}
          </div>

          <p className="text-xs sm:text-sm text-slate-700 leading-relaxed">
            لا يوجد سعر واحد ثابت لكل الأنظمة؛ فالأنظمة الصغيرة (<span dir="ltr" className="font-mono-num font-bold">&lt; 3 kW</span>)
            تكلف أكثر لكل واط بسبب التكاليف الثابتة (المخططات، الفحص، القواطع، التمديدات)، بينما تنخفض التكلفة للواط كلما كبرت القدرة.
            استخدم الحاسبة للحصول على رقم ديناميكي يعكس استهلاكك الفعلي (kWh) وشريحتك:
          </p>

          <div className="overflow-x-auto border border-slate-200 rounded-xl">
            <table className="w-full text-xs sm:text-sm text-right border-collapse">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200 text-slate-700">
                  <th className="py-3 px-4 font-extrabold">الفئة / القدرة</th>
                  <th className="py-3 px-4 font-extrabold whitespace-nowrap">الطور الكهربائي</th>
                  <th className="py-3 px-4 font-extrabold whitespace-nowrap">السعر التقديري / واط</th>
                  <th className="py-3 px-4 font-extrabold whitespace-nowrap">مثال عملي</th>
                  <th className="py-3 px-4 font-extrabold">تفسير السعر</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 text-slate-700">
                {TIERED_PRICING_ROWS.map((row) => (
                  <tr key={row.tier} className="hover:bg-slate-50/70 transition-colors">
                    <td className="py-3 px-4 font-extrabold text-slate-900 whitespace-nowrap">
                      {row.tier}
                    </td>
                    <td className="py-3 px-4 whitespace-nowrap">{row.phase}</td>
                    <td
                      dir="ltr"
                      className={`py-3 px-4 font-mono-num tabular-nums font-extrabold text-right whitespace-nowrap ${row.tone}`}
                    >
                      {row.priceRange}
                    </td>
                    <td className="py-3 px-4 font-mono-num tabular-nums whitespace-nowrap text-slate-800">
                      {row.exampleCost}
                    </td>
                    <td className="py-3 px-4 text-xs leading-relaxed">{row.note}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Transparent Payback & Assumptions Note */}
          <div className="bg-amber-50/70 border border-amber-200 rounded-xl p-4 sm:p-5 space-y-2.5">
            <div className="flex items-center gap-2 text-xs sm:text-sm font-extrabold text-amber-900">
              <Info className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span>لماذا تختلف فترة الاسترداد من نظام لآخر؟ (3 – 10+ سنوات حسب الظروف)</span>
            </div>
            <p className="text-xs sm:text-sm text-slate-800 leading-relaxed">
              لا يمكن تعميم رقم موحّد للاسترداد؛ فهي تعتمد مباشرة على <strong>شريحة التعرفة الكهربائية EMRC</strong>{' '}
              (مدعوم 50/100/200 فلس أم غير مدعوم 120–150 فلس أم تجاري)، و<strong>نسبة الاستهلاك النهاري المباشر</strong>{' '}
              ضمن نظام صافي الفوترة (تصدير 45 فلس منزلي)، و<strong>نوع القطع والإنفيرتر والهيكل</strong>{' '}
              (On-Grid قياسي مقابل أوروبي أو مظلة أو هجين ببطاريات)، إضافة لتكاليف الصيانة واستبدال العاكس في السنة 12.
              قد تسترد الأنظمة التجارية أو الشرائح المنزلية العليا تكلفتها خلال <strong>2.5 – 4.5 سنوات</strong>، بينما تتراوح للشرائح المدعومة المتوسطة أو الأنظمة الهجينة بين <strong>5.5 – 9+ سنوات</strong>.
            </p>
            <div
              className={`grid grid-cols-2 ${compact ? 'md:grid-cols-4' : 'sm:grid-cols-4'} gap-2.5 pt-1 text-[11px] sm:text-xs`}
            >
              <div className="bg-white border border-amber-200/80 rounded-lg px-3 py-2">
                <div className="text-slate-500">خسائر الحرارة صيفاً</div>
                <div className="font-mono-num font-bold text-slate-900">6% – 10% (ديناميكي)</div>
              </div>
              <div className="bg-white border border-amber-200/80 rounded-lg px-3 py-2">
                <div className="text-slate-500">الغبار والأتربة</div>
                <div className="font-mono-num font-bold text-slate-900">4% – 6% سنوياً</div>
              </div>
              <div className="bg-white border border-amber-200/80 rounded-lg px-3 py-2">
                <div className="text-slate-500">كفاءة العاكس والأسلاك</div>
                <div className="font-mono-num font-bold text-slate-900">96%–98% / ~2%</div>
              </div>
              <div className="bg-white border border-amber-200/80 rounded-lg px-3 py-2">
                <div className="text-slate-500">تدهور الألواح والعاكس</div>
                <div className="font-mono-num font-bold text-slate-900">~0.5%/سنة + استبدال</div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* 2. مقارنة واضحة بين أنظمة الطاقة الشمسية */}
      <AccordionCard
        defaultOpen={!compact}
        icon={<Layers className="w-4 h-4 text-slate-800" aria-hidden="true" />}
        title="مقارنة واضحة: On-Grid مقابل Hybrid مقابل Off-Grid"
        subtitle="الفرق في العمل عند انقطاع الكهرباء، الحاجة للبطاريات، والتكلفة الأنسب لحالتك"
        meta="3 أنظمة رئيسية"
      >
        <div className="overflow-x-auto border border-slate-200 rounded-xl">
          <table className="w-full text-xs sm:text-sm text-right border-collapse">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-200 text-slate-800">
                <th className="py-3 px-4 font-extrabold">معيار المقارنة</th>
                <th className="py-3 px-4 font-extrabold text-emerald-800">متصل بالشبكة (On-Grid)</th>
                <th className="py-3 px-4 font-extrabold text-amber-800">هجين (Hybrid)</th>
                <th className="py-3 px-4 font-extrabold text-slate-800">منفصل (Off-Grid)</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200 text-slate-700">
              {SYSTEM_COMPARISON_ROWS.map((row) => (
                <tr key={row.feature} className="hover:bg-slate-50/70 transition-colors">
                  <td className="py-3 px-4 font-bold text-slate-900 whitespace-nowrap">
                    {row.feature}
                  </td>
                  <td className="py-3 px-4 leading-relaxed">{row.onGrid}</td>
                  <td className="py-3 px-4 leading-relaxed">{row.hybrid}</td>
                  <td className="py-3 px-4 leading-relaxed">{row.offGrid}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </AccordionCard>

      {/* 3. معايير الجودة الدنيا للمعدات والكوابل والحماية */}
      {showQualityIndicators && (
        <AccordionCard
          defaultOpen={!showPricing}
          icon={<ShieldCheck className="w-4 h-4 text-emerald-700" aria-hidden="true" />}
          title="معايير الجودة الدنيا للمعدات والكوابل والحماية (Quality Checklist)"
          subtitle="الألواح Tier-1، العواكس المعتمدة >96% IP65، مقاطع الكوابل 6mm²/10mm²، والتأريض <5 Ω"
          meta="3 ركائز إلزامية"
        >
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {QUALITY_INDICATORS.map((item) => (
              <div
                key={item.num}
                className="bg-slate-50 border border-slate-200 rounded-xl p-5 space-y-2.5"
              >
                <div className="flex items-center justify-between gap-2 text-xs">
                  <span className="font-mono-num font-extrabold text-amber-700">{item.num}.</span>
                  <span dir="ltr" className="font-mono-num font-bold text-emerald-800">
                    {item.badgeText}
                  </span>
                </div>
                <h4 className="font-display text-sm sm:text-base font-extrabold text-slate-900">
                  {item.titleAr}
                </h4>
                <p className="text-xs sm:text-sm text-slate-700 leading-relaxed">{item.descAr}</p>
              </div>
            ))}
          </div>

          <div className="mt-3 bg-slate-900 text-slate-100 rounded-xl p-4 flex flex-col sm:flex-row sm:items-center gap-3 text-xs leading-relaxed">
            <Cable className="w-5 h-5 text-amber-400 shrink-0" aria-hidden="true" />
            <div>
              <strong className="text-amber-300">اشتراطات السلامة الإلزامية (كود الكهرباء الأردني):</strong>{' '}
              قواطع فصل <span dir="ltr" className="font-mono-num font-bold">DC/AC Isolators</span>، مانعات ارتفاع جهد{' '}
              <span dir="ltr" className="font-mono-num font-bold">SPD Type 2</span>، قاطع حماية تسرب أرضي{' '}
              <span dir="ltr" className="font-mono-num font-bold">ELCB/RCCB</span>، تأريض مستقل أقل من{' '}
              <span className="font-mono-num font-bold">5 Ω</span>، مانعة صواعق عند الحاجة، ولوحات تحذير وجود مصدر تغذية مزدوج (Dual Power Supply).
            </div>
          </div>
        </AccordionCard>
      )}

      {/* 4. خطوات الترخيص والربط */}
      {showLicensingSteps && (
        <AccordionCard
          defaultOpen={!showPricing}
          icon={<ClipboardCheck className="w-4 h-4 text-amber-600" aria-hidden="true" />}
          title="خطوات الترخيص والربط القانوني (JEPCO / IDECO / EDCO)"
          subtitle="من الكشف الميداني ومخطط SLD المختوم وحتى تركيب العداد الذكي ثنائي الاتجاه"
          meta="4 خطوات رئيسية"
        >
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {LEGAL_STEPS.map((st) => (
              <div
                key={st.step}
                className="bg-slate-50 border border-slate-200 rounded-xl p-4 space-y-2"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="font-mono-num text-xs font-extrabold text-amber-700">
                    الخطوة {st.step}
                  </span>
                  <CheckCircle2 className="w-4 h-4 text-emerald-700 shrink-0" aria-hidden="true" />
                </div>
                <div className="font-display text-sm font-extrabold text-slate-900">{st.titleAr}</div>
                <p className="text-xs text-slate-600 leading-relaxed">{st.descAr}</p>
              </div>
            ))}
          </div>
        </AccordionCard>
      )}

      {/* 5. 5 علامات تحذيرية في عروض أسعار الطاقة الشمسية (Red Flags) */}
      <AccordionCard
        defaultOpen={!compact}
        icon={<AlertTriangle className="w-4 h-4 text-rose-700" aria-hidden="true" />}
        title="5 علامات تحذيرية في عروض أسعار الطاقة الشمسية (Red Flags)"
        subtitle="بنود لا يجوز التغاضي عنها قبل التوقيع لتفادي المعدات الضعيفة أو التكاليف المخفية"
        meta="5 فحوصات إلزامية"
      >
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
          {QUOTE_RED_FLAGS.map((flag, idx) => (
            <div
              key={flag.num}
              className={`bg-rose-50/40 border border-rose-200 rounded-xl p-4 space-y-2 ${
                idx === QUOTE_RED_FLAGS.length - 1 ? 'md:col-span-2' : ''
              }`}
            >
              <div className="flex items-center justify-between gap-2">
                <span className="font-mono-num text-xs font-extrabold text-rose-800">
                  تنبيه {flag.num}
                </span>
                <span className="text-[11px] font-bold text-rose-700">علامة تحذيرية</span>
              </div>
              <h4 className="font-display text-sm font-extrabold text-slate-900">
                {flag.titleAr}
              </h4>
              <p className="text-xs text-slate-700 leading-relaxed">{flag.riskAr}</p>
              <div className="bg-white border border-rose-200/80 rounded-lg px-3 py-2 text-xs font-semibold text-slate-900">
                {flag.askAr}
              </div>
            </div>
          ))}
        </div>
      </AccordionCard>

      {/* 6. قائمة تحقق العميل التفاعلية قبل التعاقد */}
      {!compact && <PreContractChecklist />}
    </div>
  );
};

export default HomeownerMarketGuideSection;

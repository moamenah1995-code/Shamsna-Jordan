import React, { useMemo, useState } from 'react';
import {
  ArrowLeft,
  BatteryCharging,
  Calculator,
  Compass,
  Database,
  Factory,
  Gauge,
  MapPin,
  PackageCheck,
  ShieldCheck,
  Sun,
  TrendingUp,
} from 'lucide-react';
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import onGridRooftopImg from '../assets/images/jordan_ongrid_rooftop_1796558217323.jpg';
import hybridBatteryImg from '../assets/images/jordan_hybrid_battery_1796558218063.jpg';
import commercialHangarImg from '../assets/images/jordan_commercial_hangar_1796558219014.jpg';
import { JORDAN_GOVERNORATES } from '../data/jordanSolarData';

interface HomeOverviewPageProps {
  onStartCalculator: () => void;
  onEnterServices: () => void;
}

interface RealSystemCard {
  id: string;
  title: string;
  subtitle: string;
  specLine: string;
  image: string;
  alt: string;
  icon: React.ComponentType<{ className?: string; 'aria-hidden'?: boolean }>;
  featured?: boolean;
}

const REAL_SYSTEM_CARDS: RealSystemCard[] = [
  {
    id: 'ongrid-home',
    title: 'أنظمة منزلية متصلة بالشبكة (On-Grid)',
    subtitle: 'أسطح حجرية وإسمنتية في عمّان والمدن الأردنية',
    specLine: '3.6 – 12 kWp · صافي الفوترة (JEPCO / IDECO / EDCO)',
    image: onGridRooftopImg,
    alt: 'منظومة طاقة شمسية منزلية متصلة بالشبكة على سطح حجري في عمّان، الأردن',
    icon: Sun,
    featured: true,
  },
  {
    id: 'hybrid-storage',
    title: 'أنظمة هجينة مع تخزين LiFePO4',
    subtitle: 'استمرارية كهرباء وحماية للأحمال الحساسة',
    specLine: 'بطاريات 51.2V / HV · كفالة 6,000+ دورة شحن',
    image: hybridBatteryImg,
    alt: 'عاكس هجين مع بطاريات ليثيوم LiFePO4 ولوحة حماية كهربائية منظمة',
    icon: BatteryCharging,
  },
  {
    id: 'commercial-3phase',
    title: 'أنظمة تجارية وصناعية (3 فاز)',
    subtitle: 'هناجر ومستودعات ومصانع بألواح ثنائية الوجه',
    specLine: '30 – 500 kWp · عائد استثماري مرتفع للقطاع الإنتاجي',
    image: commercialHangarImg,
    alt: 'منظومة طاقة شمسية تجارية وصناعية فوق سطح هنجر معدني في الأردن',
    icon: Factory,
  },
];

const CORE_CAPABILITIES = [
  {
    id: 'calc',
    icon: Calculator,
    title: 'تحجيم فوري بتعرفة الأردن',
    desc: 'تقديرات هندسية عالية الدقة لسعة الألواح والعاكس وفق شرائح EMRC وحدود 1 و3 فاز.',
  },
  {
    id: 'engineer',
    icon: Compass,
    title: 'نظام المهندس (5 مراحل)',
    desc: 'فحص الخرائط والجهد البارد Voc ومقارنة البطاريات وإعداد جدول الكميات BOQ.',
  },
  {
    id: 'bos',
    icon: PackageCheck,
    title: 'مكونات BOS والبطاريات',
    desc: 'مواصفات الهياكل والكابلات والقواطع وأوراق بيانات بطاريات السوق الأردني.',
  },
  {
    id: 'report',
    icon: ShieldCheck,
    title: 'تقرير جدوى PDF موثق',
    desc: 'دراسة 25 عاماً وجدول صيانة حسب محافظتك للمقارنة العادلة قبل التعاقد.',
  },
];

const FEATURED_GOV_IDS = ['aqaba', 'maan', 'tafilah', 'karak', 'zarqa', 'amman', 'irbid', 'ajloun'];

export const HomeOverviewPage: React.FC<HomeOverviewPageProps> = ({
  onStartCalculator,
  onEnterServices,
}) => {
  const [heroImgFailed, setHeroImgFailed] = useState(false);
  const [failedSystemImages, setFailedSystemImages] = useState<Record<string, boolean>>({});

  const irradianceChartData = useMemo(
    () =>
      FEATURED_GOV_IDS.map((id) => JORDAN_GOVERNORATES.find((g) => g.id === id))
        .filter((g): g is NonNullable<typeof g> => Boolean(g))
        .map((gov) => ({
          name: gov.nameAr,
          psh: gov.psh,
          annualIrradiance: gov.avgAnnualIrradianceKwhM2,
          utility: gov.utilityId,
          tilt: gov.optimalTiltDeg,
        })),
    []
  );

  // Typical 5 kWp On-Grid home system in Jordan (PR = 81%, PSH = 5.4, ~2,550 JOD CAPEX)
  const roiTrajectoryData = useMemo(() => {
    const initialCost = 2550;
    const annualBaseSavings = 740;
    const degradationRate = 0.005;
    let cumulativeNet = -initialCost;
    const points: Array<{ yearLabel: string; yearNum: number; netCashJod: number }> = [
      { yearLabel: 'التأسيس', yearNum: 0, netCashJod: -initialCost },
    ];
    for (let yr = 1; yr <= 25; yr++) {
      const yrSavings = annualBaseSavings * Math.pow(1 - degradationRate, yr - 1);
      cumulativeNet += yrSavings;
      if (yr === 1 || yr === 3 || yr === 4 || yr % 5 === 0) {
        points.push({
          yearLabel: `${yr}`,
          yearNum: yr,
          netCashJod: Math.round(cumulativeNet),
        });
      }
    }
    return points;
  }, []);

  return (
    <div dir="rtl" className="bg-white">
      {/* 1. Visual Hero with One Dominant Primary CTA */}
      <section className="border-b border-slate-200">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 py-10 lg:py-14">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-center">
            <div className="lg:col-span-6 space-y-6">
              <div className="inline-flex items-center gap-2 text-xs sm:text-sm font-semibold text-amber-700">
                <Sun className="w-4 h-4 shrink-0" aria-hidden="true" />
                <span>منصة شمسنا الأردن · لجميع محافظات المملكة</span>
              </div>

              <h1 className="font-display text-3xl sm:text-4xl lg:text-[2.75rem] font-extrabold text-slate-900 leading-[1.2] tracking-tight text-balance">
                اعرف حجم منظومتك الشمسية وعائدها خلال دقيقة
              </h1>

              <p className="text-base sm:text-lg text-slate-600 leading-relaxed max-w-lg">
                تقديرات هندسية عالية الدقة وفق تعرفة الكهرباء الأردنية، مع مواصفات القطع وخطة الصيانة
                لمحافظتك قبل الكشف الميداني.
              </p>

              {/* Single Dominant Primary CTA + Quiet Secondary Link */}
              <div className="space-y-3 pt-1">
                <div>
                  <button
                    type="button"
                    onClick={onStartCalculator}
                    className="inline-flex items-center justify-center gap-3 w-full sm:w-auto px-8 py-4 text-base sm:text-lg font-extrabold text-slate-950 bg-amber-400 hover:bg-amber-500 active:scale-[0.98] rounded-xl shadow-sm transition-all whitespace-nowrap cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-600"
                  >
                    <Calculator className="w-5 h-5 shrink-0" aria-hidden="true" />
                    <span>احسب حجم نظامك خلال دقيقة</span>
                    <ArrowLeft className="w-5 h-5 shrink-0" aria-hidden="true" />
                  </button>
                </div>

                <div>
                  <button
                    type="button"
                    onClick={onEnterServices}
                    className="inline-flex items-center gap-1.5 text-sm font-semibold text-slate-600 hover:text-slate-900 underline underline-offset-4 decoration-slate-300 hover:decoration-amber-500 transition-colors cursor-pointer"
                  >
                    <span>أو استعرض جميع أقسام وخدمات المنصة (9 خدمات)</span>
                    <ArrowLeft className="w-3.5 h-3.5" aria-hidden="true" />
                  </button>
                </div>
              </div>

              {/* Compact Visual Metric Bar */}
              <div className="pt-5 border-t border-slate-100 grid grid-cols-2 sm:grid-cols-4 gap-4">
                <div className="flex items-start gap-2.5">
                  <MapPin className="w-4 h-4 text-amber-600 mt-1 shrink-0" aria-hidden="true" />
                  <div>
                    <div className="font-mono-num text-base font-extrabold text-slate-900">
                      12 محافظة
                    </div>
                    <div className="text-[11px] text-slate-500">إشعاع ومناخ محلي</div>
                  </div>
                </div>

                <div className="flex items-start gap-2.5">
                  <Gauge className="w-4 h-4 text-emerald-600 mt-1 shrink-0" aria-hidden="true" />
                  <div>
                    <div className="font-mono-num text-base font-extrabold text-emerald-700">
                      PR 75%–85%
                    </div>
                    <div className="text-[11px] text-slate-500">افتراضي 81%</div>
                  </div>
                </div>

                <div className="flex items-start gap-2.5">
                  <TrendingUp className="w-4 h-4 text-amber-600 mt-1 shrink-0" aria-hidden="true" />
                  <div>
                    <div className="font-mono-num text-base font-extrabold text-slate-900">
                      25 سنة
                    </div>
                    <div className="text-[11px] text-slate-500">تدفق نقدي واسترداد</div>
                  </div>
                </div>

                <div className="flex items-start gap-2.5">
                  <Database className="w-4 h-4 text-slate-600 mt-1 shrink-0" aria-hidden="true" />
                  <div>
                    <div className="font-mono-num text-xs sm:text-sm font-extrabold text-slate-900 leading-tight">
                      PVGIS 5.3
                    </div>
                    <div className="text-[11px] text-slate-500">Global Solar Atlas</div>
                  </div>
                </div>
              </div>
            </div>

            <div className="lg:col-span-6">
              <div className="relative h-72 sm:h-96 lg:h-[430px] rounded-2xl overflow-hidden border border-slate-200 bg-slate-100">
                {!heroImgFailed ? (
                  <img
                    src={onGridRooftopImg}
                    alt="منظومة ألواح شمسية فعلية مركبة على سطح منزل حجري في عمّان، الأردن"
                    width={1200}
                    height={900}
                    decoding="async"
                    fetchPriority="high"
                    referrerPolicy="no-referrer"
                    onError={() => setHeroImgFailed(true)}
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <div className="w-full h-full flex flex-col items-center justify-center bg-gradient-to-br from-amber-50 via-slate-100 to-emerald-50 p-6 text-center">
                    <Sun className="w-12 h-12 text-amber-500 mb-3" aria-hidden="true" />
                    <p className="font-display font-bold text-slate-800">
                      منظومات الطاقة الشمسية السكنية والتجارية في الأردن
                    </p>
                  </div>
                )}
                <div className="absolute inset-0 bg-gradient-to-t from-slate-950/75 via-slate-950/10 to-transparent pointer-events-none" />
                <div className="absolute bottom-0 inset-x-0 p-5 text-white flex items-end justify-between gap-4">
                  <div>
                    <p className="text-xs text-amber-300 font-semibold mb-0.5">
                      مصدر بيانات الإشعاع: PVGIS 5.3 / Global Solar Atlas
                    </p>
                    <p className="text-sm font-medium text-white/95">
                      متوافقة مع أنظمة JEPCO و IDECO و EDCO
                    </p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 2. Real Solar System Visual Gallery */}
      <section className="py-12 sm:py-14 bg-slate-50 border-b border-slate-200">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
            <div>
              <span className="text-xs font-bold text-amber-700">أنظمة واقعية في السوق الأردني</span>
              <h2 className="font-display text-2xl font-extrabold text-slate-900 mt-1">
                اختر نوع المنظومة المناسبة لمبناك
              </h2>
            </div>
            <p className="text-xs sm:text-sm text-slate-500">
              نماذج التركيب الفعلية التي تغطيها الحاسبة ودليل المواصفات
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
            {REAL_SYSTEM_CARDS.map((card) => {
              const Icon = card.icon;
              const isBroken = Boolean(failedSystemImages[card.id]);
              return (
                <div
                  key={card.id}
                  className="bg-white border border-slate-200 rounded-2xl overflow-hidden flex flex-col"
                >
                  <div className="relative aspect-[4/3] bg-slate-100 overflow-hidden">
                    {!isBroken ? (
                      <img
                        src={card.image}
                        alt={card.alt}
                        loading="lazy"
                        decoding="async"
                        referrerPolicy="no-referrer"
                        onError={() =>
                          setFailedSystemImages((prev) => ({ ...prev, [card.id]: true }))
                        }
                        className="w-full h-full object-cover"
                      />
                    ) : (
                      <div className="w-full h-full flex flex-col items-center justify-center bg-gradient-to-br from-slate-100 to-amber-50 p-4 text-center">
                        <Icon className="w-10 h-10 text-amber-600 mb-2" aria-hidden />
                        <span className="text-xs font-bold text-slate-700">{card.title}</span>
                      </div>
                    )}
                  </div>

                  <div className="p-5 flex-1 flex flex-col justify-between gap-3">
                    <div>
                      <div className="flex items-center gap-2 text-amber-700 mb-1.5">
                        <Icon className="w-4 h-4 shrink-0" aria-hidden />
                        <span className="text-xs font-bold">{card.subtitle}</span>
                      </div>
                      <h3 className="font-display text-base sm:text-lg font-extrabold text-slate-900">
                        {card.title}
                      </h3>
                    </div>
                    <div className="pt-3 border-t border-slate-100 text-xs font-mono-num font-semibold text-slate-600">
                      {card.specLine}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* 3. Visual Data & ROI Charts */}
      <section className="py-12 sm:py-14 bg-white border-b border-slate-200">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
            <div>
              <span className="text-xs font-bold text-amber-700">مؤشرات بصرية موثقة</span>
              <h2 className="font-display text-2xl font-extrabold text-slate-900 mt-1">
                الإشعاع الشمسي حسب المحافظة ومسار العائد المالي
              </h2>
            </div>
            <p className="text-xs text-slate-500">
              مصدر البيانات: <span className="font-mono-num font-bold text-slate-700">PVGIS 5.3 / Global Solar Atlas</span> · معامل الأداء <span className="font-mono-num font-bold text-slate-700">PR = 81%</span>
            </p>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            {/* Governorate Peak Sun Hours Bar Chart */}
            <div className="lg:col-span-7 bg-slate-50 border border-slate-200 rounded-2xl p-5 sm:p-6">
              <div className="flex items-center justify-between gap-2 mb-4">
                <div>
                  <h3 className="font-display text-base font-extrabold text-slate-900">
                    ساعات الذروة الشمسية اليومية (PSH) في محافظات الأردن
                  </h3>
                  <p className="text-xs text-slate-500 mt-0.5">
                    مرّر على الأعمدة لمقارنة الإشعاع السنوي وزاوية الميل المثلى
                  </p>
                </div>
                <span className="font-mono-num text-xs font-bold text-amber-700 whitespace-nowrap">
                  5.2 – 6.1 ساعة/يوم
                </span>
              </div>

              <div className="h-64 w-full" dir="ltr">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart
                    data={irradianceChartData}
                    margin={{ top: 10, right: 8, left: -16, bottom: 4 }}
                  >
                    <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
                    <XAxis
                      dataKey="name"
                      tick={{ fontSize: 11, fill: '#334155', fontWeight: 600 }}
                      axisLine={{ stroke: '#cbd5e1' }}
                      tickLine={false}
                    />
                    <YAxis
                      domain={[4.5, 6.4]}
                      tick={{ fontSize: 11, fill: '#64748b' }}
                      axisLine={false}
                      tickLine={false}
                    />
                    <Tooltip
                      cursor={{ fill: '#f1f5f9' }}
                      contentStyle={{
                        backgroundColor: '#0f172a',
                        border: 'none',
                        borderRadius: '12px',
                        color: '#f8fafc',
                        fontSize: '12px',
                        direction: 'rtl',
                        textAlign: 'right',
                      }}
                      formatter={(value: unknown, _name: unknown, props: { payload?: { annualIrradiance?: number; tilt?: number; utility?: string } }) => [
                        `${value} ساعة/يوم · ${props.payload?.annualIrradiance ?? ''} kWh/m²/سنة (زاوية ${props.payload?.tilt ?? 30}° · ${props.payload?.utility ?? ''})`,
                        'الذروة الشمسية',
                      ]}
                    />
                    <Bar dataKey="psh" radius={[6, 6, 0, 0]} maxBarSize={36}>
                      {irradianceChartData.map((entry, idx) => (
                        <Cell
                          key={entry.name}
                          fill={idx < 2 ? '#d97706' : idx < 5 ? '#f59e0b' : '#0f172a'}
                        />
                      ))}
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>

            {/* 25-Year Cumulative Net Savings Chart */}
            <div className="lg:col-span-5 bg-slate-50 border border-slate-200 rounded-2xl p-5 sm:p-6">
              <div className="flex items-center justify-between gap-2 mb-4">
                <div>
                  <h3 className="font-display text-base font-extrabold text-slate-900">
                    مسار استرداد نظام 5 kWp نموذجي (25 سنة)
                  </h3>
                  <p className="text-xs text-slate-500 mt-0.5">
                    صافي الوفورات التراكمية بالدينار (تقدير هندسي أولي · PR 81%)
                  </p>
                </div>
                <span className="font-mono-num text-xs font-bold text-emerald-700 whitespace-nowrap">
                  ~3.5 سنوات
                </span>
              </div>

              <div className="h-64 w-full" dir="ltr">
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart
                    data={roiTrajectoryData}
                    margin={{ top: 10, right: 12, left: -6, bottom: 4 }}
                  >
                    <defs>
                      <linearGradient id="homeRoiGrad" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="#10b981" stopOpacity={0.35} />
                        <stop offset="95%" stopColor="#10b981" stopOpacity={0.02} />
                      </linearGradient>
                    </defs>
                    <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
                    <XAxis
                      dataKey="yearLabel"
                      tick={{ fontSize: 11, fill: '#334155', fontWeight: 600 }}
                      axisLine={{ stroke: '#cbd5e1' }}
                      tickLine={false}
                    />
                    <YAxis
                      tick={{ fontSize: 11, fill: '#64748b' }}
                      axisLine={false}
                      tickLine={false}
                    />
                    <ReferenceLine y={0} stroke="#0f172a" strokeDasharray="4 4" />
                    <Tooltip
                      contentStyle={{
                        backgroundColor: '#0f172a',
                        border: 'none',
                        borderRadius: '12px',
                        color: '#f8fafc',
                        fontSize: '12px',
                        direction: 'rtl',
                        textAlign: 'right',
                      }}
                      formatter={(value: unknown) => [
                        `${Number(value).toLocaleString()} دينار`,
                        'صافي التدفق التراكمي',
                      ]}
                      labelFormatter={(label) =>
                        label === 'التأسيس' ? 'سنة التركيب (0)' : `السنة ${label}`
                      }
                    />
                    <Area
                      type="monotone"
                      dataKey="netCashJod"
                      stroke="#059669"
                      strokeWidth={2.5}
                      fill="url(#homeRoiGrad)"
                    />
                  </AreaChart>
                </ResponsiveContainer>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 4. Concise Icon-Driven Platform Capabilities + Single Closing CTA */}
      <section className="bg-slate-50 py-12 sm:py-14">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 space-y-8">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
            <div>
              <span className="text-xs font-bold text-amber-700">مختصر المنصة</span>
              <h2 className="font-display text-2xl font-extrabold text-slate-900 mt-1">
                أدوات هندسية مصممة لاتخاذ قرار واضح
              </h2>
            </div>

            <button
              type="button"
              onClick={onEnterServices}
              className="inline-flex items-center gap-1.5 text-sm font-bold text-slate-700 hover:text-slate-900 cursor-pointer self-start sm:self-auto"
            >
              <span>تصفح الأقسام الثمانية</span>
              <ArrowLeft className="w-4 h-4 text-amber-600" aria-hidden="true" />
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {CORE_CAPABILITIES.map((item) => {
              const Icon = item.icon;
              return (
                <div
                  key={item.id}
                  className="bg-white border border-slate-200 rounded-2xl p-5 space-y-3"
                >
                  <div className="w-10 h-10 rounded-xl bg-amber-50 border border-amber-200 flex items-center justify-center text-amber-700">
                    <Icon className="w-5 h-5" aria-hidden="true" />
                  </div>
                  <h3 className="font-display text-base font-extrabold text-slate-900">
                    {item.title}
                  </h3>
                  <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">{item.desc}</p>
                </div>
              );
            })}
          </div>

          {/* Final Single Conversion CTA */}
          <div className="bg-slate-900 text-white rounded-2xl p-6 sm:p-8 flex flex-col sm:flex-row sm:items-center justify-between gap-5">
            <div className="space-y-1">
              <h3 className="font-display text-xl sm:text-2xl font-extrabold">
                جاهز لمعرفة حجم وتكلفة منظومتك الشمسية؟
              </h3>
              <p className="text-xs sm:text-sm text-slate-300">
                أدخل قيمة فاتورتك أو استهلاكك واحصل على تقدير هندسي عالي الدقة مع خطة الصيانة خلال دقيقة.
              </p>
            </div>
            <button
              type="button"
              onClick={onStartCalculator}
              className="inline-flex items-center justify-center gap-2.5 px-7 py-3.5 text-sm sm:text-base font-extrabold text-slate-950 bg-amber-400 hover:bg-amber-500 active:scale-[0.98] rounded-xl transition-all whitespace-nowrap shrink-0 cursor-pointer"
            >
              <span>ابدأ الحساب الآن</span>
              <ArrowLeft className="w-4 h-4" aria-hidden="true" />
            </button>
          </div>
        </div>
      </section>
    </div>
  );
};

export default HomeOverviewPage;

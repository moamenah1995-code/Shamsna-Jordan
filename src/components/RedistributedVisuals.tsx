import React, { useMemo, useState } from 'react';
import { BatteryCharging, Factory, Sun } from 'lucide-react';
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
import onGridRooftopImg from '../assets/images/jordan_ongrid_rooftop_1796558217323.webp';
import hybridBatteryImg from '../assets/images/jordan_hybrid_battery_1796558218063.webp';
import commercialHangarImg from '../assets/images/jordan_commercial_hangar_1796558219014.webp';
import { JORDAN_GOVERNORATES } from '../data/jordanSolarData';

interface RealSystemCard {
  id: string;
  title: string;
  subtitle: string;
  specLine: string;
  image: string;
  alt: string;
  icon: React.ComponentType<{ className?: string; 'aria-hidden'?: boolean }>;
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

const FEATURED_GOV_IDS = [
  'aqaba',
  'maan',
  'tafilah',
  'karak',
  'zarqa',
  'amman',
  'irbid',
  'ajloun',
];

export const RealSolarSystemsShowcase: React.FC = () => {
  const [failedSystemImages, setFailedSystemImages] = useState<Record<string, boolean>>({});

  return (
    <section className="py-10 sm:py-12 bg-slate-50 border-t border-slate-200" dir="rtl">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
          <div>
            <span className="text-xs font-bold text-amber-700">أنظمة واقعية في السوق الأردني</span>
            <h2 className="font-display text-xl sm:text-2xl font-extrabold text-slate-900 mt-1">
              نماذج التركيب التي تغطيها المكونات التكميلية (BOS)
            </h2>
          </div>
          <p className="text-xs sm:text-sm text-slate-500">
            تختلف الهياكل والكابلات والقواطع بحسب نوع السطح ونمط التشغيل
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
                      width={960}
                      height={717}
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
  );
};

export const GovernorateIrradianceChart: React.FC = () => {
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

  return (
    <section className="py-10 sm:py-12 bg-white border-t border-slate-200" dir="rtl">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2">
          <div>
            <span className="text-xs font-bold text-amber-700">مقارنة ساعات الذروة الشمسية</span>
            <h3 className="font-display text-xl sm:text-2xl font-extrabold text-slate-900 mt-1">
              ساعات الذروة الشمسية اليومية (PSH) في محافظات الأردن
            </h3>
          </div>
          <span className="font-mono-num text-xs font-bold text-amber-700 whitespace-nowrap">
            5.2 – 6.1 ساعة/يوم · PVGIS 5.3 / Global Solar Atlas
          </span>
        </div>

        <div className="bg-slate-50 border border-slate-200 rounded-2xl p-5 sm:p-6">
          <p className="text-xs text-slate-500 mb-4">
            مرّر على الأعمدة لمقارنة الإشعاع السنوي وزاوية الميل المثلى وشركة التوزيع لكل محافظة
          </p>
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
                  formatter={(
                    value: unknown,
                    _name: unknown,
                    props: { payload?: { annualIrradiance?: number; tilt?: number; utility?: string } }
                  ) => [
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
      </div>
    </section>
  );
};

export const TypicalRoiTrajectoryChart: React.FC = () => {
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
    <section className="pb-12 bg-slate-50" dir="rtl">
      <div className="max-w-6xl mx-auto px-4 sm:px-6">
        <div className="bg-white border border-slate-200 rounded-2xl p-6 sm:p-8 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <span className="text-xs font-bold text-amber-700">نموذج التدفق المالي المرجعي</span>
              <h3 className="font-display text-lg sm:text-xl font-extrabold text-slate-900 mt-0.5">
                مسار استرداد نظام 5 kWp نموذجي (25 سنة)
              </h3>
              <p className="text-xs text-slate-500 mt-0.5">
                صافي الوفورات التراكمية بالدينار الأردني مع احتساب معدل التدهور 0.5% سنوياً (PR = 79%)
              </p>
            </div>
            <span className="font-mono-num text-xs font-bold text-emerald-700 whitespace-nowrap">
              نقطة التعادل ~3.5 سنوات
            </span>
          </div>

          <div className="h-64 w-full" dir="ltr">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart
                data={roiTrajectoryData}
                margin={{ top: 10, right: 12, left: -6, bottom: 4 }}
              >
                <defs>
                  <linearGradient id="methodologyRoiGrad" x1="0" y1="0" x2="0" y2="1">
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
                  fill="url(#methodologyRoiGrad)"
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>
    </section>
  );
};

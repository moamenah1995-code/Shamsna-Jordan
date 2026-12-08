import React from 'react';
import { Building2, CheckCircle2, FileCheck2 } from 'lucide-react';
import { UtilityCompanyId } from '../data/jordanSolarData';

interface UtilityConstraintsComparisonProps {
  selectedUtilityId?: UtilityCompanyId;
  systemSizeKwp?: number;
  compact?: boolean;
}

const COMMON_REQUIREMENT_GROUPS = [
  {
    titleAr: '1. الدراسة الفنية',
    items: [
      'دراسة ظل موقعة من مهندس مختص',
      'مخططات كهربائية معتمدة (SLD)',
      'حسابات Short Circuit و Voltage Drop',
    ],
  },
  {
    titleAr: '2. المعدات المعتمدة',
    items: [
      'قائمة العواكس المعتمدة من كل شركة',
      'شهادات المطابقة للمواصفات الأردنية (JS)',
      'شهادة المنشأ للمعدات والألواح',
    ],
  },
  {
    titleAr: '3. الفحص والاختبار',
    items: [
      'فحص ما قبل التشغيل (Pre-commissioning)',
      'اختبار العزل (Insulation Test) والحماية (Protection Test)',
      'معايرة وتركيب العداد الثنائي الاتجاه',
    ],
  },
  {
    titleAr: '4. الوثائق المطلوبة',
    items: [
      'هوية مالك العقار',
      'سند الملكية أو عقد إيجار موثق',
      'فاتورة كهرباء حديثة + شهادة إنجاز من مقاول معتمد',
    ],
  },
];

const UTILITY_DIFFERENCES = [
  {
    id: 'JEPCO' as UtilityCompanyId,
    nameAr: 'شركة الكهرباء الأردنية (JEPCO)',
    regionAr: 'الوسط: عمّان، الزرقاء، البلقاء، مادبا',
    residentialLimitAr: '10 kW (3 فاز) · حتى 3.6–5 kW (1 فاز)',
    connectionFeesAr: '~50–100 د.أ رسوم طلب/دراسة (+ عداد ثنائي الاتجاه عند التركيب)',
    studyDurationAr: '15–20 يوم عمل (4–6 أسابيع حتى الربط)',
    smartMeterAr: 'مطلوب (عداد ذكي ثنائي الاتجاه)',
    extraNotesAr: 'براءة ذمة + ترقية 3 فاز (~320 د.أ) إذا تجاوز 5 kW',
  },
  {
    id: 'IDECO' as UtilityCompanyId,
    nameAr: 'شركة كهرباء إربد (IDECO)',
    regionAr: 'الشمال: إربد، المفرق، جرش، عجلون',
    residentialLimitAr: '10 kW (3 فاز) · حسب سعة المحول المغذي',
    connectionFeesAr: '~50–100 د.أ رسوم طلب/دراسة (+ رسوم فحص وعداد)',
    studyDurationAr: '15–20 يوم عمل (3–5 أسابيع حتى الربط)',
    smartMeterAr: 'مطلوب (عداد ذكي ثنائي الاتجاه)',
    extraNotesAr: 'سند تسجيل أو إذن أشغال + كتالوجات العاكس والألواح',
  },
  {
    id: 'EDCO' as UtilityCompanyId,
    nameAr: 'شركة توزيع الكهرباء (EDCO)',
    regionAr: 'الجنوب والأغوار والشرقية: الكرك، الطفيلة، معان، العقبة',
    residentialLimitAr: '10 kW (3 فاز) · مع فحص الجهد في أطراف الشبكة',
    connectionFeesAr: '~50–100 د.أ رسوم طلب/دراسة (+ فحص جهد/عداد)',
    studyDurationAr: '15–20 يوم عمل (4–7 أسابيع شاملة التنسيق)',
    smartMeterAr: 'مطلوب (عداد ذكي ثنائي الاتجاه)',
    extraNotesAr: 'موافقة سلطة العقبة (ASEZA) لمشاريع العقبة + فحص التأريض',
  },
];

export const UtilityConstraintsComparison: React.FC<UtilityConstraintsComparisonProps> = ({
  selectedUtilityId,
  systemSizeKwp,
  compact = false,
}) => {
  return (
    <div className="bg-white border border-slate-200 rounded-2xl p-5 sm:p-6 space-y-5" dir="rtl">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <div className="flex items-center gap-2 text-xs font-bold text-amber-700">
            <Building2 className="w-4 h-4" aria-hidden="true" />
            <span>متطلبات الربط على الشبكة حسب شركة التوزيع (JEPCO · IDECO · EDCO)</span>
          </div>
          <h3 className="font-display text-base sm:text-lg font-extrabold text-slate-900 mt-1">
            المتطلبات المشتركة والفروقات التنظيمية بين شركات الكهرباء الثلاث
          </h3>
        </div>
        {selectedUtilityId && (
          <span className="font-mono-num text-xs font-bold text-emerald-800">
            شركتك الحالية: {selectedUtilityId}
            {systemSizeKwp ? ` · ${systemSizeKwp} kWp` : ''}
          </span>
        )}
      </div>

      {/* المتطلبات المشتركة (4 مجموعات) */}
      <div className="bg-slate-50 border border-slate-200 rounded-xl p-4 space-y-3">
        <div className="flex items-center gap-1.5 text-xs font-extrabold text-slate-900">
          <FileCheck2 className="w-4 h-4 text-emerald-700" aria-hidden="true" />
          <span>المتطلبات المشتركة (JEPCO, IDECO, EDCO):</span>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 text-xs">
          {COMMON_REQUIREMENT_GROUPS.map((grp) => (
            <div
              key={grp.titleAr}
              className="bg-white border border-slate-200 rounded-xl p-3.5 space-y-2"
            >
              <div className="font-extrabold text-slate-900">{grp.titleAr}</div>
              <ul className="space-y-1.5 text-slate-700">
                {grp.items.map((item, idx) => (
                  <li key={idx} className="flex items-start gap-1.5">
                    <CheckCircle2
                      className="w-3.5 h-3.5 text-emerald-700 shrink-0 mt-0.5"
                      aria-hidden="true"
                    />
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      </div>

      {/* جدول الاختلافات بين الشركات */}
      <div className="space-y-2">
        <div className="text-xs font-extrabold text-slate-900">
          مقارنة الحدود والرسوم ومدد الدراسة بين الشركات الثلاث:
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-xs text-right border-collapse">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50 text-slate-600">
                <th className="py-2.5 px-3 font-bold">شركة التوزيع</th>
                <th className="py-2.5 px-3 font-bold">الحد الأقصى للنظام المنزلي</th>
                <th className="py-2.5 px-3 font-bold">رسوم الربط الأولية</th>
                <th className="py-2.5 px-3 font-bold">مدة الدراسة والموافقة</th>
                <th className="py-2.5 px-3 font-bold">العداد الذكي</th>
                {!compact && <th className="py-2.5 px-3 font-bold">تفاصيل إضافية</th>}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {UTILITY_DIFFERENCES.map((u) => {
                const isSelected = u.id === selectedUtilityId;
                return (
                  <tr
                    key={u.id}
                    className={isSelected ? 'bg-amber-50/75 font-semibold' : 'hover:bg-slate-50/70'}
                  >
                    <td className="py-2.5 px-3 align-top">
                      <div className="font-bold text-slate-900">
                        {u.nameAr} {isSelected ? '· (شركتك)' : ''}
                      </div>
                      <div className="text-[11px] text-slate-500 mt-0.5">{u.regionAr}</div>
                    </td>
                    <td className="py-2.5 px-3 font-mono-num font-bold text-slate-900 align-top">
                      {u.residentialLimitAr}
                    </td>
                    <td className="py-2.5 px-3 text-slate-700 align-top leading-relaxed">
                      {u.connectionFeesAr}
                    </td>
                    <td className="py-2.5 px-3 font-bold text-slate-900 align-top">
                      {u.studyDurationAr}
                    </td>
                    <td className="py-2.5 px-3 font-bold text-emerald-800 align-top whitespace-nowrap">
                      {u.smartMeterAr}
                    </td>
                    {!compact && (
                      <td className="py-2.5 px-3 text-slate-600 align-top leading-relaxed">
                        {u.extraNotesAr}
                      </td>
                    )}
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
        <p className="text-[11px] text-slate-500 pt-1">
          * ملاحظة: الأسعار والإجراءات قابلة للتحديث؛ يُنصح بمراجعة المواقع الرسمية لشركات التوزيع أو التواصل مع المكتب الهندسي قبل تقديم الطلب.
        </p>
      </div>
    </div>
  );
};

export default UtilityConstraintsComparison;

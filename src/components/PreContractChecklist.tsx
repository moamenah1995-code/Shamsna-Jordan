import React, { useEffect, useState } from 'react';
import { CheckCircle2, ClipboardList, RotateCcw, Square } from 'lucide-react';

interface ChecklistItem {
  id: string;
  labelAr: string;
  detailAr: string;
}

interface ChecklistGroup {
  categoryAr: string;
  items: ChecklistItem[];
}

const PRE_CONTRACT_GROUPS: ChecklistGroup[] = [
  {
    categoryAr: '1. جودة المعدات والمواصفات الفنية',
    items: [
      {
        id: 'tier1_panels',
        labelAr: 'الألواح مصنفة Tier-1 وتقنية Mono-PERC أو N-Type TOPCon',
        detailAr: 'مع إرفاق ورقة البيانات الأصلية (Datasheet) وكفاءة ≥ 19% (والمفضل ≥ 20%).',
      },
      {
        id: 'temp_coeff_warranty',
        labelAr: 'معامل الحرارة أفضل من -0.35%/°C وضمان خطي 25 سنة',
        detailAr: 'يضمن ≥ 80.2% من القدرة بعد 25 سنة وضمان منتج لا يقل عن 12 سنة.',
      },
      {
        id: 'inverter_approved',
        labelAr: 'العاكس معتمد لدى JEPCO / IDECO / EDCO بكفاءة > 96%',
        detailAr: 'تصنيف حماية IP65 للتركيب الخارجي وضمان رسمي لا يقل عن 5–10 سنوات.',
      },
      {
        id: 'mounting_structure',
        labelAr: 'هيكل التثبيت ألمنيوم مؤكسد أو حديد مجلفن على الساخن (HDG)',
        detailAr: 'مقاوم لسرعة الرياح في الأردن مع عزل مائي (EPDM) لنقاط التخريم على السطح.',
      },
    ],
  },
  {
    categoryAr: '2. الكوابل والحماية الكهربائية والسلامة',
    items: [
      {
        id: 'dc_cables_size',
        labelAr: 'تحديد مقطع كوابل DC الشمسية (6mm² أو 10mm²) في العقد',
        detailAr: '6mm² للمسافات القصيرة (<10م) و10mm² للمسافات الأطول (>10م) لتقليل هبوط الجهد.',
      },
      {
        id: 'protections_spd',
        labelAr: 'توفر قواطع عزل DC/AC ومانعات صواعق SPD Type 2 وقاطع ELCB/RCCB',
        detailAr: 'مع تحديد ماركات القواطع (مثل Schneider / ABB / Chint) وعددها في جدول الكميات.',
      },
      {
        id: 'earthing_signage',
        labelAr: 'نظام تأريض مستقل (< 5 أوم) ولوحات تحذير "مصدر تغذية مزدوج"',
        detailAr: 'مطلب أساسي من شركة التوزيع للسلامة وفحص الاستلام النهائي.',
      },
      {
        id: 'shading_setback',
        labelAr: 'مراعاة ارتدادات الظل عن خزانات المياه والتصوينة والسخان الشمسي',
        detailAr: 'تحديد زاوية الميل (Tilt) والاتجاه (Azimuth) بعد معاينة ميدانية للسطح.',
      },
    ],
  },
  {
    categoryAr: '3. العقد والترخيص وخدمة ما بعد البيع',
    items: [
      {
        id: 'itemized_boq',
        labelAr: 'جدول كميات (BOQ) مفصل يحدد الموديل والكمية والسعر لكل قطعة',
        detailAr: 'عدم قبول عروض أسعار إجمالية غامضة تذكر "ألواح وإنفرتر مناسبين" فقط.',
      },
      {
        id: 'official_permits',
        labelAr: 'شمول رسوم المخطط المختوم (SLD) ومتابعة موافقة شركة الكهرباء',
        detailAr: 'توضيح الجهة المسؤولة عن دفع رسوم الطلب والعداد الثنائي وتعديل 1 فاز إلى 3 فاز.',
      },
      {
        id: 'payment_milestones',
        labelAr: 'ربط الدفعة الأخيرة بتركيب العداد الثنائي والتشغيل الفعلي',
        detailAr: 'الاحتفاظ بـ 10%–20% من قيمة العقد حتى نجاح الفحص الرسمي وإطلاق التيار.',
      },
      {
        id: 'om_monitoring',
        labelAr: 'تفعيل تطبيق المراقبة وتسليم شهادة الصيانة والضمان المكتوبة',
        detailAr: 'التأكد من آلية الاستجابة للأعطال، وفترة تنظيف الألواح، ورقم الدعم الفني المحلي.',
      },
    ],
  },
];

const TOTAL_ITEMS = PRE_CONTRACT_GROUPS.reduce((sum, g) => sum + g.items.length, 0);
const STORAGE_KEY = 'shamsna_pre_contract_checklist_v1';

export const PreContractChecklist: React.FC = () => {
  const [checkedIds, setCheckedIds] = useState<string[]>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed)) return parsed.filter((id) => typeof id === 'string');
      }
    } catch {
      // ignore storage errors
    }
    return [];
  });

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(checkedIds));
    } catch {
      // ignore storage errors
    }
  }, [checkedIds]);

  const toggleItem = (id: string) => {
    setCheckedIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const resetAll = () => setCheckedIds([]);

  const completedCount = checkedIds.length;
  const pct = Math.round((completedCount / TOTAL_ITEMS) * 100);

  return (
    <div className="bg-white border border-slate-200 rounded-2xl p-6 sm:p-8 space-y-5" dir="rtl">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="space-y-1">
          <div className="flex items-center gap-2 text-xs font-bold text-emerald-700">
            <ClipboardList className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span>أداة فحص عملية قبل التوقيع</span>
          </div>
          <h3 className="font-display text-lg sm:text-xl font-extrabold text-slate-900">
            قائمة تحقق للعميل قبل التعاقد مع أي شركة تركيب
          </h3>
          <p className="text-xs sm:text-sm text-slate-600">
            راجع هذه البنود الإلزامية الـ {TOTAL_ITEMS} في عرض السعر قبل دفع أي دفعة أولى. يُحفظ تقدمك تلقائياً على جهازك.
          </p>
        </div>

        <div className="flex items-center gap-3 shrink-0">
          <div className="text-left">
            <div className="font-mono-num tabular-nums text-lg font-extrabold text-slate-900">
              {completedCount} / {TOTAL_ITEMS}
            </div>
            <div className="text-[11px] font-bold text-emerald-700">{pct}% مكتمل</div>
          </div>
          {completedCount > 0 && (
            <button
              type="button"
              onClick={resetAll}
              className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-bold text-slate-700 hover:text-slate-950 bg-slate-100 hover:bg-slate-200 rounded-xl transition-colors cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
              <span>إعادة ضبط</span>
            </button>
          )}
        </div>
      </div>

      {/* Progress Bar */}
      <div className="w-full h-2.5 bg-slate-100 rounded-full overflow-hidden border border-slate-200">
        <div
          className={`h-full transition-all duration-300 ${
            pct === 100 ? 'bg-emerald-600' : 'bg-amber-500'
          }`}
          style={{ width: `${pct}%` }}
        />
      </div>

      {/* Groups */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        {PRE_CONTRACT_GROUPS.map((group) => (
          <div
            key={group.categoryAr}
            className="bg-slate-50 border border-slate-200 rounded-xl p-4 space-y-3"
          >
            <h4 className="font-display text-sm font-extrabold text-slate-900 border-b border-slate-200 pb-2">
              {group.categoryAr}
            </h4>
            <ul className="space-y-2.5">
              {group.items.map((item) => {
                const isChecked = checkedIds.includes(item.id);
                return (
                  <li key={item.id}>
                    <button
                      type="button"
                      onClick={() => toggleItem(item.id)}
                      className={`w-full text-right flex items-start gap-2.5 p-2.5 rounded-xl border transition-colors cursor-pointer ${
                        isChecked
                          ? 'bg-emerald-50 border-emerald-300 text-slate-900'
                          : 'bg-white border-slate-200 hover:border-amber-300 text-slate-800'
                      }`}
                    >
                      {isChecked ? (
                        <CheckCircle2
                          className="w-4.5 h-4.5 text-emerald-700 shrink-0 mt-0.5"
                          aria-hidden="true"
                        />
                      ) : (
                        <Square
                          className="w-4.5 h-4.5 text-slate-400 shrink-0 mt-0.5"
                          aria-hidden="true"
                        />
                      )}
                      <div className="space-y-0.5">
                        <div
                          className={`text-xs font-extrabold leading-snug ${
                            isChecked ? 'line-through text-emerald-900' : 'text-slate-900'
                          }`}
                        >
                          {item.labelAr}
                        </div>
                        <p className="text-[11px] text-slate-600 leading-relaxed">
                          {item.detailAr}
                        </p>
                      </div>
                    </button>
                  </li>
                );
              })}
            </ul>
          </div>
        ))}
      </div>
    </div>
  );
};

export default PreContractChecklist;

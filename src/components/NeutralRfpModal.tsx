import React, { useState } from 'react';
import { FileSpreadsheet, Printer, X } from 'lucide-react';
import {
  MANDATORY_ENGINEERING_DISCLAIMER_AR,
  MANDATORY_ENGINEERING_DISCLAIMER_EN,
  MINIMUM_BOQ_SPECS_AR,
  SHADING_3D_WARNING_AR,
  SHADING_3D_WARNING_EN,
} from '../constants/engineeringDisclaimer';
import { useLanguage } from '../context/LanguageContext';
import { formatNumber } from '../utils/calculatorEngine';
import type { SavedProjectSector } from '../utils/savedProjectsStorage';
import { getSectorLabel } from '../utils/savedProjectsStorage';

export interface NeutralRfpSpecData {
  sector: SavedProjectSector;
  governorateNameAr: string;
  systemSizeKwp: number;
  adjustedAnnualYieldKwh: number;
  soilingLossPct: number;
  peakTempLossPct: number;
  includesBatteryDefault?: boolean;
}

interface NeutralRfpModalProps {
  isOpen: boolean;
  onClose: () => void;
  data: NeutralRfpSpecData;
}

export const NeutralRfpModal: React.FC<NeutralRfpModalProps> = ({
  isOpen,
  onClose,
  data,
}) => {
  const { t, dir, isEn } = useLanguage();
  const [projectTitle, setProjectTitle] = useState('');
  const [contactPhone, setContactPhone] = useState('');
  const [includeBattery, setIncludeBattery] = useState(Boolean(data.includesBatteryDefault));

  if (!isOpen) return null;

  const isLargeCi = data.systemSizeKwp >= 30;
  const todayStr = new Date().toISOString().slice(0, 10);

  return (
    <div
      dir={dir}
      className="fixed inset-0 z-50 bg-slate-950/75 overflow-y-auto p-3 sm:p-6 flex items-start justify-center"
      role="dialog"
      aria-modal="true"
      aria-label={t('طلب عرض سعر محايد (RFP PDF)', 'Neutral RFP PDF')}
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="bg-white rounded-2xl w-full max-w-4xl overflow-hidden shadow-2xl my-auto">
        <div className="no-print px-5 py-3.5 bg-slate-900 text-white flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <FileSpreadsheet className="w-4 h-4 text-amber-400" aria-hidden="true" />
            <span className="font-display text-sm font-extrabold">
              {t(
                'مواصفات طلب عرض سعر محايد للمقاولين (Neutral RFP PDF)',
                'Vendor-Neutral Contractor RFP Specification (PDF)'
              )}
            </span>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => window.print()}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-amber-400 hover:bg-amber-500 text-xs font-extrabold text-slate-950 cursor-pointer"
            >
              <Printer className="w-4 h-4" aria-hidden="true" />
              <span>{t('طباعة / حفظ RFP PDF', 'Print / Save RFP PDF')}</span>
            </button>
            <button
              type="button"
              onClick={onClose}
              aria-label={t('إغلاق', 'Close')}
              className="w-8 h-8 rounded-lg border border-slate-700 flex items-center justify-center cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        <div className="p-5 sm:p-7 space-y-5 text-xs">
          {/* Editable Cover Metadata */}
          <div className="no-print grid grid-cols-1 sm:grid-cols-3 gap-3 bg-slate-50 border border-slate-200 rounded-xl p-3.5">
            <label className="space-y-1">
              <span className="font-bold text-slate-700">
                {t('اسم المشروع / المنشأة (اختياري)', 'Project / Facility Name')}
              </span>
              <input
                type="text"
                value={projectTitle}
                onChange={(e) => setProjectTitle(e.target.value)}
                placeholder={t('مثال: فيلا عمّان / مصنع سحاب', 'e.g. Amman Villa / Sahab Factory')}
                className="w-full px-3 py-1.5 bg-white border border-slate-300 rounded-lg"
              />
            </label>
            <label className="space-y-1">
              <span className="font-bold text-slate-700">
                {t('رقم التواصل للمقاولين (اختياري)', 'Contact Phone (optional)')}
              </span>
              <input
                type="text"
                dir="ltr"
                value={contactPhone}
                onChange={(e) => setContactPhone(e.target.value)}
                placeholder="07xxxxxxxx"
                className="w-full px-3 py-1.5 font-mono-num bg-white border border-slate-300 rounded-lg"
              />
            </label>
            <label className="flex items-center gap-2 pt-5 font-bold text-slate-800 cursor-pointer">
              <input
                type="checkbox"
                checked={includeBattery}
                onChange={(e) => setIncludeBattery(e.target.checked)}
                className="w-4 h-4 accent-amber-500"
              />
              <span>{t('تضمين بند البطاريات (Hybrid/Off-Grid)', 'Include Batteries Section')}</span>
            </label>
          </div>

          {/* Printable Document Header */}
          <div className="flex flex-wrap items-start justify-between gap-4 border-b-2 border-slate-900 pb-4">
            <div className="space-y-1">
              <h2 className="font-display text-lg sm:text-xl font-extrabold text-slate-900">
                {t(
                  'طلب عرض سعر فني ومالي محايد (RFP) — منظومة طاقة شمسية',
                  'Vendor-Neutral Request for Proposal (RFP) — Solar PV System'
                )}
              </h2>
              <p className="text-slate-600">
                {projectTitle ? `${projectTitle} · ` : ''}
                {getSectorLabel(data.sector, isEn)} · {data.governorateNameAr} ·{' '}
                {t('التاريخ:', 'Date:')} <span dir="ltr" className="font-mono-num">{todayStr}</span>
                {contactPhone ? ` · ${contactPhone}` : ''}
              </p>
            </div>
            <div className="bg-slate-900 text-white rounded-xl px-4 py-2 text-center">
              <div className="text-[10px] text-slate-300">{t('القدرة المبدئية المطلوبة', 'Indicative Capacity')}</div>
              <div dir="ltr" className="font-mono-num text-lg font-extrabold text-amber-300">
                {formatNumber(data.systemSizeKwp, 1)} kWp
              </div>
            </div>
          </div>

          <p className="text-slate-700 leading-relaxed">
            {t(
              'يُرجى تقديم عرض سعر فني ومالي مفصّل ومطابق للحد الأدنى من المواصفات أدناه لتمكين المقارنة العادلة بين عدة مقاولين. يُرجى إرفاق أوراق المواصفات (Datasheets) وشهادات الاختبار الرسمية لكل بند دون أي استبدال غير معلن.',
              'Please submit a detailed technical and financial quote complying with the minimum specifications below to enable fair apples-to-apples comparison across bidders. Attach official datasheets and certificates for every item.'
            )}
          </p>

          {/* Mandatory Technical Specs Table */}
          <table className={`w-full ${isEn ? 'text-left' : 'text-right'} border border-slate-300 border-collapse text-[11px]`}>
            <thead>
              <tr className="bg-slate-900 text-white">
                <th className="py-2 px-3 w-1/4">{t('البند', 'Component')}</th>
                <th className="py-2 px-3 w-1/2">{t('الحد الأدنى للمواصفات الفنية الإلزامية', 'Minimum Mandatory Specification')}</th>
                <th className="py-2 px-3 w-1/4">{t('يُملأ من المقاول (الطراز / الماركة)', 'Bidder Response (Brand / Model)')}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200">
              <tr>
                <td className="py-2.5 px-3 font-bold bg-slate-50">{t('الألواح الشمسية (PV Modules)', 'PV Modules')}</td>
                <td className="py-2.5 px-3 leading-relaxed">
                  {t(
                    'شهادات IEC 61215 و IEC 61730 · إرفاق تقرير Flash/EL · ضمان مصنعي وخطي 25–30 سنة. (ملاحظة: تصنيف BNEF Tier 1 يُنطبق حصراً كمؤشر ملاءة مالية لمصنّع اللوح).',
                    'IEC 61215 / IEC 61730 certified, Flash/EL test reports, 25–30 yr linear warranty. (BNEF Tier 1 applies exclusively to PV module manufacturer bankability).'
                  )}
                </td>
                <td className="py-2.5 px-3 text-slate-400">__________________</td>
              </tr>
              <tr>
                <td className="py-2.5 px-3 font-bold bg-slate-50">{t('العاكس الشمسي (Inverter)', 'Solar Inverter')}</td>
                <td className="py-2.5 px-3 leading-relaxed">
                  {t(
                    `مدرج حديثاً في قائمة NEPCO Approved Inverters List · حماية IP65/IP66 · Anti-Islanding إلزامي${isLargeCi ? ' · تحكم بالقدرة غير الفعالة (Reactive Power Control > 30 kW)' : ''}.`,
                    `Listed on latest NEPCO Approved Inverters List, IP65/IP66, mandatory Anti-Islanding${isLargeCi ? ', Reactive Power control (>30 kW)' : ''}.`
                  )}
                </td>
                <td className="py-2.5 px-3 text-slate-400">__________________</td>
              </tr>
              {includeBattery && (
                <tr>
                  <td className="py-2.5 px-3 font-bold bg-slate-50">{t('بطاريات التخزين (LiFePO4)', 'Storage Batteries (LiFePO4)')}</td>
                  <td className="py-2.5 px-3 leading-relaxed">
                    {t(
                      'حاصلة على شهادات السلامة الدولية IEC 62619 و UL 1973 / UN 38.3 · تحديد DoD وعدد الدورات وتوافق BMS (CAN/RS485). (لا يُقبل وصف Tier 1 للبطاريات).',
                      'Certified to IEC 62619 & UL 1973 / UN 38.3; state DoD, cycle life, and BMS protocol (CAN/RS485). ("Tier 1" does not apply to batteries).'
                    )}
                  </td>
                  <td className="py-2.5 px-3 text-slate-400">__________________</td>
                </tr>
              )}
              <tr>
                <td className="py-2.5 px-3 font-bold bg-slate-50">{t('كابلات التيار المستمر (DC Cables)', 'DC Cables')}</td>
                <td className="py-2.5 px-3 leading-relaxed">
                  {MINIMUM_BOQ_SPECS_AR.dcCable}
                </td>
                <td className="py-2.5 px-3 text-slate-400">__________________</td>
              </tr>
              <tr>
                <td className="py-2.5 px-3 font-bold bg-slate-50">{t('الحماية (SPD & Breakers)', 'Protection (SPD & Breakers)')}</td>
                <td className="py-2.5 px-3 leading-relaxed">
                  {MINIMUM_BOQ_SPECS_AR.spdAndBreakers}
                </td>
                <td className="py-2.5 px-3 text-slate-400">__________________</td>
              </tr>
              <tr>
                <td className="py-2.5 px-3 font-bold bg-slate-50">{t('هياكل التركيب وأحمال الرياح', 'Mounting & Wind Load')}</td>
                <td className="py-2.5 px-3 leading-relaxed">
                  {MINIMUM_BOQ_SPECS_AR.mounting}
                </td>
                <td className="py-2.5 px-3 text-slate-400">__________________</td>
              </tr>
              <tr>
                <td className="py-2.5 px-3 font-bold bg-slate-50">{t('نظام التأريض (Earthing)', 'Earthing System')}</td>
                <td className="py-2.5 px-3 leading-relaxed">
                  {MINIMUM_BOQ_SPECS_AR.earthing}
                </td>
                <td className="py-2.5 px-3 text-slate-400">__________________</td>
              </tr>
              <tr>
                <td className="py-2.5 px-3 font-bold bg-slate-50">{t('اختبارات التسليم (Commissioning)', 'Commissioning & Handover')}</td>
                <td className="py-2.5 px-3 leading-relaxed">
                  {t(
                    'التزام كتابي بفحوصات IEC 62446-1 (Voc, Isc, Insulation Resistance ≥ 1 MΩ)، تصوير حراري (IR Scan)، ومخطط أحادي الخط نهائي (As-Built SLD).',
                    'Written commitment to IEC 62446-1 tests (Voc, Isc, IR ≥ 1 MΩ), IR thermography scan, and As-Built Single Line Diagram (SLD).'
                  )}
                </td>
                <td className="py-2.5 px-3 text-slate-400">__________________</td>
              </tr>
            </tbody>
          </table>

          {/* Fair Comparison Commercial Box */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-[11px]">
            <div className="border border-slate-300 rounded-lg p-3 space-y-2">
              <div className="font-bold text-slate-700">{t('السعر الإجمالي شامل الضريبة (د.أ)', 'Total Price Incl. Tax (JOD)')}</div>
              <div className="h-5 border-b border-dashed border-slate-400" />
            </div>
            <div className="border border-slate-300 rounded-lg p-3 space-y-2">
              <div className="font-bold text-slate-700">{t('الإنتاج السنوي المتعهد (kWh)', 'Expected Yield (kWh/yr)')}</div>
              <div className="text-[10px] text-slate-500">
                {t('تقدير مرجعي:', 'Ref:')} {formatNumber(data.adjustedAnnualYieldKwh, 0)} kWh
              </div>
            </div>
            <div className="border border-slate-300 rounded-lg p-3 space-y-2">
              <div className="font-bold text-slate-700">{t('مدة التنفيذ (أيام)', 'Delivery Time (Days)')}</div>
              <div className="h-5 border-b border-dashed border-slate-400" />
            </div>
            <div className="border border-slate-300 rounded-lg p-3 space-y-2">
              <div className="font-bold text-slate-700">{t('كفالة التركيب والصيانة', 'Workmanship Warranty')}</div>
              <div className="h-5 border-b border-dashed border-slate-400" />
            </div>
          </div>

          <div className="bg-amber-50 border border-amber-300 rounded-xl p-3 text-[10.5px] text-amber-950 leading-relaxed space-y-1.5">
            <div>
              <strong>{t('تحذير التظليل الجزئي والغبار: ', 'Shading & Site Losses Notice: ')}</strong>
              {t(SHADING_3D_WARNING_AR, SHADING_3D_WARNING_EN)} (Dust -{data.soilingLossPct}% / Peak Heat -{data.peakTempLossPct}%).
            </div>
            <div className="pt-1 border-t border-amber-200">
              <strong className="text-slate-900 block mb-0.5">
                {t('إخلاء مسؤولية هندسي:', 'Engineering Disclaimer:')}
              </strong>
              {t(MANDATORY_ENGINEERING_DISCLAIMER_AR, MANDATORY_ENGINEERING_DISCLAIMER_EN)}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default NeutralRfpModal;

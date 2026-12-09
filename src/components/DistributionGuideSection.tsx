import React from 'react';
import { Clock, MapPin, ShieldCheck } from 'lucide-react';
import {
  JORDAN_GOVERNORATES,
  JORDAN_UTILITIES,
  UtilityCompanyId,
} from '../data/jordanSolarData';
import { PvgisGovernorateIrradianceTable } from './PvgisGovernorateIrradianceTable';
import { UtilityConstraintsComparison } from './UtilityConstraintsComparison';
import { JordanLicensingProcedureSection } from './JordanMarketAndLicensingGuide';

interface DistributionGuideSectionProps {
  selectedGovernorateId: string;
  onSelectGovernorate: (govId: string) => void;
  onNavigateSeoPath?: (path: string) => void;
}

export const DistributionGuideSection: React.FC<DistributionGuideSectionProps> = ({
  selectedGovernorateId,
  onSelectGovernorate,
  onNavigateSeoPath,
}) => {
  const utilityOrder: UtilityCompanyId[] = ['JEPCO', 'IDECO', 'EDCO'];

  return (
    <section id="utilities-guide" className="py-14 sm:py-16 bg-slate-50 border-t border-slate-200">
      <div className="max-w-6xl mx-auto px-4 sm:px-6">
        <div className="mb-8 max-w-2xl">
          <p className="text-xs font-semibold text-amber-700 mb-2">
            إجراءات الربط على الشبكة الكهربائية
          </p>
          <h2 className="font-display text-2xl sm:text-3xl font-extrabold text-slate-900 mb-2">
            دليل شركات توزيع الكهرباء في الأردن
          </h2>
          <p className="text-sm sm:text-base text-slate-600">
            تختلف جهة تقديم طلب الطاقة الشمسية حسب موقع العقار. تعرّف على الشركة المسؤولة في محافظتك ومتطلبات الربط الأساسية.
          </p>
        </div>

        {/* 3 Distribution Companies Grid */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-12">
          {utilityOrder.map((id) => {
            const util = JORDAN_UTILITIES[id];
            const isCurrentUtility = util.governorateIds.includes(selectedGovernorateId);
            return (
              <div
                key={util.id}
                className={`bg-white rounded-2xl p-6 border transition-colors flex flex-col justify-between ${
                  isCurrentUtility ? 'border-amber-400' : 'border-slate-200'
                }`}
              >
                <div>
                  <div className="flex items-center justify-between gap-2 mb-3">
                    <span className="font-mono-num text-sm font-bold text-amber-700">
                      {util.shortName}
                    </span>
                    <span className="text-xs text-slate-500">
                      {isCurrentUtility ? 'شركة محافظتك المختارة' : 'نطاق التغطية الإقليمي'}
                    </span>
                  </div>

                  <h3 className="font-display text-lg font-extrabold text-slate-900 mb-2">
                    {util.nameAr}
                  </h3>

                  <p className="text-xs text-slate-600 flex items-start gap-1.5 mb-4">
                    <MapPin className="w-3.5 h-3.5 text-slate-400 shrink-0 mt-0.5" aria-hidden="true" />
                    <span>{util.governoratesAr}</span>
                  </p>

                  <ul className="space-y-2 text-xs sm:text-sm text-slate-600 mb-5">
                    {util.stepsChecklist.slice(0, 3).map((step, idx) => (
                      <li key={idx} className="flex items-start gap-2">
                        <ShieldCheck
                          className="w-4 h-4 text-emerald-700 shrink-0 mt-0.5"
                          aria-hidden="true"
                        />
                        <span>{step}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                <div className="pt-4 border-t border-slate-100 text-xs text-slate-500 space-y-1">
                  <div className="flex items-center gap-1.5 text-slate-700 font-medium">
                    <Clock className="w-3.5 h-3.5 text-amber-600" aria-hidden="true" />
                    <span>المدة المتوقعة: {util.connectionTimeline}</span>
                  </div>
                  <p>{util.threePhaseNotes}</p>
                </div>
              </div>
            );
          })}
        </div>

        {/* Programmatic City / Governorate Quick Explorer */}
        <div className="bg-white border border-slate-200 rounded-2xl p-5 sm:p-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-4">
            <div>
              <h3 className="font-display text-base sm:text-lg font-extrabold text-slate-900">
                الإشعاع الشمسي وزاوية الميل حسب المحافظة
              </h3>
              <p className="text-xs text-slate-500">
                اختر أي محافظة لتحديث الحسابات والنتائج في الحاسبة أعلاه مباشرة
              </p>
            </div>
            <div className="text-[11px] font-semibold text-slate-600 bg-slate-50 border border-slate-200 rounded-lg px-3 py-1.5 self-start sm:self-auto">
              مصدر بيانات الإشعاع: <span className="font-mono-num font-bold text-slate-900">PVGIS 5.3 / Global Solar Atlas</span>
            </div>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-2.5">
            {JORDAN_GOVERNORATES.map((gov) => {
              const active = gov.id === selectedGovernorateId;
              return (
                <a
                  key={gov.id}
                  href={`/solar/${gov.id}`}
                  onClick={(e) => {
                    e.preventDefault();
                    if (onNavigateSeoPath) {
                      onNavigateSeoPath(`/solar/${gov.id}`);
                    } else {
                      onSelectGovernorate(gov.id);
                    }
                    const el = document.getElementById('calculator');
                    el?.scrollIntoView({ behavior: 'smooth' });
                  }}
                  className={`block text-right p-3 rounded-xl border transition-all cursor-pointer ${
                    active
                      ? 'bg-slate-900 text-white border-slate-900'
                      : 'bg-slate-50 text-slate-800 border-slate-200 hover:border-amber-400 hover:bg-amber-50/40'
                  }`}
                >
                  <div className="font-display text-sm font-bold">{gov.nameAr}</div>
                  <div
                    className={`font-mono-num text-xs mt-1 ${
                      active ? 'text-amber-300' : 'text-amber-700'
                    }`}
                  >
                    {gov.psh} PSH
                  </div>
                  <div
                    className={`text-[11px] mt-0.5 ${
                      active ? 'text-slate-300' : 'text-slate-500'
                    }`}
                  >
                    {gov.utilityId} · {gov.optimalTiltDeg}°
                  </div>
                </a>
              );
            })}
          </div>
        </div>

        <div className="mt-8">
          <PvgisGovernorateIrradianceTable
            selectedGovernorateId={selectedGovernorateId}
            onSelectGovernorate={(govId) => {
              if (onNavigateSeoPath) {
                onNavigateSeoPath(`/solar/${govId}`);
              } else {
                onSelectGovernorate(govId);
              }
            }}
          />
        </div>

        <div className="mt-8 space-y-8">
          <UtilityConstraintsComparison
            selectedUtilityId={
              JORDAN_GOVERNORATES.find((g) => g.id === selectedGovernorateId)?.utilityId
            }
          />
          <JordanLicensingProcedureSection
            selectedUtilityId={
              JORDAN_GOVERNORATES.find((g) => g.id === selectedGovernorateId)?.utilityId
            }
          />
        </div>
      </div>
    </section>
  );
};

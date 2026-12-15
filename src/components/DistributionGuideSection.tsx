import React, { useEffect, useState } from 'react';
import { useLocation } from 'react-router-dom';
import { Clock, MapPin, ShieldCheck } from 'lucide-react';
import {
  JORDAN_GOVERNORATES,
  JORDAN_UTILITIES,
  UtilityCompanyId,
} from '../data/jordanSolarData';
import { PvgisGovernorateIrradianceTable } from './PvgisGovernorateIrradianceTable';
import { UtilityConstraintsComparison } from './UtilityConstraintsComparison';
import { JordanLicensingProcedureSection } from './JordanMarketAndLicensingGuide';
import { JordanGovernoratesClimateCharts } from './JordanGovernoratesClimateCharts';
import { SingleLineDiagramLibrary } from './SingleLineDiagramLibrary';
import { HybridEmrcRegulatoryTracker } from './HybridEmrcRegulatoryTracker';

type DistributionTabId = 'utilities' | 'licensing' | 'governorates' | 'sld' | 'hybrid';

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
  const location = useLocation();
  const [activeTab, setActiveTab] = useState<DistributionTabId>('utilities');
  const utilityOrder: UtilityCompanyId[] = ['JEPCO', 'IDECO', 'EDCO'];
  const selectedUtilityId = JORDAN_GOVERNORATES.find((g) => g.id === selectedGovernorateId)?.utilityId;

  useEffect(() => {
    const tabParam = new URLSearchParams(location.search).get('tab');
    if (
      tabParam === 'utilities' ||
      tabParam === 'licensing' ||
      tabParam === 'governorates' ||
      tabParam === 'sld' ||
      tabParam === 'hybrid'
    ) {
      setActiveTab(tabParam);
    }
  }, [location.search]);

  return (
    <section id="utilities-guide" className="py-12 sm:py-14 bg-slate-50 border-t border-slate-200">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 space-y-6">
        <div className="max-w-3xl">
          <p className="text-xs font-semibold text-amber-700 mb-1.5">
            إجراءات الربط على الشبكة الكهربائية والمخططات المعتمدة
          </p>
          <h2 className="font-display text-2xl sm:text-3xl font-extrabold text-slate-900 mb-2">
            دليل شركات توزيع الكهرباء، المخططات الكهربائية (SLD)، وتعليمات الأنظمة الهجينة
          </h2>
          <p className="text-sm sm:text-base text-slate-600">
            تعرّف على الشركة المسؤولة في محافظتك، خطوات الترخيص، نماذج المخططات أحادية الخط المعتمدة للفحص، وأحدث تعليمات EMRC لتصدير الأنظمة الهجينة.
          </p>
        </div>

        {/* 5-Tab Switcher */}
        <div
          role="tablist"
          aria-label="أقسام دليل التوزيع والترخيص والمخططات الكهربائية"
          className="flex flex-wrap items-center gap-1.5 p-1.5 bg-white border border-slate-200 rounded-2xl"
        >
          {(
            [
              { id: 'utilities', label: '1. شركات التوزيع وحدود الربط' },
              { id: 'licensing', label: '2. خطوات الترخيص والوثائق' },
              { id: 'governorates', label: '3. المحافظات الـ 12 والإشعاع' },
              { id: 'sld', label: '4. المخططات أحادية الخط (SLD)' },
              { id: 'hybrid', label: '5. تعليمات EMRC للهجين والتصدير' },
            ] as Array<{ id: DistributionTabId; label: string }>
          ).map((tab) => {
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setActiveTab(tab.id)}
                className={`flex-1 min-w-[165px] px-3.5 py-2.5 text-xs sm:text-sm font-extrabold rounded-xl transition-colors cursor-pointer whitespace-nowrap ${
                  active
                    ? 'bg-slate-900 text-white'
                    : 'bg-slate-50 text-slate-700 hover:bg-slate-100 hover:text-slate-900'
                }`}
              >
                {tab.label}
              </button>
            );
          })}
        </div>

        {activeTab === 'utilities' && (
          <div className="space-y-6">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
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

            <UtilityConstraintsComparison selectedUtilityId={selectedUtilityId} />
          </div>
        )}

        {activeTab === 'licensing' && (
          <JordanLicensingProcedureSection selectedUtilityId={selectedUtilityId} />
        )}

        {activeTab === 'governorates' && (
          <div className="space-y-6">
            <div className="bg-white border border-slate-200 rounded-2xl p-5 sm:p-6">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-4">
                <div>
                  <h3 className="font-display text-base sm:text-lg font-extrabold text-slate-900">
                    اختر محافظتك لفتح صفحتها أو تحديث الحسابات
                  </h3>
                  <p className="text-xs text-slate-500">
                    ساعات الذروة الشمسية وزاوية الميل المثلى لكل محافظة
                  </p>
                </div>
                <div className="text-[11px] font-semibold text-slate-600 bg-slate-50 border border-slate-200 rounded-lg px-3 py-1.5 self-start sm:self-auto">
                  المصدر: <span className="font-mono-num font-bold text-slate-900">PVGIS 5.3</span>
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

            <JordanGovernoratesClimateCharts
              selectedGovernorateId={selectedGovernorateId}
              onSelectGovernorate={(govId) => {
                if (onNavigateSeoPath) {
                  onNavigateSeoPath(`/solar/${govId}`);
                } else {
                  onSelectGovernorate(govId);
                }
              }}
            />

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
        )}

        {activeTab === 'sld' && (
          <SingleLineDiagramLibrary selectedUtilityId={selectedUtilityId} />
        )}

        {activeTab === 'hybrid' && (
          <HybridEmrcRegulatoryTracker selectedUtilityId={selectedUtilityId} />
        )}
      </div>
    </section>
  );
};

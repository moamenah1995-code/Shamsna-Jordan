import React, { useMemo, useState } from 'react';
import {
  BatteryCharging,
  CalendarDays,
  Check,
  CheckSquare,
  ChevronDown,
  Clock,
  CloudSun,
  Download,
  Droplets,
  FileSpreadsheet,
  Printer,
  ShieldAlert,
  Square,
  Thermometer,
  Wind,
  Wrench,
  Zap,
} from 'lucide-react';
import { CalculatorInput, FullSolarFeasibilityResult, formatJod } from '../utils/calculatorEngine';
import {
  ENVIRONMENT_EXPOSURE_OPTIONS,
  EnvironmentExposureMode,
  MaintenanceCategory,
  SolarMaintenanceTask,
  buildMaintenanceCsv,
  buildMaintenanceIcs,
  generateSolarMaintenancePlan,
} from '../utils/maintenanceSchedule';

interface SolarMaintenanceScheduleProps {
  input: CalculatorInput;
  result: FullSolarFeasibilityResult;
}

type CategoryFilter = 'all' | MaintenanceCategory;

function triggerDownload(content: string, filename: string, mimeType: string) {
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

function getCategoryIcon(category: MaintenanceCategory) {
  switch (category) {
    case 'cleaning':
      return Droplets;
    case 'inverter_electrical':
      return Zap;
    case 'structural_bolts':
      return Wrench;
    case 'battery_storage':
      return BatteryCharging;
  }
}

export const SolarMaintenanceSchedule: React.FC<SolarMaintenanceScheduleProps> = ({
  input,
  result,
}) => {
  const [exposureMode, setExposureMode] = useState<EnvironmentExposureMode>('standard');
  const [categoryFilter, setCategoryFilter] = useState<CategoryFilter>('all');
  const [expandedTaskIds, setExpandedTaskIds] = useState<Record<string, boolean>>({
    'panel-washing-routine': true,
    'inverter-cooling-dust-service': true,
    'structural-bolt-torque-check': true,
  });
  const [completedStepKeys, setCompletedStepKeys] = useState<Record<string, boolean>>({});
  const [exportFeedback, setExportFeedback] = useState<string | null>(null);

  const plan = useMemo(
    () => generateSolarMaintenancePlan(input, result, exposureMode),
    [input, result, exposureMode]
  );

  const visibleTasks = useMemo(() => {
    if (categoryFilter === 'all') return plan.tasks;
    return plan.tasks.filter((task) => task.category === categoryFilter);
  }, [plan.tasks, categoryFilter]);

  const toggleExpandTask = (taskId: string) => {
    setExpandedTaskIds((prev) => ({
      ...prev,
      [taskId]: !prev[taskId],
    }));
  };

  const toggleStepDone = (taskId: string, stepIndex: number) => {
    const key = `${taskId}:${stepIndex}`;
    setCompletedStepKeys((prev) => ({
      ...prev,
      [key]: !prev[key],
    }));
  };

  const handleDownloadCsv = () => {
    const csv = buildMaintenanceCsv(plan);
    triggerDownload(
      csv,
      `جدول-صيانة-طاقة-شمسية-${plan.profile.governorateNameAr}-${plan.systemSizeKwp}kWp.csv`,
      'text/csv;charset=utf-8;'
    );
    setExportFeedback('تم تنزيل جدول الصيانة بصيغة CSV متوافقة مع Excel.');
  };

  const handleDownloadIcs = () => {
    const ics = buildMaintenanceIcs(plan);
    triggerDownload(
      ics,
      `تذكيرات-صيانة-شمسية-${plan.profile.governorateNameAr}.ics`,
      'text/calendar;charset=utf-8;'
    );
    setExportFeedback('تم تنزيل ملف تذكيرات التقويم (.ics) لإضافته إلى هاتفك.');
  };

  const filterOptions: Array<{ id: CategoryFilter; labelAr: string }> = [
    { id: 'all', labelAr: `كل المهام (${plan.tasks.length})` },
    { id: 'cleaning', labelAr: 'تنظيف الألواح' },
    { id: 'inverter_electrical', labelAr: 'فحص العاكس والكهرباء' },
    { id: 'structural_bolts', labelAr: 'شد البراغي والهيكل' },
    ...(plan.hasBatteries ? [{ id: 'battery_storage' as const, labelAr: 'البطاريات' }] : []),
  ];

  const getPriorityAccentClass = (priority: SolarMaintenanceTask['priority']) => {
    if (priority === 'mandatory') return 'text-amber-800';
    if (priority === 'recommended') return 'text-emerald-700';
    return 'text-slate-600';
  };

  return (
    <div dir="rtl" className="space-y-5">
      {/* 1. Climatic & Geographic Site Profile */}
      <div className="bg-white border border-slate-200 rounded-2xl p-5 sm:p-6 space-y-5">
        <div className="flex flex-wrap items-start justify-between gap-3 pb-4 border-b border-slate-100">
          <div>
            <div className="text-xs font-semibold text-amber-700">
              برنامج الصيانة الوقائية المخصص للموقع والمناخ
            </div>
            <h3 className="font-display text-lg sm:text-xl font-extrabold text-slate-900 mt-0.5">
              جدول الصيانة الدورية لمحافظة {plan.profile.governorateNameAr}
              {plan.profile.municipalityAr ? ` (${plan.profile.municipalityAr})` : ''}
            </h3>
            <p className="text-xs text-slate-500 mt-1">
              {plan.profile.zoneTitleAr} · نظام {plan.systemSizeKwp} kWp ({plan.panelCount} لوح · زاوية ميل{' '}
              <span className="font-mono-num">{plan.tiltDeg}°</span> · إنفيرتر{' '}
              <span className="font-mono-num">{plan.inverterCapacityKw} kW</span>)
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={handleDownloadCsv}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-xs font-bold text-slate-800 transition-colors cursor-pointer whitespace-nowrap"
            >
              <FileSpreadsheet className="w-3.5 h-3.5 text-emerald-700" aria-hidden="true" />
              <span>تصدير CSV</span>
            </button>
            <button
              type="button"
              onClick={handleDownloadIcs}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-xs font-bold text-white transition-colors cursor-pointer whitespace-nowrap"
            >
              <CalendarDays className="w-3.5 h-3.5 text-amber-400" aria-hidden="true" />
              <span>تذكيرات التقويم (.ics)</span>
            </button>
            <button
              type="button"
              onClick={() => window.print()}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-xs font-semibold text-slate-700 transition-colors cursor-pointer whitespace-nowrap print:hidden"
            >
              <Printer className="w-3.5 h-3.5" aria-hidden="true" />
              <span>طباعة</span>
            </button>
          </div>
        </div>

        {exportFeedback && (
          <div className="text-xs font-semibold text-emerald-800 bg-emerald-50 border border-emerald-200 rounded-xl px-3.5 py-2 flex items-center justify-between gap-2">
            <span>{exportFeedback}</span>
            <button
              type="button"
              onClick={() => setExportFeedback(null)}
              className="text-emerald-700 hover:text-emerald-950 font-bold cursor-pointer"
            >
              إغلاق
            </button>
          </div>
        )}

        {/* Climate Indicators Row */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
          <div className="bg-slate-50 border border-slate-200 rounded-xl p-3">
            <div className="flex items-center gap-1.5 text-slate-500">
              <Thermometer className="w-3.5 h-3.5 text-amber-600 shrink-0" aria-hidden="true" />
              <span>المدى الحراري التصميمي</span>
            </div>
            <div className="font-mono-num text-sm sm:text-base font-extrabold text-slate-900 mt-1">
              {plan.profile.winterMinTempC}°C إلى {plan.profile.summerMaxTempC}°C
            </div>
            <div className="text-[11px] text-slate-500 mt-0.5">
              يؤثر على تبريد العاكس وتمدد البراغي
            </div>
          </div>

          <div className="bg-slate-50 border border-slate-200 rounded-xl p-3">
            <div className="flex items-center gap-1.5 text-slate-500">
              <Wind className="w-3.5 h-3.5 text-slate-700 shrink-0" aria-hidden="true" />
              <span>أقصى رياح تصميمية</span>
            </div>
            <div className="font-mono-num text-sm sm:text-base font-extrabold text-slate-900 mt-1">
              {plan.profile.designWindKmh} كم/س
            </div>
            <div className="text-[11px] text-slate-500 mt-0.5">
              شد العزم: {plan.annualBoltInspections === 2 ? 'مرتين سنوياً' : 'سنوياً قبل الشتاء'}
            </div>
          </div>

          <div className="bg-slate-50 border border-slate-200 rounded-xl p-3">
            <div className="flex items-center gap-1.5 text-slate-500">
              <Droplets className="w-3.5 h-3.5 text-emerald-700 shrink-0" aria-hidden="true" />
              <span>الإنتاج السنوي المحمي</span>
            </div>
            <div className="font-mono-num text-sm sm:text-base font-extrabold text-emerald-700 mt-1">
              +{formatJod(plan.protectedKwhPerYear)} kWh
            </div>
            <div className="text-[11px] text-slate-500 mt-0.5">
              وفر إضافي ≈ {formatJod(plan.protectedJodPerYear)} د.أ/سنة ({plan.protectedYieldPct}%)
            </div>
          </div>

          <div className="bg-slate-50 border border-slate-200 rounded-xl p-3">
            <div className="flex items-center gap-1.5 text-slate-500">
              <Wrench className="w-3.5 h-3.5 text-amber-600 shrink-0" aria-hidden="true" />
              <span>تكلفة الصيانة التقديرية</span>
            </div>
            <div className="font-mono-num text-sm sm:text-base font-extrabold text-slate-900 mt-1">
              {formatJod(plan.diyEstimatedAnnualCostJod)}–{formatJod(plan.contractorAnnualOmJod)} د.أ
            </div>
            <div className="text-[11px] text-slate-500 mt-0.5">
              ذاتياً (مياه مفلترة) مقابل عقد شركة سنوي
            </div>
          </div>
        </div>

        {/* Live GPS Weather Note if Site Was Pinned */}
        {plan.profile.liveWeatherNoteAr && (
          <div className="flex items-center gap-2 text-xs text-slate-700 bg-amber-50/70 border border-amber-200 rounded-xl px-3.5 py-2.5">
            <CloudSun className="w-4 h-4 text-amber-700 shrink-0" aria-hidden="true" />
            <span>{plan.profile.liveWeatherNoteAr}</span>
          </div>
        )}

        {/* Site Micro-Environment Exposure Switcher */}
        <div className="space-y-2">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="text-xs font-bold text-slate-800">
              تخصيص الجدول حسب محيط التركيب الفعلي:
            </span>
            <span className="text-[11px] text-slate-500">
              {plan.profile.structureLabelAr} · {plan.profile.fastenerGradeAr}
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
            {ENVIRONMENT_EXPOSURE_OPTIONS.map((option) => {
              const isSelected = exposureMode === option.id;
              return (
                <button
                  key={option.id}
                  type="button"
                  onClick={() => setExposureMode(option.id)}
                  className={`text-right p-3 rounded-xl border transition-all cursor-pointer ${
                    isSelected
                      ? 'border-slate-900 bg-slate-900 text-white'
                      : 'border-slate-200 bg-white text-slate-700 hover:border-slate-300 hover:bg-slate-50'
                  }`}
                >
                  <div className="text-xs font-bold">{option.labelAr}</div>
                  <div
                    className={`text-[11px] mt-0.5 leading-snug ${
                      isSelected ? 'text-slate-300' : 'text-slate-500'
                    }`}
                  >
                    {option.descAr}
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        {/* Climate Risk Highlights */}
        <div className="pt-2 border-t border-slate-100 space-y-1.5">
          {plan.profile.climateRiskHighlightsAr.map((note, idx) => (
            <div key={idx} className="flex items-start gap-2 text-xs text-slate-700 leading-relaxed">
              <ShieldAlert className="w-3.5 h-3.5 text-amber-600 shrink-0 mt-0.5" aria-hidden="true" />
              <span>{note}</span>
            </div>
          ))}
        </div>
      </div>

      {/* 2. Actionable Periodic Maintenance Tasks */}
      <div className="bg-white border border-slate-200 rounded-2xl p-5 sm:p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h4 className="font-display text-base font-extrabold text-slate-900">
              قائمة أعمال الصيانة الموصى بها وطرق التنفيذ
            </h4>
            <p className="text-xs text-slate-500 mt-0.5">
              إجمالي سنوي مقدّر: <span className="font-mono-num font-semibold">{plan.annualCleaningCycles}</span> غسلات ألواح ·{' '}
              <span className="font-mono-num font-semibold">{plan.annualInverterInspections}</span> فحوصات عاكس ·{' '}
              <span className="font-mono-num font-semibold">{plan.annualBoltInspections}</span> فحص شد براغي وهيكل
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            {filterOptions.map((opt) => {
              const active = categoryFilter === opt.id;
              return (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => setCategoryFilter(opt.id)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-colors cursor-pointer whitespace-nowrap ${
                    active
                      ? 'bg-slate-900 text-white'
                      : 'bg-slate-100 text-slate-600 hover:bg-slate-200 hover:text-slate-900'
                  }`}
                >
                  {opt.labelAr}
                </button>
              );
            })}
          </div>
        </div>

        <div className="divide-y divide-slate-200 border border-slate-200 rounded-xl overflow-hidden">
          {visibleTasks.map((task) => {
            const Icon = getCategoryIcon(task.category);
            const isExpanded = !!expandedTaskIds[task.id];
            const completedCount = task.checklistStepsAr.filter(
              (_, idx) => !!completedStepKeys[`${task.id}:${idx}`]
            ).length;

            return (
              <div key={task.id} className="bg-white">
                <div className="p-4 sm:p-5 flex flex-wrap items-start justify-between gap-3">
                  <div className="flex items-start gap-3 flex-1 min-w-[240px]">
                    <div className="w-9 h-9 rounded-xl bg-slate-100 text-slate-800 flex items-center justify-center shrink-0 mt-0.5">
                      <Icon className="w-4 h-4 text-amber-600" aria-hidden="true" />
                    </div>
                    <div className="space-y-1">
                      <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[11px] font-semibold">
                        <span className="text-slate-500">{task.categoryLabelAr}</span>
                        <span className="text-slate-300">·</span>
                        <span className={getPriorityAccentClass(task.priority)}>
                          {task.priorityLabelAr}
                        </span>
                        <span className="text-slate-300">·</span>
                        <span className="text-slate-500">
                          {task.canOwnerPerform ? 'ينفذها المالك بأمان' : 'يوصى بفني متخصص'}
                        </span>
                      </div>
                      <h5 className="font-display text-sm sm:text-base font-extrabold text-slate-900">
                        {task.titleAr}
                      </h5>
                      <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-slate-600">
                        <span className="inline-flex items-center gap-1 font-semibold text-slate-900">
                          <Clock className="w-3.5 h-3.5 text-amber-600" aria-hidden="true" />
                          <span>التكرار: {task.frequencyAr}</span>
                        </span>
                        <span>الأشهر: {task.recommendedMonthsAr}</span>
                        <span className="font-mono-num text-slate-500">
                          المدة ~{task.estimatedDurationMin} دقيقة
                        </span>
                      </div>
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() => toggleExpandTask(task.id)}
                    aria-expanded={isExpanded}
                    className={`group inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border text-xs font-bold transition-all duration-200 cursor-pointer shrink-0 ${
                      isExpanded
                        ? 'bg-amber-50 border-amber-300 text-amber-900'
                        : 'border-slate-200 hover:bg-slate-50 hover:border-slate-300 text-slate-700'
                    }`}
                  >
                    <span className="font-mono-num text-[11px] text-slate-500">
                      {completedCount}/{task.checklistStepsAr.length}
                    </span>
                    <span>{isExpanded ? 'إخفاء التفاصيل' : 'خطوات الفحص'}</span>
                    <ChevronDown
                      className={`w-3.5 h-3.5 transition-transform duration-300 ease-out motion-reduce:transition-none ${
                        isExpanded ? 'rotate-180 text-amber-700' : 'rotate-0 group-hover:translate-y-0.5'
                      }`}
                      aria-hidden="true"
                    />
                  </button>
                </div>

                <div
                  aria-hidden={!isExpanded}
                  className={`grid transition-[grid-template-rows,opacity] duration-300 ease-out motion-reduce:transition-none ${
                    isExpanded
                      ? 'grid-rows-[1fr] opacity-100 visible'
                      : 'grid-rows-[0fr] opacity-0 invisible'
                  }`}
                >
                  <div className="overflow-hidden min-h-0">
                    <div
                      className={`px-4 sm:px-5 pb-4 sm:pb-5 pt-2 bg-slate-50/70 border-t border-slate-100 space-y-3 text-xs transition-transform duration-300 ease-out motion-reduce:transition-none ${
                        isExpanded ? 'translate-y-0' : '-translate-y-1.5'
                      }`}
                    >
                      <div className="text-slate-700 leading-relaxed">
                        <strong className="text-slate-900">السبب المناخي والهندسي: </strong>
                        {task.climateReasonAr}
                      </div>

                      <div className="text-slate-700">
                        <strong className="text-slate-900">التوقيت المثالي: </strong>
                        {task.bestTimeWindowAr}
                      </div>

                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-1">
                        <div>
                          <div className="font-bold text-slate-900 mb-1.5">المواصفات والأدوات المطلوبة</div>
                          <ul className="space-y-1 text-slate-600 list-disc pr-4">
                            {task.toolsAndSpecsAr.map((spec, idx) => (
                              <li key={idx}>{spec}</li>
                            ))}
                          </ul>
                        </div>

                        <div>
                          <div className="font-bold text-slate-900 mb-1.5">قائمة التحقق الميدانية (اضغط للتعليم)</div>
                          <div className="space-y-1.5">
                            {task.checklistStepsAr.map((step, idx) => {
                              const checked = !!completedStepKeys[`${task.id}:${idx}`];
                              return (
                                <button
                                  key={idx}
                                  type="button"
                                  onClick={() => toggleStepDone(task.id, idx)}
                                  className={`w-full text-right flex items-start gap-2 rounded-lg px-2 py-1.5 transition-all duration-200 cursor-pointer ${
                                    checked
                                      ? 'bg-emerald-50 text-emerald-900 line-through decoration-emerald-600/60'
                                      : 'hover:bg-white text-slate-700'
                                  }`}
                                >
                                  {checked ? (
                                    <CheckSquare
                                      className="w-4 h-4 text-emerald-700 shrink-0 mt-0.5 transition-transform duration-200 scale-110"
                                      aria-hidden="true"
                                    />
                                  ) : (
                                    <Square
                                      className="w-4 h-4 text-slate-400 shrink-0 mt-0.5 transition-transform duration-200"
                                      aria-hidden="true"
                                    />
                                  )}
                                  <span className="leading-relaxed">{step}</span>
                                </button>
                              );
                            })}
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* 3. 12-Month Jordan Climatic Maintenance Matrix */}
      <div className="bg-white border border-slate-200 rounded-2xl p-5 sm:p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h4 className="font-display text-base font-extrabold text-slate-900">
              التقويم المناخي السنوي (12 شهراً) — {plan.profile.governorateNameAr}
            </h4>
            <p className="text-xs text-slate-500 mt-0.5">
              توزيع أعمال التنظيف وفحص العاكس وشد البراغي على فصول السنة الأردنية
            </p>
          </div>
          <button
            type="button"
            onClick={handleDownloadIcs}
            className="inline-flex items-center gap-1.5 text-xs font-bold text-amber-700 hover:text-amber-800 cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" aria-hidden="true" />
            <span>تحميل التذكيرات (.ics)</span>
          </button>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-xs text-right border-collapse">
            <thead>
              <tr className="border-b border-slate-200 text-slate-500 bg-slate-50">
                <th className="py-2.5 px-3 font-bold">الشهر</th>
                <th className="py-2.5 px-3 font-bold">الحالة المناخية</th>
                <th className="py-2.5 px-3 font-bold text-center">الغبار</th>
                <th className="py-2.5 px-3 font-bold text-center">تنظيف الألواح</th>
                <th className="py-2.5 px-3 font-bold text-center">فحص العاكس</th>
                <th className="py-2.5 px-3 font-bold text-center">شد البراغي</th>
                {plan.hasBatteries && (
                  <th className="py-2.5 px-3 font-bold text-center">البطاريات</th>
                )}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {plan.monthlyCalendar.map((row) => {
                const isMajorService = row.inverterCheck || row.boltTorqueCheck;
                return (
                  <tr
                    key={row.monthIndex}
                    className={isMajorService ? 'bg-amber-50/40' : 'bg-white'}
                  >
                    <td className="py-2.5 px-3 font-bold text-slate-900 whitespace-nowrap">
                      {row.monthNameAr}
                    </td>
                    <td className="py-2.5 px-3 text-slate-600">{row.climateTagAr}</td>
                    <td className="py-2.5 px-3 text-center whitespace-nowrap">
                      <span
                        className={`font-semibold ${
                          row.dustRisk === 'high'
                            ? 'text-amber-700'
                            : row.dustRisk === 'medium'
                              ? 'text-slate-700'
                              : 'text-emerald-700'
                        }`}
                      >
                        {row.dustRisk === 'high'
                          ? 'مرتفع'
                          : row.dustRisk === 'medium'
                            ? 'متوسط'
                            : 'منخفض'}
                      </span>
                    </td>
                    <td className="py-2.5 px-3 text-center font-mono-num font-bold text-slate-900">
                      {row.cleaningSessions > 0 ? `×${row.cleaningSessions}` : 'أمطار'}
                    </td>
                    <td className="py-2.5 px-3 text-center">
                      {row.inverterCheck ? (
                        <Check
                          className="w-4 h-4 text-emerald-700 mx-auto"
                          aria-label="فحص العاكس موصى به"
                        />
                      ) : (
                        <span className="text-slate-300">—</span>
                      )}
                    </td>
                    <td className="py-2.5 px-3 text-center">
                      {row.boltTorqueCheck ? (
                        <Check
                          className="w-4 h-4 text-amber-700 mx-auto"
                          aria-label="شد البراغي موصى به"
                        />
                      ) : (
                        <span className="text-slate-300">—</span>
                      )}
                    </td>
                    {plan.hasBatteries && (
                      <td className="py-2.5 px-3 text-center">
                        {row.batteryCheck ? (
                          <Check
                            className="w-4 h-4 text-emerald-700 mx-auto"
                            aria-label="فحص البطاريات موصى به"
                          />
                        ) : (
                          <span className="text-slate-300">—</span>
                        )}
                      </td>
                    )}
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};

export default SolarMaintenanceSchedule;

import React, { useState } from 'react';
import { BarChart3 } from 'lucide-react';
import type { ProjectionResult, ScenarioId } from '../../utils/dynamicProjectionEngine';
import type { PanelTechnologyId } from '../../utils/engineeringAssumptions';
import type { MountingVentilationId } from '../../utils/seasonalThermalModel';
import { ScenarioSelector } from './ScenarioSelector';
import { CashFlowChart } from './CashFlowChart';
import { DegradationChart } from './DegradationChart';
import { ResilienceScoreCard } from './ResilienceScoreCard';
import { ScenarioComparisonTable } from './ScenarioComparisonTable';

export interface ScenarioViewProps {
  projection: ProjectionResult;
  systemInfo: {
    capacity_kWp: number;
    location: string;
    systemType: string;
    initialCapexJod?: number;
    initialProductionKwh?: number;
    governorateId?: string;
    panelTechnology?: PanelTechnologyId;
    mountingVentilation?: MountingVentilationId;
    csfOverride?: number;
    monthlyAmbientTempOverride?: number[] | null;
  };
  onScenarioChange?: (scenarios: string[]) => void;
}

export const ScenarioAnalysisDashboard: React.FC<ScenarioViewProps> = ({
  projection,
  systemInfo,
  onScenarioChange,
}) => {
  const [activeScenarios, setActiveScenarios] = useState<ScenarioId[]>([
    'pessimistic',
    'realistic',
    'optimistic',
  ]);

  const handleScenarioUpdate = (next: ScenarioId[]) => {
    setActiveScenarios(next);
    onScenarioChange?.(next);
  };

  const handleLegendToggle = (id: ScenarioId) => {
    if (activeScenarios.includes(id)) {
      if (activeScenarios.length <= 1) return;
      handleScenarioUpdate(activeScenarios.filter((s) => s !== id));
    } else {
      handleScenarioUpdate([...activeScenarios, id]);
    }
  };

  const primaryScenario: ScenarioId = activeScenarios.includes('realistic')
    ? 'realistic'
    : activeScenarios[0] ?? 'realistic';

  const inferredCapexJod =
    systemInfo.initialCapexJod ??
    Math.round(
      Math.max(
        1000,
        (projection.scenarios.realistic.years[0]?.netCashFlow_JOD ?? 0) -
          (projection.scenarios.realistic.years[0]?.cumulativeCashFlow_JOD ?? 0)
      )
    );

  return (
    <section dir="rtl" className="space-y-6">
      {/* Header & Interactive Scenario Selector */}
      <div className="bg-white border border-slate-200 rounded-2xl p-5 sm:p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-slate-100">
          <div className="space-y-0.5">
            <div className="flex items-center gap-2 text-xs font-extrabold text-emerald-700">
              <BarChart3 className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span>التحليل المالي والهندسي الديناميكي · 25 عاماً</span>
            </div>
            <h3 className="font-display text-base sm:text-lg font-extrabold text-slate-900">
              توقعات الأداء والعوائد المالية — {systemInfo.capacity_kWp} kWp ({systemInfo.location} · {systemInfo.systemType})
            </h3>
          </div>
          <span className="font-mono-num text-xs font-bold text-slate-600">
            إحلال العاكس: السنة {projection.inverterReplacementYear}
            {projection.batteryReplacementYear ? ` · البطاريات: السنة ${projection.batteryReplacementYear}` : ''}
          </span>
        </div>

        <ScenarioSelector
          selectedScenarios={activeScenarios}
          onChange={handleScenarioUpdate}
        />
      </div>

      {/* Main Cumulative Cash Flow Line Chart */}
      <CashFlowChart
        projection={projection}
        activeScenarios={activeScenarios}
        onToggleScenario={handleLegendToggle}
      />

      {/* Degradation Area Chart + Circular Resilience Score Card */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
        <div className="lg:col-span-7 flex flex-col">
          <DegradationChart
            projection={projection}
            primaryScenario={primaryScenario}
            initialProductionKwh={systemInfo.initialProductionKwh}
            locationName={systemInfo.location}
            governorateId={systemInfo.governorateId}
            defaultPanelTechnology={systemInfo.panelTechnology}
            defaultMountingVentilation={systemInfo.mountingVentilation}
            csfOverride={systemInfo.csfOverride}
            monthlyAmbientTempOverride={systemInfo.monthlyAmbientTempOverride}
          />
        </div>
        <div className="lg:col-span-5 flex flex-col">
          <ResilienceScoreCard
            score={projection.resilienceScore}
            breakdown={projection.resilienceBreakdown}
          />
        </div>
      </div>

      {/* Full Scenario Comparison Table */}
      <ScenarioComparisonTable
        projection={projection}
        initialCapexJod={inferredCapexJod}
      />
    </section>
  );
};

export default ScenarioAnalysisDashboard;

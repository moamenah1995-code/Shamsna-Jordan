import React, { Suspense, lazy, useState } from 'react';
import { Sparkles } from 'lucide-react';

const LazyAdvisorPanel = lazy(async () => {
  const [{ SolarAdvisorChat }, { calculateSolarFeasibility }] = await Promise.all([
    import('./SolarAdvisorChat'),
    import('../utils/calculatorEngine'),
  ]);

  const defaultResult = calculateSolarFeasibility({
    inputMode: 'kwh',
    monthlyBillJod: 120,
    monthlyKwh: 950,
    governorateId: 'amman',
    sector: 'residential_subsidized',
    mountingType: 'rooftop',
    panelWattage: 610,
    billingScheme: 'net_billing',
    selfConsumptionRatioPct: 18,
    coverageTargetPct: 100,
    systemArchitecture: 'on_grid',
    azimuthDeg: 180,
    tiltDeg: 30,
    shadingLossPct: 0,
    availableRoofAreaM2: null,
    siteLocation: null,
    municipalityAr: 'أمانة عمّان الكبرى',
    roofStructureType: 'concrete',
    contractualPhase: '1_phase',
    obstacles: ['parapet', 'water_tank'],
    roofOrientationMode: 'south',
    hasPartialShading: false,
    daytimeHeaterOrPump: false,
    waterHeaterType: 'solar_heater',
    loadProfileId: 'residential_evening',
    dcCableLengthM: 25,
    acCableLengthM: 20,
    batteryDodPct: 90,
  });

  const DefaultAdvisor: React.FC = () => (
    <SolarAdvisorChat result={defaultResult} defaultOpen />
  );

  return { default: DefaultAdvisor };
});

export const SolarAdvisorLauncher: React.FC = () => {
  const [activated, setActivated] = useState(false);

  if (activated) {
    return (
      <Suspense fallback={null}>
        <LazyAdvisorPanel />
      </Suspense>
    );
  }

  return (
    <div
      dir="rtl"
      className="no-print fixed bottom-4 left-4 z-40 flex flex-col items-start gap-2.5 max-w-[calc(100vw-2rem)]"
    >
      <button
        type="button"
        onClick={() => setActivated(true)}
        className="inline-flex items-center gap-2.5 min-h-[44px] px-4 py-3 rounded-2xl bg-slate-900 hover:bg-slate-800 text-white shadow-lg border border-slate-700 transition-all cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-500"
        aria-label="افتح بوت المستشار الهندسي"
      >
        <Sparkles className="w-4 h-4 text-amber-300 shrink-0" aria-hidden="true" />
        <span className="text-xs sm:text-sm font-bold whitespace-nowrap">
          بوت المستشار الهندسي
        </span>
      </button>
    </div>
  );
};

export default SolarAdvisorLauncher;

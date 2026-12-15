import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  calculate25YearProjection,
  type SystemInputs,
} from '../utils/dynamicProjectionEngine';
import {
  resolveClimateStressByCoordinates,
  type SiteLiveClimateTelemetry,
} from '../utils/jordanGeoCsfResolver';
import type { CalculatorInput, FullSolarFeasibilityResult } from '../utils/calculatorEngine';
import { ScenarioAnalysisDashboard } from './projection/ScenarioAnalysisDashboard';
import { ClimateStressMapSelector } from './projection/ClimateStressMapSelector';

interface DynamicScenarioProjectionSectionProps {
  input: CalculatorInput;
  result: FullSolarFeasibilityResult;
  onChangeInput?: (patch: Partial<CalculatorInput>) => void;
}

export const DynamicScenarioProjectionSection: React.FC<DynamicScenarioProjectionSectionProps> = ({
  input,
  result,
  onChangeInput,
}) => {
  const [coords, setCoords] = useState<{ lat: number; lng: number }>(() => ({
    lat: input.siteLocation?.lat ?? result.governorate.lat,
    lng: input.siteLocation?.lng ?? result.governorate.lng,
  }));

  const [liveTelemetry, setLiveTelemetry] = useState<SiteLiveClimateTelemetry | null>(() => {
    if (!input.siteLocation) return null;
    const w = input.siteLocation.weather;
    return {
      ambientTempC: w?.temperatureC ?? null,
      windSpeedKmh: w?.windSpeedKmh ?? null,
      humidityPct: w?.humidityPct ?? null,
      cloudCoverPct: w?.cloudCoverPct ?? null,
      conditionAr: w?.conditionAr ?? null,
      annualMeanTempC: w?.annualMeanTempC ?? null,
      annualSummerMaxTempC: w?.summerDesignMaxTempC ?? null,
      annualWinterMinTempC: w?.winterDesignMinTempC ?? null,
      monthlyAmbientTempC: w?.monthlyAmbientTempC ?? null,
      elevationM: w?.elevationM ?? null,
      pm10UgM3: w?.pm10UgM3 ?? null,
      annualPm10UgM3: w?.pm10UgM3 ?? null,
      annualDustUgM3: w?.dustUgM3 ?? null,
      formattedAddressAr: input.siteLocation.addressAr ?? null,
      municipalityAr: input.siteLocation.municipalityAr ?? null,
    };
  });

  // Sync map coordinates & external weather telemetry when siteLocation changes from RoofSolarMapAnalyzer
  useEffect(() => {
    if (input.siteLocation) {
      setCoords({
        lat: input.siteLocation.lat,
        lng: input.siteLocation.lng,
      });
      const w = input.siteLocation.weather;
      if (w) {
        setLiveTelemetry((prev) => ({
          ...prev,
          ambientTempC: w.temperatureC ?? prev?.ambientTempC ?? null,
          windSpeedKmh: w.windSpeedKmh ?? prev?.windSpeedKmh ?? null,
          humidityPct: w.humidityPct ?? prev?.humidityPct ?? null,
          cloudCoverPct: w.cloudCoverPct ?? prev?.cloudCoverPct ?? null,
          conditionAr: w.conditionAr ?? prev?.conditionAr ?? null,
          annualMeanTempC: w.annualMeanTempC ?? prev?.annualMeanTempC ?? null,
          annualSummerMaxTempC: w.summerDesignMaxTempC ?? prev?.annualSummerMaxTempC ?? null,
          annualWinterMinTempC: w.winterDesignMinTempC ?? prev?.annualWinterMinTempC ?? null,
          monthlyAmbientTempC: w.monthlyAmbientTempC ?? prev?.monthlyAmbientTempC ?? null,
          elevationM: w.elevationM ?? prev?.elevationM ?? null,
          pm10UgM3: w.pm10UgM3 ?? prev?.pm10UgM3 ?? null,
          annualPm10UgM3: w.pm10UgM3 ?? prev?.annualPm10UgM3 ?? null,
          annualDustUgM3: w.dustUgM3 ?? prev?.annualDustUgM3 ?? null,
          formattedAddressAr: input.siteLocation?.addressAr ?? prev?.formattedAddressAr ?? null,
          municipalityAr: input.siteLocation?.municipalityAr ?? prev?.municipalityAr ?? null,
        }));
      }
    } else {
      setCoords({
        lat: result.governorate.lat,
        lng: result.governorate.lng,
      });
      setLiveTelemetry(null);
    }
  }, [
    input.siteLocation,
    result.governorate.id,
    result.governorate.lat,
    result.governorate.lng,
  ]);

  const resolvedGeo = useMemo(
    () => resolveClimateStressByCoordinates(coords.lat, coords.lng, liveTelemetry),
    [coords.lat, coords.lng, liveTelemetry]
  );

  const handleSelectCoordinates = useCallback(
    (lat: number, lng: number, telemetry?: SiteLiveClimateTelemetry | null) => {
      setCoords({ lat, lng });
      if (telemetry !== undefined) {
        setLiveTelemetry(telemetry);
      }
      const nextProfile = resolveClimateStressByCoordinates(lat, lng, telemetry ?? null);
      if (onChangeInput) {
        const hasAnySiteWeather =
          nextProfile.liveAmbientTempC !== null ||
          nextProfile.csfSource === 'coordinate_telemetry';
        onChangeInput({
          governorateId: nextProfile.governorateId,
          municipalityAr:
            nextProfile.municipalityAr ||
            nextProfile.governorate.municipalitiesAr[0] ||
            input.municipalityAr,
          siteLocation: {
            lat,
            lng,
            addressAr:
              nextProfile.formattedAddressAr || `قرب ${nextProfile.governorateNameAr}`,
            municipalityAr: nextProfile.municipalityAr,
            source: 'map_click',
            buildingAreaM2: input.siteLocation?.buildingAreaM2 ?? null,
            solarApiSunshineHours: input.siteLocation?.solarApiSunshineHours ?? null,
            weather: hasAnySiteWeather
              ? {
                  temperatureC:
                    nextProfile.liveAmbientTempC ?? nextProfile.avgAnnualAmbientTempC,
                  windSpeedKmh: nextProfile.liveWindSpeedKmh ?? 12,
                  humidityPct: nextProfile.liveHumidityPct ?? 40,
                  cloudCoverPct: telemetry?.cloudCoverPct ?? 10,
                  conditionAr:
                    nextProfile.liveWeatherConditionAr ?? 'صحو مشمس (المرجع المناخي)',
                  winterDesignMinTempC: nextProfile.winterDesignTempC,
                  summerDesignMaxTempC: nextProfile.summerDesignTempC,
                  annualMeanTempC: nextProfile.avgAnnualAmbientTempC,
                  monthlyAmbientTempC: nextProfile.monthlyAmbientTempC,
                  annualDustImpactPct: nextProfile.dustImpactPct,
                  pm10UgM3: nextProfile.annualPm10UgM3 ?? nextProfile.livePm10UgM3,
                  dustUgM3: nextProfile.annualDustUgM3,
                  csfPct: nextProfile.csfPct,
                  elevationM: nextProfile.elevationM,
                  source:
                    telemetry?.weatherSource === 'google_weather'
                      ? 'live_open_meteo'
                      : (telemetry?.weatherSource ?? 'governorate_baseline'),
                }
              : (input.siteLocation?.weather ?? null),
          },
        });
      }
    },
    [
      input.municipalityAr,
      input.siteLocation?.buildingAreaM2,
      input.siteLocation?.solarApiSunshineHours,
      input.siteLocation?.weather,
      onChangeInput,
    ]
  );

  const projectionInputs: SystemInputs = useMemo(() => {
    const sysType: SystemInputs['systemType'] =
      result.systemArchitecture === 'hybrid'
        ? 'hybrid'
        : result.systemArchitecture === 'off_grid'
          ? 'off-grid'
          : 'on-grid';
    const panelType: SystemInputs['panelType'] =
      input.panelTechnology === 'mono_perc' ? 'PERC' : 'N-Type';

    const invCost = Math.round(
      result.inverterCapacityKw * result.marketPriceIndex.inverterBenchmarkJodPerKw
    );

    return {
      systemCapacity_kWp: Math.max(1, result.systemSizeKwp),
      totalCost_JOD: Math.max(500, result.estimatedCostAvgJod),
      governorate: resolvedGeo.governorateId,
      systemType: sysType,
      panelType,
      inverterCost_JOD: Math.max(300, invCost),
      inverterWarranty_years: 10,
      batteryCost_JOD: sysType !== 'on-grid' ? Math.max(0, result.batteryCostJod) : undefined,
      batteryCapacity_kWh: sysType !== 'on-grid' ? Math.max(0, result.batteryKwh) : undefined,
      batteryDoD: 0.9,
      roomTemperature_C: resolvedGeo.recommendedBatteryRoomTempC,
      initialTariff_filsPerKWh: Math.max(40, Math.round(result.effectiveTariffJodPerKwh * 1000)),
      annualProduction_kWh: Math.max(500, result.annualGenerationKwh),
      discountRate: 0.06,
      maintenanceCost_annual_JOD: Math.max(0, result.annualOmCostJod),
      cleaningCost_perSession_JOD: Math.max(15, Math.round(result.systemSizeKwp * 3)),
      cleaningFrequency: resolvedGeo.recommendedCleaningFrequency,
      structureGrade: input.mountingType === 'elevated' ? 'HDG' : 'Aluminum',
      hasAfciInverter: true,
      panelWarranty_years: 30,
      csfOverride: resolvedGeo.csf,
      climateSuitabilityBonusOverride: resolvedGeo.climateSuitabilityBonus,
    };
  }, [
    input.mountingType,
    input.panelTechnology,
    resolvedGeo.climateSuitabilityBonus,
    resolvedGeo.csf,
    resolvedGeo.governorateId,
    resolvedGeo.recommendedBatteryRoomTempC,
    resolvedGeo.recommendedCleaningFrequency,
    result,
  ]);

  const projection = useMemo(
    () => calculate25YearProjection(projectionInputs),
    [projectionInputs]
  );

  const systemTypeAr =
    result.systemArchitecture === 'hybrid'
      ? 'هجين (Hybrid)'
      : result.systemArchitecture === 'off_grid'
        ? 'معزول (Off-Grid)'
        : 'متصل بالشبكة (On-Grid)';

  return (
    <div className="space-y-6">
      <ClimateStressMapSelector
        selectedLat={coords.lat}
        selectedLng={coords.lng}
        liveTelemetry={liveTelemetry}
        onSelectCoordinates={handleSelectCoordinates}
        onTelemetryResolved={setLiveTelemetry}
      />

      <ScenarioAnalysisDashboard
        projection={projection}
        systemInfo={{
          capacity_kWp: result.systemSizeKwp,
          location: resolvedGeo.governorateNameAr,
          systemType: systemTypeAr,
          initialCapexJod: result.estimatedCostAvgJod,
          initialProductionKwh: result.annualGenerationKwh,
          governorateId: resolvedGeo.governorateId,
          panelTechnology:
            input.panelTechnology === 'mono_perc' || input.panelTechnology === 'thin_film'
              ? input.panelTechnology
              : 'ntopcon',
          mountingVentilation:
            input.roofStructureType === 'sandwich_panel'
              ? 'sandwich_panel'
              : input.mountingType === 'elevated'
                ? 'elevated'
                : 'rooftop',
          csfOverride: resolvedGeo.csf,
          monthlyAmbientTempOverride: resolvedGeo.monthlyAmbientTempC,
        }}
      />
    </div>
  );
};

export default DynamicScenarioProjectionSection;

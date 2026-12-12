import { JORDAN_GOVERNORATES, type GovernorateData } from '../data/jordanSolarData';
import {
  calculateSolarFeasibility,
  getMonthlyProductionSimulation,
  type CalculatorInput,
} from '../utils/calculatorEngine';
import { calculateStandaloneSolarFeasibility } from '../features/standaloneSolarSystem/standaloneEngine';
import { analyzeGovernorateTiltAngles } from '../utils/tiltOptimizerEngine';

export interface GovernorateSnapshot {
  id: string;
  nameAr: string;
  utilityId: string;
  elevationM: number;
  psh: number;
  optimalPoaPsh: number;
  annualGhiKwhM2: number;
  annualPoaKwhM2: number;
  monthlyGhiSum: number;
  monthlyPoaSum: number;
  avgAnnualAmbientTempC: number;
  avgDaytimeCellTempC: number;
  summerDesignTempC: number;
  winterDesignTempC: number;
  historicalMinTempC: number;
  historicalMaxTempC: number;
  pvgisSpecificYield: number;
  gsaSpecificYield: number;
  calculatedYieldFeasibility: number;
  calculatedSpecificYieldStandalone: number;
  tiltOptimizerFixedYield: number;
  pureSystemPrPct: number;
  summerPeakThermalLossPct: number;
  resolvedTMinSiteC: number;
  monthlySimSumKwh: number;
  rawGov: GovernorateData;
}

export interface GovernoratePairComparison {
  govA: string;
  govB: string;
  ghiDiffKwhM2: number;
  poaDiffKwhM2: number;
  monthlyGhiVectorL1Diff: number;
  monthlyPoaVectorL1Diff: number;
  annualTempDiffC: number;
  monthlyTempVectorL1Diff: number;
  pvgisYieldDiff: number;
  calculatedYieldDiff: number;
  standaloneYieldDiff: number;
  passedAllDistinctChecks: boolean;
  collisions: string[];
}

export interface PerGovernorateCheckResult {
  governorateId: string;
  nameAr: string;
  snapshot: GovernorateSnapshot;
  boundsPassed: boolean;
  uniquenessPassed: boolean;
  passed: boolean;
  failures: string[];
}

export interface GovernorateIndependenceReport {
  executedAtIso: string;
  expectedGovernorateIds: readonly string[];
  totalGovernorates: number;
  totalPairsChecked: number;
  passedGovernorates: number;
  failedGovernorates: number;
  collidingPairsCount: number;
  distinctCounts: {
    psh: number;
    optimalPoaPsh: number;
    annualGhiKwhM2: number;
    annualPoaKwhM2: number;
    monthlyGhiCurves: number;
    monthlyPoaCurves: number;
    avgAnnualAmbientTempC: number;
    monthlyTempCurves: number;
    pvgisSpecificYield: number;
    gsaSpecificYield: number;
    calculatedYieldFeasibility: number;
    calculatedYieldStandalone: number;
    tiltOptimizerFixedYield: number;
  };
  perGovernorateResults: PerGovernorateCheckResult[];
  pairComparisons: GovernoratePairComparison[];
  regionalSanityChecks: Array<{
    id: string;
    description: string;
    passed: boolean;
    details: string;
  }>;
  overallPassed: boolean;
}

const EXPECTED_GOVERNORATE_IDS = [
  'amman',
  'irbid',
  'zarqa',
  'balqa',
  'madaba',
  'karak',
  'tafilah',
  'maan',
  'aqaba',
  'jerash',
  'ajloun',
  'mafraq',
] as const;

function vectorL1Distance(a: readonly number[], b: readonly number[]): number {
  const len = Math.min(a.length, b.length);
  let sum = 0;
  for (let i = 0; i < len; i++) {
    sum += Math.abs(a[i] - b[i]);
  }
  return Number(sum.toFixed(4));
}

function buildBaselineInput(gov: GovernorateData): CalculatorInput {
  return {
    sector: 'residential_subsidized',
    inputMode: 'kwh',
    monthlyBillJod: 100,
    auxiliaryFeesJod: 0,
    monthlyKwh: 1000,
    panelWattage: 610,
    governorateId: gov.id,
    mountingType: 'rooftop',
    roofStructureType: 'concrete',
    roofOrientationMode: 'south',
    tiltDeg: gov.optimalTiltDeg,
    azimuthDeg: 180,
    billingScheme: 'net_billing',
    systemArchitecture: 'on_grid',
    contractualPhase: '3_phase',
    selfConsumptionRatioPct: 25,
    coverageTargetPct: 100,
  };
}

export function runGovernorateIndependenceTests(): GovernorateIndependenceReport {
  const snapshots: GovernorateSnapshot[] = JORDAN_GOVERNORATES.map((gov) => {
    const feas = calculateSolarFeasibility(buildBaselineInput(gov));
    const standalone = calculateStandaloneSolarFeasibility({
      inputMode: 'kwh',
      monthlyBillJod: 100,
      monthlyKwh: 1000,
      sector: 'residential_subsidized',
      industrialTariffFils: 95,
      governorateId: gov.id,
      architecture: 'on_grid',
      mountingType: 'concrete_rooftop',
      panelWattage: 580,
      coverageTargetPct: 100,
      selfConsumptionPct: 25,
      hybridBatteryKwh: 10,
      offGridAutonomyDays: 1.5,
      tiltDeg: gov.optimalTiltDeg,
      azimuthDeg: 180,
    });
    const tiltOpt = analyzeGovernorateTiltAngles({
      governorateId: gov.id,
      systemPr: feas.pureSystemPr,
      customBaselineTiltDeg: 10,
    });
    const monthlySim = getMonthlyProductionSimulation(
      feas.systemSizeKwp,
      gov.psh,
      1000,
      feas.performanceRatio,
      gov.id
    );
    const monthlySimSumKwh = monthlySim.reduce((s, m) => s + m.estimatedGenerationKwh, 0);

    return {
      id: gov.id,
      nameAr: gov.nameAr,
      utilityId: gov.utilityId,
      elevationM: gov.elevationM,
      psh: gov.psh,
      optimalPoaPsh: gov.optimalPoaPsh,
      annualGhiKwhM2: gov.avgAnnualIrradianceKwhM2,
      annualPoaKwhM2: gov.annualOptimalPoaKwhM2,
      monthlyGhiSum: gov.monthlyIrradiationGhiKwhM2.reduce((a, b) => a + b, 0),
      monthlyPoaSum: gov.monthlyOptimalPoaKwhM2.reduce((a, b) => a + b, 0),
      avgAnnualAmbientTempC: gov.avgAnnualAmbientTempC,
      avgDaytimeCellTempC: gov.avgDaytimeCellTempC,
      summerDesignTempC: gov.summerDesignTempC,
      winterDesignTempC: gov.winterDesignTempC,
      historicalMinTempC: gov.historicalMinTempC,
      historicalMaxTempC: gov.historicalMaxTempC,
      pvgisSpecificYield: gov.pvgisSpecificYieldKwhPerKwp,
      gsaSpecificYield: gov.gsaSpecificYieldKwhPerKwp,
      calculatedYieldFeasibility: feas.calibratedSpecificYieldKwhPerKwp,
      calculatedSpecificYieldStandalone: Number(
        (standalone.annualGenerationKwh / Math.max(0.1, standalone.systemSizeKwp)).toFixed(2)
      ),
      tiltOptimizerFixedYield: tiltOpt.annualSpecificYieldFixed,
      pureSystemPrPct: feas.pureSystemPrPct,
      summerPeakThermalLossPct: feas.thermalPrBreakdown.summerPeakThermalLossPct,
      resolvedTMinSiteC: feas.electricalDesign.tMinSiteC,
      monthlySimSumKwh,
      rawGov: gov,
    };
  });

  // Uniqueness counts across all 12 governorates
  const distinctCounts = {
    psh: new Set(snapshots.map((s) => s.psh)).size,
    optimalPoaPsh: new Set(snapshots.map((s) => s.optimalPoaPsh)).size,
    annualGhiKwhM2: new Set(snapshots.map((s) => s.annualGhiKwhM2)).size,
    annualPoaKwhM2: new Set(snapshots.map((s) => s.annualPoaKwhM2)).size,
    monthlyGhiCurves: new Set(snapshots.map((s) => s.rawGov.monthlyIrradiationGhiKwhM2.join(','))).size,
    monthlyPoaCurves: new Set(snapshots.map((s) => s.rawGov.monthlyOptimalPoaKwhM2.join(','))).size,
    avgAnnualAmbientTempC: new Set(snapshots.map((s) => s.avgAnnualAmbientTempC)).size,
    monthlyTempCurves: new Set(snapshots.map((s) => s.rawGov.monthlyAmbientTempC.join(','))).size,
    pvgisSpecificYield: new Set(snapshots.map((s) => s.pvgisSpecificYield)).size,
    gsaSpecificYield: new Set(snapshots.map((s) => s.gsaSpecificYield)).size,
    calculatedYieldFeasibility: new Set(snapshots.map((s) => s.calculatedYieldFeasibility)).size,
    calculatedYieldStandalone: new Set(snapshots.map((s) => s.calculatedSpecificYieldStandalone)).size,
    tiltOptimizerFixedYield: new Set(snapshots.map((s) => s.tiltOptimizerFixedYield)).size,
  };

  // All 66 pairwise comparisons (i < j) ensuring NO two governorates match on irradiance, temp, or yield
  const pairComparisons: GovernoratePairComparison[] = [];
  const peerCollisionMap = new Map<string, string[]>(snapshots.map((s) => [s.id, []]));

  for (let i = 0; i < snapshots.length; i++) {
    for (let j = i + 1; j < snapshots.length; j++) {
      const a = snapshots[i];
      const b = snapshots[j];
      const collisions: string[] = [];

      const ghiDiffKwhM2 = Math.abs(a.annualGhiKwhM2 - b.annualGhiKwhM2);
      const poaDiffKwhM2 = Math.abs(a.annualPoaKwhM2 - b.annualPoaKwhM2);
      const monthlyGhiVectorL1Diff = vectorL1Distance(
        a.rawGov.monthlyIrradiationGhiKwhM2,
        b.rawGov.monthlyIrradiationGhiKwhM2
      );
      const monthlyPoaVectorL1Diff = vectorL1Distance(
        a.rawGov.monthlyOptimalPoaKwhM2,
        b.rawGov.monthlyOptimalPoaKwhM2
      );
      const annualTempDiffC = Number(
        Math.abs(a.avgAnnualAmbientTempC - b.avgAnnualAmbientTempC).toFixed(2)
      );
      const monthlyTempVectorL1Diff = vectorL1Distance(
        a.rawGov.monthlyAmbientTempC,
        b.rawGov.monthlyAmbientTempC
      );
      const pvgisYieldDiff = Math.abs(a.pvgisSpecificYield - b.pvgisSpecificYield);
      const calculatedYieldDiff = Math.abs(
        a.calculatedYieldFeasibility - b.calculatedYieldFeasibility
      );
      const standaloneYieldDiff = Number(
        Math.abs(a.calculatedSpecificYieldStandalone - b.calculatedSpecificYieldStandalone).toFixed(2)
      );

      if (ghiDiffKwhM2 === 0) collisions.push('annualGhiKwhM2');
      if (poaDiffKwhM2 === 0) collisions.push('annualPoaKwhM2');
      if (monthlyGhiVectorL1Diff === 0) collisions.push('monthlyIrradiationGhiKwhM2');
      if (monthlyPoaVectorL1Diff === 0) collisions.push('monthlyOptimalPoaKwhM2');
      if (annualTempDiffC === 0) collisions.push('avgAnnualAmbientTempC');
      if (monthlyTempVectorL1Diff === 0) collisions.push('monthlyAmbientTempC');
      if (pvgisYieldDiff === 0) collisions.push('pvgisSpecificYieldKwhPerKwp');
      if (calculatedYieldDiff === 0) collisions.push('calibratedSpecificYieldKwhPerKwp');
      if (standaloneYieldDiff === 0) collisions.push('standaloneSpecificYield');

      if (collisions.length > 0) {
        peerCollisionMap.get(a.id)?.push(`${b.id}: ${collisions.join(', ')}`);
        peerCollisionMap.get(b.id)?.push(`${a.id}: ${collisions.join(', ')}`);
      }

      pairComparisons.push({
        govA: a.id,
        govB: b.id,
        ghiDiffKwhM2,
        poaDiffKwhM2,
        monthlyGhiVectorL1Diff,
        monthlyPoaVectorL1Diff,
        annualTempDiffC,
        monthlyTempVectorL1Diff,
        pvgisYieldDiff,
        calculatedYieldDiff,
        standaloneYieldDiff,
        passedAllDistinctChecks: collisions.length === 0,
        collisions,
      });
    }
  }

  // Per-governorate physical bounds + independence validation
  const perGovernorateResults: PerGovernorateCheckResult[] = snapshots.map((s) => {
    const failures: string[] = [];
    const g = s.rawGov;

    if (g.monthlyIrradiationGhiKwhM2.length !== 12) {
      failures.push('monthlyIrradiationGhiKwhM2 length !== 12');
    }
    if (g.monthlyOptimalPoaKwhM2.length !== 12) {
      failures.push('monthlyOptimalPoaKwhM2 length !== 12');
    }
    if (g.monthlyAmbientTempC.length !== 12) {
      failures.push('monthlyAmbientTempC length !== 12');
    }
    if (Math.abs(s.monthlyGhiSum - s.annualGhiKwhM2) > 2) {
      failures.push(`Monthly GHI sum (${s.monthlyGhiSum}) != Annual GHI (${s.annualGhiKwhM2})`);
    }
    if (Math.abs(s.monthlyPoaSum - s.annualPoaKwhM2) > 2) {
      failures.push(`Monthly POA sum (${s.monthlyPoaSum}) != Annual POA (${s.annualPoaKwhM2})`);
    }
    if (s.annualPoaKwhM2 <= s.annualGhiKwhM2) {
      failures.push('Optimal tilt POA irradiance must exceed horizontal GHI in Jordan');
    }
    if (g.psh < 4.5 || g.psh > 6.5 || g.optimalPoaPsh <= g.psh) {
      failures.push(`Invalid PSH bounds (${g.psh} / POA ${g.optimalPoaPsh})`);
    }
    if (
      g.historicalMinTempC > g.winterDesignTempC ||
      g.winterDesignTempC >= g.avgAnnualAmbientTempC ||
      g.avgAnnualAmbientTempC >= g.summerDesignTempC ||
      g.summerDesignTempC > g.historicalMaxTempC
    ) {
      failures.push('Invalid temperature ordering (HistMin <= Winter < Avg < Summer <= HistMax)');
    }
    // Check summer irradiance peak (June/July) > winter irradiance trough (Dec/Jan)
    const juneGhi = g.monthlyIrradiationGhiKwhM2[5];
    const decGhi = g.monthlyIrradiationGhiKwhM2[11];
    if (!(juneGhi > decGhi)) {
      failures.push('June GHI must exceed December GHI');
    }
    // Check summer temp (July/Aug) > winter temp (Jan)
    const julyTemp = g.monthlyAmbientTempC[6];
    const janTemp = g.monthlyAmbientTempC[0];
    if (!(julyTemp > janTemp + 10)) {
      failures.push('July temperature must exceed January by > 10°C');
    }

    const boundsPassed = failures.length === 0;
    const collisions = peerCollisionMap.get(s.id) ?? [];
    const uniquenessPassed = collisions.length === 0;
    for (const col of collisions) {
      failures.push(`Duplicate with ${col}`);
    }

    return {
      governorateId: s.id,
      nameAr: s.nameAr,
      snapshot: s,
      boundsPassed,
      uniquenessPassed,
      passed: boundsPassed && uniquenessPassed,
      failures,
    };
  });

  // Regional & climatic sanity assertions across key representative governorates
  const byId = new Map(snapshots.map((s) => [s.id, s]));
  const amman = byId.get('amman');
  const irbid = byId.get('irbid');
  const zarqa = byId.get('zarqa');
  const aqaba = byId.get('aqaba');
  const maan = byId.get('maan');
  const ajloun = byId.get('ajloun');

  const regionalSanityChecks = [
    {
      id: 'all-12-present',
      description: 'Presence of all 12 official Jordanian governorates',
      passed:
        snapshots.length === 12 &&
        EXPECTED_GOVERNORATE_IDS.every((id) => byId.has(id)),
      details: `Found ${snapshots.length}/12 governorates`,
    },
    {
      id: 'aqaba-vs-ajloun-thermal',
      description: 'Aqaba (Coastal Desert) hotter & lower Pure PR than Ajloun (Highland)',
      passed: Boolean(
        aqaba &&
          ajloun &&
          aqaba.avgAnnualAmbientTempC > ajloun.avgAnnualAmbientTempC + 8 &&
          aqaba.summerPeakThermalLossPct > ajloun.summerPeakThermalLossPct &&
          aqaba.pureSystemPrPct < ajloun.pureSystemPrPct
      ),
      details:
        aqaba && ajloun
          ? `Aqaba(${aqaba.avgAnnualAmbientTempC}°C, PR=${aqaba.pureSystemPrPct}%) vs Ajloun(${ajloun.avgAnnualAmbientTempC}°C, PR=${ajloun.pureSystemPrPct}%)`
          : 'Missing data',
    },
    {
      id: 'maan-highest-specific-yield',
      description: "Ma'an (1100m High Plateau) produces higher Specific Yield than Aqaba & Northern cities",
      passed: Boolean(
        maan &&
          aqaba &&
          irbid &&
          amman &&
          maan.calculatedYieldFeasibility > aqaba.calculatedYieldFeasibility &&
          maan.calculatedYieldFeasibility > amman.calculatedYieldFeasibility &&
          maan.calculatedYieldFeasibility > irbid.calculatedYieldFeasibility
      ),
      details:
        maan && aqaba && amman && irbid
          ? `Ma'an=${maan.calculatedYieldFeasibility} > Aqaba=${aqaba.calculatedYieldFeasibility} > Amman=${amman.calculatedYieldFeasibility} > Irbid=${irbid.calculatedYieldFeasibility} kWh/kWp`
          : 'Missing data',
    },
    {
      id: 'zarqa-vs-amman-differentiation',
      description: 'Zarqa & Amman (same JEPCO grid) still maintain distinct GHI/POA, Temp, Dust, & Specific Yield',
      passed: Boolean(
        zarqa &&
          amman &&
          zarqa.annualGhiKwhM2 > amman.annualGhiKwhM2 &&
          zarqa.avgAnnualAmbientTempC > amman.avgAnnualAmbientTempC &&
          zarqa.calculatedYieldFeasibility !== amman.calculatedYieldFeasibility
      ),
      details:
        zarqa && amman
          ? `Zarqa(POA=${zarqa.annualPoaKwhM2}, T=${zarqa.avgAnnualAmbientTempC}°C, Yield=${zarqa.calculatedYieldFeasibility}) vs Amman(POA=${amman.annualPoaKwhM2}, T=${amman.avgAnnualAmbientTempC}°C, Yield=${amman.calculatedYieldFeasibility})`
          : 'Missing data',
    },
  ];

  const passedGovernorates = perGovernorateResults.filter((r) => r.passed).length;
  const failedGovernorates = perGovernorateResults.length - passedGovernorates;
  const collidingPairsCount = pairComparisons.filter((p) => !p.passedAllDistinctChecks).length;
  const allUniqueness12 = Object.values(distinctCounts).every((count) => count === 12);
  const allRegionalPass = regionalSanityChecks.every((c) => c.passed);

  return {
    executedAtIso: new Date().toISOString(),
    expectedGovernorateIds: EXPECTED_GOVERNORATE_IDS,
    totalGovernorates: snapshots.length,
    totalPairsChecked: pairComparisons.length,
    passedGovernorates,
    failedGovernorates,
    collidingPairsCount,
    distinctCounts,
    perGovernorateResults,
    pairComparisons,
    regionalSanityChecks,
    overallPassed:
      failedGovernorates === 0 &&
      collidingPairsCount === 0 &&
      allUniqueness12 &&
      allRegionalPass,
  };
}

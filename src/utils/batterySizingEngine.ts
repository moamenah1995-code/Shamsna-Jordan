import {
  BatteryBrandSpec,
  JORDAN_BATTERIES_CATALOG,
} from '../data/jordanEquipmentCatalog';
import { JORDAN_GOVERNORATES } from '../data/jordanSolarData';

export type BatterySystemMode = 'hybrid' | 'off_grid';
export type BatteryVoltageArch = 'lv_48v' | 'hv_400v';
export type LoadPresetId = 'apartment_backup' | 'villa_hybrid' | 'farm_offgrid' | 'clinic_office';

export interface ApplianceLoadItem {
  id: string;
  nameAr: string;
  category: 'cooling' | 'kitchen' | 'water' | 'lighting' | 'electronics';
  enabled: boolean;
  watts: number;
  qty: number;
  dayHours: number;
  nightHours: number;
  surgeMultiplier: number; // 1.0 (resistive/LED) .. 3.0 (motors/pumps/non-inverter AC)
}

export interface BatterySizingInput {
  systemMode: BatterySystemMode;
  voltageArch: BatteryVoltageArch;
  governorateId: string;
  seasonFocus: 'winter' | 'annual';
  autonomyHours: number; // Used for Hybrid (e.g., 4..48 hours)
  autonomyDays: number; // Used for Off-Grid (e.g., 1..4 days)
  dodPct: number; // 80..95%
  inverterEffPct: number; // 92..97%
  batteryRoundTripEffPct: number; // 90..96%
  ambientTempC: number; // 0..40 °C
  eolReservePct: number; // 10..20% aging safety margin
  preferredMaxCRate: 0.5 | 0.8 | 1.0;
  simultaneousPeakRatioPct: number; // Diversity factor 60..100%
  selectedBrandId: string;
  loads: ApplianceLoadItem[];
}

export interface HourlySocPoint {
  hour: number;
  hourLabel: string;
  pvGenerationKw: number;
  loadDemandKw: number;
  batteryNetKw: number; // + charging, - discharging
  socPct: number;
  storedKwh: number;
}

export interface BatteryModelMatch {
  spec: BatteryBrandSpec;
  moduleUnitKwh: number;
  moduleCount: number;
  totalNominalKwh: number;
  usableKwh: number;
  maxContinuousPowerKw: number;
  cRatePass: boolean;
  estimatedCostJod: number;
  costPerDeliveredLifetimeKwhFils: number;
  meetsTarget: boolean;
}

export interface BatterySizingResult {
  governorateNameAr: string;
  pshWinter: number;
  pshAnnual: number;
  dayLoadKwh: number;
  nightLoadKwh: number;
  totalDailyKwh: number;
  continuousPeakKw: number;
  surgePeakKw: number;
  targetBackupEnergyKwh: number; // Raw load energy over backup/autonomy window
  tempDeratingFactor: number; // 0.85..1.0
  agingFactor: number; // e.g., 1.15
  requiredNominalKwhByEnergy: number;
  requiredNominalKwhByCRate: number;
  recommendedNominalKwh: number;
  recommendedAhAtBus: number;
  busVoltageV: number;
  maxDischargeCurrentA: number;
  recommendedDcCableMm2: number;
  recommendedDcBreakerA: number;
  recommendedInverterKw: number;
  recommendedPvKwp: number;
  winterRechargeHours: number;
  canRechargeInWinter: boolean;
  hourlySimulation: HourlySocPoint[];
  minSimulatedSocPct: number;
  survivesNightWithoutCutoff: boolean;
  matchedModels: BatteryModelMatch[];
  selectedModelMatch: BatteryModelMatch;
  leadAcidComparison: {
    requiredLeadAcidNominalKwh: number;
    leadAcidEstCostJod: number;
    leadAcid10YrTotalCostJod: number;
    lifepo4Cost10YrJod: number;
    tenYearSavingsJod: number;
  };
}

export const BATTERY_LOAD_PRESETS: Array<{
  id: LoadPresetId;
  labelAr: string;
  subtitleAr: string;
  defaultMode: BatterySystemMode;
  loads: ApplianceLoadItem[];
}> = [
  {
    id: 'apartment_backup',
    labelAr: 'شقة سكنية (أحمال أساسية)',
    subtitleAr: 'ثلاجة + إنارة + إنترنت + تلفاز + غسالة أحياناً',
    defaultMode: 'hybrid',
    loads: [
      { id: 'fridge', nameAr: 'ثلاجة انفيرتر (Inverter Fridge)', category: 'kitchen', enabled: true, watts: 140, qty: 1, dayHours: 6, nightHours: 10, surgeMultiplier: 1.5 },
      { id: 'lights', nameAr: 'إنارة LED داخلية وخارجية', category: 'lighting', enabled: true, watts: 12, qty: 10, dayHours: 1, nightHours: 6, surgeMultiplier: 1.0 },
      { id: 'router_tv', nameAr: 'راوتر إنترنت + شاشة تلفاز 55"', category: 'electronics', enabled: true, watts: 110, qty: 1, dayHours: 4, nightHours: 5, surgeMultiplier: 1.0 },
      { id: 'ac_small', nameAr: 'مكيف انفيرتر 1.5 طن (تشغيل جزئي)', category: 'cooling', enabled: true, watts: 1150, qty: 1, dayHours: 3, nightHours: 2.5, surgeMultiplier: 1.25 },
      { id: 'pump_house', nameAr: 'مضخة رفع مياه منزلية (0.5 HP)', category: 'water', enabled: true, watts: 450, qty: 1, dayHours: 0.8, nightHours: 0.4, surgeMultiplier: 2.5 },
    ],
  },
  {
    id: 'villa_hybrid',
    labelAr: 'فيلا / منزل مستقل (تخزين كامل)',
    subtitleAr: 'مكيفين + ثلاجات + مضخة + بوابة + حواسيب',
    defaultMode: 'hybrid',
    loads: [
      { id: 'fridges', nameAr: 'ثلاجة كبيرة + فريزر منزلي', category: 'kitchen', enabled: true, watts: 260, qty: 1, dayHours: 7, nightHours: 10, surgeMultiplier: 1.6 },
      { id: 'ac_living', nameAr: 'مكيف انفيرتر صالة/نوم (2 طن)', category: 'cooling', enabled: true, watts: 1650, qty: 2, dayHours: 4, nightHours: 3, surgeMultiplier: 1.3 },
      { id: 'lights_villa', nameAr: 'إنارة شاملة + كاميرات مراقبة', category: 'lighting', enabled: true, watts: 220, qty: 1, dayHours: 2, nightHours: 9, surgeMultiplier: 1.0 },
      { id: 'water_pump', nameAr: 'مضخة ضغط مياه (1 HP)', category: 'water', enabled: true, watts: 750, qty: 1, dayHours: 1, nightHours: 0.5, surgeMultiplier: 2.6 },
      { id: 'washer', nameAr: 'غسالة أوتوماتيك / نشافة (دورة باردة)', category: 'kitchen', enabled: true, watts: 900, qty: 1, dayHours: 1.5, nightHours: 0, surgeMultiplier: 1.8 },
      { id: 'electronics', nameAr: 'أجهزة منزلية + إنترنت + TV', category: 'electronics', enabled: true, watts: 280, qty: 1, dayHours: 5, nightHours: 5, surgeMultiplier: 1.0 },
    ],
  },
  {
    id: 'farm_offgrid',
    labelAr: 'مزرعة / استراحة Off-Grid',
    subtitleAr: 'مضخة ري + إنارة محيطية + ثلاجات + استقلالية 1.5 يوم',
    defaultMode: 'off_grid',
    loads: [
      { id: 'farm_pump', nameAr: 'مضخة ري / بئر سطحي (2 HP سوفت ستارت)', category: 'water', enabled: true, watts: 1500, qty: 1, dayHours: 3.5, nightHours: 0, surgeMultiplier: 2.4 },
      { id: 'farm_fridge', nameAr: 'ثلاجة + فريزر حفظ منتجات', category: 'kitchen', enabled: true, watts: 240, qty: 1, dayHours: 7, nightHours: 10, surgeMultiplier: 1.8 },
      { id: 'farm_lights', nameAr: 'كشافات LED محيطية + مراقبة CCTV', category: 'lighting', enabled: true, watts: 180, qty: 1, dayHours: 0, nightHours: 11, surgeMultiplier: 1.0 },
      { id: 'farm_ac', nameAr: 'مكيف غرفة الاستراحة (1.5 طن)', category: 'cooling', enabled: true, watts: 1150, qty: 1, dayHours: 4, nightHours: 2, surgeMultiplier: 1.3 },
    ],
  },
  {
    id: 'clinic_office',
    labelAr: 'عيادة / مكتب / محل تجاري',
    subtitleAr: 'حواسيب + أجهزة + مكيف + ثلاجة أدوية/عرض',
    defaultMode: 'hybrid',
    loads: [
      { id: 'workstations', nameAr: 'حواسيب وطابعات وشبكة LAN/Wi-Fi', category: 'electronics', enabled: true, watts: 650, qty: 1, dayHours: 8, nightHours: 1, surgeMultiplier: 1.1 },
      { id: 'medical_fridge', nameAr: 'ثلاجة حفظ حساسة / براد عرض', category: 'kitchen', enabled: true, watts: 220, qty: 1, dayHours: 8, nightHours: 12, surgeMultiplier: 1.6 },
      { id: 'office_ac', nameAr: 'تكييف مركزي / سبليت انفيرتر', category: 'cooling', enabled: true, watts: 1900, qty: 1, dayHours: 7, nightHours: 0, surgeMultiplier: 1.3 },
      { id: 'office_lights', nameAr: 'إنارة مكتب/عيادة + لافتة خارجية', category: 'lighting', enabled: true, watts: 320, qty: 1, dayHours: 8, nightHours: 5, surgeMultiplier: 1.0 },
    ],
  },
];

export function createDefaultBatterySizingInput(): BatterySizingInput {
  return {
    systemMode: 'hybrid',
    voltageArch: 'lv_48v',
    governorateId: 'amman',
    seasonFocus: 'winter',
    autonomyHours: 14,
    autonomyDays: 1.5,
    dodPct: 90,
    inverterEffPct: 95,
    batteryRoundTripEffPct: 93,
    ambientTempC: 15,
    eolReservePct: 15,
    preferredMaxCRate: 0.5,
    simultaneousPeakRatioPct: 75,
    selectedBrandId: 'deye_lifepo4',
    loads: BATTERY_LOAD_PRESETS[0].loads.map((l) => ({ ...l })),
  };
}

function selectDcCableMm2(currentA: number): number {
  if (currentA <= 35) return 6;
  if (currentA <= 55) return 10;
  if (currentA <= 80) return 16;
  if (currentA <= 115) return 25;
  if (currentA <= 150) return 35;
  if (currentA <= 210) return 50;
  if (currentA <= 280) return 70;
  return 95;
}

function selectDcBreakerA(currentA: number): number {
  const standardRatings = [32, 40, 63, 80, 100, 125, 160, 200, 250, 315, 400];
  const target = currentA * 1.25;
  return standardRatings.find((r) => r >= target) ?? 400;
}

function finiteOr(val: unknown, fallback: number): number {
  if (typeof val === 'number') {
    return Number.isFinite(val) ? val : fallback;
  }
  if (typeof val === 'string' && val.trim().length > 0) {
    const parsed = Number(val);
    return Number.isFinite(parsed) ? parsed : fallback;
  }
  return fallback;
}

export function calculateBatteryBankSizing(input: BatterySizingInput): BatterySizingResult {
  const gov =
    JORDAN_GOVERNORATES.find((g) => g.id === input.governorateId) ?? JORDAN_GOVERNORATES[0];

  // Jordan seasonal PSH approximation: Winter ~68% of annual PSH in central/north, ~76% in south
  const pshAnnual = gov.psh;
  const pshWinter = Number((gov.psh * (gov.id === 'aqaba' || gov.id === 'maan' ? 0.76 : 0.68)).toFixed(2));
  const designPsh = input.seasonFocus === 'winter' ? pshWinter : pshAnnual;

  const rawLoads = Array.isArray(input.loads) ? input.loads : [];
  const activeLoads = rawLoads.filter(
    (l) => l && l.enabled && finiteOr(l.watts, 0) > 0 && finiteOr(l.qty, 0) > 0
  );

  let dayWh = 0;
  let nightWh = 0;
  let connectedWatts = 0;
  let maxSingleSurgeExtraW = 0;

  for (const item of activeLoads) {
    const safeWatts = Math.max(0, Math.min(100000, finiteOr(item.watts, 0)));
    const safeQty = Math.max(0, Math.min(500, finiteOr(item.qty, 0)));
    const safeDayH = Math.max(0, Math.min(12, finiteOr(item.dayHours, 0)));
    const safeNightH = Math.max(0, Math.min(18, finiteOr(item.nightHours, 0)));
    const safeSurge = Math.max(1.0, Math.min(6.0, finiteOr(item.surgeMultiplier, 1.0)));

    const itemW = safeWatts * safeQty;
    connectedWatts += itemW;
    dayWh += itemW * safeDayH;
    nightWh += itemW * safeNightH;
    const singleSurgeDelta = safeWatts * Math.max(0, safeSurge - 1);
    if (singleSurgeDelta > maxSingleSurgeExtraW) {
      maxSingleSurgeExtraW = singleSurgeDelta;
    }
  }

  const dayLoadKwh = Number((dayWh / 1000).toFixed(2));
  const nightLoadKwh = Number((nightWh / 1000).toFixed(2));
  const totalDailyKwh = Number(((dayWh + nightWh) / 1000).toFixed(2));

  const safeSimultaneousPct = finiteOr(input.simultaneousPeakRatioPct, 75);
  const diversity = Math.max(0.4, Math.min(1.0, safeSimultaneousPct / 100));
  const continuousPeakKw = Number(Math.max(0.5, (connectedWatts * diversity) / 1000).toFixed(2));
  const surgePeakKw = Number((continuousPeakKw + maxSingleSurgeExtraW / 1000).toFixed(2));

  const safeAutonomyHours = Math.max(1, Math.min(168, finiteOr(input.autonomyHours, 14)));
  const safeAutonomyDays = Math.max(1, Math.min(14, finiteOr(input.autonomyDays, 1.5)));

  // Target stored energy required across desired backup / autonomy horizon
  let targetBackupEnergyKwh = 0;
  if (input.systemMode === 'hybrid') {
    // Base nightly load scaled by autonomyHours vs 12h overnight benchmark
    const hourlyNightAvgKw = nightLoadKwh / 12;
    targetBackupEnergyKwh = Math.max(
      nightLoadKwh * (safeAutonomyHours / 12),
      hourlyNightAvgKw * safeAutonomyHours
    );
  } else {
    // Off-grid covers full 24h cycle across N days of autonomy (cloudy weather days)
    targetBackupEnergyKwh = totalDailyKwh * safeAutonomyDays;
  }
  targetBackupEnergyKwh = Number(Math.max(1.5, targetBackupEnergyKwh).toFixed(2));

  // LiFePO4 Low-Temp Derating (<20°C reduces discharge capacity ~0.7%/°C below 20°C, capped at 0.84)
  const safeAmbientTempC = Math.max(-20, Math.min(55, finiteOr(input.ambientTempC, 15)));
  const tempDrop = Math.max(0, 20 - safeAmbientTempC);
  const tempDeratingFactor = Number(Math.max(0.84, 1 - tempDrop * 0.007).toFixed(3));
  const safeEolReservePct = Math.max(0, Math.min(40, finiteOr(input.eolReservePct, 15)));
  const agingFactor = Number((1 + safeEolReservePct / 100).toFixed(2));

  const dod = Math.max(0.5, Math.min(1.0, finiteOr(input.dodPct, 90) / 100));
  const invEff = Math.max(0.85, Math.min(0.99, finiteOr(input.inverterEffPct, 95) / 100));
  const batEff = Math.max(0.85, Math.min(0.98, finiteOr(input.batteryRoundTripEffPct, 93) / 100));
  const safeMaxCRate = Math.max(0.2, Math.min(2.0, finiteOr(input.preferredMaxCRate, 0.5)));

  // Energy balance formula:
  // Nominal_kWh = (Target_Load_kWh * Aging_Reserve) / (DoD * Inv_Eff * sqrt(RT_Eff) * Temp_Factor)
  const dischargePathEff = invEff * Math.sqrt(batEff);
  const requiredNominalKwhByEnergy = Number(
    ((targetBackupEnergyKwh * agingFactor) / (dod * dischargePathEff * tempDeratingFactor)).toFixed(2)
  );

  // Power / C-Rate minimum bank size so peak continuous kW doesn't exceed BMS C-rate limit
  const requiredNominalKwhByCRate = Number(
    (continuousPeakKw / (invEff * safeMaxCRate)).toFixed(2)
  );

  const recommendedNominalKwh = Number(
    Math.max(requiredNominalKwhByEnergy, requiredNominalKwhByCRate).toFixed(2)
  );

  const busVoltageV = input.voltageArch === 'lv_48v' ? 51.2 : 384;
  const recommendedAhAtBus = Math.round((recommendedNominalKwh * 1000) / busVoltageV);
  const maxDischargeCurrentA = Number(
    ((continuousPeakKw * 1000) / (busVoltageV * invEff)).toFixed(1)
  );
  const recommendedDcCableMm2 = selectDcCableMm2(maxDischargeCurrentA);
  const recommendedDcBreakerA = selectDcBreakerA(maxDischargeCurrentA);

  // Recommended Inverter kW (cover continuous + 20% headroom AND handle surge within 2x overload capability)
  const rawInvKw = Math.max(continuousPeakKw * 1.2, surgePeakKw * 0.65, 3);
  const stdInverters = [3, 5, 6, 8, 10, 12, 15, 20, 25, 30, 40, 50];
  const recommendedInverterKw = stdInverters.find((kw) => kw >= rawInvKw) ?? Math.ceil(rawInvKw);

  // PV Sizing: must replenish daily consumption (including battery RT losses) in winter PSH + PR=0.80
  const pvGenerationNeedKwh =
    dayLoadKwh / invEff + nightLoadKwh / (invEff * batEff);
  const rawPvKwp = pvGenerationNeedKwh / (designPsh * 0.8);
  const recommendedPvKwp = Number((Math.ceil(rawPvKwp * 2) / 2).toFixed(1));
  const winterRechargeHours = Number(
    ((nightLoadKwh / (invEff * batEff)) / Math.max(0.5, recommendedPvKwp * 0.8 - dayLoadKwh / Math.max(1, pshWinter))).toFixed(1)
  );
  const canRechargeInWinter = recommendedPvKwp * pshWinter * 0.8 >= pvGenerationNeedKwh * 0.98;

  // Match Jordan Battery Catalog
  const lifepo4Models = JORDAN_BATTERIES_CATALOG.filter((b) => b.chemistry === 'LiFePO4');
  const matchedModels: BatteryModelMatch[] = lifepo4Models.map((spec) => {
    const unitKwh = spec.moduleCapacitiesKwh[0] ?? 5.0;
    const moduleCount = Math.max(1, Math.ceil(recommendedNominalKwh / unitKwh));
    const totalNominalKwh = Number((moduleCount * unitKwh).toFixed(2));
    const modelDod = spec.dodPct / 100;
    const modelEff = Math.sqrt(spec.roundTripEfficiencyPct / 100) * invEff;
    const usableKwh = Number((totalNominalKwh * modelDod * modelEff * tempDeratingFactor).toFixed(2));
    // Standard 0.8C–1C continuous for HV/LV LiFePO4
    const maxContinuousPowerKw = Number((totalNominalKwh * (spec.voltageArchitecture === 'HV' ? 0.9 : 0.75)).toFixed(1));
    const cRatePass = maxContinuousPowerKw >= continuousPeakKw;
    const estimatedCostJod = Math.round(totalNominalKwh * spec.pricePerKwhJod);
    const totalLifetimeKwh = totalNominalKwh * modelDod * spec.cycleLife * (spec.roundTripEfficiencyPct / 100);
    const costPerDeliveredLifetimeKwhFils = Math.round((estimatedCostJod / Math.max(1, totalLifetimeKwh)) * 1000);

    return {
      spec,
      moduleUnitKwh: unitKwh,
      moduleCount,
      totalNominalKwh,
      usableKwh,
      maxContinuousPowerKw,
      cRatePass,
      estimatedCostJod,
      costPerDeliveredLifetimeKwhFils,
      meetsTarget: totalNominalKwh >= recommendedNominalKwh * 0.95 && cRatePass,
    };
  });

  const preferredArchKey = input.voltageArch === 'lv_48v' ? 'LV' : 'HV';
  const selectedModelMatch =
    matchedModels.find((m) => m.spec.id === input.selectedBrandId) ??
    matchedModels.find((m) => m.spec.voltageArchitecture === preferredArchKey) ??
    matchedModels[0];

  // Lead-Acid Comparison (50% DoD, 80% RT, ~1200 cycles -> requires ~2.5 replacements in 10 years!)
  const requiredLeadAcidNominalKwh = Number(
    ((targetBackupEnergyKwh * agingFactor) / (0.5 * invEff * 0.89 * tempDeratingFactor)).toFixed(1)
  );
  const leadAcidEstCostJod = Math.round(requiredLeadAcidNominalKwh * 118);
  const leadAcid10YrTotalCostJod = Math.round(leadAcidEstCostJod * 2.5);
  const lifepo4Cost10YrJod = selectedModelMatch.estimatedCostJod;

  // 24-Hour SoC Hourly Simulation (starting from Sunset 18:00 through Overnight to next 17:00)
  // Using ordered hours 0..23 starting at 06:00 solar cycle with assumed evening carryover
  const bankKwh = selectedModelMatch.totalNominalKwh;
  const minSocAllowedPct = Number((100 - selectedModelMatch.spec.dodPct).toFixed(1));
  let currentStoredKwh = bankKwh * 0.88; // Typical end-of-day charged reserve at sunset / start of evening
  const hourlySimulation: HourlySocPoint[] = [];
  let minSimulatedSocPct = 100;

  // Solar normalized bell curve for daylight 07:00..16:00 (sum = 1.0 across daylight)
  const rawSolarWeights = Array.from({ length: 24 }, (_, h) => {
    if (h < 7 || h > 16) return 0;
    const x = (h - 6.5) / 10;
    return Math.max(0, Math.sin(x * Math.PI));
  });
  const solarSum = rawSolarWeights.reduce((a, b) => a + b, 0) || 1;
  const dailyPvEnergyKwh = recommendedPvKwp * designPsh * 0.8;

  // Walk 24 hours starting from 18:00 -> 23:00 -> 00:00 -> 17:00 so overnight discharge tests survival cleanly!
  const simHoursOrder = [
    ...Array.from({ length: 6 }, (_, i) => 18 + i),
    ...Array.from({ length: 18 }, (_, i) => i),
  ];

  const hourlyByHour = new Map<number, HourlySocPoint>();

  for (const h of simHoursOrder) {
    const isDay = h >= 7 && h <= 16;
    const pvKw = Number(((rawSolarWeights[h] / solarSum) * dailyPvEnergyKwh).toFixed(2));
    const loadKw = Number((isDay ? dayLoadKwh / 10 : nightLoadKwh / 14).toFixed(2));
    const netAcKw = pvKw - loadKw;

    let batteryNetKw = 0;
    if (netAcKw >= 0) {
      // Charge battery from surplus PV
      const headroomKwh = Math.max(0, bankKwh - currentStoredKwh);
      const chargeDelta = Math.min(headroomKwh, netAcKw * batEff);
      currentStoredKwh += chargeDelta;
      batteryNetKw = Number(chargeDelta.toFixed(2));
    } else {
      // Discharge battery to serve deficit
      const neededFromBattKwh = Math.abs(netAcKw) / invEff;
      const minFloorKwh = bankKwh * (minSocAllowedPct / 100);
      const availableAboveFloor = Math.max(0, currentStoredKwh - minFloorKwh);
      const drawn = Math.min(availableAboveFloor, neededFromBattKwh);
      currentStoredKwh -= drawn;
      batteryNetKw = -Number(drawn.toFixed(2));
    }

    const socPct = Number(((currentStoredKwh / bankKwh) * 100).toFixed(1));
    if (socPct < minSimulatedSocPct) minSimulatedSocPct = socPct;

    hourlyByHour.set(h, {
      hour: h,
      hourLabel: `${String(h).padStart(2, '0')}:00`,
      pvGenerationKw: pvKw,
      loadDemandKw: loadKw,
      batteryNetKw,
      socPct,
      storedKwh: Number(currentStoredKwh.toFixed(2)),
    });
  }

  for (let h = 0; h < 24; h++) {
    const pt = hourlyByHour.get(h);
    if (pt) hourlySimulation.push(pt);
  }

  return {
    governorateNameAr: gov.nameAr,
    pshWinter,
    pshAnnual,
    dayLoadKwh,
    nightLoadKwh,
    totalDailyKwh,
    continuousPeakKw,
    surgePeakKw,
    targetBackupEnergyKwh,
    tempDeratingFactor,
    agingFactor,
    requiredNominalKwhByEnergy,
    requiredNominalKwhByCRate,
    recommendedNominalKwh,
    recommendedAhAtBus,
    busVoltageV,
    maxDischargeCurrentA,
    recommendedDcCableMm2,
    recommendedDcBreakerA,
    recommendedInverterKw,
    recommendedPvKwp,
    winterRechargeHours,
    canRechargeInWinter,
    hourlySimulation,
    minSimulatedSocPct,
    survivesNightWithoutCutoff: minSimulatedSocPct > minSocAllowedPct + 0.5,
    matchedModels,
    selectedModelMatch,
    leadAcidComparison: {
      requiredLeadAcidNominalKwh,
      leadAcidEstCostJod,
      leadAcid10YrTotalCostJod,
      lifepo4Cost10YrJod,
      tenYearSavingsJod: leadAcid10YrTotalCostJod - lifepo4Cost10YrJod,
    },
  };
}

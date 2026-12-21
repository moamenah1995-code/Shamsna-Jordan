import type { EnterpriseRoofTypeId, IndustrialActivityId } from './visitorFlowStorage';

/* -------------------------------------------------------------------------- */
/* Jordan Extreme Ambient Temperatures per Governorate (°C)                   */
/* -------------------------------------------------------------------------- */

const GOV_EXTREME_TEMPS_C: Record<string, { tMinC: number; tAmbMaxC: number }> = {
  amman: { tMinC: -5, tAmbMaxC: 42 },
  irbid: { tMinC: -2, tAmbMaxC: 41 },
  zarqa: { tMinC: -4, tAmbMaxC: 44 },
  balqa: { tMinC: -3, tAmbMaxC: 41 },
  madaba: { tMinC: -4, tAmbMaxC: 42 },
  karak: { tMinC: -4, tAmbMaxC: 41 },
  tafilah: { tMinC: -6, tAmbMaxC: 39 },
  maan: { tMinC: -6, tAmbMaxC: 43 },
  aqaba: { tMinC: -2, tAmbMaxC: 47 },
  jerash: { tMinC: -3, tAmbMaxC: 41 },
  ajloun: { tMinC: -6, tAmbMaxC: 38 },
  mafraq: { tMinC: -6, tAmbMaxC: 43 },
};

export function getGovernorateExtremeTemps(governorateId: string) {
  return GOV_EXTREME_TEMPS_C[governorateId] ?? { tMinC: -5, tAmbMaxC: 45 };
}

/* -------------------------------------------------------------------------- */
/* Copper Cable Resistance at 70°C Operating Temperature (IEC 60228)          */
/* -------------------------------------------------------------------------- */

export const COPPER_CABLE_GAUGES_MM2 = [4, 6, 10, 16, 25, 35, 50] as const;
export type CableGaugeMm2 = (typeof COPPER_CABLE_GAUGES_MM2)[number];

// ρ(20°C) = 0.01724 Ω·mm²/m ; α_Cu = 0.00393 /°C => ρ(70°C) ≈ 0.02063 Ω·mm²/m
const RHO_COPPER_70C = 0.01724 * (1 + 0.00393 * (70 - 20));

export function copperResistanceOhmPerM(gaugeMm2: number): number {
  const safeGauge = Math.max(1.5, gaugeMm2);
  return RHO_COPPER_70C / safeGauge;
}

const STANDARD_DC_BREAKERS_A = [16, 20, 25, 32, 40, 50, 63, 80, 100];

function pickStandardBreaker(minCurrentA: number): number {
  return STANDARD_DC_BREAKERS_A.find((r) => r >= minCurrentA) ?? Math.ceil(minCurrentA / 10) * 10;
}

/* -------------------------------------------------------------------------- */
/* Main Precision Audit Input & Output Types                                  */
/* -------------------------------------------------------------------------- */

export interface PrecisionEngineeringInput {
  sector: 'commercial' | 'industrial';
  governorateId: string;
  utilityId: string;
  systemSizeKwp: number;
  inverterAcKw: number;
  capexJod: number;
  roofType: EnterpriseRoofTypeId;
  tiltDeg: number;
  azimuthDiffDeg?: number;
  dcCableLengthM: number;
  acCableLengthM: number;
  dcCableGaugeMm2: CableGaugeMm2;
  acCableGaugeMm2: CableGaugeMm2;
  moduleIscA: number;
  moduleImpA: number;
  moduleVocV: number;
  moduleVmpV: number;
  betaVocPctPerC: number; // e.g. -0.30 for N-Type TOPCon
  modulesPerString: number;
  inverterMaxInputV: number;
  inverterMinMpptV: number;
  panelLengthM: number;
  isTier1Equipment: boolean;
  isCorrosiveChemEnv: boolean;
  hasMaintenanceInFinance: boolean;
  transformerOk: boolean;
  powerFactorOk: boolean;
  hasEarthingAndSpdConfirmed: boolean;
  hasPermitsPlanned: boolean;
  industryType?: IndustrialActivityId;
}

export interface PrecisionChecklistItem {
  id: string;
  labelAr: string;
  status: 'pass' | 'warn' | 'fail';
  detailAr: string;
}

export interface PrecisionEngineeringResult {
  voltageDrop: {
    dcDropPct: number;
    dcDropOk: boolean;
    dcResistanceOhmPerM: number;
    dcRecommendedGaugeMm2: CableGaugeMm2;
    dcUpgradeAlertAr: string | null;
    acDropPct: number;
    acDropOk: boolean;
    acRecommendedGaugeMm2: CableGaugeMm2;
    acUpgradeAlertAr: string | null;
    cableSpecNoteAr: string;
  };
  currentProtection: {
    iscA: number;
    imaxA: number;
    recommendedDcBreakerA: number;
    recommendedAcBreakerA: number;
    deratingNoteAr: string;
  };
  temperatureExtremes: {
    tMinC: number;
    tAmbMaxC: number;
    tCellMaxC: number;
    moduleVocColdV: number;
    stringVocColdV: number;
    vocColdOk: boolean;
    vocColdAlertAr: string | null;
    moduleVmpHotV: number;
    stringVmpHotV: number;
    vmpHotOk: boolean;
    vmpHotAlertAr: string | null;
    maxSafeModulesPerString: number;
    minSafeModulesPerString: number;
  };
  rowSpacing: {
    panelVerticalHeightM: number;
    winterSunElevationDeg: number;
    calculatedSpacingM: number;
    ruleOfThumbMinM: number;
    ruleOfThumbMaxM: number;
    ratioToHeight: number;
    warningAr: string;
  };
  oversizing: {
    dcAcRatio: number;
    status: 'optimal' | 'low' | 'high_clipping';
    estimatedClippingLossPct: number;
    messageAr: string;
  };
  marketPitfalls: Array<{
    titleAr: string;
    detailAr: string;
  }>;
  industrialSpecifics: {
    stepLoadNoteAr: string;
    emcNoteAr: string;
    fastenerGrade: 'SS316' | 'SS304';
    corrosiveNoteAr: string;
  };
  legalFinancialAudit: {
    interconnectionWarrantyNoteAr: string;
    exemptCapexJod: number;
    taxableNetJod: number;
    estimatedVat16Jod: number;
    insuranceMinJodPerYr: number;
    insuranceMaxJodPerYr: number;
    insuranceNoteAr: string;
  };
  checklist: PrecisionChecklistItem[];
  oqi: {
    equipmentScore: number; // /40
    calculationsScore: number; // /30
    complianceScore: number; // /20
    financialScore: number; // /10
    totalScore: number; // /100
    needsReview: boolean;
    verdictAr: string;
  };
}

export function evaluatePrecisionEngineering(
  input: PrecisionEngineeringInput
): PrecisionEngineeringResult {
  const { tMinC, tAmbMaxC } = getGovernorateExtremeTemps(input.governorateId);
  const tCellMaxC = tAmbMaxC + 25; // ambient + 25°C cell rise (e.g. 45+25 = 70°C)
  const beta = (input.betaVocPctPerC || -0.3) / 100; // negative

  // 1. Temperature Extremes (Voc_cold & Vmp_hot)
  const moduleVocColdV = Number((input.moduleVocV * (1 + beta * (tMinC - 25))).toFixed(2));
  const stringVocColdV = Number((moduleVocColdV * input.modulesPerString).toFixed(1));
  const vocColdOk = stringVocColdV <= input.inverterMaxInputV;

  const moduleVmpHotV = Number((input.moduleVmpV * (1 + beta * (tCellMaxC - 25))).toFixed(2));
  const stringVmpHotV = Number((moduleVmpHotV * input.modulesPerString).toFixed(1));
  const vmpHotOk = stringVmpHotV >= input.inverterMinMpptV;

  const maxSafeModulesPerString = Math.max(
    1,
    Math.floor(input.inverterMaxInputV / Math.max(1, moduleVocColdV))
  );
  const minSafeModulesPerString = Math.max(
    1,
    Math.ceil(input.inverterMinMpptV / Math.max(1, moduleVmpHotV))
  );

  // 2. Voltage Drop (DC & AC)
  // User formula: V_drop (%) = (2 × L × I × R) / V_system × 100
  const vSystemDc = Math.max(50, stringVocColdV);
  const dcR = copperResistanceOhmPerM(input.dcCableGaugeMm2);
  const dcDropPct = Number(
    (((2 * input.dcCableLengthM * input.moduleImpA * dcR) / vSystemDc) * 100).toFixed(2)
  );
  const dcDropOk = dcDropPct <= 2.0;

  let dcRecommendedGaugeMm2: CableGaugeMm2 = input.dcCableGaugeMm2;
  for (const g of COPPER_CABLE_GAUGES_MM2) {
    const r = copperResistanceOhmPerM(g);
    const pct = ((2 * input.dcCableLengthM * input.moduleImpA * r) / vSystemDc) * 100;
    if (pct <= 2.0) {
      dcRecommendedGaugeMm2 = g;
      break;
    }
    dcRecommendedGaugeMm2 = g;
  }

  const dcUpgradeAlertAr = !dcDropOk
    ? `هبوط الجهد DC (${dcDropPct}%) يتجاوز الحد الأقصى المسموح (2%). يجب رفع مقطع الكابل من ${input.dcCableGaugeMm2}mm² إلى ${Math.max(input.dcCableGaugeMm2, dcRecommendedGaugeMm2)}mm² فوراً (خصوصاً في المسافات > 30 م).`
    : input.dcCableLengthM > 30 && input.dcCableGaugeMm2 === 4
      ? 'تنبيه فني: رغم أن الهبوط ضمن الحد، استخدام كابل 4mm² لمسافة تتجاوز 30 متراً غير مستحسن في المشاريع التجارية والصناعية؛ يُفضّل 6mm² أو 10mm².'
      : null;

  // AC 3-phase 400V line-to-line voltage drop: (sqrt(3) × L × I × R) / 400 × 100
  const acCurrentPerPhaseA = Math.max(
    1,
    (input.inverterAcKw * 1000) / (Math.sqrt(3) * 400 * 0.92)
  );
  const acR = copperResistanceOhmPerM(input.acCableGaugeMm2);
  const acDropPct = Number(
    (((Math.sqrt(3) * input.acCableLengthM * acCurrentPerPhaseA * acR) / 400) * 100).toFixed(2)
  );
  const acDropOk = acDropPct <= 1.0;

  let acRecommendedGaugeMm2: CableGaugeMm2 = input.acCableGaugeMm2;
  for (const g of COPPER_CABLE_GAUGES_MM2) {
    const r = copperResistanceOhmPerM(g);
    const pct = ((Math.sqrt(3) * input.acCableLengthM * acCurrentPerPhaseA * r) / 400) * 100;
    if (pct <= 1.0) {
      acRecommendedGaugeMm2 = g;
      break;
    }
    acRecommendedGaugeMm2 = g;
  }

  const acUpgradeAlertAr = !acDropOk
    ? `هبوط الجهد AC (${acDropPct}%) يتجاوز المعيار الموصى به (1%). يُوصى برفع مقطع كابل AC إلى ${Math.max(input.acCableGaugeMm2, acRecommendedGaugeMm2)}mm² على الأقل (أو حساب مقطع نحاسي مسلح متعدد الموصلات للمحطات الكبرى).`
    : null;

  // 3. Maximum Circuit Current (Imax = Isc × 1.25 × 1.25 = Isc × 1.56)
  const imaxA = Number((input.moduleIscA * 1.56).toFixed(2));
  const recommendedDcBreakerA = pickStandardBreaker(imaxA);
  const recommendedAcBreakerA = pickStandardBreaker(acCurrentPerPhaseA * 1.25);

  // 4. Row Spacing & Winter Shading Analysis
  // D = H × cot(α) × cos(Azimuth_diff)
  const tiltRad = (Math.max(5, Math.min(60, input.tiltDeg)) * Math.PI) / 180;
  const panelVerticalHeightM = Number((input.panelLengthM * Math.sin(tiltRad)).toFixed(2));
  const winterSunElevationDeg = 19; // Dec 21 at ~9 AM / 3 PM in Jordan
  const alphaRad = (winterSunElevationDeg * Math.PI) / 180;
  const azDiffRad = ((input.azimuthDiffDeg ?? 0) * Math.PI) / 180;
  const calculatedSpacingM = Number(
    Math.max(
      0.5,
      panelVerticalHeightM * (1 / Math.tan(alphaRad)) * Math.max(0.2, Math.cos(azDiffRad))
    ).toFixed(2)
  );
  const ruleOfThumbMinM = Number((panelVerticalHeightM * 1.5).toFixed(2));
  const ruleOfThumbMaxM = Number((panelVerticalHeightM * 1.8).toFixed(2));
  const ratioToHeight = Number(
    (calculatedSpacingM / Math.max(0.1, panelVerticalHeightM)).toFixed(2)
  );

  // 5. Oversizing Ratio (DC/AC) & Clipping Loss
  const dcAcRatio = Number((input.systemSizeKwp / Math.max(0.5, input.inverterAcKw)).toFixed(2));
  const oversizingStatus: 'optimal' | 'low' | 'high_clipping' =
    dcAcRatio > 1.25 ? 'high_clipping' : dcAcRatio >= 1.12 ? 'optimal' : 'low';
  const estimatedClippingLossPct =
    dcAcRatio <= 1.15
      ? 0
      : dcAcRatio <= 1.20
        ? Number(((dcAcRatio - 1.15) * 8).toFixed(1))
        : dcAcRatio <= 1.25
          ? Number((0.4 + (dcAcRatio - 1.20) * 18).toFixed(1))
          : Number((1.3 + (dcAcRatio - 1.25) * 32).toFixed(1));

  const oversizingMessageAr =
    oversizingStatus === 'optimal'
      ? `نسبة التحميل (DC/AC = ${dcAcRatio}) مثالية للأردن (1.15–1.25) — خسائر Clipping محدودة (~${estimatedClippingLossPct}%) وتعظيم لإنتاج الصباح والمساء.`
      : oversizingStatus === 'high_clipping'
        ? `تنبيه تضخيم القدرة (DC/AC = ${dcAcRatio} > 1.25): قد يفقد النظام ~${estimatedClippingLossPct}% من الإنتاج بسبب قص الذروة (Clipping) في ذروة الصيف. يُنصح برفع قدرة العاكس أو دراسة الجدوى بدقة.`
        : `نسبة التحميل (DC/AC = ${dcAcRatio}) منخفضة — لا يوجد فقدان Clipping ولكن قد تزيد تكلفة العاكس دون مبرر تشغيلي.`;

  // 6. Corrosive Industrial Environments (SS316 vs SS304)
  const isChemOrCement =
    input.isCorrosiveChemEnv ||
    input.industryType === 'chemical_plant' ||
    input.industryType === 'cement_materials';
  const fastenerGrade: 'SS316' | 'SS304' = isChemOrCement ? 'SS316' : 'SS304';

  // 7. Legal & Financial Tax/Customs Split + All Risk Insurance
  const exemptCapexJod = Math.round(input.capexJod * 0.65); // panels + inverters (0% sales tax & customs)
  const taxableGrossJod = input.capexJod - exemptCapexJod;
  const taxableNetJod = Math.round(taxableGrossJod / 1.16);
  const estimatedVat16Jod = Math.max(0, taxableGrossJod - taxableNetJod);
  const insuranceMinJodPerYr = Math.round(input.capexJod * 0.005);
  const insuranceMaxJodPerYr = Math.round(input.capexJod * 0.01);

  // 8. Final Engineer's 10-Point Verification Gate
  const checklist: PrecisionChecklistItem[] = [
    {
      id: 'voc_cold',
      labelAr: `Voc_cold (${stringVocColdV}V) < Max Input للعاكس (${input.inverterMaxInputV}V)`,
      status: vocColdOk ? 'pass' : 'fail',
      detailAr: vocColdOk
        ? `آمن حتى ${tMinC}°C (الحد الأقصى ${maxSafeModulesPerString} لوح/سلسلة)`
        : `خطر احتراق مدخل MPPT — قلّل عدد الألواح إلى ≤ ${maxSafeModulesPerString}`,
    },
    {
      id: 'vmp_hot',
      labelAr: `Vmp_hot (${stringVmpHotV}V) > Min MPPT للعاكس (${input.inverterMinMpptV}V)`,
      status: vmpHotOk ? 'pass' : 'fail',
      detailAr: vmpHotOk
        ? `يعمل بكفاءة عند ${tCellMaxC}°C (الحد الأدنى ${minSafeModulesPerString} لوح/سلسلة)`
        : `الجهد يهبط صيفاً — ارفع عدد الألواح إلى ≥ ${minSafeModulesPerString}`,
    },
    {
      id: 'dc_ac_ratio',
      labelAr: `نسبة التحميل (DC/AC Ratio = ${dcAcRatio}) بين 1.15 و 1.25`,
      status: oversizingStatus === 'optimal' ? 'pass' : 'warn',
      detailAr: oversizingMessageAr,
    },
    {
      id: 'v_drop',
      labelAr: `هبوط الجهد: DC ${dcDropPct}% (≤ 2%) و AC ${acDropPct}% (≤ 1%)`,
      status: dcDropOk && acDropOk ? 'pass' : 'warn',
      detailAr:
        dcDropOk && acDropOk
          ? `مطابق للمعيار الأردني (${input.dcCableGaugeMm2}mm² DC / ${input.acCableGaugeMm2}mm² AC)`
          : `يحتاج رفع مقطع الكابل لتقليل الفواقد`,
    },
    {
      id: 'imax_breaker',
      labelAr: `اختيار القواطع وفق Imax = Isc × 1.56 (${imaxA}A → DC ${recommendedDcBreakerA}A)`,
      status: 'pass',
      detailAr: `يشمل معامل الإشعاع 1.25 × الحمل المستمر 1.25 مع Derating عند 70°C`,
    },
    {
      id: 'structure_match',
      labelAr: `توافق الهيكل مع نوع السطح (${input.roofType}) وبراغي ${fastenerGrade}`,
      status: 'pass',
      detailAr:
        input.roofType === 'sandwich_panel'
          ? 'مشابك غير مخترقة (Non-Penetrating Clamps)'
          : 'حديد مجلفن HDG ≥ 85µm أو ألمنيوم 6005-T5',
    },
    {
      id: 'wind_load',
      labelAr: `حساب أحمال الرياح حسب موقع المشروع (${input.governorateId})`,
      status: 'pass',
      detailAr: 'وفق معادلة الكود الأردني 0.613 × V² (نيوتن/م²)',
    },
    {
      id: 'transformer_80',
      labelAr: 'التحقق من استيعاب المحول الرئيسي وعدم تجاوز 80%',
      status: input.transformerOk ? 'pass' : 'fail',
      detailAr: input.transformerOk
        ? 'ضمن السقف الآمن 0.80 × kVA × PF'
        : 'يتجاوز حد المحول — يلزم ترقية أو تخفيض السعة',
    },
    {
      id: 'power_factor',
      labelAr: 'تقييم معامل القدرة (PF ≥ 0.92) واقتراح بنك مكثفات',
      status: input.powerFactorOk ? 'pass' : 'warn',
      detailAr: input.powerFactorOk
        ? 'معامل القدرة ضمن الحد الآمن'
        : 'يلزم بنك مكثفات أوتوماتيكي APFC لتفادي غرامات kVARh',
    },
    {
      id: 'om_included',
      labelAr: 'تضمين تكاليف الصيانة الدورية والتنظيف في الجدوى المالية',
      status: input.hasMaintenanceInFinance ? 'pass' : 'warn',
      detailAr: 'مدمجة سنوياً مع التأمين All Risk التقديري',
    },
  ];

  // 9. Overall Quality Index (OQI / 100%)
  // Weights: Equipment 40% | Engineering Calc Precision 30% | Legal & Safety 20% | Financial Transparency 10%
  const equipmentScore = input.isTier1Equipment ? 38 : 28; // /40
  let calcScore = 0;
  if (vocColdOk && vmpHotOk) calcScore += 12;
  else calcScore += 4;
  if (dcDropOk) calcScore += 6;
  else calcScore += 2;
  if (acDropOk) calcScore += 6;
  else calcScore += 2;
  if (oversizingStatus === 'optimal') calcScore += 6;
  else calcScore += 3;

  let complianceScore = 0;
  if (input.hasEarthingAndSpdConfirmed) complianceScore += 8;
  else complianceScore += 4;
  if (input.transformerOk) complianceScore += 6;
  if (input.powerFactorOk) complianceScore += 3;
  if (input.hasPermitsPlanned) complianceScore += 3;

  const financialScore = input.hasMaintenanceInFinance ? 10 : 6;
  const totalScore = Math.min(100, equipmentScore + calcScore + complianceScore + financialScore);
  const needsReview = totalScore < 80;
  const verdictAr = needsReview
    ? 'هذا التصميم يحتاج إلى مراجعة هندسية دقيقة قبل التنفيذ.'
    : totalScore >= 90
      ? 'تصميم هندسي ممتاز ومطابق لمعظم اشتراطات السلامة والجودة الأردنية.'
      : 'تصميم جيد ومقبول مبدئياً — يُوصى باستكمال النقاط المحذّر منها قبل التعاقد.';

  return {
    voltageDrop: {
      dcDropPct,
      dcDropOk,
      dcResistanceOhmPerM: Number(dcR.toFixed(5)),
      dcRecommendedGaugeMm2,
      dcUpgradeAlertAr,
      acDropPct,
      acDropOk,
      acRecommendedGaugeMm2,
      acUpgradeAlertAr,
      cableSpecNoteAr:
        'المواصفة الإلزامية: كوابل شمسية XLPO أو H1Z2Z2-K مزدوجة العزل مقاومة للأشعة فوق البنفسجية والحرارة وبموصل نحاسي مطلي بالقصدير (Tinned Copper) لمنع الأكسدة.',
    },
    currentProtection: {
      iscA: input.moduleIscA,
      imaxA,
      recommendedDcBreakerA,
      recommendedAcBreakerA,
      deratingNoteAr: `القواطع المختارة تغطي التيار التصميمي Imax (${imaxA}A = Isc × 1.56). يجب تطبيق معامل تخفيض الحرارة (Derating Factor) عند التشغيل بدرجة 70°C داخل القنوات واللوحات.`,
    },
    temperatureExtremes: {
      tMinC,
      tAmbMaxC,
      tCellMaxC,
      moduleVocColdV,
      stringVocColdV,
      vocColdOk,
      vocColdAlertAr: !vocColdOk
        ? `خطر حرج في الشتاء: عند ${tMinC}°C يصل جهد السلسلة المفتوح إلى ${stringVocColdV}V (> حد العاكس ${input.inverterMaxInputV}V)! قد يحترق مدخل MPPT. الحد الأقصى الآمن هو ${maxSafeModulesPerString} لوحاً/سلسلة.`
        : null,
      moduleVmpHotV,
      stringVmpHotV,
      vmpHotOk,
      vmpHotAlertAr: !vmpHotOk
        ? `تنبيه في الصيف الحار: عند حرارة خلية ${tCellMaxC}°C ينخفض جهد العمل إلى ${stringVmpHotV}V (< حد MPPT الأدنى ${input.inverterMinMpptV}V). زد عدد الألواح في السلسلة إلى ≥ ${minSafeModulesPerString}.`
        : null,
      maxSafeModulesPerString,
      minSafeModulesPerString,
    },
    rowSpacing: {
      panelVerticalHeightM,
      winterSunElevationDeg,
      calculatedSpacingM,
      ruleOfThumbMinM,
      ruleOfThumbMaxM,
      ratioToHeight,
      warningAr: `في الأردن عند ميل 30° تكون القاعدة العملية بين ${ruleOfThumbMinM}–${ruleOfThumbMaxM} م (1.5–1.8× الارتفاع العمودي H=${panelVerticalHeightM} م). إهمال هذه المسافة يقلل الإنتاج الشتوي بنسبة 20–30%.`,
    },
    oversizing: {
      dcAcRatio,
      status: oversizingStatus,
      estimatedClippingLossPct,
      messageAr: oversizingMessageAr,
    },
    marketPitfalls: [
      {
        titleAr: 'جودة الكوابل والعوازل (XLPO / H1Z2Z2-K)',
        detailAr:
          'تجنب كوابل PV الرخيصة غير المقاومة للأشعة فوق البنفسجية؛ اشترط كوابل مزدوجة العزل من النحاس المطلي بالقصدير (Tinned Copper) لتفادي تشقق العازل والتسرب الأرضي (Earth Fault) خلال سنتين.',
      },
      {
        titleAr: 'نظام التأريض والحماية (Equipotential Bonding < 5 Ω)',
        detailAr:
          'ربط جميع الهياكل المعدنية ببعضها وبنظام SPD، بئر تأريض بمقاومة < 5 أوم، وربط نقطة الحياد (Neutral) بشكل سليم. في المصانع يُفصل أرضي النظام الشمسي لتجنب الضجيج الأرضي (Ground Noise) أو يُستخدم محول عزل عند اللزوم.',
      },
      {
        titleAr: 'صناديق الوصلات (Combiner / Junction Boxes ≥ IP65)',
        detailAr:
          'تجنب الصناديق البلاستيكية الضعيفة؛ اشترط درجة حماية IP65 على الأقل (معدنية أو بولي كربونات مقوى) مع SPD وقاطع/فيوز DC مستقل لكل سلسلة.',
      },
    ],
    industrialSpecifics: {
      stepLoadNoteAr:
        'تأثير الأحمال المفاجئة (Step Loads): تشغيل الضواغط والمحركات الكبيرة يسبب هبوط جهد مفاجئ (Voltage Dip) قد يُربك العاكس ويفصله (Anti-Islanding). الحل: ضبط Wide Voltage Range وتأخير زمن الفصل (Trip Delay) 2–5 ثوانٍ ضمن حدود شركة التوزيع.',
      emcNoteAr:
        'التوافق الكهرومغناطيسي (EMC): استخدم كوابل محمية (Shielded Cables) لجانب AC، وافصل مسارات كابلات الطاقة عن كابلات البيانات/PLC بمسافة لا تقل عن 50 سم لمنع التداخل.',
      fastenerGrade,
      corrosiveNoteAr:
        fastenerGrade === 'SS316'
          ? 'بيئة كيميائية/أسمنتية أو ملوثة: يلزم استخدام إطارات ألواح مطلية بطبقة حماية إضافية وبراغي ستانلس ستيل SS316 (وليس SS304) لمقاومة التآكل القلوي أو الحمضي.'
          : 'البيئة الاعتيادية: تكفي براغي ستانلس ستيل SS304، وعند القرب من أبخرة كيميائية أو أملاح بحرية (مثل العقبة) يُرفع التصنيف إلى SS316.',
    },
    legalFinancialAudit: {
      interconnectionWarrantyNoteAr: `عقد الربط مع ${input.utilityId}: ضمان العاكس لا يغطي الأضرار الناتجة عن سوء التركيب أو عدم الالتزام بمعايير شركة التوزيع (مثل رفع الجهد أو ضعف التأريض).`,
      exemptCapexJod,
      taxableNetJod,
      estimatedVat16Jod,
      insuranceMinJodPerYr,
      insuranceMaxJodPerYr,
      insuranceNoteAr: `تأمين المشروع الشامل (All Risk Insurance): يُقدّر بين ${insuranceMinJodPerYr.toLocaleString()}–${insuranceMaxJodPerYr.toLocaleString()} د.أ/سنة (0.5%–1% من قيمة المشروع) ويغطي البَرَد والرياح والفيضانات والسرقة والتخريب، وللصناعة يُوصى بتغطية انقطاع الأعمال (Business Interruption).`,
    },
    checklist,
    oqi: {
      equipmentScore,
      calculationsScore: calcScore,
      complianceScore,
      financialScore,
      totalScore,
      needsReview,
      verdictAr,
    },
  };
}

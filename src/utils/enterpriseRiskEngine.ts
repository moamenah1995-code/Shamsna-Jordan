/* -------------------------------------------------------------------------- */
/* Level 3: Execution Engineering, O&M Lifecycle & Operational Risk Engine    */
/* -------------------------------------------------------------------------- */

const ARID_OR_INDUSTRIAL_GOVS = new Set(['zarqa', 'mafraq', 'aqaba', 'maan', 'karak', 'tafilah']);

export interface ProtectionAndThermalInput {
  sector: 'commercial' | 'industrial';
  governorateId: string;
  utilityId: string;
  systemSizeKwp: number;
  annualSavingsJod: number;
  annualGenerationKwh: number;
  scfPct: number;
  hasAfciLevel2: boolean;
  inverterShadedOrCooled: boolean;
  hasBmsIntegration: boolean;
}

export interface ProtectionAndThermalResult {
  afciAlertAr: string | null;
  spdDualSpecAr: string;
  groundingNoteAr: string;
  isAridSoilZone: boolean;
  thermalDeratingPct: number;
  thermalAnnualLossKwh: number;
  thermalAnnualLossJod: number;
  adjustedAnnualSavingsAfterThermalJod: number;
  thermalGuidelineAr: string;
  cleaningScheduleLabelAr: string;
  cleaningScheduleDetailAr: string;
  requiresThermalInspection: boolean;
  thermalInspectionCostRangeAr: string;
  bmsPotentialScfPct: number;
  bmsBenefitNoteAr: string;
  regulatoryRiskMessageAr: string;
  warrantyWarningAr: string;
  contractorLiabilityNoteAr: string;
}

export function evaluateOperationalRisks(
  input: ProtectionAndThermalInput
): ProtectionAndThermalResult {
  const isAridSoilZone = ARID_OR_INDUSTRIAL_GOVS.has(input.governorateId);

  const afciAlertAr = !input.hasAfciLevel2
    ? 'خطر حريق مرتفع. نوصي بشدة باستخدام عاكسات تدعم AFCI أو تركيب وحدات خارجية (فصل القوس الكهربائي خلال < 2.5 ثانية عند ارتخاء وصلات MC4).'
    : null;

  const spdDualSpecAr =
    'نظام حماية مزدوج SPD Type II: جهة DC (جهد القطع Clamping < 1000V قبل العاكس) + جهة AC (جهد القطع < 400V عند نقطة الربط مع شبكة المبنى).';

  const groundingNoteAr = isAridSoilZone
    ? 'استخدم عواكس Transformerless High-Frequency Isolation ومقاومة تأريض < 5 أوم. بسبب جفاف التربة في محافظتك (مثل المفرق/معان/الزرقاء/العقبة)، يُوصى بإضافة مواد كيميائية محسِّنة للتربة حول قضيب التأريض لمنع الجهد الطافي.'
    : 'استخدم عواكس Transformerless High-Frequency Isolation مع ضمان مقاومة تأريض < 5 أوم وربط متساوي الجهد (Equipotential Bonding) لجميع الهياكل المعدنية.';

  const thermalDeratingPct = input.inverterShadedOrCooled ? 0 : 5;
  const thermalAnnualLossKwh = Math.round(
    input.annualGenerationKwh * (thermalDeratingPct / 100)
  );
  const thermalAnnualLossJod = Math.round(
    input.annualSavingsJod * (thermalDeratingPct / 100)
  );
  const adjustedAnnualSavingsAfterThermalJod = Math.max(
    0,
    Math.round(input.annualSavingsJod - thermalAnnualLossJod)
  );

  const thermalGuidelineAr = input.inverterShadedOrCooled
    ? 'تركيب العاكس في مكان مظلل جيد التهوية أو مكيف (مع فراغ 30 سم فوق وتحت و10 سم على الجوانب) يحمي القدرة الصيفية ويحافظ على عمره التشغيلي.'
    : `تم تطبيق خصم تقديري بنسبة 5% من الإنتاج السنوي (-${thermalAnnualLossJod.toLocaleString()} د.أ/سنة) بسبب ارتفاع حرارة العاكس فوق 45°C وبدء خفض القدرة (Derating). يُمنع تركيب العاكس تحت أشعة الشمس المباشرة.`;

  const cleaningScheduleLabelAr = isAridSoilZone
    ? 'كل شهر إلى شهرين (منطقة صحراوية / صناعية)'
    : 'كل 3 إلى 4 أشهر (منطقة حضرية)';
  const cleaningScheduleDetailAr =
    'استخدم ألواحاً مزودة بـ 3 ديودات Bypass على الأقل لمنع البقع الساخنة (Hot Spots حتى 150°C من فضلات الطيور أو أوراق الشجر). يُمنع رش الماء البارد على ألواح ساخنة لتجنب الصدمة الحرارية وتشقق الزجاج — التنظيف صباحاً مبكراً أو مساءً فقط.';

  const requiresThermalInspection =
    input.sector === 'industrial' && input.systemSizeKwp > 100;
  const thermalInspectionCostRangeAr = requiresThermalInspection
    ? '200–400 د.أ/سنة (إلزامي > 100 kW)'
    : 'موصى به اختيارياً كل 1–2 سنة';

  const bmsPotentialScfPct = Math.min(94, Math.max(input.scfPct, Math.round(input.scfPct + 22)));
  const bmsBenefitNoteAr = input.hasBmsIntegration
    ? `ربط العداد الذكي بـ BMS يوجّه الفائض تلقائياً لتسخين المياه، شحن الرافعات الشوكية الكهربائية، والتبريد المسبق (Pre-cooling) — مما يرفع الاستهلاك الذاتي من ${input.scfPct}% إلى نحو ${bmsPotentialScfPct}%.`
    : 'عند ربط النظام بـ BMS ومراقبة الأعطال عبر واتساب/SMS (انخفاض الإنتاج المفاجئ، فصل الشبكة، حرارة العاكس)، يمكن رفع الاستهلاك الذاتي وتقليص زمن التوقف.';

  const regulatoryRiskMessageAr = `جدوى مشروعك تعتمد بنسبة ${Math.round(input.scfPct)}% على الاستهلاك الذاتي. أي تحسين في كفاءة استهلاكك النهاري يزيد ربحيتك مباشرة ويحميك من مخاطر تغيير تعرفة التصدير (55 فلساً).`;

  const warrantyWarningAr =
    'ضمان المنتج (12–15 سنة عيوب تصنيع) يختلف عن ضمان الأداء (80% بعد 25 سنة). الضمان الحقيقي هو الذي لا يشترط صيانة دورية مدفوعة بواسطة وكيل محدد للحفاظ على فعاليته.';

  const contractorLiabilityNoteAr = `اشترط في العقد بند «العزل عن المسؤولية تجاه ${input.utilityId}» بحيث يتحمل المقاول كلفة أي تعديل إذا رُفض الربط بسبب خطأ في التمديدات، ولا تصرف الدفعة النهائية إلا بعد «شهادة إنجاز معتمدة» من مهندس مشرف.`;

  return {
    afciAlertAr,
    spdDualSpecAr,
    groundingNoteAr,
    isAridSoilZone,
    thermalDeratingPct,
    thermalAnnualLossKwh,
    thermalAnnualLossJod,
    adjustedAnnualSavingsAfterThermalJod,
    thermalGuidelineAr,
    cleaningScheduleLabelAr,
    cleaningScheduleDetailAr,
    requiresThermalInspection,
    thermalInspectionCostRangeAr,
    bmsPotentialScfPct,
    bmsBenefitNoteAr,
    regulatoryRiskMessageAr,
    warrantyWarningAr,
    contractorLiabilityNoteAr,
  };
}

/* -------------------------------------------------------------------------- */
/* Fault Simulator ("What breaks after installation?")                         */
/* -------------------------------------------------------------------------- */

export interface FaultSimulatorInput {
  annualSavingsJod: number;
  shadedPanelsPct: number; // e.g. 10%
  inverterCount: number; // e.g. 3
  inverterDowntimeWeeks: number; // e.g. 2
  inverterInUnventilatedRoom: boolean;
}

export interface FaultSimulatorResult {
  shadingAnnualLossJod: number;
  shadingRecommendationAr: string;
  inverterDowntimeLossJod: number;
  inverterRecommendationAr: string;
  overheatSummerLossPct: number;
  overheatAnnualLossJod: number;
  lifespanNormalYears: number;
  lifespanOverheatedYears: number;
  overheatRecommendationAr: string;
  combinedAnnualExposureJod: number;
}

export function simulateOperationalFaults(
  input: FaultSimulatorInput
): FaultSimulatorResult {
  const safeAnnual = Math.max(0, input.annualSavingsJod);
  const safeShadedPct = Math.max(0, Math.min(50, input.shadedPanelsPct));
  // Partial afternoon shading (2–4 PM) affects ~35% of daily energy weighted by shaded panel share
  const shadingAnnualLossJod = Math.round(safeAnnual * (safeShadedPct / 100) * 0.85);

  const safeInvCount = Math.max(1, Math.min(20, Math.round(input.inverterCount)));
  const safeWeeks = Math.max(0, Math.min(12, input.inverterDowntimeWeeks));
  const inverterDowntimeLossJod = Math.round(
    (safeAnnual / safeInvCount) * (safeWeeks / 52)
  );

  // Unventilated room: 10% summer peak loss (~4.5% annualized across year) + lifespan 12 -> 7 years
  const overheatSummerLossPct = input.inverterInUnventilatedRoom ? 10 : 0;
  const overheatAnnualLossJod = input.inverterInUnventilatedRoom
    ? Math.round(safeAnnual * 0.045)
    : 0;

  return {
    shadingAnnualLossJod,
    shadingRecommendationAr:
      safeShadedPct > 0
        ? 'تقليم الشجرة أو إزالة العائق، أو تركيب محسنات قدرة (Power Optimizers) على الألواح المتأثرة بالظل.'
        : 'لا يوجد ظل جزئي مُسجّل حالياً — حافظ على الفحص البصري الموسمي.',
    inverterDowntimeLossJod,
    inverterRecommendationAr:
      safeWeeks > 0
        ? 'تعاقد على اتفاقية صيانة شاملة (SLA) تتضمن قطع غيار احتياطية واستبدال عاكس بديل خلال 48 ساعة.'
        : 'لا يوجد زمن تعطل مُحتسب.',
    overheatSummerLossPct,
    overheatAnnualLossJod,
    lifespanNormalYears: 12,
    lifespanOverheatedYears: 7,
    overheatRecommendationAr: input.inverterInUnventilatedRoom
      ? 'فقدان ~10% من الإنتاج الصيفي وانخفاض عمر العاكس من 12 إلى 7 سنوات؛ يُوصى بتركيب مروحة شفط فورية أو نقل العاكس إلى جدار مظلل ومهوّى.'
      : 'التهوية الحالية تحافظ على العمر المتوقع للعاكس (~12 سنة).',
    combinedAnnualExposureJod:
      shadingAnnualLossJod + inverterDowntimeLossJod + overheatAnnualLossJod,
  };
}

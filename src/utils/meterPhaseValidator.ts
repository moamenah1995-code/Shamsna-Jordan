import { JORDAN_UTILITIES, type UtilityCompanyId } from '../data/jordanSolarData.ts';

export type MeterPhaseCode = '1' | '3';
export type MeterValidationSeverity = 'success' | 'warning' | 'error';

export interface MeterPhaseValidationInput {
  systemSizeKWp: number;
  inverterSizeKW: number;
  currentMeterPhase: MeterPhaseCode;
  distributionCompany: UtilityCompanyId;
  dcAcRatio?: number;
  isOffGrid?: boolean;
}

export interface MeterPhaseLimits {
  singlePhaseMax: number;
  singlePhasePractical: number;
  threePhaseMin: number;
  upgradeCost: number;
  meterCost: number;
}

export interface MeterPhaseValidationResult {
  severity: MeterValidationSeverity;
  requiresUpgrade: boolean;
  upgradeType: 'three-phase' | null;
  upgradeFeeJod: number;
  meterFeeJod: number;
  estimatedCost: number;
  utilityId: UtilityCompanyId;
  utilityShortName: string;
  limits: MeterPhaseLimits;
  warnings: string[];
  recommendations: string[];
  canProceed: boolean;
  summaryTitleAr: string;
  summaryDescriptionAr: string;
}

/**
 * نظام التحقق الذكي من متطلبات العداد والفاز (الإصدار 2.0 - شمسنا الأردن)
 * يعتمد على بيانات JORDAN_UTILITIES كمصدر وحيد للحقيقة لضمان تطابق الحسابات في كامل المنصة.
 */
export class MeterPhaseValidator {
  getLimits(distributionCompany: UtilityCompanyId): {
    utilityId: UtilityCompanyId;
    utilityShortName: string;
    limits: MeterPhaseLimits;
  } {
    const utility = JORDAN_UTILITIES[distributionCompany] ?? JORDAN_UTILITIES.JEPCO;
    return {
      utilityId: utility.id,
      utilityShortName: utility.shortName,
      limits: {
        singlePhaseMax: utility.technicalConstraints.singlePhaseMaxAcKw,
        singlePhasePractical: utility.technicalConstraints.recommendedSinglePhaseLimitKw,
        threePhaseMin: utility.technicalConstraints.singlePhaseMaxAcKw,
        upgradeCost: utility.meteringRequirements.meterUpgradeFee1PTo3PJod,
        meterCost: utility.meteringRequirements.connectionFeeOver5KwJod,
      },
    };
  }

  validateMeterRequirements(systemData: MeterPhaseValidationInput): MeterPhaseValidationResult {
    const safeSystemKwp = Number.isFinite(systemData.systemSizeKWp)
      ? Math.max(0, systemData.systemSizeKWp)
      : 0;
    const safeInverterKw = Number.isFinite(systemData.inverterSizeKW)
      ? Math.max(0, systemData.inverterSizeKW)
      : 0;
    const computedDcAcRatio =
      typeof systemData.dcAcRatio === 'number' && Number.isFinite(systemData.dcAcRatio)
        ? systemData.dcAcRatio
        : safeInverterKw > 0
        ? safeSystemKwp / safeInverterKw
        : 0;

    const { utilityId, utilityShortName, limits } = this.getLimits(
      systemData.distributionCompany
    );

    if (systemData.isOffGrid) {
      return {
        severity: 'success',
        requiresUpgrade: false,
        upgradeType: null,
        upgradeFeeJod: 0,
        meterFeeJod: 0,
        estimatedCost: 0,
        utilityId,
        utilityShortName,
        limits,
        warnings: [],
        recommendations: [
          'بما أن النظام معزول عن الشبكة (Off-Grid)، لا يتطلب ترقية العداد أو موافقة ربط من شركة التوزيع.',
        ],
        canProceed: true,
        summaryTitleAr: `نظام مستقل عن الشبكة (Off-Grid): غير خاضع لمتطلبات عداد ${utilityShortName}`,
        summaryDescriptionAr: `لا يتطلب هذا النظام ترقية إلى 3 فاز أو عداد ثنائي الاتجاه، مع مراعاة توزيع قواطع الأحمال المستقلة حسب قدرة العاكس (${safeInverterKw} kW).`,
      };
    }

    const warnings: string[] = [];
    const recommendations: string[] = [];
    let requiresUpgrade = false;
    let upgradeType: 'three-phase' | null = null;
    let upgradeFeeJod = 0;
    let meterFeeJod = 0;
    let estimatedCost = 0;

    // 1. فحص سعة العاكس مقابل حد عداد 1 فاز لدى شركة التوزيع
    if (systemData.currentMeterPhase === '1') {
      if (safeInverterKw > limits.singlePhaseMax) {
        requiresUpgrade = true;
        upgradeType = 'three-phase';
        upgradeFeeJod = limits.upgradeCost;
        meterFeeJod = limits.meterCost;
        estimatedCost = limits.upgradeCost + limits.meterCost;

        warnings.push(
          `قدرة العاكس (${safeInverterKw} kW AC) تتجاوز الحد الأقصى لعداد 1 فاز لدى ${utilityShortName} (${limits.singlePhaseMax} kW AC).`
        );
        recommendations.push(
          `يجب ترقية العداد إلى 3 فاز (التكلفة التقديرية الإجمالية: ${estimatedCost} د.أ شاملة رسوم الترقية ${upgradeFeeJod} د.أ والعداد ثنائي الاتجاه ${meterFeeJod} د.أ).`
        );
      } else if (safeInverterKw > limits.singlePhasePractical) {
        warnings.push(
          `قدرة العاكس (${safeInverterKw} kW AC) تقع في النطاق الرمادي فوق الحد العملي لعداد 1 فاز في الأحياء المكتظة (${limits.singlePhasePractical} kW AC).`
        );
        recommendations.push(
          `يُنصح بالتحقق من استيعاب محول الحي قبل التقديم؛ فقد تطلب ${utilityShortName} تحديد التصدير (Zero-Export) أو الترقية إلى 3 فاز.`
        );
      } else if (safeInverterKw >= limits.singlePhasePractical) {
        warnings.push(
          `تنبيه هام: قدرة العاكس (${safeInverterKw} kW AC) عند الحد العملي (${limits.singlePhasePractical} kW AC)؛ الموافقة النهائية تخضع لفحص استيعاب محول الحي لدى ${utilityShortName}.`
        );
        recommendations.push(
          'في الأحياء القديمة أو المكتظة، قد تشترط شركة التوزيع فحص سعة المحول حتى ضمن الحدود النظرية لعداد 1 فاز.'
        );
      }
    }

    // 2. فحص نسبة التحميل DC/AC
    if (computedDcAcRatio > 1.25) {
      warnings.push(
        `نسبة التحميل DC/AC (${computedDcAcRatio.toFixed(2)}) تتجاوز النسبة الهندسية الموصى بها (1.25).`
      );
      recommendations.push(
        'يُنصح بمراجعة تصميم النظام مع مهندس مختص لتفادي القص المفرط للطاقة (Clipping) أو رفض الفحص الفني.'
      );
    }

    // 3. تحذير استيعاب المحول العام على 1 فاز (≥ 3.6 kW) دون تكرار مزدوج
    if (
      systemData.currentMeterPhase === '1' &&
      safeInverterKw > limits.singlePhasePractical &&
      safeInverterKw <= limits.singlePhaseMax
    ) {
      warnings.push(
        `تنبيه محول التوزيع (${utilityShortName}): الموافقة النهائية تعتمد على فحص استيعاب المحول المغذي في موقعك.`
      );
    }

    const severity: MeterValidationSeverity = requiresUpgrade
      ? 'error'
      : warnings.length > 0
      ? 'warning'
      : 'success';

    const summaryTitleAr = requiresUpgrade
      ? `يتطلب ترقية العداد إلى 3 فاز (${utilityShortName})`
      : warnings.length > 0
      ? `تنبيه فني: النظام ضمن الحد النظري ويخضع لفحص المحول (${utilityShortName})`
      : 'النظام متوافق مع عدادك الحالي';

    const summaryDescriptionAr = requiresUpgrade
      ? `عاكس النظام (${safeInverterKw} kW AC) يتجاوز سقف 1 فاز (${limits.singlePhaseMax} kW AC) لدى ${utilityShortName}؛ مخصص الترقية التقديري ${estimatedCost} د.أ شامل رسوم العداد ثنائي الاتجاه.`
      : warnings.length > 0
      ? `لا يلزم الترقية الفورية إلى 3 فاز بناءً على سعة العاكس (${safeInverterKw} kW AC)، لكن توجد ملاحظات فنية يجب مراجعتها قبل التقديم الرسمي لدى ${utilityShortName}.`
      : systemData.currentMeterPhase === '3'
      ? `اشتراكك الحالي (3 فاز) متوافق تماماً مع قدرة العاكس (${safeInverterKw} kW AC) دون الحاجة لرسوم ترقية عداد.`
      : `لا توجد متطلبات ترقية لعداد 1 فاز (${safeInverterKw} kW AC ≤ ${limits.singlePhasePractical} kW AC عملياً). يمكنك المتابعة بإجراءات الربط العادية لدى ${utilityShortName}.`;

    return {
      severity,
      requiresUpgrade,
      upgradeType,
      upgradeFeeJod,
      meterFeeJod,
      estimatedCost,
      utilityId,
      utilityShortName,
      limits,
      warnings,
      recommendations,
      canProceed: true,
      summaryTitleAr,
      summaryDescriptionAr,
    };
  }
}

export const defaultMeterPhaseValidator = new MeterPhaseValidator();

export function validateMeterPhaseRequirements(
  input: MeterPhaseValidationInput
): MeterPhaseValidationResult {
  return defaultMeterPhaseValidator.validateMeterRequirements(input);
}

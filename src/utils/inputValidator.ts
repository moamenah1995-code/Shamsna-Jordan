import type { MountingType } from '../data/jordanSolarData.ts';

export type InputValidationSeverity = 'valid' | 'warning' | 'error';

export interface InputValidationOutcome {
  isValid: boolean;
  severity: InputValidationSeverity;
  message: string;
  linkToProCalculator?: boolean;
}

export interface RoofRatioValidationOutcome extends InputValidationOutcome {
  minRequiredAreaM2: number;
  recommendedAreaM2: number;
  maxSupportedSystemKwp: number;
}

/**
 * قواعد التحقق الذكي من صحة المدخلات (الإصدار 1.0 - شمسنا الأردن)
 * متوافقة هندسياً مع معاملات مساحة الألواح في calculatorEngine.ts:
 * - سطح مستوٍ (rooftop): ~2.7 م² لكل لوح 610W (~4.43 م²/kWp كحد أدنى، و~6.2 م²/kWp موصى بها مع ممرات الصيانة).
 * - هيكل مرتفع/مظلة (elevated): ~2.35 م² لكل لوح 610W (~3.85 م²/kWp كحد أدنى، و~4.5 م²/kWp موصى بها).
 */
export const INPUT_VALIDATION_RULES = {
  monthlyConsumption: {
    min: 50,
    residentialMax: 3000,
    hardMax: 500000,
    unit: 'kWh/شهر',
  },
  monthlyBillJod: {
    min: 5,
    residentialMax: 400,
    hardMax: 50000,
    unit: 'د.أ/شهر',
  },
  roofArea: {
    min: 5,
    residentialMax: 500,
    hardMax: 100000,
    unit: 'م²',
  },
  systemSize: {
    min: 2,
    residentialMax: 15,
    unit: 'kWp',
  },
  areaPerKwp: {
    rooftopMin: 2.7 / 0.61, // ~4.43 m²/kWp pure panel footprint
    rooftopRecommended: 6.2, // includes maintenance walkways & winter inter-row spacing
    elevatedMin: 2.35 / 0.61, // ~3.85 m²/kWp
    elevatedRecommended: 4.5,
  },
} as const;

export class InputValidator {
  validateMonthlyConsumption(
    rawValue: number | string | null | undefined,
    options: { isResidential?: boolean } = {}
  ): InputValidationOutcome {
    const isResidential = options.isResidential ?? true;
    const rule = INPUT_VALIDATION_RULES.monthlyConsumption;
    const value = this.parseNumeric(rawValue);

    if (value === null) {
      return {
        isValid: false,
        severity: 'error',
        message: 'يرجى إدخال قيمة رقمية صحيحة لمتوسط الاستهلاك الشهري.',
      };
    }

    if (value < rule.min) {
      return {
        isValid: false,
        severity: 'error',
        message: `القيمة المدخلة (${value} ${rule.unit}) أقل من الحد المنطقي (${rule.min} ${rule.unit}). قد لا يكون النظام الشمسي مجدياً اقتصادياً عند هذا الاستهلاك.`,
      };
    }

    if (value > rule.hardMax) {
      return {
        isValid: false,
        severity: 'error',
        message: `القيمة المدخلة (${value.toLocaleString('en-US')} ${rule.unit}) غير منطقية. يرجى التحقق من فاتورة الكهرباء.`,
      };
    }

    if (isResidential && value > rule.residentialMax) {
      return {
        isValid: true,
        severity: 'warning',
        message: `الاستهلاك المدخل (${value.toLocaleString('en-US')} ${rule.unit}) أعلى من المعدل المنزلي المعتاد (≤ ${rule.residentialMax.toLocaleString('en-US')} ${rule.unit}) ويشير لفيلا كبيرة أو منشأة تجارية/صناعية. يُنصح باستخدام الحاسبة الهندسية المتقدمة لدراسة جدوى أدق.`,
        linkToProCalculator: true,
      };
    }

    return { isValid: true, severity: 'valid', message: '' };
  }

  validateMonthlyBill(
    rawValue: number | string | null | undefined,
    options: { isResidential?: boolean } = {}
  ): InputValidationOutcome {
    const isResidential = options.isResidential ?? true;
    const rule = INPUT_VALIDATION_RULES.monthlyBillJod;
    const value = this.parseNumeric(rawValue);

    if (value === null) {
      return {
        isValid: false,
        severity: 'error',
        message: 'يرجى إدخال قيمة رقمية صحيحة لمتوسط الفاتورة الشهرية.',
      };
    }

    if (value < rule.min) {
      return {
        isValid: false,
        severity: 'error',
        message: `قيمة الفاتورة المدخلة (${value} ${rule.unit}) أقل من الحد المنطقي (${rule.min} ${rule.unit}). يرجى التأكد من الرقم في فاتورة الكهرباء.`,
      };
    }

    if (value > rule.hardMax) {
      return {
        isValid: false,
        severity: 'error',
        message: `قيمة الفاتورة المدخلة (${value.toLocaleString('en-US')} ${rule.unit}) تتجاوز الحد المنطقي. يرجى التحقق من الفاتورة.`,
      };
    }

    if (isResidential && value > rule.residentialMax) {
      return {
        isValid: true,
        severity: 'warning',
        message: `الفاتورة الشهرية (${value.toLocaleString('en-US')} ${rule.unit}) تشير لفيلا كبيرة أو منشأة تجارية/صناعية. يُنصح باستخدام الحاسبة الهندسية المتقدمة للحصول على تحليل أدق.`,
        linkToProCalculator: true,
      };
    }

    return { isValid: true, severity: 'valid', message: '' };
  }

  validateRoofArea(
    rawValue: number | string | null | undefined,
    options: { isResidential?: boolean } = {}
  ): InputValidationOutcome {
    const isResidential = options.isResidential ?? true;
    const rule = INPUT_VALIDATION_RULES.roofArea;
    const value = this.parseNumeric(rawValue);

    if (value === null) {
      return {
        isValid: false,
        severity: 'error',
        message: 'يرجى إدخال قيمة رقمية صحيحة لمساحة السطح المتاحة.',
      };
    }

    if (value < rule.min) {
      return {
        isValid: false,
        severity: 'error',
        message: `مساحة السطح (${value} ${rule.unit}) أقل من الحد الأدنى المطلوب (${rule.min} ${rule.unit}) لتركيب ألواح شمسية.`,
      };
    }

    if (value > rule.hardMax) {
      return {
        isValid: false,
        severity: 'error',
        message: `المساحة المدخلة (${value.toLocaleString('en-US')} ${rule.unit}) غير منطقية لهذه الحاسبة.`,
      };
    }

    if (isResidential && value > rule.residentialMax) {
      return {
        isValid: true,
        severity: 'warning',
        message: `المساحة (${value.toLocaleString('en-US')} ${rule.unit}) أكبر من الأسطح المنزلية المعتادة (≤ ${rule.residentialMax} ${rule.unit}) وتناسب المشاريع التجارية أو الصناعية.`,
        linkToProCalculator: true,
      };
    }

    return { isValid: true, severity: 'valid', message: '' };
  }

  validateSystemSize(
    rawValue: number | string | null | undefined,
    options: { isResidential?: boolean } = {}
  ): InputValidationOutcome {
    const isResidential = options.isResidential ?? true;
    const rule = INPUT_VALIDATION_RULES.systemSize;
    const value = this.parseNumeric(rawValue);

    if (value === null) {
      return {
        isValid: false,
        severity: 'error',
        message: 'يرجى إدخال قيمة رقمية صحيحة لحجم النظام.',
      };
    }

    if (value < rule.min) {
      return {
        isValid: true,
        severity: 'warning',
        message: `حجم النظام المقترح (${value} ${rule.unit}) أقل من الحجم المنزلي الشائع (${rule.min} ${rule.unit})؛ قد تكون جدواه الاقتصادية محدودة.`,
      };
    }

    if (isResidential && value > rule.residentialMax) {
      return {
        isValid: true,
        severity: 'warning',
        message: `حجم النظام (${value} ${rule.unit}) يتجاوز السقف المنزلي المعتاد (${rule.residentialMax} ${rule.unit}) ويتطلب دراسة تجارية/صناعية عبر الحاسبة الهندسية المتقدمة.`,
        linkToProCalculator: true,
      };
    }

    return { isValid: true, severity: 'valid', message: '' };
  }

  validateRoofToSystemRatio(
    systemSizeKwp: number | null | undefined,
    roofAreaM2: number | null | undefined,
    mountingType: MountingType = 'rooftop'
  ): RoofRatioValidationOutcome {
    const sys = this.parseNumeric(systemSizeKwp);
    const area = this.parseNumeric(roofAreaM2);

    if (sys === null || area === null || sys <= 0 || area <= 0) {
      return {
        isValid: true,
        severity: 'valid',
        message: '',
        minRequiredAreaM2: 0,
        recommendedAreaM2: 0,
        maxSupportedSystemKwp: 0,
      };
    }

    const minPerKwp =
      mountingType === 'elevated'
        ? INPUT_VALIDATION_RULES.areaPerKwp.elevatedMin
        : INPUT_VALIDATION_RULES.areaPerKwp.rooftopMin;
    const recPerKwp =
      mountingType === 'elevated'
        ? INPUT_VALIDATION_RULES.areaPerKwp.elevatedRecommended
        : INPUT_VALIDATION_RULES.areaPerKwp.rooftopRecommended;

    const minRequiredAreaM2 = Number((sys * minPerKwp).toFixed(1));
    const recommendedAreaM2 = Number((sys * recPerKwp).toFixed(1));
    const maxSupportedSystemKwp = Number((area / minPerKwp).toFixed(1));
    const maxRecommendedSystemKwp = Number((area / recPerKwp).toFixed(1));

    if (area < minRequiredAreaM2) {
      return {
        isValid: false,
        severity: 'error',
        message: `مساحة السطح (${area} م²) لا تكفي لاستيعاب نظام بقدرة ${sys} kWp. الحد الأدنى الفيزيائي المطلوب ~${minRequiredAreaM2} م² (و~${recommendedAreaM2} م² مع ممرات الصيانة). المساحة الحالية تستوعب حتى ~${maxSupportedSystemKwp} kWp كحد أقصى.`,
        minRequiredAreaM2,
        recommendedAreaM2,
        maxSupportedSystemKwp,
      };
    }

    if (area < recommendedAreaM2) {
      return {
        isValid: true,
        severity: 'warning',
        message: `مساحة السطح (${area} م²) تكفي فعلياً لنظام ${sys} kWp لكنها ضيقة نسبياً لممرات الصيانة وتجنب التظليل الشتوي. الموصى به ~${recommendedAreaM2} م² (أو نحو ${maxRecommendedSystemKwp} kWp لتباعد مريح).`,
        minRequiredAreaM2,
        recommendedAreaM2,
        maxSupportedSystemKwp,
      };
    }

    return {
      isValid: true,
      severity: 'valid',
      message: '',
      minRequiredAreaM2,
      recommendedAreaM2,
      maxSupportedSystemKwp,
    };
  }

  private parseNumeric(raw: number | string | null | undefined): number | null {
    if (raw === null || raw === undefined) return null;
    if (typeof raw === 'string') {
      const trimmed = raw.trim();
      if (!trimmed) return null;
      const parsed = Number(trimmed);
      return Number.isFinite(parsed) ? parsed : null;
    }
    return Number.isFinite(raw) ? raw : null;
  }
}

export const inputValidator = new InputValidator();

import type { CalculatorInput, FullSolarFeasibilityResult } from './calculatorEngine.ts';
import type {
  QuotePreferredChannel,
  QuoteRequestRecord,
  QuoteSubmissionResponse,
  QuoteSystemSpecsSnapshot,
} from '../types/quotes.ts';

export const OWNER_CONTACT_DEFAULTS = {
  engineerNameAr: 'م. مؤمنة أحمد العليمات',
  email: 'moamenah1995@gmail.com',
  whatsappLocal: '0770795947',
  whatsappDisplay: '+962 77 079 5947',
  whatsappDigits: '962770795947',
} as const;

export function normalizeJordanPhoneToWhatsapp(rawPhone: string): string {
  const digits = rawPhone.replace(/\D/g, '');
  if (digits.startsWith('9627') && digits.length === 12) {
    return digits;
  }
  if (digits.startsWith('07') && digits.length === 10) {
    return `962${digits.slice(1)}`;
  }
  if (digits.startsWith('7') && digits.length === 9) {
    return `962${digits}`;
  }
  return digits;
}

const SECTOR_LABEL_AR: Record<string, string> = {
  residential_subsidized: 'منزلي مدعوم',
  residential_unsubsidized: 'منزلي غير مدعوم',
  commercial: 'تجاري',
  industrial: 'صناعي',
  agricultural: 'زراعي',
};

const ARCH_LABEL_AR: Record<string, string> = {
  on_grid: 'مربوط بالشبكة (On-Grid)',
  hybrid: 'هجين مع بطاريات (Hybrid)',
  off_grid: 'منفصل عن الشبكة (Off-Grid)',
};

const CHANNEL_LABEL_AR: Record<QuotePreferredChannel, string> = {
  whatsapp: 'واتساب',
  email: 'البريد الإلكتروني',
  phone: 'اتصال هاتفي',
};

export function buildQuoteSpecsSnapshot(
  result: FullSolarFeasibilityResult,
  mountingType: 'rooftop' | 'elevated',
  input?: CalculatorInput | null
): QuoteSystemSpecsSnapshot {
  const sector = input?.sector ?? 'residential_subsidized';
  const systemArchitecture =
    input?.systemArchitecture ?? result.systemArchitecture ?? 'on_grid';
  const contractualPhase =
    input?.contractualPhase ??
    result.contractualPhase ??
    (result.isThreePhaseSystem ? '3_phase' : '1_phase');
  const panelWattage = Number(input?.panelWattage ?? result.panelWattage ?? 610);
  const batteryCapacityKwh =
    systemArchitecture === 'on_grid'
      ? 0
      : Number(result.batteryKwh ?? input?.batteryKwh ?? 0);

  const siteLoc = input?.siteLocation;
  const siteLocation =
    siteLoc && Number.isFinite(siteLoc.lat) && Number.isFinite(siteLoc.lng)
      ? {
          lat: Number(siteLoc.lat.toFixed(6)),
          lng: Number(siteLoc.lng.toFixed(6)),
          addressAr: String(siteLoc.addressAr || '').slice(0, 180),
          googleMapsUrl: `https://www.google.com/maps?q=${siteLoc.lat.toFixed(6)},${siteLoc.lng.toFixed(6)}`,
        }
      : null;

  return {
    systemArchitecture,
    sector,
    sectorLabelAr: SECTOR_LABEL_AR[sector] ?? sector,
    contractualPhase,
    billingScheme:
      input?.billingScheme ??
      (mountingType === 'elevated' ? 'net_billing' : 'net_billing'),
    monthlyKwh: Math.round(result.monthlyKwh),
    monthlyBillJod: Math.round(result.monthlyBillJod),
    systemSizeKwp: Number(result.systemSizeKwp.toFixed(2)),
    panelCount: Math.round(result.panelCount),
    panelWattage,
    requiredAreaM2: Math.round(result.requiredAreaM2),
    availableRoofAreaM2:
      typeof input?.availableRoofAreaM2 === 'number' &&
      Number.isFinite(input.availableRoofAreaM2)
        ? Math.round(input.availableRoofAreaM2)
        : null,
    batteryCapacityKwh: Number(batteryCapacityKwh.toFixed(1)),
    tiltDeg: Math.round(input?.tiltDeg ?? result.governorate.optimalTiltDeg),
    azimuthDeg: Math.round(input?.azimuthDeg ?? 180),
    shadingLossPct: Number((input?.shadingLossPct ?? 0).toFixed(1)),
    estimatedCostMinJod: Math.round(result.estimatedCostMinJod),
    estimatedCostMaxJod: Math.round(result.estimatedCostMaxJod),
    annualSavingsJod: Math.round(result.annualSavingsJod),
    paybackYears:
      typeof result.paybackYears === 'number' &&
      Number.isFinite(result.paybackYears)
        ? Number(result.paybackYears.toFixed(1))
        : null,
    siteLocation,
  };
}

export function formatQuoteRequestMessage(params: {
  referenceCode: string;
  fullName: string;
  phone: string;
  customerEmail?: string | null;
  preferredChannel: QuotePreferredChannel;
  governorateNameAr: string;
  utilityId: string;
  municipalityAr?: string | null;
  roofType: string;
  notes?: string;
  specs: QuoteSystemSpecsSnapshot;
}): string {
  const s = params.specs;
  const lines = [
    `*طلب 3 عروض أسعار — منصة شمسنا الأردن*`,
    `رقم المرجع: ${params.referenceCode}`,
    `--------------------------------`,
    `*بيانات العميل:*`,
    `الاسم: ${params.fullName}`,
    `الهاتف/واتساب: ${params.phone}`,
    params.customerEmail ? `البريد الإلكتروني: ${params.customerEmail}` : null,
    `وسيلة استلام العروض المفضلة: ${CHANNEL_LABEL_AR[params.preferredChannel]}`,
    `المحافظة وشركة التوزيع: ${params.governorateNameAr} (${params.utilityId})`,
    params.municipalityAr ? `البلدية/المنطقة: ${params.municipalityAr}` : null,
    `طبيعة السطح: ${params.roofType}`,
    ``,
    `*المواصفات الهندسية للتسعير:*`,
    `نوع النظام: ${ARCH_LABEL_AR[s.systemArchitecture] ?? s.systemArchitecture}`,
    `القطاع / العداد: ${s.sectorLabelAr} (${s.contractualPhase === '3_phase' ? '3 فاز' : '1 فاز'})`,
    `الاستهلاك الشهري: ${s.monthlyKwh} kWh (فاتورة ~${s.monthlyBillJod} د.أ)`,
    `القدرة المطلوبة: ${s.systemSizeKwp} kWp (${s.panelCount} لوح × ${s.panelWattage}W)`,
    s.batteryCapacityKwh > 0 ? `سعة البطاريات: ${s.batteryCapacityKwh} kWh (LiFePO4)` : null,
    `المساحة المطلوبة للنظام: ${s.requiredAreaM2} م²${s.availableRoofAreaM2 ? ` | المتاحة المقاسة: ${s.availableRoofAreaM2} م²` : ''}`,
    `زاوية الميل / الاتجاه: ${s.tiltDeg}° / ${s.azimuthDeg}°${s.shadingLossPct > 0 ? ` (تظليل ${s.shadingLossPct}%)` : ''}`,
    `النطاق السعري الاسترشادي: ${s.estimatedCostMinJod} - ${s.estimatedCostMaxJod} د.أ`,
    s.siteLocation ? `موقع السطح على خرائط جوجل: ${s.siteLocation.googleMapsUrl}` : null,
    s.siteLocation?.addressAr ? `العنوان الجغرافي: ${s.siteLocation.addressAr}` : null,
    params.notes?.trim() ? `ملاحظات العميل: ${params.notes.trim()}` : null,
  ].filter((x): x is string => Boolean(x));

  return lines.join('\n');
}

export function buildAnonymizedCompanyRfqText(lead: QuoteRequestRecord): string {
  const s = lead.specs;
  const lines = [
    `السلام عليكم، مطلوب عرض سعر فني ومالي لمنظومة طاقة شمسية وفق المواصفات التالية (مرجع: ${lead.referenceCode}):`,
    `- المحافظة / شركة الكهرباء: ${lead.governorateNameAr} (${lead.utilityId})${lead.municipalityAr ? ` - ${lead.municipalityAr}` : ''}`,
    `- نوع النظام: ${ARCH_LABEL_AR[s.systemArchitecture] ?? s.systemArchitecture}`,
    `- القدرة المطلوبة: ${s.systemSizeKwp} kWp (${s.panelCount} لوح ${s.panelWattage}W)`,
    `- نوع العداد: ${s.contractualPhase === '3_phase' ? '3 فاز (Three-Phase)' : '1 فاز (Single-Phase)'}`,
    s.batteryCapacityKwh > 0 ? `- البطاريات: ${s.batteryCapacityKwh} kWh ليثيوم (LiFePO4)` : null,
    `- طبيعة السطح: ${lead.roofType} (المساحة المطلوبة ~${s.requiredAreaM2} م²${s.availableRoofAreaM2 ? ` / المتاحة ${s.availableRoofAreaM2} م²` : ''})`,
    `- الميل والاتجاه: ${s.tiltDeg}° / ${s.azimuthDeg}°`,
    s.siteLocation ? `- موقع التركيب التقريبي: ${s.siteLocation.googleMapsUrl}` : null,
    lead.notes ? `- ملاحظات إضافية: ${lead.notes}` : null,
    `يرجى تزويدنا بنوع الألواح والإنفيرتر، مدة الكفالة، التجهيزات الكهربائية (SPD/القواطع/التأريض)، والسعر الشامل بالدينار الأردني مع التراخيص.`,
  ].filter((x): x is string => Boolean(x));

  return lines.join('\n');
}

export function buildThreeCompanyOffersMessage(lead: QuoteRequestRecord): string {
  const filledOffers = lead.offers.filter(
    (o) => o.companyName.trim().length > 0 || (o.totalPriceJod && o.totalPriceJod > 0)
  );
  const s = lead.specs;
  const header = [
    `مرحباً ${lead.fullName}،`,
    `بناءً على طلبك رقم (${lead.referenceCode}) عبر منصة *شمسنا الأردن* لنظام بقدرة *${s.systemSizeKwp} kWp* (${s.panelCount} لوح) في محافظة ${lead.governorateNameAr}،`,
    `يسرنا تزويدك بملخص عروض الأسعار من ${filledOffers.length > 0 ? filledOffers.length : 3} شركات طاقة شمسية معتمدة:`,
    ``,
  ];

  const offerBlocks = (filledOffers.length > 0 ? filledOffers : lead.offers).map((o, idx) => {
    const title = o.companyName.trim() || `الشركة المعتمدة (${idx + 1})`;
    const price =
      typeof o.totalPriceJod === 'number' && o.totalPriceJod > 0
        ? `${o.totalPriceJod.toLocaleString('en-US')} دينار أردني`
        : 'يُحدد عند المعاينة';
    return [
      `*${idx + 1}) ${title}*`,
      `• السعر الإجمالي: ${price}`,
      o.equipmentSummary.trim() ? `• المعدات المقترحة: ${o.equipmentSummary.trim()}` : null,
      o.warrantySummary.trim() ? `• الكفالات: ${o.warrantySummary.trim()}` : null,
      o.executionDays.trim() ? `• مدة التركيب والتشغيل: ${o.executionDays.trim()}` : null,
      o.notes.trim() ? `• ملاحظات: ${o.notes.trim()}` : null,
    ]
      .filter((x): x is string => Boolean(x))
      .join('\n');
  });

  const footer = [
    ``,
    `مع تحيات الإشراف الهندسي — م. مؤمنة أحمد العليمات`,
    `منصة شمسنا الأردن (engpvjo.com) · ${OWNER_CONTACT_DEFAULTS.whatsappDisplay}`,
  ];

  return [...header, offerBlocks.join('\n\n'), ...footer].join('\n');
}

export function buildClientFallbackQuoteSubmission(params: {
  fullName: string;
  phone: string;
  customerEmail?: string | null;
  preferredChannel: QuotePreferredChannel;
  governorateNameAr: string;
  utilityId: string;
  municipalityAr?: string | null;
  roofType: string;
  notes?: string;
  specs: QuoteSystemSpecsSnapshot;
}): QuoteSubmissionResponse {
  const now = new Date();
  const suffix = String(now.getTime()).slice(-4);
  const referenceCode = `SHM-${now.getFullYear()}-${suffix}`;
  const formattedWhatsappText = formatQuoteRequestMessage({
    referenceCode,
    fullName: params.fullName,
    phone: params.phone,
    customerEmail: params.customerEmail,
    preferredChannel: params.preferredChannel,
    governorateNameAr: params.governorateNameAr,
    utilityId: params.utilityId,
    municipalityAr: params.municipalityAr,
    roofType: params.roofType,
    notes: params.notes,
    specs: params.specs,
  });
  const formattedEmailSubject = `[شمسنا الأردن] طلب 3 عروض أسعار ${referenceCode} - ${params.fullName} (${params.specs.systemSizeKwp} kWp / ${params.governorateNameAr})`;

  return {
    ok: true,
    id: `local-${now.getTime()}`,
    referenceCode,
    createdAt: now.toISOString(),
    delivery: {
      savedInInbox: false,
      autoEmailSent: false,
      autoWhatsappSent: false,
      autoWebhookSent: false,
      preferredChannel: params.preferredChannel,
      directActionRequired: true,
    },
    ownerEmail: OWNER_CONTACT_DEFAULTS.email,
    ownerWhatsappDigits: OWNER_CONTACT_DEFAULTS.whatsappDigits,
    formattedWhatsappText,
    formattedEmailSubject,
    formattedEmailBody: formattedWhatsappText,
  };
}

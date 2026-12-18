export type QuoteRequestStatus = 'new' | 'pricing' | 'offers_sent' | 'closed';

export type QuotePreferredChannel = 'whatsapp' | 'email' | 'phone';

export interface CompanyQuoteOffer {
  companyName: string;
  equipmentSummary: string;
  totalPriceJod: number | null;
  warrantySummary: string;
  executionDays: string;
  notes: string;
}

export interface QuoteSystemSpecsSnapshot {
  systemArchitecture: 'on_grid' | 'hybrid' | 'off_grid';
  sector: string;
  sectorLabelAr: string;
  contractualPhase: '1_phase' | '3_phase';
  billingScheme: string;
  monthlyKwh: number;
  monthlyBillJod: number;
  systemSizeKwp: number;
  panelCount: number;
  panelWattage: number;
  requiredAreaM2: number;
  availableRoofAreaM2: number | null;
  batteryCapacityKwh: number;
  tiltDeg: number;
  azimuthDeg: number;
  shadingLossPct: number;
  estimatedCostMinJod: number;
  estimatedCostMaxJod: number;
  annualSavingsJod: number;
  paybackYears: number | null;
  siteLocation: {
    lat: number;
    lng: number;
    addressAr: string;
    googleMapsUrl: string;
  } | null;
}

export interface QuoteRequestRecord {
  id: string;
  referenceCode: string;
  createdAt: string;
  updatedAt: string;
  status: QuoteRequestStatus;
  sourcePage: 'quote_page' | 'calculator_modal';
  fullName: string;
  phone: string;
  normalizedWhatsappPhone: string;
  customerEmail: string | null;
  preferredChannel: QuotePreferredChannel;
  governorateId: string;
  governorateNameAr: string;
  utilityId: string;
  municipalityAr: string | null;
  roofType: string;
  notes: string;
  specs: QuoteSystemSpecsSnapshot;
  offers: [CompanyQuoteOffer, CompanyQuoteOffer, CompanyQuoteOffer];
  engineerInternalNotes: string;
  offersSentAt: string | null;
}

export interface QuoteChannelStatus {
  inboxReady: boolean;
  ownerNameAr: string;
  ownerEmail: string;
  ownerWhatsappDisplay: string;
  ownerWhatsappDigits: string;
  autoEmailConfigured: boolean;
  autoEmailInvalid?: boolean;
  autoWhatsappCloudConfigured: boolean;
  webhookConfigured: boolean;
}

export interface QuoteSubmissionResponse {
  ok: boolean;
  id: string;
  referenceCode: string;
  createdAt: string;
  delivery: {
    savedInInbox: boolean;
    autoEmailSent: boolean;
    autoWhatsappSent: boolean;
    autoWebhookSent: boolean;
    preferredChannel?: QuotePreferredChannel;
    directActionRequired?: boolean;
  };
  ownerEmail: string;
  ownerWhatsappDigits: string;
  formattedWhatsappText: string;
  formattedEmailSubject: string;
  formattedEmailBody: string;
}

export const EMPTY_THREE_OFFERS = (): [
  CompanyQuoteOffer,
  CompanyQuoteOffer,
  CompanyQuoteOffer,
] => [
  {
    companyName: '',
    equipmentSummary: '',
    totalPriceJod: null,
    warrantySummary: '',
    executionDays: '',
    notes: '',
  },
  {
    companyName: '',
    equipmentSummary: '',
    totalPriceJod: null,
    warrantySummary: '',
    executionDays: '',
    notes: '',
  },
  {
    companyName: '',
    equipmentSummary: '',
    totalPriceJod: null,
    warrantySummary: '',
    executionDays: '',
    notes: '',
  },
];

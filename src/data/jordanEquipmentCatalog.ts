import { SectorType } from './jordanSolarData';
import type { SystemArchitecture } from '../utils/calculatorEngine';

export type EquipmentTier = 'flagship' | 'best_value' | 'economical';
export type SelectionPriority = 'best_value' | 'top_quality' | 'budget';

export interface PvModuleBrandSpec {
  id: string;
  brand: string;
  modelSeries: string;
  originAr: string;
  technologyAr: string;
  cellType: 'N-Type TOPCon' | 'N-Type HPBC / HJT';
  glassTypeAr: string;
  wattageRange: string;
  recommendedWattage: 580 | 610 | 700;
  efficiencyRange: string;
  vocStc: number;
  vmpStc: number;
  betaVocPctPerC: number; // e.g. -0.25% / °C
  betaVmpPctPerC: number; // e.g. -0.34% / °C
  betaPmaxPctPerC: number; // e.g. -0.29% / °C for N-Type TOPCon
  panelLengthM: number;
  panelWidthM: number;
  pricePerWattJod: number;
  productWarrantyYears: number;
  linearWarrantyYears: number;
  annualDegradationPct: number;
  jordanAgentsAr: string;
  qualityScore: number; // 1..10
  modernityScore: number; // 1..10
  costEfficiencyScore: number; // 1..10
  tier: EquipmentTier;
  bestForAr: string;
  standardsAr: string;
}

export interface InverterBrandSpec {
  id: string;
  brand: string;
  modelSeries: string;
  originAr: string;
  supportedArchitectures: SystemArchitecture[];
  phaseSupportAr: string;
  powerRangeKw: string;
  maxDcInputVoltageV: number;
  maxDcInputVoltage1P_V: number;
  mpptMinV_1P: number;
  mpptMaxV_1P: number;
  mpptMinV_3P: number;
  mpptMaxV_3P: number;
  mpptVoltageRangeV: string;
  maxEfficiencyPct: number;
  euroEfficiencyPct: number;
  mpptEfficiencyPct: number;
  mpptTrackersCountAr: string;
  maxMpptCurrentA: string;
  ipRating: string;
  coolingTypeAr: string;
  afciAndSpdAr: string;
  noiseLevelDb: string;
  dcOverloadRatioPct: number;
  operatingTempRangeC: string;
  jordanGridComplianceAr: string;
  hybridTransferMs?: number;
  batteryVoltageModeAr?: string;
  warrantyYears: number;
  jordanAgentsAr: string;
  qualityScore: number;
  modernityScore: number;
  costEfficiencyScore: number;
  priceTierAr: string;
  estimatedPricePerKwJod: number;
  tier: EquipmentTier;
  highlightsAr: string;
  tradeoffAr: string;
}

export interface BatteryBrandSpec {
  id: string;
  brand: string;
  modelSeries: string;
  chemistry: 'LiFePO4' | 'Gel / Tubular Lead-Acid';
  voltageArchitecture: 'LV' | 'HV' | 'LeadAcid';
  voltageClassAr: string;
  nominalBusVoltageV: number;
  moduleCapacitiesKwh: number[];
  dodPct: number;
  roundTripEfficiencyPct: number;
  cycleLife: number;
  warrantyYears: number;
  pricePerKwhJod: number;
  jordanPriceRangeAr: string;
  effectiveCostPerUsableKwhJod: number;
  jordanAgentsAr: string;
  coolingAndBalancingAr: string;
  compatibilityAr: string;
  qualityScore: number;
  modernityScore: number;
  costEfficiencyScore: number;
  tier: EquipmentTier;
  verdictAr: string;
  ipRatingAr?: string;
  officialDatasheetUrl?: string;
}

export interface LvVsHvComparisonRow {
  criterionAr: string;
  lv48vAr: string;
  hvAr: string;
}

export const LV_VS_HV_COMPARISON_ROWS: LvVsHvComparisonRow[] = [
  {
    criterionAr: 'طريقة التوصيل والجهد',
    lv48vAr: 'تُجمع على التوازي (Parallel) لزيادة السعة مع بقاء الجهد 48V / 51.2V',
    hvAr: 'تُجمع على التوالي (Series) لرفع الجهد الإجمالي (150V – 800V)',
  },
  {
    criterionAr: 'كفاءة التحويل (Round-Trip)',
    lv48vAr: '90% – 93% (يحتاج مرحلة DC-DC Boost إلى ~400V ما يزيد الفواقد الحرارية)',
    hvAr: '95% – 97% (قريب من DC Bus للعاكس 350V–450V؛ يرفع الكفاءة 3%–5%)',
  },
  {
    criterionAr: 'التيار وسماكة الكابلات (عند 10 kW)',
    lv48vAr: 'تيار عالٍ جداً (~200A) يتطلب كابلات سميكة 35–50 ملم² وقواطع ضخمة',
    hvAr: 'تيار منخفض (~25A فقط) يسمح بكابلات 4–6 ملم² وتقليل هبوط الجهد',
  },
  {
    criterionAr: 'الأمان الكهربائي والصيانة',
    lv48vAr: 'آمنة تماماً من الصعق (< 60V DC)، لكن تيار القصر (Short Circuit) مرتفع جداً',
    hvAr: 'جهد DC قاتل يتطلب فنيين مؤهلين وعزل وحدة BDU قبل أي صيانة',
  },
  {
    criterionAr: 'الأداء الحراري والتبريد',
    lv48vAr: 'فواقد حرارية I²R أعلى؛ تعمل مراوح العاكس بصوت مسموع عند التحميل العالي',
    hvAr: 'فواقد حرارية أقل بأكثر من 90%؛ تبريد طبيعي صامت (Fanless) مناسب داخل المنزل',
  },
  {
    criterionAr: 'التوسعة وإدارة الخلايا',
    lv48vAr: 'مرنة جداً على التوازي؛ تعطل وحدة واحدة لا يوقف البقية (BMS مستقل)',
    hvAr: 'مقيدة بعدد الوحدات المتسلسلة (2–4 مثلاً) وتعتمد على وحدة BDU / Optimizer',
  },
  {
    criterionAr: 'التوافقية (Ecosystem)',
    lv48vAr: 'بروتوكول مفتوح (Open Protocol): تعمل مع Deye و Victron و GoodWe و Voltronic',
    hvAr: 'نظام مغلق غالباً (Closed): مثل Huawei LUNA مع عاكس Huawei أو SolaX مع SolaX',
  },
  {
    criterionAr: 'التكلفة الاستثمارية في الأردن',
    lv48vAr: 'اقتصادية ومنافسة: 165 – 210 دينار / kWh (أسرع استرداد لرأس المال)',
    hvAr: 'مرتفعة نسبياً: 230 – 310 دينار / kWh (بسبب وحدة التحكم العلوية BMS/BDU)',
  },
];

export const JORDAN_PV_MODULES_CATALOG: PvModuleBrandSpec[] = [
  {
    id: 'jinko_tiger_neo',
    brand: 'Jinko Solar',
    modelSeries: 'Tiger Neo N-Type 72/78HL4',
    originAr: 'صيني — Tier-1 عالمي',
    technologyAr: 'N-Type TOPCon ثنائي الوجه (Bifacial)',
    cellType: 'N-Type TOPCon',
    glassTypeAr: 'زجاج-زجاج (Double Glass) مقاوم لـ PID',
    wattageRange: '580W – 635W',
    recommendedWattage: 580,
    efficiencyRange: '22.5% – 23.0%',
    vocStc: 51.8,
    vmpStc: 43.4,
    betaVocPctPerC: -0.25,
    betaVmpPctPerC: -0.34,
    betaPmaxPctPerC: -0.29,
    panelLengthM: 2.278,
    panelWidthM: 1.134,
    pricePerWattJod: 0.12,
    productWarrantyYears: 12,
    linearWarrantyYears: 30,
    annualDegradationPct: 0.4,
    jordanAgentsAr: 'موزعون معتمدون / Future Sun ووكلاء عمّان',
    qualityScore: 9.6,
    modernityScore: 9.5,
    costEfficiencyScore: 9.2,
    tier: 'best_value',
    bestForAr: 'الأكثر مبيعاً واعتمادية للمنازل والمشاريع التجارية في عمّان وإربد',
    standardsAr: 'IEC 61215 / IEC 61730 · مقاومة رياح 2400Pa',
  },
  {
    id: 'longi_himo_7_9',
    brand: 'LONGi Solar',
    modelSeries: 'Hi-MO 7 / Hi-MO 9',
    originAr: 'صيني — Tier-1 عالمي',
    technologyAr: 'N-Type HPBC / TOPCon الجيل الأحدث',
    cellType: 'N-Type HPBC / HJT',
    glassTypeAr: 'زجاج-زجاج عالي النفاذية',
    wattageRange: '585W – 660W',
    recommendedWattage: 610,
    efficiencyRange: '22.8% – 23.2%',
    vocStc: 52.1,
    vmpStc: 44.1,
    betaVocPctPerC: -0.24,
    betaVmpPctPerC: -0.32,
    betaPmaxPctPerC: -0.28,
    panelLengthM: 2.278,
    panelWidthM: 1.134,
    pricePerWattJod: 0.128,
    productWarrantyYears: 15,
    linearWarrantyYears: 30,
    annualDegradationPct: 0.35,
    jordanAgentsAr: 'وكلاء وموزعون معتمدون في عمّان والزرقاء',
    qualityScore: 9.8,
    modernityScore: 9.9,
    costEfficiencyScore: 8.7,
    tier: 'flagship',
    bestForAr: 'الأسطح محدودة المساحة التي تتطلب أعلى واطية وكفاءة لكل متر مربع',
    standardsAr: 'IEC 61215 / IEC 61730 · معامل حرارة فائق',
  },
  {
    id: 'trina_vertex_n',
    brand: 'Trina Solar',
    modelSeries: 'Vertex N DEG20C / NEG21C',
    originAr: 'صيني — Tier-1 عالمي',
    technologyAr: 'N-Type i-TOPCon ثنائي الوجه',
    cellType: 'N-Type TOPCon',
    glassTypeAr: 'زجاج-زجاج مزدوج (Double Glass)',
    wattageRange: '605W – 720W',
    recommendedWattage: 700,
    efficiencyRange: '22.4% – 23.1%',
    vocStc: 48.6,
    vmpStc: 40.5,
    betaVocPctPerC: -0.24,
    betaVmpPctPerC: -0.33,
    betaPmaxPctPerC: -0.29,
    panelLengthM: 2.384,
    panelWidthM: 1.303,
    pricePerWattJod: 0.114,
    productWarrantyYears: 12,
    linearWarrantyYears: 30,
    annualDegradationPct: 0.4,
    jordanAgentsAr: 'المتحدة للطاقة / الوسام وموزعون معتمدون',
    qualityScore: 9.4,
    modernityScore: 9.4,
    costEfficiencyScore: 9.6,
    tier: 'best_value',
    bestForAr: 'المشاريع التجارية والصناعية والهناجر بفضل القدرة العالية (610–720W) وسعر الواط المنخفض',
    standardsAr: 'IEC 61215 / IEC 61730 · سلسلة الجهد المنخفض لسهولة ربط السلاسل',
  },
  {
    id: 'canadian_topbihiku',
    brand: 'Canadian Solar',
    modelSeries: 'TOPBiHiKu6 / TOPBiHiKu7',
    originAr: 'كندي / تصنيع عالمي Tier-1',
    technologyAr: 'N-Type TOPCon ثنائي الوجه',
    cellType: 'N-Type TOPCon',
    glassTypeAr: 'زجاج-زجاج مقاوم للأملاح والغبار',
    wattageRange: '585W – 700W',
    recommendedWattage: 610,
    efficiencyRange: '22.5% – 22.9%',
    vocStc: 51.6,
    vmpStc: 43.2,
    betaVocPctPerC: -0.25,
    betaVmpPctPerC: -0.34,
    betaPmaxPctPerC: -0.29,
    panelLengthM: 2.278,
    panelWidthM: 1.134,
    pricePerWattJod: 0.122,
    productWarrantyYears: 12,
    linearWarrantyYears: 30,
    annualDegradationPct: 0.4,
    jordanAgentsAr: 'شركة الوسام للطاقة وموزعون معتمدون',
    qualityScore: 9.5,
    modernityScore: 9.3,
    costEfficiencyScore: 9.0,
    tier: 'flagship',
    bestForAr: 'البيئات الحارة والساحلية كالعقبة ومعان والصحراء الشرقية',
    standardsAr: 'IEC 61215 / 61730 + Salt Mist IEC 61701',
  },
  {
    id: 'philadelphia_solar',
    brand: 'Philadelphia Solar',
    modelSeries: 'PS-M144H / Nexus N-Type',
    originAr: 'صناعة أردنية (القسطل / عمّان) — Bloomberg Tier-1',
    technologyAr: 'N-Type TOPCon / Mono PERC ثنائي الوجه',
    cellType: 'N-Type TOPCon',
    glassTypeAr: 'زجاج-زجاج مهيأ لمناخ الأردن والغبار',
    wattageRange: '580W – 610W',
    recommendedWattage: 580,
    efficiencyRange: '22.3% – 22.6%',
    vocStc: 51.4,
    vmpStc: 43.0,
    betaVocPctPerC: -0.25,
    betaVmpPctPerC: -0.34,
    betaPmaxPctPerC: -0.3,
    panelLengthM: 2.278,
    panelWidthM: 1.134,
    pricePerWattJod: 0.118,
    productWarrantyYears: 12,
    linearWarrantyYears: 30,
    annualDegradationPct: 0.4,
    jordanAgentsAr: 'مصنع ووكلاء فيلادلفيا سولار المباشرين — القسطل / عمّان',
    qualityScore: 9.3,
    modernityScore: 9.0,
    costEfficiencyScore: 9.4,
    tier: 'economical',
    bestForAr: 'ضمان محلي مباشر داخل المملكة ودعم المشاريع المنزلية والتجارية والعطاءات الحكومية',
    standardsAr: 'IEC 61215 / IEC 61730 · معتمد لدى JEPCO/IDECO/EDCO',
  },
];

export const JORDAN_INVERTERS_CATALOG: InverterBrandSpec[] = [
  {
    id: 'huawei_fusionsolar',
    brand: 'Huawei FusionSolar',
    modelSeries: 'SUN2000-L1 (1P) / M1-M5-MB0 (3P)',
    originAr: 'صيني — الفئة القيادية الذكية',
    supportedArchitectures: ['on_grid', 'hybrid'],
    phaseSupportAr: '1 فاز (3–6 kW) و 3 فاز (5–115 kW)',
    powerRangeKw: '3 – 115 kW',
    maxDcInputVoltageV: 1100,
    maxDcInputVoltage1P_V: 600,
    mpptMinV_1P: 90,
    mpptMaxV_1P: 560,
    mpptMinV_3P: 140,
    mpptMaxV_3P: 980,
    mpptVoltageRangeV: '140 – 980 V (3P) / 90 – 560 V (1P)',
    maxEfficiencyPct: 98.6,
    euroEfficiencyPct: 98.2,
    mpptEfficiencyPct: 99.9,
    mpptTrackersCountAr: '2 MPPT (1P / 3P حتى 25kW) · 4–10 MPPT (تجاري)',
    maxMpptCurrentA: '13.5A (M1) / 30A (M2/M5/MB0 للألواح >600W)',
    ipRating: 'IP66',
    coolingTypeAr: 'تبريد طبيعي صامت Fanless (حتى 10kW) / ذكي (>12kW)',
    afciAndSpdAr: 'حماية ذكية من القوس الكهربائي AI-AFCI + SPD Type II (DC/AC)',
    noiseLevelDb: '< 29 dB (صامت منزلي)',
    dcOverloadRatioPct: 150,
    operatingTempRangeC: '-25°C إلى +60°C (ثبات حتى 45°C)',
    jordanGridComplianceAr: 'معتمد JEPCO / IDECO / EDCO · SmartLogger Zero-Export',
    hybridTransferMs: 10,
    batteryVoltageModeAr: 'جهد عالي HV حصري مع LUNA2000-S0/S1 (لا يدعم 48V)',
    warrantyYears: 10,
    jordanAgentsAr: 'Future Sun / الحجاوي للأنظمة الهندسية',
    qualityScore: 9.8,
    modernityScore: 9.9,
    costEfficiencyScore: 8.6,
    priceTierAr: 'مرتفع (فئة قيادية)',
    estimatedPricePerKwJod: 125,
    tier: 'flagship',
    highlightsAr:
      'أعلى ضمان قياسي (10 سنوات)، كشف قوس كهربائي بالذكاء الاصطناعي AFCI، دعم Optimizers للأسطح المظللة، وحماية IP66 ضد الغبار.',
    tradeoffAr:
      'سعر أعلى وتوافق مغلق للبطاريات (LUNA2000 فقط)؛ موديل M1 محدود بـ 13.5A مقارنة بألواح 700W التي تتطلب سلسلة M5/MB0 (30A).',
  },
  {
    id: 'sungrow_sg_sh',
    brand: 'Sungrow',
    modelSeries: 'SG-RS (1P) / SG-RT & CX (3P) / SH-RT Hybrid',
    originAr: 'صيني — الفئة الصناعية العالمية',
    supportedArchitectures: ['on_grid', 'hybrid'],
    phaseSupportAr: '1 فاز (3–6 kW) و 3 فاز (5–110 kW)',
    powerRangeKw: '5 – 110 kW',
    maxDcInputVoltageV: 1100,
    maxDcInputVoltage1P_V: 600,
    mpptMinV_1P: 90,
    mpptMaxV_1P: 560,
    mpptMinV_3P: 180,
    mpptMaxV_3P: 1000,
    mpptVoltageRangeV: '180 – 1000 V (3P) / 90 – 560 V (1P)',
    maxEfficiencyPct: 98.6,
    euroEfficiencyPct: 98.1,
    mpptEfficiencyPct: 99.9,
    mpptTrackersCountAr: '2–3 MPPT (سكني) · 5–9 MPPT (تجاري وصناعي)',
    maxMpptCurrentA: '16A – 32A لكل MPPT (جاهز لألواح 600–720W ثنائية الوجه)',
    ipRating: 'IP66 + مقاومة تآكل C5',
    coolingTypeAr: 'تبريد طبيعي (حتى 10kW) / مراوح ذكية مقاومة للغبار (>12kW)',
    afciAndSpdAr: 'AFCI 2.0 مدمج + SPD Type II (DC & AC) + عزل PID مدمج',
    noiseLevelDb: '< 35 dB (حتى 10kW)',
    dcOverloadRatioPct: 150,
    operatingTempRangeC: '-25°C إلى +60°C (تحمل عالٍ لحرارة الصحراء)',
    jordanGridComplianceAr: 'معتمد JEPCO / IDECO / EDCO · iSolarCloud + Zero-Export',
    hybridTransferMs: 10,
    batteryVoltageModeAr: 'جهد عالي HV (Sungrow SBR / BYD HVS/HVM)',
    warrantyYears: 5,
    jordanAgentsAr: 'موزعون معتمدون في عمّان والمشاريع التجارية',
    qualityScore: 9.5,
    modernityScore: 9.4,
    costEfficiencyScore: 9.3,
    priceTierAr: 'متوسط – فوق المتوسط',
    estimatedPricePerKwJod: 102,
    tier: 'best_value',
    highlightsAr:
      'قيمة ممتازة لمحطات المصانع والمنشآت التجارية، تيار MPPT مرتفع (16A–32A) مثالي لألواح Trina/Jinko >600W، وحماية تآكل C5 للعقبة.',
    tradeoffAr:
      'الضمان الافتراضي 5 سنوات (قابل للتمديد بتكلفة إضافية)، ونسخ الهجين SH-RT تدعم بطاريات HV فقط ولا تقبل 48V.',
  },
  {
    id: 'goodwe_solis',
    brand: 'GoodWe',
    modelSeries: 'DNS G3 (1P) / SDT G2 (3P) / ET Plus+ (Hybrid)',
    originAr: 'صيني — الفئة العملية الذكية (الأفضل قيمة On-Grid)',
    supportedArchitectures: ['on_grid', 'hybrid'],
    phaseSupportAr: '1 فاز (3–6 kW) و 3 فاز (5–60 kW)',
    powerRangeKw: '3 – 60 kW',
    maxDcInputVoltageV: 1100,
    maxDcInputVoltage1P_V: 600,
    mpptMinV_1P: 80,
    mpptMaxV_1P: 550,
    mpptMinV_3P: 180,
    mpptMaxV_3P: 850,
    mpptVoltageRangeV: '180 – 850 V (3P) / 80 – 550 V (1P)',
    maxEfficiencyPct: 98.3,
    euroEfficiencyPct: 97.9,
    mpptEfficiencyPct: 99.9,
    mpptTrackersCountAr: '2–3 MPPT (جهد إقلاع مبكر جداً 80–160V)',
    maxMpptCurrentA: '16A لكل سلسلة (متوافق مع ألواح 580–650W N-Type)',
    ipRating: 'IP66 (فئة G3 و ET Plus+)',
    coolingTypeAr: 'تبريد طبيعي هادئ بدون مراوح (≤ 15kW) / ذكي (>20kW)',
    afciAndSpdAr: 'SPD Type II مدمج + خيار AFCI + نقل UPS احترافي (<10ms)',
    noiseLevelDb: '< 30 dB (صامت للغاية)',
    dcOverloadRatioPct: 150,
    operatingTempRangeC: '-25°C إلى +60°C',
    jordanGridComplianceAr: 'معتمد JEPCO / IDECO / EDCO · بوابة SEMS سحابية',
    hybridTransferMs: 10,
    batteryVoltageModeAr: 'جهد عالي HV في ET (180–600V) و 48V في سلسلة ES G2 (1P)',
    warrantyYears: 5,
    jordanAgentsAr: 'موزعون معتمدون في عمّان وإربد والزرقاء',
    qualityScore: 9.2,
    modernityScore: 9.3,
    costEfficiencyScore: 9.6,
    priceTierAr: 'اقتصادي – متوازن',
    estimatedPricePerKwJod: 88,
    tier: 'best_value',
    highlightsAr:
      'جهد بدء تشغيل منخفض جداً (Start-up 80V) يطيل ساعات التوليد فجراً وغروباً، ضجيج <30dB، وسعر منافس مع دعم بطاريات BYD و Lynx.',
    tradeoffAr:
      'تحمل عدم اتزان الفازات وتطبيق المراقبة SEMS أبسط من Huawei، والضمان الأساسي 5 سنوات.',
  },
  {
    id: 'sma_sunny',
    brand: 'SMA Solar Technology',
    modelSeries: 'Sunny Boy / Sunny Tripower / Smart Energy',
    originAr: 'ألماني — المعيار الصناعي الأوروبي',
    supportedArchitectures: ['on_grid', 'hybrid'],
    phaseSupportAr: '1 فاز (3–6 kW) و 3 فاز (8–110 kW)',
    powerRangeKw: '3 – 110 kW',
    maxDcInputVoltageV: 1000,
    maxDcInputVoltage1P_V: 600,
    mpptMinV_1P: 110,
    mpptMaxV_1P: 550,
    mpptMinV_3P: 125,
    mpptMaxV_3P: 850,
    mpptVoltageRangeV: '125 – 850 V (3P) / 110 – 550 V (1P)',
    maxEfficiencyPct: 98.4,
    euroEfficiencyPct: 98.0,
    mpptEfficiencyPct: 99.9,
    mpptTrackersCountAr: '2–3 MPPT مع خوارزمية ShadeFix مدمجة بدون Optimizers',
    maxMpptCurrentA: '12.5A – 30A (Tripower X/Smart Energy يدعم الألواح الحديثة)',
    ipRating: 'IP65',
    coolingTypeAr: 'OptiCool تبريد هندسي ألماني معمر للبيئات الصحراوية',
    afciAndSpdAr: 'SMA ArcFix + ShadeFix المدمج لمعالجة الظلال + DC/AC Surge',
    noiseLevelDb: '30 – 44 dB',
    dcOverloadRatioPct: 150,
    operatingTempRangeC: '-25°C إلى +60°C (عمر تصميمي > 18 سنة)',
    jordanGridComplianceAr: 'المعيار المعتمد في عطاءات الحكومة والمصانع الكبرى بالأردن',
    hybridTransferMs: 10,
    batteryVoltageModeAr: 'جهد عالي HV (متكامل رسمياً مع BYD Battery-Box HVS/HVM)',
    warrantyYears: 5,
    jordanAgentsAr: 'البتراء للتجارة / الأردنية للطاقة',
    qualityScore: 9.9,
    modernityScore: 9.2,
    costEfficiencyScore: 7.8,
    priceTierAr: 'مرتفع (فئة أوروبية)',
    estimatedPricePerKwJod: 155,
    tier: 'flagship',
    highlightsAr:
      'أعلى موثوقية هندسية في الأجواء الصحراوية الحارة (معان والعقبة)، ميزة ShadeFix للتعامل مع تظليل الخزانات دون الحاجة لـ Optimizers.',
    tradeoffAr:
      'أعلى تكلفة سعرية للكيلوواط في السوق الأردني، وبعض الموديلات الكلاسيكية حدها الأقصى 1000V DC وتيارها أقل من الموديلات الصينية الحديثة.',
  },
  {
    id: 'deye_hybrid',
    brand: 'Deye Hybrid',
    modelSeries: 'SUN-SG04LP3 (3P LV) / SG05LP1 (1P)',
    originAr: 'صيني — رائد الأنظمة الهجينة و Off-Grid في الأردن',
    supportedArchitectures: ['on_grid', 'hybrid', 'off_grid'],
    phaseSupportAr: '1 فاز (3.6–8 kW) و 3 فاز (5–50 kW)',
    powerRangeKw: '3.6 – 50 kW',
    maxDcInputVoltageV: 800,
    maxDcInputVoltage1P_V: 500,
    mpptMinV_1P: 150,
    mpptMaxV_1P: 425,
    mpptMinV_3P: 200,
    mpptMaxV_3P: 650,
    mpptVoltageRangeV: '200 – 650 V (3P LV) / 150 – 425 V (1P)',
    maxEfficiencyPct: 97.6,
    euroEfficiencyPct: 97.0,
    mpptEfficiencyPct: 99.9,
    mpptTrackersCountAr: '2 MPPT (3 سلاسل حتى 12kW · يدعم توزيع غير متماثل 100%)',
    maxMpptCurrentA: '26A + 13A (يستوعب سلسلتي ألواح 600W على نفس الـ MPPT)',
    ipRating: 'IP65',
    coolingTypeAr: 'مراوح تبريد ذكية (ضرورية عند الشحن/التفريغ العالي 48V)',
    afciAndSpdAr: 'SPD Type II + عزل 48V آمن + مدخل مولد/Smart Load مدمج',
    noiseLevelDb: '< 45 dB',
    dcOverloadRatioPct: 130,
    operatingTempRangeC: '-40°C إلى +60°C (خفض قدرة > 45°C)',
    jordanGridComplianceAr: 'شائع جداً لبطاريات 48V وتوصيل Off-Grid / Hybrid مع Zero-Export',
    hybridTransferMs: 4,
    batteryVoltageModeAr: '48V/51.2V جهد منخفض مفتوح البروتوكول (أرخص بطاريات بالأردن)',
    warrantyYears: 5,
    jordanAgentsAr: 'Trust Energy وموزعون معتمدون في جميع المحافظات',
    qualityScore: 9.3,
    modernityScore: 9.6,
    costEfficiencyScore: 9.7,
    priceTierAr: 'متوسط – اقتصادي (الأفضل للهجين)',
    estimatedPricePerKwJod: 112,
    tier: 'best_value',
    highlightsAr:
      'أسرع تحويل UPS (<4ms)، مخرج خاص غير متماثل 100% للـ 3 فاز، مدخل مولد ديزل/حمل ذكي مدمج، وتوافق مفتوح مع بطاريات 48V LiFePO4 الاقتصادية.',
    tradeoffAr:
      'جهد DC الأقصى في نسخ 48V محدود (500V لـ 1P و 800V لـ 3P) ما يفرض سلاسل أقصر، وكفاءته ~1% أقل من عواكس On-Grid الصافية مع صوت مراوح مسموع.',
  },
  {
    id: 'growatt_solis',
    brand: 'Growatt / Solis',
    modelSeries: 'Growatt MID-MOD / Solis S6-GR3P (On-Grid)',
    originAr: 'صيني — الفئة الاقتصادية واسعة الانتشار',
    supportedArchitectures: ['on_grid', 'hybrid'],
    phaseSupportAr: '1 فاز (3–6 kW) و 3 فاز (5–50 kW)',
    powerRangeKw: '3 – 50 kW',
    maxDcInputVoltageV: 1100,
    maxDcInputVoltage1P_V: 600,
    mpptMinV_1P: 90,
    mpptMaxV_1P: 550,
    mpptMinV_3P: 160,
    mpptMaxV_3P: 950,
    mpptVoltageRangeV: '160 – 950 V (3P) / 90 – 550 V (1P)',
    maxEfficiencyPct: 98.4,
    euroEfficiencyPct: 97.7,
    mpptEfficiencyPct: 99.5,
    mpptTrackersCountAr: '2 MPPT (سكني) · 3–4 MPPT (تجاري)',
    maxMpptCurrentA: '16A – 20A لكل سلسلة (مناسب لألواح الجيل الحديث)',
    ipRating: 'IP66',
    coolingTypeAr: 'تبريد طبيعي (حتى 15kW) / مراوح ذكية (>20kW)',
    afciAndSpdAr: 'SPD Type II + خيار AFCI حسب الفئة',
    noiseLevelDb: '< 32 dB',
    dcOverloadRatioPct: 140,
    operatingTempRangeC: '-25°C إلى +60°C',
    jordanGridComplianceAr: 'معتمد JEPCO / IDECO / EDCO · توفر قطع غيار واسع',
    hybridTransferMs: 10,
    batteryVoltageModeAr: '48V / HV في نسخ SPH و S6 Hybrid',
    warrantyYears: 5,
    jordanAgentsAr: 'موزعون معتمدون وشركات التركيب المرخصة في المملكة',
    qualityScore: 8.9,
    modernityScore: 9.0,
    costEfficiencyScore: 9.6,
    priceTierAr: 'اقتصادي',
    estimatedPricePerKwJod: 82,
    tier: 'economical',
    highlightsAr:
      'أقل تكلفة أولية للكيلوواط مع كفاءة قصوى عالية 98.4% وتوفر سريع لقطع الغيار والصيانة لدى معظم المقاولين في الأردن.',
    tradeoffAr:
      'ميزات البرمجة المتقدمة ومنصة المراقبة أقل تفصيلاً من Huawei و Sungrow، وضمان 5 سنوات افتراضي.',
  },
];

export const JORDAN_BATTERIES_CATALOG: BatteryBrandSpec[] = [
  {
    id: 'deye_lifepo4',
    brand: 'Deye LiFePO4 (LV)',
    modelSeries: 'SE-G5.1 Pro / RW-M6.1 (51.2V)',
    chemistry: 'LiFePO4',
    voltageArchitecture: 'LV',
    voltageClassAr: 'جهد منخفض LV (51.2V)',
    nominalBusVoltageV: 51.2,
    moduleCapacitiesKwh: [5.12, 10.24, 15.36, 20.48],
    dodPct: 90,
    roundTripEfficiencyPct: 92,
    cycleLife: 6000,
    warrantyYears: 10,
    pricePerKwhJod: 180,
    jordanPriceRangeAr: '170 – 195 د.أ / kWh',
    effectiveCostPerUsableKwhJod: 200,
    jordanAgentsAr: 'Trust Energy وموزعو الأنظمة الهجينة في الأردن',
    coolingAndBalancingAr: 'BMS مستقل لكل وحدة + تفريغ يصل إلى 1C وتبريد مروحي ذكي',
    compatibilityAr: 'تكامل تام مع عواكس Deye الهجينة (1 فاز و 3 فاز) وبروتوكول CAN/RS485',
    qualityScore: 9.4,
    modernityScore: 9.5,
    costEfficiencyScore: 9.7,
    tier: 'best_value',
    verdictAr: 'التوليفة المثالية والأفضل قيمةً للمنازل في الأردن (5–12 kW) مع عاكس Deye وضمان 10 سنوات',
    ipRatingAr: 'IP20 (جداري / أرضي / Rack 19")',
    officialDatasheetUrl: 'https://www.deyeess.com/product-item/se-g5-1-pro-b/',
  },
  {
    id: 'pylontech_us5000',
    brand: 'Pylontech (LV)',
    modelSeries: 'US5000 / UP5000 (48V)',
    chemistry: 'LiFePO4',
    voltageArchitecture: 'LV',
    voltageClassAr: 'جهد منخفض LV (48V معياري)',
    nominalBusVoltageV: 48,
    moduleCapacitiesKwh: [4.8, 9.6, 14.4, 19.2],
    dodPct: 95,
    roundTripEfficiencyPct: 93,
    cycleLife: 8000,
    warrantyYears: 10,
    pricePerKwhJod: 200,
    jordanPriceRangeAr: '190 – 210 د.أ / kWh',
    effectiveCostPerUsableKwhJod: 211,
    jordanAgentsAr: 'وكلاء أنظمة التخزين والـ Off-Grid في عمّان',
    coolingAndBalancingAr: 'موازنة خلايا داخلية، وتدعم التوسعة حتى 16 وحدة على التوازي دون توقف',
    compatibilityAr: 'بروتوكول مفتوح متوافق مع Deye و Victron و GoodWe و Voltronic',
    qualityScore: 9.6,
    modernityScore: 9.4,
    costEfficiencyScore: 9.1,
    tier: 'flagship',
    verdictAr: 'المعيار الأكثر موثوقية وتوافقاً في فئة LV 48V وتمنح مرونة عالية للتوسعة المستقبلية',
    ipRatingAr: 'IP20 (تركيب داخلي / Rack)',
    officialDatasheetUrl: 'https://en.pylontech.com.cn/products/us5000',
  },
  {
    id: 'felicity_lifepo4',
    brand: 'Felicity Solar (LV)',
    modelSeries: 'LPBF48100 / LUX-E (48V)',
    chemistry: 'LiFePO4',
    voltageArchitecture: 'LV',
    voltageClassAr: 'جهد منخفض LV (51.2V)',
    nominalBusVoltageV: 51.2,
    moduleCapacitiesKwh: [5, 10, 15],
    dodPct: 90,
    roundTripEfficiencyPct: 91,
    cycleLife: 6000,
    warrantyYears: 7,
    pricePerKwhJod: 168,
    jordanPriceRangeAr: '165 – 180 د.أ / kWh',
    effectiveCostPerUsableKwhJod: 187,
    jordanAgentsAr: 'موزعو معدات الطاقة الشمسية في عمّان والزرقاء وإربد',
    coolingAndBalancingAr: 'وحدة مدمجة 5/10/15 kWh بسعر اقتصادي مع BMS داخلي',
    compatibilityAr: 'بروتوكول مفتوح يعمل مع Deye و Voltronic ومعظم عواكس 48V',
    qualityScore: 8.7,
    modernityScore: 8.9,
    costEfficiencyScore: 9.8,
    tier: 'economical',
    verdictAr: 'الخيار الاقتصادي الأكثر انتشاراً في الأردن للميزانيات المحدودة وأنظمة المزارع Off-Grid',
  },
  {
    id: 'huawei_luna2000',
    brand: 'Huawei LUNA2000 (HV)',
    modelSeries: 'LUNA2000-5/10/15-S0 & S1 (350–450V)',
    chemistry: 'LiFePO4',
    voltageArchitecture: 'HV',
    voltageClassAr: 'جهد عالي HV (350–450V)',
    nominalBusVoltageV: 400,
    moduleCapacitiesKwh: [5, 10, 15, 30],
    dodPct: 95,
    roundTripEfficiencyPct: 96,
    cycleLife: 6500,
    warrantyYears: 10,
    pricePerKwhJod: 265,
    jordanPriceRangeAr: '250 – 310 د.أ / kWh',
    effectiveCostPerUsableKwhJod: 279,
    jordanAgentsAr: 'Future Sun / الحجاوي للأنظمة الهندسية',
    coolingAndBalancingAr: 'مُحسّن طاقة (Energy Optimizer) لكل وحدة يسمح بخلط وحدات جديدة مع قديمة + تبريد صامت Fanless',
    compatibilityAr: 'نظام مغلق حصرياً مع عواكس Huawei SUN2000',
    qualityScore: 9.9,
    modernityScore: 9.9,
    costEfficiencyScore: 8.1,
    tier: 'flagship',
    verdictAr: 'الأعلى انتشاراً وجودة في فئة الجهد العالي بالأردن؛ مثالية للفلل والممرات الداخلية التي تتطلب هدوءاً تاماً',
    ipRatingAr: 'IP66 (خارجي وداخلي)',
    officialDatasheetUrl:
      'https://solar.huawei.com/dam/asset/view/cc3f55c9603845749334087ea716cc23.pdf',
  },
  {
    id: 'solax_triple_power',
    brand: 'SolaX Triple Power (HV)',
    modelSeries: 'T-BAT H5.8 (115–460V)',
    chemistry: 'LiFePO4',
    voltageArchitecture: 'HV',
    voltageClassAr: 'جهد عالي HV (115–460V)',
    nominalBusVoltageV: 350,
    moduleCapacitiesKwh: [5.8, 11.6, 17.4, 23.2],
    dodPct: 90,
    roundTripEfficiencyPct: 95,
    cycleLife: 6000,
    warrantyYears: 10,
    pricePerKwhJod: 240,
    jordanPriceRangeAr: '230 – 270 د.أ / kWh',
    effectiveCostPerUsableKwhJod: 267,
    jordanAgentsAr: 'Trust Energy — الوكيل المعتمد في الأردن',
    coolingAndBalancingAr: 'موازنة نشطة عبر وحدة BDU مع تبريد طبيعي هادئ وحماية IP65',
    compatibilityAr: 'تعمل حصرياً مع عواكس SolaX X1/X3 Hybrid للمشاريع السكنية والتجارية',
    qualityScore: 9.5,
    modernityScore: 9.5,
    costEfficiencyScore: 8.5,
    tier: 'best_value',
    verdictAr: 'نظام عالي الجهد متين ومعتمد في المشاريع السكنية والتجارية بالأردن مع دعم محلي من Trust Energy',
    ipRatingAr: 'IP65',
  },
  {
    id: 'byd_battery_box_hv',
    brand: 'BYD Battery-Box (HV)',
    modelSeries: 'Premium HVS / HVM (200–512V)',
    chemistry: 'LiFePO4',
    voltageArchitecture: 'HV',
    voltageClassAr: 'جهد عالي HV (200–512V)',
    nominalBusVoltageV: 380,
    moduleCapacitiesKwh: [5.1, 10.2, 16.6, 22.1],
    dodPct: 100,
    roundTripEfficiencyPct: 96,
    cycleLife: 6000,
    warrantyYears: 10,
    pricePerKwhJod: 255,
    jordanPriceRangeAr: '240 – 295 د.أ / kWh',
    effectiveCostPerUsableKwhJod: 268,
    jordanAgentsAr: 'موزعو الأنظمة الصناعية والتجارية (SMA / Fronius / GoodWe HV)',
    coolingAndBalancingAr: 'تصميم برج معياري بدون أسلاك داخلية وكفاءة شحن/تفريغ قصوى (>96%)',
    compatibilityAr: 'متوافقة مع عواكس SMA و GoodWe HV و Fronius و Kostal في المشاريع الكبيرة (15+ kW)',
    qualityScore: 9.7,
    modernityScore: 9.6,
    costEfficiencyScore: 8.3,
    tier: 'flagship',
    verdictAr: 'من أقوى بطاريات الجهد العالي عالمياً للمشاريع التجارية والشركات المرتبطة بعواكس SMA أو GoodWe HV',
    ipRatingAr: 'IP55 (خارجي محمي أو داخلي)',
    officialDatasheetUrl:
      'https://bydbatterybox.com/uploads/downloads/241212_Datasheet_Battery-Box%20HVS_V1.4_EN-675a34b4e7bfb.pdf',
  },
  {
    id: 'gel_tubular_lead_acid',
    brand: 'Gel / Tubular Lead-Acid',
    modelSeries: 'Trojan / Hoppecke / OpzV (تقليدية)',
    chemistry: 'Gel / Tubular Lead-Acid',
    voltageArchitecture: 'LeadAcid',
    voltageClassAr: '12V / 2V متصلة على التوالي (48V Bank)',
    nominalBusVoltageV: 48,
    moduleCapacitiesKwh: [4.8, 9.6, 14.4],
    dodPct: 50,
    roundTripEfficiencyPct: 80,
    cycleLife: 1200,
    warrantyYears: 2,
    pricePerKwhJod: 115,
    jordanPriceRangeAr: '110 – 130 د.أ / kWh',
    effectiveCostPerUsableKwhJod: 230,
    jordanAgentsAr: 'متوفرة لدى تجار البطاريات التقليدية',
    coolingAndBalancingAr: 'حساسة للحرارة العالية وتفقد السعة سريعاً عند التفريغ العميق',
    compatibilityAr: 'عواكس 48V التقليدية فقط (لا تناسب المنظومات الهجينة الذكية)',
    qualityScore: 6.0,
    modernityScore: 4.5,
    costEfficiencyScore: 5.5,
    tier: 'economical',
    verdictAr:
      'غير موصى بها للمنازل الحديثة: تفريغها الفعلي 50% فقط وعمرها 2–4 سنوات فتكون تكلفتها الفعلية أعلى من LiFePO4',
  },
];

export function recommendEquipmentBundle(params: {
  sector: SectorType;
  architecture: SystemArchitecture;
  systemSizeKwp: number;
  priority: SelectionPriority;
  isCoastalMarine?: boolean;
}): {
  pvModule: PvModuleBrandSpec;
  inverter: InverterBrandSpec;
  battery: BatteryBrandSpec | null;
  rationaleAr: string;
} {
  const { sector, architecture, systemSizeKwp, priority, isCoastalMarine } = params;

  // 1. PV Module Selection
  let pvModule = JORDAN_PV_MODULES_CATALOG[0]; // Jinko default
  if (priority === 'top_quality') {
    pvModule = isCoastalMarine
      ? JORDAN_PV_MODULES_CATALOG.find((p) => p.id === 'canadian_topbihiku')!
      : JORDAN_PV_MODULES_CATALOG.find((p) => p.id === 'longi_himo_7_9')!;
  } else if (priority === 'budget') {
    pvModule =
      sector === 'industrial' || systemSizeKwp >= 15
        ? JORDAN_PV_MODULES_CATALOG.find((p) => p.id === 'trina_vertex_n')!
        : JORDAN_PV_MODULES_CATALOG.find((p) => p.id === 'philadelphia_solar')!;
  } else {
    // best_value
    pvModule =
      sector === 'commercial' || sector === 'industrial' || systemSizeKwp >= 15
        ? JORDAN_PV_MODULES_CATALOG.find((p) => p.id === 'trina_vertex_n')!
        : JORDAN_PV_MODULES_CATALOG.find((p) => p.id === 'jinko_tiger_neo')!;
  }

  // 2. Inverter Selection
  const compatibleInverters = JORDAN_INVERTERS_CATALOG.filter((inv) =>
    inv.supportedArchitectures.includes(architecture)
  );

  let inverter = compatibleInverters[0];
  if (architecture === 'off_grid') {
    inverter = JORDAN_INVERTERS_CATALOG.find((i) => i.id === 'deye_hybrid')!;
  } else if (architecture === 'hybrid') {
    if (priority === 'top_quality') {
      inverter = JORDAN_INVERTERS_CATALOG.find((i) => i.id === 'huawei_fusionsolar')!;
    } else {
      inverter = JORDAN_INVERTERS_CATALOG.find((i) => i.id === 'deye_hybrid')!;
    }
  } else {
    // on_grid
    if (priority === 'top_quality') {
      inverter =
        sector === 'industrial'
          ? JORDAN_INVERTERS_CATALOG.find((i) => i.id === 'sma_sunny')!
          : JORDAN_INVERTERS_CATALOG.find((i) => i.id === 'huawei_fusionsolar')!;
    } else if (priority === 'budget') {
      inverter = JORDAN_INVERTERS_CATALOG.find((i) => i.id === 'goodwe_solis')!;
    } else {
      inverter =
        systemSizeKwp >= 12 || sector === 'commercial' || sector === 'industrial'
          ? JORDAN_INVERTERS_CATALOG.find((i) => i.id === 'sungrow_sg_sh')!
          : JORDAN_INVERTERS_CATALOG.find((i) => i.id === 'huawei_fusionsolar')!;
    }
  }

  // 3. Battery Selection (for Hybrid or Off-Grid) — LV (48V) for 5-12 kW value, HV for Huawei / >=15 kW C&I
  let battery: BatteryBrandSpec | null = null;
  if (architecture === 'hybrid' || architecture === 'off_grid') {
    if (inverter.id === 'huawei_fusionsolar') {
      battery = JORDAN_BATTERIES_CATALOG.find((b) => b.id === 'huawei_luna2000')!;
    } else if (inverter.id === 'sma_sunny') {
      battery = JORDAN_BATTERIES_CATALOG.find((b) => b.id === 'byd_battery_box_hv')!;
    } else if (
      (sector === 'commercial' || sector === 'industrial' || systemSizeKwp >= 15) &&
      priority !== 'budget'
    ) {
      battery = JORDAN_BATTERIES_CATALOG.find((b) => b.id === 'solax_triple_power')!;
    } else if (priority === 'top_quality') {
      battery = JORDAN_BATTERIES_CATALOG.find((b) => b.id === 'pylontech_us5000')!;
    } else if (priority === 'budget') {
      battery = JORDAN_BATTERIES_CATALOG.find((b) => b.id === 'felicity_lifepo4')!;
    } else {
      battery = JORDAN_BATTERIES_CATALOG.find((b) => b.id === 'deye_lifepo4')!;
    }
  }

  const archLabel =
    architecture === 'off_grid'
      ? 'المستقل تماماً عن الشبكة (Off-Grid)'
      : architecture === 'hybrid'
        ? 'الهجين مع التخزين (Hybrid)'
        : 'المتصل بالشبكة (On-Grid)';

  const rationaleAr = `تم اختيار ألواح ${pvModule.brand} (${pvModule.recommendedWattage}W ${pvModule.cellType}) مع عاكس ${inverter.brand}${
    battery ? ` وبطارية ${battery.brand} (${battery.chemistry})` : ''
  } لأنها تحقق أفضل توافق هندسي واقتصادي لنظام ${archLabel} بقدرة ${systemSizeKwp} kWp في ظروف الأردن${
    isCoastalMarine ? ' الساحلية (العقبة)' : ''
  }.`;

  return {
    pvModule,
    inverter,
    battery,
    rationaleAr,
  };
}

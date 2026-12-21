import { RoofStructureType } from './jordanSolarData';
import type { SystemArchitecture } from '../utils/calculatorEngine';

export type BosCategoryId =
  | 'mounting_racking'
  | 'storage_charge'
  | 'cables_connectors'
  | 'protection_distribution'
  | 'earthing_grounding'
  | 'metering_monitoring';

export type BosRequirementLevel = 'mandatory' | 'conditional' | 'not_required';

export type QualityTierId = 'tier1_premium' | 'mid_high_value' | 'economic';

export interface JordanMarketSummaryRow {
  componentAr: string;
  brandsAr: string;
  qualityTierAr: string;
  standardsAr: string;
  notesAr: string;
}

export interface JordanMarketProductSpec {
  id: string;
  sheetCategoryId:
    | 'mounting'
    | 'batteries'
    | 'cables_mc4'
    | 'protection_earthing';
  sheetCategoryLabelAr: string;
  brandOrTypeAr: string;
  originAr: string;
  qualityTier: QualityTierId;
  qualityTierLabelAr: string;
  datasheetSpecsAr: string;
  jordanAvailabilityAndUseAr: string;
}

export interface BatteryOfficialDatasheetSpec {
  id: string;
  brand: string;
  model: string;
  tierJordanMarketAr: string;
  qualityTier: QualityTierId;
  voltageArchitecture: 'LV' | 'HV';
  chemistryAr: string;
  nominalVoltageAr: string;
  nominalEnergyAr: string;
  usableEnergyAr: string;
  dodPercentAr: string;
  chargeDischargeRateAr: string;
  cycleLifeAr: string;
  ipRatingAndInstallAr: string;
  operatingTempAr: string;
  dimensionsMmAr: string;
  weightKgAr: string;
  communicationAr: string;
  compatibleInvertersAr: string;
  certificationsAr: string;
  officialDatasheetUrl: string;
}

export interface BosDynamicContext {
  architecture: SystemArchitecture;
  systemSizeKwp: number;
  panelCount: number;
  inverterCapacityKw: number;
  batteryKwh: number;
  isThreePhase: boolean;
  roofType: RoofStructureType;
  isCoastalMarine: boolean;
  utilityShortName: string;
}

export interface BosComponentEntry {
  id: string;
  categoryId: BosCategoryId;
  titleAr: string;
  englishName: string;
  roleSummaryAr: string;
  jordanMarketTypesAr: string[];
  datasheetChecksAr: string[];
  architectureNeed: Record<
    SystemArchitecture,
    {
      level: BosRequirementLevel;
      levelLabelAr: string;
      noteAr: string;
    }
  >;
  getSizedSpecAr: (ctx: BosDynamicContext) => {
    recommendedSpecAr: string;
    estimatedQtyAr: string;
    sizingRuleAr: string;
  };
}

export interface BosCategoryMeta {
  id: BosCategoryId;
  orderLabel: string;
  titleAr: string;
  subtitleAr: string;
}

export const BOS_CATEGORIES: BosCategoryMeta[] = [
  {
    id: 'mounting_racking',
    orderLabel: '01',
    titleAr: 'الهياكل المعدنية وأدوات التثبيت (Mounting & Racking)',
    subtitleAr: 'مقاطع C-Section G90 والحديد المجلفن على الساخن والألمنيوم المؤكسد والمشابك',
  },
  {
    id: 'storage_charge',
    orderLabel: '02',
    titleAr: 'التخزين والتحكم بالشحن (Storage & Charge Control)',
    subtitleAr: 'بطاريات LiFePO4 (Huawei, BYD, Pylontech, Dyness, Deye) ومنظمات MPPT',
  },
  {
    id: 'cables_connectors',
    orderLabel: '03',
    titleAr: 'الكابلات والموصلات ومسارات الحماية (Cables & Conduits)',
    subtitleAr: 'كابلات Top Cable و Cableco والسويدي و Tofel وموصلات Stäubli MC4 الأصلية',
  },
  {
    id: 'protection_distribution',
    orderLabel: '04',
    titleAr: 'وسائل الحماية والفصل والتوزيع (Protection & Distribution)',
    subtitleAr: 'قواطع ABB/Schneider/Chint، مانعات DEHN/Phoenix/Suntree، ولوحات التحويل',
  },
  {
    id: 'earthing_grounding',
    orderLabel: '05',
    titleAr: 'نظام التأريض والحماية الكهربائية (Earthing / Grounding)',
    subtitleAr: 'قضبان النحاس وموصلات 16 مم² (Furse / OBO Bettermann) لتحقيق مقاومة < 5 أوم',
  },
  {
    id: 'metering_monitoring',
    orderLabel: '06',
    titleAr: 'الربط بالشبكة وأدوات المراقبة والقياس (Metering & Monitoring)',
    subtitleAr: 'العداد ثنائي الاتجاه (JEPCO/IDECO/EDCO)، حساسات CT، ووحدات المراقبة',
  },
];

export const JORDAN_BOS_MARKET_SUMMARY_ROWS: JordanMarketSummaryRow[] = [
  {
    componentAr: 'الهياكل المعدنية (Mounting)',
    brandsAr: 'تصنيع محلي (مقاطع C-Section)، قطاعات ألمنيوم مستوردة/محلية (Anodized)',
    qualityTierAr: 'ممتازة / قياسية',
    standardsAr: 'كود الأحمال الأردني (رياح/ثلوج)، جلفنة G90 أو ألمنيوم 6005-T5',
    notesAr: 'يفضل الحديد المجلفن على الساخن (Hot-Dip) أو الألمنيوم للأسطح السكنية لتجنب الصدأ',
  },
  {
    componentAr: 'البطاريات (LiFePO4)',
    brandsAr: 'Huawei LUNA2000, BYD, Pylontech, Dyness, Deye, Solis',
    qualityTierAr: 'نخب أول / متوسط',
    standardsAr: 'IEC 62619, UN 38.3, CE',
    notesAr: 'الأكثر طلباً في الأردن هي 51.2V (سعات 5 إلى 16 kWh) للأنظمة الهجينة والمستقلة',
  },
  {
    componentAr: 'كابلات التيار المستمر (DC)',
    brandsAr: 'Top Cable (إسباني), Cableco (كابلكو الأردنية), السويدي, Tofel',
    qualityTierAr: 'نخب أول / ممتاز',
    standardsAr: 'EN 50618 / IEC 62930 / TÜV 2 PFG 1169',
    notesAr: 'يجب أن تكون نحاس مقصدر (Tinned Copper) بمقطع 4 أو 6 مم² ومقاومة للأشعة UV',
  },
  {
    componentAr: 'قواطع الحماية (DC & AC)',
    brandsAr: 'ABB, Schneider Electric, Legrand, CHNT, BENY',
    qualityTierAr: 'نخب أول / اقتصادي',
    standardsAr: 'IEC 60947-2 / IEC 60898-1',
    notesAr: 'قواطع ABB و Schneider هي المعيار الذهبي؛ بينما CHNT خيار اقتصادي مقبول بشروط',
  },
  {
    componentAr: 'مانعات الصواعق (SPD)',
    brandsAr: 'DEHN, Phoenix Contact, ABB, Schneider, Suntree',
    qualityTierAr: 'نخب أول / متوسط',
    standardsAr: 'IEC 61643-31 (لـ DC) و IEC 61643-11 (لـ AC)',
    notesAr: 'ضرورية لحماية العاكس من طفرات الجهد، يُستخدم Type 2 للمنازل و Type 1+2 للمناطق المكشوفة',
  },
  {
    componentAr: 'موصلات MC4 وصناديق التجميع',
    brandsAr: 'Stäubli (Multi-Contact), Staubli-compatible, Hensel, Spelsberg',
    qualityTierAr: 'نخب أول / قياسي',
    standardsAr: 'IP65 / IP68, IEC 62852',
    notesAr: 'استخدام موصلات Stäubli الأصلية يمنع احتراق الوصلات بسبب المقاومة التلامسية',
  },
  {
    componentAr: 'نظام التأريض (Earthing)',
    brandsAr: 'قضبان نحاس صلب/مغلفن محلية ومستوردة، Furse, OBO Bettermann',
    qualityTierAr: 'قياسي / ممتاز',
    standardsAr: 'مقاومة أرضي أقل من 5 أوم (حسب تعليمات شركات الكهرباء الأردنية)',
    notesAr: 'شرط أساسي للموافقة الفنية وربط العداد ثنائي الاتجاه في الأردن',
  },
];

export const JORDAN_MARKET_DATASHEET_CATALOG: JordanMarketProductSpec[] = [
  // Sheet 1: Mounting Structures
  {
    id: 'mount-g90-csection',
    sheetCategoryId: 'mounting',
    sheetCategoryLabelAr: '1. الهياكل المعدنية وأنظمة التثبيت',
    brandOrTypeAr: 'مقاطع الحديد المجلفن (C-Section G90)',
    originAr: 'تصنيع محلي وفق كود الأحمال الأردني للرياح والثلوج',
    qualityTier: 'mid_high_value',
    qualityTierLabelAr: 'الأكثر انتشاراً في الأردن',
    datasheetSpecsAr:
      'سماكة الحديد لا تقل عن 1.8 مم – 2.0 مم · طبقة جلفنة Z275 (G90) · قواعد خرسانية مسبقة الصب',
    jordanAvailabilityAndUseAr:
      'مناسب للأسطح الإسمنتية المستوية في المنازل والمشاريع المعتدلة داخل المدن.',
  },
  {
    id: 'mount-hdg',
    sheetCategoryId: 'mounting',
    sheetCategoryLabelAr: '1. الهياكل المعدنية وأنظمة التثبيت',
    brandOrTypeAr: 'الحديد المجلفن على الساخن (Hot-Dip Galvanized)',
    originAr: 'تغطيس زنك منصهر محلي/مستورد معتمد',
    qualityTier: 'tier1_premium',
    qualityTierLabelAr: 'نخب أول (عمر > 25 سنة)',
    datasheetSpecsAr:
      'تغطيس كامل بالزنك المنصهر بسماكة طلاء 65 – 85 ميكرون وفق معيار ASTM A123 · عمر افتراضي يتجاوز 25 عاماً',
    jordanAvailabilityAndUseAr:
      'يُطلب خصيصاً للمشاريع السكنية والتجارية في المناطق الرطبة أو ذات الرياح العالية مثل عجلون والسلط والعقبة والبرجولات.',
  },
  {
    id: 'mount-al6005',
    sheetCategoryId: 'mounting',
    sheetCategoryLabelAr: '1. الهياكل المعدنية وأنظمة التثبيت',
    brandOrTypeAr: 'قطاعات الألمنيوم المؤكسد (Anodized Aluminum)',
    originAr: 'مستورد تركي أو صيني أو أوروبي',
    qualityTier: 'tier1_premium',
    qualityTierLabelAr: 'نخب أول (مقاوم للصدأ)',
    datasheetSpecsAr:
      'سبيكة AL6005-T5 · طبقة أنودة ≥ 15 ميكرون · مشابك Mid & End Clamps من الألمنيوم المؤكسد وبراغي SUS304 (أو SS316 للعقبة)',
    jordanAvailabilityAndUseAr:
      'مثالي لأسطح القرميد والهناجر (الساندويش بانل) لخفة وزنه ومنع التآكل الجلفاني بين إطار اللوح والهيكل.',
  },

  // Sheet 2: Batteries (Storage)
  {
    id: 'bat-huawei-luna',
    sheetCategoryId: 'batteries',
    sheetCategoryLabelAr: '2. البطاريات الشمسية (LiFePO4 / Gel)',
    brandOrTypeAr: 'Huawei LUNA2000',
    originAr: 'عالمي (وكيل محلي في الأردن)',
    qualityTier: 'tier1_premium',
    qualityTierLabelAr: 'علامة تجارية عالمية معتمدة (Top-Tier Global Brand)',
    datasheetSpecsAr:
      'سعات 5 / 10 / 15 kWh · جهد عالي (HV) · حماية IP65/IP66 (تركيب خارجي) · عمق تفريغ 100% DoD · شهادات سلامة IEC 62619 / UN 38.3 · كفالة 10 سنوات',
    jordanAvailabilityAndUseAr:
      'تعمل حصرياً مع إنفرترات هواوي (SUN2000) ومناسبة للفلل والمشاريع الباحثة عن اعتمادية قصوى.',
  },
  {
    id: 'bat-byd',
    sheetCategoryId: 'batteries',
    sheetCategoryLabelAr: '2. البطاريات الشمسية (LiFePO4 / Gel)',
    brandOrTypeAr: 'BYD Battery-Box (LVS / HVS)',
    originAr: 'عالمي (توافق متعدد الماركات)',
    qualityTier: 'tier1_premium',
    qualityTierLabelAr: 'علامة تجارية عالمية معتمدة (Top-Tier Global Brand)',
    datasheetSpecsAr:
      'تصميم معياري قابل للتوسعة (LVS منخفض الجهد / HVS عالي الجهد) · حماية IP55 · عمر > 6000 دورة · شهادات IEC 62619 / UN 38.3',
    jordanAvailabilityAndUseAr:
      'متوافقة مع معظم الإنفرترات العالمية ومناسبة للأنظمة الهجينة والمستقلة القابلة للتوسعة مستقبلاً.',
  },
  {
    id: 'bat-pylontech',
    sheetCategoryId: 'batteries',
    sheetCategoryLabelAr: '2. البطاريات الشمسية (LiFePO4 / Gel)',
    brandOrTypeAr: 'Pylontech (US5000 / Force H2)',
    originAr: 'موثوقية طويلة في السوق الأردني',
    qualityTier: 'tier1_premium',
    qualityTierLabelAr: 'علامة تجارية عالمية معتمدة (Top-Tier Global Brand)',
    datasheetSpecsAr:
      '6000–8000 دورة شحن عند 95% DoD · جهد 48V (US5000) أو HV (Force H2) · حماية IP20 · شهادات IEC 62619 / UL 1973',
    jordanAvailabilityAndUseAr:
      'تعمل بسلاسة مع Deye و Victron و Voltronic و Solis؛ تتطلب غرفة أو مكاناً داخلياً محمياً لكونها IP20.',
  },
  {
    id: 'bat-dyness-deye',
    sheetCategoryId: 'batteries',
    sheetCategoryLabelAr: '2. البطاريات الشمسية (LiFePO4 / Gel)',
    brandOrTypeAr: 'Dyness (Tower / DL5.0C) و Deye (SE-G5.1 Pro / RW-M6.1)',
    originAr: 'الأكثر انتشاراً في المنازل بالأردن',
    qualityTier: 'mid_high_value',
    qualityTierLabelAr: 'فئة متوسطة وعليا (أفضل قيمة)',
    datasheetSpecsAr:
      'كيمياء LiFePO4 (51.2V LV أو Tower HV) · 6000 دورة · اتصال مباشر CAN/RS485 · ضمان محلي 5–10 سنوات',
    jordanAvailabilityAndUseAr:
      'أفضل قيمة مقابل السعر في الأردن بتوافق Plug & Play مع إنفرترات Deye و Growatt و SolaX.',
  },
  {
    id: 'bat-gel-agm',
    sheetCategoryId: 'batteries',
    sheetCategoryLabelAr: '2. البطاريات الشمسية (LiFePO4 / Gel)',
    brandOrTypeAr: 'بطاريات الجل / الرصاص (Gel 12V 200Ah)',
    originAr: 'تطبيقات مؤقتة أو صغيرة',
    qualityTier: 'economic',
    qualityTierLabelAr: 'فئة اقتصادية (محدودة العمر)',
    datasheetSpecsAr:
      'جهد 12V (200Ah = 2.4 kWh اسمي) · عمر 1200–1500 دورة عند 50% DoD فقط · حساسة لحرارة الصيف',
    jordanAvailabilityAndUseAr:
      'تراجع استخدامها في المنازل الأردنية لصالح الليثيوم وتقتصر على الأنظمة المستقلة الصغيرة منخفضة الميزانية.',
  },

  // Sheet 3: Cables & Connectors
  {
    id: 'cab-top-cable',
    sheetCategoryId: 'cables_mc4',
    sheetCategoryLabelAr: '3. الكابلات والموصلات (DC & MC4)',
    brandOrTypeAr: 'Top Cable (موديل TOPSOLAR H1Z2Z2-K)',
    originAr: 'إسباني — الأكثر طلباً في المشاريع الهندسية بالأردن',
    qualityTier: 'tier1_premium',
    qualityTierLabelAr: 'نخب أول أوروبي',
    datasheetSpecsAr:
      'نحاس أحمر مقصدر Class 5 · عزل مزدوج XLPO/LS0H مقاوم UV · يتحمل 1500V DC وحرارة 120°C · معيار EN 50618 / IEC 62930',
    jordanAvailabilityAndUseAr:
      'الخيار المفضل للمشاريع التجارية والسكنية عالية المواصفات بمقاطع 4 مم² و 6 مم².',
  },
  {
    id: 'cab-cableco-elsewedy',
    sheetCategoryId: 'cables_mc4',
    sheetCategoryLabelAr: '3. الكابلات والموصلات (DC & MC4)',
    brandOrTypeAr: 'Cableco (كابلكو الأردنية) / كابلات السويدي / Tofel',
    originAr: 'Cableco (مصنّع بالزرقاء - علامة الجودة الأردنية و TÜV) · السويدي (إقليمي) · Tofel (صيني معتمد)',
    qualityTier: 'mid_high_value',
    qualityTierLabelAr: 'نخب أول محلي وإقليمي / اقتصادي',
    datasheetSpecsAr:
      'مقاطع 4 مم² و 6 مم² · نحاس مقصدر مرن Tinned Copper · عزل مقاوم للأشعة فوق البنفسجية حتى 1500V DC',
    jordanAvailabilityAndUseAr:
      'كابلكو الأردنية والسويدي نخب أول متوفر بكثرة في السوق المحلي، و Tofel خيار اقتصادي معتمد للميزانيات المحدودة.',
  },
  {
    id: 'mc4-staubli',
    sheetCategoryId: 'cables_mc4',
    sheetCategoryLabelAr: '3. الكابلات والموصلات (DC & MC4)',
    brandOrTypeAr: 'موصلات Stäubli (Multi-Contact) وصناديق Hensel / Spelsberg',
    originAr: 'سويسري / ألماني أصلي',
    qualityTier: 'tier1_premium',
    qualityTierLabelAr: 'نخب أول (ضروري للسلامة)',
    datasheetSpecsAr:
      'موصلات Stäubli (< 0.35 mΩ, IP68, IEC 62852) · صناديق تجميع Hensel / Spelsberg بحماية IP65/IP68 · تحمل 1500V DC',
    jordanAvailabilityAndUseAr:
      'أساسية عند كل نقطة ربط سلاسل لمنع ارتفاع الحرارة الموضعي أو ذوبان الموصلات ونشوب الحرائق.',
  },

  // Sheet 4: Protection & Earthing
  {
    id: 'prot-breakers-eu',
    sheetCategoryId: 'protection_earthing',
    sheetCategoryLabelAr: '4. القواطع، مانعات الصواعق، والتأريض',
    brandOrTypeAr: 'قواطع ABB / Schneider Electric / Legrand',
    originAr: 'فئة أوروبية — ABB الأكثر اعتماداً في الأردن',
    qualityTier: 'tier1_premium',
    qualityTierLabelAr: 'نخب أول أوروبي',
    datasheetSpecsAr:
      'قدرة قطع عالية 6kA – 10kA · إخماد سريع للقوس الكهربائي DC حتى 1000V DC · مطابقة IEC 60947-2',
    jordanAvailabilityAndUseAr:
      'الخيار الهندسي المعتمد في لوحات DC/AC وقواطع البطاريات عالية الأمبير في الأنظمة الهجينة.',
  },
  {
    id: 'prot-breakers-eco',
    sheetCategoryId: 'protection_earthing',
    sheetCategoryLabelAr: '4. القواطع، مانعات الصواعق، والتأريض',
    brandOrTypeAr: 'قواطع CHNT (Chint) / BENY / Suntree',
    originAr: 'فئة اقتصادية معتمدة شائعة منزلياً',
    qualityTier: 'economic',
    qualityTierLabelAr: 'فئة اقتصادية مقبولة',
    datasheetSpecsAr:
      'يجب التحقق من أنها مخصصة للتيار المستمر (DC) وليست قواطع AC معدّلة، ومطابقة لمعيار IEC 60947-2',
    jordanAvailabilityAndUseAr:
      'مناسبة للأنظمة المنزلية الصغيرة شريطة استخدام صناديق IP65 وتيارات فصل مطابقة للجهد.',
  },
  {
    id: 'prot-spd',
    sheetCategoryId: 'protection_earthing',
    sheetCategoryLabelAr: '4. القواطع، مانعات الصواعق، والتأريض',
    brandOrTypeAr: 'مانعات الصواعق DEHN / Phoenix Contact / ABB / Suntree',
    originAr: 'ألماني نخب أول (DEHN, Phoenix) · أوروبي (ABB/Schneider) · اقتصادي (Suntree)',
    qualityTier: 'tier1_premium',
    qualityTierLabelAr: 'نخب أول واقتصادي',
    datasheetSpecsAr:
      'Type 2 للمنازل المحمية و Type 1+2 للمناطق المرتفعة والمكشوفة · 600V/1000V DC للألواح و 275V AC للشبكة · خراطيش قابلة للاستبدال بمؤشر أخضر/أحمر',
    jordanAvailabilityAndUseAr:
      'تحمي العاكس والبطاريات من صواعق الشتاء وتذبذبات الشبكة المتكررة.',
  },
  {
    id: 'prot-earthing',
    sheetCategoryId: 'protection_earthing',
    sheetCategoryLabelAr: '4. القواطع، مانعات الصواعق، والتأريض',
    brandOrTypeAr: 'منظومة التأريض (Furse / OBO Bettermann / محلي معتمد)',
    originAr: 'عالمي وتصنيع محلي معتمد',
    qualityTier: 'tier1_premium',
    qualityTierLabelAr: 'إلزامي لاعتماد شركة الكهرباء',
    datasheetSpecsAr:
      'قضيب نحاس صلب أو فولاذ مغلفن بالنحاس قطر 12–16 مم بطول 1.5–2 متر + سلك نحاس معزول 16 مم² (أخضر/أصفر) + مقاومة < 5 أوم',
    jordanAvailabilityAndUseAr:
      'تشترط شركات JEPCO / IDECO / EDCO مقاومة بئر التأريض أقل من 5 أوم قبل تركيب العداد ثنائي الاتجاه.',
  },
];

export const JORDAN_BOS_BUYER_TIPS_AR: Array<{
  id: string;
  targetAr: string;
  tipAr: string;
}> = [
  {
    id: 'tip-ongrid',
    targetAr: 'لأنظمة الأون جريد (On-Grid)',
    tipAr:
      'ركّز على جودة الهيكل المجلفن (G90 بسماكة 1.8–2.0 مم أو HDG 65–85µm في المناطق الرطبة والعاصفة)، واستخدم كابلات 6 مم² إذا كان المسار طويلاً لتقليل الفقد، مع قواطع ABB / Schneider وموصلات Stäubli MC4.',
  },
  {
    id: 'tip-hybrid',
    targetAr: 'للأنظمة الهجينة (Hybrid)',
    tipAr:
      'تأكد من وجود كابل اتصال BMS (CAN/RS485) بين البطارية والعاكس، وقاطع بطارية DC عالي الأمبير (MCCB 125A–200A للبطاريات 48V)، بالإضافة لمفتاح Bypass (I-0-II) وربط N-PE Bonding.',
  },
  {
    id: 'tip-offgrid',
    targetAr: 'للأنظمة المستقلة (Off-Grid)',
    tipAr:
      'تجنّب بطاريات الجل قدر الإمكان إذا كانت الميزانية تسمح بـ LiFePO4 لارتفاع حرارة الصيف الأردني، واحمِ الكابلات بمواسير معدنية EMT أو UV-PVC مع مانعات صواعق Type 1+2 في المزارع والبادية.',
  },
];

export const JORDAN_BATTERY_OFFICIAL_DATASHEETS: BatteryOfficialDatasheetSpec[] = [
  {
    id: 'huawei-luna2000-s0',
    brand: 'Huawei',
    model: 'LUNA2000-5/10/15-S0',
    tierJordanMarketAr: 'علامة تجارية عالمية معتمدة (Top-Tier Global Brand)',
    qualityTier: 'tier1_premium',
    voltageArchitecture: 'HV',
    chemistryAr: 'LiFePO4',
    nominalVoltageAr: '450V (1-Phase) / 600V (3-Phase) - High Voltage',
    nominalEnergyAr: '5 / 10 / 15 kWh (قابلة للتوسعة حتى 30 kWh)',
    usableEnergyAr: '5 / 10 / 15 kWh',
    dodPercentAr: '100%',
    chargeDischargeRateAr: '2.5 kW (للـ 5kWh) / 5 kW (للـ 10 و 15kWh) - ذروة 7 kW لمدة 10 ثوانٍ',
    cycleLifeAr: '> 5,000 دورة (عند 80% SOH / ضمان 10 سنوات)',
    ipRatingAndInstallAr: 'IP66 (مقاومة للماء والغبار - تركيب خارجي وداخلي)',
    operatingTempAr: '-20°C إلى +55°C',
    dimensionsMmAr: '670 × 150 × 600 (للـ 5kWh) / 960 (للـ 10kWh)',
    weightKgAr: '63.8 kg (5kWh) / 113.8 kg (10kWh)',
    communicationAr: 'RS485 / CAN',
    compatibleInvertersAr: 'Huawei SUN2000 (L1, M1, LC0, MB0, MAP0) حصرياً',
    certificationsAr: 'IEC 62619, UN 38.3, VDE 2510-50, CE',
    officialDatasheetUrl:
      'https://solar.huawei.com/dam/asset/view/cc3f55c9603845749334087ea716cc23.pdf',
  },
  {
    id: 'byd-battery-box-lvs',
    brand: 'BYD',
    model: 'Battery-Box Premium LVS (4.0 - 24.0)',
    tierJordanMarketAr: 'علامة تجارية عالمية معتمدة (Top-Tier Global Brand)',
    qualityTier: 'tier1_premium',
    voltageArchitecture: 'LV',
    chemistryAr: 'LiFePO4 (خالية من الكوبالت)',
    nominalVoltageAr: '51.2V (Low Voltage)',
    nominalEnergyAr: '4.0 kWh لكل وحدة (قابلة للتوسعة من 4 إلى 256 kWh)',
    usableEnergyAr: '4.0 kWh لكل وحدة',
    dodPercentAr: '100%',
    chargeDischargeRateAr: '65A مستمر لكل وحدة (تصل إلى 250A للبرج) / ذروة 90A لمدة 5 ثوانٍ',
    cycleLifeAr: '> 6,000 دورة (كفاءة دورة كاملة >= 95%)',
    ipRatingAndInstallAr: 'IP55 (تركيب خارجي محمي أو داخلي)',
    operatingTempAr: '-10°C إلى +50°C',
    dimensionsMmAr: '650 × 298 × 478 (لوحدة 4kWh)',
    weightKgAr: '64 kg (لوحدة 4kWh)',
    communicationAr: 'CAN / RS485',
    compatibleInvertersAr: 'SMA, Victron, GoodWe, Solis, Deye, SolaX',
    certificationsAr: 'VDE 2510-50, IEC 62619, UN 38.3, CE',
    officialDatasheetUrl:
      'https://bydbatterybox.com/uploads/downloads/BBOX_LVS_Datasheet_EN_V1.0_240626_L-668f94bd814fd.pdf',
  },
  {
    id: 'byd-battery-box-hvs',
    brand: 'BYD',
    model: 'Battery-Box Premium HVS (5.1 - 12.8)',
    tierJordanMarketAr: 'علامة تجارية عالمية معتمدة (Top-Tier Global Brand)',
    qualityTier: 'tier1_premium',
    voltageArchitecture: 'HV',
    chemistryAr: 'LiFePO4 (خالية من الكوبالت)',
    nominalVoltageAr: '204V - 512V (High Voltage)',
    nominalEnergyAr: '5.12 / 7.68 / 10.24 / 12.8 kWh (حتى 38.4 kWh بالتوازي)',
    usableEnergyAr: '5.12 إلى 12.8 kWh',
    dodPercentAr: '100%',
    chargeDischargeRateAr: '25A مستمر / ذروة 50A لمدة 5 ثوانٍ',
    cycleLifeAr: '> 6,000 دورة (كفاءة دورة كاملة >= 96%)',
    ipRatingAndInstallAr: 'IP55 (خارجي محمي أو داخلي)',
    operatingTempAr: '-10°C إلى +50°C',
    dimensionsMmAr: '585 × 298 × 712 (للـ 5.1kWh)',
    weightKgAr: '91 kg (للـ 5.1kWh)',
    communicationAr: 'CAN / RS485',
    compatibleInvertersAr: 'SMA, Fronius, Kostal, GoodWe, Sungrow',
    certificationsAr: 'VDE 2510-50, IEC 62619, UN 38.3, CE',
    officialDatasheetUrl:
      'https://bydbatterybox.com/uploads/downloads/241212_Datasheet_Battery-Box%20HVS_V1.4_EN-675a34b4e7bfb.pdf',
  },
  {
    id: 'pylontech-us5000',
    brand: 'Pylontech',
    model: 'US5000',
    tierJordanMarketAr: 'علامة تجارية عالمية معتمدة (Top-Tier Global Brand)',
    qualityTier: 'tier1_premium',
    voltageArchitecture: 'LV',
    chemistryAr: 'LiFePO4',
    nominalVoltageAr: '48V (Low Voltage)',
    nominalEnergyAr: '4.8 kWh (قابلة للتوسعة حتى 16 وحدة / 76.8 kWh)',
    usableEnergyAr: '4.56 kWh',
    dodPercentAr: '95%',
    chargeDischargeRateAr: '100A مستمر / 101-120A (15 دقيقة) / ذروة 121-200A (15 ثانية)',
    cycleLifeAr: '> 8,000 دورة عند 25°C (عمر تصميمي +15 سنة)',
    ipRatingAndInstallAr: 'IP20 (تركيب داخلي داخل خزانة Rack)',
    operatingTempAr: 'شحن: 0~55°C / تفريغ: -10~55°C',
    dimensionsMmAr: '442 × 420 × 161',
    weightKgAr: '39.7 kg',
    communicationAr: 'RS485 / CAN',
    compatibleInvertersAr: 'Deye, Victron, Voltronic, Solis, GoodWe, Growatt',
    certificationsAr: 'IEC 62619, UL 1973, UL 9540A, UN 38.3',
    officialDatasheetUrl: 'https://en.pylontech.com.cn/products/us5000',
  },
  {
    id: 'dyness-dl50c-pro',
    brand: 'Dyness',
    model: 'DL5.0C / DL5.0C Pro',
    tierJordanMarketAr: 'فئة عليا / متوسطة',
    qualityTier: 'mid_high_value',
    voltageArchitecture: 'LV',
    chemistryAr: 'LiFePO4',
    nominalVoltageAr: '51.2V (Low Voltage)',
    nominalEnergyAr: '5.12 kWh (100Ah) - قابلة للتوسعة حتى 50 وحدة (256 kWh)',
    usableEnergyAr: '4.61 - 4.86 kWh',
    dodPercentAr: '90% (DL5.0C) / 95% (DL5.0C Pro)',
    chargeDischargeRateAr: 'شحن 50A-75A / تفريغ 100A (1C) / ذروة 110A-120A',
    cycleLifeAr: '>= 6,000 إلى 8,000 دورة',
    ipRatingAndInstallAr: 'IP20 (تركيب جداري أو أرضي داخلي)',
    operatingTempAr: '0~55°C (شحن) / -20~55°C (تفريغ)',
    dimensionsMmAr: '558 × 545 × 150',
    weightKgAr: '46 - 54 kg',
    communicationAr: 'CAN / RS485 / RS232 (+ WiFi في نسخة Pro)',
    compatibleInvertersAr: 'Deye, Solis, Growatt, Voltronic, Victron, GoodWe, Luxpower',
    certificationsAr: 'IEC 62619, UN 38.3, CE-EMC, CEI-021',
    officialDatasheetUrl:
      'https://dyness.com/Public/Uploads/uploadfile/files/20250901/DL5.0CProDatasheetEN20250702.pdf',
  },
  {
    id: 'deye-se-g51-pro',
    brand: 'Deye',
    model: 'SE-G5.1 Pro',
    tierJordanMarketAr: 'فئة متوسطة (الأكثر انتشاراً اقتصادياً)',
    qualityTier: 'mid_high_value',
    voltageArchitecture: 'LV',
    chemistryAr: 'LiFePO4 (خالية من الكوبالت)',
    nominalVoltageAr: '51.2V (Low Voltage)',
    nominalEnergyAr: '5.12 kWh (100Ah) - قابلة للتوسعة حتى 64 وحدة (327 kWh)',
    usableEnergyAr: '4.61 kWh',
    dodPercentAr: '90%',
    chargeDischargeRateAr: 'موصى به 50A / أقصى مستمر 100A / ذروة 150A (دقيقتان)',
    cycleLifeAr: '>= 6,000 دورة (عند 90% DoD و 70% EOL)',
    ipRatingAndInstallAr: 'IP20 (تركيب جداري أو أرضي أو Rack 19-inch)',
    operatingTempAr: 'شحن: 0~55°C / تفريغ: -20~55°C',
    dimensionsMmAr: '440 × 540 × 133',
    weightKgAr: '44 - 45 kg',
    communicationAr: 'CAN 2.0 / RS485',
    compatibleInvertersAr: 'Deye Hybrid Inverters, Victron, Solis, Sunsynk',
    certificationsAr: 'IEC 62619, UL 1973, UN 38.3, CE, VDE 2510-50',
    officialDatasheetUrl: 'https://www.deyeess.com/product-item/se-g5-1-pro-b/',
  },
];

export const BOS_COMPONENTS: BosComponentEntry[] = [
  // 1. Mounting & Racking
  {
    id: 'mounting-rails-frames',
    categoryId: 'mounting_racking',
    titleAr: 'قواعد وحوامل الألواح المعدنية (C-Section G90 / HDG / AL6005-T5)',
    englishName: 'Mounting Rails & Structures',
    roleSummaryAr:
      'تثبيت الألواح بزاوية الميل المثلى (27°–31° في الأردن) وتحمّل سرعة الرياح والثلوج وفق كود الأحمال الأردني.',
    jordanMarketTypesAr: [
      'مقاطع الحديد المجلفن (C-Section G90): تصنيع محلي الأكثر انتشاراً في الأردن؛ سماكة حديد ≥ 1.8–2.0 مم وطبقة جلفنة Z275 (G90) مع قواعد خرسانية مسبقة الصب للأسطح الإسمنتية المستوية.',
      'الحديد المجلفن على الساخن (HDG): نخب أول بتغطيس زنك منصهر 65–85 ميكرون (ASTM A123) وعمر > 25 سنة؛ يُطلب في المناطق الرطبة والعاصفة مثل عجلون والسلط والعقبة.',
      'قطاعات الألمنيوم المؤكسد (AL6005-T5): نخب أول (تركي/صيني/أوروبي) بطبقة أنودة ≥ 15 ميكرون؛ مثالي لأسطح القرميد والهناجر لخفة وزنه ومقاومته التامة للصدأ.',
    ],
    datasheetChecksAr: [
      'سماكة مقطع الحديد C-Section لا تقل عن 1.8–2.0 مم مع جلفنة Z275 (G90)',
      'سماكة طلاء الزنك للحديد المجلفن على الساخن (HDG): 65–85 ميكرون (ASTM A123)',
      'سبيكة الألمنيوم AL6005-T5 بطبقة أنودة ≥ 15 ميكرون',
    ],
    architectureNeed: {
      on_grid: {
        level: 'mandatory',
        levelLabelAr: 'إلزامي',
        noteAr: 'ركّز على G90 بسماكة ≥ 1.8 مم في المدن أو HDG 65–85µm في المرتفعات والعقبة مع قواعد خرسانية مسبقة الصب.',
      },
      hybrid: {
        level: 'mandatory',
        levelLabelAr: 'إلزامي',
        noteAr: 'إلزامي بنفس مواصفات الرياح والعزل المائي مع تأمين تهوية 15–20 سم خلف الألواح.',
      },
      off_grid: {
        level: 'mandatory',
        levelLabelAr: 'إلزامي',
        noteAr: 'في المواقع الزراعية والبادية يُفضل HDG للتركيبات الأرضية والبرجولات.',
      },
    },
    getSizedSpecAr: (ctx) => {
      const railsMeters = Math.round(ctx.panelCount * 2.45);
      if (ctx.roofType === 'sandwich_panel') {
        return {
          recommendedSpecAr:
            'قطاعات الألمنيوم المؤكسد AL6005-T5 (أنودة ≥ 15µm) مثبتة على جسور الصاج (Purlins) لخفة الوزن ومقاومة الصدأ',
          estimatedQtyAr: `~${railsMeters} متر طولي لـ ${ctx.panelCount} لوح`,
          sizingRuleAr: 'مثالية لأسطح الهناجر والساندويش بانل مع ترك فراغ تهوية ≥ 10 سم',
        };
      }
      if (ctx.roofType === 'tile') {
        return {
          recommendedSpecAr: 'خطافات قرميد SUS304 + قطاعات ألمنيوم مؤكسد AL6005-T5 (أنودة ≥ 15µm)',
          estimatedQtyAr: `~${railsMeters} متر طولي لـ ${ctx.panelCount} لوح`,
          sizingRuleAr: 'خفيف الوزن على القرميد بدون تكسير مع تحميل الوزن على العوارض',
        };
      }
      if (ctx.roofType === 'ground') {
        return {
          recommendedSpecAr: 'هيكل حديد مجلفن على الساخن HDG (طلاء 65–85µm وفق ASTM A123) مع قواعد خرسانية',
          estimatedQtyAr: `هيكل أرضي لمصفوفة ${ctx.systemSizeKwp} kWp`,
          sizingRuleAr: 'عمر يتجاوز 25 عاماً وارتفاع أدنى حافة ≥ 60 سم عن الأرض',
        };
      }
      return {
        recommendedSpecAr:
          ctx.isCoastalMarine || ctx.systemSizeKwp >= 12
            ? 'حديد مجلفن على الساخن HDG (65–85µm وفق ASTM A123) + قواعد خرسانية مسبقة الصب'
            : 'مقاطع C-Section G90 (سماكة 1.8–2.0 مم وجلفنة Z275) مع قواعد خرسانية مسبقة الصب (أو HDG في المناطق الرطبة/العاصفة)',
        estimatedQtyAr: `~${railsMeters} متر سكك لـ ${ctx.panelCount} لوح`,
        sizingRuleAr: 'مطابقة كود الأحمال الأردني للرياح والثلوج',
      };
    },
  },
  {
    id: 'clamps-bolts-sealants',
    categoryId: 'mounting_racking',
    titleAr: 'ملحقات التثبيت والبراغي والعوازل (Clamps & SUS304/316 Bolts)',
    englishName: 'Mid/End Clamps, Stainless Bolts & Sealants',
    roleSummaryAr:
      'ربط الألواح بالهيكل ومنع التآكل الجلفاني بين إطار الألمنيوم والحديد ومنع تسرب المياه.',
    jordanMarketTypesAr: [
      'مشابك وسطية وطرفية (Mid & End Clamps) من الألمنيوم المؤكسد AL6005-T5 لمنع التآكل الجلفاني.',
      'براغي ستانلس ستيل SUS304 (A2-70) للمناطق الداخلية، و SS316 البحري للعقبة الرطبة.',
      'عوازل مائية بولي يوريثان (Sikalastic / SikaFlex) أو إيبوكسي (Hilti) للباطون + جوانات EPDM للساندويش بانل.',
    ],
    datasheetChecksAr: [
      'مشابك من الألمنيوم المؤكسد وبراغي من الستانلس ستيل SUS304 (أو SS316 بالعقبة)',
      'عزم الشد القياسي: 14–16 N·m (M8) و 25–30 N·m (M10)',
      'منع استخدام السيليكون العادي عند تخريم السطح',
    ],
    architectureNeed: {
      on_grid: {
        level: 'mandatory',
        levelLabelAr: 'إلزامي',
        noteAr: 'يمنع التآكل الجلفاني بين إطار اللوح والهيكل ويحافظ على عزل السطح المائي.',
      },
      hybrid: {
        level: 'mandatory',
        levelLabelAr: 'إلزامي',
        noteAr: 'إلزامي مع وردات تأريض مسننة تحت المرابط لتمرير التأريض بين الألواح.',
      },
      off_grid: {
        level: 'mandatory',
        levelLabelAr: 'إلزامي',
        noteAr: 'إلزامي مع فحص الشد دورياً في المناطق المفتوحة.',
      },
    },
    getSizedSpecAr: (ctx) => {
      const boltGrade = ctx.isCoastalMarine
        ? 'SS316 البحري (إلزامي لملوحة العقبة)'
        : 'SUS304 (ستانلس ستيل مقاوم للتآكل الجلفاني)';
      const midClamps = Math.max(2, (ctx.panelCount - 2) * 2);
      const endClamps = Math.max(4, Math.ceil(ctx.panelCount / 4) * 4);
      const sealantSpec =
        ctx.roofType === 'sandwich_panel'
          ? 'جوانات EPDM + سيلانت بولي يوريثان'
          : 'عازل Sikalastic بولي يوريثان + إيبوكسي';
      return {
        recommendedSpecAr: `مشابك ألمنيوم مؤكسد + براغي ${boltGrade} + ${sealantSpec}`,
        estimatedQtyAr: `${midClamps} مربط وسطي + ${endClamps} مربط طرفي`,
        sizingRuleAr: 'منع التآكل الجلفاني وضبط عزم الشد 14–16 N·m (M8) و 25–30 N·m (M10)',
      };
    },
  },

  // 2. Storage & Charge Control
  {
    id: 'solar-batteries',
    categoryId: 'storage_charge',
    titleAr: 'البطاريات الشمسية لتخزين الطاقة (LiFePO4 / Gel)',
    englishName: 'Top-Tier Global Brand & Value LiFePO4 Solar Batteries',
    roleSummaryAr:
      'تخزين الطاقة النهارية للاستخدام الليلي أو أثناء انقطاع الكهرباء بهيمنة تقنية LiFePO4 في الأردن (يُقيّم الاختيار بشهادات السلامة الدولية IEC 62619 / UL 1973 وليس تصنيف BNEF Tier 1 الخاص بمصنعي الألواح فقط).',
    jordanMarketTypesAr: [
      'علامات تجارية عالمية معتمدة (Top-Tier Global Brand — مع التحقق من شهادات السلامة IEC 62619 و UL 1973 / UN 38.3): Huawei LUNA2000 (5/10/15 kWh، HV، IP65/IP66، 100% DoD، كفالة 10 سنوات مع إنفرترات هواوي)، BYD Battery-Box LVS/HVS (IP55، >6000 دورة)، و Pylontech US5000/Force H2 (6000–8000 دورة عند 95% DoD، IP20 للتركيب الداخلي، تعمل مع Deye/Victron/Voltronic/Solis).',
      'الفئة المتوسطة والعليا (أفضل قيمة): Dyness (Tower / DL5.0C) و Deye (SE-G5.1 Pro / RW-M6.1) — توافق مباشر CAN/RS485 مع إنفرترات Deye و Growatt و SolaX (6000 دورة، ضمان 5–10 سنوات).',
      'الفئة الاقتصادية: بطاريات Gel 12V 200Ah — عمر أقصر (1200–1500 دورة عند 50% DoD) وتتأثر بحرارة الصيف الأردني.',
    ],
    datasheetChecksAr: [
      'درجة الحماية IP: بطارية IP65/IP55 للخارج (Huawei/BYD) أو IP20 داخل غرفة محمية (Pylontech)',
      'عدد الدورات وعمق التفريغ: 6000–8000 دورة عند 90%–100% DoD لليثيوم مقابل 50% للجل',
      'التوافق وكابل الاتصال: بروتوكول CAN / RS485 بين BMS البطارية والإنفيرتر',
    ],
    architectureNeed: {
      on_grid: {
        level: 'not_required',
        levelLabelAr: 'غير مطلوب',
        noteAr: 'لا يتطلب النظام المتصل بالشبكة بطاريات ما لم يُجهز بإنفيرتر Hybrid Ready للتوسعة.',
      },
      hybrid: {
        level: 'mandatory',
        levelLabelAr: 'إلزامي (LiFePO4)',
        noteAr: 'اختر LiFePO4 (51.2V LV أو HV) مع التحقق من وجود كابل BMS وضبط Cutoff 20%.',
      },
      off_grid: {
        level: 'mandatory',
        levelLabelAr: 'إلزامي (سعة مضاعفة)',
        noteAr: 'يفضل LiFePO4 لأمان الحرارة وطول العمر مقارنة بالجل في أنظمة الاستقلالية الكاملة.',
      },
    },
    getSizedSpecAr: (ctx) => {
      if (ctx.architecture === 'on_grid') {
        return {
          recommendedSpecAr: 'غير مطلوبة في أنظمة On-Grid (تخزين الطاقة عبر رصيد الشبكة)',
          estimatedQtyAr: '0 kWh',
          sizingRuleAr: 'صافي الفوترة مع شركة التوزيع دون تكلفة بطاريات',
        };
      }
      const isHv = ctx.systemSizeKwp >= 15 || ctx.batteryKwh >= 20;
      const units5Kwh = Math.max(1, Math.ceil(ctx.batteryKwh / 5.12));
      return {
        recommendedSpecAr: isHv
          ? `فئة HV عالية الجهد (${ctx.batteryKwh} kWh): Huawei LUNA2000 أو BYD HVS أو Pylontech Force H2 / Dyness Tower`
          : `فئة LV 51.2V (${ctx.batteryKwh} kWh): Pylontech US5000 أو Deye SE-G5.1 Pro / Dyness DL5.0C أو BYD LVS`,
        estimatedQtyAr: `${units5Kwh} وحدات × ~5 kWh (تخزين فعلي ~${Math.round(ctx.batteryKwh * 0.9)} kWh)`,
        sizingRuleAr: isHv
          ? 'تُفضّل مشاريع HV للقدرات ≥ 15 kWp لتقليل التيار والفقد الحراري'
          : 'مناسبة للمنازل (6000–8000 دورة، 90–95% DoD) مع اتصال CAN/RS485',
      };
    },
  },
  {
    id: 'charge-controller',
    categoryId: 'storage_charge',
    titleAr: 'منظم الشحن الذكي (MPPT Charge Controller)',
    englishName: 'MPPT Solar Charge Controller',
    roleSummaryAr:
      'تنظيم تدفق التيار من الألواح إلى البطاريات ومنع الشحن الزائد أو التفريغ العميق.',
    jordanMarketTypesAr: [
      'مدمج داخل العاكسات الهجينة و Off-Grid الحديثة في الأردن (Deye, Growatt, Huawei, Voltronic, SolaX) مع اتصال BMS مباشر.',
      'منظم شحن MPPT منفصل (مثل Victron SmartSolar / Epever 40A–100A) لأنظمة الكرفانات والمزارع الصغيرة أو توسعة أنظمة Off-Grid.',
    ],
    datasheetChecksAr: [
      'اختيار تقنية MPPT وليس PWM لزيادة الحصاد الشتوي 20%–30%',
      'مطابقة أقصى جهد دائرة مفتوحة Voc عند برد الشتاء (-2°C إلى -3°C)',
    ],
    architectureNeed: {
      on_grid: {
        level: 'not_required',
        levelLabelAr: 'متتبع MPPT مدمج بالعاكس فقط',
        noteAr: 'لا يوجد منظم شحن بطاريات في أنظمة On-Grid.',
      },
      hybrid: {
        level: 'conditional',
        levelLabelAr: 'مدمج داخل العاكس الهجين',
        noteAr: 'مدمج بالكامل مع كابل اتصال BMS لضبط تيار الشحن حسب حالة البطارية.',
      },
      off_grid: {
        level: 'mandatory',
        levelLabelAr: 'إلزامي (مدمج أو منفصل)',
        noteAr: 'منظم MPPT ضروري لحماية البطارية من الشحن الزائد صيفاً.',
      },
    },
    getSizedSpecAr: (ctx) => {
      if (ctx.architecture === 'on_grid') {
        return {
          recommendedSpecAr: 'متتبع MPPT مدمج داخل عاكس On-Grid (دون منظم بطاريات)',
          estimatedQtyAr: 'مدمج بالعاكس',
          sizingRuleAr: `${ctx.systemSizeKwp >= 6 ? 'مدخلين أو 3 مداخل MPPT' : 'مدخل إلى مدخلين MPPT'}`,
        };
      }
      const estChargeA = Math.round((ctx.systemSizeKwp * 1000) / 51.2);
      return {
        recommendedSpecAr:
          ctx.systemSizeKwp <= 2.5
            ? `منظم MPPT خارجي ${Math.max(40, estChargeA)}A/150V (مثل Victron/Epever) أو مدمج بعاكس Off-Grid`
            : `مدمج داخل العاكس (${ctx.inverterCapacityKw} kW) بتيار شحن حتى ${Math.min(240, estChargeA)}A`,
        estimatedQtyAr: '1 وحدة مدمجة',
        sizingRuleAr: 'التحقق من جهد Voc البارد < أقصى جهد مسموح للمنظم',
      };
    },
  },

  // 3. Cables & Connectors
  {
    id: 'dc-solar-cables',
    categoryId: 'cables_connectors',
    titleAr: 'كابلات التيار المستمر الشمسية (Top Cable / Cableco / Elsewedy)',
    englishName: 'EN 50618 / IEC 62930 Tinned Copper DC Cable',
    roleSummaryAr:
      'نقل الطاقة من الألواح للعاكس بأقل فقد وبأمان تام تحت شمس الأردن الحارة.',
    jordanMarketTypesAr: [
      'Top Cable الإسباني (TOPSOLAR H1Z2Z2-K): النخب الأول الأكثر طلباً في المشاريع الهندسية بالأردن.',
      'Cableco (كابلكو الأردنية): نخب أول محلي مصنّع في الزرقاء وحاصل على علامة الجودة الأردنية وشهادة TÜV.',
      'كابلات السويدي (إقليمي نخب أول) و Tofel (صيني معتمد اقتصادي) بمقاطع 4 مم² و 6 مم².',
    ],
    datasheetChecksAr: [
      'نحاس أحمر مطلي بالقصدير (Tinned Copper Class 5) لمقاومة الأكسدة والرطوبة',
      'عزل مزدوج XLPO / LS0H مقاوم للأشعة فوق البنفسجية (UV) حتى حرارة 120°C',
      'جهد تحمل 1500V DC وفق معيار EN 50618 / IEC 62930',
    ],
    architectureNeed: {
      on_grid: {
        level: 'mandatory',
        levelLabelAr: 'إلزامي (4 أو 6 مم²)',
        noteAr: 'اختر 6 مم² عند طول المسار لتقليل الفقد الكهربائي في أنظمة On-Grid.',
      },
      hybrid: {
        level: 'mandatory',
        levelLabelAr: 'إلزامي + كابل بطارية',
        noteAr: 'يشمل كابلات الألواح (4/6 مم²) وكابلات البطارية المرن (25–50 مم² LV أو 6 مم² HV).',
      },
      off_grid: {
        level: 'mandatory',
        levelLabelAr: 'إلزامي (يفضل 6 مم²)',
        noteAr: 'مقطع 6 مم² يقلل الهبوط الحراري ويزيد كفاءة شحن البطاريات.',
      },
    },
    getSizedSpecAr: (ctx) => {
      const panelCableMm2 = ctx.systemSizeKwp <= 6 ? 4 : 6;
      const stringsCount = Math.max(1, Math.ceil(ctx.panelCount / 12));
      const estDcMeters = stringsCount * 36;
      const batSpec =
        ctx.architecture !== 'on_grid'
          ? ctx.batteryKwh >= 20
            ? ' + كابل بطارية HV 6 مم²'
            : ` + كابل بطارية LV ${ctx.batteryKwh >= 15 ? '35–50' : '25'} مم²`
          : '';
      return {
        recommendedSpecAr: `Top Cable أو Cableco مقطع ${panelCableMm2} مم² (Tinned Copper Class 5 · XLPO/LS0H · 1500V DC · EN 50618)${batSpec}`,
        estimatedQtyAr: `~${estDcMeters} متر (أحمر + أسود لـ ${stringsCount} سلسلة)`,
        sizingRuleAr: 'اختر 6 مم² إذا تجاوز طول المسار 20م لضمان فقد جهد < 1.5%',
      };
    },
  },
  {
    id: 'ac-power-cables',
    categoryId: 'cables_connectors',
    titleAr: 'كابلات التيار المتردد (AC Cables)',
    englishName: 'XLPE / PVC Copper AC Cable',
    roleSummaryAr:
      'نقل الكهرباء الخارجة من العاكس إلى لوحة التوزيع المنزلية أو شبكة الكهرباء.',
    jordanMarketTypesAr: [
      'كابلات نحاس Cableco / السويدي / مسكو بمقاطع 3×4 مم² أو 3×6 مم² لأنظمة 1 فاز (3.6–5 kW).',
      'كابلات نحاس 4×6 مم² أو 4×10 مم² أو 4×16 مم² لأنظمة 3 فاز السكنية الكبيرة والتجارية (6–25 kW).',
    ],
    datasheetChecksAr: [
      'نحاس نقي 100% بمقطع يتناسب مع تيار العاكس وطول المسار حتى الطبلون',
      'فصل مسار AC عن مسار DC في مواسير مستقلة',
    ],
    architectureNeed: {
      on_grid: {
        level: 'mandatory',
        levelLabelAr: 'إلزامي',
        noteAr: 'يربط العاكس بطبلون الكهرباء والعداد ثنائي الاتجاه.',
      },
      hybrid: {
        level: 'mandatory',
        levelLabelAr: 'إلزامي (خط Grid + خط Backup)',
        noteAr: 'كابل من العاكس للشبكة وكابل منفصل لأحمال الطوارئ Backup.',
      },
      off_grid: {
        level: 'mandatory',
        levelLabelAr: 'إلزامي (للوحة الأحمال)',
        noteAr: 'يربط مخرج العاكس بلوحة توزيع الأحمال المعزولة فقط.',
      },
    },
    getSizedSpecAr: (ctx) => {
      let acSpec = 'كابل نحاس 3×6 مم² (1 فاز)';
      if (ctx.isThreePhase) {
        acSpec =
          ctx.inverterCapacityKw >= 15
            ? 'كابل نحاس 4×10 مم² أو 4×16 مم² (3 فاز)'
            : 'كابل نحاس 4×6 مم² (3 فاز)';
      } else if (ctx.inverterCapacityKw <= 3.6) {
        acSpec = 'كابل نحاس 3×4 مم² إلى 3×6 مم² (1 فاز)';
      }
      return {
        recommendedSpecAr:
          ctx.architecture === 'hybrid'
            ? `${acSpec} لخط الشبكة + خط أحمال الطوارئ`
            : acSpec,
        estimatedQtyAr: '~15 إلى 25 متر حسب بعد العاكس عن الطبلون',
        sizingRuleAr: `ملائم لخرج عاكس ${ctx.inverterCapacityKw} kW (${ctx.isThreePhase ? '3 فاز' : '1 فاز'})`,
      };
    },
  },
  {
    id: 'mc4-and-conduits',
    categoryId: 'cables_connectors',
    titleAr: 'موصلات Stäubli MC4 الأصلية ومواسير الحماية',
    englishName: 'Stäubli MC4 (< 0.35 mΩ, IP68) & Conduits',
    roleSummaryAr:
      'ضمان توصيل محكم منخفض المقاومة بين الألواح والكابلات وحماية المسارات من الشمس والمياه.',
    jordanMarketTypesAr: [
      'موصلات Stäubli (Multi-Contact) السويسرية الأصلية: مقاومة تلامس < 0.35 mΩ وحماية IP68 لمنع سخونة أو احتراق الوصلات.',
      'مواسير UV-PVC ثقيل 25–32 مم أو مواسير معدنية مجلفنة EMT لحماية الكابلات من الأشعة فوق البنفسجية.',
      'جسور كابلات مجلفنة على الساخن (HDG Cable Tray) للمشاريع التجارية ≥ 15 kWp.',
    ],
    datasheetChecksAr: [
      'موصلات Stäubli أصلية بمقاومة تلامس < 0.35 mΩ ودرجة حماية IP68',
      'كبس الموصلات بمكبس MC4 المعاير ورفعها أسفل إطار الألواح بعيداً عن تجمع المياه',
    ],
    architectureNeed: {
      on_grid: {
        level: 'mandatory',
        levelLabelAr: 'إلزامي',
        noteAr: 'معظم أعطال السلاسل وحرائق الأسطح تنتج عن استخدام موصلات MC4 مقلّدة رخيصة.',
      },
      hybrid: {
        level: 'mandatory',
        levelLabelAr: 'إلزامي',
        noteAr: 'إلزامي لربط الألواح مع ترانكات منظمة لكابلات البطارية والـ BMS.',
      },
      off_grid: {
        level: 'mandatory',
        levelLabelAr: 'إلزامي',
        noteAr: 'مواسير EMT تحمي الأسلاك في المزارع والبادية من القوارض والحرارة.',
      },
    },
    getSizedSpecAr: (ctx) => {
      const mc4Pairs = Math.max(2, Math.ceil(ctx.panelCount / 12) * 2 + 2);
      const conduitMeters = Math.max(15, Math.round(ctx.panelCount * 1.4));
      return {
        recommendedSpecAr:
          ctx.systemSizeKwp >= 15
            ? 'موصلات Stäubli MC4 أصلية (<0.35 mΩ, IP68) + جسر كابلات HDG ومواسير EMT'
            : 'موصلات Stäubli MC4 أصلية (<0.35 mΩ, IP68) + مواسير UV-PVC ثقيل 25 مم / EMT',
        estimatedQtyAr: `${mc4Pairs} أزواج Stäubli MC4 + ~${conduitMeters} متر مواسير`,
        sizingRuleAr: 'كبس MC4 بمكبس خاص مع عمل حلقات تنقيط Drip Loops',
      };
    },
  },

  // 4. Protection & Distribution
  {
    id: 'dc-combiner-and-breakers',
    categoryId: 'protection_distribution',
    titleAr: 'صناديق التجميع وقواطع DC/AC (ABB / Schneider / Legrand / Chint)',
    englishName: 'DC Combiner Box, DC/AC Breakers & Battery MCCB',
    roleSummaryAr:
      'تجميع السلاسل وفصل الدوائر بأمان أثناء الصيانة وحمايتها من زيادة التيار والقوس الكهربائي.',
    jordanMarketTypesAr: [
      'الفئة الأوروبية (نخب أول): ABB (الأكثر اعتماداً في الأردن) و Schneider Electric و Legrand — قدرة قطع 6kA–10kA وإخماد قوس DC حتى 1000V DC.',
      'الفئة الاقتصادية: CHNT (Chint) و BENY و Suntree — مقبولة للأنظمة المنزلية الصغيرة شريطة أن تكون مخصصة للتيار المستمر (DC) ومطابقة لمعيار IEC 60947-2.',
      'صندوق تجميع DC IP65 بفيوزات 1000V DC (15A gPV) + قاطع بطارية عالي الأمبير (MCCB 125A–200A) للأنظمة الهجينة والمستقلة.',
    ],
    datasheetChecksAr: [
      'قدرة قطع القاطع: 6kA – 10kA مع إخماد القوس الكهربائي للتيار المستمر (1000V DC)',
      'التأكد من مطابقة معيار IEC 60947-2 وعدم استخدام قاطع AC على خطوط DC',
      'قاطع بطارية DC عالي الأمبير (MCCB 125A–200A) في الأنظمة الهجينة والمستقلة',
    ],
    architectureNeed: {
      on_grid: {
        level: 'mandatory',
        levelLabelAr: 'إلزامي (ABB/Schneider موصى به)',
        noteAr: 'قواطع DC 1000V للألواح + قواطع AC + قاطع تسريب أرضي RCD.',
      },
      hybrid: {
        level: 'mandatory',
        levelLabelAr: 'إلزامي + قاطع بطارية 125A–200A',
        noteAr: 'يجب إضافة قاطع DC عالي الأمبير (MCCB 125A–200A) لحماية خط البطارية 48V.',
      },
      off_grid: {
        level: 'mandatory',
        levelLabelAr: 'إلزامي (DC + بطارية + أحمال)',
        noteAr: 'فصل آمن بين الألواح والبطارية والعاكس والأحمال.',
      },
    },
    getSizedSpecAr: (ctx) => {
      const stringsCount = Math.max(1, Math.ceil(ctx.panelCount / 12));
      const acBreakerAmp = ctx.isThreePhase
        ? ctx.inverterCapacityKw >= 15
          ? '40A–63A (3P+N)'
          : '25A–32A (3P+N)'
        : ctx.inverterCapacityKw >= 5
          ? '32A (2P)'
          : '25A (2P)';
      const batteryProtection =
        ctx.architecture !== 'on_grid'
          ? ` + قاطع بطارية DC MCCB (${ctx.batteryKwh >= 15 ? '200A' : '125A'})`
          : '';
      return {
        recommendedSpecAr: `لوحة DC IP65 (ABB / Schneider / Suntree لـ ${stringsCount} سلسلة بقدرة قطع 6–10kA و1000V DC) + قاطع AC ${acBreakerAmp} (ABB/Schneider)${batteryProtection}`,
        estimatedQtyAr: 'لوحة حماية DC + لوحة حماية AC',
        sizingRuleAr: 'معيار IEC 60947-2 مع تيار أمان 1.25× أقصى تيار',
      };
    },
  },
  {
    id: 'spd-surge-and-ats',
    categoryId: 'protection_distribution',
    titleAr: 'مانعات الصواعق ولوحة التوزيع والتحويل (DEHN / Phoenix / ABB / Suntree)',
    englishName: 'DC/AC Surge Protection Devices & Bypass ATS',
    roleSummaryAr:
      'حماية العاكس والألواح والأجهزة المنزلية من طفرات الجهد والصواعق وتنظيم تحويل الأحمال.',
    jordanMarketTypesAr: [
      'نخب أول ألماني وأوروبي: DEHN و Phoenix Contact (الأقوى ألمانياً)، تليها ABB و Schneider Electric.',
      'الفئة الاقتصادية: Suntree (مقبولة منزلياً مع توفر خراطيش غيار).',
      'لوحة توزيع فرعية + مفتاح تحويل يدوي Bypass (I-0-II) و ATS مع ربط N-PE Bonding للأنظمة الهجينة.',
    ],
    datasheetChecksAr: [
      'Type 2 للمنازل المحمية و Type 1+2 للمناطق المرتفعة والمكشوفة',
      'الجهد الاسمي: 600V أو 1000V DC لخطوط الألواح، و 275V AC (أو 400V لـ 3 فاز) لخطوط الشبكة',
      'وجود خراطيش قابلة للاستبدال ومؤشر حالة بصري (أخضر سليم / أحمر تالف)',
    ],
    architectureNeed: {
      on_grid: {
        level: 'mandatory',
        levelLabelAr: 'إلزامي (DC + AC SPD)',
        noteAr: 'شرط حماية أساسي أمام شركات التوزيع لحماية العاكس والعداد.',
      },
      hybrid: {
        level: 'mandatory',
        levelLabelAr: 'إلزامي + لوحة Bypass (I-0-II)',
        noteAr: 'إضافة لوحة Bypass وفصل أحمال الطوارئ تتيح الصيانة دون فصل الكهرباء عن المنزل.',
      },
      off_grid: {
        level: 'mandatory',
        levelLabelAr: 'إلزامي (يفضل Type 1+2)',
        noteAr: 'ضروري في المزارع والمرتفعات المكشوفة لحماية الإنفيرتر من الصواعق.',
      },
    },
    getSizedSpecAr: (ctx) => {
      const spdSpec = ctx.isThreePhase
        ? 'DEHN / Phoenix / ABB: DC SPD 1000V DC + AC SPD 400V (275V/فاز)'
        : 'DEHN / ABB / Suntree: DC SPD 600V–1000V DC + AC SPD 275V AC';
      return {
        recommendedSpecAr:
          ctx.architecture === 'hybrid'
            ? `${spdSpec} (خراطيش بمؤشر أخضر/أحمر) + لوحة Bypass (I-0-II) و N-PE`
            : `${spdSpec} (Type 2 للمباني المحمية أو Type 1+2 للمكشوفة)`,
        estimatedQtyAr: ctx.architecture === 'hybrid' ? '2 SPD + لوحة Bypass/ATS' : '2 SPD (DC + AC)',
        sizingRuleAr: 'مؤشر الحالة الأخضر يعني جاهزية الحماية والأحمر يوجب استبدال الخرطوشة',
      };
    },
  },

  // 5. Earthing / Grounding
  {
    id: 'earthing-system',
    categoryId: 'earthing_grounding',
    titleAr: 'منظومة التأريض وأقطاب التفريغ (Furse / OBO Bettermann)',
    englishName: 'Copper Earthing Rod (< 5 Ω) & 16mm² Conductor',
    roleSummaryAr:
      'تفريغ الشحنات الزائدة وتفعيل مانعات الصواعق وتحقيق شرط الفحص الفني لشركات الكهرباء.',
    jordanMarketTypesAr: [
      'قضبان تأريض من النحاس الصلب أو الفولاذ المغلفن بالنحاس (قطر 12–16 مم بطول 1.5–2 متر) من Furse أو OBO Bettermann أو تصنيع محلي معتمد.',
      'موصلات نحاسية معزولة (أخضر/أصفر) بمقطع 16 مم² لربط الهيكل والقواطع ومانعات الصواعق ببئر التأريض.',
      'مرابط تأريض الألواح (Grounding Lugs) + وردات مسننة SS304 + مادة Bentonite للتربة الصخرية الجافة.',
    ],
    datasheetChecksAr: [
      'قطر قضيب التأريض 12–16 مم وطوله 1.5–2 متر مع منهول فحص',
      'كابل تأريض نحاسي معزول (أخضر/أصفر) مقطع 16 مم²',
      'الشرط الفني في الأردن (JEPCO / IDECO / EDCO): مقاومة بئر التأريض أقل من 5 أوم (< 5 Ω)',
    ],
    architectureNeed: {
      on_grid: {
        level: 'mandatory',
        levelLabelAr: 'إلزامي (< 5 Ω شرط الربط)',
        noteAr: 'لا توافق JEPCO أو IDECO أو EDCO على تركيب العداد ثنائي الاتجاه إذا تجاوزت المقاومة 5 أوم.',
      },
      hybrid: {
        level: 'mandatory',
        levelLabelAr: 'إلزامي (< 5 Ω + N-PE)',
        noteAr: 'يشمل تأريض البطاريات والهيكل وتفعيل ربط المحايد بالأرضي في وضع العزل.',
      },
      off_grid: {
        level: 'mandatory',
        levelLabelAr: 'إلزامي (< 5 Ω)',
        noteAr: 'يحمى الأجهزة والمضخات من الصواعق والتسرب الأرضي في المزارع.',
      },
    },
    getSizedSpecAr: (ctx) => {
      const wireMm2 = ctx.systemSizeKwp >= 15 ? '16–35' : '16';
      const lugsQty = Math.max(4, Math.ceil(ctx.panelCount / 2) + 4);
      return {
        recommendedSpecAr: `قضيب نحاسي/مغلفن 12–16 مم × 1.5–2م (Furse / OBO / محلي معتمد) + كابل نحاس معزول أخضر/أصفر ${wireMm2} مم² + ${lugsQty} مرابط Lugs`,
        estimatedQtyAr: 'منظومة تأريض متكاملة مع منهول فحص',
        sizingRuleAr: 'شرط شركات التوزيع الأردنية: مقاومة بئر التأريض < 5 أوم',
      };
    },
  },

  // 6. Metering & Monitoring
  {
    id: 'bidirectional-meter-and-ct',
    categoryId: 'metering_monitoring',
    titleAr: 'العداد ثنائي الاتجاه أو جهاز التحكم بالتصدير (Smart Meter / CT)',
    englishName: 'Bi-Directional Net-Billing Meter & CT Clamp',
    roleSummaryAr:
      'قياس الطاقة المصدرة والمستجرة وفق صافي الفوترة أو ضبط العاكس على عدم التصدير (Zero-Export).',
    jordanMarketTypesAr: [
      'العداد ثنائي الاتجاه الرقمي المعتمد من JEPCO / IDECO / EDCO (1 فاز أو 3 فاز) لنظام صافي الفوترة.',
      'جهاز قياس ذكي مع محول تيار (Smart Meter + CT Clamp) في الأنظمة الهجينة لتوجيه الفائض للبطاريات أولاً.',
    ],
    datasheetChecksAr: [
      'تطابق قدرة العاكس مع حدود اشتراك 1 فاز (حتى 3.6–5 kW) أو التحويل لـ 3 فاز',
      'تركيب حساس CT في الاتجاه الصحيح عند القاطع الرئيسي لمنع أخطاء القراءة',
    ],
    architectureNeed: {
      on_grid: {
        level: 'mandatory',
        levelLabelAr: 'إلزامي من شركة التوزيع',
        noteAr: 'يُركّب بعد الفحص الفني ونجاح اختبار التأريض < 5 أوم.',
      },
      hybrid: {
        level: 'mandatory',
        levelLabelAr: 'إلزامي (عداد + حساس CT)',
        noteAr: 'حساس CT أساسي لإدارة الشحن والتفريغ ومنع السحب الليلي غير الضروري.',
      },
      off_grid: {
        level: 'not_required',
        levelLabelAr: 'غير مطلوب',
        noteAr: 'النظام المستقل لا يرتبط بشبكة الكهرباء العامة.',
      },
    },
    getSizedSpecAr: (ctx) => {
      if (ctx.architecture === 'off_grid') {
        return {
          recommendedSpecAr: 'غير مطلوب (النظام معزول عن شبكة الكهرباء)',
          estimatedQtyAr: '0',
          sizingRuleAr: 'توزيع الأحمال وإدارة الشحن تتم داخلياً عبر العاكس',
        };
      }
      return {
        recommendedSpecAr:
          ctx.architecture === 'hybrid'
            ? `عداد ${ctx.utilityShortName} ثنائي الاتجاه (${ctx.isThreePhase ? '3 فاز' : '1 فاز'}) + Smart Meter / CT للعاكس الهجين`
            : `عداد ${ctx.utilityShortName} ثنائي الاتجاه (${ctx.isThreePhase ? '3 فاز' : '1 فاز'}) لصافي الفوترة`,
        estimatedQtyAr: ctx.architecture === 'hybrid' ? 'عداد شبكة + طقم CT' : '1 عداد معتمد',
        sizingRuleAr: `متوافق مع حدود اشتراك ${ctx.isThreePhase ? '3 فاز' : '1 فاز'} لدى ${ctx.utilityShortName}`,
      };
    },
  },
  {
    id: 'monitoring-telemetry',
    categoryId: 'metering_monitoring',
    titleAr: 'أدوات المراقبة والقياس الذكية واتصال الـ BMS',
    englishName: 'Wi-Fi/4G Logger & BMS Communication Cable',
    roleSummaryAr:
      'متابعة الإنتاج اللحظي واكتشاف الغبار والأعطال ومراقبة حالة وصحة البطارية.',
    jordanMarketTypesAr: [
      'وحدة اتصال Wi-Fi / LAN / 4G Dongle متصلة بتطبيقات المراقبة (Solarman / FusionSolar / ShinePhone).',
      'كابل اتصال BMS (بروتوكول CAN/RS485) لإلزام التزامن الذكي بين بطاريات الليثيوم والعاكس الهجين.',
    ],
    datasheetChecksAr: [
      'التأكد من وجود كابل BMS الأصلي المرفق بين البطارية والعاكس في الأنظمة الهجينة',
      'ربط وحدة Wi-Fi بشبكة المنزل لمراقبة جهد السلاسل وحرارة العاكس',
    ],
    architectureNeed: {
      on_grid: {
        level: 'conditional',
        levelLabelAr: 'موصى به جداً (Wi-Fi Logger)',
        noteAr: 'ينبّه فوراً عند انخفاض الإنتاج بسبب الغبار أو فصل قاطع.',
      },
      hybrid: {
        level: 'mandatory',
        levelLabelAr: 'إلزامي (Wi-Fi + كابل BMS)',
        noteAr: 'بدون كابل اتصال BMS لن يقرأ العاكس نسبة الشحن الحقيقية وقد تتلف البطارية.',
      },
      off_grid: {
        level: 'mandatory',
        levelLabelAr: 'موصى به / BMS إلزامي لليثيوم',
        noteAr: 'يفضل وحدة 4G أو شاشة داخلية لمتابعة مستوى شحن البطارية في المواقع البعيدة.',
      },
    },
    getSizedSpecAr: (ctx) => ({
      recommendedSpecAr:
        ctx.architecture === 'on_grid'
          ? 'وحدة Wi-Fi / LAN Logger لمراقبة الإنتاج وتنبيهات الصيانة'
          : 'وحدة Wi-Fi / 4G Logger + كابل اتصال BMS (CAN / RS485) بين البطارية والعاكس',
      estimatedQtyAr: ctx.architecture === 'on_grid' ? '1 وحدة Logger' : '1 وحدة Logger + 1 كابل BMS',
      sizingRuleAr: 'مراجعة أسبوعية للكشف المبكر عن الحاجة لتنظيف الألواح',
    }),
  },
];

function escapeCsvCell(value: string): string {
  const normalized = value.replace(/\r?\n/g, ' ').replace(/"/g, '""');
  return `"${normalized}"`;
}

export function buildBosMarketCsv(ctx: BosDynamicContext): string {
  const summaryHeader = [
    'المكون الأساسي',
    'أشهر العلامات التجارية في الأردن',
    'تصنيف الجودة السائد',
    'المعايير والشهادات المطلوبة محلياً',
    'ملاحظات فنية للسوق الأردني',
  ];
  const summaryRows = JORDAN_BOS_MARKET_SUMMARY_ROWS.map((row) => [
    row.componentAr,
    row.brandsAr,
    row.qualityTierAr,
    row.standardsAr,
    row.notesAr,
  ]);

  const sheet1Header = [
    'الفئة',
    'النوع / الماركة المتوفرة في الأردن',
    'المنشأ / التوفر',
    'التصنيف والجودة',
    'المواصفات الفنية (Datasheet Specs)',
    'الاستخدام الموصى به في الأردن',
  ];
  const sheet1Rows = JORDAN_MARKET_DATASHEET_CATALOG.map((item) => [
    item.sheetCategoryLabelAr,
    item.brandOrTypeAr,
    item.originAr,
    item.qualityTierLabelAr,
    item.datasheetSpecsAr,
    item.jordanAvailabilityAndUseAr,
  ]);

  const sheet2Header = [
    'القطعة التكميلية (BOS)',
    'الاحتياج للنظام المختار',
    'المواصفة المقترحة لحجم نظامك',
    'الكمية التقديرية',
    'ضابط التحجيم',
  ];
  const sheet2Rows = BOS_COMPONENTS.map((comp) => {
    const need = comp.architectureNeed[ctx.architecture];
    const sized = comp.getSizedSpecAr(ctx);
    return [
      comp.titleAr,
      need.levelLabelAr,
      sized.recommendedSpecAr,
      sized.estimatedQtyAr,
      sized.sizingRuleAr,
    ];
  });

  const batteryHeader = [
    'الشركة والموديل',
    'تصنيف السوق الأردني',
    'الكيمياء والجهد الاسمي',
    'السعة الاسمية',
    'السعة الفعلية و DoD',
    'تيار / قدرة الشحن والتفريغ',
    'العمر التشغيلي (Cycles)',
    'الحماية (IP) وحرارة التشغيل',
    'الأبعاد (مم) والوزن',
    'الاتصال والإنفرترات المتوافقة',
    'الشهادات ورابط ورقة البيانات الرسمية',
  ];
  const batteryRows = JORDAN_BATTERY_OFFICIAL_DATASHEETS.map((b) => [
    `${b.brand} ${b.model}`,
    b.tierJordanMarketAr,
    `${b.chemistryAr} — ${b.nominalVoltageAr}`,
    b.nominalEnergyAr,
    `${b.usableEnergyAr} (DoD ${b.dodPercentAr})`,
    b.chargeDischargeRateAr,
    b.cycleLifeAr,
    `${b.ipRatingAndInstallAr} | ${b.operatingTempAr}`,
    `${b.dimensionsMmAr} مم | ${b.weightKgAr}`,
    `${b.communicationAr} | ${b.compatibleInvertersAr}`,
    `${b.certificationsAr} | ${b.officialDatasheetUrl}`,
  ]);

  const lines = [
    summaryHeader.map(escapeCsvCell).join(','),
    ...summaryRows.map((r) => r.map(escapeCsvCell).join(',')),
    '',
    sheet1Header.map(escapeCsvCell).join(','),
    ...sheet1Rows.map((r) => r.map(escapeCsvCell).join(',')),
    '',
    sheet2Header.map(escapeCsvCell).join(','),
    ...sheet2Rows.map((r) => r.map(escapeCsvCell).join(',')),
    '',
    batteryHeader.map(escapeCsvCell).join(','),
    ...batteryRows.map((r) => r.map(escapeCsvCell).join(',')),
  ];

  return `\uFEFF${lines.join('\r\n')}`;
}

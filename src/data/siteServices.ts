export type SiteServiceId =
  | 'calculator'
  | 'pro-calculator'
  | 'engineer'
  | 'bos-components'
  | 'report'
  | 'distribution'
  | 'news'
  | 'faq'
  | 'methodology';

export interface SiteServiceItem {
  id: SiteServiceId;
  orderLabel: string;
  titleAr: string;
  shortLabelAr: string;
  capabilitiesLineAr: string;
  summaryAr: string;
  outcomeAr: string;
  featured?: boolean;
}

export const SITE_SERVICES: SiteServiceItem[] = [
  {
    id: 'calculator',
    orderLabel: '01',
    titleAr: 'الحاسبة الشمسية الفورية وتقويم الصيانة',
    shortLabelAr: 'الحاسبة الفورية',
    capabilitiesLineAr: 'التحجيم الفوري · خريطة السطح · محاكي الظلال · جدول الصيانة',
    summaryAr:
      'أدخل فاتورتك الشهرية أو استهلاكك بالكيلوواط لتحصل على سعة الألواح والعاكس، العائد لـ 25 عاماً، تحليل السطح عبر القمر الصناعي، وجدول صيانة دوري مخصص لمناخ محافظتك.',
    outcomeAr: 'تقدير السعة والعائد وخطة الصيانة',
    featured: true,
  },
  {
    id: 'engineer',
    orderLabel: '02',
    titleAr: 'نظام المهندس الشمسي المتكامل',
    shortLabelAr: 'نظام المهندس',
    capabilitiesLineAr: '5 مراحل هندسية · الطقس والـ Voc · بطاريات LV/HV · جدول الكميات BOQ',
    summaryAr:
      'مسار هندسي احترافي من 5 مراحل يغطي المعاينة الميدانية بالخرائط، حسابات السلاسل والجهد البارد، مقارنة الماركات والوكلاء في الأردن، جدول الكميات التفصيلي، وملف التراخيص.',
    outcomeAr: 'تصميم هندسي متكامل وجدول كميات',
    featured: true,
  },
  {
    id: 'pro-calculator',
    orderLabel: '03',
    titleAr: 'الحاسبة الهندسية والمالية المتطورة',
    shortLabelAr: 'الحاسبة المتطورة',
    capabilitiesLineAr: 'شرائح التعرفة الأردنية · مقارنة On-Grid و Hybrid و Off-Grid',
    summaryAr:
      'محرك حسابي مستقل لإعداد تقديرات هندسية عالية الدقة للقطاعات السكنية والتجارية والصناعية (بمعامل أداء PR = 81% وبيانات PVGIS 5.3 / Global Solar Atlas)، مع مقارنة الأنظمة المتصلة والهجينة والمستقلة.',
    outcomeAr: 'تحليل الشرائح وأنماط التشغيل',
  },
  {
    id: 'bos-components',
    orderLabel: '04',
    titleAr: 'مكونات النظام التكميلية واحتياجاته',
    shortLabelAr: 'مكونات النظام BOS',
    capabilitiesLineAr: 'الهياكل · الكابلات · القواطع و SPD · التأريض · العدادات',
    summaryAr:
      'دليل تفصيلي للقطع الميكانيكية والكهربائية التكميلية (BOS) المتوفرة في السوق الأردني ومواصفاتها الفنية المعتمدة حسب نوع النظام (متصل/هجين/مستقل) وقدرته وطبيعة السقف.',
    outcomeAr: 'المواصفات والكميات حسب نظامك',
  },
  {
    id: 'report',
    orderLabel: '05',
    titleAr: 'التقارير الهندسية المفصلة ومعايير الجودة',
    shortLabelAr: 'التقارير ومعايير الجودة',
    capabilitiesLineAr: 'تقرير A4 PDF · تحليل الحساسية · قائمة الاستلام QA/QC',
    summaryAr:
      'استعرض منهجية الإشراف الهندسي المستقل ومكونات دراسة الجدوى الكاملة (7 صفحات)، ومعاينة أو تحميل تقرير المشروع الموثق بصيغة A4.',
    outcomeAr: 'دراسة جدوى موثقة للطباعة والتعاقد',
  },
  {
    id: 'distribution',
    orderLabel: '06',
    titleAr: 'دليل شركات التوزيع والمحافظات الـ 12',
    shortLabelAr: 'شركات التوزيع',
    capabilitiesLineAr: 'JEPCO · IDECO · EDCO · حدود 1 فاز و 3 فاز',
    summaryAr:
      'تعرّف على شركة الكهرباء المسؤولة عن محافظتك، خطوات تقديم معاملة الربط على الشبكة، وساعات الذروة الشمسية وزاوية الميل المثلى لكل محافظة.',
    outcomeAr: 'متطلبات الربط وبيانات المحافظات',
  },
  {
    id: 'news',
    orderLabel: '07',
    titleAr: 'أخبار واكتشافات الطاقة الشمسية اليومية',
    shortLabelAr: 'أخبار واكتشافات',
    capabilitiesLineAr: 'نشرة يومية محدثة · مشاريع الأردن · أبحاث الخلايا العالمية',
    summaryAr:
      'متابعة يومية لأبرز تطورات الطاقة المتجددة في المملكة الأردنية الهاشمية وأحدث الابتكارات العلمية في كفاءة الألواح وتخزين الطاقة.',
    outcomeAr: 'نشرة أخبار وعلوم الطاقة الشمسية',
  },
  {
    id: 'faq',
    orderLabel: '08',
    titleAr: 'الأسئلة الشائعة والأدلة الإرشادية',
    shortLabelAr: 'الأسئلة الشائعة',
    capabilitiesLineAr: 'صافي الفوترة · الغبار والشتاء · الضمانات والتأريض',
    summaryAr:
      'إجابات هندسية وقانونية واضحة حول صافي الفوترة، مساحات الأسطح، تأثير الغبار والبرد، وكيفية فحص النظام قبل الاستلام.',
    outcomeAr: 'إجابات موثقة لكل الاستفسارات',
  },
  {
    id: 'methodology',
    orderLabel: '09',
    titleAr: 'كيف نحسب النتائج؟ (المعادلات والمنهجية)',
    shortLabelAr: 'كيف نحسب النتائج؟',
    capabilitiesLineAr: 'Energy = kWp × PSH × 365 × PR · PSH · التدهور · التعرفة',
    summaryAr:
      'شرح شفاف لجميع المعادلات الفيزيائية والمالية المستخدمة في الحاسبة، ساعات الذروة (PSH)، معدل التدهور، شرائح التعرفة، ومقارنة الفاتورة بدون ومع النظام الشمسي.',
    outcomeAr: 'معادلات واضحة قابلة للتحقق الهندسي',
  },
];

export function findSiteServiceById(id: string | undefined): SiteServiceItem | null {
  if (!id) return null;
  return SITE_SERVICES.find((item) => item.id === id) ?? null;
}

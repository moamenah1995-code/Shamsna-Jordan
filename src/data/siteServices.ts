export type SiteServiceId =
  | 'calculator'
  | 'site-map'
  | 'pro-calculator'
  | 'battery-calculator'
  | 'tilt-optimizer'
  | 'engineer'
  | 'bos-components'
  | 'report'
  | 'distribution'
  | 'news'
  | 'pumping'
  | 'faq'
  | 'methodology';

export type AudienceTrack = 'visitor' | 'engineer';

export interface SiteServiceItem {
  id: SiteServiceId;
  orderLabel: string;
  audienceTrack: AudienceTrack;
  alsoForTrack?: AudienceTrack;
  audienceLabelAr: string;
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
    audienceTrack: 'visitor',
    audienceLabelAr: 'للزوار وأصحاب المنازل',
    titleAr: 'اعرف واحسب نظامك المناسب (الحاسبة السريعة)',
    shortLabelAr: 'احسب نظامك المناسب',
    capabilitiesLineAr: 'تقدير السعة · التكلفة المتوقعة · مدة الاسترداد · جدول الصيانة',
    summaryAr:
      'أدخل فاتورة الكهرباء الشهرية أو استهلاكك لتعرف فوراً حجم النظام المناسب لمنزلك، التكلفة المتوقعة في الأردن، التوفير الشهري، وخطة العناية الدورية.',
    outcomeAr: 'تقدير النظام والتكلفة خلال دقيقة',
    featured: true,
  },
  {
    id: 'site-map',
    orderLabel: '02',
    audienceTrack: 'visitor',
    alsoForTrack: 'engineer',
    audienceLabelAr: 'للزوار والمهندسين',
    titleAr: 'خرائط جوجل: تحديد الموقع والمنزل والسطح والاتجاهات',
    shortLabelAr: 'خرائط جوجل (الموقع والسطح)',
    capabilitiesLineAr: 'تحديد المنزل عبر GPS/البحث · قياس السطح · بوصلة الاتجاهات · Solar API & CSF',
    summaryAr:
      'حدّد منزلك أو موقع المشروع على صور الأقمار الصناعية في خرائط جوجل، واقرأ مساحة السطح وزوايا التوجيه (جنوب/شرق/غرب) والإجهاد المناخي وشركة الكهرباء تلقائياً.',
    outcomeAr: 'تحديد السطح والاتجاهات عبر خرائط جوجل',
    featured: true,
  },
  {
    id: 'bos-components',
    orderLabel: '03',
    audienceTrack: 'visitor',
    audienceLabelAr: 'للزوار وأصحاب المنازل',
    titleAr: 'القطع والمكونات المناسبة لنظامك',
    shortLabelAr: 'القطع المناسبة لنظامك',
    capabilitiesLineAr: 'الألواح · الإنفيرتر · الكابلات والتأريض · قائمة تدقيق المقاولين والتنبيهات الميدانية',
    summaryAr:
      'تعرّف بلغة واضحة على القطع الأساسية والتكميلية المناسبة لنظامك، مع قائمة تدقيق للمقاولين قابلة للطباعة وPDF، نصائح ما قبل التعاقد، وتنبيهات ميدانية خفية للسوق الأردني.',
    outcomeAr: 'قائمة القطع + تدقيق المقاولين PDF',
    featured: true,
  },
  {
    id: 'distribution',
    orderLabel: '04',
    audienceTrack: 'visitor',
    audienceLabelAr: 'للزوار وأصحاب المنازل',
    titleAr: 'خطوات وإجراءات التراخيص وشركات الكهرباء',
    shortLabelAr: 'إجراءات التراخيص والربط',
    capabilitiesLineAr: 'JEPCO · IDECO · EDCO · مخططات SLD المعتمدة · تعليمات EMRC للهجين',
    summaryAr:
      'دليل مبسط يوضح شركة الكهرباء المسؤولة عن محافظتك، الوثائق المطلوبة، مكتبة المخططات أحادية الخط (SLD)، وتحديثات الأنظمة الهجينة وتصدير الفائض حتى تركيب العداد ثنائي الاتجاه.',
    outcomeAr: 'خطوات الربط القانونية في محافظتك',
  },
  {
    id: 'faq',
    orderLabel: '05',
    audienceTrack: 'visitor',
    audienceLabelAr: 'للزوار وأصحاب المنازل',
    titleAr: 'الأسئلة الشائعة قبل تركيب النظام',
    shortLabelAr: 'الأسئلة الشائعة',
    capabilitiesLineAr: 'صافي الفوترة · الغبار والشتاء · المساحة المطلوبة · الضمانات',
    summaryAr:
      'إجابات مباشرة وواضحة حول استهلاك الشتاء، المساحة المطلوبة على السطح، الضمانات، وكيفية التأكد من جودة التركيب.',
    outcomeAr: 'إجابات واضحة لأهم الاستفسارات',
  },
  {
    id: 'engineer',
    orderLabel: '06',
    audienceTrack: 'engineer',
    audienceLabelAr: 'للمهندسين والمختصين',
    titleAr: 'نظام المهندس الشمسي المتكامل',
    shortLabelAr: 'نظام المهندس (5 مراحل)',
    capabilitiesLineAr: 'حساب Voc البارد · بطاريات LV/HV · مقارنة الوكلاء · جدول الكميات BOQ',
    summaryAr:
      'مسار تصميم هندسي احترافي من 5 مراحل يغطي المعاينة الميدانية بالخرائط، حسابات السلاسل والجهد البارد، مقارنة الماركات والوكلاء، وجدول الكميات BOQ.',
    outcomeAr: 'تصميم تنفيذي متكامل وجدول كميات',
    featured: true,
  },
  {
    id: 'pro-calculator',
    orderLabel: '07',
    audienceTrack: 'engineer',
    audienceLabelAr: 'للمهندسين والمختصين',
    titleAr: 'الحاسبة الهندسية والمالية المتطورة',
    shortLabelAr: 'الحاسبة الهندسية المتطورة',
    capabilitiesLineAr: 'شرائح التعرفة · مقارنة On-Grid / Hybrid / Off-Grid · PR ديناميكي (75%–85%)',
    summaryAr:
      'محرك حسابي مستقل للقطاعات السكنية والتجارية والصناعية (وفق بيانات PVGIS 5.3 و Global Solar Atlas) مع مقارنة تفصيلية لأنماط التشغيل.',
    outcomeAr: 'تحليل الشرائح وأنماط التشغيل',
  },
  {
    id: 'battery-calculator',
    orderLabel: '08',
    audienceTrack: 'engineer',
    audienceLabelAr: 'للمهندسين والمختصين',
    titleAr: 'حاسبة بطاريات الليثيوم (LiFePO4) للهجين والاستقلالية',
    shortLabelAr: 'حاسبة بطاريات الليثيوم',
    capabilitiesLineAr: 'تحجيم kWh & Ah · حاسبة أحمال بدء التشغيل Surge · LV 51.2V vs HV 400V · محاكاة 24 ساعة',
    summaryAr:
      'أداة مستقلة لتقدير سعة بطاريات الليثيوم، مع حاسبة متخصصة لأحمال بدء التشغيل (Surge) للمضخات والمكيفات للتأكد من قدرة العاكس والمولد الاحتياطي في الأنظمة الهجينة والمستقلة.',
    outcomeAr: 'تحجيم حزمة البطاريات والعاكس وتقرير PDF',
  },
  {
    id: 'tilt-optimizer',
    orderLabel: '09',
    audienceTrack: 'engineer',
    alsoForTrack: 'visitor',
    audienceLabelAr: 'للزوار والمهندسين',
    titleAr: 'حاسبة زاوية الميل المثلى حسب المحافظات (Tilt Angle)',
    shortLabelAr: 'زاوية الميل المثلى (Tilt)',
    capabilitiesLineAr: 'زاوية سنوية · موسمية (2/4 فصول) · منحنى الكفاءة · جميع المحافظات الـ 12',
    summaryAr:
      'أداة فلكية وهندسية متقدمة لحساب زاوية الميل المثالية للألواح الشمسية حسب محافظات الأردن الـ 12 لزيادة الكفاءة السنوية والتوليد بنسبة تصل إلى +8%.',
    outcomeAr: 'جدول الزوايا ورفع الكفاءة السنوية',
  },
  {
    id: 'methodology',
    orderLabel: '10',
    audienceTrack: 'engineer',
    audienceLabelAr: 'للمهندسين والمختصين',
    titleAr: 'المرجع الهندسي والمعادلات وبيانات PVGIS 5.3',
    shortLabelAr: 'المرجع والمعادلات الهندسية',
    capabilitiesLineAr: 'IEC 61724 · جداول الإشعاع · معامل الحرارة · تحليل الحساسية',
    summaryAr:
      'مرجع هندسي شامل للمعادلات الفيزيائية، تفصيل الفواقد (PR)، جداول ورسوم PVGIS 5.3، تأثير معامل الحرارة الصيفي، واشتراطات EMRC.',
    outcomeAr: 'منهجية قابلة للتحقق والتدقيق الهندسي',
  },
  {
    id: 'report',
    orderLabel: '11',
    audienceTrack: 'engineer',
    audienceLabelAr: 'للمهندسين والمختصين',
    titleAr: 'التقارير الهندسية المفصلة A4 ومعايير QA/QC',
    shortLabelAr: 'التقارير الهندسية PDF',
    capabilitiesLineAr: 'تقرير A4 (8 صفحات) · تحليل الظلال 3D · التدفقات لـ 25 سنة · قائمة الاستلام QA/QC',
    summaryAr:
      'معاينة وتحميل تقرير دراسة الجدوى الموثق بصيغة A4 مع تحليل الحساسية، مواصفات الحماية، وقوائم الفحص قبل استلام المشاريع.',
    outcomeAr: 'تقرير هندسي جاهز للاعتماد والتعاقد',
  },
  {
    id: 'news',
    orderLabel: '12',
    audienceTrack: 'engineer',
    audienceLabelAr: 'للزوار والمهندسين',
    titleAr: 'أخبار الطاقة الشمسية (الأردن والعالم) والمقالات العلمية (PV)',
    shortLabelAr: 'الأخبار والمقالات العلمية',
    capabilitiesLineAr: 'أخبار الأردن والعالم · مقالات فيزياء الخلايا · معادلات PR والتخزين',
    summaryAr:
      'قسم متكامل من جزئين: أخبار الطاقة المتجددة في الأردن والعالم، ومكتبة مقالات علمية مفيدة في علوم الطاقة الشمسية وأنظمة PV.',
    outcomeAr: 'أخبار القطاع + مقالات علمية محررة',
  },
  {
    id: 'pumping',
    orderLabel: '13',
    audienceTrack: 'visitor',
    audienceLabelAr: 'للزوار والمزارعين والمهندسين',
    titleAr: 'حاسبة الزراعة والضخ الشمسي في الأردن (الآبار والمزارع)',
    shortLabelAr: 'الضخ الشمسي والزراعة',
    capabilitiesLineAr: 'الأزرق · المفرق · الغور · مضخات AC VFD & DC · استرداد الديزل',
    summaryAr:
      'وحدة متخصصة لقطاع المزارع والآبار (خارج صافي الفوترة) تحسب الرفع الديناميكي TDH، قدرة المضخة وVFD، مصفوفة الألواح المقاومة للحرارة، الخزان التجميعي، وفترة الاسترداد مقابل مولدات الديزل.',
    outcomeAr: 'تصميم بئر ومضخة شمسية + PDF',
  },
];

export function findSiteServiceById(id: string | undefined): SiteServiceItem | null {
  if (!id) return null;
  return SITE_SERVICES.find((item) => item.id === id) ?? null;
}

export function getServicesByAudience(track: AudienceTrack): SiteServiceItem[] {
  return SITE_SERVICES.filter(
    (item) => item.audienceTrack === track || item.alsoForTrack === track
  );
}

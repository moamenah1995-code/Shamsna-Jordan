import React, { useMemo, useRef, useState } from 'react';
import { toJpeg } from 'html-to-image';
import { jsPDF } from 'jspdf';
import {
  CheckCircle2,
  Download,
  FileCheck2,
  FileText,
  Loader2,
  Printer,
  ShieldAlert,
  SlidersHorizontal,
  Zap,
} from 'lucide-react';
import { JORDAN_UTILITIES, type UtilityCompanyId } from '../data/jordanSolarData';
import { BRAND_LOGO_SRC } from './BrandLogo';

export type SldTemplateId = '1p_on_grid' | '3p_on_grid' | 'hybrid_lfp';

interface SldTemplateMeta {
  id: SldTemplateId;
  code: string;
  titleAr: string;
  capacityRangeAr: string;
  phaseAr: string;
  summaryAr: string;
  componentsListAr: Array<{
    tag: string;
    nameAr: string;
    specAr: string;
  }>;
  utilityNotes: Record<UtilityCompanyId, string[]>;
}

const SLD_TEMPLATES: SldTemplateMeta[] = [
  {
    id: '1p_on_grid',
    code: 'SLD-JO-1P-ONGRID',
    titleAr: 'مخطط نظام منزلي متصل بالشبكة (1 فاز)',
    capacityRangeAr: 'حتى 6.0 kWp DC / عاكس 5 kW AC',
    phaseAr: 'أحادي الطور (230V · 1P+N+PE)',
    summaryAr:
      'النموذج القياسي المعتمد للربط المنزلي على عداد 1 فاز بصافي الفوترة، مع حماية مزدوجة DC/AC وتأريض مستقل دون حاجة لتحويل العداد لـ 3 فاز.',
    componentsListAr: [
      {
        tag: 'PV-STR',
        nameAr: 'سلاسل الألواح الشمسية (N-Type / Half-Cut)',
        specAr: '1–2 سلسلة · كابل PV 6 mm² H1Z2Z2-K مزدوج العزل · Voc البارد < MPPT Max',
      },
      {
        tag: 'DC-SW / SPD',
        nameAr: 'قاطع عزل DC + مانع صواعق Type 2 DC',
        specAr: 'قواطع DC 1000V (16–25A لكل سلسلة) + SPD Type 2 (1000V DC, In 20kA)',
      },
      {
        tag: 'INV-1P',
        nameAr: 'عاكس متصل بالشبكة (On-Grid 5 kW)',
        specAr: 'IP65 · مضاد للجزيرة Anti-Islanding (IEC 62116 / VDE-AR-N 4105)',
      },
      {
        tag: 'AC-PROT',
        nameAr: 'قاطع AC ثنائي + مانع صواعق Type 2 AC',
        specAr: 'MCB 32A–40A Type C (2P) + SPD Type 2 (275V AC 1P+N) + ملصق تحذير ثنائي التغذية',
      },
      {
        tag: 'MTR-BI',
        nameAr: 'عداد صافي الفوترة ثنائي الاتجاه',
        specAr: 'يُركّب ويُختم من شركة التوزيع بعد اجتياز الفحص الفني ومقاومة التأريض < 5 Ω',
      },
    ],
    utilityNotes: {
      JEPCO: [
        'الحد الأقصى على عداد 1 فاز: عاكس 5 kW مع مصفوفة حتى 6.0 kWp (DC/AC ≤ 1.20) وفق استيعاب المحول.',
        'إلزامية تركيب قاطع عزل AC خارجي قابل للوصول بجانب العداد أو لوحة التوزيع الرئيسية مع ملصق "مصدر تغذية مزدوج".',
        'فحص مقاومة التأريض المستقل للهيكل والـ SPD بحيث لا تتجاوز 5 أوم، وبكابل نحاسي 16 mm².',
      ],
      IDECO: [
        'مطابقة جهد الدارة المفتوحة البارد عند 0°C إلى -2°C لحدود تحمل العاكس، وتقديم مخطط SLD مختوم.',
        'تثبيت مانعات الصواعق Type 2 على جانبي DC و AC داخل صندوق IP65 مستقل ومقروء.',
        'تأمين مفتاح فصل يدوي مرئي (Lockable AC Isolator) قبل العداد ثنائي الاتجاه.',
      ],
      EDCO: [
        'في المناطق الساحلية (العقبة) أو المرتفعة: إلزامية استخدام علب حماية IP65 ومرابط مقاومة للتآكل.',
        'تقديم تقرير اختبار فصل الجزيرة (Anti-Islanding Test) ومطابقة مواصفات العاكس لقائمة EDCO.',
        'فصل مسار كابلات DC عن AC في مجاري معدنية مؤرضة أو أنابيب PVC معزولة ومحمية من الشمس.',
      ],
    },
  },
  {
    id: '3p_on_grid',
    code: 'SLD-JO-3P-ONGRID',
    titleAr: 'مخطط نظام 3 فاز للفلل والمشاريع التجارية',
    capacityRangeAr: '10 kWp – 50 kWp / عاكس 3 فاز',
    phaseAr: 'ثلاثي الطور (400V · 3P+N+PE)',
    summaryAr:
      'مخطط هندسي معتمد للأنظمة المتوسطة والكبيرة (تجاوز 6.0 kWp) على عداد 3 فاز أو عداد CT/AMR التجاري مع توزيع متوازن على الأطوار الثلاثة.',
    componentsListAr: [
      {
        tag: 'PV-MPPT',
        nameAr: 'سلاسل متعددة على مداخل MPPT متوازنة',
        specAr: 'كابل PV 6 mm² لكل سلسلة · ترقيم القطبين (+/-) ومصاهر gPV 15A عند تجميع سلاسل متوازية',
      },
      {
        tag: 'DC-BOX',
        nameAr: 'صندوق حماية DC (Isolator + Type 2 SPD)',
        specAr: 'DC SPD Type 2 (1000V/1100V) لكل مدخل MPPT + مفتاح عزل DC 1000V 32A–40A',
      },
      {
        tag: 'INV-3P',
        nameAr: 'عاكس 3 فاز متوافق مع Grid Code الأردني',
        specAr: 'توازن الأطوار الثلاثة · ضبط معامل القدرة Cosφ وخصائص HVRT/LVRT و Anti-Islanding',
      },
      {
        tag: 'AC-MCCB',
        nameAr: 'قاطع رئيسي 4 أقطاب + مانع صواعق 3P+N',
        specAr: 'MCCB/MCB 4P حسب القدرة + SPD Type 2 (3P+N 275/440V) + كابل XLPE/NYY مسلح',
      },
      {
        tag: 'MTR-3P',
        nameAr: 'عداد 3 فاز ثنائي الاتجاه / محولات تيار CT',
        specAr: 'تحويل مباشر حتى ~60A–100A أو عداد CT/AMR للقدرات الأعلى بملف حماية متكامل',
      },
    ],
    utilityNotes: {
      JEPCO: [
        'يتطلب أي نظام فوق 6.0 kWp عداد 3 فاز وتقديم مخطط SLD مختوم من مهندس كهرباء/طاقة في نقابة المهندسين + شهادة فحص التأريض.',
        'ضرورة موازنة التوليد على الأطوار الثلاثة (L1/L2/L3) وإرفاق حسابات هبوط الجهد AC (< 1.5%).',
        'للأنظمة التجارية فوق 30–40 kW قد تُطلب دراسة تأثير على المحول ومحولات تيار CT معتمدة.',
      ],
      IDECO: [
        'التحقق المسبق من قدرة القاطع الرئيسي للمشترك وسعة المحول المغذي في الحي قبل التوريد.',
        'إلزامية وجود Emergency AC Disconnect Box مرئي بالقرب من لوحة العدادات الرئيسية.',
        'توثيق مقاطع كابلات AC (مثلاً 4×10 mm² أو 4×16 mm² النحاسية) على المخطط وفق المسافة.',
      ],
      EDCO: [
        'تطبيق متطلبات التحكم في التردد والجهد ومعامل القدرة وفق كود التوزيع الأردني على العواكس الثلاثية.',
        'إلزامية تأريض الهياكل المعدنية وشبك الحماية ومانعات الصواعق Type 2 بشبكة تأريض موحدة (< 5 Ω).',
        'إرفاق جدول الأحمال والفواصل وقيم القواطع الاسمية (kA Breaking Capacity) على المخطط.',
      ],
    },
  },
  {
    id: 'hybrid_lfp',
    code: 'SLD-JO-HYBRID-LFP',
    titleAr: 'مخطط نظام هجين مع بطارية LFP ومنفذ طوارئ',
    capacityRangeAr: '5 – 15 kW هجين + بطاريات 5–30 kWh',
    phaseAr: '1 فاز أو 3 فاز · معزول Backup/EPS + Zero Export',
    summaryAr:
      'نموذج الربط الهجين الآمن: يفصل أحمال الطوارئ (EPS) عن الشبكة لحظياً عند الانقطاع لحماية فنيي التوزيع، ويضم قاطع بطارية DC ومستشعر CT للتحكم بتصدير الفائض.',
    componentsListAr: [
      {
        tag: 'PV + DC',
        nameAr: 'مصفوفة الألواح + عزل DC + Type 2 SPD',
        specAr: 'حماية DC متكاملة على مداخل MPPT + تأريض الإطارات المعدنية',
      },
      {
        tag: 'BAT-LFP',
        nameAr: 'بنك بطاريات LiFePO4 + قاطع DC MCCB',
        specAr: 'LV 51.2V (كابل 35–50 mm² وقاطع DC 125–250A) أو HV 400V + اتصال BMS (CAN/RS485)',
      },
      {
        tag: 'INV-HYB',
        nameAr: 'عاكس هجين ثنائي المنافذ (Grid Port + EPS Port)',
        specAr: 'فصل مزدوج ميكانيكي/إلكتروني Anti-Islanding على منفذ Grid خلال < 20ms–2s',
      },
      {
        tag: 'CT-ZERO',
        nameAr: 'محول تيار CT / Smart Meter للتحكم بالتصدير',
        specAr: 'يُركّب مباشرة بعد عداد التوزيع لقياس التدفق لحظياً وتطبيق Zero Export أو حد التصدير',
      },
      {
        tag: 'EPS-ATS',
        nameAr: 'لوحة الأحمال الحرجة (Essential Loads) + Bypass',
        specAr: 'مفتاح تحويل صيانة يدوي (Manual Bypass) + قواطع تغذية الثلاجة والإنارة والراوتر',
      },
    ],
    utilityNotes: {
      JEPCO: [
        'يُمنع منعاً باتاً تفريغ البطارية باتجاه شبكة JEPCO؛ يُشترط تفعيل Anti-Islanding وضبط Zero Export / Battery Export Disable.',
        'فصل لوحة الأحمال الاحتياطية (EPS) بالكامل عن مسار الرجوع إلى الشبكة مع مفتاح Bypass ميكانيكي معتمد.',
        'إرفاق كتالوج العاكس الهجين وشهادات الحماية في ملف طلب صافي الفوترة أو تعديل النظام.',
      ],
      IDECO: [
        'إظهار موقع محول التيار (CT Clamp) واتجاه سهم القياس بدقة على المخطط الأحادي الخط.',
        'إلزامية قاطع فصل مخصص للبطارية (DC Battery Breaker/Fuse) مع تهوية وسلامة غرف البطاريات.',
        'تركيب مانعات Type 2 SPD على مدخل الشبكة ومنفذ الطوارئ EPS لضمان سلامة الأجهزة.',
      ],
      EDCO: [
        'يجب أن تكون الأنظمة الهجينة المربوطة بالشبكة معتمدة لدى EDCO وبإعدادات منع تصدير من البطارية.',
        'توثيق نظام التأريض المشترك (Equipotential Bonding) للعاكس وهياكل الألواح وحاوية البطاريات.',
        'توضيح قدرة الاستمرارية وقيم القواطع على جانبي Grid و Backup داخل المخطط المختوم.',
      ],
    },
  },
];

interface SldDynamicSpecs {
  is3P: boolean;
  acLineVoltage: number;
  acBreakerA: number;
  acCableMm2: number;
  earthingNoteEn: string;
  shadingTagEn: string;
}

interface SldSchematicSvgProps {
  templateId: SldTemplateId;
  templateCode: string;
  utilityId: UtilityCompanyId;
  customKwp: number;
  customInverterKw: number;
  stringCount: number;
  hasPartialShading: boolean;
  dynamicSpecs: SldDynamicSpecs;
}

const SldSchematicSvg: React.FC<SldSchematicSvgProps> = ({
  templateId,
  templateCode,
  utilityId,
  customKwp,
  customInverterKw,
  stringCount,
  hasPartialShading,
  dynamicSpecs,
}) => {
  if (templateId === '1p_on_grid') {
    return (
      <svg
        viewBox="0 0 960 360"
        className="w-full min-w-[760px] h-auto"
        role="img"
        aria-label="Single Line Diagram for 1-Phase On-Grid Solar System in Jordan"
      >
        <rect x="8" y="8" width="944" height="344" rx="12" fill="#ffffff" stroke="#cbd5e1" strokeWidth="1.5" />
        <text x="24" y="34" fontSize="12" fontWeight="700" fill="#0f172a" fontFamily="monospace">
          {`BLUEPRINT: ${templateCode} | UTILITY: ${utilityId} | ${customKwp} kWp / ${customInverterKw} kW (1P)`}
        </text>

        <line x1="145" y1="150" x2="880" y2="150" stroke="#0f172a" strokeWidth="2.5" />

        <rect x="28" y="105" width="120" height="90" rx="8" fill="#fffbeb" stroke="#d97706" strokeWidth="2" />
        <text x="88" y="132" textAnchor="middle" fontSize="12" fontWeight="800" fill="#92400e">PV ARRAY</text>
        <text x="88" y="150" textAnchor="middle" fontSize="10" fill="#334155" fontFamily="monospace">{`${stringCount} String(s)`}</text>
        <text x="88" y="166" textAnchor="middle" fontSize="9.5" fill="#334155" fontFamily="monospace">6mm² H1Z2Z2-K</text>
        <text x="88" y="182" textAnchor="middle" fontSize="9" fill="#b45309" fontFamily="monospace">
          {hasPartialShading ? `${customKwp} kWp + Opt.` : `${customKwp} kWp Array`}
        </text>

        <rect x="190" y="105" width="135" height="90" rx="8" fill="#f8fafc" stroke="#334155" strokeWidth="1.8" />
        <text x="257" y="128" textAnchor="middle" fontSize="11" fontWeight="800" fill="#0f172a">DC ISOLATOR</text>
        <text x="257" y="145" textAnchor="middle" fontSize="10" fill="#475569" fontFamily="monospace">1000V DC · 25A</text>
        <line x1="205" y1="156" x2="310" y2="156" stroke="#cbd5e1" strokeWidth="1" />
        <text x="257" y="173" textAnchor="middle" fontSize="10.5" fontWeight="700" fill="#b91c1c">DC SPD Type 2</text>
        <text x="257" y="187" textAnchor="middle" fontSize="9.5" fill="#475569" fontFamily="monospace">1000V DC / 20kA</text>

        <rect x="370" y="95" width="150" height="110" rx="10" fill="#ecfdf5" stroke="#047857" strokeWidth="2.2" />
        <text x="445" y="122" textAnchor="middle" fontSize="12" fontWeight="800" fill="#065f46">1P INVERTER</text>
        <text x="445" y="140" textAnchor="middle" fontSize="10.5" fontWeight="700" fill="#0f172a" fontFamily="monospace">{`${customInverterKw} kW AC (IP65)`}</text>
        <text x="445" y="158" textAnchor="middle" fontSize="9.5" fill="#047857" fontFamily="monospace">DC/AC =&gt; AC 230V</text>
        <text x="445" y="176" textAnchor="middle" fontSize="9.5" fill="#065f46">Anti-Islanding</text>
        <text x="445" y="191" textAnchor="middle" fontSize="9" fill="#475569" fontFamily="monospace">IEC 62116 / VDE 4105</text>

        <rect x="565" y="105" width="135" height="90" rx="8" fill="#f8fafc" stroke="#334155" strokeWidth="1.8" />
        <text x="632" y="128" textAnchor="middle" fontSize="11" fontWeight="800" fill="#0f172a">AC BREAKER 2P</text>
        <text x="632" y="145" textAnchor="middle" fontSize="10" fill="#475569" fontFamily="monospace">{`MCB ${dynamicSpecs.acBreakerA}A · ${dynamicSpecs.acCableMm2}mm²`}</text>
        <line x1="580" y1="156" x2="685" y2="156" stroke="#cbd5e1" strokeWidth="1" />
        <text x="632" y="173" textAnchor="middle" fontSize="10.5" fontWeight="700" fill="#b91c1c">AC SPD Type 2</text>
        <text x="632" y="187" textAnchor="middle" fontSize="9.5" fill="#475569" fontFamily="monospace">1P+N · 275V AC</text>

        <rect x="742" y="105" width="108" height="90" rx="8" fill="#eff6ff" stroke="#1d4ed8" strokeWidth="2" />
        <text x="796" y="130" textAnchor="middle" fontSize="10.5" fontWeight="800" fill="#1e3a8a">NET BILLING</text>
        <text x="796" y="146" textAnchor="middle" fontSize="10.5" fontWeight="800" fill="#1e3a8a">METER (1P)</text>
        <text x="796" y="166" textAnchor="middle" fontSize="9.5" fill="#334155" fontFamily="monospace">Bi-Directional</text>
        <text x="796" y="183" textAnchor="middle" fontSize="9.5" fill="#1d4ed8" fontFamily="monospace">{`${utilityId} Grid`}</text>

        <circle cx="904" cy="150" r="24" fill="#0f172a" />
        <text x="904" y="147" textAnchor="middle" fontSize="10" fontWeight="800" fill="#fbbf24">GRID</text>
        <text x="904" y="161" textAnchor="middle" fontSize="9" fill="#ffffff" fontFamily="monospace">230V</text>

        <line x1="88" y1="195" x2="88" y2="275" stroke="#16a34a" strokeWidth="1.8" strokeDasharray="5 3" />
        <line x1="257" y1="195" x2="257" y2="275" stroke="#16a34a" strokeWidth="1.8" strokeDasharray="5 3" />
        <line x1="445" y1="205" x2="445" y2="275" stroke="#16a34a" strokeWidth="1.8" strokeDasharray="5 3" />
        <line x1="632" y1="195" x2="632" y2="275" stroke="#16a34a" strokeWidth="1.8" strokeDasharray="5 3" />
        <line x1="88" y1="275" x2="632" y2="275" stroke="#16a34a" strokeWidth="2.4" />
        <line x1="360" y1="275" x2="360" y2="305" stroke="#16a34a" strokeWidth="2.4" />
        <line x1="336" y1="305" x2="384" y2="305" stroke="#16a34a" strokeWidth="2.5" />
        <line x1="344" y1="312" x2="376" y2="312" stroke="#16a34a" strokeWidth="2" />
        <line x1="352" y1="319" x2="368" y2="319" stroke="#16a34a" strokeWidth="1.8" />
        <text x="360" y="338" textAnchor="middle" fontSize="10" fontWeight="800" fill="#15803d" fontFamily="monospace">
          {dynamicSpecs.earthingNoteEn}
        </text>

        <rect x="650" y="294" width="280" height="40" rx="6" fill="#fef2f2" stroke="#ef4444" strokeWidth="1.2" />
        <text x="790" y="311" textAnchor="middle" fontSize="9.5" fontWeight="800" fill="#991b1b">
          MANDATORY WARNING LABEL:
        </text>
        <text x="790" y="325" textAnchor="middle" fontSize="9" fill="#7f1d1d" fontFamily="monospace">
          {`DUAL SUPPLY: PV + ${utilityId} GRID`}
        </text>
      </svg>
    );
  }

  if (templateId === '3p_on_grid') {
    return (
      <svg
        viewBox="0 0 960 360"
        className="w-full min-w-[760px] h-auto"
        role="img"
        aria-label="Single Line Diagram for 3-Phase Commercial/Villa On-Grid Solar System in Jordan"
      >
        <rect x="8" y="8" width="944" height="344" rx="12" fill="#ffffff" stroke="#cbd5e1" strokeWidth="1.5" />
        <text x="24" y="34" fontSize="12" fontWeight="700" fill="#0f172a" fontFamily="monospace">
          {`BLUEPRINT: ${templateCode} | UTILITY: ${utilityId} | ${customKwp} kWp / ${customInverterKw} kW (3P 400V)`}
        </text>

        <line x1="148" y1="150" x2="880" y2="150" stroke="#0f172a" strokeWidth="2.8" />

        <rect x="26" y="96" width="126" height="108" rx="8" fill="#fffbeb" stroke="#d97706" strokeWidth="2" />
        <text x="89" y="124" textAnchor="middle" fontSize="11.5" fontWeight="800" fill="#92400e">MULTI-MPPT PV</text>
        <text x="89" y="143" textAnchor="middle" fontSize="10" fill="#334155" fontFamily="monospace">{`${stringCount} Balanced Strings`}</text>
        <text x="89" y="160" textAnchor="middle" fontSize="10" fill="#334155" fontFamily="monospace">gPV Fuse 15A/String</text>
        <text x="89" y="177" textAnchor="middle" fontSize="9" fill="#b45309" fontFamily="monospace">
          {hasPartialShading ? `${customKwp} kWp + Opt.` : `${customKwp} kWp Array`}
        </text>

        <rect x="190" y="96" width="142" height="108" rx="8" fill="#f8fafc" stroke="#334155" strokeWidth="1.8" />
        <text x="261" y="122" textAnchor="middle" fontSize="11" fontWeight="800" fill="#0f172a">DC COMBINER</text>
        <text x="261" y="140" textAnchor="middle" fontSize="10" fill="#475569" fontFamily="monospace">DC Isolators 1000V</text>
        <line x1="204" y1="153" x2="318" y2="153" stroke="#cbd5e1" strokeWidth="1" />
        <text x="261" y="172" textAnchor="middle" fontSize="10.5" fontWeight="700" fill="#b91c1c">DC SPD Type 2</text>
        <text x="261" y="188" textAnchor="middle" fontSize="9.5" fill="#475569" fontFamily="monospace">1000/1100V DC · Each MPPT</text>

        <rect x="370" y="90" width="154" height="120" rx="10" fill="#ecfdf5" stroke="#047857" strokeWidth="2.2" />
        <text x="447" y="118" textAnchor="middle" fontSize="12" fontWeight="800" fill="#065f46">3P INVERTER</text>
        <text x="447" y="136" textAnchor="middle" fontSize="10.5" fontWeight="700" fill="#0f172a" fontFamily="monospace">{`${customInverterKw} kW · 3P+N+PE`}</text>
        <text x="447" y="154" textAnchor="middle" fontSize="9.5" fill="#047857">Balanced L1/L2/L3</text>
        <text x="447" y="171" textAnchor="middle" fontSize="9.5" fill="#065f46">Anti-Islanding + Cosφ</text>
        <text x="447" y="188" textAnchor="middle" fontSize="9" fill="#475569" fontFamily="monospace">Grid Code Compliant</text>

        <rect x="562" y="96" width="142" height="108" rx="8" fill="#f8fafc" stroke="#334155" strokeWidth="1.8" />
        <text x="633" y="122" textAnchor="middle" fontSize="11" fontWeight="800" fill="#0f172a">4P MCCB + ISOLATOR</text>
        <text x="633" y="140" textAnchor="middle" fontSize="10" fill="#475569" fontFamily="monospace">{`${dynamicSpecs.acBreakerA}A · ${dynamicSpecs.acCableMm2}mm² XLPE`}</text>
        <line x1="576" y1="153" x2="690" y2="153" stroke="#cbd5e1" strokeWidth="1" />
        <text x="633" y="172" textAnchor="middle" fontSize="10.5" fontWeight="700" fill="#b91c1c">AC SPD Type 2 (3P+N)</text>
        <text x="633" y="188" textAnchor="middle" fontSize="9.5" fill="#475569" fontFamily="monospace">Lockable AC Disconnect</text>

        <rect x="740" y="96" width="112" height="108" rx="8" fill="#eff6ff" stroke="#1d4ed8" strokeWidth="2" />
        <text x="796" y="124" textAnchor="middle" fontSize="10.5" fontWeight="800" fill="#1e3a8a">3-PHASE</text>
        <text x="796" y="141" textAnchor="middle" fontSize="10.5" fontWeight="800" fill="#1e3a8a">AMR / CT METER</text>
        <text x="796" y="162" textAnchor="middle" fontSize="9.5" fill="#334155" fontFamily="monospace">Net Billing 3P+N</text>
        <text x="796" y="181" textAnchor="middle" fontSize="9.5" fill="#1d4ed8" fontFamily="monospace">{`${utilityId} Transformer`}</text>

        <circle cx="904" cy="150" r="24" fill="#0f172a" />
        <text x="904" y="147" textAnchor="middle" fontSize="10" fontWeight="800" fill="#fbbf24">3P GRID</text>
        <text x="904" y="161" textAnchor="middle" fontSize="9" fill="#ffffff" fontFamily="monospace">400V</text>

        <line x1="89" y1="204" x2="89" y2="275" stroke="#16a34a" strokeWidth="1.8" strokeDasharray="5 3" />
        <line x1="261" y1="204" x2="261" y2="275" stroke="#16a34a" strokeWidth="1.8" strokeDasharray="5 3" />
        <line x1="447" y1="210" x2="447" y2="275" stroke="#16a34a" strokeWidth="1.8" strokeDasharray="5 3" />
        <line x1="633" y1="204" x2="633" y2="275" stroke="#16a34a" strokeWidth="1.8" strokeDasharray="5 3" />
        <line x1="89" y1="275" x2="633" y2="275" stroke="#16a34a" strokeWidth="2.4" />
        <line x1="360" y1="275" x2="360" y2="305" stroke="#16a34a" strokeWidth="2.4" />
        <line x1="336" y1="305" x2="384" y2="305" stroke="#16a34a" strokeWidth="2.5" />
        <line x1="344" y1="312" x2="376" y2="312" stroke="#16a34a" strokeWidth="2" />
        <line x1="352" y1="319" x2="368" y2="319" stroke="#16a34a" strokeWidth="1.8" />
        <text x="360" y="338" textAnchor="middle" fontSize="10" fontWeight="800" fill="#15803d" fontFamily="monospace">
          {`${dynamicSpecs.earthingNoteEn} · JEA STAMPED SLD`}
        </text>
      </svg>
    );
  }

  return (
    <svg
      viewBox="0 0 960 390"
      className="w-full min-w-[760px] h-auto"
      role="img"
      aria-label="Single Line Diagram for Hybrid Solar Inverter with LiFePO4 Battery and Zero Export CT"
    >
      <rect x="8" y="8" width="944" height="374" rx="12" fill="#ffffff" stroke="#cbd5e1" strokeWidth="1.5" />
      <text x="24" y="34" fontSize="12" fontWeight="700" fill="#0f172a" fontFamily="monospace">
        {`BLUEPRINT: ${templateCode} | UTILITY: ${utilityId} | ${customKwp} kWp / ${customInverterKw} kW HYBRID + LFP`}
      </text>

      <line x1="145" y1="130" x2="880" y2="130" stroke="#0f172a" strokeWidth="2.5" />

      <rect x="26" y="85" width="120" height="90" rx="8" fill="#fffbeb" stroke="#d97706" strokeWidth="2" />
      <text x="86" y="114" textAnchor="middle" fontSize="11.5" fontWeight="800" fill="#92400e">PV STRINGS</text>
      <text x="86" y="133" textAnchor="middle" fontSize="10" fill="#334155" fontFamily="monospace">{`${stringCount} String(s)`}</text>
      <text x="86" y="150" textAnchor="middle" fontSize="9.5" fill="#b45309" fontFamily="monospace">6mm² H1Z2Z2-K</text>
      <text x="86" y="165" textAnchor="middle" fontSize="9" fill="#92400e" fontFamily="monospace">
        {hasPartialShading ? `${customKwp} kWp + Opt.` : `${customKwp} kWp`}
      </text>

      <rect x="182" y="85" width="125" height="90" rx="8" fill="#f8fafc" stroke="#334155" strokeWidth="1.8" />
      <text x="244" y="112" textAnchor="middle" fontSize="10.5" fontWeight="800" fill="#0f172a">DC ISOLATOR</text>
      <text x="244" y="129" textAnchor="middle" fontSize="9.5" fill="#475569" fontFamily="monospace">1000V DC</text>
      <text x="244" y="152" textAnchor="middle" fontSize="10.5" fontWeight="700" fill="#b91c1c">DC SPD Type 2</text>

      <rect x="345" y="75" width="175" height="112" rx="10" fill="#ecfdf5" stroke="#047857" strokeWidth="2.2" />
      <text x="432" y="102" textAnchor="middle" fontSize="12" fontWeight="800" fill="#065f46">{`HYBRID ${customInverterKw} kW`}</text>
      <text x="432" y="120" textAnchor="middle" fontSize="10" fontWeight="700" fill="#0f172a" fontFamily="monospace">Split Grid + EPS Ports</text>
      <text x="432" y="138" textAnchor="middle" fontSize="9.5" fill="#047857">Anti-Islanding (&lt; 2s)</text>
      <text x="432" y="155" textAnchor="middle" fontSize="9.5" fill="#b91c1c" fontWeight="700">No Battery Grid Export</text>
      <text x="432" y="172" textAnchor="middle" fontSize="9" fill="#475569" fontFamily="monospace">CT Zero-Export Enabled</text>

      <rect x="558" y="85" width="142" height="90" rx="8" fill="#f8fafc" stroke="#334155" strokeWidth="1.8" />
      <text x="629" y="108" textAnchor="middle" fontSize="10.5" fontWeight="800" fill="#0f172a">{`AC ${dynamicSpecs.acBreakerA}A + SPD`}</text>
      <text x="629" y="126" textAnchor="middle" fontSize="9.5" fill="#b91c1c" fontWeight="700">{`${dynamicSpecs.acCableMm2}mm² XLPE + SPD T2`}</text>
      <line x1="572" y1="138" x2="686" y2="138" stroke="#cbd5e1" strokeWidth="1" />
      <text x="629" y="156" textAnchor="middle" fontSize="10" fontWeight="800" fill="#1d4ed8">CT CLAMP SENSOR</text>
      <text x="629" y="169" textAnchor="middle" fontSize="8.5" fill="#475569" fontFamily="monospace">RS485 Feedback to Inv</text>

      <rect x="738" y="85" width="112" height="90" rx="8" fill="#eff6ff" stroke="#1d4ed8" strokeWidth="2" />
      <text x="794" y="114" textAnchor="middle" fontSize="10.5" fontWeight="800" fill="#1e3a8a">BI-DIRECTIONAL</text>
      <text x="794" y="131" textAnchor="middle" fontSize="10.5" fontWeight="800" fill="#1e3a8a">UTILITY METER</text>
      <text x="794" y="152" textAnchor="middle" fontSize="9.5" fill="#1d4ed8" fontFamily="monospace">{`${utilityId} Grid`}</text>

      <circle cx="904" cy="130" r="24" fill="#0f172a" />
      <text x="904" y="127" textAnchor="middle" fontSize="10" fontWeight="800" fill="#fbbf24">GRID</text>
      <text x="904" y="141" textAnchor="middle" fontSize="8.5" fill="#ffffff" fontFamily="monospace">EMRC</text>

      <line x1="395" y1="187" x2="395" y2="250" stroke="#0f172a" strokeWidth="2.5" />
      <rect x="305" y="210" width="180" height="32" rx="6" fill="#fef2f2" stroke="#dc2626" strokeWidth="1.5" />
      <text x="395" y="230" textAnchor="middle" fontSize="10" fontWeight="800" fill="#991b1b" fontFamily="monospace">
        DC BATTERY MCCB (125–250A)
      </text>

      <rect x="305" y="255" width="180" height="72" rx="8" fill="#f0fdf4" stroke="#15803d" strokeWidth="2" />
      <text x="395" y="278" textAnchor="middle" fontSize="11" fontWeight="800" fill="#166534">LiFePO4 BATTERY BANK</text>
      <text x="395" y="296" textAnchor="middle" fontSize="9.5" fill="#334155" fontFamily="monospace">LV 51.2V (35-50mm²) or HV 400V</text>
      <text x="395" y="313" textAnchor="middle" fontSize="9.5" fill="#15803d" fontFamily="monospace">CAN/RS485 BMS + Earth</text>

      <line x1="480" y1="187" x2="480" y2="215" stroke="#d97706" strokeWidth="2.5" />
      <line x1="480" y1="215" x2="625" y2="215" stroke="#d97706" strokeWidth="2.5" />
      <line x1="625" y1="215" x2="625" y2="255" stroke="#d97706" strokeWidth="2.5" />

      <rect x="530" y="255" width="215" height="72" rx="8" fill="#fffbeb" stroke="#d97706" strokeWidth="2" />
      <text x="637" y="278" textAnchor="middle" fontSize="11" fontWeight="800" fill="#92400e">EPS / BACKUP PANEL</text>
      <text x="637" y="296" textAnchor="middle" fontSize="9.5" fill="#334155" fontFamily="monospace">Manual Bypass + AC SPD T2</text>
      <text x="637" y="313" textAnchor="middle" fontSize="9.5" fill="#92400e">Essential Loads Isolated from Grid</text>

      <line x1="86" y1="175" x2="86" y2="352" stroke="#16a34a" strokeWidth="1.8" strokeDasharray="5 3" />
      <line x1="86" y1="352" x2="745" y2="352" stroke="#16a34a" strokeWidth="2.2" />
      <text x="415" y="371" textAnchor="middle" fontSize="10" fontWeight="800" fill="#15803d" fontFamily="monospace">
        {dynamicSpecs.earthingNoteEn}
      </text>
    </svg>
  );
};

interface SingleLineDiagramLibraryProps {
  selectedUtilityId?: UtilityCompanyId;
}

export const SingleLineDiagramLibrary: React.FC<SingleLineDiagramLibraryProps> = ({
  selectedUtilityId = 'JEPCO',
}) => {
  const [activeTemplateId, setActiveTemplateId] = useState<SldTemplateId>('1p_on_grid');
  const [utilityId, setUtilityId] = useState<UtilityCompanyId>(selectedUtilityId);
  const [projectTitle, setProjectTitle] = useState<string>('');
  const [customKwp, setCustomKwp] = useState<number>(5.5);
  const [customInverterKw, setCustomInverterKw] = useState<number>(5);
  const [stringCount, setStringCount] = useState<number>(1);
  const [isRockySoil, setIsRockySoil] = useState<boolean>(true);
  const [hasPartialShading, setHasPartialShading] = useState<boolean>(false);
  const [isExportingPdf, setIsExportingPdf] = useState<boolean>(false);

  const svgContainerRef = useRef<HTMLDivElement | null>(null);
  const pdfStageRef = useRef<HTMLDivElement | null>(null);

  const activeTemplate = useMemo(
    () => SLD_TEMPLATES.find((t) => t.id === activeTemplateId) ?? SLD_TEMPLATES[0],
    [activeTemplateId]
  );

  const activeUtility = JORDAN_UTILITIES[utilityId];

  const handleSelectTemplate = (id: SldTemplateId) => {
    setActiveTemplateId(id);
    if (id === '1p_on_grid') {
      setCustomKwp(5.5);
      setCustomInverterKw(5);
      setStringCount(1);
    } else if (id === '3p_on_grid') {
      setCustomKwp(12.2);
      setCustomInverterKw(10);
      setStringCount(2);
    } else {
      setCustomKwp(6.1);
      setCustomInverterKw(6);
      setStringCount(2);
    }
  };

  // Dynamic Breaker & Cable Calculations for SLD Blueprint
  const dynamicSpecs = useMemo(() => {
    const is3P = activeTemplateId === '3p_on_grid' || customInverterKw > 6;
    const acLineVoltage = is3P ? 400 : 230;
    const acCurrentA = is3P
      ? (customInverterKw * 1000) / (Math.sqrt(3) * 400 * 0.95)
      : (customInverterKw * 1000) / (230 * 0.95);
    const standardBreakers = [16, 20, 25, 32, 40, 50, 63, 80, 100, 125];
    const acBreakerA =
      standardBreakers.find((b) => b >= acCurrentA * 1.25) ?? 125;
    const acCableMm2 =
      acBreakerA <= 32 ? 6 : acBreakerA <= 50 ? 10 : acBreakerA <= 80 ? 16 : 25;
    const earthingNoteEn = isRockySoil
      ? 'CHEMICAL EARTHING / MULTI-ROD (< 5 Ohm) · 16 mm² Cu PE'
      : 'COPPER ROD EARTHING PIT (< 5 Ohm) · 16 mm² Cu PE';
    const shadingTagEn = hasPartialShading
      ? 'WITH OPTIMIZERS / MICRO-INVERTERS'
      : 'STANDARD UNSHADED STRINGS';
    return {
      is3P,
      acLineVoltage,
      acBreakerA,
      acCableMm2,
      earthingNoteEn,
      shadingTagEn,
    };
  }, [activeTemplateId, customInverterKw, isRockySoil, hasPartialShading]);

  const handleDownloadSvg = () => {
    const svgEl = svgContainerRef.current?.querySelector('svg');
    if (!svgEl) return;
    const serializer = new XMLSerializer();
    const rawSvg = serializer.serializeToString(svgEl);
    const blob = new Blob([rawSvg], { type: 'image/svg+xml;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${activeTemplate.code}-${utilityId}-${customKwp}kWp.svg`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  const handleExportPdf = async () => {
    if (isExportingPdf) return;
    setIsExportingPdf(true);
    try {
      if (document.fonts?.ready) {
        await document.fonts.ready;
      }
      await new Promise((r) => setTimeout(r, 380));
      const stage = pdfStageRef.current;
      if (!stage) throw new Error('SLD PDF stage unavailable');

      const imgData = await toJpeg(stage, {
        quality: 0.94,
        pixelRatio: 2,
        backgroundColor: '#ffffff',
        width: 794,
        cacheBust: false,
      });

      const pdf = new jsPDF('p', 'mm', 'a4');
      const pageW = 210;
      const pageH = 297;
      const props = pdf.getImageProperties(imgData);
      const renderedH = (props.height * pageW) / props.width;
      let heightLeft = renderedH;
      let position = 0;

      pdf.addImage(imgData, 'JPEG', 0, position, pageW, renderedH, undefined, 'FAST');
      heightLeft -= pageH;

      while (heightLeft > 4) {
        position = heightLeft - renderedH;
        pdf.addPage();
        pdf.addImage(imgData, 'JPEG', 0, position, pageW, renderedH, undefined, 'FAST');
        heightLeft -= pageH;
      }

      pdf.save(`${activeTemplate.code}-${utilityId}-${customKwp}kWp.pdf`);
    } finally {
      setIsExportingPdf(false);
    }
  };

  return (
    <div id="sld-library" className="space-y-6">
      {/* Header & Utility + Model Controls */}
      <div className="bg-white border border-slate-200 rounded-2xl p-5 sm:p-6 space-y-5">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="space-y-1">
            <div className="text-xs font-extrabold text-amber-800 flex items-center gap-1.5">
              <FileCheck2 className="w-4 h-4 text-amber-700" aria-hidden="true" />
              <span>مولّد ومكتبة المخططات أحادية الخط (SLD) المعتمدة بصيغة PDF للفحص</span>
            </div>
            <h3 className="font-display text-lg sm:text-xl font-extrabold text-slate-900">
              توليد مخطط كهربائي مبدئي متوافق مع فحص {activeUtility.shortName}
            </h3>
            <p className="text-xs sm:text-sm text-slate-600 max-w-2xl">
              خصّص قدرة نظامك وطبيعة التربة والظلال لحساب القواطع، مانعات الصواعق Type 2 SPD، كابل XLPO (H1Z2Z2-K)، ومقاس التأريض (&lt; 5 Ω) مع تصدير فوري بصيغة PDF.
            </p>
          </div>

          {/* Utility Selector */}
          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <span className="text-xs font-bold text-slate-500">شركة التوزيع:</span>
            {(['JEPCO', 'IDECO', 'EDCO'] as UtilityCompanyId[]).map((uId) => (
              <button
                key={uId}
                type="button"
                onClick={() => setUtilityId(uId)}
                className={`min-h-[38px] px-3 py-1.5 text-xs font-extrabold rounded-lg border transition-colors cursor-pointer ${
                  utilityId === uId
                    ? 'bg-slate-900 text-white border-slate-900'
                    : 'bg-slate-50 text-slate-700 border-slate-200 hover:border-slate-900'
                }`}
              >
                {uId}
              </button>
            ))}
          </div>
        </div>

        {/* Template Selector Cards */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
          {SLD_TEMPLATES.map((tpl) => {
            const isSelected = tpl.id === activeTemplateId;
            return (
              <button
                key={tpl.id}
                type="button"
                onClick={() => handleSelectTemplate(tpl.id)}
                className={`text-right rounded-xl p-4 border transition-colors cursor-pointer space-y-1.5 ${
                  isSelected
                    ? 'bg-amber-50/70 border-amber-500'
                    : 'bg-slate-50 border-slate-200 hover:border-slate-400'
                }`}
              >
                <div className="flex items-center justify-between gap-2 text-[11px] font-mono-num">
                  <span className="font-extrabold text-amber-800">{tpl.code}</span>
                  <span className="text-slate-500">{tpl.capacityRangeAr}</span>
                </div>
                <div className="font-display text-sm font-extrabold text-slate-900">
                  {tpl.titleAr}
                </div>
                <div className="text-[11px] text-slate-600">{tpl.phaseAr}</div>
              </button>
            );
          })}
        </div>

        {/* Dynamic Parameter Customizer for PDF SLD */}
        <div className="bg-slate-50 border border-slate-200 rounded-xl p-4 space-y-3">
          <div className="flex items-center gap-1.5 text-xs font-extrabold text-slate-800">
            <SlidersHorizontal className="w-3.5 h-3.5 text-amber-700" aria-hidden="true" />
            <span>تخصيص القيم المحسوبة داخل المخطط الكهربائي وملف PDF:</span>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3 text-xs">
            <div className="col-span-2">
              <label className="block font-bold text-slate-600 mb-1">اسم المشروع / الموقع</label>
              <input
                type="text"
                value={projectTitle}
                onChange={(e) => setProjectTitle(e.target.value)}
                placeholder="مثال: منزل عمّان — دابوق"
                className="w-full px-3 py-1.5 bg-white border border-slate-300 rounded-lg font-semibold"
              />
            </div>
            <div>
              <label className="block font-bold text-slate-600 mb-1">قدرة الألواح (kWp)</label>
              <input
                type="number"
                min={1}
                max={200}
                step={0.5}
                value={customKwp}
                onChange={(e) => setCustomKwp(Math.max(1, Number(e.target.value) || 5.5))}
                className="w-full px-2.5 py-1.5 font-mono-num font-bold bg-white border border-slate-300 rounded-lg"
              />
            </div>
            <div>
              <label className="block font-bold text-slate-600 mb-1">العاكس (kW AC)</label>
              <input
                type="number"
                min={1}
                max={150}
                step={0.5}
                value={customInverterKw}
                onChange={(e) => setCustomInverterKw(Math.max(1, Number(e.target.value) || 5))}
                className="w-full px-2.5 py-1.5 font-mono-num font-bold bg-white border border-slate-300 rounded-lg"
              />
            </div>
            <div>
              <label className="block font-bold text-slate-600 mb-1">عدد السلاسل</label>
              <input
                type="number"
                min={1}
                max={12}
                value={stringCount}
                onChange={(e) => setStringCount(Math.max(1, Number(e.target.value) || 1))}
                className="w-full px-2.5 py-1.5 font-mono-num font-bold bg-white border border-slate-300 rounded-lg"
              />
            </div>
            <div className="flex flex-col justify-end gap-1.5">
              <label className="inline-flex items-center gap-1.5 font-bold text-slate-700 cursor-pointer">
                <input
                  type="checkbox"
                  checked={isRockySoil}
                  onChange={(e) => setIsRockySoil(e.target.checked)}
                  className="accent-amber-600"
                />
                <span>تربة صخرية (تأريض كيميائي)</span>
              </label>
              <label className="inline-flex items-center gap-1.5 font-bold text-slate-700 cursor-pointer">
                <input
                  type="checkbox"
                  checked={hasPartialShading}
                  onChange={(e) => setHasPartialShading(e.target.checked)}
                  className="accent-amber-600"
                />
                <span>ظل جزئي (Optimizers)</span>
              </label>
            </div>
          </div>
        </div>
      </div>

      {/* Main Schematic Blueprint Canvas + Actions */}
      <div className="bg-white border border-slate-200 rounded-2xl overflow-hidden">
        <div className="px-5 py-3.5 bg-slate-900 text-white flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2 text-xs">
            <span className="font-mono-num font-bold text-amber-400">{activeTemplate.code}</span>
            <span aria-hidden="true" className="text-slate-600">|</span>
            <span className="font-bold font-mono-num">
              {customKwp} kWp / {customInverterKw} kW · AC {dynamicSpecs.acBreakerA}A · {dynamicSpecs.acCableMm2} mm²
            </span>
            <span aria-hidden="true" className="text-slate-600">|</span>
            <span className="text-slate-300">{activeUtility.shortName}</span>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => void handleExportPdf()}
              disabled={isExportingPdf}
              className="inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-extrabold bg-amber-400 hover:bg-amber-300 disabled:opacity-60 text-slate-950 rounded-lg transition-colors cursor-pointer"
            >
              {isExportingPdf ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin" aria-hidden="true" />
              ) : (
                <FileText className="w-3.5 h-3.5" aria-hidden="true" />
              )}
              <span>{isExportingPdf ? 'جاري التوليد...' : 'تصدير المخطط المبدئي PDF'}</span>
            </button>
            <button
              type="button"
              onClick={handleDownloadSvg}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-bold bg-slate-800 hover:bg-slate-700 text-white border border-slate-700 rounded-lg transition-colors cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" aria-hidden="true" />
              <span>تحميل SVG</span>
            </button>
            <button
              type="button"
              onClick={() => window.print()}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-bold bg-slate-800 hover:bg-slate-700 text-white border border-slate-700 rounded-lg transition-colors cursor-pointer"
            >
              <Printer className="w-3.5 h-3.5" aria-hidden="true" />
              <span>طباعة</span>
            </button>
          </div>
        </div>

        {/* Crisp Engineering Schematic SVG */}
        <div
          ref={svgContainerRef}
          dir="ltr"
          className="p-4 sm:p-6 bg-slate-50/60 overflow-x-auto border-b border-slate-200"
        >
          <SldSchematicSvg
            templateId={activeTemplateId}
            templateCode={activeTemplate.code}
            utilityId={utilityId}
            customKwp={customKwp}
            customInverterKw={customInverterKw}
            stringCount={stringCount}
            hasPartialShading={hasPartialShading}
            dynamicSpecs={dynamicSpecs}
          />
        </div>

        {/* Component Specifications & Utility Inspection Notes */}
        <div className="p-5 sm:p-6 grid grid-cols-1 lg:grid-cols-12 gap-6">
          <div className="lg:col-span-7 space-y-3">
            <h4 className="font-display text-sm sm:text-base font-extrabold text-slate-900 flex items-center gap-2">
              <Zap className="w-4 h-4 text-amber-700" aria-hidden="true" />
              <span>جدول المكونات الحرجة ومواصفات الفحص في المخطط</span>
            </h4>
            <div className="space-y-2.5">
              {activeTemplate.componentsListAr.map((comp) => (
                <div
                  key={comp.tag}
                  className="bg-slate-50 border border-slate-200 rounded-xl p-3.5 flex items-start gap-3"
                >
                  <span
                    dir="ltr"
                    className="font-mono-num text-[11px] font-extrabold text-amber-800 bg-amber-100/80 border border-amber-200 rounded px-2 py-0.5 shrink-0 mt-0.5"
                  >
                    {comp.tag}
                  </span>
                  <div className="space-y-0.5">
                    <div className="text-xs sm:text-sm font-bold text-slate-900">{comp.nameAr}</div>
                    <div className="text-xs text-slate-600 leading-relaxed">{comp.specAr}</div>
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="lg:col-span-5 space-y-3">
            <div className="bg-amber-50/70 border border-amber-200 rounded-xl p-4 sm:p-5 space-y-3">
              <div className="flex items-center gap-2 text-xs sm:text-sm font-extrabold text-amber-950">
                <ShieldAlert className="w-4 h-4 text-amber-800 shrink-0" aria-hidden="true" />
                <span>اشتراطات فحص {activeUtility.nameAr} ({activeUtility.shortName}):</span>
              </div>
              <ul className="space-y-2.5 text-xs text-slate-800 leading-relaxed">
                {activeTemplate.utilityNotes[utilityId].map((note, idx) => (
                  <li key={idx} className="flex items-start gap-2">
                    <CheckCircle2
                      className="w-4 h-4 text-emerald-700 shrink-0 mt-0.5"
                      aria-hidden="true"
                    />
                    <span>{note}</span>
                  </li>
                ))}
              </ul>
              <div className="pt-2 border-t border-amber-200/80 text-[11px] text-amber-900 font-medium">
                ملاحظة: هذه النماذج مرجعية للتأكد من اكتمال عناصر الحماية؛ يجب إصدار المخطط التنفيذي وختمه من مهندس معتمد في نقابة المهندسين الأردنيين قبل التقديم الرسمي.
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Offscreen A4 PDF Sheet Stage for Preliminary Utility SLD Export */}
      {isExportingPdf && (
        <div
          ref={pdfStageRef}
          aria-hidden="true"
          dir="rtl"
          style={{
            position: 'fixed',
            top: 0,
            left: '-12000px',
            width: '794px',
            backgroundColor: '#ffffff',
            padding: '26px 30px',
            boxSizing: 'border-box',
            pointerEvents: 'none',
            zIndex: -1,
          }}
          className="space-y-4"
        >
          <div className="flex items-center justify-between border-b-2 border-slate-900 pb-3">
            <div className="flex items-center gap-3">
              <img
                src={BRAND_LOGO_SRC}
                alt="شعار شمسنا الأردن"
                width={56}
                height={56}
                decoding="async"
                className="w-14 h-14 rounded-xl object-cover border border-slate-200"
              />
              <div>
                <div className="text-xs font-bold text-amber-700">
                  شمسنا الأردن · مخطط أحادي الخط مبدئي (Preliminary SLD — {activeUtility.shortName})
                </div>
                <h2 className="font-display text-lg font-extrabold text-slate-900">
                  {activeTemplate.titleAr} ({customKwp} kWp / {customInverterKw} kW)
                </h2>
              </div>
            </div>
            <div className="text-left text-xs font-mono-num text-slate-700">
              <div className="font-bold text-slate-900">{projectTitle || activeUtility.nameAr}</div>
              <div>{activeTemplate.code}</div>
            </div>
          </div>

          <div dir="ltr" className="border border-slate-300 rounded-xl p-2 bg-white">
            <SldSchematicSvg
              templateId={activeTemplateId}
              templateCode={activeTemplate.code}
              utilityId={utilityId}
              customKwp={customKwp}
              customInverterKw={customInverterKw}
              stringCount={stringCount}
              hasPartialShading={hasPartialShading}
              dynamicSpecs={dynamicSpecs}
            />
          </div>

          <div className="grid grid-cols-4 gap-2.5 text-[11px]">
            <div className="bg-slate-50 border border-slate-200 rounded-lg p-2.5">
              <div className="text-slate-500">كابل الألواح (DC)</div>
              <div className="font-mono-num font-bold text-slate-900">
                XLPO H1Z2Z2-K 6 mm² ({stringCount} سلاسل)
              </div>
            </div>
            <div className="bg-slate-50 border border-slate-200 rounded-lg p-2.5">
              <div className="text-slate-500">حماية الصواعق SPD</div>
              <div className="font-mono-num font-bold text-slate-900">
                DC 1000V + AC Type 2
              </div>
            </div>
            <div className="bg-slate-50 border border-slate-200 rounded-lg p-2.5">
              <div className="text-slate-500">القاطع وكابل AC</div>
              <div className="font-mono-num font-bold text-slate-900">
                {dynamicSpecs.acBreakerA}A · {dynamicSpecs.acCableMm2} mm² XLPE
              </div>
            </div>
            <div className="bg-slate-50 border border-slate-200 rounded-lg p-2.5">
              <div className="text-slate-500">منظومة التأريض</div>
              <div className="font-bold text-emerald-800">
                {isRockySoil ? 'تأريض كيميائي (< 5 Ω) 16mm²' : 'وتد نحاسي (< 5 Ω) 16mm²'}
              </div>
            </div>
          </div>

          <div className="bg-amber-50 border border-amber-300 rounded-xl p-3 text-[11px] text-slate-800 space-y-1">
            <div className="font-extrabold text-amber-950">
              اشتراطات الفحص والاعتماد لدى {activeUtility.nameAr}:
            </div>
            {activeTemplate.utilityNotes[utilityId].map((note, idx) => (
              <div key={idx}>• {note}</div>
            ))}
            <div className="font-bold pt-1 text-slate-900">
              • معالجة الظلال: {hasPartialShading ? 'موصى بتركيب Optimizers / Micro-inverters.' : 'سلاسل قياسية بدون ظلال مؤثرة.'}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default SingleLineDiagramLibrary;

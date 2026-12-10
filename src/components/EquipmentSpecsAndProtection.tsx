import React from 'react';
import { Cpu, Flame, Layers, ShieldAlert, Sun, Wrench } from 'lucide-react';
import { formatNumber } from '../utils/calculatorEngine';

interface EquipmentSpecsAndProtectionProps {
  systemSizeKwp: number;
  panelCount: number;
  panelWattage: number;
  inverterCapacityKw: number;
  tiltDeg: number;
  designWindKmh?: number;
  isCoastalAqaba?: boolean;
  architecture?: 'on_grid' | 'hybrid' | 'off_grid';
  shadingLossPct?: number;
  compact?: boolean;
}

export const EquipmentSpecsAndProtection: React.FC<EquipmentSpecsAndProtectionProps> = ({
  systemSizeKwp,
  panelCount,
  panelWattage,
  inverterCapacityKw,
  tiltDeg,
  designWindKmh = 135,
  isCoastalAqaba = false,
  architecture = 'on_grid',
  shadingLossPct = 0,
  compact = false,
}) => {
  const recommendedInverterTypeAr =
    architecture === 'hybrid' || architecture === 'off_grid'
      ? 'Hybrid Inverter (عاكس هجين لإدارة البطاريات والشبكة)'
      : shadingLossPct >= 8
        ? 'Microinverter أو String Inverter مع Optimizers (لمعالجة الظلال)'
        : 'String Inverter (عاكس متصل بالشبكة — الأعلى كفاءة واقتصادية)';

  const fastenerGrade = isCoastalAqaba ? 'SS 316 Marine Grade' : 'SS 304 Stainless Steel';
  const effectiveWindLimitKmh = Math.max(150, designWindKmh);

  return (
    <div className="space-y-4" dir="rtl">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <Wrench className="w-4 h-4 text-amber-600 shrink-0" aria-hidden="true" />
          <h3 className="font-display text-sm sm:text-base font-extrabold text-slate-900">
            الحد الأدنى للمواصفات الفنية (Minimum Technical Specs) وأنظمة الحماية والسلامة
          </h3>
        </div>
        <span className="font-mono-num text-xs font-bold text-slate-600">
          {formatNumber(systemSizeKwp, 1)} kWp · {panelCount} لوح ({panelWattage}W) · عاكس {inverterCapacityKw} kW
        </span>
      </div>

      <div className={`grid grid-cols-1 ${compact ? 'lg:grid-cols-2' : 'md:grid-cols-2'} gap-4`}>
        {/* 1. الألواح الشمسية */}
        <div className="bg-white border border-slate-200 rounded-2xl p-5 space-y-3">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-extrabold text-slate-900 flex items-center gap-1.5">
              <Sun className="w-4 h-4 text-amber-600" aria-hidden="true" />
              <span>1. الألواح الشمسية (PV Modules)</span>
            </span>
            <span className="font-mono-num text-xs font-bold text-emerald-700">
              {panelCount} × {panelWattage}W
            </span>
          </div>

          <ul className="space-y-2 text-xs text-slate-700 leading-relaxed">
            <li className="flex justify-between gap-3 border-b border-slate-100 pb-1.5">
              <span className="text-slate-500">النوع والتقنية:</span>
              <strong className="text-slate-900 text-left">
                Mono-crystalline PERC Half-Cell / N-Type TOPCon
              </strong>
            </li>
            <li className="flex justify-between gap-3 border-b border-slate-100 pb-1.5">
              <span className="text-slate-500">القدرة والكفاءة:</span>
              <strong dir="ltr" className="font-mono-num text-emerald-700">
                450W – 600W+ · ≥ 20.5% (مختار {panelWattage}W)
              </strong>
            </li>
            <li className="flex justify-between gap-3 border-b border-slate-100 pb-1.5">
              <span className="text-slate-500">نقطة القدرة القصوى (STC):</span>
              <strong dir="ltr" className="font-mono-num text-slate-900">
                Vmp: 40–42V · Imp: 11–14A
              </strong>
            </li>
            <li className="flex justify-between gap-3 border-b border-slate-100 pb-1.5">
              <span className="text-slate-500">جهد الدائرة المفتوحة وتيار القصر:</span>
              <strong dir="ltr" className="font-mono-num text-slate-900">
                Voc: 48–50V · Isc: 12–15A
              </strong>
            </li>
            <li className="flex justify-between gap-3 border-b border-slate-100 pb-1.5">
              <span className="text-slate-500">معامل الحرارة (Pmax):</span>
              <strong dir="ltr" className="font-mono-num text-amber-800">
                -0.35% إلى -0.40% / °C
              </strong>
            </li>
            <li className="flex justify-between gap-3 border-b border-slate-100 pb-1.5">
              <span className="text-slate-500">الضمان المعتمد:</span>
              <strong className="text-slate-900 text-left">
                25 سنة إنتاج (80% من القدرة الأصلية) · 12 سنة منتج
              </strong>
            </li>
            <li className="flex justify-between gap-3">
              <span className="text-slate-500">الشهادات القياسية:</span>
              <strong dir="ltr" className="font-mono-num text-slate-900">
                IEC 61215 · IEC 61730 · TUV certified
              </strong>
            </li>
          </ul>
        </div>

        {/* 2. العواكس (Inverters) */}
        <div className="bg-white border border-slate-200 rounded-2xl p-5 space-y-3">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-extrabold text-slate-900 flex items-center gap-1.5">
              <Cpu className="w-4 h-4 text-amber-600" aria-hidden="true" />
              <span>2. العواكس الكهربائية (Inverters)</span>
            </span>
            <span dir="ltr" className="font-mono-num text-xs font-bold text-slate-900">
              {inverterCapacityKw} kW · IP65
            </span>
          </div>

          <ul className="space-y-2 text-xs text-slate-700 leading-relaxed">
            <li className="flex justify-between gap-3 border-b border-slate-100 pb-1.5">
              <span className="text-slate-500">النوع الموصى به:</span>
              <strong className="text-emerald-800 text-left">{recommendedInverterTypeAr}</strong>
            </li>
            <li className="flex justify-between gap-3 border-b border-slate-100 pb-1.5">
              <span className="text-slate-500">الكفاءة القصوى والأوروبية:</span>
              <strong dir="ltr" className="font-mono-num text-emerald-700">
                Max ≥ 98% · Euro Efficiency ≥ 97.5%
              </strong>
            </li>
            <li className="flex justify-between gap-3 border-b border-slate-100 pb-1.5">
              <span className="text-slate-500">نطاق جهد MPPT والحماية:</span>
              <strong dir="ltr" className="font-mono-num text-slate-900">
                200–800V (حسب القدرة) · IP65 خارجي
              </strong>
            </li>
            <li className="flex justify-between gap-3 border-b border-slate-100 pb-1.5">
              <span className="text-slate-500">الضمان والمراقبة الذكية:</span>
              <strong className="text-slate-900 text-left">
                5 سنوات قياسي (قابل للتمديد 10–20 سنة) · WiFi/Ethernet
              </strong>
            </li>
            <li className="flex justify-between gap-3">
              <span className="text-slate-500">العلامات التجارية المعتمدة بالأردن:</span>
              <strong dir="ltr" className="font-mono-num text-slate-900">
                Huawei · Sungrow · GoodWe · Growatt
              </strong>
            </li>
          </ul>
        </div>

        {/* 3. الهياكل التركيبية */}
        <div className="bg-white border border-slate-200 rounded-2xl p-5 space-y-3">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-extrabold text-slate-900 flex items-center gap-1.5">
              <Layers className="w-4 h-4 text-amber-600" aria-hidden="true" />
              <span>3. الهياكل التركيبية (Mounting Structures)</span>
            </span>
            <span dir="ltr" className="font-mono-num text-xs font-bold text-slate-700">
              {effectiveWindLimitKmh} km/h · ASCE 7
            </span>
          </div>

          <ul className="space-y-2 text-xs text-slate-700 leading-relaxed">
            <li className="flex justify-between gap-3 border-b border-slate-100 pb-1.5">
              <span className="text-slate-500">المادة والسماكة القياسية:</span>
              <strong className="text-slate-900 text-left">
                ألومنيوم 6005-T5 مجلفن أو {fastenerGrade} · سماكة ≥ 2mm
              </strong>
            </li>
            <li className="flex justify-between gap-3 border-b border-slate-100 pb-1.5">
              <span className="text-slate-500">مقاومة التآكل والضمان:</span>
              <strong className="text-slate-900 text-left">
                Anodized أو Powder Coated · ضمان 10–12 سنة
              </strong>
            </li>
            <li className="flex justify-between gap-3 border-b border-slate-100 pb-1.5">
              <span className="text-slate-500">حمل الرياح والثلوج التصميمي:</span>
              <strong dir="ltr" className="font-mono-num text-slate-900">
                {effectiveWindLimitKmh} km/h (ASCE 7) · ثلوج 500 Pa
              </strong>
            </li>
            <li className="flex justify-between gap-3 border-b border-slate-100 pb-1.5">
              <span className="text-slate-500">ضبط زاوية الميل:</span>
              <strong className="text-emerald-800 text-left">
                زاوية قابلة للتعديل (مضبوط حالياً {tiltDeg}°)
              </strong>
            </li>
            <li className="flex justify-between gap-3">
              <span className="text-slate-500">العزل المائي لنقاط التثبيت:</span>
              <strong className="text-slate-900 text-left">
                EPDM + بولي يوريثان أو أوزان خرسانية (Ballast)
              </strong>
            </li>
          </ul>
        </div>

        {/* 4. الكابلات والحماية والسلامة من الحرائق */}
        <div className="bg-white border border-slate-200 rounded-2xl p-5 space-y-3">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-extrabold text-slate-900 flex items-center gap-1.5">
              <ShieldAlert className="w-4 h-4 text-rose-700" aria-hidden="true" />
              <span>4. الكابلات والحماية والسلامة الكهربائية</span>
            </span>
            <span className="text-[11px] font-bold text-rose-700">إلزامي لاعتماد التوزيع</span>
          </div>

          <ul className="space-y-2 text-xs text-slate-700 leading-relaxed">
            <li className="flex justify-between gap-3 border-b border-slate-100 pb-1.5">
              <span className="text-slate-500">كابلات التيار المستمر (DC):</span>
              <strong className="text-slate-900 text-left">
                PV1-F مزدوجة العزل مقاومة للـ UV · مقطع 4–6 mm²
              </strong>
            </li>
            <li className="flex justify-between gap-3 border-b border-slate-100 pb-1.5">
              <span dir="ltr" className="font-mono-num font-bold text-slate-900">
                DC &amp; AC Disconnect
              </span>
              <span className="text-slate-700 text-left">
                قواطع DC حتى 1000V DC + قاطع AC Disconnect و RCCB
              </span>
            </li>
            <li className="flex justify-between gap-3 border-b border-slate-100 pb-1.5">
              <span dir="ltr" className="font-mono-num font-bold text-slate-900">
                SPD Type II
              </span>
              <span className="text-slate-700 text-left">
                حماية من الصواعق والتغيرات المفاجئة للجهد (DC &amp; AC)
              </span>
            </li>
            <li className="flex justify-between gap-3 border-b border-slate-100 pb-1.5">
              <span dir="ltr" className="font-mono-num font-bold text-slate-900">
                Earthing System
              </span>
              <span className="text-slate-700 text-left">
                نظام تأريض نحاسي بمقاومة ≤ 10 Ohm (المستهدف &lt; 5 Ω)
              </span>
            </li>
            <li className="flex items-start justify-between gap-3">
              <span className="font-bold text-rose-800 flex items-center gap-1 shrink-0">
                <Flame className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Fire Safety:</span>
              </span>
              <span className="text-slate-700 text-left">
                حماية قوس كهربائي (AFCI)، عزل مسار DC عن AC، ومطابقة IEC/JS
              </span>
            </li>
          </ul>
        </div>
      </div>
    </div>
  );
};

export default EquipmentSpecsAndProtection;

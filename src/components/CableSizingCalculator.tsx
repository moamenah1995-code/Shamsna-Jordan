import React, { useMemo, useState } from 'react';
import { Cable, CheckCircle2, RotateCcw, ShieldAlert, Zap } from 'lucide-react';
import {
  calculateIecCableSizing,
  type CableInstallationMethod,
  type CableSystemType,
} from '../utils/cableSizingEngine';

interface CableSizingCalculatorProps {
  defaultCurrentA?: number;
  defaultLengthM?: number;
  defaultVoltageV?: number;
  defaultSystemType?: CableSystemType;
}

const REGION_TEMP_PRESETS = [
  { id: 'north', labelAr: 'الشمال وعجلون (35°C)', tempC: 35 },
  { id: 'central', labelAr: 'عمّان والوسط (40°C)', tempC: 40 },
  { id: 'south_ghor', labelAr: 'الأغوار والعقبة ومعان (45°C)', tempC: 45 },
];

export const CableSizingCalculator: React.FC<CableSizingCalculatorProps> = ({
  defaultCurrentA = 14,
  defaultLengthM = 25,
  defaultVoltageV = 600,
  defaultSystemType = 'dc',
}) => {
  const [systemType, setSystemType] = useState<CableSystemType>(defaultSystemType);
  const [loadCurrentA, setLoadCurrentA] = useState<number>(defaultCurrentA);
  const [oneWayLengthM, setOneWayLengthM] = useState<number>(defaultLengthM);
  const [systemVoltageV, setSystemVoltageV] = useState<number>(defaultVoltageV);
  const [ambientTempC, setAmbientTempC] = useState<number>(40);
  const [installationMethod, setInstallationMethod] =
    useState<CableInstallationMethod>('conduit');
  const [maxAllowedVDropPct, setMaxAllowedVDropPct] = useState<number>(
    defaultSystemType === 'dc' ? 1.5 : 2.0
  );

  const handleSystemTypeChange = (nextType: CableSystemType) => {
    setSystemType(nextType);
    if (nextType === 'dc') {
      setSystemVoltageV(600);
      setMaxAllowedVDropPct(1.5);
      if (loadCurrentA > 35) setLoadCurrentA(14);
    } else if (nextType === 'ac_1ph') {
      setSystemVoltageV(230);
      setMaxAllowedVDropPct(2.0);
    } else {
      setSystemVoltageV(400);
      setMaxAllowedVDropPct(2.0);
    }
  };

  const handleReset = () => {
    setSystemType(defaultSystemType);
    setLoadCurrentA(defaultCurrentA);
    setOneWayLengthM(defaultLengthM);
    setSystemVoltageV(defaultVoltageV);
    setAmbientTempC(40);
    setInstallationMethod('conduit');
    setMaxAllowedVDropPct(defaultSystemType === 'dc' ? 1.5 : 2.0);
  };

  const result = useMemo(
    () =>
      calculateIecCableSizing({
        systemType,
        loadCurrentA,
        oneWayLengthM,
        systemVoltageV,
        ambientTempC,
        installationMethod,
        maxAllowedVDropPct,
      }),
    [
      systemType,
      loadCurrentA,
      oneWayLengthM,
      systemVoltageV,
      ambientTempC,
      installationMethod,
      maxAllowedVDropPct,
    ]
  );

  return (
    <div dir="rtl" className="bg-white border border-slate-200 rounded-2xl p-5 sm:p-6 space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-slate-100">
        <div className="space-y-0.5">
          <div className="flex items-center gap-2 text-xs font-bold text-amber-700">
            <Cable className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span>حاسبة مقطع الكابلات الهندسية · IEC 60364-5-52 &amp; IEC 62548</span>
          </div>
          <h3 className="font-display text-base sm:text-lg font-extrabold text-slate-900">
            اختيار مقطع الكابل (DC XLPO / AC PVC-XLPE) وهبوط الجهد وتصحيح الحرارة
          </h3>
        </div>

        <button
          type="button"
          onClick={handleReset}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-bold text-slate-700 bg-slate-100 hover:bg-slate-200 border border-slate-200 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
        >
          <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
          <span>إعادة الضبط</span>
        </button>
      </div>

      {/* Controls Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        <div className="lg:col-span-6 space-y-3.5">
          {/* Circuit Type Selector */}
          <div className="space-y-1.5">
            <span className="block text-xs font-bold text-slate-700">نوع الدائرة الكهربائية</span>
            <div className="grid grid-cols-3 gap-2">
              {(
                [
                  { id: 'dc', title: 'تيار مستمر (DC)', sub: 'XLPO H1Z2Z2-K' },
                  { id: 'ac_1ph', title: 'AC 1-فاز (230V)', sub: 'كابل 3 خطوط' },
                  { id: 'ac_3ph', title: 'AC 3-فاز (400V)', sub: 'كابل 4/5 خطوط' },
                ] as Array<{ id: CableSystemType; title: string; sub: string }>
              ).map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => handleSystemTypeChange(opt.id)}
                  className={`p-2.5 rounded-xl border text-right transition-colors cursor-pointer ${
                    systemType === opt.id
                      ? 'bg-slate-900 text-white border-slate-900'
                      : 'bg-slate-50 text-slate-700 border-slate-200 hover:border-slate-300'
                  }`}
                >
                  <div className="text-xs font-extrabold">{opt.title}</div>
                  <div
                    className={`text-[10px] font-mono-num mt-0.5 ${
                      systemType === opt.id ? 'text-amber-300' : 'text-slate-500'
                    }`}
                  >
                    {opt.sub}
                  </div>
                </button>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 text-xs">
            <div>
              <label htmlFor="cable-current" className="block font-bold text-slate-700 mb-1">
                التيار الفعلي (A)
              </label>
              <input
                id="cable-current"
                type="number"
                min={1}
                max={400}
                step={0.5}
                value={loadCurrentA}
                onChange={(e) => setLoadCurrentA(Math.max(1, Number(e.target.value) || 1))}
                className="w-full px-2.5 py-2 font-mono-num font-bold bg-slate-50 border border-slate-200 rounded-xl text-slate-900"
              />
            </div>

            <div>
              <label htmlFor="cable-length" className="block font-bold text-slate-700 mb-1">
                طول المسار (م)
              </label>
              <input
                id="cable-length"
                type="number"
                min={1}
                max={300}
                step={1}
                value={oneWayLengthM}
                onChange={(e) => setOneWayLengthM(Math.max(1, Number(e.target.value) || 1))}
                className="w-full px-2.5 py-2 font-mono-num font-bold bg-slate-50 border border-slate-200 rounded-xl text-slate-900"
              />
            </div>

            <div>
              <label htmlFor="cable-voltage" className="block font-bold text-slate-700 mb-1">
                الجهد التشغيلي (V)
              </label>
              <input
                id="cable-voltage"
                type="number"
                min={12}
                max={1500}
                value={systemVoltageV}
                onChange={(e) => setSystemVoltageV(Math.max(12, Number(e.target.value) || 230))}
                className="w-full px-2.5 py-2 font-mono-num font-bold bg-slate-50 border border-slate-200 rounded-xl text-slate-900"
              />
            </div>

            <div>
              <label htmlFor="cable-vdrop" className="block font-bold text-slate-700 mb-1">
                أقصى هبوط جهد (%)
              </label>
              <select
                id="cable-vdrop"
                value={maxAllowedVDropPct}
                onChange={(e) => setMaxAllowedVDropPct(Number(e.target.value))}
                className="w-full px-2 py-2 font-mono-num font-bold bg-slate-50 border border-slate-200 rounded-xl text-slate-900"
              >
                <option value={1.0}>1.0% (فائق الجودة)</option>
                <option value={1.5}>1.5% (موصى DC)</option>
                <option value={2.0}>2.0% (قياسي AC)</option>
                <option value={3.0}>3.0% (حد IEC الأقصى)</option>
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-xs">
            <div>
              <label htmlFor="cable-method" className="block font-bold text-slate-700 mb-1">
                طريقة التمديد (Installation Derating)
              </label>
              <select
                id="cable-method"
                value={installationMethod}
                onChange={(e) => setInstallationMethod(e.target.value as CableInstallationMethod)}
                className="w-full px-2.5 py-2 font-bold bg-slate-50 border border-slate-200 rounded-xl text-slate-900"
              >
                <option value="conduit">داخل مواسير / أنابيب معزولة (×0.80)</option>
                <option value="tray">على حامل كابلات مثقّب Tray (×0.90)</option>
                <option value="direct">تمديد هوائي مكشوف (×1.00)</option>
              </select>
            </div>

            <div>
              <label htmlFor="cable-temp" className="block font-bold text-slate-700 mb-1">
                درجة حرارة المحيط في الأردن ({ambientTempC}°C)
              </label>
              <div className="flex items-center gap-1.5">
                {REGION_TEMP_PRESETS.map((reg) => (
                  <button
                    key={reg.id}
                    type="button"
                    onClick={() => setAmbientTempC(reg.tempC)}
                    className={`flex-1 px-2 py-2 rounded-xl border text-[11px] font-bold transition-colors cursor-pointer whitespace-nowrap ${
                      ambientTempC === reg.tempC
                        ? 'bg-amber-50 border-amber-400 text-slate-900'
                        : 'bg-slate-50 border-slate-200 text-slate-600 hover:bg-slate-100'
                    }`}
                  >
                    {reg.tempC}°C
                  </button>
                ))}
                <input
                  id="cable-temp"
                  type="number"
                  min={20}
                  max={60}
                  value={ambientTempC}
                  onChange={(e) => setAmbientTempC(Math.max(20, Math.min(60, Number(e.target.value) || 40)))}
                  aria-label="درجة حرارة المحيط بالدرجة المئوية"
                  className="w-14 px-2 py-2 text-center font-mono-num font-bold bg-slate-50 border border-slate-200 rounded-xl text-slate-900"
                />
              </div>
            </div>
          </div>
        </div>

        {/* Summary Output Box */}
        <div className="lg:col-span-6 space-y-3">
          <div className="bg-slate-900 text-white rounded-2xl p-5 grid grid-cols-2 sm:grid-cols-4 gap-3">
            <div className="space-y-1">
              <div className="text-[11px] text-amber-300 font-semibold">المقطع المعتمد</div>
              <div className="font-mono-num tabular-nums text-2xl font-extrabold">
                {result.recommendedSizeMm2} <span className="text-xs font-normal">mm²</span>
              </div>
              <div className="text-[10px] text-slate-400">نحاس قياسي IEC</div>
            </div>

            <div className="space-y-1">
              <div className="text-[11px] text-slate-300 font-semibold">هبوط الجهد (ΔV)</div>
              <div
                className={`font-mono-num tabular-nums text-2xl font-extrabold ${
                  result.recommendedCandidate.vDropOk ? 'text-emerald-400' : 'text-rose-400'
                }`}
              >
                {result.recommendedCandidate.voltageDropPct}%
              </div>
              <div dir="ltr" className="text-[10px] font-mono-num tabular-nums text-slate-400 text-right">
                {result.recommendedCandidate.voltageDropV} V ({result.recommendedCandidate.powerLossW} W loss)
              </div>
            </div>

            <div className="space-y-1">
              <div className="text-[11px] text-slate-300 font-semibold">تحمّل الكابل الفعلي</div>
              <div className="font-mono-num tabular-nums text-xl font-extrabold text-white">
                {result.recommendedCandidate.deratedAmpacityA} <span className="text-xs font-normal">A</span>
              </div>
              <div dir="ltr" className="text-[10px] font-mono-num tabular-nums text-slate-400 text-right">
                Req 1.25×I = {result.requiredContinuousCurrentA} A
              </div>
            </div>

            <div className="space-y-1">
              <div className="text-[11px] text-slate-300 font-semibold">القاطع المقترح (MCB)</div>
              <div className="font-mono-num tabular-nums text-xl font-extrabold text-amber-300">
                {result.recommendedBreakerA} <span className="text-xs font-normal">A</span>
              </div>
              <div className="text-[10px] text-slate-400">معامل تصحيح {result.combinedDeratingFactor}×</div>
            </div>
          </div>

          <div
            className={`rounded-xl border p-3.5 text-xs flex items-start gap-2.5 leading-relaxed ${
              result.meetsIecLimit
                ? 'bg-emerald-50/70 border-emerald-200 text-emerald-950'
                : 'bg-rose-50 border-rose-200 text-rose-900'
            }`}
          >
            {result.meetsIecLimit ? (
              <CheckCircle2 className="w-4 h-4 text-emerald-700 shrink-0 mt-0.5" aria-hidden="true" />
            ) : (
              <ShieldAlert className="w-4 h-4 text-rose-700 shrink-0 mt-0.5" aria-hidden="true" />
            )}
            <div className="space-y-1">
              <div className="font-extrabold">{result.cableStandardSpecAr}</div>
              <div className="text-slate-700">{result.engineeringNoteAr}</div>
            </div>
          </div>
        </div>
      </div>

      {/* IEC Candidate Comparison Table */}
      <div className="overflow-x-auto border border-slate-200 rounded-xl">
        <table className="w-full text-xs text-right border-collapse">
          <thead>
            <tr className="bg-slate-50 border-b border-slate-200 text-slate-700 font-bold">
              <th className="py-2.5 px-3 whitespace-nowrap">المقطع (mm²)</th>
              <th className="py-2.5 px-3 whitespace-nowrap">التحمل القياسي</th>
              <th className="py-2.5 px-3 whitespace-nowrap">التحمل المصحح (Temp/Method)</th>
              <th className="py-2.5 px-3 whitespace-nowrap">هبوط الجهد (V / %)</th>
              <th className="py-2.5 px-3 whitespace-nowrap">الفقد الحراري (W)</th>
              <th className="py-2.5 px-3 whitespace-nowrap">تقييم IEC 60364-5-52</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {result.candidates.slice(0, 7).map((c) => {
              const isSelected = c.sizeMm2 === result.recommendedSizeMm2;
              return (
                <tr key={c.sizeMm2} className={isSelected ? 'bg-amber-50/70 font-semibold' : ''}>
                  <td dir="ltr" className="py-2 px-3 font-mono-num tabular-nums font-extrabold text-slate-900 text-right whitespace-nowrap">
                    {c.sizeMm2} mm²
                  </td>
                  <td dir="ltr" className="py-2 px-3 font-mono-num tabular-nums text-slate-600 text-right whitespace-nowrap">
                    {c.baseAmpacityA} A
                  </td>
                  <td
                    dir="ltr"
                    className={`py-2 px-3 font-mono-num tabular-nums text-right whitespace-nowrap ${
                      c.ampacityOk ? 'text-slate-900' : 'text-rose-700'
                    }`}
                  >
                    {c.deratedAmpacityA} A
                  </td>
                  <td
                    dir="ltr"
                    className={`py-2 px-3 font-mono-num tabular-nums text-right whitespace-nowrap ${
                      c.vDropOk ? 'text-emerald-700 font-bold' : 'text-rose-700'
                    }`}
                  >
                    {c.voltageDropV} V ({c.voltageDropPct}%)
                  </td>
                  <td dir="ltr" className="py-2 px-3 font-mono-num tabular-nums text-slate-700 text-right whitespace-nowrap">
                    {c.powerLossW} W
                  </td>
                  <td className="py-2 px-3 whitespace-nowrap">
                    {isSelected && c.overallOk ? (
                      <span className="inline-flex items-center gap-1 font-bold text-emerald-800">
                        <Zap className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>مختار ومطابق</span>
                      </span>
                    ) : c.overallOk ? (
                      <span className="text-emerald-700 font-semibold">مطابق (أكبر من الحاجة)</span>
                    ) : !c.ampacityOk ? (
                      <span className="text-rose-700">تيار أقل من 1.25×I</span>
                    ) : (
                      <span className="text-amber-800">هبوط جهد &gt; {maxAllowedVDropPct}%</span>
                    )}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
};

export default CableSizingCalculator;

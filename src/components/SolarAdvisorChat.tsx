import React, { useEffect, useRef, useState } from 'react';
import {
  Compass,
  ExternalLink,
  Globe,
  Mail,
  MapPin,
  MessageCircle,
  MessageSquare,
  Phone,
  RotateCcw,
  Send,
  Sparkles,
  X,
} from 'lucide-react';
import { FullSolarFeasibilityResult, formatNumber } from '../utils/calculatorEngine';

interface GroundingSource {
  type: 'maps' | 'web';
  title: string;
  uri: string;
  snippet?: string;
}

interface ChatContactActions {
  whatsappUrl: string;
  whatsappLabel: string;
  phoneNumber: string;
  email: string;
}

interface ChatMessage {
  id: string;
  role: 'user' | 'model';
  text: string;
  usedTool?: 'maps' | 'search';
  groundingSources?: GroundingSource[];
  contactActions?: ChatContactActions;
}

interface SolarAdvisorChatProps {
  result: FullSolarFeasibilityResult;
  defaultOpen?: boolean;
}

type ScriptOptionId = 'how_it_works' | 'sources_standards' | 'is_free' | 'private_consultation';

interface ScriptOption {
  id: ScriptOptionId;
  label: string;
  reply: string;
  contactActions?: ChatContactActions;
}

const WELCOME_MESSAGE_TEXT = `مرحباً بك في منصة شمسنا الأردن (engpvjo.com).
أداة تقدير أولي ودراسة جدوى مبدئية بإشراف م. مؤمنة أحمد العليمات.
اختر الموضوع المطلوب للعرض المباشر:`;

const MAIN_MENU_OPTIONS: ScriptOption[] = [
  {
    id: 'how_it_works',
    label: '01 · مسارات الحساب (المنزلي / التجاري / الصناعي)',
    reply: `توفر المنصة مسارات منفصلة حسب القطاع دون تحويل إجباري للمحادثة:
- المنزلي (حتى 10 kW): فاتورة أو استهلاك، مساحة وتوجيه السطح، صافي الفوترة.
- التجاري والصناعي (C&I): نموذج 12 شهراً / CSV، معامل القدرة، الحمل الأقصى، ومخاطر التشغيل.
- أدوات الفحص السريع: هبوط الجهد (H1Z2Z2-K)، القواطع (B/C/D)، وأحمال الرياح.`,
  },
  {
    id: 'sources_standards',
    label: '02 · مصادر البيانات والافتراضات المعتمدة',
    reply: `الافتراضات المبدئية المعلنة للتقدير الأولي في الأردن:
- الإشعاع الشمسي: PVGIS 5.3 (1994–2023) و Global Solar Atlas.
- نسبة الأداء (PR): 76%–82% حسب المحافظة والحرارة.
- الغبار (Soiling): 4.5%–8.5% افتراضياً (ويرتفع إلى 15%–20% عند إهمال التنظيف).
- التدهور السنوي: 0.40% (N-Type TOPCon) إلى 0.55% (Mono-PERC).
- التسوية المالية: صافي الفوترة الفعال (45 فلس/كيلوواط ساعة للتصدير الفائض) مقابل تعرفات EMRC.`,
  },
  {
    id: 'is_free',
    label: '03 · حدود الاستخدام (التقدير الأولي مقابل التصميم المختوم)',
    reply:
      'جميع أدوات التقدير الأولي مفتوحة للاستخدام بدون تسجيل. مخرجاتها استرشادية لدراسة الجدوى المبدئية فقط ولا تغني عن الدراسة الميدانية والفحص الإنشائي والمخططات المختومة من مهندس نقابي وموافقة شركة التوزيع.',
  },
  {
    id: 'private_consultation',
    label: '04 · التواصل الهندسي لدراسة موقعية أو مراجعة عرض سعر',
    reply:
      'لترتيب دراسة ميدانية أو مراجعة عرض سعر فني ومالي لمشروع منزلي أو منشأة C&I، يمكنك التواصل مباشرة مع م. مؤمنة أحمد العليمات:',
    contactActions: {
      whatsappUrl: 'https://wa.me/962770795947',
      whatsappLabel: 'مراسلة عبر واتساب',
      phoneNumber: '+962 77 079 5947',
      email: 'moamenah1995@gmail.com',
    },
  },
];

export const SolarAdvisorChat: React.FC<SolarAdvisorChatProps> = ({
  result,
  defaultOpen = false,
}) => {
  const [isOpen, setIsOpen] = useState(defaultOpen);
  const [showAutoWelcome, setShowAutoWelcome] = useState<boolean>(() => {
    try {
      return sessionStorage.getItem('shams_chat_welcome_dismissed') !== '1';
    } catch {
      return true;
    }
  });
  const [groundingMode, setGroundingMode] = useState<'auto' | 'maps' | 'search'>('auto');
  const [draft, setDraft] = useState('');
  const [isSending, setIsSending] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      id: 'welcome',
      role: 'model',
      text: WELCOME_MESSAGE_TEXT,
    },
  ]);

  const scrollEndRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (isOpen) {
      scrollEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    }
  }, [isOpen, messages, isSending]);

  const dismissAutoWelcome = () => {
    setShowAutoWelcome(false);
    try {
      sessionStorage.setItem('shams_chat_welcome_dismissed', '1');
    } catch {
      // Ignore storage errors
    }
  };

  const handleSelectScriptOption = (option: ScriptOption) => {
    if (!isOpen) {
      setIsOpen(true);
    }
    dismissAutoWelcome();
    setErrorMsg(null);

    const now = Date.now();
    const userMsg: ChatMessage = {
      id: `u-opt-${option.id}-${now}`,
      role: 'user',
      text: option.label,
    };
    const botMsg: ChatMessage = {
      id: `m-opt-${option.id}-${now + 1}`,
      role: 'model',
      text: option.reply,
      contactActions: option.contactActions,
    };

    setMessages((prev) => [...prev, userMsg, botMsg]);
  };

  const handleResetToMainMenu = () => {
    setErrorMsg(null);
    setMessages([
      {
        id: 'welcome',
        role: 'model',
        text: WELCOME_MESSAGE_TEXT,
      },
    ]);
  };

  const matchTypedScriptOption = (text: string): ScriptOption | null => {
    const normalized = text.trim();
    if (normalized === '1' || normalized === '١') return MAIN_MENU_OPTIONS[0];
    if (normalized === '2' || normalized === '٢') return MAIN_MENU_OPTIONS[1];
    if (normalized === '3' || normalized === '٣') return MAIN_MENU_OPTIONS[2];
    if (normalized === '4' || normalized === '٤') return MAIN_MENU_OPTIONS[3];
    return null;
  };

  const sendMessage = async (textOverride?: string, modeOverride?: 'auto' | 'maps' | 'search') => {
    const cleanText = (textOverride ?? draft).trim();
    if (!cleanText || isSending) return;

    const matchedOption = matchTypedScriptOption(cleanText);
    if (matchedOption) {
      if (!textOverride) setDraft('');
      handleSelectScriptOption(matchedOption);
      return;
    }

    const chosenMode = modeOverride ?? groundingMode;
    const userMsg: ChatMessage = {
      id: `u-${Date.now()}`,
      role: 'user',
      text: cleanText,
    };

    const updatedHistory = [...messages, userMsg];
    setMessages(updatedHistory);
    if (!textOverride) setDraft('');
    setIsSending(true);
    setErrorMsg(null);

    try {
      const apiMessages = updatedHistory
        .filter((m) => m.id !== 'welcome')
        .map((m) => ({ role: m.role, text: m.text }));

      const res = await fetch('/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          messages: apiMessages,
          groundingMode: chosenMode,
          siteContext: {
            governorateNameAr: result.governorate.nameAr,
            utilityNameAr: `${result.utility.nameAr} (${result.utility.shortName})`,
            addressAr: result.siteLocation?.addressAr,
            lat: result.siteLocation?.lat ?? result.governorate.lat,
            lng: result.siteLocation?.lng ?? result.governorate.lng,
            systemSizeKwp: formatNumber(result.systemSizeKwp, 1),
            panelCount: result.panelCount,
            panelWattage: result.panelWattage,
            monthlyBillJod: Math.round(result.monthlyBillJod),
            paybackYears: result.paybackYears !== null ? formatNumber(result.paybackYears, 1) : '>25',
            tiltDeg: result.tiltDeg,
            azimuthDeg: result.azimuthDeg,
            shadingLossPct: result.shadingLossPct,
            billingScheme: result.billingScheme,
            systemArchitecture: result.systemArchitecture,
            selfConsumptionRatioPct: result.selfConsumptionRatioPct,
          },
        }),
      });

      const data = (await res.json()) as {
        reply?: string;
        usedTool?: 'maps' | 'search';
        groundingSources?: GroundingSource[];
        error?: string;
        code?: string;
      };

      if (res.status === 429 || data.code === 'RESOURCE_EXHAUSTED' || !res.ok) {
        setMessages((prev) => [
          ...prev,
          {
            id: `m-fallback-${Date.now()}`,
            role: 'model',
            text: `بناءً على بياناتك الحالية في ${result.governorate.nameAr} (${result.utility.shortName})، السعة المقترحة هي ${formatNumber(result.systemSizeKwp, 1)} kWp (${result.panelCount} لوحاً) وفترة استرداد ${result.paybackYears !== null ? `تقارب ${formatNumber(result.paybackYears, 1)} سنة` : 'تتجاوز 25 سنة'}.\n\nللحصول على إجابة هندسية مخصصة على استفسارك، يمكنك اختيار أحد خيارات القائمة الرئيسية أو التواصل مباشرة مع المهندسة مؤمنة:`,
            contactActions: MAIN_MENU_OPTIONS[3].contactActions,
          },
        ]);
        return;
      }

      setMessages((prev) => [
        ...prev,
        {
          id: `m-${Date.now()}`,
          role: 'model',
          text: data.reply || '',
          usedTool: data.usedTool,
          groundingSources: data.groundingSources,
        },
      ]);
    } catch {
      setMessages((prev) => [
        ...prev,
        {
          id: `m-offline-${Date.now()}`,
          role: 'model',
          text: `يمكنك الاعتماد على خيارات القائمة الرئيسية أعلاه أو التواصل مباشرة مع المهندسة مؤمنة أحمد العليمات للإجابة على سؤالك:`,
          contactActions: MAIN_MENU_OPTIONS[3].contactActions,
        },
      ]);
    } finally {
      setIsSending(false);
    }
  };

  return (
    <>
      {/* Auto-Welcome Card + Floating Launcher Button */}
      {!isOpen && (
        <div
          dir="rtl"
          className="no-print fixed bottom-4 left-4 z-40 flex flex-col items-start gap-2.5 max-w-[calc(100vw-2rem)]"
        >
          {showAutoWelcome && (
            <div className="hidden sm:block w-[360px] bg-white border border-slate-200 rounded-2xl shadow-xl p-4 space-y-3">
              <div className="flex items-start justify-between gap-2">
                <div className="flex items-center gap-2">
                  <div className="w-7 h-7 rounded-lg bg-slate-900 text-amber-400 flex items-center justify-center shrink-0">
                    <Sparkles className="w-4 h-4" aria-hidden="true" />
                  </div>
                  <span className="font-display font-extrabold text-xs text-slate-900">
                    بوت المستشار الهندسي
                  </span>
                </div>
                <button
                  type="button"
                  onClick={dismissAutoWelcome}
                  className="min-w-[44px] min-h-[44px] -m-1.5 flex items-center justify-center text-slate-600 hover:text-slate-900 rounded-lg hover:bg-slate-100 cursor-pointer"
                  aria-label="إخفاء رسالة الترحيب"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <p className="text-xs text-slate-700 leading-relaxed whitespace-pre-line">
                {WELCOME_MESSAGE_TEXT}
              </p>

              <div className="space-y-1.5">
                {MAIN_MENU_OPTIONS.map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => handleSelectScriptOption(opt)}
                    className="w-full text-right text-xs font-bold text-slate-800 hover:text-slate-950 bg-slate-50 hover:bg-amber-50 border border-slate-200 hover:border-amber-300 rounded-xl px-3 py-2 transition-colors cursor-pointer"
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            </div>
          )}

          <button
            type="button"
            onClick={() => {
              setIsOpen(true);
              dismissAutoWelcome();
            }}
            className="inline-flex items-center gap-2.5 px-4 py-3 rounded-2xl bg-slate-900 hover:bg-slate-800 text-white shadow-lg border border-slate-700 transition-all cursor-pointer"
            aria-label="افتح بوت المستشار الهندسي"
          >
            <Sparkles className="w-4 h-4 text-amber-400 shrink-0" aria-hidden="true" />
            <span className="text-xs sm:text-sm font-bold whitespace-nowrap">
              بوت المستشار الهندسي
            </span>
          </button>
        </div>
      )}

      {/* Slide-Over Chat Drawer */}
      {isOpen && (
        <aside
          dir="rtl"
          aria-label="بوت المستشار الهندسي — شمسنا الأردن"
          className="no-print fixed bottom-4 left-4 right-4 sm:right-auto sm:w-[430px] h-[590px] max-h-[85vh] z-50 bg-white border border-slate-300 rounded-2xl shadow-2xl flex flex-col overflow-hidden"
        >
          {/* Header */}
          <div className="bg-slate-900 text-white px-4 py-3.5 flex items-center justify-between gap-3 shrink-0">
            <div className="flex items-center gap-2.5">
              <div className="w-8 h-8 rounded-xl bg-amber-500/20 border border-amber-400/30 flex items-center justify-center text-amber-300">
                <MessageSquare className="w-4 h-4" />
              </div>
              <div>
                <div className="font-display font-bold text-sm">بوت المستشار الهندسي</div>
                <div className="text-[11px] text-slate-300">
                  بإشراف م. مؤمنة أحمد العليمات · {result.governorate.nameAr}
                </div>
              </div>
            </div>
            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={handleResetToMainMenu}
                className="inline-flex items-center gap-1 min-h-[44px] px-2.5 py-1.5 text-xs font-semibold text-amber-300 hover:text-amber-200 hover:bg-slate-800 rounded-lg transition-colors cursor-pointer"
                title="العودة إلى القائمة الرئيسية"
              >
                <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
                <span>القائمة</span>
              </button>
              <button
                type="button"
                onClick={() => setIsOpen(false)}
                className="min-w-[44px] min-h-[44px] flex items-center justify-center text-slate-200 hover:text-white rounded-lg hover:bg-slate-800 transition-colors cursor-pointer"
                aria-label="إغلاق المحادثة"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* Grounding Mode Selector */}
          <div className="bg-slate-50 border-b border-slate-200 px-3 py-2 flex items-center gap-1.5 text-[11px] shrink-0">
            <span className="text-slate-600 font-semibold ml-1">نطاق المساعدة:</span>
            <button
              type="button"
              onClick={() => setGroundingMode('auto')}
              className={`min-h-[36px] px-2.5 py-1.5 rounded-lg font-semibold transition-colors cursor-pointer ${
                groundingMode === 'auto'
                  ? 'bg-slate-900 text-white'
                  : 'bg-white text-slate-700 border border-slate-200 hover:bg-slate-100'
              }`}
            >
              استشارة ذكية
            </button>
            <button
              type="button"
              onClick={() => setGroundingMode('maps')}
              className={`inline-flex items-center gap-1 min-h-[36px] px-2.5 py-1.5 rounded-lg font-semibold transition-colors cursor-pointer ${
                groundingMode === 'maps'
                  ? 'bg-amber-700 text-white'
                  : 'bg-white text-slate-700 border border-slate-200 hover:bg-slate-100'
              }`}
            >
              <MapPin className="w-3 h-3" />
              <span>خرائط جوجل</span>
            </button>
            <button
              type="button"
              onClick={() => setGroundingMode('search')}
              className={`inline-flex items-center gap-1 min-h-[36px] px-2.5 py-1.5 rounded-lg font-semibold transition-colors cursor-pointer ${
                groundingMode === 'search'
                  ? 'bg-emerald-700 text-white'
                  : 'bg-white text-slate-700 border border-slate-200 hover:bg-slate-100'
              }`}
            >
              <Globe className="w-3 h-3" />
              <span>بحث جوجل</span>
            </button>
          </div>

          {/* Messages Scroll Area */}
          <div className="flex-1 overflow-y-auto p-4 space-y-3 bg-slate-50/50">
            {messages.map((msg) => (
              <div
                key={msg.id}
                className={`flex flex-col ${msg.role === 'user' ? 'items-start' : 'items-end'}`}
              >
                <div
                  className={`max-w-[92%] rounded-2xl px-3.5 py-2.5 text-xs sm:text-sm leading-relaxed whitespace-pre-wrap ${
                    msg.role === 'user'
                      ? 'bg-slate-900 text-white rounded-tr-sm'
                      : 'bg-white border border-slate-200 text-slate-800 rounded-tl-sm shadow-xs'
                  }`}
                >
                  {msg.text}

                  {/* Direct Contact Actions for Option 4 (WhatsApp, Phone, Email) */}
                  {msg.contactActions && (
                    <div className="mt-3 pt-2.5 border-t border-slate-100 space-y-2 text-xs">
                      <a
                        href={msg.contactActions.whatsappUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="w-full inline-flex items-center justify-center gap-2 min-h-[44px] px-3 py-2 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white font-bold transition-colors"
                      >
                        <MessageCircle className="w-4 h-4 shrink-0" aria-hidden="true" />
                        <span>واتساب: {msg.contactActions.whatsappLabel}</span>
                      </a>

                      <div className="flex flex-col gap-1.5 bg-slate-50 border border-slate-200 rounded-xl p-2.5">
                        <a
                          href={`mailto:${msg.contactActions.email}`}
                          className="inline-flex items-center gap-1.5 text-amber-800 hover:text-slate-900 font-semibold"
                        >
                          <Mail className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                          <span>البريد:</span>
                          <span dir="ltr" className="font-mono-num underline underline-offset-2">
                            {msg.contactActions.email}
                          </span>
                        </a>
                        <a
                          href="tel:+962770795947"
                          className="inline-flex items-center gap-1.5 text-slate-700 hover:text-slate-950 font-semibold"
                        >
                          <Phone className="w-3.5 h-3.5 shrink-0 text-amber-700" aria-hidden="true" />
                          <span>الهاتف المباشر:</span>
                          <span dir="ltr" className="font-mono-num underline underline-offset-2">
                            {msg.contactActions.phoneNumber}
                          </span>
                        </a>
                      </div>
                    </div>
                  )}

                  {/* Interactive Main Menu Buttons right below Welcome Message */}
                  {msg.id === 'welcome' && (
                    <div className="mt-3 pt-2.5 border-t border-slate-100 space-y-1.5">
                      {MAIN_MENU_OPTIONS.map((opt) => (
                        <button
                          key={opt.id}
                          type="button"
                          onClick={() => handleSelectScriptOption(opt)}
                          className="w-full text-right text-xs font-bold text-slate-800 hover:text-slate-950 bg-slate-50 hover:bg-amber-50 border border-slate-200 hover:border-amber-300 rounded-xl px-3 py-2 transition-colors cursor-pointer"
                        >
                          {opt.label}
                        </button>
                      ))}
                    </div>
                  )}

                  {/* Grounding Links (Mandatory Maps / Web Search citations) */}
                  {msg.groundingSources && msg.groundingSources.length > 0 && (
                    <div className="mt-3 pt-2.5 border-t border-slate-100 space-y-1.5">
                      <div className="text-[11px] font-bold text-slate-500 flex items-center gap-1">
                        {msg.usedTool === 'maps' ? (
                          <>
                            <Compass className="w-3 h-3 text-amber-600" />
                            <span>مواقع ومصادر من خرائط جوجل:</span>
                          </>
                        ) : (
                          <>
                            <Globe className="w-3 h-3 text-emerald-700" />
                            <span>مصادر من بحث جوجل:</span>
                          </>
                        )}
                      </div>
                      <ul className="space-y-1">
                        {msg.groundingSources.map((src, i) => (
                          <li key={i} className="text-[11px]">
                            <a
                              href={src.uri}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="inline-flex items-center gap-1 text-amber-800 hover:text-amber-950 underline font-semibold"
                            >
                              <ExternalLink className="w-3 h-3 shrink-0" />
                              <span>{src.title}</span>
                            </a>
                            {src.snippet && (
                              <p className="text-slate-500 text-[10px] mt-0.5 pr-4">
                                «{src.snippet}»
                              </p>
                            )}
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}
                </div>
              </div>
            ))}

            {isSending && (
              <div className="flex justify-end">
                <div className="bg-white border border-slate-200 rounded-2xl px-3.5 py-2 text-xs text-slate-500">
                  جاري التحليل والبحث الموثق...
                </div>
              </div>
            )}

            {errorMsg && (
              <div className="bg-amber-50 border border-amber-200 text-amber-900 rounded-xl px-3 py-2 text-xs">
                {errorMsg}
              </div>
            )}

            <div ref={scrollEndRef} />
          </div>

          {/* Persistent Quick Menu Strip */}
          <div className="px-3 py-2 bg-white border-t border-slate-100 flex gap-1.5 overflow-x-auto shrink-0">
            {MAIN_MENU_OPTIONS.map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() => handleSelectScriptOption(opt)}
                className="text-[11px] font-semibold bg-slate-100 hover:bg-amber-50 text-slate-700 hover:text-amber-950 border border-slate-200 px-2.5 py-1.5 rounded-lg whitespace-nowrap shrink-0 transition-colors cursor-pointer"
              >
                {opt.label}
              </button>
            ))}
          </div>

          {/* Input Composer */}
          <form
            onSubmit={(e) => {
              e.preventDefault();
              void sendMessage();
            }}
            className="p-3 bg-white border-t border-slate-200 flex items-center gap-2 shrink-0"
          >
            <input
              type="text"
              value={draft}
              onChange={(e) => setDraft(e.target.value)}
              placeholder="اختر من القائمة أو اكتب رقم الخيار (1-4) أو سؤالك..."
              className="flex-1 bg-slate-50 border border-slate-300 focus:border-amber-600 focus:outline-none rounded-xl px-3 py-2 text-xs sm:text-sm text-slate-900 placeholder:text-slate-500"
            />
            <button
              type="submit"
              disabled={!draft.trim() || isSending}
              className="min-w-[44px] min-h-[44px] flex items-center justify-center p-2.5 rounded-xl bg-amber-700 hover:bg-amber-800 disabled:opacity-50 text-white transition-colors cursor-pointer shrink-0"
              aria-label="إرسال"
            >
              <Send className="w-4 h-4" />
            </button>
          </form>
        </aside>
      )}
    </>
  );
};

export default SolarAdvisorChat;

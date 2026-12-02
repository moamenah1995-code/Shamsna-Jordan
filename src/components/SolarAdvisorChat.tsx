import React, { useEffect, useRef, useState } from 'react';
import {
  Compass,
  ExternalLink,
  Globe,
  MapPin,
  MessageSquare,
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

interface ChatMessage {
  id: string;
  role: 'user' | 'model';
  text: string;
  usedTool?: 'maps' | 'search';
  groundingSources?: GroundingSource[];
}

interface SolarAdvisorChatProps {
  result: FullSolarFeasibilityResult;
}

const QUICK_PROMPTS: Array<{ label: string; mode: 'auto' | 'maps' | 'search' }> = [
  {
    label: 'ما أفضل شركات تركيب طاقة شمسية مرخصة قريبة من موقعي؟',
    mode: 'maps',
  },
  {
    label: 'ما أحدث تعليمات صافي الفوترة والربط مع شركة الكهرباء؟',
    mode: 'search',
  },
  {
    label: 'كيف أتجنب ظل السخان الشمسي وخزانات المياه على الألواح؟',
    mode: 'auto',
  },
  {
    label: 'هل يناسبني نظام 1 فاز أم 3 فاز حسب حجم منظومتي؟',
    mode: 'auto',
  },
];

export const SolarAdvisorChat: React.FC<SolarAdvisorChatProps> = ({ result }) => {
  const [isOpen, setIsOpen] = useState(false);
  const [groundingMode, setGroundingMode] = useState<'auto' | 'maps' | 'search'>('auto');
  const [draft, setDraft] = useState('');
  const [isSending, setIsSending] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      id: 'welcome',
      role: 'model',
      text: 'أهلاً بك في المستشار الهندسي لمنصة شمسنا الأردن. يمكنني مساعدتك في اختيار شركات تركيب قريبة من موقعك عبر خرائط جوجل، أو التحقق من أحدث أنظمة التعرفة وصافي الفوترة، أو تحليل زوايا الظل لسطح منزلك.',
    },
  ]);

  const scrollEndRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (isOpen) {
      scrollEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    }
  }, [isOpen, messages, isSending]);

  const sendMessage = async (textOverride?: string, modeOverride?: 'auto' | 'maps' | 'search') => {
    const cleanText = (textOverride ?? draft).trim();
    if (!cleanText || isSending) return;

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
            paybackYears: formatNumber(result.paybackYears, 1),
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

      if (res.status === 429 || data.code === 'RESOURCE_EXHAUSTED') {
        setMessages((prev) => [
          ...prev,
          {
            id: `m-quota-${Date.now()}`,
            role: 'model',
            text: `عذراً، تم الوصول مؤقتاً إلى الحد اليومي المجاني للمستشار الذكي في هذه الجلسة.\n\nيمكنك إعادة إرسال سؤالك بعد قليل، أو الاعتماد حالياً على نتائج دراستك المباشرة في الحاسبة: محافظة ${result.governorate.nameAr} (${result.utility.shortName}) بحجم مقترح ${formatNumber(result.systemSizeKwp, 1)} kWp وعدد ${result.panelCount} لوحاً وفترة استرداد تقارب ${formatNumber(result.paybackYears, 1)} سنة.`,
          },
        ]);
        return;
      }

      if (!res.ok) {
        setErrorMsg(data.error || 'تعذر الحصول على إجابة حالياً، يرجى المحاولة بعد قليل.');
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
      setErrorMsg('تعذر الاتصال بخادم المستشار الهندسي.');
    } finally {
      setIsSending(false);
    }
  };

  return (
    <>
      {/* Floating Launcher Button */}
      {!isOpen && (
        <button
          type="button"
          onClick={() => setIsOpen(true)}
          className="no-print fixed bottom-5 left-5 z-40 inline-flex items-center gap-2.5 px-4 py-3 rounded-2xl bg-slate-900 hover:bg-slate-800 text-white shadow-lg border border-slate-700 transition-all cursor-pointer"
          aria-label="افتح المستشار الهندسي الذكي"
        >
          <Sparkles className="w-4 h-4 text-amber-400" />
          <span className="text-xs sm:text-sm font-bold">اسأل المستشار الهندسي</span>
        </button>
      )}

      {/* Slide-Over Chat Drawer */}
      {isOpen && (
        <aside
          dir="rtl"
          aria-label="المستشار الهندسي الذكي للطاقة الشمسية"
          className="no-print fixed bottom-4 left-4 right-4 sm:right-auto sm:w-[430px] h-[580px] max-h-[85vh] z-50 bg-white border border-slate-300 rounded-2xl shadow-2xl flex flex-col overflow-hidden"
        >
          {/* Header */}
          <div className="bg-slate-900 text-white px-4 py-3.5 flex items-center justify-between gap-3 shrink-0">
            <div className="flex items-center gap-2.5">
              <div className="w-8 h-8 rounded-xl bg-amber-500/20 border border-amber-400/30 flex items-center justify-center text-amber-300">
                <MessageSquare className="w-4 h-4" />
              </div>
              <div>
                <div className="font-display font-bold text-sm">المستشار الهندسي الميداني</div>
                <div className="text-[11px] text-slate-300">
                  {result.governorate.nameAr} · {result.utility.shortName} ·{' '}
                  <span className="font-mono-num">{formatNumber(result.systemSizeKwp, 1)} kWp</span>
                </div>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setIsOpen(false)}
              className="p-1.5 text-slate-300 hover:text-white rounded-lg hover:bg-slate-800 transition-colors cursor-pointer"
              aria-label="إغلاق المحادثة"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          {/* Grounding Mode Selector */}
          <div className="bg-slate-50 border-b border-slate-200 px-3 py-2 flex items-center gap-1.5 text-[11px] shrink-0">
            <span className="text-slate-500 font-semibold ml-1">مصدر التحقق:</span>
            <button
              type="button"
              onClick={() => setGroundingMode('auto')}
              className={`px-2.5 py-1 rounded-lg font-semibold transition-colors cursor-pointer ${
                groundingMode === 'auto'
                  ? 'bg-slate-900 text-white'
                  : 'bg-white text-slate-600 border border-slate-200 hover:bg-slate-100'
              }`}
            >
              تلقائي ذكي
            </button>
            <button
              type="button"
              onClick={() => setGroundingMode('maps')}
              className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-lg font-semibold transition-colors cursor-pointer ${
                groundingMode === 'maps'
                  ? 'bg-amber-600 text-white'
                  : 'bg-white text-slate-600 border border-slate-200 hover:bg-slate-100'
              }`}
            >
              <MapPin className="w-3 h-3" />
              <span>خرائط جوجل</span>
            </button>
            <button
              type="button"
              onClick={() => setGroundingMode('search')}
              className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-lg font-semibold transition-colors cursor-pointer ${
                groundingMode === 'search'
                  ? 'bg-emerald-700 text-white'
                  : 'bg-white text-slate-600 border border-slate-200 hover:bg-slate-100'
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
                  className={`max-w-[90%] rounded-2xl px-3.5 py-2.5 text-xs sm:text-sm leading-relaxed whitespace-pre-wrap ${
                    msg.role === 'user'
                      ? 'bg-slate-900 text-white rounded-tr-sm'
                      : 'bg-white border border-slate-200 text-slate-800 rounded-tl-sm shadow-xs'
                  }`}
                >
                  {msg.text}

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

          {/* Quick Prompts */}
          {messages.length <= 2 && (
            <div className="px-3 py-2 bg-white border-t border-slate-100 flex gap-1.5 overflow-x-auto shrink-0">
              {QUICK_PROMPTS.map((q, idx) => (
                <button
                  key={idx}
                  type="button"
                  onClick={() => void sendMessage(q.label, q.mode)}
                  className="text-[11px] bg-slate-100 hover:bg-amber-50 text-slate-700 hover:text-amber-950 border border-slate-200 px-2.5 py-1.5 rounded-lg whitespace-nowrap shrink-0 transition-colors cursor-pointer"
                >
                  {q.label}
                </button>
              ))}
            </div>
          )}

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
              placeholder="اسأل عن شركات تركيب قريبة، الظل، أو أنظمة الكهرباء..."
              className="flex-1 bg-slate-50 border border-slate-300 focus:border-amber-600 focus:outline-none rounded-xl px-3 py-2 text-xs sm:text-sm text-slate-900 placeholder:text-slate-400"
            />
            <button
              type="submit"
              disabled={!draft.trim() || isSending}
              className="p-2.5 rounded-xl bg-amber-600 hover:bg-amber-700 disabled:opacity-50 text-white transition-colors cursor-pointer shrink-0"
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

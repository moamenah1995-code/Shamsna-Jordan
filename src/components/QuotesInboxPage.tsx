import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  ArrowRight,
  Building2,
  Check,
  CheckCircle2,
  Copy,
  ExternalLink,
  Inbox,
  KeyRound,
  Loader2,
  Lock,
  LogOut,
  Mail,
  MapPin,
  MessageCircle,
  Phone,
  RefreshCw,
  Save,
  Search,
  Send,
  Trash2,
} from 'lucide-react';
import type {
  CompanyQuoteOffer,
  QuoteChannelStatus,
  QuoteRequestRecord,
  QuoteRequestStatus,
} from '../types/quotes';
import {
  buildAnonymizedCompanyRfqText,
  buildThreeCompanyOffersMessage,
} from '../utils/quoteMessages';

interface QuotesInboxPageProps {
  onBackHome: () => void;
  onOpenQuotePage: () => void;
}

const STATUS_META: Record<
  QuoteRequestStatus,
  { label: string; badgeClass: string }
> = {
  new: {
    label: 'طلب جديد',
    badgeClass: 'bg-amber-100 text-amber-900 border-amber-300',
  },
  pricing: {
    label: 'قيد تسعير الشركات',
    badgeClass: 'bg-sky-100 text-sky-900 border-sky-300',
  },
  offers_sent: {
    label: 'تم إرسال 3 عروض',
    badgeClass: 'bg-emerald-100 text-emerald-900 border-emerald-300',
  },
  closed: {
    label: 'مغلق / منتهي',
    badgeClass: 'bg-slate-100 text-slate-700 border-slate-300',
  },
};

export const QuotesInboxPage: React.FC<QuotesInboxPageProps> = ({
  onBackHome,
  onOpenQuotePage,
}) => {
  const [authStatus, setAuthStatus] = useState<{
    loaded: boolean;
    needsClaim: boolean;
    usingEnvPasscode: boolean;
  }>({ loaded: false, needsClaim: false, usingEnvPasscode: false });

  // Session Bearer token held strictly in memory (never localStorage/sessionStorage)
  const [bearerToken, setBearerToken] = useState<string | null>(null);
  const [passwordInput, setPasswordInput] = useState('');
  const [confirmPasswordInput, setConfirmPasswordInput] = useState('');
  const [authError, setAuthError] = useState('');
  const [authLoading, setAuthLoading] = useState(false);

  const [leads, setLeads] = useState<QuoteRequestRecord[]>([]);
  const [channelStatus, setChannelStatus] = useState<QuoteChannelStatus | null>(null);
  const [selectedLeadId, setSelectedLeadId] = useState<string | null>(null);
  const [statusFilter, setStatusFilter] = useState<'all' | QuoteRequestStatus>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [loadingLeads, setLoadingLeads] = useState(false);
  const [actionFeedback, setActionFeedback] = useState<string | null>(null);
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  // Editable draft for the active selected lead
  const [draftStatus, setDraftStatus] = useState<QuoteRequestStatus>('new');
  const [draftOffers, setDraftOffers] = useState<
    [CompanyQuoteOffer, CompanyQuoteOffer, CompanyQuoteOffer]
  >([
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
  ]);
  const [draftEngineerNotes, setDraftEngineerNotes] = useState('');
  const [isSavingDraft, setIsSavingDraft] = useState(false);
  const [isSendingOffersEmail, setIsSendingOffersEmail] = useState(false);
  const [isTestingAlert, setIsTestingAlert] = useState(false);

  const fetchAuthStatus = useCallback(async () => {
    try {
      const res = await fetch('/api/admin/quotes/auth-status');
      const data = (await res.json()) as {
        needsClaim?: boolean;
        usingEnvPasscode?: boolean;
      };
      setAuthStatus({
        loaded: true,
        needsClaim: Boolean(data.needsClaim),
        usingEnvPasscode: Boolean(data.usingEnvPasscode),
      });
    } catch {
      setAuthStatus({ loaded: true, needsClaim: false, usingEnvPasscode: false });
    }
  }, []);

  useEffect(() => {
    fetchAuthStatus();
  }, [fetchAuthStatus]);

  const fetchLeads = useCallback(
    async (tokenOverride?: string) => {
      const activeToken = tokenOverride ?? bearerToken;
      if (!activeToken) return;
      setLoadingLeads(true);
      try {
        const res = await fetch('/api/admin/quotes', {
          headers: { Authorization: `Bearer ${activeToken}` },
        });
        if (res.status === 401) {
          setBearerToken(null);
          setAuthError('انتهت جلسة الدخول. يرجى تسجيل الدخول مجدداً.');
          return;
        }
        const data = (await res.json()) as {
          ok?: boolean;
          leads?: QuoteRequestRecord[];
          channelStatus?: QuoteChannelStatus;
        };
        if (data.ok && Array.isArray(data.leads)) {
          setLeads(data.leads);
          if (data.channelStatus) setChannelStatus(data.channelStatus);
          if (data.leads.length > 0) {
            setSelectedLeadId((prev) =>
              prev && data.leads?.some((l) => l.id === prev) ? prev : data.leads![0].id
            );
          } else {
            setSelectedLeadId(null);
          }
        }
      } catch {
        setActionFeedback('تعذر تحديث قائمة الطلبات.');
      } finally {
        setLoadingLeads(false);
      }
    },
    [bearerToken]
  );

  const selectedLead = useMemo(
    () => leads.find((l) => l.id === selectedLeadId) ?? null,
    [leads, selectedLeadId]
  );

  useEffect(() => {
    if (!selectedLead) return;
    setDraftStatus(selectedLead.status);
    setDraftOffers([
      { ...selectedLead.offers[0] },
      { ...selectedLead.offers[1] },
      { ...selectedLead.offers[2] },
    ]);
    setDraftEngineerNotes(selectedLead.engineerInternalNotes || '');
  }, [selectedLead]);

  const filteredLeads = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return leads.filter((lead) => {
      if (statusFilter !== 'all' && lead.status !== statusFilter) return false;
      if (!q) return true;
      return (
        lead.fullName.toLowerCase().includes(q) ||
        lead.phone.toLowerCase().includes(q) ||
        lead.referenceCode.toLowerCase().includes(q) ||
        lead.governorateNameAr.toLowerCase().includes(q)
      );
    });
  }, [leads, statusFilter, searchQuery]);

  const handleClaimPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError('');
    if (passwordInput.length < 8) {
      setAuthError('يجب أن تكون كلمة المرور 8 أحرف على الأقل.');
      return;
    }
    if (passwordInput !== confirmPasswordInput) {
      setAuthError('كلمتا المرور غير متطابقتين.');
      return;
    }
    setAuthLoading(true);
    try {
      const res = await fetch('/api/admin/quotes/claim', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ password: passwordInput }),
      });
      const data = (await res.json()) as {
        ok?: boolean;
        token?: string;
        error?: string;
      };
      if (!res.ok || !data.token) {
        setAuthError(data.error || 'تعذر حفظ كلمة المرور.');
        await fetchAuthStatus();
        return;
      }
      setBearerToken(data.token);
      setPasswordInput('');
      setConfirmPasswordInput('');
      await fetchAuthStatus();
      await fetchLeads(data.token);
    } catch {
      setAuthError('تعذر الاتصال بالخادم.');
    } finally {
      setAuthLoading(false);
    }
  };

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError('');
    if (!passwordInput) {
      setAuthError('يرجى إدخال كلمة المرور.');
      return;
    }
    setAuthLoading(true);
    try {
      const res = await fetch('/api/admin/quotes/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ password: passwordInput }),
      });
      const data = (await res.json()) as {
        ok?: boolean;
        token?: string;
        error?: string;
      };
      if (!res.ok || !data.token) {
        setAuthError(data.error || 'كلمة المرور غير صحيحة.');
        return;
      }
      setBearerToken(data.token);
      setPasswordInput('');
      await fetchLeads(data.token);
    } catch {
      setAuthError('تعذر الاتصال بالخادم.');
    } finally {
      setAuthLoading(false);
    }
  };

  const handleCopyText = async (key: string, text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedKey(key);
      window.setTimeout(() => setCopiedKey(null), 2200);
    } catch {
      // Ignore clipboard failure
    }
  };

  const handleOfferFieldChange = (
    idx: 0 | 1 | 2,
    field: keyof CompanyQuoteOffer,
    value: string
  ) => {
    setDraftOffers((prev) => {
      const copy: [CompanyQuoteOffer, CompanyQuoteOffer, CompanyQuoteOffer] = [
        { ...prev[0] },
        { ...prev[1] },
        { ...prev[2] },
      ];
      if (field === 'totalPriceJod') {
        const num = Number(value);
        copy[idx].totalPriceJod = Number.isFinite(num) && num > 0 ? Math.round(num) : null;
      } else {
        copy[idx][field] = value;
      }
      return copy;
    });
  };

  const handleSaveDraft = async (overrideStatus?: QuoteRequestStatus) => {
    if (!selectedLead || !bearerToken) return;
    setIsSavingDraft(true);
    setActionFeedback(null);
    try {
      const res = await fetch(`/api/admin/quotes/${encodeURIComponent(selectedLead.id)}`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${bearerToken}`,
        },
        body: JSON.stringify({
          status: overrideStatus ?? draftStatus,
          offers: draftOffers,
          engineerInternalNotes: draftEngineerNotes,
        }),
      });
      const data = (await res.json()) as {
        ok?: boolean;
        lead?: QuoteRequestRecord;
        error?: string;
      };
      if (!res.ok || !data.lead) {
        setActionFeedback(data.error || 'تعذر حفظ التعديلات.');
        return;
      }
      setLeads((prev) => prev.map((l) => (l.id === data.lead!.id ? data.lead! : l)));
      setDraftStatus(data.lead.status);
      setActionFeedback('تم حفظ عروض الشركات الثلاث وتحديث حالة الطلب.');
    } catch {
      setActionFeedback('تعذر الاتصال بالخادم أثناء الحفظ.');
    } finally {
      setIsSavingDraft(false);
    }
  };

  const handleSendOffersEmail = async () => {
    if (!selectedLead || !bearerToken) return;
    setIsSendingOffersEmail(true);
    setActionFeedback(null);
    try {
      await handleSaveDraft();
      const previewLead: QuoteRequestRecord = {
        ...selectedLead,
        offers: draftOffers,
      };
      const messageText = buildThreeCompanyOffersMessage(previewLead);
      const res = await fetch(
        `/api/admin/quotes/${encodeURIComponent(selectedLead.id)}/send-offers-email`,
        {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${bearerToken}`,
          },
          body: JSON.stringify({ messageText }),
        }
      );
      const data = (await res.json()) as {
        ok?: boolean;
        lead?: QuoteRequestRecord;
        error?: string;
      };
      if (!res.ok || !data.lead) {
        setActionFeedback(data.error || 'تعذر الإرسال عبر البريد التلقائي.');
        return;
      }
      setLeads((prev) => prev.map((l) => (l.id === data.lead!.id ? data.lead! : l)));
      setDraftStatus('offers_sent');
      setActionFeedback('تم إرسال عروض الـ 3 شركات إلى بريد العميل بنجاح.');
    } catch {
      setActionFeedback('تعذر الاتصال بالخادم.');
    } finally {
      setIsSendingOffersEmail(false);
    }
  };

  const handleDeleteLead = async (id: string) => {
    if (!bearerToken) return;
    try {
      const res = await fetch(`/api/admin/quotes/${encodeURIComponent(id)}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${bearerToken}` },
      });
      if (res.ok) {
        setLeads((prev) => {
          const remaining = prev.filter((l) => l.id !== id);
          if (selectedLeadId === id) {
            setSelectedLeadId(remaining[0]?.id ?? null);
          }
          return remaining;
        });
        setActionFeedback('تم حذف الطلب من الصندوق.');
      }
    } catch {
      setActionFeedback('تعذر حذف الطلب.');
    }
  };

  const handleTestNotification = async () => {
    if (!bearerToken) return;
    setIsTestingAlert(true);
    setActionFeedback(null);
    try {
      const res = await fetch('/api/admin/quotes/test-notification', {
        method: 'POST',
        headers: { Authorization: `Bearer ${bearerToken}` },
      });
      const data = (await res.json()) as {
        ok?: boolean;
        emailSent?: boolean;
        whatsappSent?: boolean;
        channelStatus?: QuoteChannelStatus;
      };
      if (data.channelStatus) {
        setChannelStatus(data.channelStatus);
      }
      if (data.ok) {
        if (data.emailSent || data.whatsappSent) {
          setActionFeedback(
            `تم إرسال رسالة الاختبار: ${data.emailSent ? 'البريد ✓ ' : ''}${
              data.whatsappSent ? 'واتساب ✓' : ''
            }`
          );
        } else if (data.channelStatus?.autoEmailInvalid) {
          setActionFeedback(
            'مفتاح البريد RESEND_API_KEY غير صالح أو منتهي الصلاحية؛ يرجى تحديثه بمفتاح يبدأ بـ re_ في الإعدادات (Secrets). الطلبات مستمرة بالحفظ في الصندوق والإرسال المباشر عبر واتساب.'
          );
        } else {
          setActionFeedback(
            'صندوق الطلبات يعمل محلياً؛ لتفعيل الإرسال الصامت التلقائي أضف مفتاح RESEND_API_KEY أو بيانات WhatsApp Cloud في إعدادات الخادم.'
          );
        }
      }
    } catch {
      setActionFeedback('تعذر إجراء اختبار التنبيهات.');
    } finally {
      setIsTestingAlert(false);
    }
  };

  const activeDraftLeadPreview = useMemo<QuoteRequestRecord | null>(() => {
    if (!selectedLead) return null;
    return {
      ...selectedLead,
      offers: draftOffers,
    };
  }, [selectedLead, draftOffers]);

  const threeOffersWhatsappHref = activeDraftLeadPreview
    ? `https://wa.me/${activeDraftLeadPreview.normalizedWhatsappPhone}?text=${encodeURIComponent(
        buildThreeCompanyOffersMessage(activeDraftLeadPreview)
      )}`
    : '#';

  const threeOffersMailtoHref =
    activeDraftLeadPreview && activeDraftLeadPreview.customerEmail
      ? `mailto:${encodeURIComponent(
          activeDraftLeadPreview.customerEmail
        )}?subject=${encodeURIComponent(
          `عروض أسعار 3 شركات طاقة شمسية لطلبك (${activeDraftLeadPreview.referenceCode}) - شمسنا الأردن`
        )}&body=${encodeURIComponent(buildThreeCompanyOffersMessage(activeDraftLeadPreview))}`
      : null;

  return (
    <section dir="rtl" className="py-10 sm:py-12 bg-slate-50 min-h-[80vh]">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 space-y-6">
        {/* Top Navigation Breadcrumb */}
        <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-slate-200">
          <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500">
            <button
              type="button"
              onClick={onBackHome}
              className="inline-flex items-center gap-1.5 font-bold text-slate-900 hover:text-amber-700 transition-colors cursor-pointer"
            >
              <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
              <span>الصفحة الرئيسية</span>
            </button>
            <span aria-hidden="true" className="text-slate-300">
              ·
            </span>
            <button
              type="button"
              onClick={onOpenQuotePage}
              className="hover:text-slate-900 transition-colors cursor-pointer"
            >
              نموذج طلب العرض
            </button>
            <span aria-hidden="true" className="text-slate-300">
              ·
            </span>
            <span className="font-semibold text-amber-700">
              صندوق طلبات العروض وإرسال عروض 3 شركات
            </span>
          </div>

          {bearerToken && (
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => fetchLeads()}
                disabled={loadingLeads}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-bold text-slate-700 bg-white border border-slate-200 hover:bg-slate-100 rounded-xl transition-colors cursor-pointer"
              >
                <RefreshCw
                  className={`w-3.5 h-3.5 ${loadingLeads ? 'animate-spin' : ''}`}
                  aria-hidden="true"
                />
                <span>تحديث</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  setBearerToken(null);
                  setLeads([]);
                }}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-bold text-red-700 bg-red-50 border border-red-200 hover:bg-red-100 rounded-xl transition-colors cursor-pointer"
              >
                <LogOut className="w-3.5 h-3.5" aria-hidden="true" />
                <span>تسجيل الخروج</span>
              </button>
            </div>
          )}
        </div>

        {/* Auth Gate */}
        {!bearerToken ? (
          <div className="max-w-md mx-auto bg-white border border-slate-200 rounded-2xl p-6 sm:p-8 shadow-xs space-y-5">
            <div className="flex items-center gap-3">
              <div className="w-11 h-11 rounded-xl bg-slate-900 text-amber-400 flex items-center justify-center shrink-0">
                <Lock className="w-5 h-5" aria-hidden="true" />
              </div>
              <div>
                <h1 className="font-display text-lg font-extrabold text-slate-900">
                  {authStatus.needsClaim
                    ? 'إعداد كلمة مرور صندوق الطلبات لأول مرة'
                    : 'دخول الإشراف الهندسي لصندوق الطلبات'}
                </h1>
                <p className="text-xs text-slate-500 mt-0.5">
                  م. مؤمنة أحمد العليمات · إدارة طلبات عروض الأسعار وإرسال عروض 3 شركات
                </p>
              </div>
            </div>

            {!authStatus.loaded ? (
              <div className="py-6 text-center text-xs text-slate-500">
                جاري التحقق من حالة الحماية...
              </div>
            ) : authStatus.needsClaim ? (
              <form onSubmit={handleClaimPassword} className="space-y-4">
                <div className="bg-amber-50 border border-amber-200 rounded-xl p-3 text-xs text-amber-900 leading-relaxed">
                  أنشئي كلمة مرور خاصة بكِ الآن لحماية بيانات العملاء في صندوق الطلبات (أو اضبطي{' '}
                  <span dir="ltr" className="font-mono-num font-bold">ADMIN_PASSCODE</span> في إعدادات الخادم).
                </div>
                <div>
                  <label htmlFor="claim-pass" className="block text-xs font-bold text-slate-800 mb-1.5">
                    كلمة المرور الجديدة (8 أحرف على الأقل)
                  </label>
                  <input
                    id="claim-pass"
                    type="password"
                    required
                    minLength={8}
                    value={passwordInput}
                    onChange={(e) => setPasswordInput(e.target.value)}
                    className="w-full px-3.5 py-2.5 text-sm bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-amber-500"
                  />
                </div>
                <div>
                  <label htmlFor="claim-pass-2" className="block text-xs font-bold text-slate-800 mb-1.5">
                    تأكيد كلمة المرور
                  </label>
                  <input
                    id="claim-pass-2"
                    type="password"
                    required
                    minLength={8}
                    value={confirmPasswordInput}
                    onChange={(e) => setConfirmPasswordInput(e.target.value)}
                    className="w-full px-3.5 py-2.5 text-sm bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-amber-500"
                  />
                </div>
                {authError && (
                  <p role="alert" className="text-xs font-semibold text-red-700 bg-red-50 border border-red-200 rounded-lg px-3 py-2">
                    {authError}
                  </p>
                )}
                <button
                  type="submit"
                  disabled={authLoading}
                  className="w-full inline-flex items-center justify-center gap-2 py-3 text-sm font-extrabold text-slate-950 bg-amber-400 hover:bg-amber-500 rounded-xl transition-colors cursor-pointer"
                >
                  {authLoading ? (
                    <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />
                  ) : (
                    <KeyRound className="w-4 h-4" aria-hidden="true" />
                  )}
                  <span>حفظ كلمة المرور وفتح الصندوق</span>
                </button>
              </form>
            ) : (
              <form onSubmit={handleLogin} className="space-y-4">
                <div>
                  <label htmlFor="admin-pass" className="block text-xs font-bold text-slate-800 mb-1.5">
                    كلمة مرور الإشراف الهندسي
                  </label>
                  <input
                    id="admin-pass"
                    type="password"
                    required
                    value={passwordInput}
                    onChange={(e) => setPasswordInput(e.target.value)}
                    placeholder="أدخلي كلمة المرور"
                    className="w-full px-3.5 py-2.5 text-sm bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-amber-500"
                  />
                </div>
                {authError && (
                  <p role="alert" className="text-xs font-semibold text-red-700 bg-red-50 border border-red-200 rounded-lg px-3 py-2">
                    {authError}
                  </p>
                )}
                <button
                  type="submit"
                  disabled={authLoading}
                  className="w-full inline-flex items-center justify-center gap-2 py-3 text-sm font-extrabold text-white bg-slate-900 hover:bg-slate-800 rounded-xl transition-colors cursor-pointer"
                >
                  {authLoading ? (
                    <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />
                  ) : (
                    <Lock className="w-4 h-4" aria-hidden="true" />
                  )}
                  <span>دخول إلى طلبات العملاء</span>
                </button>
              </form>
            )}
          </div>
        ) : (
          <>
            {/* Notification Channel Health Bar */}
            {channelStatus && (
              <div className="bg-white border border-slate-200 rounded-2xl p-4 sm:p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
                <div className="space-y-1.5">
                  <div className="text-xs font-bold text-amber-700">
                    إعدادات استلام الطلبات للمهندسة: {channelStatus.ownerNameAr}
                  </div>
                  <div className="flex flex-wrap items-center gap-3 text-xs text-slate-700">
                    <span className="inline-flex items-center gap-1.5 bg-emerald-50 border border-emerald-200 text-emerald-800 px-2.5 py-1 rounded-lg font-semibold">
                      <Inbox className="w-3.5 h-3.5" aria-hidden="true" />
                      صندوق الموقع: فعّال ({leads.length} طلب)
                    </span>
                    <span
                      className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg border font-semibold ${
                        channelStatus.autoEmailConfigured
                          ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
                          : channelStatus.autoEmailInvalid
                            ? 'bg-amber-50 border-amber-300 text-amber-900'
                            : 'bg-slate-50 border-slate-200 text-slate-600'
                      }`}
                    >
                      <Mail className="w-3.5 h-3.5" aria-hidden="true" />
                      <span dir="ltr">{channelStatus.ownerEmail}</span>
                      <span>
                        {channelStatus.autoEmailConfigured
                          ? '(تلقائي ✓)'
                          : channelStatus.autoEmailInvalid
                            ? '(مفتاح Resend غير صالح — يُرجى تحديثه)'
                            : '(ربط يدوي / يحتاج RESEND_API_KEY للتلقائي)'}
                      </span>
                    </span>
                    <span
                      className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg border font-semibold ${
                        channelStatus.autoWhatsappCloudConfigured
                          ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
                          : 'bg-slate-50 border-slate-200 text-slate-600'
                      }`}
                    >
                      <MessageCircle className="w-3.5 h-3.5" aria-hidden="true" />
                      <span dir="ltr">{channelStatus.ownerWhatsappDisplay}</span>
                      <span>
                        {channelStatus.autoWhatsappCloudConfigured
                          ? '(واتساب سحابي ✓)'
                          : '(إرسال فوري عبر زر العميل)'}
                      </span>
                    </span>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={handleTestNotification}
                  disabled={isTestingAlert}
                  className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-bold text-slate-900 bg-amber-400 hover:bg-amber-500 rounded-xl transition-colors shrink-0 cursor-pointer"
                >
                  {isTestingAlert ? (
                    <Loader2 className="w-3.5 h-3.5 animate-spin" aria-hidden="true" />
                  ) : (
                    <Send className="w-3.5 h-3.5" aria-hidden="true" />
                  )}
                  <span>اختبار قناة التنبيه</span>
                </button>
              </div>
            )}

            {actionFeedback && (
              <div className="bg-emerald-50 border border-emerald-200 text-emerald-900 text-xs font-semibold px-4 py-3 rounded-xl flex items-center justify-between">
                <span>{actionFeedback}</span>
                <button
                  type="button"
                  onClick={() => setActionFeedback(null)}
                  className="text-emerald-700 hover:text-emerald-950 font-bold cursor-pointer"
                >
                  إغلاق
                </button>
              </div>
            )}

            {/* Main Split Workspace */}
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
              {/* Left Column (4 cols): Lead Queue */}
              <div className="lg:col-span-4 bg-white border border-slate-200 rounded-2xl p-4 space-y-3">
                <div className="relative">
                  <Search
                    className="w-4 h-4 text-slate-400 absolute right-3 top-1/2 -translate-y-1/2"
                    aria-hidden="true"
                  />
                  <input
                    type="text"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="ابحثي بالاسم، الهاتف، المرجع، المحافظة..."
                    className="w-full pr-9 pl-3 py-2 text-xs bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-amber-500"
                  />
                </div>

                <div className="flex flex-wrap gap-1.5 text-[11px]">
                  {(
                    [
                      { id: 'all', label: `الكل (${leads.length})` },
                      { id: 'new', label: 'جديد' },
                      { id: 'pricing', label: 'قيد التسعير' },
                      { id: 'offers_sent', label: 'تم الإرسال' },
                    ] as const
                  ).map((tab) => (
                    <button
                      key={tab.id}
                      type="button"
                      onClick={() => setStatusFilter(tab.id)}
                      className={`px-2.5 py-1.5 rounded-lg font-bold border cursor-pointer transition-colors ${
                        statusFilter === tab.id
                          ? 'bg-slate-900 text-white border-slate-900'
                          : 'bg-slate-50 text-slate-600 border-slate-200 hover:bg-slate-100'
                      }`}
                    >
                      {tab.label}
                    </button>
                  ))}
                </div>

                <div className="space-y-2 max-h-[620px] overflow-y-auto pl-1">
                  {filteredLeads.length === 0 ? (
                    <div className="text-center py-10 text-xs text-slate-500">
                      لا توجد طلبات مطابقة حالياً.
                    </div>
                  ) : (
                    filteredLeads.map((lead) => {
                      const active = lead.id === selectedLeadId;
                      const meta = STATUS_META[lead.status];
                      return (
                        <button
                          key={lead.id}
                          type="button"
                          onClick={() => setSelectedLeadId(lead.id)}
                          className={`w-full text-right p-3.5 rounded-xl border transition-all cursor-pointer space-y-1.5 ${
                            active
                              ? 'bg-amber-50/70 border-amber-400 shadow-xs'
                              : 'bg-white border-slate-200 hover:border-slate-300'
                          }`}
                        >
                          <div className="flex items-center justify-between gap-2">
                            <span className="font-bold text-sm text-slate-900 truncate">
                              {lead.fullName}
                            </span>
                            <span
                              className={`text-[10px] font-bold px-2 py-0.5 rounded-md border shrink-0 ${meta.badgeClass}`}
                            >
                              {meta.label}
                            </span>
                          </div>
                          <div className="flex items-center justify-between text-xs text-slate-600">
                            <span className="font-mono-num" dir="ltr">
                              {lead.phone}
                            </span>
                            <span className="font-mono-num font-bold text-amber-800">
                              {lead.specs.systemSizeKwp} kWp
                            </span>
                          </div>
                          <div className="flex items-center justify-between text-[11px] text-slate-500">
                            <span>
                              {lead.governorateNameAr} ({lead.utilityId})
                            </span>
                            <span className="font-mono-num">{lead.referenceCode}</span>
                          </div>
                        </button>
                      );
                    })
                  )}
                </div>
              </div>

              {/* Right Column (8 cols): Full Engineering Spec Sheet + 3-Company Offer Composer */}
              <div className="lg:col-span-8 space-y-5">
                {!selectedLead ? (
                  <div className="bg-white border border-slate-200 rounded-2xl p-10 text-center space-y-2">
                    <Inbox className="w-10 h-10 text-slate-300 mx-auto" aria-hidden="true" />
                    <div className="font-bold text-slate-700">
                      اختاري طلباً من القائمة لعرض مواصفاته وتجهيز عروض 3 شركات
                    </div>
                  </div>
                ) : (
                  <>
                    {/* Customer & Technical Spec Card */}
                    <div className="bg-white border border-slate-200 rounded-2xl p-5 sm:p-6 space-y-4">
                      <div className="flex flex-wrap items-start justify-between gap-3 pb-3 border-b border-slate-100">
                        <div>
                          <div className="flex items-center gap-2">
                            <h2 className="font-display text-lg font-extrabold text-slate-900">
                              {selectedLead.fullName}
                            </h2>
                            <span className="font-mono-num text-xs font-bold px-2 py-0.5 bg-slate-100 text-slate-700 rounded-md">
                              {selectedLead.referenceCode}
                            </span>
                          </div>
                          <div className="text-xs text-slate-500 mt-1">
                            تاريخ الطلب:{' '}
                            <span dir="ltr" className="font-mono-num">
                              {new Date(selectedLead.createdAt).toLocaleString('ar-JO')}
                            </span>
                          </div>
                        </div>

                        <div className="flex flex-wrap items-center gap-2">
                          <a
                            href={`tel:${selectedLead.phone}`}
                            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-bold text-slate-800 bg-slate-100 hover:bg-slate-200 rounded-lg"
                          >
                            <Phone className="w-3.5 h-3.5" aria-hidden="true" />
                            <span dir="ltr">{selectedLead.phone}</span>
                          </a>
                          <a
                            href={`https://wa.me/${selectedLead.normalizedWhatsappPhone}`}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-bold text-white bg-emerald-600 hover:bg-emerald-700 rounded-lg"
                          >
                            <MessageCircle className="w-3.5 h-3.5" aria-hidden="true" />
                            <span>محادثة واتساب</span>
                          </a>
                          <button
                            type="button"
                            onClick={() => handleDeleteLead(selectedLead.id)}
                            title="حذف الطلب"
                            className="p-1.5 text-slate-400 hover:text-red-600 rounded-lg cursor-pointer"
                          >
                            <Trash2 className="w-4 h-4" aria-hidden="true" />
                          </button>
                        </div>
                      </div>

                      {/* Technical Specs Grid */}
                      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
                        <div className="bg-amber-50/70 border border-amber-200 rounded-xl p-3">
                          <div className="text-slate-500">القدرة المقترحة</div>
                          <div className="font-mono-num font-extrabold text-amber-800 text-sm mt-0.5">
                            {selectedLead.specs.systemSizeKwp} kWp
                          </div>
                          <div className="text-[11px] text-slate-600">
                            {selectedLead.specs.panelCount} لوح × {selectedLead.specs.panelWattage}W
                          </div>
                        </div>

                        <div className="bg-slate-50 border border-slate-200 rounded-xl p-3">
                          <div className="text-slate-500">المحافظة / العداد</div>
                          <div className="font-bold text-slate-900 mt-0.5">
                            {selectedLead.governorateNameAr} ({selectedLead.utilityId})
                          </div>
                          <div className="text-[11px] text-slate-600">
                            {selectedLead.specs.contractualPhase === '3_phase' ? '3 فاز' : '1 فاز'} ·{' '}
                            {selectedLead.specs.systemArchitecture}
                          </div>
                        </div>

                        <div className="bg-slate-50 border border-slate-200 rounded-xl p-3">
                          <div className="text-slate-500">السطح والمساحة</div>
                          <div className="font-bold text-slate-900 mt-0.5">
                            {selectedLead.roofType}
                          </div>
                          <div className="text-[11px] text-slate-600 font-mono-num">
                            مطلوب {selectedLead.specs.requiredAreaM2} م²
                            {selectedLead.specs.availableRoofAreaM2
                              ? ` / متاح ${selectedLead.specs.availableRoofAreaM2} م²`
                              : ''}
                          </div>
                        </div>

                        <div className="bg-slate-50 border border-slate-200 rounded-xl p-3">
                          <div className="text-slate-500">الاستهلاك / البطاريات</div>
                          <div className="font-mono-num font-bold text-slate-900 mt-0.5">
                            {selectedLead.specs.monthlyKwh} kWh/شهر
                          </div>
                          <div className="text-[11px] text-slate-600 font-mono-num">
                            {selectedLead.specs.batteryCapacityKwh > 0
                              ? `بطاريات: ${selectedLead.specs.batteryCapacityKwh} kWh`
                              : `ميزانية ~${selectedLead.specs.estimatedCostMinJod}-${selectedLead.specs.estimatedCostMaxJod} د.أ`}
                          </div>
                        </div>
                      </div>

                      <div className="flex flex-wrap items-center justify-between gap-3 pt-1 text-xs">
                        <div className="flex flex-wrap items-center gap-3 text-slate-600">
                          <span>
                            ميل: <strong className="font-mono-num">{selectedLead.specs.tiltDeg}°</strong> · اتجاه:{' '}
                            <strong className="font-mono-num">{selectedLead.specs.azimuthDeg}°</strong>
                          </span>
                          {selectedLead.customerEmail && (
                            <span dir="ltr" className="font-mono-num text-slate-700">
                              {selectedLead.customerEmail}
                            </span>
                          )}
                          {selectedLead.specs.siteLocation && (
                            <a
                              href={selectedLead.specs.siteLocation.googleMapsUrl}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="inline-flex items-center gap-1 font-bold text-emerald-700 hover:underline"
                            >
                              <MapPin className="w-3.5 h-3.5" aria-hidden="true" />
                              <span>موقع المنزل على خرائط جوجل</span>
                              <ExternalLink className="w-3 h-3" aria-hidden="true" />
                            </a>
                          )}
                        </div>

                        <button
                          type="button"
                          onClick={() =>
                            handleCopyText(
                              `rfq-${selectedLead.id}`,
                              buildAnonymizedCompanyRfqText(selectedLead)
                            )
                          }
                          className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-bold text-slate-900 bg-amber-100 hover:bg-amber-200 border border-amber-300 rounded-xl transition-colors cursor-pointer"
                        >
                          {copiedKey === `rfq-${selectedLead.id}` ? (
                            <Check className="w-3.5 h-3.5 text-emerald-700" aria-hidden="true" />
                          ) : (
                            <Copy className="w-3.5 h-3.5 text-amber-800" aria-hidden="true" />
                          )}
                          <span>
                            {copiedKey === `rfq-${selectedLead.id}`
                              ? 'تم نسخ طلب التسعير للشركات'
                              : 'نسخ المواصفات لطلب تسعير من 3 شركات (بدون رقم العميل)'}
                          </span>
                        </button>
                      </div>

                      {selectedLead.notes && (
                        <div className="bg-slate-50 border border-slate-200 rounded-xl p-3 text-xs text-slate-700">
                          <strong className="text-slate-900">ملاحظات العميل:</strong> {selectedLead.notes}
                        </div>
                      )}
                    </div>

                    {/* 3-Company Offers Composer & Customer Dispatch Card */}
                    <div className="bg-white border border-slate-200 rounded-2xl p-5 sm:p-6 space-y-4">
                      <div className="flex flex-wrap items-center justify-between gap-3">
                        <div className="flex items-center gap-2">
                          <Building2 className="w-5 h-5 text-amber-600" aria-hidden="true" />
                          <h3 className="font-display text-base font-extrabold text-slate-900">
                            تجهيز وإرسال عروض الأسعار من 3 شركات معتمدة للعميل
                          </h3>
                        </div>

                        <select
                          value={draftStatus}
                          onChange={(e) => setDraftStatus(e.target.value as QuoteRequestStatus)}
                          aria-label="حالة الطلب"
                          className="px-3 py-1.5 text-xs font-bold bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-amber-500"
                        >
                          <option value="new">طلب جديد</option>
                          <option value="pricing">قيد تسعير الشركات</option>
                          <option value="offers_sent">تم إرسال 3 عروض</option>
                          <option value="closed">مغلق / منتهي</option>
                        </select>
                      </div>

                      <div className="grid grid-cols-1 md:grid-cols-3 gap-3.5">
                        {([0, 1, 2] as const).map((idx) => {
                          const offer = draftOffers[idx];
                          return (
                            <div
                              key={idx}
                              className="bg-slate-50 border border-slate-200 rounded-xl p-3.5 space-y-2.5"
                            >
                              <div className="text-xs font-extrabold text-slate-800">
                                العرض رقم ({idx + 1})
                              </div>
                              <input
                                type="text"
                                placeholder={`اسم الشركة ${idx + 1}`}
                                value={offer.companyName}
                                onChange={(e) =>
                                  handleOfferFieldChange(idx, 'companyName', e.target.value)
                                }
                                className="w-full px-3 py-2 text-xs bg-white border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-amber-500"
                              />
                              <input
                                type="number"
                                min={0}
                                dir="ltr"
                                placeholder="السعر الإجمالي (د.أ)"
                                value={offer.totalPriceJod ?? ''}
                                onChange={(e) =>
                                  handleOfferFieldChange(idx, 'totalPriceJod', e.target.value)
                                }
                                className="w-full px-3 py-2 text-xs text-right font-mono-num bg-white border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-amber-500"
                              />
                              <input
                                type="text"
                                placeholder="المعدات (مثال: Longi + Huawei)"
                                value={offer.equipmentSummary}
                                onChange={(e) =>
                                  handleOfferFieldChange(idx, 'equipmentSummary', e.target.value)
                                }
                                className="w-full px-3 py-2 text-xs bg-white border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-amber-500"
                              />
                              <input
                                type="text"
                                placeholder="الكفالة (مثال: 10 سنوات عاكس / 25 لوح)"
                                value={offer.warrantySummary}
                                onChange={(e) =>
                                  handleOfferFieldChange(idx, 'warrantySummary', e.target.value)
                                }
                                className="w-full px-3 py-2 text-xs bg-white border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-amber-500"
                              />
                              <input
                                type="text"
                                placeholder="مدة التركيب (مثال: 5 أيام عمل)"
                                value={offer.executionDays}
                                onChange={(e) =>
                                  handleOfferFieldChange(idx, 'executionDays', e.target.value)
                                }
                                className="w-full px-3 py-2 text-xs bg-white border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-amber-500"
                              />
                              <input
                                type="text"
                                placeholder="ملاحظة مختصرة للعميل"
                                value={offer.notes}
                                onChange={(e) =>
                                  handleOfferFieldChange(idx, 'notes', e.target.value)
                                }
                                className="w-full px-3 py-2 text-xs bg-white border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-amber-500"
                              />
                            </div>
                          );
                        })}
                      </div>

                      <div>
                        <label
                          htmlFor="eng-notes"
                          className="block text-xs font-bold text-slate-700 mb-1"
                        >
                          ملاحظات المتابعة الداخلية (لا تظهر للعميل)
                        </label>
                        <textarea
                          id="eng-notes"
                          rows={2}
                          value={draftEngineerNotes}
                          onChange={(e) => setDraftEngineerNotes(e.target.value)}
                          placeholder="سجل متابعة الشركات التي تم التواصل معها..."
                          className="w-full px-3 py-2 text-xs bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-amber-500"
                        />
                      </div>

                      <div className="flex flex-wrap items-center gap-2.5 pt-2 border-t border-slate-100">
                        <button
                          type="button"
                          onClick={() => handleSaveDraft()}
                          disabled={isSavingDraft}
                          className="inline-flex items-center gap-1.5 px-4 py-2.5 text-xs font-extrabold text-slate-950 bg-amber-400 hover:bg-amber-500 rounded-xl transition-colors cursor-pointer"
                        >
                          {isSavingDraft ? (
                            <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />
                          ) : (
                            <Save className="w-4 h-4" aria-hidden="true" />
                          )}
                          <span>حفظ العروض الثلاثة</span>
                        </button>

                        <a
                          href={threeOffersWhatsappHref}
                          target="_blank"
                          rel="noopener noreferrer"
                          onClick={() => handleSaveDraft('offers_sent')}
                          className="inline-flex items-center gap-1.5 px-4 py-2.5 text-xs font-extrabold text-white bg-emerald-600 hover:bg-emerald-700 rounded-xl transition-colors"
                        >
                          <MessageCircle className="w-4 h-4" aria-hidden="true" />
                          <span>إرسال العروض الثلاثة للعميل عبر واتساب</span>
                        </a>

                        {selectedLead.customerEmail && channelStatus?.autoEmailConfigured && (
                          <button
                            type="button"
                            onClick={handleSendOffersEmail}
                            disabled={isSendingOffersEmail}
                            className="inline-flex items-center gap-1.5 px-4 py-2.5 text-xs font-bold text-white bg-slate-900 hover:bg-slate-800 rounded-xl transition-colors cursor-pointer"
                          >
                            {isSendingOffersEmail ? (
                              <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />
                            ) : (
                              <Mail className="w-4 h-4" aria-hidden="true" />
                            )}
                            <span>إرسال بالبريد التلقائي للعميل</span>
                          </button>
                        )}

                        {threeOffersMailtoHref && (
                          <a
                            href={threeOffersMailtoHref}
                            onClick={() => handleSaveDraft('offers_sent')}
                            className="inline-flex items-center gap-1.5 px-4 py-2.5 text-xs font-bold text-slate-800 bg-slate-100 hover:bg-slate-200 rounded-xl transition-colors"
                          >
                            <Mail className="w-4 h-4 text-amber-700" aria-hidden="true" />
                            <span>إرسال ببريد العميل</span>
                          </a>
                        )}

                        {activeDraftLeadPreview && (
                          <button
                            type="button"
                            onClick={() =>
                              handleCopyText(
                                `offers-${selectedLead.id}`,
                                buildThreeCompanyOffersMessage(activeDraftLeadPreview)
                              )
                            }
                            className="inline-flex items-center gap-1.5 px-3.5 py-2.5 text-xs font-bold text-slate-700 bg-white border border-slate-200 hover:bg-slate-50 rounded-xl transition-colors cursor-pointer"
                          >
                            {copiedKey === `offers-${selectedLead.id}` ? (
                              <CheckCircle2 className="w-4 h-4 text-emerald-600" aria-hidden="true" />
                            ) : (
                              <Copy className="w-4 h-4" aria-hidden="true" />
                            )}
                            <span>
                              {copiedKey === `offers-${selectedLead.id}`
                                ? 'تم نسخ رسالة الـ 3 عروض'
                                : 'نسخ نص العروض الثلاثة'}
                            </span>
                          </button>
                        )}
                      </div>
                    </div>
                  </>
                )}
              </div>
            </div>
          </>
        )}
      </div>
    </section>
  );
};

export default QuotesInboxPage;

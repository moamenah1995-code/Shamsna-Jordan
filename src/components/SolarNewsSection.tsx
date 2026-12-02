import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  Atom,
  Calendar,
  Clock,
  ExternalLink,
  Globe2,
  MapPin,
  RefreshCw,
  Sparkles,
} from 'lucide-react';

export interface SolarNewsItem {
  id: string;
  category: 'jordan' | 'global_science';
  subLabelAr: string;
  titleAr: string;
  summaryAr: string;
  engineeringImpactAr: string;
  publishedDate: string;
  keyMetric: string | null;
  sourceTitle: string;
  sourceUrl: string | null;
}

export interface SolarNewsFeedResponse {
  dateAmman: string;
  dateLabelAr: string;
  updatedAtIso: string;
  nextManualRefreshAtIso?: string;
  modelUsed: string;
  dailyBriefAr: string;
  items: SolarNewsItem[];
  groundingSources: Array<{ title: string; uri: string }>;
  totalItemsCount?: number;
  jordanCount?: number;
  globalScienceCount?: number;
  isFallbackArchive?: boolean;
  statusNoticeAr?: string;
}

type CategoryFilter = 'all' | 'jordan' | 'global_science';

export const SolarNewsSection: React.FC = () => {
  const [feed, setFeed] = useState<SolarNewsFeedResponse | null>(null);
  const [activeCategory, setActiveCategory] = useState<CategoryFilter>('all');
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [isRefreshing, setIsRefreshing] = useState<boolean>(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [errorCode, setErrorCode] = useState<string | null>(null);
  const [cooldownNotice, setCooldownNotice] = useState<string | null>(null);
  const lastUpdatedAtIsoRef = useRef<string | null>(null);

  const loadNews = useCallback(async (forceRefresh = false) => {
    if (forceRefresh) {
      setIsRefreshing(true);
      setCooldownNotice(null);
    } else {
      setIsLoading(true);
    }
    setErrorMsg(null);
    setErrorCode(null);

    try {
      const url = forceRefresh ? '/api/solar-news?refresh=1' : '/api/solar-news';
      const res = await fetch(url);
      const data = (await res.json()) as SolarNewsFeedResponse & {
        error?: string;
        code?: string;
      };

      if (!res.ok) {
        setErrorCode(data?.code ?? (res.status === 429 ? 'RESOURCE_EXHAUSTED' : null));
        throw new Error(
          data?.error || 'تعذّر تحميل أخبار واكتشافات الطاقة الشمسية حالياً.'
        );
      }

      if (
        forceRefresh &&
        !data.isFallbackArchive &&
        lastUpdatedAtIsoRef.current &&
        data.updatedAtIso === lastUpdatedAtIsoRef.current
      ) {
        setCooldownNotice('البيانات محدّثة بالفعل لليوم (يمكن إعادة الفحص اليدوي بعد دقيقة).');
      }

      lastUpdatedAtIsoRef.current = data.updatedAtIso;
      setFeed(data);
    } catch (err: unknown) {
      const message =
        err instanceof Error
          ? err.message
          : 'تعذّر الاتصال بخدمة التحديث اليومي للأخبار.';
      setErrorMsg(message);
    } finally {
      setIsLoading(false);
      setIsRefreshing(false);
    }
  }, []);

  useEffect(() => {
    void loadNews(false);
  }, [loadNews]);

  const filteredItems = useMemo(() => {
    if (!feed?.items) return [];
    if (activeCategory === 'all') return feed.items;
    return feed.items.filter((item) => item.category === activeCategory);
  }, [feed, activeCategory]);

  const jordanCount = useMemo(
    () => feed?.items.filter((i) => i.category === 'jordan').length ?? 0,
    [feed]
  );

  const globalCount = useMemo(
    () => feed?.items.filter((i) => i.category === 'global_science').length ?? 0,
    [feed]
  );

  const leadItem = filteredItems[0] ?? null;
  const secondaryItems = filteredItems.slice(1);

  const formattedUpdateTime = useMemo(() => {
    if (!feed?.updatedAtIso) return null;
    try {
      return new Intl.DateTimeFormat('ar-JO', {
        timeZone: 'Asia/Amman',
        hour: '2-digit',
        minute: '2-digit',
      }).format(new Date(feed.updatedAtIso));
    } catch {
      return null;
    }
  }, [feed?.updatedAtIso]);

  return (
    <section
      id="solar-news"
      dir="rtl"
      className="bg-slate-50 border-t border-slate-200 py-14 sm:py-16"
    >
      <div className="max-w-6xl mx-auto px-4 sm:px-6 space-y-8">
        {/* Editorial Header */}
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6">
          <div className="max-w-2xl space-y-2.5">
            <div className="inline-flex items-center gap-2 text-xs font-semibold text-amber-700">
              <Sparkles className="w-3.5 h-3.5 text-amber-600" aria-hidden="true" />
              <span>رصد يومي مباشر عبر Google AI</span>
              <span aria-hidden="true" className="text-slate-300">·</span>
              <span>يتجدد كل 24 ساعة بتوقيت عمّان</span>
            </div>

            <h2 className="font-display text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight text-balance">
              أخبار الطاقة المتجددة في الأردن واكتشافات علوم الطاقة الشمسية
            </h2>

            <p className="text-sm sm:text-base text-slate-600 leading-relaxed">
              متابعة يومية مؤتمتة لقرارات وزارة الطاقة وهيئة تنظيم قطاع الطاقة (EMRC) ومشاريع
              الشبكة في الأردن، إلى جانب أحدث الأبحاث والاختراقات العلمية في كفاءة الخلايا الشمسية وتخزين الطاقة عالمياً.
            </p>
          </div>

          <div className="flex flex-col sm:flex-row lg:flex-col items-start sm:items-center lg:items-end gap-2.5 shrink-0">
            <button
              type="button"
              onClick={() => void loadNews(true)}
              disabled={isLoading || isRefreshing}
              className="inline-flex items-center gap-2 px-4 py-2.5 text-xs sm:text-sm font-bold text-slate-900 bg-white hover:bg-slate-100 border border-slate-300 rounded-xl transition-colors cursor-pointer disabled:opacity-60"
            >
              <RefreshCw
                className={`w-4 h-4 text-amber-600 ${isRefreshing ? 'animate-spin' : ''}`}
                aria-hidden="true"
              />
              <span>{isRefreshing ? 'جاري البحث والتحديث...' : 'تحديث الأخبار الآن'}</span>
            </button>

            {feed && (
              <div className="flex items-center gap-2 text-xs text-slate-500 font-mono-num tabular-nums">
                <Calendar className="w-3.5 h-3.5 text-slate-400" aria-hidden="true" />
                <span>{feed.dateLabelAr}</span>
                {formattedUpdateTime && (
                  <>
                    <span aria-hidden="true" className="text-slate-300">·</span>
                    <span>{formattedUpdateTime}</span>
                  </>
                )}
              </div>
            )}
          </div>
        </div>

        {cooldownNotice && (
          <div className="text-xs font-medium text-slate-600 bg-white border border-slate-200 rounded-xl px-4 py-2.5">
            {cooldownNotice}
          </div>
        )}

        {/* Filter Controls */}
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-200 pb-4">
          <div
            role="tablist"
            aria-label="تصنيف أخبار الطاقة الشمسية"
            className="flex flex-wrap items-center gap-2"
          >
            <button
              type="button"
              role="tab"
              aria-selected={activeCategory === 'all'}
              onClick={() => setActiveCategory('all')}
              className={`px-4 py-2 text-xs sm:text-sm font-bold rounded-xl transition-colors cursor-pointer ${
                activeCategory === 'all'
                  ? 'bg-slate-900 text-white'
                  : 'bg-white text-slate-700 border border-slate-200 hover:bg-slate-100'
              }`}
            >
              <span>جميع المستجدات</span>
              {feed && (
                <span className="mr-1.5 font-mono-num tabular-nums opacity-75">
                  ({feed.items.length})
                </span>
              )}
            </button>

            <button
              type="button"
              role="tab"
              aria-selected={activeCategory === 'jordan'}
              onClick={() => setActiveCategory('jordan')}
              className={`inline-flex items-center gap-1.5 px-4 py-2 text-xs sm:text-sm font-bold rounded-xl transition-colors cursor-pointer ${
                activeCategory === 'jordan'
                  ? 'bg-slate-900 text-white'
                  : 'bg-white text-slate-700 border border-slate-200 hover:bg-slate-100'
              }`}
            >
              <MapPin className="w-3.5 h-3.5 text-amber-500" aria-hidden="true" />
              <span>أخبار الأردن</span>
              {feed && (
                <span className="font-mono-num tabular-nums opacity-75">
                  ({jordanCount})
                </span>
              )}
            </button>

            <button
              type="button"
              role="tab"
              aria-selected={activeCategory === 'global_science'}
              onClick={() => setActiveCategory('global_science')}
              className={`inline-flex items-center gap-1.5 px-4 py-2 text-xs sm:text-sm font-bold rounded-xl transition-colors cursor-pointer ${
                activeCategory === 'global_science'
                  ? 'bg-slate-900 text-white'
                  : 'bg-white text-slate-700 border border-slate-200 hover:bg-slate-100'
              }`}
            >
              <Atom className="w-3.5 h-3.5 text-emerald-600" aria-hidden="true" />
              <span>علوم واكتشافات عالمية</span>
              {feed && (
                <span className="font-mono-num tabular-nums opacity-75">
                  ({globalCount})
                </span>
              )}
            </button>
          </div>

          <div className="text-xs text-slate-500 flex items-center gap-1.5">
            <Globe2 className="w-3.5 h-3.5 text-slate-400" aria-hidden="true" />
            <span>مصادر محققة بالبحث الفوري</span>
          </div>
        </div>

        {/* Loading Skeleton */}
        {isLoading && !feed && (
          <div className="space-y-5" aria-busy="true" aria-label="جاري تحميل أحدث أخبار الطاقة الشمسية">
            <div className="bg-white border border-slate-200 rounded-2xl p-6 space-y-3">
              <div className="h-4 w-40 bg-slate-200 rounded" />
              <div className="h-6 w-3/4 bg-slate-200 rounded" />
              <div className="h-4 w-full bg-slate-100 rounded" />
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
              {[1, 2, 3, 4].map((idx) => (
                <div
                  key={idx}
                  className="bg-white border border-slate-200 rounded-2xl p-6 space-y-3"
                >
                  <div className="h-3.5 w-36 bg-slate-200 rounded" />
                  <div className="h-5 w-5/6 bg-slate-200 rounded" />
                  <div className="h-4 w-full bg-slate-100 rounded" />
                  <div className="h-4 w-2/3 bg-slate-100 rounded" />
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Authentic Error / Quota Pending State */}
        {errorMsg && !feed && (
          <div
            className={`bg-white rounded-2xl p-6 sm:p-8 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 border ${
              errorCode === 'RESOURCE_EXHAUSTED' || errorCode === 'GEMINI_NOT_CONFIGURED'
                ? 'border-amber-200 bg-amber-50/35'
                : 'border-rose-200'
            }`}
          >
            <div className="flex items-start gap-3">
              {errorCode === 'RESOURCE_EXHAUSTED' || errorCode === 'GEMINI_NOT_CONFIGURED' ? (
                <Clock className="w-5 h-5 text-amber-600 shrink-0 mt-0.5" aria-hidden="true" />
              ) : (
                <AlertTriangle className="w-5 h-5 text-rose-600 shrink-0 mt-0.5" aria-hidden="true" />
              )}
              <div className="space-y-1">
                <h3 className="font-display text-base font-bold text-slate-900">
                  {errorCode === 'RESOURCE_EXHAUSTED'
                    ? 'التحديث اليومي للأخبار في انتظار تجدد حصة Google AI'
                    : 'تعذّر جلب النشرة اليومية من Google AI'}
                </h3>
                <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">{errorMsg}</p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => void loadNews(true)}
              disabled={isRefreshing}
              className="px-4 py-2 text-xs font-bold text-white bg-slate-900 hover:bg-slate-800 rounded-xl transition-colors cursor-pointer shrink-0 disabled:opacity-60"
            >
              {isRefreshing ? 'جاري الفحص...' : 'إعادة المحاولة الآن'}
            </button>
          </div>
        )}

        {/* Refresh error banner when stale daily cache is visible */}
        {errorMsg && feed && (
          <div className="bg-amber-50 border border-amber-200 rounded-xl px-4 py-3 text-xs text-amber-900 flex items-center justify-between gap-3">
            <span>{errorMsg} — يتم عرض آخر نشرة يومية محفوظة لليوم.</span>
            <button
              type="button"
              onClick={() => void loadNews(true)}
              className="font-bold underline cursor-pointer shrink-0"
            >
              إعادة المحاولة
            </button>
          </div>
        )}

        {/* Feed Content */}
        {feed && (
          <div className="space-y-6">
            {feed.isFallbackArchive && feed.statusNoticeAr && (
              <div className="bg-amber-50/60 border border-amber-200 rounded-2xl px-4 py-3 text-xs text-amber-900 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                <div className="flex items-start sm:items-center gap-2">
                  <Clock className="w-4 h-4 text-amber-600 shrink-0 mt-0.5 sm:mt-0" aria-hidden="true" />
                  <span>{feed.statusNoticeAr}</span>
                </div>
                <span className="text-[11px] font-semibold text-amber-800 shrink-0">
                  نشرة مرجعية موثقة
                </span>
              </div>
            )}

            {/* Daily Executive Digest */}
            <div className="bg-white border border-slate-200 rounded-2xl p-5 sm:p-6 flex flex-col md:flex-row md:items-center justify-between gap-4">
              <div className="space-y-1">
                <div className="text-xs font-bold text-amber-700">
                  الموجز الهندسي اليومي · {feed.dateAmman}
                </div>
                <p className="text-sm sm:text-base text-slate-800 leading-relaxed font-medium">
                  {feed.dailyBriefAr}
                </p>
              </div>
              <div className="text-xs text-slate-500 font-mono-num tabular-nums shrink-0 md:text-left">
                <div>{feed.items.length} تقارير محدثة</div>
                <div className="text-[11px] text-slate-400 mt-0.5">
                  {feed.isFallbackArchive ? 'الأرشيف الهندسي المرجعي' : 'Google Search Grounding'}
                </div>
              </div>
            </div>

            {/* Asymmetric Lead Story */}
            {leadItem && (
              <article className="bg-white border border-slate-200 rounded-2xl p-6 sm:p-8 transition-colors hover:border-slate-300">
                <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
                  <div className="lg:col-span-8 space-y-3.5">
                    <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs text-slate-500">
                      <span
                        className={`font-bold ${
                          leadItem.category === 'jordan' ? 'text-amber-700' : 'text-emerald-700'
                        }`}
                      >
                        {leadItem.subLabelAr}
                      </span>
                      <span aria-hidden="true" className="text-slate-300">·</span>
                      <time className="font-mono-num tabular-nums">{leadItem.publishedDate}</time>
                      <span aria-hidden="true" className="text-slate-300">·</span>
                      <span>{leadItem.sourceTitle}</span>
                    </div>

                    <h3 className="font-display text-xl sm:text-2xl font-extrabold text-slate-900 leading-snug">
                      {leadItem.titleAr}
                    </h3>

                    <p className="text-sm sm:text-base text-slate-600 leading-relaxed">
                      {leadItem.summaryAr}
                    </p>

                    {leadItem.sourceUrl && (
                      <div className="pt-1">
                        <a
                          href={leadItem.sourceUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1.5 text-xs sm:text-sm font-bold text-slate-900 hover:text-amber-700 transition-colors"
                        >
                          <span>قراءة المصدر الأصلي</span>
                          <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
                        </a>
                      </div>
                    )}
                  </div>

                  <div className="lg:col-span-4 space-y-3 bg-slate-50 border border-slate-200 rounded-xl p-4 sm:p-5">
                    {leadItem.keyMetric && (
                      <div className="pb-3 border-b border-slate-200">
                        <div className="text-[11px] font-semibold text-slate-500">
                          المؤشر الرئيسي
                        </div>
                        <div className="font-mono-num tabular-nums text-xl sm:text-2xl font-extrabold text-slate-900 mt-0.5">
                          {leadItem.keyMetric}
                        </div>
                      </div>
                    )}
                    <div>
                      <div className="text-xs font-bold text-slate-900 mb-1">
                        الأثر الهندسي في الأردن
                      </div>
                      <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
                        {leadItem.engineeringImpactAr}
                      </p>
                    </div>
                  </div>
                </div>
              </article>
            )}

            {/* Editorial Bento Grid */}
            {secondaryItems.length > 0 && (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                {secondaryItems.map((item) => (
                  <article
                    key={item.id}
                    className="bg-white border border-slate-200 rounded-2xl p-6 flex flex-col justify-between gap-4 transition-colors hover:border-slate-300"
                  >
                    <div className="space-y-3">
                      <div className="flex items-start justify-between gap-3">
                        <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-slate-500">
                          <span
                            className={`font-bold ${
                              item.category === 'jordan' ? 'text-amber-700' : 'text-emerald-700'
                            }`}
                          >
                            {item.subLabelAr}
                          </span>
                          <span aria-hidden="true" className="text-slate-300">·</span>
                          <time className="font-mono-num tabular-nums">{item.publishedDate}</time>
                          <span aria-hidden="true" className="text-slate-300">·</span>
                          <span>{item.sourceTitle}</span>
                        </div>

                        {item.keyMetric && (
                          <span className="font-mono-num tabular-nums text-xs sm:text-sm font-extrabold text-slate-900 shrink-0">
                            {item.keyMetric}
                          </span>
                        )}
                      </div>

                      <h3 className="font-display text-lg font-extrabold text-slate-900 leading-snug">
                        {item.titleAr}
                      </h3>

                      <p className="text-sm text-slate-600 leading-relaxed">
                        {item.summaryAr}
                      </p>
                    </div>

                    <div className="space-y-3 pt-2">
                      {item.engineeringImpactAr && (
                        <div className="bg-slate-50 border border-slate-100 rounded-xl p-3.5 text-xs text-slate-700 leading-relaxed">
                          <span className="font-bold text-slate-900">الخلاصة الهندسية: </span>
                          {item.engineeringImpactAr}
                        </div>
                      )}

                      {item.sourceUrl && (
                        <div className="flex items-center justify-between pt-1 border-t border-slate-100">
                          <a
                            href={item.sourceUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1.5 text-xs font-bold text-slate-800 hover:text-amber-700 transition-colors"
                          >
                            <span>المصدر: {item.sourceTitle}</span>
                            <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
                          </a>
                        </div>
                      )}
                    </div>
                  </article>
                ))}
              </div>
            )}

            {/* Search Grounding Attributions Bar */}
            {feed.groundingSources && feed.groundingSources.length > 0 && (
              <div className="bg-white border border-slate-200 rounded-2xl p-4 sm:p-5 space-y-2.5">
                <div className="text-xs font-bold text-slate-700">
                  مصادر التحقق الفوري من بحث Google:
                </div>
                <div className="flex flex-wrap gap-x-4 gap-y-2 text-xs">
                  {feed.groundingSources.map((src, idx) => (
                    <a
                      key={`${src.uri}-${idx}`}
                      href={src.uri}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 text-slate-600 hover:text-amber-700 underline underline-offset-4 decoration-slate-300 transition-colors"
                    >
                      <span>{src.title}</span>
                      <ExternalLink className="w-3 h-3 shrink-0" aria-hidden="true" />
                    </a>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}
      </div>
    </section>
  );
};

export default SolarNewsSection;

import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowLeft,
  ArrowRight,
  BarChart3,
  BookOpen,
  Calendar,
  CheckCircle2,
  Clock,
  Compass,
  ExternalLink,
  Globe2,
  Lightbulb,
  ListTree,
  MessageCircle,
  Newspaper,
  RefreshCw,
  Search,
  Sparkles,
  Tag,
  TrendingDown,
  X,
} from 'lucide-react';
import {
  ENGINEERING_NEWS_POSTS,
  ENGINEERING_NEWS_TOPICS,
  type EngineeringNewsPost,
  type EngineeringNewsTopicId,
} from '../data/solarEngineeringNews';
import {
  KNOWLEDGE_HUB_CATEGORIES,
  SOLAR_SCIENTIFIC_ARTICLES,
  type ArticleDataTable,
  type Degradation25YrPoint,
  type HybridInverterEfficiencyPoint,
  type KnowledgeHubCategory,
  type MaintenancePr24MonthPoint,
  type MonthlyPvgisComparisonPoint,
  type NetBillingScrPoint,
  type SolarScientificArticle,
  type TopconVsPercMonthlyPoint,
} from '../data/solarScientificArticles';

export interface SolarNewsItem {
  id: string;
  category: 'jordan' | 'global_science';
  hubCategory?: KnowledgeHubCategory;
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

type HubSectionView = 'both' | 'articles' | 'news';

export interface SolarKnowledgeHubSectionProps {
  initialPart?: HubSectionView;
  showDedicatedPageLink?: boolean;
  selectedCategoryTrigger?: {
    category: 'all' | KnowledgeHubCategory;
    nonce: number;
  } | null;
}

function inferNewsHubCategory(item: SolarNewsItem): KnowledgeHubCategory {
  if (item.hubCategory) return item.hubCategory;
  const text = `${item.subLabelAr} ${item.titleAr} ${item.summaryAr}`.toLowerCase();
  if (
    text.includes('صافي الفوترة') ||
    text.includes('تشريع') ||
    text.includes('emrc') ||
    text.includes('تمويل') ||
    text.includes('تعرفة')
  ) {
    return 'regulations_finance';
  }
  if (
    text.includes('غبار') ||
    text.includes('صيانة') ||
    text.includes('كفاءة') ||
    text.includes('تنظيف') ||
    text.includes('spd')
  ) {
    return 'efficiency_maintenance';
  }
  if (item.category === 'global_science') {
    return 'global_tech';
  }
  return 'local_guide';
}

const ArticleTableRenderer: React.FC<{ table: ArticleDataTable }> = ({ table }) => (
  <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
    <div className="px-4 py-3 bg-slate-50 border-b border-slate-200">
      <h5 className="font-display text-xs sm:text-sm font-extrabold text-slate-900">
        {table.titleAr}
      </h5>
      {table.subtitleAr && (
        <p className="text-[11px] text-slate-500 mt-0.5">{table.subtitleAr}</p>
      )}
    </div>
    <div className="overflow-x-auto">
      <table className="w-full text-right border-collapse text-xs sm:text-sm">
        <thead>
          <tr className="bg-slate-100/80 border-b border-slate-200">
            {table.headers.map((header, idx) => (
              <th
                key={idx}
                scope="col"
                className="px-3.5 py-2.5 font-extrabold text-slate-900 whitespace-nowrap"
              >
                {header}
              </th>
            ))}
          </tr>
        </thead>
        <tbody className="divide-y divide-slate-200/80">
          {table.rows.map((row, rIdx) => (
            <tr
              key={rIdx}
              className={rIdx % 2 === 1 ? 'bg-slate-50/50' : 'bg-white'}
            >
              {row.map((cell, cIdx) => {
                const isFirstCol = cIdx === 0;
                const isTopconWinner =
                  cell.trim() === 'TOPCon' || cell.trim().startsWith('+');
                return (
                  <td
                    key={cIdx}
                    className={`px-3.5 py-2.5 font-mono-num tabular-nums ${
                      isFirstCol
                        ? 'font-bold text-slate-900'
                        : isTopconWinner
                          ? 'font-bold text-emerald-800'
                          : 'text-slate-700'
                    }`}
                  >
                    {cell}
                  </td>
                );
              })}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  </div>
);

const MonthlyPvgisChart: React.FC<{
  titleAr: string;
  subtitleAr: string;
  points: MonthlyPvgisComparisonPoint[];
}> = ({ titleAr, subtitleAr, points }) => {
  const maxVal = Math.max(...points.map((p) => p.cleanKwh), 900);

  return (
    <div className="bg-slate-50 border border-slate-200 rounded-2xl p-4 sm:p-6 space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
        <div>
          <div className="inline-flex items-center gap-1.5 text-xs font-bold text-amber-800">
            <BarChart3 className="w-4 h-4 text-amber-700" aria-hidden="true" />
            <span>رسم بياني تفاعلي · بيانات PVGIS 5.3</span>
          </div>
          <h5 className="font-display text-sm sm:text-base font-extrabold text-slate-900 mt-0.5">
            {titleAr}
          </h5>
          <p className="text-xs text-slate-600 mt-0.5 leading-relaxed">{subtitleAr}</p>
        </div>

        <div className="flex flex-wrap items-center gap-4 text-xs shrink-0">
          <div className="inline-flex items-center gap-1.5">
            <span className="w-3 h-3 rounded-sm bg-emerald-700 inline-block" aria-hidden="true" />
            <span className="font-semibold text-slate-800">إنتاج نظيف (kWh)</span>
          </div>
          <div className="inline-flex items-center gap-1.5">
            <span className="w-3 h-3 rounded-sm bg-amber-500 inline-block" aria-hidden="true" />
            <span className="font-semibold text-slate-800">مع طبقة غبار غير منظفة</span>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-6 sm:grid-cols-12 gap-2 sm:gap-2.5 items-end pt-3 border-t border-slate-200">
        {points.map((pt) => {
          const cleanPct = Math.round((pt.cleanKwh / maxVal) * 100);
          const dustyPct = Math.round((pt.dustyKwh / maxVal) * 100);
          const isPeakOrLow = pt.monthAr === 'تموز' || pt.monthAr === 'كانون 1';
          return (
            <div key={pt.monthAr} className="flex flex-col items-center gap-1.5">
              <div className="font-mono-num tabular-nums text-[10px] font-bold text-slate-700">
                {pt.cleanKwh}
              </div>
              <div className="w-full h-32 sm:h-36 flex items-end justify-center gap-1 bg-white border border-slate-200/70 rounded-lg px-1 pt-2 pb-1">
                <div
                  title={`${pt.monthAr} نظيف: ${pt.cleanKwh} kWh`}
                  style={{ height: `${cleanPct}%` }}
                  className="w-1/2 rounded-t bg-emerald-700 transition-all"
                />
                <div
                  title={`${pt.monthAr} مع غبار: ${pt.dustyKwh} kWh`}
                  style={{ height: `${dustyPct}%` }}
                  className="w-1/2 rounded-t bg-amber-500 transition-all"
                />
              </div>
              <div
                className={`text-[10px] sm:text-[11px] text-center leading-tight ${
                  isPeakOrLow ? 'font-extrabold text-slate-900' : 'font-medium text-slate-600'
                }`}
              >
                {pt.monthAr}
              </div>
            </div>
          );
        })}
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-2 text-xs">
        <div className="bg-white border border-slate-200 rounded-xl p-3">
          <div className="text-slate-500">ذروة تموز (نظيف)</div>
          <div className="font-mono-num tabular-nums font-extrabold text-emerald-800 text-sm mt-0.5">
            845 kWh/شهر · 7.3 PSH
          </div>
        </div>
        <div className="bg-white border border-slate-200 rounded-xl p-3">
          <div className="text-slate-500">أدنى إنتاج في كانون الأول</div>
          <div className="font-mono-num tabular-nums font-extrabold text-slate-900 text-sm mt-0.5">
            455 kWh/شهر · 3.6 PSH
          </div>
        </div>
        <div className="bg-white border border-slate-200 rounded-xl p-3">
          <div className="text-slate-500">فاقد الغبار السنوي (بدون غسيل)</div>
          <div className="font-mono-num tabular-nums font-extrabold text-amber-800 text-sm mt-0.5">
            ~610 kWh/سنة (6%–8%)
          </div>
        </div>
      </div>
    </div>
  );
};

const TopconVsPercMonthlyChart: React.FC<{
  titleAr: string;
  subtitleAr: string;
  points: TopconVsPercMonthlyPoint[];
}> = ({ titleAr, subtitleAr, points }) => {
  const maxVal = Math.max(...points.map((p) => p.topconKwh), 1850);

  return (
    <div className="bg-slate-50 border border-slate-200 rounded-2xl p-4 sm:p-6 space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
        <div>
          <div className="inline-flex items-center gap-1.5 text-xs font-bold text-emerald-800">
            <BarChart3 className="w-4 h-4 text-emerald-700" aria-hidden="true" />
            <span>Bar Chart · الإنتاج الشهري المقارن (12 شهراً)</span>
          </div>
          <h5 className="font-display text-sm sm:text-base font-extrabold text-slate-900 mt-0.5">
            {titleAr}
          </h5>
          <p className="text-xs text-slate-600 mt-0.5 leading-relaxed">{subtitleAr}</p>
        </div>

        <div className="flex flex-wrap items-center gap-4 text-xs shrink-0">
          <div className="inline-flex items-center gap-1.5">
            <span className="w-3 h-3 rounded-sm bg-emerald-700 inline-block" aria-hidden="true" />
            <span className="font-semibold text-slate-800">N-Type TOPCon</span>
          </div>
          <div className="inline-flex items-center gap-1.5">
            <span className="w-3 h-3 rounded-sm bg-slate-400 inline-block" aria-hidden="true" />
            <span className="font-semibold text-slate-800">Mono-PERC</span>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-6 sm:grid-cols-12 gap-2 sm:gap-2.5 items-end pt-3 border-t border-slate-200">
        {points.map((pt) => {
          const topconPct = Math.round((pt.topconKwh / maxVal) * 100);
          const percPct = Math.round((pt.percKwh / maxVal) * 100);
          return (
            <div key={pt.monthAr} className="flex flex-col items-center gap-1.5">
              <div className="font-mono-num tabular-nums text-[10px] font-bold text-emerald-800">
                {pt.topconKwh}
              </div>
              <div className="w-full h-32 sm:h-36 flex items-end justify-center gap-1 bg-white border border-slate-200/70 rounded-lg px-1 pt-2 pb-1">
                <div
                  title={`${pt.monthAr} — Mono-PERC: ${pt.percKwh} kWh`}
                  style={{ height: `${percPct}%` }}
                  className="w-1/2 rounded-t bg-slate-400 transition-all"
                />
                <div
                  title={`${pt.monthAr} — N-Type TOPCon: ${pt.topconKwh} kWh`}
                  style={{ height: `${topconPct}%` }}
                  className="w-1/2 rounded-t bg-emerald-700 transition-all"
                />
              </div>
              <div className="text-[10px] sm:text-[11px] text-center font-medium text-slate-700 leading-tight">
                {pt.monthAr}
              </div>
            </div>
          );
        })}
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-2 text-xs">
        <div className="bg-white border border-slate-200 rounded-xl p-3">
          <div className="text-slate-500">إنتاج N-Type TOPCon السنوي</div>
          <div className="font-mono-num tabular-nums font-extrabold text-emerald-800 text-sm mt-0.5">
            17,210 kWh/سنة
          </div>
        </div>
        <div className="bg-white border border-slate-200 rounded-xl p-3">
          <div className="text-slate-500">إنتاج Mono-PERC السنوي</div>
          <div className="font-mono-num tabular-nums font-extrabold text-slate-800 text-sm mt-0.5">
            16,420 kWh/سنة
          </div>
        </div>
        <div className="bg-white border border-slate-200 rounded-xl p-3">
          <div className="text-slate-500">المكسب السنوي في عمّان</div>
          <div className="font-mono-num tabular-nums font-extrabold text-amber-800 text-sm mt-0.5">
            +790 kWh/سنة (+4.8%)
          </div>
        </div>
      </div>
    </div>
  );
};

const Degradation25YrChart: React.FC<{
  titleAr: string;
  subtitleAr: string;
  points: Degradation25YrPoint[];
}> = ({ titleAr, subtitleAr, points }) => {
  const w = 640;
  const h = 210;
  const padL = 44;
  const padR = 22;
  const padT = 20;
  const padB = 34;
  const minY = 80;
  const maxY = 101;

  const mapX = (year: number) =>
    padL + ((year - 1) / (points.length - 1)) * (w - padL - padR);
  const mapY = (pct: number) =>
    padT + ((maxY - pct) / (maxY - minY)) * (h - padT - padB);

  const topconPath = points
    .map((p, idx) => `${idx === 0 ? 'M' : 'L'} ${mapX(p.year).toFixed(1)} ${mapY(p.topconPct).toFixed(1)}`)
    .join(' ');
  const percPath = points
    .map((p, idx) => `${idx === 0 ? 'M' : 'L'} ${mapX(p.year).toFixed(1)} ${mapY(p.percPct).toFixed(1)}`)
    .join(' ');

  const last = points[points.length - 1];

  return (
    <div className="bg-slate-50 border border-slate-200 rounded-2xl p-4 sm:p-6 space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
        <div>
          <div className="inline-flex items-center gap-1.5 text-xs font-bold text-amber-800">
            <TrendingDown className="w-4 h-4 text-amber-700" aria-hidden="true" />
            <span>Line Chart · منحنى تدهور الأداء على مدى 25 سنة</span>
          </div>
          <h5 className="font-display text-sm sm:text-base font-extrabold text-slate-900 mt-0.5">
            {titleAr}
          </h5>
          <p className="text-xs text-slate-600 mt-0.5 leading-relaxed">{subtitleAr}</p>
        </div>

        <div className="flex flex-wrap items-center gap-4 text-xs shrink-0">
          <div className="inline-flex items-center gap-1.5">
            <span className="w-4 h-0.5 bg-emerald-700 inline-block" aria-hidden="true" />
            <span className="font-semibold text-slate-800">N-Type TOPCon (0.40%/yr)</span>
          </div>
          <div className="inline-flex items-center gap-1.5">
            <span className="w-4 h-0.5 bg-amber-600 inline-block" aria-hidden="true" />
            <span className="font-semibold text-slate-800">Mono-PERC (0.55%/yr)</span>
          </div>
        </div>
      </div>

      <div dir="ltr" className="bg-white border border-slate-200 rounded-xl p-3 overflow-x-auto">
        <svg
          viewBox={`0 0 ${w} ${h}`}
          className="w-full min-w-[460px] h-auto"
          role="img"
          aria-label={titleAr}
        >
          {[85, 90, 95, 100].map((tick) => {
            const y = mapY(tick);
            return (
              <g key={tick}>
                <line
                  x1={padL}
                  y1={y}
                  x2={w - padR}
                  y2={y}
                  stroke="#e2e8f0"
                  strokeDasharray="4 4"
                />
                <text
                  x={padL - 6}
                  y={y + 4}
                  textAnchor="end"
                  fontSize="10"
                  fill="#64748b"
                  fontFamily="monospace"
                >
                  {tick}%
                </text>
              </g>
            );
          })}

          {[1, 5, 10, 15, 20, 25].map((yr) => {
            const x = mapX(yr);
            return (
              <text
                key={yr}
                x={x}
                y={h - 10}
                textAnchor="middle"
                fontSize="10"
                fill="#64748b"
                fontFamily="monospace"
              >
                Yr {yr}
              </text>
            );
          })}

          <path d={percPath} fill="none" stroke="#d97706" strokeWidth="2.5" />
          <path d={topconPath} fill="none" stroke="#047857" strokeWidth="3" />

          <circle cx={mapX(25)} cy={mapY(last.topconPct)} r="4" fill="#047857" />
          <circle cx={mapX(25)} cy={mapY(last.percPct)} r="4" fill="#d97706" />

          <text
            x={mapX(25) - 6}
            y={mapY(last.topconPct) - 8}
            textAnchor="end"
            fontSize="11"
            fontWeight="bold"
            fill="#065f46"
            fontFamily="monospace"
          >
            89.4%
          </text>
          <text
            x={mapX(25) - 6}
            y={mapY(last.percPct) + 15}
            textAnchor="end"
            fontSize="11"
            fontWeight="bold"
            fill="#b45309"
            fontFamily="monospace"
          >
            84.8%
          </text>
        </svg>
      </div>
    </div>
  );
};

const NetBillingScrChart: React.FC<{
  titleAr: string;
  subtitleAr: string;
  points: NetBillingScrPoint[];
}> = ({ titleAr, subtitleAr, points }) => (
  <div className="bg-slate-50 border border-slate-200 rounded-2xl p-4 sm:p-6 space-y-4">
    <div className="space-y-1">
      <div className="inline-flex items-center gap-1.5 text-xs font-bold text-emerald-800">
        <BarChart3 className="w-4 h-4 text-emerald-700" aria-hidden="true" />
        <span>مقارنة معامل التطابق الذاتي (SCR) · تدفقات الطاقة الشهرية (600 kWh إنتاج)</span>
      </div>
      <h5 className="font-display text-sm sm:text-base font-extrabold text-slate-900">
        {titleAr}
      </h5>
      <p className="text-xs text-slate-600 leading-relaxed">{subtitleAr}</p>
    </div>

    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
      {points.map((pt) => {
        const directPct = Math.round((pt.directKwh / 600) * 100);
        const exportPct = 100 - directPct;
        const isHighScr = pt.scrPct >= 50;
        return (
          <div
            key={pt.caseLabelAr}
            className="bg-white border border-slate-200 rounded-xl p-4 space-y-3"
          >
            <div className="flex items-center justify-between gap-2">
              <div className="font-display text-sm font-extrabold text-slate-900">
                {pt.caseLabelAr}
              </div>
              <div
                className={`font-mono-num tabular-nums text-sm font-extrabold ${
                  isHighScr ? 'text-emerald-800' : 'text-amber-800'
                }`}
              >
                SCR {pt.scrPct}%
              </div>
            </div>

            <div className="w-full h-5 rounded-lg overflow-hidden bg-slate-100 flex border border-slate-200">
              <div
                style={{ width: `${directPct}%` }}
                title={`استهلاك مباشر: ${pt.directKwh} kWh`}
                className="bg-emerald-700 h-full"
              />
              <div
                style={{ width: `${exportPct}%` }}
                title={`تصدير للشبكة: ${pt.exportKwh} kWh`}
                className="bg-amber-400 h-full"
              />
            </div>

            <div className="grid grid-cols-3 gap-2 text-[11px]">
              <div className="bg-slate-50 rounded-lg p-2">
                <div className="text-slate-500">مباشر نهاراً</div>
                <div className="font-mono-num tabular-nums font-bold text-emerald-800 mt-0.5">
                  {pt.directKwh} kWh
                </div>
              </div>
              <div className="bg-slate-50 rounded-lg p-2">
                <div className="text-slate-500">مصدّر للشبكة</div>
                <div className="font-mono-num tabular-nums font-bold text-amber-800 mt-0.5">
                  {pt.exportKwh} kWh
                </div>
              </div>
              <div className="bg-slate-50 rounded-lg p-2">
                <div className="text-slate-500">مستورد ليلاً</div>
                <div className="font-mono-num tabular-nums font-bold text-slate-900 mt-0.5">
                  {pt.importKwh} kWh
                </div>
              </div>
            </div>
          </div>
        );
      })}
    </div>
  </div>
);

const MaintenancePr24Chart: React.FC<{
  titleAr: string;
  subtitleAr: string;
  points: MaintenancePr24MonthPoint[];
}> = ({ titleAr, subtitleAr, points }) => {
  const w = 640;
  const h = 220;
  const padL = 44;
  const padR = 22;
  const padT = 20;
  const padB = 34;
  const minY = 0.64;
  const maxY = 0.94;

  const mapX = (idx: number) =>
    padL + (idx / Math.max(1, points.length - 1)) * (w - padL - padR);
  const mapY = (pr: number) =>
    padT + ((maxY - pr) / (maxY - minY)) * (h - padT - padB);

  const lineA = points
    .map((p, idx) => `${idx === 0 ? 'M' : 'L'} ${mapX(idx).toFixed(1)} ${mapY(p.groupAPr).toFixed(1)}`)
    .join(' ');
  const lineB = points
    .map((p, idx) => `${idx === 0 ? 'M' : 'L'} ${mapX(idx).toFixed(1)} ${mapY(p.groupBPr).toFixed(1)}`)
    .join(' ');
  const lineC = points
    .map((p, idx) => `${idx === 0 ? 'M' : 'L'} ${mapX(idx).toFixed(1)} ${mapY(p.groupCPr).toFixed(1)}`)
    .join(' ');

  return (
    <div className="bg-slate-50 border border-slate-200 rounded-2xl p-4 sm:p-6 space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
        <div>
          <div className="inline-flex items-center gap-1.5 text-xs font-bold text-emerald-800">
            <TrendingDown className="w-4 h-4 text-emerald-700" aria-hidden="true" />
            <span>Line Chart · تطور نسبة الأداء (PR) خلال 24 شهراً</span>
          </div>
          <h5 className="font-display text-sm sm:text-base font-extrabold text-slate-900 mt-0.5">
            {titleAr}
          </h5>
          <p className="text-xs text-slate-600 mt-0.5 leading-relaxed">{subtitleAr}</p>
        </div>

        <div className="flex flex-wrap items-center gap-3 text-xs shrink-0">
          <div className="inline-flex items-center gap-1.5">
            <span className="w-4 h-0.5 bg-emerald-700 inline-block" aria-hidden="true" />
            <span className="font-semibold text-slate-800">مجموعة أ (كل 45 يوماً)</span>
          </div>
          <div className="inline-flex items-center gap-1.5">
            <span className="w-4 h-0.5 bg-amber-600 inline-block" aria-hidden="true" />
            <span className="font-semibold text-slate-800">مجموعة ب (كل 6 أشهر)</span>
          </div>
          <div className="inline-flex items-center gap-1.5">
            <span className="w-4 h-0.5 bg-rose-600 inline-block" aria-hidden="true" />
            <span className="font-semibold text-slate-800">مجموعة ج (دون صيانة)</span>
          </div>
        </div>
      </div>

      <div dir="ltr" className="bg-white border border-slate-200 rounded-xl p-3 overflow-x-auto">
        <svg
          viewBox={`0 0 ${w} ${h}`}
          className="w-full min-w-[460px] h-auto"
          role="img"
          aria-label={titleAr}
        >
          {[0.70, 0.75, 0.80, 0.85, 0.90].map((tick) => {
            const y = mapY(tick);
            return (
              <g key={tick}>
                <line
                  x1={padL}
                  y1={y}
                  x2={w - padR}
                  y2={y}
                  stroke="#e2e8f0"
                  strokeDasharray="4 4"
                />
                <text
                  x={padL - 6}
                  y={y + 4}
                  textAnchor="end"
                  fontSize="10"
                  fill="#64748b"
                  fontFamily="monospace"
                >
                  {tick.toFixed(2)}
                </text>
              </g>
            );
          })}

          {[0, 5, 11, 17, 23].map((idx) => (
            <text
              key={idx}
              x={mapX(idx)}
              y={h - 10}
              textAnchor="middle"
              fontSize="10"
              fill="#64748b"
              fontFamily="monospace"
            >
              M{idx + 1}
            </text>
          ))}

          <path d={lineC} fill="none" stroke="#e11d48" strokeWidth="2.5" />
          <path d={lineB} fill="none" stroke="#d97706" strokeWidth="2.5" strokeDasharray="5 3" />
          <path d={lineA} fill="none" stroke="#047857" strokeWidth="3" />
        </svg>
      </div>
    </div>
  );
};

const HybridInverterEfficiencyChart: React.FC<{
  titleAr: string;
  subtitleAr: string;
  points: HybridInverterEfficiencyPoint[];
}> = ({ titleAr, subtitleAr, points }) => (
  <div className="bg-slate-50 border border-slate-200 rounded-2xl p-4 sm:p-6 space-y-4">
    <div className="space-y-1">
      <div className="inline-flex items-center gap-1.5 text-xs font-bold text-amber-800">
        <BarChart3 className="w-4 h-4 text-amber-700" aria-hidden="true" />
        <span>Bar Chart · مقارنة الكفاءة الأوروبية (%) للعواكس الهجينة الرائدة</span>
      </div>
      <h5 className="font-display text-sm sm:text-base font-extrabold text-slate-900">
        {titleAr}
      </h5>
      <p className="text-xs text-slate-600 leading-relaxed">{subtitleAr}</p>
    </div>

    <div className="space-y-3 bg-white border border-slate-200 rounded-xl p-4">
      {points.map((pt) => {
        const scaledWidth = Math.max(18, Math.round(((pt.euroEffPct - 96.5) / 2.5) * 100));
        return (
          <div key={pt.model} className="space-y-1">
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
              <span dir="ltr" className="font-mono-num font-bold text-slate-900">
                {pt.model}
              </span>
              <div className="flex items-center gap-3 font-mono-num tabular-nums text-[11px] text-slate-600">
                <span>شحن/تفريغ: {pt.chargeKw} kW</span>
                <span>ضمان: {pt.warrantyYears}</span>
                <span className="font-extrabold text-emerald-800 text-xs">{pt.euroEffPct}%</span>
              </div>
            </div>
            <div className="w-full h-3.5 bg-slate-100 rounded-full overflow-hidden border border-slate-200/70">
              <div
                style={{ width: `${scaledWidth}%` }}
                className="h-full bg-emerald-700 rounded-full transition-all"
              />
            </div>
          </div>
        );
      })}
    </div>
  </div>
);

export const SolarKnowledgeHubSection: React.FC<SolarKnowledgeHubSectionProps> = ({
  initialPart = 'both',
  showDedicatedPageLink = false,
  selectedCategoryTrigger = null,
}) => {
  const [activePart, setActivePart] = useState<HubSectionView>(initialPart);
  const [activeHubCategory, setActiveHubCategory] = useState<'all' | KnowledgeHubCategory>('all');

  // Part 1: Engineering News Posts + Live Solar News (Jordan + World)
  const [activeNewsTopic, setActiveNewsTopic] = useState<'all' | EngineeringNewsTopicId>('all');
  const [activeNewsTag, setActiveNewsTag] = useState<string | null>(null);

  useEffect(() => {
    if (!selectedCategoryTrigger) return;
    setActiveHubCategory(selectedCategoryTrigger.category);
    setActiveNewsTopic('all');
    setActiveNewsTag(null);
  }, [selectedCategoryTrigger]);
  const [feed, setFeed] = useState<SolarNewsFeedResponse | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [isRefreshing, setIsRefreshing] = useState<boolean>(false);
  const [newsUnavailable, setNewsUnavailable] = useState<boolean>(false);
  const [cooldownNotice, setCooldownNotice] = useState<string | null>(null);
  const lastUpdatedAtIsoRef = useRef<string | null>(null);
  const feedRef = useRef<SolarNewsFeedResponse | null>(null);

  useEffect(() => {
    feedRef.current = feed;
  }, [feed]);

  // Part 2: Scientific Articles & Full Reader
  const [articleQuery, setArticleQuery] = useState<string>('');
  const [openArticleId, setOpenArticleId] = useState<string | null>(null);
  const readerScrollRef = useRef<HTMLDivElement | null>(null);

  const loadNews = useCallback(async (forceRefresh = false, retryAttempt = 0) => {
    if (forceRefresh) {
      setIsRefreshing(true);
      setCooldownNotice(null);
    } else if (retryAttempt === 0) {
      setIsLoading(true);
    }
    setNewsUnavailable(false);

    try {
      const url = forceRefresh ? '/api/solar-news?refresh=1' : '/api/solar-news';
      const res = await fetch(url, {
        headers: { Accept: 'application/json' },
        cache: 'no-store',
      });

      const contentType = (res.headers.get('content-type') || '').toLowerCase();
      const rawText = await res.text();
      const trimmed = rawText.trimStart();

      if (
        !contentType.includes('application/json') ||
        trimmed.startsWith('<') ||
        trimmed.length === 0
      ) {
        throw new Error('NON_JSON_RESPONSE');
      }

      const data = JSON.parse(rawText) as SolarNewsFeedResponse & {
        error?: string;
        code?: string;
      };

      if (!res.ok || !Array.isArray(data?.items)) {
        throw new Error(data?.code || 'INVALID_NEWS_PAYLOAD');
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
      setNewsUnavailable(false);
    } catch {
      if (!forceRefresh && retryAttempt === 0) {
        window.setTimeout(() => {
          void loadNews(false, 1);
        }, 1200);
        return;
      }

      if (feedRef.current) {
        if (forceRefresh) {
          setCooldownNotice('تعذّر تحديث الرصد الآلي حالياً، تم الإبقاء على أحدث نسخة متوفرة.');
        }
        setNewsUnavailable(false);
      } else {
        setNewsUnavailable(true);
      }
    } finally {
      if (forceRefresh || retryAttempt > 0 || feedRef.current) {
        setIsLoading(false);
      } else {
        // Keep skeleton briefly only while retry runs; once retry finishes, stop loading
        setIsLoading((prev) => (retryAttempt >= 1 ? false : prev));
      }
      if (forceRefresh) {
        setIsRefreshing(false);
      }
    }
  }, []);

  useEffect(() => {
    void loadNews(false, 0);
  }, [loadNews]);

  useEffect(() => {
    if (!openArticleId) return;
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setOpenArticleId(null);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [openArticleId]);

  useEffect(() => {
    if (openArticleId && readerScrollRef.current) {
      readerScrollRef.current.scrollTop = 0;
    }
  }, [openArticleId]);

  const activeCategoryMeta = useMemo(
    () =>
      activeHubCategory === 'all'
        ? null
        : KNOWLEDGE_HUB_CATEGORIES.find((c) => c.id === activeHubCategory) ?? null,
    [activeHubCategory]
  );

  const filteredEditorialNews = useMemo<EngineeringNewsPost[]>(() => {
    return ENGINEERING_NEWS_POSTS.filter((post) => {
      if (activeHubCategory !== 'all' && post.hubCategory !== activeHubCategory) {
        return false;
      }
      if (activeNewsTopic !== 'all' && post.newsTopicId !== activeNewsTopic) {
        return false;
      }
      if (activeNewsTag && !post.tags.includes(activeNewsTag)) {
        return false;
      }
      return true;
    });
  }, [activeHubCategory, activeNewsTopic, activeNewsTag]);

  const filteredNews = useMemo(() => {
    if (!feed?.items) return [];
    if (activeHubCategory === 'all') return feed.items;
    return feed.items.filter((item) => inferNewsHubCategory(item) === activeHubCategory);
  }, [feed, activeHubCategory]);

  const leadNewsItem = filteredNews[0] ?? null;
  const secondaryNewsItems = filteredNews.slice(1);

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

  const filteredArticles = useMemo(() => {
    const normalizedQ = articleQuery.trim().toLowerCase();
    return SOLAR_SCIENTIFIC_ARTICLES.filter((article) => {
      if (activeHubCategory !== 'all' && article.hubCategory !== activeHubCategory) {
        return false;
      }
      if (!normalizedQ) return true;
      const haystack = [
        article.titleAr,
        article.subtitleAr,
        article.abstractAr,
        article.hubCategoryLabelAr,
        article.subTopicLabelAr,
        article.keyMetricValue,
        ...(article.seoKeywords?.primary ?? []),
        ...(article.seoKeywords?.secondary ?? []),
        ...article.keyTakeawaysAr,
      ]
        .join(' ')
        .toLowerCase();
      return haystack.includes(normalizedQ);
    });
  }, [activeHubCategory, articleQuery]);

  const featuredArticle = filteredArticles[0] ?? null;
  const catalogArticles = filteredArticles.slice(1);

  const activeArticle: SolarScientificArticle | null = useMemo(
    () => SOLAR_SCIENTIFIC_ARTICLES.find((a) => a.id === openArticleId) ?? null,
    [openArticleId]
  );

  const activeArticleIndex = useMemo(
    () =>
      activeArticle
        ? SOLAR_SCIENTIFIC_ARTICLES.findIndex((a) => a.id === activeArticle.id)
        : -1,
    [activeArticle]
  );

  const prevArticle =
    activeArticleIndex > 0 ? SOLAR_SCIENTIFIC_ARTICLES[activeArticleIndex - 1] : null;
  const nextArticle =
    activeArticleIndex >= 0 && activeArticleIndex < SOLAR_SCIENTIFIC_ARTICLES.length - 1
      ? SOLAR_SCIENTIFIC_ARTICLES[activeArticleIndex + 1]
      : null;

  const relatedArticles = useMemo(() => {
    if (!activeArticle?.relatedArticleIds) return [];
    return activeArticle.relatedArticleIds
      .map((id) => SOLAR_SCIENTIFIC_ARTICLES.find((a) => a.id === id))
      .filter((a): a is SolarScientificArticle => Boolean(a));
  }, [activeArticle]);

  const handleJumpToSection = (sectionId: string) => {
    const el = document.getElementById(sectionId);
    el?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  const showNewsPart = activePart === 'both' || activePart === 'news';
  const showArticlesPart = activePart === 'both' || activePart === 'articles';

  return (
    <section
      id="solar-news"
      dir="rtl"
      className="bg-slate-50 border-t border-slate-200 py-14 sm:py-16"
    >
      <div className="max-w-6xl mx-auto px-4 sm:px-6 space-y-10">
        {/* =================================================================== */}
        {/* UNIFIED HEADER + 4 MAIN KNOWLEDGE HUB CATEGORIES                   */}
        {/* =================================================================== */}
        <div className="space-y-6">
          <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6">
            <div className="max-w-2xl space-y-2.5">
              <div className="inline-flex flex-wrap items-center gap-2 text-xs font-semibold text-amber-800">
                <Sparkles className="w-3.5 h-3.5 text-amber-700" aria-hidden="true" />
                <span>المعرفة والأخبار الشمسية · Solar Knowledge Hub</span>
                <span aria-hidden="true" className="text-slate-300">·</span>
                <span>آخر تحديث: ديسمبر 2026</span>
              </div>

              <h2 className="font-display text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight text-balance">
                أخبار الطاقة الشمسية في العالم والأردن والمقالات العلمية المتخصصة (PV)
              </h2>

              <p className="text-sm sm:text-base text-slate-600 leading-relaxed">
                مركز معرفي منظم في أربعة تصنيفات رئيسية يجمع بين رصد الأخبار والابتكارات العالمية مع رؤية تطبيقها في الأردن، وبين الأدلة العلمية المتعمقة المدعومة بالبيانات والجداول والرسوم البيانية.
              </p>
            </div>

            {showDedicatedPageLink && (
              <div className="shrink-0">
                <Link
                  to="/news"
                  onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
                  className="inline-flex items-center gap-2 min-h-[44px] px-4 py-2.5 text-xs sm:text-sm font-bold text-slate-900 bg-white hover:bg-slate-100 border border-slate-300 rounded-xl transition-colors whitespace-nowrap"
                >
                  <span>الصفحة المستقلة للأخبار والمقالات</span>
                  <ArrowLeft className="w-4 h-4 shrink-0" aria-hidden="true" />
                </Link>
              </div>
            )}
          </div>

          {/* 4 Main Knowledge Hub Categories Navigation Grid */}
          <div className="space-y-3">
            <div
              role="tablist"
              aria-label="التصنيفات الرئيسية الأربعة لقسم المعرفة والأخبار الشمسية"
              className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-2.5"
            >
              <button
                type="button"
                role="tab"
                aria-selected={activeHubCategory === 'all'}
                onClick={() => {
                  setActiveHubCategory('all');
                  setActiveNewsTopic('all');
                  setActiveNewsTag(null);
                }}
                className={`text-right rounded-xl p-3.5 border transition-colors cursor-pointer flex flex-col justify-between gap-1.5 ${
                  activeHubCategory === 'all'
                    ? 'bg-slate-900 text-white border-slate-900'
                    : 'bg-white text-slate-800 border-slate-200 hover:border-slate-900'
                }`}
              >
                <div className="flex items-center justify-between gap-2 text-[11px] font-bold">
                  <span className={activeHubCategory === 'all' ? 'text-amber-300' : 'text-amber-800'}>
                    الكل
                  </span>
                  <span className="font-mono-num tabular-nums opacity-75">
                    {SOLAR_SCIENTIFIC_ARTICLES.length} مقالات
                  </span>
                </div>
                <div className="font-display text-sm font-extrabold">جميع التصنيفات الأربعة</div>
              </button>

              {KNOWLEDGE_HUB_CATEGORIES.map((cat) => {
                const isSelected = activeHubCategory === cat.id;
                const count = SOLAR_SCIENTIFIC_ARTICLES.filter(
                  (a) => a.hubCategory === cat.id
                ).length;
                return (
                  <button
                    key={cat.id}
                    type="button"
                    role="tab"
                    aria-selected={isSelected}
                    onClick={() => {
                      setActiveHubCategory(cat.id);
                      setActiveNewsTopic('all');
                      setActiveNewsTag(null);
                    }}
                    className={`text-right rounded-xl p-3.5 border transition-colors cursor-pointer flex flex-col justify-between gap-1.5 ${
                      isSelected
                        ? 'bg-slate-900 text-white border-slate-900'
                        : 'bg-white text-slate-800 border-slate-200 hover:border-slate-900'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2 text-[11px] font-bold">
                      <span className={isSelected ? 'text-amber-300' : 'text-emerald-800'}>
                        {cat.orderNum} · {cat.englishLabel}
                      </span>
                      <span className="font-mono-num tabular-nums opacity-75">{count}</span>
                    </div>
                    <div className="font-display text-sm font-extrabold">{cat.labelAr}</div>
                  </button>
                );
              })}
            </div>

            {activeCategoryMeta && (
              <div className="bg-white border border-slate-200 rounded-xl px-4 py-3 text-xs sm:text-sm text-slate-700 flex flex-wrap items-center justify-between gap-2">
                <div>
                  <strong className="text-slate-900">{activeCategoryMeta.labelAr}: </strong>
                  <span>{activeCategoryMeta.descriptionAr}</span>
                </div>
                <button
                  type="button"
                  onClick={() => setActiveHubCategory('all')}
                  className="text-xs font-bold text-amber-800 hover:text-slate-900 underline underline-offset-4 cursor-pointer shrink-0"
                >
                  عرض جميع التصنيفات
                </button>
              </div>
            )}
          </div>

          {/* Two-Part Display Switcher */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-200 pb-4">
            <div
              role="tablist"
              aria-label="عرض أخبار الطاقة الشمسية أو المقالات العلمية"
              className="inline-flex flex-wrap p-1.5 bg-white border border-slate-200 rounded-2xl gap-1.5 self-start"
            >
              <button
                type="button"
                role="tab"
                aria-selected={activePart === 'both'}
                onClick={() => setActivePart('both')}
                className={`inline-flex items-center gap-2 min-h-[44px] px-4 py-2 text-xs sm:text-sm font-extrabold rounded-xl transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                  activePart === 'both'
                    ? 'bg-slate-900 text-white'
                    : 'text-slate-700 hover:bg-slate-100'
                }`}
              >
                <span>عرض الجزئين (الأخبار + المقالات)</span>
              </button>

              <button
                type="button"
                role="tab"
                aria-selected={activePart === 'news'}
                onClick={() => setActivePart('news')}
                className={`inline-flex items-center gap-2 min-h-[44px] px-4 py-2 text-xs sm:text-sm font-extrabold rounded-xl transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                  activePart === 'news'
                    ? 'bg-amber-400 text-slate-950'
                    : 'text-slate-700 hover:bg-slate-100'
                }`}
              >
                <Newspaper className="w-4 h-4 shrink-0" aria-hidden="true" />
                <span>الأخبار والتحديثات الهندسية</span>
                <span className="font-mono-num tabular-nums opacity-80">
                  ({filteredEditorialNews.length + filteredNews.length})
                </span>
              </button>

              <button
                type="button"
                role="tab"
                aria-selected={activePart === 'articles'}
                onClick={() => setActivePart('articles')}
                className={`inline-flex items-center gap-2 min-h-[44px] px-4 py-2 text-xs sm:text-sm font-extrabold rounded-xl transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                  activePart === 'articles'
                    ? 'bg-emerald-700 text-white'
                    : 'text-slate-700 hover:bg-slate-100'
                }`}
              >
                <BookOpen className="w-4 h-4 shrink-0" aria-hidden="true" />
                <span>المقالات العلمية (PV)</span>
                <span className="font-mono-num tabular-nums opacity-80">
                  ({filteredArticles.length})
                </span>
              </button>
            </div>

            <div className="text-xs text-slate-600 font-medium">
              <span>إشراف هندسي متخصص: </span>
              <strong className="text-slate-900">م. مؤمنة أحمد العليمات</strong>
            </div>
          </div>
        </div>

        {/* =================================================================== */}
        {/* PART 1: ENGINEERING NEWS ANALYSIS + LIVE GROUNDED SOLAR UPDATES     */}
        {/* =================================================================== */}
        {showNewsPart && (
          <div id="part-solar-news" className="space-y-8">
            <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
              <div className="space-y-1.5">
                <div className="flex items-center gap-2 text-xs font-bold text-amber-800">
                  <Newspaper className="w-4 h-4 text-amber-700" aria-hidden="true" />
                  <span>الجزء الأول · الأخبار والتحديثات الهندسية</span>
                  <span aria-hidden="true" className="text-slate-300">·</span>
                  <span>استراتيجية التحليل الهندسي للأخبار</span>
                </div>
                <h3 className="font-display text-xl sm:text-2xl font-extrabold text-slate-900">
                  الأخبار والتحليلات الهندسية للطاقة الشمسية: ماذا يعني هذا لمشاريعنا في الأردن؟
                </h3>
                <p className="text-xs sm:text-sm text-slate-600 max-w-2xl leading-relaxed">
                  بدلاً من نقل الأخبار حرفياً، نقدم تحليلاً هندسياً رصيناً للتحديثات التنظيمية في الأردن والابتكارات العالمية ومشاريع السوق المحلي مع رؤية تطبيقية وتوصيات عملية لكل مشروع.
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-3 shrink-0">
                {feed && (
                  <div className="flex items-center gap-2 text-xs text-slate-600 font-mono-num tabular-nums">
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

                <button
                  type="button"
                  onClick={() => void loadNews(true)}
                  disabled={isLoading || isRefreshing}
                  className="inline-flex items-center gap-2 min-h-[44px] px-4 py-2 text-xs sm:text-sm font-bold text-slate-900 bg-white hover:bg-slate-100 border border-slate-300 rounded-xl transition-colors cursor-pointer disabled:opacity-60 whitespace-nowrap"
                >
                  <RefreshCw
                    className={`w-4 h-4 text-amber-700 ${isRefreshing ? 'animate-spin' : ''}`}
                    aria-hidden="true"
                  />
                  <span>{isRefreshing ? 'جاري التحديث...' : 'تحديث الرصد اليومي'}</span>
                </button>
              </div>
            </div>

            {/* Topic & Tag Filter Strip for Editorial Engineering News Posts */}
            <div className="bg-white border border-slate-200 rounded-2xl p-4 sm:p-5 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      setActiveNewsTopic('all');
                      setActiveNewsTag(null);
                    }}
                    className={`min-h-[38px] px-3.5 py-1.5 text-xs font-extrabold rounded-lg border transition-colors cursor-pointer ${
                      activeNewsTopic === 'all' && !activeNewsTag
                        ? 'bg-slate-900 text-white border-slate-900'
                        : 'bg-slate-50 text-slate-700 border-slate-200 hover:border-slate-900'
                    }`}
                  >
                    كل التحليلات الإخبارية ({ENGINEERING_NEWS_POSTS.length})
                  </button>

                  {ENGINEERING_NEWS_TOPICS.map((topic) => {
                    const isSelected = activeNewsTopic === topic.id;
                    return (
                      <button
                        key={topic.id}
                        type="button"
                        onClick={() => {
                          setActiveNewsTopic(isSelected ? 'all' : topic.id);
                          setActiveNewsTag(null);
                        }}
                        className={`min-h-[38px] px-3.5 py-1.5 text-xs font-bold rounded-lg border transition-colors cursor-pointer ${
                          isSelected
                            ? 'bg-amber-400 text-slate-950 border-amber-500'
                            : 'bg-white text-slate-700 border-slate-200 hover:border-slate-900'
                        }`}
                      >
                        {topic.labelAr}
                      </button>
                    );
                  })}
                </div>

                {(activeNewsTopic !== 'all' || activeNewsTag || activeHubCategory !== 'all') && (
                  <button
                    type="button"
                    onClick={() => {
                      setActiveHubCategory('all');
                      setActiveNewsTopic('all');
                      setActiveNewsTag(null);
                    }}
                    className="text-xs font-bold text-amber-800 hover:text-slate-900 underline underline-offset-4 cursor-pointer"
                  >
                    إعادة ضبط التصفية
                  </button>
                )}
              </div>

              {activeNewsTag && (
                <div className="flex items-center gap-2 text-xs text-slate-700 pt-1 border-t border-slate-100">
                  <Tag className="w-3.5 h-3.5 text-amber-700" aria-hidden="true" />
                  <span>التصفية حسب الوسم:</span>
                  <strong className="text-slate-900">{activeNewsTag}</strong>
                  <button
                    type="button"
                    onClick={() => setActiveNewsTag(null)}
                    className="text-amber-800 hover:text-slate-900 underline underline-offset-4 cursor-pointer mr-1"
                  >
                    إزالة الوسم
                  </button>
                </div>
              )}
            </div>

            {/* Curated Editorial Engineering News Posts */}
            <div id="engineering-news-analysis" className="space-y-6">
              {filteredEditorialNews.length === 0 ? (
                <div className="bg-white border border-slate-200 rounded-2xl p-6 text-center space-y-3">
                  <p className="text-sm font-semibold text-slate-700">
                    لا توجد تحليلات إخبارية مطابقة للتصفية المختارة حالياً.
                  </p>
                  <button
                    type="button"
                    onClick={() => {
                      setActiveHubCategory('all');
                      setActiveNewsTopic('all');
                      setActiveNewsTag(null);
                    }}
                    className="min-h-[44px] px-4 py-2 text-xs font-bold text-slate-900 bg-slate-100 hover:bg-slate-200 rounded-xl transition-colors cursor-pointer"
                  >
                    عرض جميع الأخبار والتحليلات الهندسية
                  </button>
                </div>
              ) : (
                <div className="space-y-6">
                  {filteredEditorialNews.map((post, idx) => (
                    <article
                      key={post.id}
                      itemScope
                      itemType="https://schema.org/NewsArticle"
                      className="bg-white border border-slate-200 rounded-2xl overflow-hidden transition-colors hover:border-slate-300"
                    >
                      <div className="grid grid-cols-1 lg:grid-cols-12">
                        {/* Featured Image + Keyword Alt Text + Key Metric */}
                        <div className="lg:col-span-4 bg-slate-100 border-b lg:border-b-0 lg:border-l border-slate-200 flex flex-col">
                          <div className="relative aspect-[16/10] lg:aspect-auto lg:flex-1 min-h-[210px] overflow-hidden">
                            <img
                              src={post.featuredImage.src}
                              alt={post.featuredImage.altAr}
                              width={1376}
                              height={768}
                              loading={idx === 0 ? 'eager' : 'lazy'}
                              decoding="async"
                              itemProp="image"
                              className="w-full h-full object-cover"
                            />
                          </div>
                          <div className="px-4 py-3 bg-slate-50 border-t border-slate-200 flex items-center justify-between gap-2 text-xs">
                            <span className="font-semibold text-slate-500">المؤشر الهندسي</span>
                            <span
                              dir="ltr"
                              className="font-mono-num tabular-nums font-extrabold text-slate-900"
                            >
                              {post.keyMetric}
                            </span>
                          </div>
                        </div>

                        {/* Editorial Post Content */}
                        <div className="lg:col-span-8 p-6 sm:p-8 space-y-5">
                          <header className="space-y-2.5">
                            <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-slate-500">
                              <span className="font-extrabold text-amber-800" itemProp="articleSection">
                                {post.categoryLabelAr}
                              </span>
                              <span aria-hidden="true" className="text-slate-300">·</span>
                              <time
                                dateTime={post.publishedDate}
                                itemProp="datePublished"
                                className="inline-flex items-center gap-1 font-mono-num tabular-nums text-slate-600"
                              >
                                <Calendar className="w-3.5 h-3.5 text-slate-400" aria-hidden="true" />
                                <span>تاريخ النشر: {post.publishedLabelAr} ({post.publishedDate})</span>
                              </time>
                              <span aria-hidden="true" className="text-slate-300">·</span>
                              <span className="font-mono-num tabular-nums">
                                {post.readMinutes} دقائق قراءة
                              </span>
                            </div>

                            <h4
                              itemProp="headline"
                              className="font-display text-lg sm:text-xl font-extrabold text-slate-900 leading-snug"
                            >
                              {post.titleAr}
                            </h4>
                          </header>

                          {/* News Summary */}
                          <div className="space-y-1.5">
                            <div className="text-xs font-extrabold text-slate-900">
                              {post.summaryLabelAr}
                            </div>
                            <p
                              itemProp="description"
                              className="text-xs sm:text-sm text-slate-700 leading-relaxed"
                            >
                              {post.summaryAr}
                            </p>
                          </div>

                          {/* Engineering Analysis & Required Procedures */}
                          <div className="bg-slate-50 border border-slate-200 rounded-xl p-4 sm:p-5 space-y-3">
                            <div className="space-y-1">
                              <h5 className="font-display text-xs sm:text-sm font-extrabold text-slate-900">
                                {post.analysisHeadingAr}
                              </h5>
                              <p className="text-xs text-slate-600 leading-relaxed">
                                {post.analysisIntroAr}
                              </p>
                            </div>

                            <ul className="space-y-2.5 text-xs sm:text-sm text-slate-700 leading-relaxed">
                              {post.analysisPoints.map((pt, pIdx) => (
                                <li key={pIdx} className="flex items-start gap-2.5">
                                  <CheckCircle2
                                    className="w-4 h-4 text-emerald-700 shrink-0 mt-0.5"
                                    aria-hidden="true"
                                  />
                                  <span>
                                    <strong className="text-slate-900">{pt.labelAr}: </strong>
                                    {pt.detailAr}
                                  </span>
                                </li>
                              ))}
                            </ul>
                          </div>

                          {/* Jordan Engineering Vision + Shamsna Jordan Recommendation */}
                          <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
                            <div className="bg-amber-50/60 border border-amber-200 rounded-xl p-4 space-y-1.5">
                              <div className="flex items-center gap-1.5 text-xs font-extrabold text-amber-900">
                                <Compass className="w-4 h-4 text-amber-700 shrink-0" aria-hidden="true" />
                                <span>{post.jordanImpactTitleAr}</span>
                              </div>
                              <p className="text-xs text-slate-800 leading-relaxed">
                                {post.jordanImpactAr}
                              </p>
                            </div>

                            <div className="bg-emerald-50/55 border border-emerald-200 rounded-xl p-4 space-y-1.5">
                              <div className="flex items-center gap-1.5 text-xs font-extrabold text-emerald-900">
                                <Lightbulb className="w-4 h-4 text-emerald-700 shrink-0" aria-hidden="true" />
                                <span>توصية "شمسنا الأردن":</span>
                              </div>
                              <p className="text-xs text-slate-800 leading-relaxed">
                                {post.recommendationAr}
                              </p>
                            </div>
                          </div>

                          {/* Tags + Internal Links Footer */}
                          <footer className="pt-3 border-t border-slate-100 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                            <div className="flex flex-wrap items-center gap-1.5 text-[11px]">
                              <span className="text-slate-400 font-semibold ml-1">الوسوم:</span>
                              {post.tags.map((tag) => (
                                <button
                                  key={tag}
                                  type="button"
                                  onClick={() => setActiveNewsTag(tag)}
                                  className={`px-2 py-0.5 rounded border transition-colors cursor-pointer ${
                                    activeNewsTag === tag
                                      ? 'bg-slate-900 text-white border-slate-900'
                                      : 'bg-slate-50 text-slate-600 border-slate-200 hover:border-slate-400'
                                  }`}
                                >
                                  #{tag}
                                </button>
                              ))}
                            </div>

                            <div className="flex flex-wrap items-center gap-x-4 gap-y-2 shrink-0">
                              {post.internalLinks.map((link) => (
                                <Link
                                  key={link.to}
                                  to={link.to}
                                  onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
                                  className="inline-flex items-center gap-1 text-xs font-extrabold text-emerald-800 hover:text-slate-900 underline underline-offset-4 transition-colors"
                                >
                                  <span>{link.labelAr}</span>
                                  <ArrowLeft className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                                </Link>
                              ))}
                            </div>
                          </footer>
                        </div>
                      </div>
                    </article>
                  ))}
                </div>
              )}
            </div>

            {/* Live Grounded Monitoring Sub-feed (auto-hidden cleanly if API unavailable without cached feed) */}
            {(!newsUnavailable || Boolean(feed)) && (
            <div className="pt-2 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-200 pt-6">
                <div className="space-y-0.5">
                  <h4 className="font-display text-base sm:text-lg font-extrabold text-slate-900">
                    الرصد اليومي التلقائي لمستجدات القطاع (الأردن والعالم)
                  </h4>
                  <p className="text-xs text-slate-600">
                    متابعة متجددة لأبرز المستجدات مع ربطها بالأثر المباشر على الأنظمة الشمسية في محافظات المملكة.
                  </p>
                </div>
              </div>

            {cooldownNotice && (
              <div className="text-xs font-medium text-slate-700 bg-white border border-slate-200 rounded-xl px-4 py-2.5">
                {cooldownNotice}
              </div>
            )}

            {isLoading && !feed && (
              <div className="space-y-5" aria-busy="true" aria-label="جاري التحميل...">
                <div className="bg-white border border-slate-200 rounded-2xl p-6 space-y-3">
                  <div className="flex items-center gap-2 text-xs font-bold text-slate-600">
                    <Clock className="w-4 h-4 text-amber-700" aria-hidden="true" />
                    <span>جاري التحميل...</span>
                  </div>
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

            {feed && (
              <div className="space-y-6">
                {filteredNews.length === 0 ? (
                  <div className="bg-white border border-slate-200 rounded-2xl p-6 text-center space-y-3">
                    <p className="text-sm font-semibold text-slate-700">
                      لا توجد أخبار يومية مصنفة تحت هذا التبويب الفرعي حالياً — تصفح المقالات العلمية المتخصصة أدناه أو اعرض جميع التصنيفات.
                    </p>
                    <button
                      type="button"
                      onClick={() => setActiveHubCategory('all')}
                      className="min-h-[44px] px-4 py-2 text-xs font-bold text-slate-900 bg-slate-100 hover:bg-slate-200 rounded-xl transition-colors cursor-pointer"
                    >
                      عرض جميع الأخبار والتصنيفات
                    </button>
                  </div>
                ) : (
                  <>
                    <div className="bg-white border border-slate-200 rounded-2xl p-5 sm:p-6 flex flex-col md:flex-row md:items-center justify-between gap-4">
                      <div className="space-y-1">
                        <div className="text-xs font-bold text-amber-800">
                          الموجز الهندسي اليومي · {feed.dateAmman} · تم التحديث: ديسمبر 2026
                        </div>
                        <p className="text-sm sm:text-base text-slate-800 leading-relaxed font-medium">
                          {feed.dailyBriefAr}
                        </p>
                      </div>
                      <div className="text-xs text-slate-500 font-mono-num tabular-nums shrink-0 md:text-left">
                        <div>{filteredNews.length} تقارير معروضة</div>
                        <div className="text-[11px] text-slate-400 mt-0.5">
                          {feed.isFallbackArchive ? 'الأرشيف الهندسي المرجعي' : 'Google Search Grounding'}
                        </div>
                      </div>
                    </div>

                    {leadNewsItem && (
                      <article className="bg-white border border-slate-200 rounded-2xl p-6 sm:p-8 transition-colors hover:border-slate-300">
                        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
                          <div className="lg:col-span-8 space-y-3.5">
                            <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs text-slate-500">
                              <span
                                className={`font-bold ${
                                  leadNewsItem.category === 'jordan'
                                    ? 'text-amber-800'
                                    : 'text-emerald-700'
                                }`}
                              >
                                {leadNewsItem.subLabelAr}
                              </span>
                              <span aria-hidden="true" className="text-slate-300">·</span>
                              <time className="font-mono-num tabular-nums">
                                {leadNewsItem.publishedDate}
                              </time>
                              <span aria-hidden="true" className="text-slate-300">·</span>
                              <span>المصدر: {leadNewsItem.sourceTitle}</span>
                            </div>

                            <h4 className="font-display text-xl sm:text-2xl font-extrabold text-slate-900 leading-snug">
                              {leadNewsItem.titleAr}
                            </h4>

                            <p className="text-sm sm:text-base text-slate-600 leading-relaxed max-w-prose">
                              {leadNewsItem.summaryAr}
                            </p>

                            <div className="pt-1 flex flex-wrap items-center gap-4">
                              {leadNewsItem.sourceUrl && (
                                <a
                                  href={leadNewsItem.sourceUrl}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className="inline-flex items-center gap-1.5 text-xs sm:text-sm font-bold text-slate-900 hover:text-amber-800 transition-colors"
                                >
                                  <span>مصدر الخبر الأصلي</span>
                                  <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
                                </a>
                              )}
                              <Link
                                to="/calculator"
                                onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
                                className="inline-flex items-center gap-1 text-xs sm:text-sm font-bold text-emerald-800 hover:text-slate-900 underline underline-offset-4 transition-colors"
                              >
                                <span>اختبر الأثر في الحاسبة الشمسية</span>
                                <ArrowLeft className="w-3.5 h-3.5" aria-hidden="true" />
                              </Link>
                            </div>
                          </div>

                          <div className="lg:col-span-4 space-y-3 bg-slate-50 border border-slate-200 rounded-xl p-4 sm:p-5">
                            {leadNewsItem.keyMetric && (
                              <div className="pb-3 border-b border-slate-200">
                                <div className="text-[11px] font-semibold text-slate-500">
                                  المؤشر الرئيسي
                                </div>
                                <div className="font-mono-num tabular-nums text-xl sm:text-2xl font-extrabold text-slate-900 mt-0.5">
                                  {leadNewsItem.keyMetric}
                                </div>
                              </div>
                            )}
                            <div>
                              <div className="text-xs font-extrabold text-amber-900 mb-1">
                                رؤية شمسنا الأردن: ماذا يعني هذا لنا في الأردن؟
                              </div>
                              <p className="text-xs sm:text-sm text-slate-700 leading-relaxed">
                                {leadNewsItem.engineeringImpactAr}
                              </p>
                            </div>
                          </div>
                        </div>
                      </article>
                    )}

                    {secondaryNewsItems.length > 0 && (
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                        {secondaryNewsItems.map((item) => (
                          <article
                            key={item.id}
                            className="bg-white border border-slate-200 rounded-2xl p-6 flex flex-col justify-between gap-4 transition-colors hover:border-slate-300"
                          >
                            <div className="space-y-3">
                              <div className="flex items-start justify-between gap-3">
                                <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-slate-500">
                                  <span
                                    className={`font-bold ${
                                      item.category === 'jordan'
                                        ? 'text-amber-800'
                                        : 'text-emerald-700'
                                    }`}
                                  >
                                    {item.subLabelAr}
                                  </span>
                                  <span aria-hidden="true" className="text-slate-300">·</span>
                                  <time className="font-mono-num tabular-nums">
                                    {item.publishedDate}
                                  </time>
                                  <span aria-hidden="true" className="text-slate-300">·</span>
                                  <span>{item.sourceTitle}</span>
                                </div>

                                {item.keyMetric && (
                                  <span className="font-mono-num tabular-nums text-xs sm:text-sm font-extrabold text-slate-900 shrink-0">
                                    {item.keyMetric}
                                  </span>
                                )}
                              </div>

                              <h4 className="font-display text-lg font-extrabold text-slate-900 leading-snug">
                                {item.titleAr}
                              </h4>

                              <p className="text-sm text-slate-600 leading-relaxed">
                                {item.summaryAr}
                              </p>
                            </div>

                            <div className="space-y-3 pt-2">
                              {item.engineeringImpactAr && (
                                <div className="bg-amber-50/55 border border-amber-200/80 rounded-xl p-3.5 text-xs text-slate-800 leading-relaxed">
                                  <div className="font-extrabold text-amber-900 mb-1">
                                    ماذا يعني هذا لنا في الأردن؟
                                  </div>
                                  <p>{item.engineeringImpactAr}</p>
                                </div>
                              )}

                              <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-slate-100 text-xs">
                                {item.sourceUrl ? (
                                  <a
                                    href={item.sourceUrl}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    className="inline-flex items-center gap-1.5 font-bold text-slate-800 hover:text-amber-800 transition-colors"
                                  >
                                    <span>المصدر: {item.sourceTitle}</span>
                                    <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
                                  </a>
                                ) : (
                                  <span className="text-slate-500">المصدر: {item.sourceTitle}</span>
                                )}

                                <Link
                                  to="/calculator"
                                  onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
                                  className="font-semibold text-emerald-800 hover:text-slate-900 underline underline-offset-4"
                                >
                                  حاسبة الطاقة الشمسية ←
                                </Link>
                              </div>
                            </div>
                          </article>
                        ))}
                      </div>
                    )}

                    {feed.groundingSources && feed.groundingSources.length > 0 && (
                      <div className="bg-white border border-slate-200 rounded-2xl p-4 sm:p-5 space-y-2.5">
                        <div className="text-xs font-bold text-slate-700 flex items-center gap-1.5">
                          <Globe2 className="w-3.5 h-3.5 text-slate-500" aria-hidden="true" />
                          <span>مصادر ومراجع التحقق العالمية والمحلية:</span>
                        </div>
                        <div className="flex flex-wrap gap-x-4 gap-y-2 text-xs">
                          {feed.groundingSources.map((src, idx) => (
                            <a
                              key={`${src.uri}-${idx}`}
                              href={src.uri}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="inline-flex items-center gap-1 text-slate-600 hover:text-amber-800 underline underline-offset-4 decoration-slate-300 transition-colors"
                            >
                              <span>{src.title}</span>
                              <ExternalLink className="w-3 h-3 shrink-0" aria-hidden="true" />
                            </a>
                          ))}
                        </div>
                      </div>
                    )}
                  </>
                )}
              </div>
            )}
            </div>
            )}
          </div>
        )}

        {activePart === 'both' && <hr className="border-slate-200" />}

        {/* =================================================================== */}
        {/* PART 2: LONG-FORM SCIENTIFIC ARTICLES + CHARTS + FULL READER        */}
        {/* =================================================================== */}
        {showArticlesPart && (
          <div id="part-scientific-articles" className="space-y-6">
            <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4">
              <div className="space-y-1">
                <div className="flex items-center gap-2 text-xs font-bold text-emerald-800">
                  <BookOpen className="w-4 h-4 text-emerald-700" aria-hidden="true" />
                  <span>الجزء الثاني · مقالات علمية وهندسية متعمقة</span>
                  <span aria-hidden="true" className="text-slate-300">·</span>
                  <span>دراسات مقارنة وجداول ومعادلات ورسوم بيانية</span>
                </div>
                <h3 className="font-display text-xl sm:text-2xl font-extrabold text-slate-900">
                  مكتبة المقالات العلمية في علوم الطاقة الشمسية وأنظمة PV
                </h3>
                <p className="text-xs sm:text-sm text-slate-600 max-w-2xl leading-relaxed">
                  أدلة هندسية مفصلة تغطي تقنيات N-Type TOPCon مقابل Mono-PERC، نظام صافي الفوترة 2025–2026، دراسة خسائر الغبار والشتاء، العواكس الهجينة، الظل الجزئي وتقنيات MLPE، اقتصاديات التخزين (LCOS)، والألواح ثنائية الوجه (Bifacial).
                </p>
              </div>

              <div className="relative w-full lg:w-80 shrink-0">
                <Search
                  className="w-4 h-4 text-slate-400 absolute right-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
                  aria-hidden="true"
                />
                <input
                  type="search"
                  value={articleQuery}
                  onChange={(e) => setArticleQuery(e.target.value)}
                  placeholder="ابحث مثل: TOPCon، LCOE، صافي الفوترة، Hybrid..."
                  aria-label="ابحث في المقالات العلمية"
                  className="w-full min-h-[44px] pr-10 pl-4 py-2 text-xs sm:text-sm bg-white border border-slate-300 rounded-xl text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-slate-900"
                />
              </div>
            </div>

            {filteredArticles.length === 0 ? (
              <div className="bg-white border border-slate-200 rounded-2xl p-8 text-center space-y-3">
                <p className="text-sm font-bold text-slate-800">
                  لم يتم العثور على مقالات تطابق كلمة البحث الحالية.
                </p>
                <button
                  type="button"
                  onClick={() => {
                    setActiveHubCategory('all');
                    setArticleQuery('');
                  }}
                  className="min-h-[44px] px-4 py-2 text-xs font-bold text-slate-900 bg-slate-100 hover:bg-slate-200 rounded-xl transition-colors cursor-pointer"
                >
                  إعادة عرض جميع المقالات
                </button>
              </div>
            ) : (
              <div className="space-y-6">
                {featuredArticle && (
                  <article className="bg-white border border-slate-200 rounded-2xl overflow-hidden transition-colors hover:border-slate-300">
                    <div className="grid grid-cols-1 lg:grid-cols-12 items-stretch">
                      {featuredArticle.coverImage && (
                        <div className="lg:col-span-5 bg-slate-100 border-b lg:border-b-0 lg:border-l border-slate-200">
                          <img
                            src={featuredArticle.coverImage.src}
                            alt={featuredArticle.coverImage.altAr}
                            width={1376}
                            height={768}
                            loading="lazy"
                            decoding="async"
                            className="w-full h-56 sm:h-72 lg:h-full object-cover"
                          />
                        </div>
                      )}

                      <div
                        className={`${
                          featuredArticle.coverImage ? 'lg:col-span-7' : 'lg:col-span-12'
                        } p-6 sm:p-8 flex flex-col justify-between gap-5`}
                      >
                        <div className="space-y-3">
                          <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs text-slate-500">
                            <span className="font-bold text-emerald-800">
                              {featuredArticle.hubCategoryLabelAr}
                            </span>
                            <span aria-hidden="true" className="text-slate-300">·</span>
                            <span>{featuredArticle.levelAr}</span>
                            <span aria-hidden="true" className="text-slate-300">·</span>
                            <span className="font-mono-num tabular-nums">
                              {featuredArticle.readMinutes} دقيقة قراءة
                            </span>
                            <span aria-hidden="true" className="text-slate-300">·</span>
                            <span className="font-semibold text-amber-800">
                              {featuredArticle.updatedLabelAr}
                            </span>
                          </div>

                          <h4 className="font-display text-xl sm:text-2xl font-extrabold text-slate-900 leading-snug">
                            {featuredArticle.titleAr}
                          </h4>

                          <p className="text-sm font-semibold text-slate-700 leading-relaxed">
                            {featuredArticle.subtitleAr}
                          </p>

                          <p className="text-sm text-slate-600 leading-relaxed max-w-prose">
                            {featuredArticle.abstractAr}
                          </p>

                          <ul className="space-y-1.5 text-xs text-slate-700 pt-1">
                            {featuredArticle.keyTakeawaysAr.map((point, idx) => (
                              <li key={idx} className="flex items-start gap-2">
                                <CheckCircle2
                                  className="w-3.5 h-3.5 text-emerald-700 shrink-0 mt-0.5"
                                  aria-hidden="true"
                                />
                                <span>{point}</span>
                              </li>
                            ))}
                          </ul>
                        </div>

                        <div className="pt-4 border-t border-slate-100 flex flex-wrap items-center justify-between gap-3">
                          <button
                            type="button"
                            onClick={() => setOpenArticleId(featuredArticle.id)}
                            className="inline-flex items-center gap-2 min-h-[44px] px-5 py-2.5 text-xs sm:text-sm font-extrabold text-white bg-slate-900 hover:bg-slate-800 rounded-xl transition-colors cursor-pointer"
                          >
                            <BookOpen className="w-4 h-4 shrink-0" aria-hidden="true" />
                            <span>قراءة الدراسة الكاملة والرسوم والجداول</span>
                            <ArrowLeft className="w-4 h-4 shrink-0" aria-hidden="true" />
                          </button>

                          {featuredArticle.internalLinks[0] && (
                            <Link
                              to={featuredArticle.internalLinks[0].to}
                              onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
                              className="inline-flex items-center gap-1.5 text-xs font-bold text-amber-800 hover:text-slate-900 underline underline-offset-4"
                            >
                              <Compass className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                              <span>{featuredArticle.internalLinks[0].labelAr}</span>
                            </Link>
                          )}
                        </div>
                      </div>
                    </div>
                  </article>
                )}

                {catalogArticles.length > 0 && (
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                    {catalogArticles.map((article) => (
                      <article
                        key={article.id}
                        className="bg-white border border-slate-200 rounded-2xl overflow-hidden flex flex-col justify-between transition-colors hover:border-slate-900"
                      >
                        <div>
                          {article.coverImage && (
                            <div className="h-44 sm:h-48 bg-slate-100 border-b border-slate-200">
                              <img
                                src={article.coverImage.src}
                                alt={article.coverImage.altAr}
                                width={1376}
                                height={768}
                                loading="lazy"
                                decoding="async"
                                className="w-full h-full object-cover"
                              />
                            </div>
                          )}

                          <div className="p-6 space-y-3">
                            <div className="flex items-start justify-between gap-3">
                              <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-slate-500">
                                <span className="font-bold text-emerald-800">
                                  {article.hubCategoryLabelAr}
                                </span>
                                <span aria-hidden="true" className="text-slate-300">·</span>
                                <span className="font-mono-num tabular-nums">
                                  {article.readMinutes} د قراءة
                                </span>
                                <span aria-hidden="true" className="text-slate-300">·</span>
                                <span className="text-amber-800 font-semibold">
                                  {article.updatedLabelAr}
                                </span>
                              </div>

                              <span
                                dir="ltr"
                                className="font-mono-num tabular-nums text-xs font-extrabold text-slate-900 shrink-0"
                              >
                                {article.keyMetricValue}
                              </span>
                            </div>

                            <h4 className="font-display text-lg font-extrabold text-slate-900 leading-snug">
                              {article.titleAr}
                            </h4>

                            <p className="text-xs sm:text-sm font-medium text-slate-700 leading-relaxed">
                              {article.subtitleAr}
                            </p>

                            <p className="text-xs sm:text-sm text-slate-600 leading-relaxed line-clamp-3">
                              {article.abstractAr}
                            </p>

                            {(article.pvgisChartSeries ||
                              article.monthlyTopconVsPercSeries ||
                              article.maintenancePr24Series ||
                              article.hybridInverterEffSeries ||
                              article.netBillingScrSeries) && (
                              <div className="inline-flex items-center gap-1.5 text-xs font-bold text-amber-800 pt-1">
                                <BarChart3 className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                                <span>يتضمن رسوماً بيانية تفاعلية وجداول مقارنة</span>
                              </div>
                            )}
                          </div>
                        </div>

                        <div className="px-6 pb-6 pt-3 border-t border-slate-100 space-y-2.5">
                          <button
                            type="button"
                            onClick={() => setOpenArticleId(article.id)}
                            className="w-full inline-flex items-center justify-between min-h-[44px] px-4 py-2.5 text-xs sm:text-sm font-extrabold text-slate-900 bg-slate-50 hover:bg-slate-900 hover:text-white border border-slate-200 rounded-xl transition-colors cursor-pointer"
                          >
                            <span>قراءة المقال الهندسي كاملاً</span>
                            <ArrowLeft className="w-4 h-4 shrink-0" aria-hidden="true" />
                          </button>

                          {article.internalLinks[0] && (
                            <div className="flex items-center justify-between text-[11px] text-slate-500">
                              <span>{article.publishedDate}</span>
                              <Link
                                to={article.internalLinks[0].to}
                                onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
                                className="font-bold text-emerald-800 hover:text-slate-900 underline underline-offset-4"
                              >
                                {article.internalLinks[0].labelAr} ←
                              </Link>
                            </div>
                          )}
                        </div>
                      </article>
                    ))}
                  </div>
                )}
              </div>
            )}
          </div>
        )}
      </div>

      {/* ===================================================================== */}
      {/* FULL SCIENTIFIC ARTICLE READER MODAL                                  */}
      {/* ===================================================================== */}
      {activeArticle && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="scientific-article-reader-title"
          className="fixed inset-0 z-50 bg-slate-950/70 flex items-center justify-center p-3 sm:p-6 overflow-y-auto"
          onClick={() => setOpenArticleId(null)}
        >
          <div
            className="bg-white border border-slate-200 rounded-2xl w-full max-w-4xl max-h-[92vh] flex flex-col overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Reader Header */}
            <div className="px-5 sm:px-7 py-4 border-b border-slate-200 bg-slate-50 flex items-center justify-between gap-4 shrink-0">
              <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs text-slate-600">
                <span className="font-bold text-emerald-800">
                  {activeArticle.hubCategoryLabelAr}
                </span>
                <span aria-hidden="true" className="text-slate-300">·</span>
                <span>{activeArticle.subTopicLabelAr}</span>
                <span aria-hidden="true" className="text-slate-300">·</span>
                <span className="font-mono-num tabular-nums">
                  {activeArticle.readMinutes} دقيقة قراءة
                </span>
                <span aria-hidden="true" className="text-slate-300">·</span>
                <span className="font-bold text-amber-800">{activeArticle.updatedLabelAr}</span>
              </div>

              <button
                type="button"
                onClick={() => setOpenArticleId(null)}
                aria-label="إغلاق المقال العلمي"
                className="inline-flex items-center justify-center min-h-[44px] min-w-[44px] rounded-xl text-slate-700 hover:text-slate-950 hover:bg-slate-200/70 transition-colors cursor-pointer shrink-0"
              >
                <X className="w-5 h-5" aria-hidden="true" />
              </button>
            </div>

            {/* Reader Scroll Body */}
            <div ref={readerScrollRef} className="px-5 sm:px-8 py-6 overflow-y-auto space-y-6">
              <header className="space-y-3">
                <h3
                  id="scientific-article-reader-title"
                  className="font-display text-xl sm:text-2xl font-extrabold text-slate-900 leading-snug"
                >
                  {activeArticle.titleAr}
                </h3>
                <p className="text-sm sm:text-base font-semibold text-slate-700 leading-relaxed">
                  {activeArticle.subtitleAr}
                </p>
                <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-slate-500 pt-1">
                  <span>
                    إعداد:{' '}
                    <strong className="text-slate-800">{activeArticle.authorAr}</strong>
                  </span>
                  <span aria-hidden="true" className="text-slate-300">·</span>
                  <span>
                    تاريخ النشر:{' '}
                    <time className="font-mono-num tabular-nums">
                      {activeArticle.publishedDate}
                    </time>
                  </span>
                  <span aria-hidden="true" className="text-slate-300">·</span>
                  <span className="font-semibold text-emerald-800">
                    {activeArticle.updatedLabelAr}
                  </span>
                </div>
              </header>

              {/* Editorial Cover Figure */}
              {activeArticle.coverImage && (
                <figure className="rounded-2xl overflow-hidden border border-slate-200 bg-slate-100">
                  <img
                    src={activeArticle.coverImage.src}
                    alt={activeArticle.coverImage.altAr}
                    width={1376}
                    height={768}
                    loading="lazy"
                    decoding="async"
                    className="w-full max-h-80 object-cover"
                  />
                  <figcaption className="px-4 py-2.5 text-xs text-slate-600 bg-slate-50 border-t border-slate-200">
                    {activeArticle.coverImage.captionAr}
                  </figcaption>
                </figure>
              )}

              {/* Abstract & Key Takeaways */}
              <div className="bg-slate-50 border border-slate-200 rounded-2xl p-5 space-y-4">
                <div className="space-y-1.5">
                  <div className="text-xs font-bold text-slate-900">الملخص التنفيذي (Abstract)</div>
                  <p className="text-sm text-slate-700 leading-relaxed max-w-prose">
                    {activeArticle.abstractAr}
                  </p>
                </div>

                <div className="pt-3 border-t border-slate-200 space-y-2">
                  <div className="text-xs font-bold text-emerald-800">
                    أبرز النتائج والخلاصات الهندسية
                  </div>
                  <ul className="space-y-1.5 text-xs sm:text-sm text-slate-700 leading-relaxed">
                    {activeArticle.keyTakeawaysAr.map((item, idx) => (
                      <li key={idx} className="flex items-start gap-2">
                        <CheckCircle2
                          className="w-4 h-4 text-emerald-700 shrink-0 mt-0.5"
                          aria-hidden="true"
                        />
                        <span>{item}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              </div>

              {/* Interactive Table of Contents for Long Studies */}
              {activeArticle.sections.length >= 4 && (
                <nav
                  aria-label="جدول محتويات الدراسة"
                  className="bg-white border border-slate-200 rounded-2xl p-4 sm:p-5 space-y-3"
                >
                  <div className="flex items-center gap-2 text-xs font-bold text-slate-900">
                    <ListTree className="w-4 h-4 text-amber-700" aria-hidden="true" />
                    <span>جدول المحتويات (انتقل مباشرة لأي محور)</span>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2">
                    {activeArticle.sections.map((sec, idx) => {
                      const anchorId = sec.id || `article-sec-${idx}`;
                      return (
                        <button
                          key={anchorId}
                          type="button"
                          onClick={() => handleJumpToSection(anchorId)}
                          className="text-right text-xs font-semibold text-slate-700 hover:text-amber-800 hover:bg-slate-50 px-2.5 py-2 rounded-lg border border-slate-100 transition-colors cursor-pointer"
                        >
                          {sec.headingAr}
                        </button>
                      );
                    })}
                  </div>
                </nav>
              )}

              {/* Optional Exclusive Jordan Commentary Box */}
              {activeArticle.jordanPerspectiveAr && (
                <div className="bg-amber-50/75 border border-amber-200 rounded-2xl p-5 space-y-1.5">
                  <div className="text-xs font-extrabold text-amber-900">
                    رؤية شمسنا الأردن: ماذا يعني هذا لنا في الأردن؟
                  </div>
                  <p className="text-xs sm:text-sm text-slate-800 leading-relaxed">
                    {activeArticle.jordanPerspectiveAr}
                  </p>
                </div>
              )}

              {/* Optional PVGIS Dust/Seasonal Chart */}
              {activeArticle.pvgisChartSeries && (
                <MonthlyPvgisChart
                  titleAr={activeArticle.pvgisChartSeries.titleAr}
                  subtitleAr={activeArticle.pvgisChartSeries.subtitleAr}
                  points={activeArticle.pvgisChartSeries.points}
                />
              )}

              {/* Full Long-Form Sections + Sub-Blocks + Tables + Formulas */}
              <div className="space-y-8">
                {activeArticle.sections.map((section, idx) => {
                  const anchorId = section.id || `article-sec-${idx}`;
                  return (
                    <section key={anchorId} id={anchorId} className="space-y-4 scroll-mt-4">
                      <h4 className="font-display text-lg sm:text-xl font-extrabold text-slate-900 pb-2 border-b border-slate-100">
                        {section.headingAr}
                      </h4>

                      {section.paragraphsAr.length > 0 && (
                        <div className="space-y-3">
                          {section.paragraphsAr.map((para, pIdx) => (
                            <p
                              key={pIdx}
                              className="text-sm sm:text-base text-slate-700 leading-relaxed max-w-prose"
                            >
                              {para}
                            </p>
                          ))}
                        </div>
                      )}

                      {section.bulletsAr && section.bulletsAr.length > 0 && (
                        <ul className="space-y-2 text-sm text-slate-700 leading-relaxed pr-1">
                          {section.bulletsAr.map((b, bIdx) => (
                            <li key={bIdx} className="flex items-start gap-2">
                              <CheckCircle2
                                className="w-4 h-4 text-emerald-700 shrink-0 mt-1"
                                aria-hidden="true"
                              />
                              <span>{b}</span>
                            </li>
                          ))}
                        </ul>
                      )}

                      {section.formulaLtr && (
                        <div className="bg-slate-900 text-slate-100 rounded-xl p-4 space-y-1.5">
                          <div className="text-[11px] font-semibold text-slate-400">
                            المعادلة الهندسية المرجعية
                          </div>
                          <pre
                            dir="ltr"
                            className="font-mono-num text-xs sm:text-sm font-bold text-amber-300 overflow-x-auto whitespace-pre-wrap"
                          >
                            {section.formulaLtr}
                          </pre>
                          {section.formulaNoteAr && (
                            <p className="text-xs text-slate-300 leading-relaxed pt-1 border-t border-slate-800">
                              {section.formulaNoteAr}
                            </p>
                          )}
                        </div>
                      )}

                      {section.tables?.map((tbl, tIdx) => (
                        <ArticleTableRenderer key={tIdx} table={tbl} />
                      ))}

                      {section.subBlocks?.map((sub, sIdx) => (
                        <div key={sIdx} className="space-y-3 pt-2">
                          {sub.subheadingAr && (
                            <h5 className="font-display text-base font-extrabold text-slate-900">
                              {sub.subheadingAr}
                            </h5>
                          )}

                          {sub.paragraphsAr?.map((sp, spIdx) => (
                            <p
                              key={spIdx}
                              className="text-sm sm:text-base text-slate-700 leading-relaxed max-w-prose"
                            >
                              {sp}
                            </p>
                          ))}

                          {sub.bulletsAr && sub.bulletsAr.length > 0 && (
                            <ul className="space-y-2 text-sm text-slate-700 leading-relaxed pr-1">
                              {sub.bulletsAr.map((sb, sbIdx) => (
                                <li key={sbIdx} className="flex items-start gap-2">
                                  <CheckCircle2
                                    className="w-4 h-4 text-emerald-700 shrink-0 mt-1"
                                    aria-hidden="true"
                                  />
                                  <span>{sb}</span>
                                </li>
                              ))}
                            </ul>
                          )}

                          {sub.formulaLtr && (
                            <div className="bg-slate-900 text-slate-100 rounded-xl p-4 space-y-1.5">
                              <div className="text-[11px] font-semibold text-slate-400">
                                المعادلة الهندسية المرجعية
                              </div>
                              <pre
                                dir="ltr"
                                className="font-mono-num text-xs sm:text-sm font-bold text-amber-300 overflow-x-auto whitespace-pre-wrap"
                              >
                                {sub.formulaLtr}
                              </pre>
                              {sub.formulaNoteAr && (
                                <p className="text-xs text-slate-300 leading-relaxed pt-1 border-t border-slate-800">
                                  {sub.formulaNoteAr}
                                </p>
                              )}
                            </div>
                          )}

                          {sub.tables?.map((stbl, stIdx) => (
                            <ArticleTableRenderer key={stIdx} table={stbl} />
                          ))}

                          {sub.practicalJordanNoteAr && (
                            <div className="bg-amber-50/70 border border-amber-200 rounded-xl p-4 text-xs sm:text-sm text-slate-800 leading-relaxed">
                              <span className="font-extrabold text-amber-900">
                                توصية ميدانية لبيئة وشبكات الأردن:{' '}
                              </span>
                              <span>{sub.practicalJordanNoteAr}</span>
                            </div>
                          )}
                        </div>
                      ))}

                      {/* Inject Comparative Charts right after relevant Case Study / Comparison sections */}
                      {section.id === 'sec-case-study' && activeArticle.monthlyTopconVsPercSeries && (
                        <TopconVsPercMonthlyChart
                          titleAr={activeArticle.monthlyTopconVsPercSeries.titleAr}
                          subtitleAr={activeArticle.monthlyTopconVsPercSeries.subtitleAr}
                          points={activeArticle.monthlyTopconVsPercSeries.points}
                        />
                      )}

                      {section.id === 'sec-lcoe' && activeArticle.degradation25YrSeries && (
                        <Degradation25YrChart
                          titleAr={activeArticle.degradation25YrSeries.titleAr}
                          subtitleAr={activeArticle.degradation25YrSeries.subtitleAr}
                          points={activeArticle.degradation25YrSeries.points}
                        />
                      )}

                      {section.id === 'sec-netbilling-case' && activeArticle.netBillingScrSeries && (
                        <NetBillingScrChart
                          titleAr={activeArticle.netBillingScrSeries.titleAr}
                          subtitleAr={activeArticle.netBillingScrSeries.subtitleAr}
                          points={activeArticle.netBillingScrSeries.points}
                        />
                      )}

                      {section.id === 'sec-climate-factors' && activeArticle.maintenancePr24Series && (
                        <MaintenancePr24Chart
                          titleAr={activeArticle.maintenancePr24Series.titleAr}
                          subtitleAr={activeArticle.maintenancePr24Series.subtitleAr}
                          points={activeArticle.maintenancePr24Series.points}
                        />
                      )}

                      {section.id === 'sec-hybrid-comparison' && activeArticle.hybridInverterEffSeries && (
                        <HybridInverterEfficiencyChart
                          titleAr={activeArticle.hybridInverterEffSeries.titleAr}
                          subtitleAr={activeArticle.hybridInverterEffSeries.subtitleAr}
                          points={activeArticle.hybridInverterEffSeries.points}
                        />
                      )}

                      {section.practicalJordanNoteAr && (
                        <div className="bg-amber-50/70 border border-amber-200 rounded-xl p-4 text-xs sm:text-sm text-slate-800 leading-relaxed">
                          <span className="font-extrabold text-amber-900">
                            الرسالة الهندسية:{' '}
                          </span>
                          <span>{section.practicalJordanNoteAr}</span>
                        </div>
                      )}
                    </section>
                  );
                })}
              </div>

              {/* SEO Keywords & Cross-Article Links */}
              {activeArticle.seoKeywords && (
                <div className="bg-slate-50 border border-slate-200 rounded-2xl p-4 sm:p-5 space-y-2.5 text-xs">
                  <div className="font-bold text-slate-900">الكلمات المفتاحية والمواضيع البحثية:</div>
                  <p className="text-slate-600 leading-relaxed">
                    {[
                      ...activeArticle.seoKeywords.primary,
                      ...activeArticle.seoKeywords.secondary,
                      ...activeArticle.seoKeywords.longTail,
                    ].join(' · ')}
                  </p>
                </div>
              )}

              {/* Internal Linking & WhatsApp Engineering Consultation CTA */}
              <div className="bg-slate-900 text-white rounded-2xl p-5 sm:p-6 space-y-4">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div className="space-y-1">
                    <div className="text-xs font-bold text-amber-300">
                      هل تريد معرفة الفرق الدقيق لمنزلك أو مشروعك؟
                    </div>
                    <h4 className="font-display text-base font-extrabold">
                      طبّق ما قرأته في الحاسبة المتقدمة أو اطلب استشارة هندسية متخصصة
                    </h4>
                  </div>

                  <a
                    href="https://wa.me/962770795947"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-2 min-h-[44px] px-4 py-2 text-xs font-extrabold text-white bg-emerald-700 hover:bg-emerald-600 rounded-xl transition-colors whitespace-nowrap shrink-0"
                  >
                    <MessageCircle className="w-4 h-4" aria-hidden="true" />
                    <span>استشارة واتساب (+962 77 079 5947)</span>
                  </a>
                </div>

                {activeArticle.internalLinks.length > 0 && (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    {activeArticle.internalLinks.map((linkItem, idx) => (
                      <Link
                        key={idx}
                        to={linkItem.to}
                        onClick={() => {
                          setOpenArticleId(null);
                          window.scrollTo({ top: 0, behavior: 'smooth' });
                        }}
                        className="bg-slate-800 hover:bg-slate-700 border border-slate-700 rounded-xl p-4 flex flex-col justify-between gap-2 transition-colors"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-xs sm:text-sm font-extrabold text-amber-300">
                            {linkItem.labelAr}
                          </span>
                          <ArrowLeft className="w-4 h-4 text-amber-300 shrink-0" aria-hidden="true" />
                        </div>
                        <p className="text-xs text-slate-300 leading-relaxed">
                          {linkItem.descriptionAr}
                        </p>
                      </Link>
                    ))}
                  </div>
                )}

                {relatedArticles.length > 0 && (
                  <div className="pt-3 border-t border-slate-800 space-y-2">
                    <div className="text-xs font-bold text-slate-300">
                      اقرأ أيضاً في مدونة شمسنا الأردن:
                    </div>
                    <div className="flex flex-wrap gap-2">
                      {relatedArticles.map((rel) => (
                        <button
                          key={rel.id}
                          type="button"
                          onClick={() => setOpenArticleId(rel.id)}
                          className="inline-flex items-center gap-1.5 text-xs font-semibold text-amber-300 hover:text-white bg-slate-800 hover:bg-slate-700 px-3 py-2 rounded-lg border border-slate-700 transition-colors cursor-pointer"
                        >
                          <span>{rel.titleAr}</span>
                          <ArrowLeft className="w-3 h-3 shrink-0" aria-hidden="true" />
                        </button>
                      ))}
                    </div>
                  </div>
                )}
              </div>

              {/* Authoritative References */}
              <div className="pt-4 border-t border-slate-200 space-y-2">
                <div className="text-xs font-bold text-slate-900">
                  المصادر والمعايير الهندسية المعتمدة:
                </div>
                <ul className="space-y-1 text-xs text-slate-600">
                  {activeArticle.references.map((ref, idx) => (
                    <li key={idx} className="flex flex-wrap items-center gap-x-2">
                      <span className="font-semibold text-slate-800">{ref.organization}:</span>
                      <span dir="ltr" className="font-mono-num">
                        {ref.label}
                      </span>
                    </li>
                  ))}
                </ul>
              </div>
            </div>

            {/* Modal Footer: Article Stepping + Direct Calculator Link */}
            <div className="px-5 sm:px-7 py-3.5 border-t border-slate-200 bg-slate-50 flex flex-wrap items-center justify-between gap-3 shrink-0">
              <div className="flex items-center gap-2">
                {prevArticle && (
                  <button
                    type="button"
                    onClick={() => setOpenArticleId(prevArticle.id)}
                    className="inline-flex items-center gap-1.5 min-h-[44px] px-3 py-2 text-xs font-bold text-slate-800 bg-white hover:bg-slate-100 border border-slate-300 rounded-xl transition-colors cursor-pointer"
                  >
                    <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>المقال السابق</span>
                  </button>
                )}
                {nextArticle && (
                  <button
                    type="button"
                    onClick={() => setOpenArticleId(nextArticle.id)}
                    className="inline-flex items-center gap-1.5 min-h-[44px] px-3 py-2 text-xs font-bold text-slate-800 bg-white hover:bg-slate-100 border border-slate-300 rounded-xl transition-colors cursor-pointer"
                  >
                    <span>المقال التالي</span>
                    <ArrowLeft className="w-3.5 h-3.5" aria-hidden="true" />
                  </button>
                )}
              </div>

              <Link
                to="/calculator"
                onClick={() => {
                  setOpenArticleId(null);
                  window.scrollTo({ top: 0, behavior: 'smooth' });
                }}
                className="inline-flex items-center gap-1.5 min-h-[44px] px-4 py-2 text-xs font-extrabold text-slate-950 bg-amber-400 hover:bg-amber-500 rounded-xl transition-colors whitespace-nowrap"
              >
                <span>احسب نظامك الآن مجاناً</span>
                <ArrowLeft className="w-3.5 h-3.5" aria-hidden="true" />
              </Link>
            </div>
          </div>
        </div>
      )}
    </section>
  );
};

export default SolarKnowledgeHubSection;

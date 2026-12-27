import { GoogleGenAI, Type } from '@google/genai';
import crypto from 'crypto';
import dotenv from 'dotenv';
import express from 'express';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { createServer as createViteServer } from 'vite';
import {
  CANONICAL_SITE_ORIGIN,
  STATIC_SITE_PAGES,
  findStaticSeoPageByPath,
  normalizeSitePath,
} from './src/data/siteSeoConfig.ts';
import { registerQuoteRoutes } from './serverQuoteService.ts';
import { buildInitialRouteHtml } from './serverSeoContent.ts';
import {
  resolveEffectiveLastmod,
  resolvePriceDrivenLastmod,
} from './serverPriceLastmod.ts';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;
const GMP_ATTRIBUTION_HEADER = 'gmp_mcp_codeassist_v1_aistudio';

const JORDAN_GOV_CENTROIDS: Array<{
  id: string;
  nameAr: string;
  lat: number;
  lng: number;
  psh: number;
  optimalTiltDeg: number;
  utilityId: string;
  winterDesignMinTempC: number;
  summerDesignMaxTempC: number;
}> = [
  { id: 'amman', nameAr: 'عمّان', lat: 31.9539, lng: 35.9106, psh: 5.4, optimalTiltDeg: 30, utilityId: 'JEPCO', winterDesignMinTempC: -2, summerDesignMaxTempC: 39 },
  { id: 'irbid', nameAr: 'إربد', lat: 32.5568, lng: 35.8469, psh: 5.3, optimalTiltDeg: 31, utilityId: 'IDECO', winterDesignMinTempC: 0, summerDesignMaxTempC: 37 },
  { id: 'zarqa', nameAr: 'الزرقاء', lat: 32.0728, lng: 36.088, psh: 5.5, optimalTiltDeg: 30, utilityId: 'JEPCO', winterDesignMinTempC: -1, summerDesignMaxTempC: 41 },
  { id: 'balqa', nameAr: 'البلقاء', lat: 32.0392, lng: 35.7272, psh: 5.4, optimalTiltDeg: 30, utilityId: 'JEPCO', winterDesignMinTempC: -2, summerDesignMaxTempC: 38 },
  { id: 'madaba', nameAr: 'مادبا', lat: 31.716, lng: 35.7939, psh: 5.5, optimalTiltDeg: 30, utilityId: 'JEPCO', winterDesignMinTempC: -1, summerDesignMaxTempC: 38 },
  { id: 'karak', nameAr: 'الكرك', lat: 31.1853, lng: 35.7048, psh: 5.6, optimalTiltDeg: 29, utilityId: 'EDCO', winterDesignMinTempC: -2, summerDesignMaxTempC: 37 },
  { id: 'tafilah', nameAr: 'الطفيلة', lat: 30.8337, lng: 35.6161, psh: 5.7, optimalTiltDeg: 29, utilityId: 'EDCO', winterDesignMinTempC: -2, summerDesignMaxTempC: 36 },
  { id: 'maan', nameAr: 'معان', lat: 30.1927, lng: 35.7342, psh: 6.0, optimalTiltDeg: 28, utilityId: 'EDCO', winterDesignMinTempC: -2, summerDesignMaxTempC: 42 },
  { id: 'aqaba', nameAr: 'العقبة', lat: 29.5321, lng: 35.0063, psh: 6.1, optimalTiltDeg: 27, utilityId: 'EDCO', winterDesignMinTempC: 5, summerDesignMaxTempC: 46 },
  { id: 'jerash', nameAr: 'جرش', lat: 32.2747, lng: 35.8961, psh: 5.3, optimalTiltDeg: 31, utilityId: 'IDECO', winterDesignMinTempC: -1, summerDesignMaxTempC: 37 },
  { id: 'ajloun', nameAr: 'عجلون', lat: 32.3326, lng: 35.7518, psh: 5.2, optimalTiltDeg: 31, utilityId: 'IDECO', winterDesignMinTempC: -3, summerDesignMaxTempC: 35 },
  { id: 'mafraq', nameAr: 'المفرق', lat: 32.3429, lng: 36.208, psh: 5.6, optimalTiltDeg: 30, utilityId: 'IDECO', winterDesignMinTempC: -2, summerDesignMaxTempC: 41 },
];

function mapWmoWeatherCodeAr(code: number): string {
  if (code === 0) return 'سماء صافية (إشعاع مثالي)';
  if (code <= 3) return 'غائم جزئياً';
  if (code <= 48) return 'ضباب خفيف / عوالق';
  if (code <= 67) return 'أمطار متفرقة';
  if (code <= 77) return 'تساقط ثلوج / برد';
  return 'أجواء متقلبة';
}

async function fetchSiteWeatherSnapshot(
  lat: number,
  lng: number,
  winterDesignMinTempC: number,
  summerDesignMaxTempC: number
) {
  try {
    const url = `https://api.open-meteo.com/v1/forecast?latitude=${lat.toFixed(
      4
    )}&longitude=${lng.toFixed(
      4
    )}&current=temperature_2m,relative_humidity_2m,cloud_cover,wind_speed_10m,weather_code&timezone=Asia%2FAmman`;
    const r = await fetch(url, { signal: AbortSignal.timeout(2500) });
    if (r.ok) {
      const data = (await r.json()) as {
        current?: {
          temperature_2m?: number;
          relative_humidity_2m?: number;
          cloud_cover?: number;
          wind_speed_10m?: number;
          weather_code?: number;
        };
      };
      if (data.current && Number.isFinite(data.current.temperature_2m)) {
        return {
          temperatureC: Math.round((data.current.temperature_2m ?? 22) * 10) / 10,
          windSpeedKmh: Math.round(data.current.wind_speed_10m ?? 12),
          humidityPct: Math.round(data.current.relative_humidity_2m ?? 42),
          cloudCoverPct: Math.round(data.current.cloud_cover ?? 10),
          conditionAr: mapWmoWeatherCodeAr(data.current.weather_code ?? 0),
          winterDesignMinTempC,
          summerDesignMaxTempC,
          source: 'live_open_meteo' as const,
        };
      }
    }
  } catch {
    // Fall back gracefully to governorate meteorological baseline
  }
  return {
    temperatureC: 23,
    windSpeedKmh: 14,
    humidityPct: 40,
    cloudCoverPct: 8,
    conditionAr: 'صحو مشمس (المرجع المناخي)',
    winterDesignMinTempC,
    summerDesignMaxTempC,
    source: 'governorate_baseline' as const,
  };
}

interface AnnualClimateAndDustSnapshot {
  annualMeanTempC: number | null;
  annualSummerMaxTempC: number | null;
  annualWinterMinTempC: number | null;
  monthlyAmbientTempC: number[] | null;
  elevationM: number | null;
  annualDustUgM3: number | null;
  annualPm10UgM3: number | null;
  dataSource: 'open_meteo_archive' | 'governorate_baseline';
}

const annualClimateCache = new Map<
  string,
  { expiresAt: number; data: AnnualClimateAndDustSnapshot }
>();

async function fetchSiteAnnualClimateAndDust(
  lat: number,
  lng: number
): Promise<AnnualClimateAndDustSnapshot> {
  const cacheKey = `${lat.toFixed(2)},${lng.toFixed(2)}`;
  const nowMs = Date.now();
  const cached = annualClimateCache.get(cacheKey);
  if (cached && cached.expiresAt > nowMs) {
    return cached.data;
  }

  // Completed 365-day window ending 5 days ago (ensuring finalized ERA5 daily records)
  const endDate = new Date(nowMs - 5 * 86_400_000);
  const startDate = new Date(endDate.getTime() - 364 * 86_400_000);
  const fmtIsoDate = (d: Date) => d.toISOString().slice(0, 10);

  const archiveUrl =
    `https://archive-api.open-meteo.com/v1/archive?latitude=${lat.toFixed(4)}&longitude=${lng.toFixed(4)}` +
    `&start_date=${fmtIsoDate(startDate)}&end_date=${fmtIsoDate(endDate)}` +
    `&daily=temperature_2m_mean,temperature_2m_max,temperature_2m_min&timezone=Asia%2FAmman`;

  const aqDustUrl =
    `https://air-quality-api.open-meteo.com/v1/air-quality?latitude=${lat.toFixed(4)}&longitude=${lng.toFixed(4)}` +
    `&hourly=pm10,dust&past_days=30&forecast_days=1&timezone=Asia%2FAmman`;

  let annualMeanTempC: number | null = null;
  let annualSummerMaxTempC: number | null = null;
  let annualWinterMinTempC: number | null = null;
  let monthlyAmbientTempC: number[] | null = null;
  let elevationM: number | null = null;
  let annualDustUgM3: number | null = null;
  let annualPm10UgM3: number | null = null;
  let gotArchive = false;

  const [archiveRes, aqDustRes] = await Promise.allSettled([
    fetch(archiveUrl, { signal: AbortSignal.timeout(4500) }),
    fetch(aqDustUrl, { signal: AbortSignal.timeout(3500) }),
  ]);

  if (archiveRes.status === 'fulfilled' && archiveRes.value.ok) {
    try {
      const json = (await archiveRes.value.json()) as {
        elevation?: number;
        daily?: {
          time?: string[];
          temperature_2m_mean?: Array<number | null>;
          temperature_2m_max?: Array<number | null>;
          temperature_2m_min?: Array<number | null>;
        };
      };
      if (typeof json.elevation === 'number' && Number.isFinite(json.elevation)) {
        elevationM = Math.round(json.elevation);
      }
      const times = json.daily?.time ?? [];
      const means = json.daily?.temperature_2m_mean ?? [];
      const maxes = json.daily?.temperature_2m_max ?? [];
      const mins = json.daily?.temperature_2m_min ?? [];

      const validMeans: number[] = [];
      const validMaxes: number[] = [];
      const validMins: number[] = [];
      const monthSums = Array.from({ length: 12 }, () => 0);
      const monthCounts = Array.from({ length: 12 }, () => 0);

      for (let i = 0; i < times.length; i++) {
        const mVal = means[i];
        if (typeof mVal === 'number' && Number.isFinite(mVal)) {
          validMeans.push(mVal);
          const monthIdx = Number(times[i].slice(5, 7)) - 1;
          if (monthIdx >= 0 && monthIdx < 12) {
            monthSums[monthIdx] += mVal;
            monthCounts[monthIdx] += 1;
          }
        }
        const hi = maxes[i];
        if (typeof hi === 'number' && Number.isFinite(hi)) validMaxes.push(hi);
        const lo = mins[i];
        if (typeof lo === 'number' && Number.isFinite(lo)) validMins.push(lo);
      }

      if (validMeans.length >= 200) {
        gotArchive = true;
        annualMeanTempC = Number(
          (validMeans.reduce((a, b) => a + b, 0) / validMeans.length).toFixed(1)
        );
        if (validMaxes.length >= 20) {
          const sortedHi = [...validMaxes].sort((a, b) => b - a).slice(0, 14);
          annualSummerMaxTempC = Number(
            (sortedHi.reduce((a, b) => a + b, 0) / sortedHi.length).toFixed(1)
          );
        }
        if (validMins.length >= 20) {
          const sortedLo = [...validMins].sort((a, b) => a - b).slice(0, 10);
          annualWinterMinTempC = Number(
            (sortedLo.reduce((a, b) => a + b, 0) / sortedLo.length).toFixed(1)
          );
        }
        if (monthCounts.every((c) => c >= 10)) {
          monthlyAmbientTempC = monthSums.map((s, idx) =>
            Number((s / monthCounts[idx]).toFixed(1))
          );
        }
      }
    } catch {
      // Fallback gracefully if ERA5 payload is malformed
    }
  }

  if (aqDustRes.status === 'fulfilled' && aqDustRes.value.ok) {
    try {
      const aqJson = (await aqDustRes.value.json()) as {
        hourly?: {
          pm10?: Array<number | null>;
          dust?: Array<number | null>;
        };
      };
      const pm10Arr = (aqJson.hourly?.pm10 ?? []).filter(
        (v): v is number => typeof v === 'number' && Number.isFinite(v) && v >= 0
      );
      const dustArr = (aqJson.hourly?.dust ?? []).filter(
        (v): v is number => typeof v === 'number' && Number.isFinite(v) && v >= 0
      );
      if (pm10Arr.length >= 24) {
        annualPm10UgM3 = Number((pm10Arr.reduce((a, b) => a + b, 0) / pm10Arr.length).toFixed(1));
      }
      if (dustArr.length >= 24) {
        annualDustUgM3 = Number((dustArr.reduce((a, b) => a + b, 0) / dustArr.length).toFixed(1));
      }
    } catch {
      // Optional air quality enrichment
    }
  }

  const snapshot: AnnualClimateAndDustSnapshot = {
    annualMeanTempC,
    annualSummerMaxTempC,
    annualWinterMinTempC,
    monthlyAmbientTempC,
    elevationM,
    annualDustUgM3,
    annualPm10UgM3,
    dataSource: gotArchive ? 'open_meteo_archive' : 'governorate_baseline',
  };

  if (annualClimateCache.size >= 300) {
    const oldestKey = annualClimateCache.keys().next().value;
    if (oldestKey) annualClimateCache.delete(oldestKey);
  }
  annualClimateCache.set(cacheKey, { expiresAt: nowMs + 6 * 3600_000, data: snapshot });
  return snapshot;
}

// SEO metadata registry for server-side head injection on root & sub-routes
const PUBLIC_FALLBACK_URL = CANONICAL_SITE_ORIGIN;

const SEO_META_BY_PATH: Record<
  string,
  { title: string; description: string; canonicalPath: string; noIndex?: boolean }
> = Object.fromEntries(
  STATIC_SITE_PAGES.flatMap((page) => {
    const entry = {
      title: page.title,
      description: page.description,
      canonicalPath: page.canonicalPath,
      noIndex: page.noIndex,
    };
    const keys = [page.canonicalPath, ...(page.aliases ?? [])];
    return keys.map((k) => [k, entry]);
  })
);

function escapeHtmlAttr(str: string): string {
  return str
    .replace(/&/g, '&amp;')
    .replace(/"/g, '&quot;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

function injectSeoMetaIntoHtml(html: string, reqPath: string, origin = ''): string {
  const cleanOrigin = origin.replace(/\/+$/, '');
  const cleanPath = normalizeSitePath(reqPath);
  const matched = findStaticSeoPageByPath(cleanPath);
  const meta =
    SEO_META_BY_PATH[cleanPath] ??
    (matched
      ? {
          title: matched.title,
          description: matched.description,
          canonicalPath: matched.canonicalPath,
          noIndex: matched.noIndex,
        }
      : SEO_META_BY_PATH['/']);

  const safeTitle = escapeHtmlAttr(meta.title);
  const safeDesc = escapeHtmlAttr(meta.description);
  const canonicalUrl = cleanOrigin ? `${cleanOrigin}${meta.canonicalPath}` : meta.canonicalPath;

  let out = html;
  if (cleanOrigin) {
    out = out
      .replaceAll(PUBLIC_FALLBACK_URL, cleanOrigin)
      .replaceAll('https://shamsna-jordan.com', cleanOrigin);
  }

  out = out
    .replace(/<title>[\s\S]*?<\/title>/i, `<title>${safeTitle}</title>`)
    .replace(
      /<meta\s+name="description"\s+content="[^"]*"\s*\/?>/i,
      `<meta name="description" content="${safeDesc}" />`
    )
    .replace(
      /<meta\s+name="robots"\s+content="[^"]*"\s*\/?>/i,
      `<meta name="robots" content="${meta.noIndex ? 'noindex, nofollow' : 'index, follow'}" />`
    )
    .replace(
      /<meta\s+property="og:title"\s+content="[^"]*"\s*\/?>/i,
      `<meta property="og:title" content="${safeTitle}" />`
    )
    .replace(
      /<meta\s+property="og:description"\s+content="[^"]*"\s*\/?>/i,
      `<meta property="og:description" content="${safeDesc}" />`
    )
    .replace(
      /<meta\s+name="twitter:title"\s+content="[^"]*"\s*\/?>/i,
      `<meta name="twitter:title" content="${safeTitle}" />`
    )
    .replace(
      /<meta\s+name="twitter:description"\s+content="[^"]*"\s*\/?>/i,
      `<meta name="twitter:description" content="${safeDesc}" />`
    )
    .replace(
      /<meta\s+property="og:url"\s+content="[^"]*"\s*\/?>/i,
      `<meta property="og:url" content="${escapeHtmlAttr(canonicalUrl)}" />`
    );

  if (/<link\s+rel="canonical"\s+href="[^"]*"\s*\/?>/i.test(out)) {
    out = out.replace(
      /<link\s+rel="canonical"\s+href="[^"]*"\s*\/?>/i,
      `<link rel="canonical" href="${escapeHtmlAttr(canonicalUrl)}" />`
    );
  } else {
    out = out.replace(
      /<\/head>/i,
      `  <link rel="canonical" href="${escapeHtmlAttr(canonicalUrl)}" />\n  </head>`
    );
  }

  // Inject genuine crawlable semantic HTML inside #root for non-JS / fast-pass crawlers (AdSense & Search)
  if (matched && !meta.noIndex) {
    const initialBodyHtml = buildInitialRouteHtml(cleanPath, matched);
    out = out.replace(
      /<div\s+id="root">[\s\S]*?<\/div>\s*(?=<script\s+type="module")/i,
      `<div id="root">${initialBodyHtml}</div>\n    `
    );
  }

  return out;
}

// Server-side in-memory store for verified CliQ orders (bounded)
interface CliqOrderRecord {
  orderId: string;
  referenceCode: string;
  accessCode: string;
  customerName: string;
  phone: string;
  cliqSenderName: string;
  cliqRefNumber: string;
  amountJod: number;
  createdAt: string;
  isUsed: boolean;
  usedAt?: string;
}
const verifiedOrders = new Map<string, CliqOrderRecord>();

const VALID_STATIC_CODES = new Set([
  'SHAMS25',
  'JORDAN2026',
  'SOLARJO',
  'JO-2026',
  'SHAMS-5',
  'SOLAR-VIP',
]);

function validateReceiptImageBuffer(
  base64Payload: string,
  mimeType: string
): { ok: true; sizeBytes: number } | { ok: false; error: string } {
  const allowedMimes = ['image/jpeg', 'image/png', 'image/webp'];
  if (!allowedMimes.includes(mimeType)) {
    return { ok: false, error: 'صيغة الإيصال غير مدعومة. يرجى رفع صورة PNG أو JPG أو WebP.' };
  }

  const stripped = base64Payload.replace(/^data:image\/[a-zA-Z0-9+.-]+;base64,/, '');
  if (!stripped || stripped.length > 6_000_000) {
    return { ok: false, error: 'حجم صورة الإيصال يتجاوز الحد المسموح (4 ميجابايت).' };
  }

  const buf = Buffer.from(stripped, 'base64');
  if (buf.length < 16 || buf.length > 4 * 1024 * 1024) {
    return { ok: false, error: 'حجم الملف غير صالح أو يتجاوز 4 ميجابايت.' };
  }

  // Magic-byte signature check
  const isJpeg = buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff;
  const isPng =
    buf[0] === 0x89 && buf[1] === 0x50 && buf[2] === 0x4e && buf[3] === 0x47;
  const isWebp =
    buf.subarray(0, 4).toString('ascii') === 'RIFF' &&
    buf.subarray(8, 12).toString('ascii') === 'WEBP';

  if (
    (mimeType === 'image/jpeg' && !isJpeg) ||
    (mimeType === 'image/png' && !isPng) ||
    (mimeType === 'image/webp' && !isWebp)
  ) {
    return { ok: false, error: 'محتوى الصورة لا يطابق صيغة الإيصال المعلنة.' };
  }

  return { ok: true, sizeBytes: buf.length };
}

function haversineKm(lat1: number, lng1: number, lat2: number, lng2: number): number {
  const toRad = (deg: number) => (deg * Math.PI) / 180;
  const R = 6371;
  const dLat = toRad(lat2 - lat1);
  const dLng = toRad(lng2 - lng1);
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLng / 2) * Math.sin(dLng / 2);
  return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

function findNearestGovernorate(lat: number, lng: number) {
  let best = JORDAN_GOV_CENTROIDS[0];
  let minDist = Infinity;
  for (const g of JORDAN_GOV_CENTROIDS) {
    const dist = haversineKm(lat, lng, g.lat, g.lng);
    if (dist < minDist) {
      minDist = dist;
      best = g;
    }
  }
  return { ...best, distanceKm: Math.round(minDist * 10) / 10 };
}

function calculatePolygonAreaM2(ring: number[][]): number {
  if (!Array.isArray(ring) || ring.length < 3) return 0;
  const avgLatRad =
    (ring.reduce((sum, pt) => sum + (Number(pt[1]) || 0), 0) / ring.length) * (Math.PI / 180);
  const metersPerDegLat = 111132.92;
  const metersPerDegLng = 111412.84 * Math.cos(avgLatRad);

  let area2 = 0;
  for (let i = 0; i < ring.length; i++) {
    const [lng1, lat1] = ring[i];
    const [lng2, lat2] = ring[(i + 1) % ring.length];
    const x1 = lng1 * metersPerDegLng;
    const y1 = lat1 * metersPerDegLat;
    const x2 = lng2 * metersPerDegLng;
    const y2 = lat2 * metersPerDegLat;
    area2 += x1 * y2 - x2 * y1;
  }
  return Math.round(Math.abs(area2) / 2);
}

function computeSolarGeometry(lat: number) {
  const absLat = Math.abs(lat);
  // Calibrated to Jordan PVGIS 5.3 SARAH3 (Aqaba ~27°, Amman ~30°, Irbid/Ajloun ~31°)
  const optimalAnnualTiltDeg =
    absLat >= 28 && absLat <= 34
      ? Math.max(26, Math.min(33, Math.round(absLat * 1.25 - 9.8)))
      : Math.max(15, Math.min(42, Math.round(absLat * 0.88)));
  const winterOptimalTiltDeg = Math.min(58, Math.round(absLat + 14));
  const summerOptimalTiltDeg = Math.max(10, Math.round(absLat - 15));

  const summerSolsticeNoonElevDeg = Math.round((90 - absLat + 23.44) * 10) / 10;
  const equinoxNoonElevDeg = Math.round((90 - absLat) * 10) / 10;
  const winterSolsticeNoonElevDeg = Math.round((90 - absLat - 23.44) * 10) / 10;

  const winterDesignElevRad = ((winterSolsticeNoonElevDeg - 6) * Math.PI) / 180;
  const shadowRatioWinter =
    winterDesignElevRad > 0.1
      ? Math.round((1 / Math.tan(winterDesignElevRad)) * 100) / 100
      : 2.2;

  return {
    optimalAnnualTiltDeg,
    winterOptimalTiltDeg,
    summerOptimalTiltDeg,
    recommendedAzimuthDeg: lat >= 0 ? 180 : 0,
    summerSolsticeNoonElevDeg,
    equinoxNoonElevDeg,
    winterSolsticeNoonElevDeg,
    shadowRatioWinter,
    sunriseAzimuthSummerDeg: 61,
    sunsetAzimuthSummerDeg: 299,
    sunriseAzimuthWinterDeg: 117,
    sunsetAzimuthWinterDeg: 243,
  };
}

function getGeminiClient() {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    return null;
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

function getMapsApiKey() {
  return (
    process.env.VITE_GOOGLE_MAPS_API_KEY?.trim() ||
    process.env.GOOGLE_MAPS_API_KEY?.trim() ||
    ''
  );
}

function sanitizeSafeUri(uri?: string | null): string | null {
  if (!uri || typeof uri !== 'string') return null;
  try {
    const parsed = new URL(uri);
    if (parsed.protocol === 'https:' || parsed.protocol === 'http:') {
      return parsed.toString();
    }
    return null;
  } catch {
    return null;
  }
}

async function startServer() {
  const app = express();
  app.set('trust proxy', true);
  app.use(express.json({ limit: '6mb' }));

  app.get('/api/health', (_req, res) => {
    res.json({ ok: true });
  });

  app.get('/api/maps-config', (_req, res) => {
    res.setHeader('Cache-Control', 'no-store');
    res.json({ apiKey: getMapsApiKey() });
  });

  // Dynamic Jordan Market Price Engine Endpoint (serves /data/prices.json without rebuilding)
  app.get('/api/prices', (req, res) => {
    const pricesPath = path.join(__dirname, 'data', 'prices.json');
    const forceFresh = req.query.fresh === '1';

    try {
      const raw = fs.readFileSync(pricesPath, 'utf-8');
      const parsed = JSON.parse(raw);
      res.setHeader(
        'Cache-Control',
        forceFresh
          ? 'no-store'
          : 'public, max-age=3600, stale-while-revalidate=1800'
      );
      return res.json(parsed);
    } catch (err) {
      console.error('Failed to load /data/prices.json:', err instanceof Error ? err.message : err);
      return res.status(500).json({ error: 'تعذر قراءة ملف مؤشر الأسعار الحالي.' });
    }
  });

  // CliQ Transfer Receipt Submission & Verification
  app.post('/api/orders/cliq', (req, res) => {
    const customerName = String(req.body?.customerName ?? '').trim().slice(0, 120);
    const phone = String(req.body?.phone ?? '').trim().slice(0, 30);
    const cliqSenderName = String(req.body?.cliqSenderName ?? '').trim().slice(0, 120);
    const cliqRefNumber = String(req.body?.cliqRefNumber ?? req.body?.cliqReference ?? '')
      .trim()
      .slice(0, 60);
    const receiptBase64 = String(req.body?.receiptBase64 ?? '');
    const receiptMimeType = String(req.body?.receiptMimeType ?? '');

    if (cliqSenderName.length < 3) {
      return res.status(400).json({ error: 'يرجى إدخال اسم المرسِل على تطبيق CliQ.' });
    }

    if (phone && !/^(07[789]\d{7}|(\+?962)7[789]\d{7})$/.test(phone.replace(/[\s-]/g, ''))) {
      return res.status(400).json({ error: 'رقم الهاتف الأردني غير صحيح.' });
    }

    const imgCheck = validateReceiptImageBuffer(receiptBase64, receiptMimeType);
    if (!imgCheck.ok) {
      return res.status(400).json({ error: imgCheck.error });
    }

    const randomHex = crypto.randomBytes(3).toString('hex').toUpperCase();
    const orderId = `CLQ-${randomHex}`;
    const referenceCode = `RPT-JO-${crypto.randomInt(100000, 999999)}`;
    const accessCode = `CLIQ-${randomHex}`;

    if (verifiedOrders.size > 500) {
      const oldestKey = verifiedOrders.keys().next().value;
      if (oldestKey) verifiedOrders.delete(oldestKey);
    }

    verifiedOrders.set(accessCode, {
      orderId,
      referenceCode,
      accessCode,
      customerName: customerName || cliqSenderName,
      phone,
      cliqSenderName,
      cliqRefNumber: cliqRefNumber || orderId,
      amountJod: 15,
      createdAt: new Date().toISOString(),
      isUsed: false,
    });

    return res.json({
      ok: true,
      verified: true,
      orderId,
      referenceCode,
      accessCode,
      verifiedSizeBytes: imgCheck.sizeBytes,
    });
  });

  app.post('/api/orders/verify-code', (req, res) => {
    const code = String(req.body?.code ?? '').trim().toUpperCase();
    if (!code || code.length < 4) {
      return res.status(400).json({ error: 'يرجى إدخال رمز تفعيل صالح.' });
    }

    const order = verifiedOrders.get(code);
    if (order) {
      if (order.isUsed) {
        return res.status(409).json({
          valid: false,
          error: 'تم استخدام هذا الرمز مسبقاً ولا يمكن إعادة استخدامه.',
        });
      }
      order.isUsed = true;
      order.usedAt = new Date().toISOString();
      return res.json({
        valid: true,
        referenceCode: order.referenceCode,
      });
    }

    if (VALID_STATIC_CODES.has(code)) {
      return res.json({
        valid: true,
        referenceCode: `RPT-JO-${crypto.randomInt(100000, 999999)}`,
      });
    }

    return res.status(404).json({
      valid: false,
      error: 'رمز التفعيل غير مسجل أو تم استخدامه مسبقاً. يمكنك إرسال إيصال التحويل عبر CliQ أو معاينة العينة المجانية.',
    });
  });

  // Solar Quote Intake, Notification Dispatch & Admin Inbox Routes
  registerQuoteRoutes(app, __dirname);

  // Forward Address / Neighborhood Search in Jordan (Geocoding API v4 + local fallback)
  app.get('/api/solar/search', async (req, res) => {
    const rawQuery = String(req.query.q ?? '').trim().slice(0, 180);
    if (rawQuery.length < 2) {
      return res.json({ results: [] });
    }

    const mapsApiKey = getMapsApiKey();
    const results: Array<{
      id: string;
      labelAr: string;
      lat: number;
      lng: number;
      source: 'geocoding_v4' | 'governorate_catalog';
    }> = [];

    if (mapsApiKey) {
      try {
        const queryWithCountry = /الأردن|jordan/i.test(rawQuery)
          ? rawQuery
          : `${rawQuery}، الأردن`;
        const fwdUrl = new URL('https://geocode.googleapis.com/v4/geocode/address');
        fwdUrl.searchParams.set('addressQuery', queryWithCountry);
        fwdUrl.searchParams.set('languageCode', 'ar');
        fwdUrl.searchParams.set('regionCode', 'JO');

        const r = await fetch(fwdUrl.toString(), {
          method: 'GET',
          headers: {
            'Content-Type': 'application/json',
            'X-Goog-Api-Key': mapsApiKey,
            'X-Goog-FieldMask': 'results.placeId,results.formattedAddress,results.location',
            'X-Goog-Maps-Solution-ID': GMP_ATTRIBUTION_HEADER,
          },
          signal: AbortSignal.timeout(4500),
        });

        if (r.status === 429) {
          return res.status(429).json({
            error: 'RESOURCE_EXHAUSTED',
            status: 'RESOURCE_EXHAUSTED',
            results: [],
          });
        }

        if (r.ok) {
          const data = (await r.json()) as {
            results?: Array<{
              placeId?: string;
              formattedAddress?: string;
              location?: { latitude?: number; longitude?: number };
            }>;
          };
          for (const item of (data.results ?? []).slice(0, 5)) {
            const lat = item.location?.latitude;
            const lng = item.location?.longitude;
            if (typeof lat === 'number' && typeof lng === 'number' && Number.isFinite(lat) && Number.isFinite(lng)) {
              results.push({
                id: item.placeId || `geo-${lat.toFixed(5)}-${lng.toFixed(5)}`,
                labelAr: item.formattedAddress || rawQuery,
                lat,
                lng,
                source: 'geocoding_v4',
              });
            }
          }
        } else {
          const errJson = (await r.json().catch(() => null)) as { error?: { status?: string } } | null;
          if (errJson?.error?.status === 'RESOURCE_EXHAUSTED') {
            return res.status(429).json({
              error: 'RESOURCE_EXHAUSTED',
              status: 'RESOURCE_EXHAUSTED',
              results: [],
            });
          }
        }
      } catch {
        // Fall through cleanly to local governorate catalog fallback
      }
    }

    if (results.length === 0) {
      const normalizedQ = rawQuery.toLowerCase();
      for (const gov of JORDAN_GOV_CENTROIDS) {
        if (
          gov.nameAr.includes(rawQuery) ||
          gov.id.toLowerCase().includes(normalizedQ)
        ) {
          results.push({
            id: `gov-${gov.id}`,
            labelAr: `محافظة ${gov.nameAr} — الأردن`,
            lat: gov.lat,
            lng: gov.lng,
            source: 'governorate_catalog',
          });
        }
      }
    }

    return res.json({ results });
  });

  // Solar & Geocoding Site Analysis Proxy
  app.post('/api/solar/analyze', async (req, res) => {
    const lat = Number(req.body?.lat);
    const lng = Number(req.body?.lng);

    if (
      !Number.isFinite(lat) ||
      !Number.isFinite(lng) ||
      lat < -90 ||
      lat > 90 ||
      lng < -180 ||
      lng > 180
    ) {
      return res.status(400).json({ error: 'إحداثيات غير صالحة للموقع.' });
    }

    const nearestGov = findNearestGovernorate(lat, lng);
    const astronomy = computeSolarGeometry(lat);
    const mapsApiKey = getMapsApiKey();

    let formattedAddress = `موقع محدد قرب ${nearestGov.nameAr}`;
    let municipalityAr: string | null = null;
    let plusCode: string | null = null;
    let buildingPolygon: Array<{ lat: number; lng: number }> = [];
    let buildingAreaM2: number | null = null;
    let solarCoverage: 'available' | 'unavailable' | 'no_key' = mapsApiKey
      ? 'unavailable'
      : 'no_key';
    let solarPotentialSummary: Record<string, unknown> | null = null;
    let quotaExceeded = false;

    const weatherPromise = fetchSiteWeatherSnapshot(
      lat,
      lng,
      nearestGov.winterDesignMinTempC,
      nearestGov.summerDesignMaxTempC
    );
    const annualClimatePromise = fetchSiteAnnualClimateAndDust(lat, lng);

    if (mapsApiKey) {
      const reverseUrl = new URL('https://geocode.googleapis.com/v4/geocode/location');
      reverseUrl.searchParams.append('location.latitude', lat.toFixed(6));
      reverseUrl.searchParams.append('location.longitude', lng.toFixed(6));
      reverseUrl.searchParams.append('languageCode', 'ar');
      reverseUrl.searchParams.append('regionCode', 'JO');

      const solarParams = new URLSearchParams({
        'location.latitude': lat.toFixed(5),
        'location.longitude': lng.toFixed(5),
        requiredQuality: 'BASE',
        key: mapsApiKey,
      });

      const [reverseRes, outlineRes, solarRes] = await Promise.allSettled([
        fetch(reverseUrl.toString(), {
          method: 'GET',
          headers: {
            'Content-Type': 'application/json',
            'X-Goog-Api-Key': mapsApiKey,
            'X-Goog-FieldMask':
              'results.placeId,results.formattedAddress,results.addressComponents,results.granularity,plusCode',
            'X-Goog-Maps-Solution-ID': GMP_ATTRIBUTION_HEADER,
          },
        }),
        fetch('https://geocode.googleapis.com/v4/geocode/destinations', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'X-Goog-Api-Key': mapsApiKey,
            'X-Goog-FieldMask':
              'destinations.primary.place,destinations.primary.structureType,destinations.primary.displayPolygon',
            'X-Goog-Maps-Solution-ID': GMP_ATTRIBUTION_HEADER,
          },
          body: JSON.stringify({
            locationQuery: {
              location: { latitude: lat, longitude: lng },
              placeFilter: {
                structureType: 'BUILDING',
                addressability: 'ANY',
              },
            },
          }),
        }),
        fetch(`https://solar.googleapis.com/v1/buildingInsights:findClosest?${solarParams.toString()}`, {
          method: 'GET',
          headers: {
            'X-Goog-Maps-Solution-ID': GMP_ATTRIBUTION_HEADER,
          },
        }),
      ]);

      if (reverseRes.status === 'fulfilled') {
        const r = reverseRes.value;
        if (r.status === 429) quotaExceeded = true;
        if (r.ok) {
          const data = (await r.json()) as {
            results?: Array<{
              formattedAddress?: string;
              addressComponents?: Array<{
                longText?: string;
                shortText?: string;
                types?: string[];
              }>;
            }>;
            plusCode?: { compoundCode?: string; globalCode?: string };
          };
          const first = data.results?.[0];
          if (first?.formattedAddress) {
            formattedAddress = first.formattedAddress;
          }
          if (Array.isArray(first?.addressComponents)) {
            const locComp =
              first.addressComponents.find((c) => c.types?.includes('locality')) ||
              first.addressComponents.find((c) =>
                c.types?.includes('administrative_area_level_2')
              ) ||
              first.addressComponents.find((c) => c.types?.includes('sublocality'));
            municipalityAr = locComp?.longText || null;
          }
          plusCode = data.plusCode?.compoundCode || data.plusCode?.globalCode || null;
        } else {
          const errJson = (await r.json().catch(() => null)) as { error?: { status?: string } } | null;
          if (errJson?.error?.status === 'RESOURCE_EXHAUSTED') quotaExceeded = true;
        }
      }

      if (outlineRes.status === 'fulfilled') {
        const r = outlineRes.value;
        if (r.status === 429) quotaExceeded = true;
        if (r.ok) {
          const data = (await r.json()) as {
            destinations?: Array<{
              primary?: {
                displayPolygon?: {
                  type?: string;
                  coordinates?: number[][][];
                };
              };
            }>;
          };
          const polyCoords = data.destinations?.[0]?.primary?.displayPolygon?.coordinates?.[0];
          if (Array.isArray(polyCoords) && polyCoords.length >= 3) {
            buildingPolygon = polyCoords.map(([pLng, pLat]) => ({
              lat: Number(pLat),
              lng: Number(pLng),
            }));
            const area = calculatePolygonAreaM2(polyCoords);
            if (area > 15 && area < 50000) {
              buildingAreaM2 = area;
            }
          }
        } else {
          const errJson = (await r.json().catch(() => null)) as { error?: { status?: string } } | null;
          if (errJson?.error?.status === 'RESOURCE_EXHAUSTED') quotaExceeded = true;
        }
      }

      if (solarRes.status === 'fulfilled') {
        const r = solarRes.value;
        if (r.status === 429) quotaExceeded = true;
        if (r.ok) {
          const data = (await r.json()) as {
            imageryQuality?: string;
            imageryDate?: { year?: number; month?: number; day?: number };
            solarPotential?: {
              maxArrayPanelsCount?: number;
              maxArrayAreaMeters2?: number;
              maxSunshineHoursPerYear?: number;
              carbonOffsetFactorKgPerMwh?: number;
              wholeRoofStats?: { areaMeters2?: number; groundAreaMeters2?: number };
              roofSegmentStats?: Array<{
                pitchDegrees?: number;
                azimuthDegrees?: number;
                stats?: { areaMeters2?: number; sunshineQuantiles?: number[] };
              }>;
            };
          };
          if (data.solarPotential) {
            solarCoverage = 'available';
            const segments = (data.solarPotential.roofSegmentStats ?? []).slice(0, 6).map((seg, idx) => ({
              index: idx + 1,
              pitchDegrees: Math.round((seg.pitchDegrees ?? 0) * 10) / 10,
              azimuthDegrees: Math.round((seg.azimuthDegrees ?? 180) * 10) / 10,
              areaMeters2: Math.round((seg.stats?.areaMeters2 ?? 0) * 10) / 10,
              medianSunshineHours: seg.stats?.sunshineQuantiles?.[5] ?? null,
            }));

            solarPotentialSummary = {
              imageryQuality: data.imageryQuality ?? 'BASE',
              imageryDate: data.imageryDate ?? null,
              maxArrayPanelsCount: data.solarPotential.maxArrayPanelsCount ?? null,
              maxArrayAreaMeters2: data.solarPotential.maxArrayAreaMeters2
                ? Math.round(data.solarPotential.maxArrayAreaMeters2)
                : null,
              maxSunshineHoursPerYear: data.solarPotential.maxSunshineHoursPerYear
                ? Math.round(data.solarPotential.maxSunshineHoursPerYear)
                : null,
              wholeRoofAreaM2: data.solarPotential.wholeRoofStats?.areaMeters2
                ? Math.round(data.solarPotential.wholeRoofStats.areaMeters2)
                : null,
              carbonOffsetFactorKgPerMwh: data.solarPotential.carbonOffsetFactorKgPerMwh ?? null,
              roofSegments: segments,
            };

            if (!buildingAreaM2 && data.solarPotential.wholeRoofStats?.groundAreaMeters2) {
              buildingAreaM2 = Math.round(data.solarPotential.wholeRoofStats.groundAreaMeters2);
            }
          }
        } else if (r.status !== 404) {
          const errJson = (await r.json().catch(() => null)) as { error?: { status?: string } } | null;
          if (errJson?.error?.status === 'RESOURCE_EXHAUSTED') quotaExceeded = true;
        }
      }
    }

    if (quotaExceeded) {
      return res.status(429).json({
        error: 'RESOURCE_EXHAUSTED',
        status: 'RESOURCE_EXHAUSTED',
      });
    }

    const [weather, annualClimate] = await Promise.all([weatherPromise, annualClimatePromise]);

    return res.json({
      lat,
      lng,
      formattedAddress,
      municipalityAr,
      plusCode,
      nearestGovernorate: nearestGov,
      astronomy,
      weather: {
        ...weather,
        winterDesignMinTempC: annualClimate.annualWinterMinTempC ?? weather.winterDesignMinTempC,
        summerDesignMaxTempC: annualClimate.annualSummerMaxTempC ?? weather.summerDesignMaxTempC,
        annualMeanTempC: annualClimate.annualMeanTempC,
        monthlyAmbientTempC: annualClimate.monthlyAmbientTempC,
        pm10UgM3: annualClimate.annualPm10UgM3,
        dustUgM3: annualClimate.annualDustUgM3,
        elevationM: annualClimate.elevationM,
      },
      annualClimate,
      buildingPolygon,
      buildingAreaM2,
      solarCoverage,
      solarPotential: solarPotentialSummary,
    });
  });

  app.get('/api/solar/weather', async (req, res) => {
    const lat = Number(req.query.lat);
    const lng = Number(req.query.lng);
    if (!Number.isFinite(lat) || !Number.isFinite(lng)) {
      return res.status(400).json({ error: 'إحداثيات غير صالحة.' });
    }
    const nearestGov = findNearestGovernorate(lat, lng);
    const weather = await fetchSiteWeatherSnapshot(
      lat,
      lng,
      nearestGov.winterDesignMinTempC,
      nearestGov.summerDesignMaxTempC
    );
    return res.json({
      lat,
      lng,
      governorate: nearestGov,
      weather,
    });
  });

  // Spatial CSF Climate & Dust Telemetry Proxy (Geocoding + Weather + Air Quality)
  app.post('/api/solar/climate-profile', async (req, res) => {
    const lat = Number(req.body?.lat);
    const lng = Number(req.body?.lng);

    if (
      !Number.isFinite(lat) ||
      !Number.isFinite(lng) ||
      lat < -90 ||
      lat > 90 ||
      lng < -180 ||
      lng > 180
    ) {
      return res.status(400).json({ error: 'إحداثيات غير صالحة للموقع.' });
    }

    const nearestGov = findNearestGovernorate(lat, lng);
    const mapsApiKey = getMapsApiKey();

    let formattedAddressAr = `قرب ${nearestGov.nameAr}`;
    let municipalityAr: string | null = null;
    let quotaExceeded = false;

    let googleWeather: {
      temperatureC: number;
      windSpeedKmh: number;
      humidityPct: number;
      cloudCoverPct: number;
      conditionAr: string;
    } | null = null;

    let airQuality: {
      uaqi: number | null;
      aqiCategoryAr: string | null;
      pm10UgM3: number | null;
      pm25UgM3: number | null;
    } = {
      uaqi: null,
      aqiCategoryAr: null,
      pm10UgM3: null,
      pm25UgM3: null,
    };

    const fallbackWeatherPromise = fetchSiteWeatherSnapshot(
      lat,
      lng,
      nearestGov.winterDesignMinTempC,
      nearestGov.summerDesignMaxTempC
    );
    const annualClimatePromise = fetchSiteAnnualClimateAndDust(lat, lng);

    if (mapsApiKey) {
      const reverseUrl = new URL('https://geocode.googleapis.com/v4/geocode/location');
      reverseUrl.searchParams.append('location.latitude', lat.toFixed(6));
      reverseUrl.searchParams.append('location.longitude', lng.toFixed(6));
      reverseUrl.searchParams.append('languageCode', 'ar');
      reverseUrl.searchParams.append('regionCode', 'JO');

      const weatherUrl = new URL('https://weather.googleapis.com/v1/currentConditions:lookup');
      weatherUrl.searchParams.append('key', mapsApiKey);
      weatherUrl.searchParams.append('location.latitude', lat.toFixed(5));
      weatherUrl.searchParams.append('location.longitude', lng.toFixed(5));
      weatherUrl.searchParams.append('unitsSystem', 'METRIC');

      const aqUrl = `https://airquality.googleapis.com/v1/currentConditions:lookup?key=${mapsApiKey}`;
      const aqHistoryUrl = `https://airquality.googleapis.com/v1/history:lookup?key=${mapsApiKey}`;

      const [reverseRes, weatherRes, aqRes, aqHistoryRes] = await Promise.allSettled([
        fetch(reverseUrl.toString(), {
          method: 'GET',
          headers: {
            'Content-Type': 'application/json',
            'X-Goog-Api-Key': mapsApiKey,
            'X-Goog-FieldMask': 'results.formattedAddress,results.addressComponents',
            'X-Goog-Maps-Solution-ID': GMP_ATTRIBUTION_HEADER,
          },
          signal: AbortSignal.timeout(3500),
        }),
        fetch(weatherUrl.toString(), {
          method: 'GET',
          headers: {
            'X-Goog-Maps-Solution-ID': GMP_ATTRIBUTION_HEADER,
          },
          signal: AbortSignal.timeout(3500),
        }),
        fetch(aqUrl, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'X-Goog-Maps-Solution-ID': GMP_ATTRIBUTION_HEADER,
          },
          body: JSON.stringify({
            universalAqi: true,
            location: { latitude: lat, longitude: lng },
            extraComputations: ['POLLUTANT_CONCENTRATION'],
            languageCode: 'ar',
          }),
          signal: AbortSignal.timeout(3500),
        }),
        fetch(aqHistoryUrl, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'X-Goog-Maps-Solution-ID': GMP_ATTRIBUTION_HEADER,
          },
          body: JSON.stringify({
            hours: 168,
            pageSize: 168,
            location: { latitude: lat, longitude: lng },
            extraComputations: ['POLLUTANT_CONCENTRATION'],
            languageCode: 'ar',
          }),
          signal: AbortSignal.timeout(3500),
        }),
      ]);

      if (reverseRes.status === 'fulfilled') {
        const r = reverseRes.value;
        if (r.status === 429) quotaExceeded = true;
        if (r.ok) {
          const data = (await r.json()) as {
            results?: Array<{
              formattedAddress?: string;
              addressComponents?: Array<{
                longText?: string;
                types?: string[];
              }>;
            }>;
          };
          const first = data.results?.[0];
          if (first?.formattedAddress) {
            formattedAddressAr = first.formattedAddress;
          }
          if (Array.isArray(first?.addressComponents)) {
            const locComp =
              first.addressComponents.find((c) => c.types?.includes('locality')) ||
              first.addressComponents.find((c) =>
                c.types?.includes('administrative_area_level_2')
              ) ||
              first.addressComponents.find((c) => c.types?.includes('sublocality'));
            municipalityAr = locComp?.longText || null;
          }
        } else {
          const errJson = (await r.json().catch(() => null)) as { error?: { status?: string } } | null;
          if (errJson?.error?.status === 'RESOURCE_EXHAUSTED') quotaExceeded = true;
        }
      }

      if (weatherRes.status === 'fulfilled') {
        const r = weatherRes.value;
        if (r.status === 429) quotaExceeded = true;
        if (r.ok) {
          const w = (await r.json()) as {
            temperature?: { degrees?: number };
            relativeHumidity?: number;
            cloudCover?: number;
            wind?: { speed?: { value?: number } };
            weatherCondition?: { description?: { text?: string } };
          };
          if (typeof w.temperature?.degrees === 'number' && Number.isFinite(w.temperature.degrees)) {
            googleWeather = {
              temperatureC: Math.round(w.temperature.degrees * 10) / 10,
              windSpeedKmh: Math.round(w.wind?.speed?.value ?? 12),
              humidityPct: Math.round(w.relativeHumidity ?? 40),
              cloudCoverPct: Math.round(w.cloudCover ?? 10),
              conditionAr: w.weatherCondition?.description?.text || 'طقس حي عبر Google Weather',
            };
          }
        } else if (r.status !== 404 && r.status !== 400) {
          const errJson = (await r.json().catch(() => null)) as { error?: { status?: string } } | null;
          if (errJson?.error?.status === 'RESOURCE_EXHAUSTED') quotaExceeded = true;
        }
      }

      if (aqRes.status === 'fulfilled') {
        const r = aqRes.value;
        if (r.status === 429) quotaExceeded = true;
        if (r.ok) {
          const aq = (await r.json()) as {
            indexes?: Array<{ code?: string; aqi?: number; category?: string }>;
            pollutants?: Array<{ code?: string; concentration?: { value?: number } }>;
          };
          const uaqiEntry = aq.indexes?.find((i) => i.code === 'uaqi') ?? aq.indexes?.[0];
          const pm10Entry = aq.pollutants?.find((p) => p.code === 'pm10');
          const pm25Entry = aq.pollutants?.find((p) => p.code === 'pm25');
          airQuality = {
            uaqi: typeof uaqiEntry?.aqi === 'number' ? Math.round(uaqiEntry.aqi) : null,
            aqiCategoryAr: uaqiEntry?.category ?? null,
            pm10UgM3:
              typeof pm10Entry?.concentration?.value === 'number'
                ? Math.round(pm10Entry.concentration.value * 10) / 10
                : null,
            pm25UgM3:
              typeof pm25Entry?.concentration?.value === 'number'
                ? Math.round(pm25Entry.concentration.value * 10) / 10
                : null,
          };
        } else if (r.status !== 404 && r.status !== 400) {
          const errJson = (await r.json().catch(() => null)) as { error?: { status?: string } } | null;
          if (errJson?.error?.status === 'RESOURCE_EXHAUSTED') quotaExceeded = true;
        }
      }

      if (aqHistoryRes.status === 'fulfilled' && aqHistoryRes.value.ok) {
        try {
          const hist = (await aqHistoryRes.value.json()) as {
            hoursInfo?: Array<{
              pollutants?: Array<{ code?: string; concentration?: { value?: number } }>;
            }>;
          };
          const pm10Samples: number[] = [];
          const pm25Samples: number[] = [];
          for (const h of hist.hoursInfo ?? []) {
            const p10 = h.pollutants?.find((p) => p.code === 'pm10')?.concentration?.value;
            const p25 = h.pollutants?.find((p) => p.code === 'pm25')?.concentration?.value;
            if (typeof p10 === 'number' && Number.isFinite(p10)) pm10Samples.push(p10);
            if (typeof p25 === 'number' && Number.isFinite(p25)) pm25Samples.push(p25);
          }
          if (pm10Samples.length >= 12 && airQuality.pm10UgM3 === null) {
            airQuality.pm10UgM3 = Number(
              (pm10Samples.reduce((a, b) => a + b, 0) / pm10Samples.length).toFixed(1)
            );
          }
          if (pm25Samples.length >= 12 && airQuality.pm25UgM3 === null) {
            airQuality.pm25UgM3 = Number(
              (pm25Samples.reduce((a, b) => a + b, 0) / pm25Samples.length).toFixed(1)
            );
          }
        } catch {
          // Optional rolling PM10 enrichment
        }
      }
    }

    if (quotaExceeded) {
      return res.status(429).json({
        error: 'RESOURCE_EXHAUSTED',
        status: 'RESOURCE_EXHAUSTED',
      });
    }

    const [fallbackWeather, annualClimate] = await Promise.all([
      fallbackWeatherPromise,
      annualClimatePromise,
    ]);

    const resolvedPm10 = airQuality.pm10UgM3 ?? annualClimate.annualPm10UgM3;
    const climateDataSource =
      annualClimate.dataSource === 'open_meteo_archive' &&
      (airQuality.pm10UgM3 !== null || airQuality.uaqi !== null)
        ? 'era5_google_aq'
        : annualClimate.dataSource;

    return res.json({
      lat,
      lng,
      nearestGovernorate: nearestGov,
      formattedAddressAr,
      municipalityAr,
      telemetry: {
        ambientTempC: googleWeather?.temperatureC ?? fallbackWeather.temperatureC,
        windSpeedKmh: googleWeather?.windSpeedKmh ?? fallbackWeather.windSpeedKmh,
        humidityPct: googleWeather?.humidityPct ?? fallbackWeather.humidityPct,
        cloudCoverPct: googleWeather?.cloudCoverPct ?? fallbackWeather.cloudCoverPct,
        conditionAr: googleWeather?.conditionAr ?? fallbackWeather.conditionAr,
        weatherSource: googleWeather ? 'google_weather' : fallbackWeather.source,
        annualMeanTempC: annualClimate.annualMeanTempC,
        annualSummerMaxTempC: annualClimate.annualSummerMaxTempC,
        annualWinterMinTempC: annualClimate.annualWinterMinTempC,
        monthlyAmbientTempC: annualClimate.monthlyAmbientTempC,
        elevationM: annualClimate.elevationM,
        pm10UgM3: resolvedPm10,
        pm25UgM3: airQuality.pm25UgM3,
        annualPm10UgM3: annualClimate.annualPm10UgM3 ?? resolvedPm10,
        annualDustUgM3: annualClimate.annualDustUgM3,
        uaqi: airQuality.uaqi,
        aqiCategoryAr: airQuality.aqiCategoryAr,
        climateDataSource,
        formattedAddressAr,
        municipalityAr,
      },
    });
  });

  // Gemini Grounded Solar Engineering Advisor Chatbot
  app.post('/api/chat', async (req, res) => {
    const ai = getGeminiClient();
    if (!ai) {
      return res.status(503).json({
        error: 'لم يتم تفعيل مفتاح Gemini API على الخادم بعد.',
      });
    }

    const rawMessages = req.body?.messages;
    const groundingMode: 'auto' | 'maps' | 'search' =
      req.body?.groundingMode === 'maps' || req.body?.groundingMode === 'search'
        ? req.body.groundingMode
        : 'auto';

    if (!Array.isArray(rawMessages) || rawMessages.length === 0) {
      return res.status(400).json({ error: 'الرسالة مطلوبة.' });
    }

    const sanitizedHistory = rawMessages
      .slice(-12)
      .filter(
        (m: unknown): m is { role: 'user' | 'model'; text: string } =>
          typeof m === 'object' &&
          m !== null &&
          ((m as { role?: string }).role === 'user' || (m as { role?: string }).role === 'model') &&
          typeof (m as { text?: string }).text === 'string' &&
          (m as { text: string }).text.trim().length > 0
      )
      .map((m) => ({
        role: m.role,
        parts: [{ text: m.text.trim().slice(0, 3000) }],
      }));

    if (sanitizedHistory.length === 0) {
      return res.status(400).json({ error: 'محتوى المحادثة غير صالح.' });
    }

    const lastUserMessage =
      [...sanitizedHistory].reverse().find((m) => m.role === 'user')?.parts[0]?.text ?? '';

    const siteContext = req.body?.siteContext ?? {};
    const siteLat = Number.isFinite(Number(siteContext?.lat)) ? Number(siteContext.lat) : 31.9539;
    const siteLng = Number.isFinite(Number(siteContext?.lng)) ? Number(siteContext.lng) : 35.9106;

    const mapsKeywords =
      /قريب|أقرب|شركة|شركات|تركيب|موقع|خريطة|عنوان|فرع|مكتب|منطقتي|عمان|إربد|الزرقاء|العقبة|معان|الكرك|البلقاء|مادبا|جرش|عجلون|المفرق|الطفيلة|أين|مسافة|توجيه|اتجاه/;
    const useMapsTool =
      groundingMode === 'maps' ||
      (groundingMode === 'auto' && mapsKeywords.test(lastUserMessage));

    const contextLines = [
      siteContext?.governorateNameAr ? `المحافظة المختارة: ${siteContext.governorateNameAr}` : null,
      siteContext?.utilityNameAr ? `شركة التوزيع: ${siteContext.utilityNameAr}` : null,
      siteContext?.addressAr ? `عنوان الموقع المحدد: ${siteContext.addressAr}` : null,
      Number.isFinite(Number(siteContext?.lat))
        ? `الإحداثيات: ${Number(siteContext.lat).toFixed(5)}, ${Number(siteContext.lng).toFixed(5)}`
        : null,
      siteContext?.systemSizeKwp ? `حجم النظام المحسوب حالياً: ${siteContext.systemSizeKwp} kWp` : null,
      siteContext?.systemArchitecture
        ? `نوع المنظومة: ${
            siteContext.systemArchitecture === 'off_grid'
              ? 'مستقل تماماً عن الشبكة (Off-Grid + بطاريات)'
              : siteContext.systemArchitecture === 'hybrid'
                ? 'هجين مع بطاريات ليثيوم'
                : 'متصل بالشبكة On-Grid'
          }`
        : null,
      siteContext?.billingScheme
        ? `نظام المحاسبة: ${siteContext.billingScheme === 'net_billing' ? 'صافي الفوترة (EMRC)' : 'صافي القياس (1:1)'}`
        : null,
      siteContext?.selfConsumptionRatioPct
        ? `نسبة الاستهلاك النهاري المباشر: ${siteContext.selfConsumptionRatioPct}%`
        : null,
      siteContext?.panelCount ? `عدد الألواح: ${siteContext.panelCount} لوح (${siteContext.panelWattage || 610}W)` : null,
      siteContext?.monthlyBillJod ? `الفاتورة الشهرية: ${siteContext.monthlyBillJod} دينار أردني` : null,
      siteContext?.paybackYears ? `فترة الاسترداد المقدرة: ${siteContext.paybackYears} سنة` : null,
      siteContext?.tiltDeg !== undefined ? `زاوية الميل: ${siteContext.tiltDeg}°` : null,
      siteContext?.azimuthDeg !== undefined ? `اتجاه السطح (Azimuth): ${siteContext.azimuthDeg}°` : null,
      siteContext?.shadingLossPct !== undefined ? `نسبة فاقد الظلال المقدرة: ${siteContext.shadingLossPct}%` : null,
    ]
      .filter(Boolean)
      .join(' | ');

    const systemInstruction = `أنت مستشار هندسي ومالي متخصص في أنظمة الطاقة الشمسية في المملكة الأردنية الهاشمية لمنصة "شمسنا الأردن" تحت إشراف هندسي أردني مختص.
أجب باللغة العربية الواضحة والاحترافية وبأسلوب عملي مباشر ومختصر يخدم المواطن أو المنشأة في الأردن.
اعتمد عند الإجابة على المعطيات الأردنية الفعلية:
- شركات التوزيع الثلاث: JEPCO (الوسط)، IDECO (الشمال)، EDCO (الجنوب) وتعليمات هيئة تنظيم قطاع الطاقة والمعادن (EMRC) حول صافي الفوترة وتحميل عاكس 5 kW (1 فاز) بنسبة DC/AC حتى 1.20 (لغاية 6 kWp) ومتطلبات الترقية لـ 3 فاز (3-Phase) لما فوق 6.0 kWp.
- جدوى الأنظمة الهجينة (Hybrid + LiFePO4 Batteries) في تعظيم الاستهلاك الذاتي النهاري وتخزين الفائض بدلاً من تصديره بسعر صافي الفوترة المنخفض.
- استخدم البيانات التالية عن دراسة المستخدم الحالية:
[${contextLines || 'لا توجد معطيات مخصصة بعد، افترض عمّان كمرجع'}]
ملاحظة: لا تخترع عناوين أو أسماء شركات من الذاكرة؛ اعتمد على نتائج أداة الخرائط أو البحث المفعّلة.`;

    const isQuotaError = (err: unknown): boolean => {
      const msg = err instanceof Error ? err.message : String(err ?? '');
      return msg.includes('429') || msg.includes('RESOURCE_EXHAUSTED');
    };

    const generateChatWithFallback = async () => {
      const chatConfig = {
        systemInstruction,
        tools: useMapsTool ? [{ googleMaps: {} }] : [{ googleSearch: {} }],
        ...(useMapsTool
          ? {
              toolConfig: {
                retrievalConfig: {
                  latLng: {
                    latitude: siteLat,
                    longitude: siteLng,
                  },
                },
              },
            }
          : {}),
      };

      const modelsToTry = ['gemini-4-hydrogen', 'gemini-3.1-flash-lite'];
      let lastErr: unknown;
      for (let i = 0; i < modelsToTry.length; i++) {
        try {
          return await ai.models.generateContent({
            model: modelsToTry[i],
            contents: sanitizedHistory,
            config: chatConfig,
          });
        } catch (err) {
          lastErr = err;
          if (!isQuotaError(err) || i === modelsToTry.length - 1) {
            throw err;
          }
          await new Promise((resolve) => setTimeout(resolve, 400));
        }
      }
      throw lastErr;
    };

    try {
      const response = await generateChatWithFallback();

      const replyText =
        response.text?.trim() || 'تعذّر صياغة رد واضح، يرجى إعادة صياغة سؤالك بشكل أدق.';

      const rawChunks = response.candidates?.[0]?.groundingMetadata?.groundingChunks ?? [];
      const groundingSources: Array<{
        type: 'maps' | 'web';
        title: string;
        uri: string;
        snippet?: string;
      }> = [];

      const seenUris = new Set<string>();
      for (const chunk of rawChunks as Array<{
        maps?: {
          uri?: string;
          title?: string;
          placeAnswerSources?: {
            reviewSnippets?: Array<{ content?: string }>;
          };
        };
        web?: { uri?: string; title?: string };
      }>) {
        if (chunk.maps?.uri) {
          const safeUri = sanitizeSafeUri(chunk.maps.uri);
          if (safeUri && !seenUris.has(safeUri)) {
            seenUris.add(safeUri);
            const snippet = chunk.maps.placeAnswerSources?.reviewSnippets?.[0]?.content;
            groundingSources.push({
              type: 'maps',
              title: chunk.maps.title || 'موقع على خرائط جوجل',
              uri: safeUri,
              snippet: snippet ? snippet.slice(0, 140) : undefined,
            });
          }
        } else if (chunk.web?.uri) {
          const safeUri = sanitizeSafeUri(chunk.web.uri);
          if (safeUri && !seenUris.has(safeUri)) {
            seenUris.add(safeUri);
            groundingSources.push({
              type: 'web',
              title: chunk.web.title || 'مصدر ويب موثوق',
              uri: safeUri,
            });
          }
        }
      }

      return res.json({
        reply: replyText,
        usedTool: useMapsTool ? 'maps' : 'search',
        groundingSources,
      });
    } catch (err: unknown) {
      if (isQuotaError(err)) {
        console.warn('Gemini /api/chat quota reached (429 RESOURCE_EXHAUSTED).');
        return res.status(429).json({
          error:
            'يشهد المستشار الهندسي ضغطاً مرتفعاً في الاستفسارات حالياً. يمكنك المحاولة مرة أخرى بعد قليل أو مراجعة الأرقام الهندسية المباشرة في الحاسبة.',
          code: 'RESOURCE_EXHAUSTED',
        });
      }
      console.error('Gemini /api/chat error:', err);
      const message = err instanceof Error ? err.message : 'حدث خطأ أثناء الاتصال بالمساعد الذكي.';
      return res.status(500).json({ error: message });
    }
  });

  type KnowledgeHubCategory =
    | 'global_tech'
    | 'local_guide'
    | 'efficiency_maintenance'
    | 'regulations_finance';

  // Daily Google AI Grounded Solar News (Jordan + Global Science Discoveries)
  interface SolarNewsItem {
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

  interface SolarNewsFeedPayload {
    dateAmman: string;
    dateLabelAr: string;
    updatedAtIso: string;
    nextManualRefreshAtIso: string;
    modelUsed: string;
    dailyBriefAr: string;
    items: SolarNewsItem[];
    groundingSources: Array<{ title: string; uri: string }>;
    isFallbackArchive?: boolean;
    statusNoticeAr?: string;
  }

  const NEWS_CACHE_FILE = '/tmp/shamsna-daily-solar-news.json';
  const MANUAL_REFRESH_COOLDOWN_MS = 60_000;
  const QUOTA_BACKOFF_MS = 10 * 60_000;
  let dailyNewsCache: SolarNewsFeedPayload | null = null;
  let lastStaleCache: SolarNewsFeedPayload | null = null;
  let lastManualRefreshMs = 0;
  let quotaCooldownUntilMs = 0;
  let inFlightNewsFetch: Promise<SolarNewsFeedPayload> | null = null;

  const isGeminiQuotaError = (err: unknown): boolean => {
    const msg = err instanceof Error ? err.message : String(err ?? '');
    return msg.includes('429') || msg.includes('RESOURCE_EXHAUSTED');
  };

  const getAmmanDateKey = (date = new Date()): string =>
    new Intl.DateTimeFormat('en-CA', {
      timeZone: 'Asia/Amman',
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
    }).format(date);

  const getAmmanDateLabelAr = (date = new Date()): string =>
    new Intl.DateTimeFormat('ar-JO', {
      timeZone: 'Asia/Amman',
      weekday: 'long',
      year: 'numeric',
      month: 'long',
      day: 'numeric',
    }).format(date);

  const buildReferenceSolarArchive = (): SolarNewsFeedPayload => {
    const now = new Date();
    const dateAmman = getAmmanDateKey(now);
    const dateLabelAr = getAmmanDateLabelAr(now);

    if (lastStaleCache && Array.isArray(lastStaleCache.items) && lastStaleCache.items.length > 0) {
      return {
        ...lastStaleCache,
        dateLabelAr,
        nextManualRefreshAtIso: new Date(now.getTime() + MANUAL_REFRESH_COOLDOWN_MS).toISOString(),
        isFallbackArchive: true,
      };
    }

    const items: SolarNewsItem[] = [
      {
        id: 'ref-jordan-emrc-net-billing',
        category: 'jordan',
        hubCategory: 'regulations_finance',
        subLabelAr: 'تشريعات وإجراءات الأردن · EMRC',
        titleAr: 'تحديثات هيئة تنظيم الطاقة (EMRC) وشركات التوزيع لأنظمة الحماية و"صافي الفوترة"',
        summaryAr:
          'تعميم مشترك بين EMRC وشركات التوزيع (JEPCO وIDECO وEDCO) يشدد على إلزامية اختبار فصل الجزيرة (Anti-Islanding) وتركيب مانعات صواعق Type 2 (DC/AC) وتسريع تركيب العدادات الذكية ثنائية الاتجاه.',
        engineeringImpactAr:
          'تأكد قبل التوقيع من وجود بند تأمين موافقة الربط، ومانعات الصواعق Type 2، وتصميم السعة بدقة لأن فائض صافي الفوترة يُسوّى سنوياً ولا يُرحّل نقدياً.',
        publishedDate: dateAmman,
        keyMetric: 'Type 2 SPD + Anti-Islanding',
        sourceTitle: 'هيئة تنظيم قطاع الطاقة والمعادن (EMRC)',
        sourceUrl: 'https://emrc.gov.jo',
      },
      {
        id: 'ref-jordan-agrivoltaics-valley',
        category: 'jordan',
        hubCategory: 'local_guide',
        subLabelAr: 'مشاريع محلية · غور الأردن',
        titleAr: 'توسع مشاريع "الزراعة الشمسية" (Agrivoltaics) في غور الأردن بدعم التمويل الأخضر',
        summaryAr:
          'تتجه مزارع غور الأردن لتركيب ألواح مرتفعة (3–4 أمتار) بتباعد مدروس فوق المحاصيل لتمرير الضوء المشتت، ما يخفض تبخر مياه التربة بنحو 30% ويحمي المزروعات.',
        engineeringImpactAr:
          'يوفر التبريد النباتي أسفل الألواح زيادة في كفاءة التوليد بين 2% و4%، ويتطلب دراسة هندسية متكاملة لارتفاع الهياكل وزاوية الميل ونوع المحصول.',
        publishedDate: dateAmman,
        keyMetric: '-30% تبخر مياه',
        sourceTitle: 'وزارة الطاقة والثروة المعدنية الأردنية (MEMR)',
        sourceUrl: 'https://www.memr.gov.jo',
      },
      {
        id: 'ref-jordan-market-hybrid-lfp',
        category: 'jordan',
        hubCategory: 'regulations_finance',
        subLabelAr: 'اقتصاديات السوق · الأردن',
        titleAr: 'استقرار أسعار ألواح Tier-1 N-Type وتنامي الطلب السكني على التخزين الهجين (LFP)',
        summaryAr:
          'تقترب أسعار ألواح N-Type TOPCon في السوق الأردني من أسعار PERC، بالتزامن مع إقبال المنازل على أنظمة هجينة مزودة ببطاريات ليثيوم LFP بسعات 5–10 kWh.',
        engineeringImpactAr:
          'تُوصي شمسنا الأردن بإخضاع أي عرض سعر سكني يقل عن 0.60 JOD/Wp لمراجعة هندسية دقيقة للتحقق من عدم حذف قواطع الحماية أو إضعاف الهياكل.',
        publishedDate: dateAmman,
        keyMetric: '≥ 0.60 JOD/Wp',
        sourceTitle: 'شركة الكهرباء الأردنية (JEPCO)',
        sourceUrl: 'https://www.jepco.com.jo',
      },
      {
        id: 'ref-jordan-south-irradiation',
        category: 'jordan',
        hubCategory: 'efficiency_maintenance',
        subLabelAr: 'كفاءة وصيانة · محافظات الأردن',
        titleAr: 'تفوق الإشعاع الشمسي في معان والعقبة وحاجة الأنظمة للتنظيف المنتظم وهياكل SS316',
        summaryAr:
          'تسجل محافظتا معان والعقبة أعلى معدلات ساعات ذروة شمسية في المملكة بين 6.0 و6.1 ساعة يومياً، ما يرفع الإنتاجية السنوية لكل كيلوواط مركب مقارنة بالوسط والشمال.',
        engineeringImpactAr:
          'في العقبة والمناطق عالية الحرارة والرطوبة، يُوصى بهياكل ألمنيوم مؤكسد وبراغي ستانلس ستيل SS316 مع تنظيف الصباح الباكر بالماء منزوع المعادن لتلافي فقدان 5%–8% بسبب الغبار.',
        publishedDate: dateAmman,
        keyMetric: '6.1 PSH/يوم',
        sourceTitle: 'شركة توزيع الكهرباء (EDCO)',
        sourceUrl: 'https://www.edco.jo',
      },
      {
        id: 'ref-science-perovskite-tandem',
        category: 'global_science',
        hubCategory: 'global_tech',
        subLabelAr: 'ابتكارات وتقنيات عالمية · PV Magazine / NREL',
        titleAr: 'كسر حاجز 28% للخلايا الهجينة (Tandem Perovskite-Silicon) وأثره على الأسطح الأردنية',
        summaryAr:
          'حققت معامل أبحاث ومصنّعو الفئة الأولى (Tier-1) كفاءة تتجاوز 28% عبر دمج السيليكون البلوري مع البيروفسكايت وبمعامل حرارة منخفض أقل من ‎-0.25%/°C.',
        engineeringImpactAr:
          'تبقى ألواح N-Type TOPCon الخيار الأكثر توازناً اليوم في الأردن، فيما ستمنح خلايا Tandem مستقبلاً (2027–2028) 15%–20% طاقة إضافية للأسطح الضيقة في عمّان وإربد وأداءً أقوى في العقبة.',
        publishedDate: dateAmman,
        keyMetric: '> 28% كفاءة',
        sourceTitle: 'PV Magazine / NREL Research',
        sourceUrl: 'https://www.nrel.gov/pv/cell-efficiency.html',
      },
      {
        id: 'ref-science-ntype-topcon-hjt',
        category: 'global_science',
        hubCategory: 'local_guide',
        subLabelAr: 'تقنيات الألواح · N-Type TOPCon',
        titleAr: 'هيمنة خلايا N-Type TOPCon وHJT عالمياً بانخفاض الفقد الحراري في الصيف',
        summaryAr:
          'حلّت تقنيات N-Type محل خلايا Mono-PERC التقليدية عالمياً بفضل معامل حرارة محسّن يقارب ‎-0.29%/°C إلى -0.30%/°C وانعدام ظاهرة التدهور الضوئي الأولي LID.',
        engineeringImpactAr:
          'في صيف الأردن الحار خلال تموز وآب (عمّان والعقبة)، تقلل ألواح N-Type TOPCon خسائر الحرارة الصيفية وتمنح عمراً أطول بمعدل تدهور 0.40% سنوياً فقط.',
        publishedDate: dateAmman,
        keyMetric: '-0.30%/°C',
        sourceTitle: 'IEA PVPS Solar Tech Report',
        sourceUrl: 'https://iea-pvps.org',
      },
      {
        id: 'ref-science-lfp-sodium-storage',
        category: 'global_science',
        hubCategory: 'global_tech',
        subLabelAr: 'تقنيات عالمية · CleanTechnica / IRENA',
        titleAr: 'انخفاض تكلفة بطاريات LFP وتطور أنظمة العواكس الهجينة الذكية عالمياً',
        summaryAr:
          'تشير تحليلات CleanTechnica والوكالة الدولية للطاقة المتجددة (IRENA) إلى استمرار تراجع تكلفة تخزين LiFePO4 بأكثر من 6000 دورة مع دعم العواكس الهجينة لإدارة الأحمال وقت الانقطاع.',
        engineeringImpactAr:
          'يفتح ذلك الباب أمام أصحاب المنازل في الأردن لاختيار عواكس Hybrid جاهزة للبطارية مستقبلاً، لتخزين فائض النهار واستهلاكه ليلاً بدل بيعه بسعر التصدير.',
        publishedDate: dateAmman,
        keyMetric: '6000+ دورة',
        sourceTitle: 'CleanTechnica / IRENA',
        sourceUrl: 'https://www.irena.org/Energy-Transition/Technology/Solar-energy',
      },
      {
        id: 'ref-science-agrivoltaics-research',
        category: 'global_science',
        hubCategory: 'efficiency_maintenance',
        subLabelAr: 'كفاءة وصيانة · Fraunhofer ISE',
        titleAr: 'توسع أبحاث التبريد الطبيعي للألواح والزراعة الشمسية في البيئات الحارة',
        summaryAr:
          'تثبت دراسات معهد فراونهوفر لأنظمة الطاقة الشمسية (Fraunhofer ISE) أن رفع الألواح وتنشيط التهوية الخلفية يخفض حرارة الخلايا بشكل ملموس ويرفع معامل الأداء (PR) في الصيف.',
        engineeringImpactAr:
          'على الأسطح الخرسانية في الزرقاء والمفرق والأغوار، يرفع تأمين تهوية سفلية حرة للهياكل من إنتاجية الألواح الصيفية ويقلل احتمالية البقع الساخنة.',
        publishedDate: dateAmman,
        keyMetric: 'خفض حرارة -6°C',
        sourceTitle: 'معهد فراونهوفر للطاقة الشمسية (Fraunhofer ISE)',
        sourceUrl: 'https://www.ise.fraunhofer.de/en.html',
      },
    ];

    return {
      dateAmman,
      dateLabelAr,
      updatedAtIso: now.toISOString(),
      nextManualRefreshAtIso: new Date(now.getTime() + MANUAL_REFRESH_COOLDOWN_MS).toISOString(),
      modelUsed: 'reference-archive',
      dailyBriefAr:
        'موجز مرجعي لأبرز معايير الطاقة المتجددة وصافي الفوترة في الأردن وأهم الاتجاهات العلمية العالمية في تقنيات الخلايا الشمسية والتخزين.',
      items,
      groundingSources: [
        { title: 'هيئة تنظيم قطاع الطاقة والمعادن (EMRC)', uri: 'https://emrc.gov.jo' },
        { title: 'وزارة الطاقة والثروة المعدنية (MEMR)', uri: 'https://www.memr.gov.jo' },
        { title: 'NREL Solar Cell Efficiency Chart', uri: 'https://www.nrel.gov/pv/cell-efficiency.html' },
        { title: 'IEA PVPS Solar Research', uri: 'https://iea-pvps.org' },
      ],
      isFallbackArchive: true,
    };
  };

  // Hydrate disk cache on startup (matching today for live cache, or preserving as stale backup)
  try {
    if (fs.existsSync(NEWS_CACHE_FILE)) {
      const raw = fs.readFileSync(NEWS_CACHE_FILE, 'utf-8');
      const parsed = JSON.parse(raw) as SolarNewsFeedPayload;
      if (parsed && Array.isArray(parsed.items) && parsed.items.length > 0) {
        lastStaleCache = parsed;
        if (parsed.dateAmman === getAmmanDateKey()) {
          dailyNewsCache = parsed;
        }
      }
    }
  } catch {
    // Ignore disk cache read errors cleanly
  }

  const extractJsonBlock = (rawText: string): string => {
    const trimmed = rawText.trim();
    const fencedMatch = trimmed.match(/```(?:json)?\s*([\s\S]*?)```/i);
    if (fencedMatch?.[1]) {
      return fencedMatch[1].trim();
    }
    const firstBrace = trimmed.indexOf('{');
    const lastBrace = trimmed.lastIndexOf('}');
    if (firstBrace !== -1 && lastBrace > firstBrace) {
      return trimmed.slice(firstBrace, lastBrace + 1);
    }
    return trimmed;
  };

  async function fetchDailySolarNewsFromGemini(): Promise<SolarNewsFeedPayload> {
    const ai = getGeminiClient();
    if (!ai) {
      throw new Error('GEMINI_NOT_CONFIGURED');
    }

    const now = new Date();
    const dateAmman = getAmmanDateKey(now);
    const dateLabelAr = getAmmanDateLabelAr(now);

    const prompt = `تاريخ اليوم بتوقيت عمّان، الأردن: ${dateAmman} (${dateLabelAr}).
استخدم أداة البحث Google Search للبحث عن أحدث الأخبار والتقارير الحقيقية المنشورة حديثاً من مصادر موثوقة (مثل PV Magazine، CleanTechnica، NREL، IEA PVPS، EMRC، MEMR) في مجالين:
1) أخبار الطاقة المتجددة والطاقة الشمسية وتخزين الطاقة وتشريعات هيئة تنظيم قطاع الطاقة والمعادن (EMRC) ووزارة الطاقة (MEMR) وشركات الكهرباء (JEPCO / IDECO / EDCO) في الأردن (4 أخبار متنوعة ومؤكدة).
2) أحدث الابتكارات والتقنيات والأبحاث العالمية في أنظمة الطاقة الشمسية PV والعواكس الهجينة والبطاريات (4 أخبار/ابتكارات مؤكدة).

أعد الإجابة بصيغة JSON صالحة فقط بدون أي نص تمهيدي وفق البنية التالية:
{
  "dailyBriefAr": "ملخص تنفيذي من جملتين باللغة العربية يوجز أبرز مستجدات الطاقة الشمسية في الأردن والعالم اليوم.",
  "items": [
    {
      "id": "unique-slug",
      "category": "jordan",
      "hubCategory": "global_tech | local_guide | efficiency_maintenance | regulations_finance",
      "subLabelAr": "التصنيف · المصدر أو المنطقة",
      "titleAr": "عنوان الخبر بالعربية الواضحة",
      "summaryAr": "صياغة وتلخيص تحريري في 3-4 أسطر عربية واضحة تشرح الخبر بأسلوب أصيل غير منسوخ مع ذكر الأرقام والوقائع الحقيقية.",
      "engineeringImpactAr": "رؤية شمسنا الأردن (ماذا يعني هذا لنا في الأردن؟): فقرة عملية توضح الأثر المباشر لصاحب المنزل أو المهندس في عمّان وإربد والزرقاء والعقبة.",
      "publishedDate": "YYYY-MM-DD",
      "keyMetric": "رقم رئيسي موجز أو null مثل: 24% كفاءة أو 100 ميجاواط",
      "sourceTitle": "اسم المصدر أو الجهة الناشرة",
      "sourceUrl": "https://..."
    }
  ]
}

قواعد صارمة:
- استخدم فقط قيماً موثقة وجدتها فعلياً في نتائج البحث، ولا تخترع أي أرقام أو روابط وهمية.
- اجعل حقل category إما "jordan" (4 عناصر) أو "global_science" (4 عناصر).
- اجعل حقل hubCategory واحداً من: "global_tech" أو "local_guide" أو "efficiency_maintenance" أو "regulations_finance".
- إذا لم يتوفر رابط مباشر دقيق لأحد العناصر، ضع null في sourceUrl وسيتم ربطه بمصادر البحث الموثقة.`;

    const candidateModels = ['gemini-4-hydrogen', 'gemini-3.1-flash-lite'];
    let response: Awaited<ReturnType<typeof ai.models.generateContent>> | null = null;
    let modelUsed = candidateModels[0];
    let lastError: unknown = null;

    for (let i = 0; i < candidateModels.length; i++) {
      const candidateModel = candidateModels[i];
      try {
        response = await ai.models.generateContent({
          model: candidateModel,
          contents: prompt,
          config: {
            tools: [{ googleSearch: {} }],
          },
        });
        modelUsed = candidateModel;
        break;
      } catch (err) {
        lastError = err;
        if (!isGeminiQuotaError(err) || i === candidateModels.length - 1) {
          throw err;
        }
        await new Promise((resolve) => setTimeout(resolve, 450));
      }
    }

    if (!response) {
      throw lastError ?? new Error('EMPTY_GEMINI_RESPONSE');
    }

    const rawText = response.text?.trim();
    if (!rawText) {
      throw new Error('EMPTY_GEMINI_RESPONSE');
    }

    const jsonText = extractJsonBlock(rawText);
    const parsed = JSON.parse(jsonText) as {
      dailyBriefAr?: string;
      items?: Array<{
        id?: string;
        category?: string;
        hubCategory?: string;
        subLabelAr?: string;
        titleAr?: string;
        summaryAr?: string;
        engineeringImpactAr?: string;
        publishedDate?: string;
        keyMetric?: string | null;
        sourceTitle?: string;
        sourceUrl?: string | null;
      }>;
    };

    const rawChunks = response.candidates?.[0]?.groundingMetadata?.groundingChunks ?? [];
    const groundingSources: Array<{ title: string; uri: string }> = [];
    const seenUris = new Set<string>();
    for (const chunk of rawChunks as Array<{ web?: { uri?: string; title?: string } }>) {
      if (chunk.web?.uri) {
        const safeUri = sanitizeSafeUri(chunk.web.uri);
        if (safeUri && !seenUris.has(safeUri)) {
          seenUris.add(safeUri);
          groundingSources.push({
            title: (chunk.web.title || 'مصدر ويب موثق').trim(),
            uri: safeUri,
          });
        }
      }
    }

    const validHubCats = new Set<KnowledgeHubCategory>([
      'global_tech',
      'local_guide',
      'efficiency_maintenance',
      'regulations_finance',
    ]);
    const rawItems = Array.isArray(parsed.items) ? parsed.items : [];
    const normalizedItems: SolarNewsItem[] = rawItems
      .filter((item) => item && typeof item.titleAr === 'string' && item.titleAr.trim().length > 0)
      .slice(0, 10)
      .map((item, idx) => {
        const cat: 'jordan' | 'global_science' =
          item.category === 'jordan' ? 'jordan' : 'global_science';
        const rawHubCat = typeof item.hubCategory === 'string' ? item.hubCategory.trim() : '';
        const hubCategory: KnowledgeHubCategory | undefined = validHubCats.has(
          rawHubCat as KnowledgeHubCategory
        )
          ? (rawHubCat as KnowledgeHubCategory)
          : cat === 'global_science'
            ? 'global_tech'
            : 'local_guide';
        const safeItemUri = sanitizeSafeUri(item.sourceUrl ?? null);
        const fallbackGroundingUri = groundingSources[idx]?.uri ?? groundingSources[0]?.uri ?? null;
        return {
          id:
            typeof item.id === 'string' && item.id.trim()
              ? item.id.trim().slice(0, 80)
              : `solar-news-${dateAmman}-${idx + 1}`,
          category: cat,
          hubCategory,
          subLabelAr:
            typeof item.subLabelAr === 'string' && item.subLabelAr.trim()
              ? item.subLabelAr.trim()
              : cat === 'jordan'
                ? 'الأردن · الطاقة المتجددة'
                : 'علوم الطاقة الشمسية عالمياً',
          titleAr: item.titleAr!.trim(),
          summaryAr:
            typeof item.summaryAr === 'string' ? item.summaryAr.trim() : '',
          engineeringImpactAr:
            typeof item.engineeringImpactAr === 'string' ? item.engineeringImpactAr.trim() : '',
          publishedDate:
            typeof item.publishedDate === 'string' && item.publishedDate.trim()
              ? item.publishedDate.trim()
              : dateAmman,
          keyMetric:
            typeof item.keyMetric === 'string' &&
            item.keyMetric.trim() &&
            item.keyMetric.trim().toLowerCase() !== 'null'
              ? item.keyMetric.trim()
              : null,
          sourceTitle:
            typeof item.sourceTitle === 'string' && item.sourceTitle.trim()
              ? item.sourceTitle.trim()
              : groundingSources[idx]?.title || 'Google Search Grounding',
          sourceUrl: safeItemUri ?? fallbackGroundingUri,
        };
      });

    if (normalizedItems.length === 0) {
      throw new Error('NO_NEWS_ITEMS_PARSED');
    }

    const updatedAtIso = now.toISOString();
    const payload: SolarNewsFeedPayload = {
      dateAmman,
      dateLabelAr,
      updatedAtIso,
      nextManualRefreshAtIso: new Date(now.getTime() + MANUAL_REFRESH_COOLDOWN_MS).toISOString(),
      modelUsed,
      dailyBriefAr:
        typeof parsed.dailyBriefAr === 'string' && parsed.dailyBriefAr.trim()
          ? parsed.dailyBriefAr.trim()
          : 'رصد يومي لأحدث مستجدات الطاقة المتجددة في الأردن وأبرز الابتكارات العلمية العالمية في الخلايا والتخزين الشمسي.',
      items: normalizedItems,
      groundingSources,
      isFallbackArchive: false,
    };

    quotaCooldownUntilMs = 0;
    dailyNewsCache = payload;
    lastStaleCache = payload;
    try {
      fs.writeFileSync(NEWS_CACHE_FILE, JSON.stringify(payload), 'utf-8');
    } catch {
      // Ignore write failures in read-only filesystems
    }

    return payload;
  }

  async function getOrRefreshDailySolarNews(forceRefresh = false): Promise<SolarNewsFeedPayload> {
    const todayAmman = getAmmanDateKey();
    const cacheIsFreshForToday = dailyNewsCache !== null && dailyNewsCache.dateAmman === todayAmman;

    if (cacheIsFreshForToday && !forceRefresh && dailyNewsCache) {
      return dailyNewsCache;
    }

    if (forceRefresh && cacheIsFreshForToday && dailyNewsCache) {
      const elapsed = Date.now() - lastManualRefreshMs;
      if (elapsed < MANUAL_REFRESH_COOLDOWN_MS) {
        return {
          ...dailyNewsCache,
          nextManualRefreshAtIso: new Date(lastManualRefreshMs + MANUAL_REFRESH_COOLDOWN_MS).toISOString(),
        };
      }
    }

    if (!forceRefresh && Date.now() < quotaCooldownUntilMs) {
      return buildReferenceSolarArchive();
    }

    if (!inFlightNewsFetch) {
      if (forceRefresh) {
        lastManualRefreshMs = Date.now();
      }
      inFlightNewsFetch = fetchDailySolarNewsFromGemini()
        .catch((err) => {
          if (isGeminiQuotaError(err)) {
            quotaCooldownUntilMs = Date.now() + QUOTA_BACKOFF_MS;
          }
          throw err;
        })
        .finally(() => {
          inFlightNewsFetch = null;
        });
    }

    return inFlightNewsFetch;
  }

  // Jordanian Electricity Bill Image OCR & kWh Extraction via Gemini Vision
  app.post('/api/bill/extract', async (req, res) => {
    const imageBase64 = String(req.body?.imageBase64 ?? '');
    const mimeType = String(req.body?.mimeType ?? '');

    if (!imageBase64 || !mimeType) {
      return res.status(400).json({ error: 'يرجى إرفاق صورة فاتورة الكهرباء أولاً.' });
    }

    const imgCheck = validateReceiptImageBuffer(imageBase64, mimeType);
    if (!imgCheck.ok) {
      return res.status(400).json({ error: imgCheck.error });
    }

    const ai = getGeminiClient();
    if (!ai) {
      return res.status(503).json({
        error: 'خدمة قراءة الفواتير الذكية غير مفعلة حالياً لعدم توفر مفتاح الخدمة على الخادم. يرجى إدخال كمية الاستهلاك (kWh) يدوياً.',
      });
    }

    const cleanBase64 = imageBase64.replace(/^data:image\/[a-zA-Z0-9+.-]+;base64,/, '');

    try {
      const response = await ai.models.generateContent({
        model: 'gemini-4-hydrogen',
        contents: {
          parts: [
            {
              inlineData: {
                mimeType,
                data: cleanBase64,
              },
            },
            {
              text:
                'أنت مهندس طاقة شمسية خبير بفواتير الكهرباء الأردنية (JEPCO، IDECO، EDCO). ' +
                'استخرج بدقة من صورة الفاتورة: كمية الاستهلاك الشهري بالكيلوواط ساعة (monthlyKwh) من خانة الاستهلاك/الكمية (وليس رقم العداد التراكمي)، ' +
                'إجمالي قيمة الفاتورة بالدينار (billJod)، ' +
                'مجموع الرسوم الإضافية غير الكهربائية إن وُجدت مثل النفايات وفلس الريف والتلفزيون والإنارة (auxiliaryFeesJod)، ' +
                'رقم الاشتراك أو المرجع المالي للفاتورة إن ظهر (subscriptionNumber)، ' +
                'نوع التعرفة (منزلي مدعوم residential_subsidized، منزلي غير مدعوم residential_unsubsidized، تجاري commercial، صناعي industrial، أو unknown)، ' +
                'نوع العداد إن أمكن تمييزه من الفاتورة أو القدرة/الاشتراك (1_phase أو 3_phase أو unknown)، ' +
                'وشركة التوزيع (JEPCO / IDECO / EDCO / unknown). ' +
                'إذا لم تكن الفاتورة واضحة أرجع 0 للقيم غير المقروءة مع confidence=low وملاحظة عربية واضحة.',
            },
          ],
        },
        config: {
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              monthlyKwh: {
                type: Type.NUMBER,
                description: 'Monthly electricity consumption in kWh (0 if unreadable).',
              },
              billJod: {
                type: Type.NUMBER,
                description: 'Total bill payable amount in JOD (0 if unreadable).',
              },
              auxiliaryFeesJod: {
                type: Type.NUMBER,
                description: 'Sum of non-energy municipal/waste/TV/rural fees in JOD (0 if absent).',
              },
              subscriptionNumber: {
                type: Type.STRING,
                description: 'Utility subscription/account number if visible, else empty string.',
              },
              tariffSectorGuess: {
                type: Type.STRING,
                description:
                  'One of: residential_subsidized, residential_unsubsidized, commercial, industrial, unknown',
              },
              meterPhaseGuess: {
                type: Type.STRING,
                description: 'One of: 1_phase, 3_phase, unknown',
              },
              utilityIdGuess: {
                type: Type.STRING,
                description: 'One of: JEPCO, IDECO, EDCO, unknown',
              },
              billingMonthAr: {
                type: Type.STRING,
                description: 'Billing month/period in Arabic if visible, else empty string.',
              },
              confidence: {
                type: Type.STRING,
                description: 'One of: high, medium, low',
              },
              notesAr: {
                type: Type.STRING,
                description: 'Short Arabic engineering note explaining what was read from the bill.',
              },
            },
            required: [
              'monthlyKwh',
              'billJod',
              'auxiliaryFeesJod',
              'subscriptionNumber',
              'tariffSectorGuess',
              'meterPhaseGuess',
              'utilityIdGuess',
              'billingMonthAr',
              'confidence',
              'notesAr',
            ],
          },
        },
      });

      const rawText = (response.text ?? '{}').trim();
      const parsed = JSON.parse(rawText) as {
        monthlyKwh?: number;
        billJod?: number;
        auxiliaryFeesJod?: number;
        subscriptionNumber?: string;
        tariffSectorGuess?: string;
        meterPhaseGuess?: string;
        utilityIdGuess?: string;
        billingMonthAr?: string;
        confidence?: string;
        notesAr?: string;
      };

      const monthlyKwh =
        typeof parsed.monthlyKwh === 'number' && Number.isFinite(parsed.monthlyKwh) && parsed.monthlyKwh > 0
          ? Math.round(parsed.monthlyKwh)
          : null;
      const billJod =
        typeof parsed.billJod === 'number' && Number.isFinite(parsed.billJod) && parsed.billJod > 0
          ? Number(parsed.billJod.toFixed(2))
          : null;
      const auxiliaryFeesJod =
        typeof parsed.auxiliaryFeesJod === 'number' &&
        Number.isFinite(parsed.auxiliaryFeesJod) &&
        parsed.auxiliaryFeesJod >= 0
          ? Number(parsed.auxiliaryFeesJod.toFixed(2))
          : 0;

      const allowedSectors = new Set([
        'residential_subsidized',
        'residential_unsubsidized',
        'commercial',
        'industrial',
      ]);
      const allowedUtilities = new Set(['JEPCO', 'IDECO', 'EDCO']);
      const subscriptionNumber = String(parsed.subscriptionNumber ?? '')
        .replace(/[^0-9A-Za-z/-]/g, '')
        .slice(0, 32);
      const meterPhaseGuess =
        parsed.meterPhaseGuess === '1_phase' || parsed.meterPhaseGuess === '3_phase'
          ? parsed.meterPhaseGuess
          : 'unknown';

      return res.json({
        ok: true,
        monthlyKwh,
        billJod,
        auxiliaryFeesJod,
        subscriptionNumber: subscriptionNumber || null,
        tariffSectorGuess: allowedSectors.has(String(parsed.tariffSectorGuess))
          ? parsed.tariffSectorGuess
          : 'unknown',
        meterPhaseGuess,
        utilityIdGuess: allowedUtilities.has(String(parsed.utilityIdGuess))
          ? parsed.utilityIdGuess
          : 'unknown',
        billingMonthAr: String(parsed.billingMonthAr ?? '').slice(0, 60),
        confidence:
          parsed.confidence === 'high' || parsed.confidence === 'medium' ? parsed.confidence : 'low',
        notesAr:
          String(parsed.notesAr ?? '').trim().slice(0, 260) ||
          'تمت قراءة بيانات الفاتورة؛ يرجى مطابقة رقم الاستهلاك (kWh) بصرياً قبل الاعتماد.',
      });
    } catch (err: unknown) {
      if (isGeminiQuotaError(err)) {
        return res.status(429).json({
          error: 'تم استهلاك الحد المؤقت لخدمة قراءة الفواتير. يرجى إدخال الاستهلاك (kWh) يدوياً أو المحاولة بعد قليل.',
        });
      }
      console.error('Error in POST /api/bill/extract:', err instanceof Error ? err.message : err);
      return res.status(502).json({
        error: 'تعذر تحليل صورة الفاتورة حالياً. تأكد من وضوح الصورة وإضاءتها أو أدخل قيمة kWh مباشرة.',
      });
    }
  });

  app.get('/api/solar-news', async (req, res) => {
    const forceRefresh = req.query.refresh === '1' || req.query.refresh === 'true';
    const categoryParam = String(req.query.category ?? 'all');

    const respondWithFeed = (feed: SolarNewsFeedPayload) => {
      const filteredItems =
        categoryParam === 'jordan' || categoryParam === 'global_science'
          ? feed.items.filter((item) => item.category === categoryParam)
          : feed.items;

      res.setHeader('Content-Type', 'application/json; charset=utf-8');
      res.setHeader('Cache-Control', 'no-store');
      return res.json({
        ...feed,
        items: filteredItems,
        totalItemsCount: feed.items.length,
        jordanCount: feed.items.filter((i) => i.category === 'jordan').length,
        globalScienceCount: feed.items.filter((i) => i.category === 'global_science').length,
      });
    };

    if (!getGeminiClient()) {
      return respondWithFeed(buildReferenceSolarArchive());
    }

    try {
      const feed = await getOrRefreshDailySolarNews(forceRefresh);
      return respondWithFeed(feed);
    } catch (err: unknown) {
      if (isGeminiQuotaError(err)) {
        console.warn('Gemini /api/solar-news quota reached (429), serving reference archive.');
        return respondWithFeed(buildReferenceSolarArchive());
      }
      console.warn(
        'Gemini /api/solar-news fallback archive served due to upstream issue:',
        err instanceof Error ? err.message : err
      );
      return respondWithFeed(buildReferenceSolarArchive());
    }
  });

  const resolveOrigin = (req: express.Request) => {
    const envUrl = process.env.APP_URL?.replace(/\/+$/, '');
    if (envUrl && !envUrl.includes('run.app')) return envUrl;
    const proto = (req.headers['x-forwarded-proto'] as string)?.split(',')[0]?.trim() || req.protocol || 'https';
    const host = req.get('host');
    if (host && (host.startsWith('localhost') || host.startsWith('127.0.0.1'))) {
      return `${proto}://${host}`;
    }
    return PUBLIC_FALLBACK_URL;
  };

  // Programmatic SEO sitemap.xml & robots.txt
  const pricesDataPath = path.join(__dirname, 'data', 'prices.json');
  const pricesLastmodStatePath = path.join(__dirname, 'data', 'prices-lastmod-state.json');
  // Seed/verify content-hash state on startup without bumping dates unless prices actually changed.
  resolvePriceDrivenLastmod(pricesDataPath, pricesLastmodStatePath);

  app.get('/sitemap.xml', (req, res) => {
    const baseUrl = resolveOrigin(req);
    const priceLastmod = resolvePriceDrivenLastmod(pricesDataPath, pricesLastmodStatePath);

    const urlNodes = STATIC_SITE_PAGES.filter((p) => p.includeInSitemap !== false)
      .map((page) => {
        const effectiveLastmod = resolveEffectiveLastmod(page, priceLastmod);
        const lastmodLine = effectiveLastmod ? `\n    <lastmod>${effectiveLastmod}</lastmod>` : '';
        return `  <url>\n    <loc>${escapeHtmlAttr(`${baseUrl}${page.canonicalPath}`)}</loc>${lastmodLine}\n    <changefreq>${page.changefreq}</changefreq>\n    <priority>${page.priority}</priority>\n  </url>`;
      })
      .join('\n');

    const xml = `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urlNodes}\n</urlset>`;
    res
      .status(200)
      .set({
        'Content-Type': 'application/xml; charset=utf-8',
        'Cache-Control': 'public, max-age=3600',
      })
      .send(xml);
  });

  app.get('/robots.txt', (req, res) => {
    const baseUrl = resolveOrigin(req);
    const txt = `User-agent: *\nAllow: /\n\nSitemap: ${baseUrl}/sitemap.xml\n`;
    res
      .status(200)
      .set({
        'Content-Type': 'text/plain; charset=utf-8',
        'Cache-Control': 'public, max-age=3600',
      })
      .send(txt);
  });

  app.get('/ads.txt', (_req, res) => {
    res
      .status(200)
      .set({
        'Content-Type': 'text/plain; charset=utf-8',
        'Cache-Control': 'public, max-age=3600',
      })
      .send('google.com, pub-8955876956386890, DIRECT, f08c47fec0942fa0\n');
  });

  // Guard: unmatched /api/* routes must return JSON instead of falling through to SPA HTML
  app.use('/api', (_req, res) => {
    res.status(404).json({ error: 'نقطة النهاية المطلوبة غير متوفرة.' });
  });

  app.use(
    '/api',
    (
      err: unknown,
      _req: express.Request,
      res: express.Response,
      _next: express.NextFunction
    ) => {
      console.error('Unhandled API error:', err);
      if (!res.headersSent) {
        res.status(500).json({ error: 'حدث خطأ داخلي في الخادم.' });
      }
    }
  );

  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });

    // Inject route-specific SEO tags for indexable SPA routes before falling back to Vite
    app.get('*', async (req, res, next) => {
      const cleanPath = normalizeSitePath(req.path);
      if (!SEO_META_BY_PATH[cleanPath]) {
        return next();
      }
      try {
        const origin = resolveOrigin(req);
        const rawHtml = fs.readFileSync(path.resolve(__dirname, 'index.html'), 'utf-8');
        const transformed = await vite.transformIndexHtml(req.originalUrl, rawHtml);
        const withSeo = injectSeoMetaIntoHtml(transformed, cleanPath, origin);
        res.status(200).set({ 'Content-Type': 'text/html; charset=utf-8' }).end(withSeo);
      } catch (err) {
        next(err);
      }
    });

    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    const hashedAssetRe = /\/assets\/.*-[A-Za-z0-9_-]{6,}\.(js|css|webp|woff2?|svg|png|jpe?g)$/;
    const staticAssetRe = /\.(js|css|webp|avif|png|jpe?g|svg|ico|woff2?)$/i;

    app.use(
      express.static(distDir, {
        index: false,
        etag: true,
        lastModified: true,
        setHeaders: (res, filePath) => {
          const normalized = filePath.replace(/\\/g, '/');
          if (normalized.endsWith('/sw.js') || normalized.endsWith('.html')) {
            res.setHeader('Cache-Control', 'public, max-age=0, must-revalidate');
          } else if (
            normalized.endsWith('/sitemap.xml') ||
            normalized.endsWith('/robots.txt') ||
            normalized.endsWith('/ads.txt')
          ) {
            res.setHeader('Cache-Control', 'public, max-age=3600');
          } else if (hashedAssetRe.test(normalized)) {
            res.setHeader('Cache-Control', 'public, max-age=31536000, immutable');
          } else if (staticAssetRe.test(normalized)) {
            res.setHeader(
              'Cache-Control',
              'public, max-age=31536000, stale-while-revalidate=86400'
            );
          } else {
            res.setHeader('Cache-Control', 'public, max-age=86400');
          }
        },
      })
    );

    app.get('*', (req, res) => {
      const origin = resolveOrigin(req);
      const rawHtml = fs.readFileSync(path.join(distDir, 'index.html'), 'utf-8');
      const withSeo = injectSeoMetaIntoHtml(rawHtml, req.path, origin);
      res
        .status(200)
        .set({
          'Content-Type': 'text/html; charset=utf-8',
          'Cache-Control': 'public, max-age=0, must-revalidate',
        })
        .end(withSeo);
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Server running on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});

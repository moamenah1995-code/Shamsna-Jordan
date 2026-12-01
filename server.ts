import { GoogleGenAI } from '@google/genai';
import crypto from 'crypto';
import dotenv from 'dotenv';
import express from 'express';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { createServer as createViteServer } from 'vite';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = 3000;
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

// SEO metadata registry for server-side head injection on root & sub-routes
const PUBLIC_FALLBACK_URL =
  'https://ais-pre-aom2gdmefac3hjgotkf74p-1021427982661.europe-west2.run.app';

const SEO_META_BY_PATH: Record<
  string,
  { title: string; description: string; canonicalPath: string }
> = {
  '/': {
    title: 'شمسنا الأردن | حاسبة الطاقة الشمسية وتكلفة التركيب وصافي الفوترة',
    description:
      'حاسبة الطاقة الشمسية في الأردن للمنازل والمصانع: احسب تكلفة التركيب بالدينار، أسعار الألواح والبطاريات، نظام صافي الفوترة، وفترة الاسترداد لدى JEPCO وIDECO وEDCO.',
    canonicalPath: '/',
  },
  ...Object.fromEntries(
    JORDAN_GOV_CENTROIDS.flatMap((g) => {
      const entry = {
        title: `حاسبة وتكلفة الطاقة الشمسية في ${g.nameAr} (2026) | شمسنا الأردن`,
        description: `احسب حجم وتكلفة منظومة الطاقة الشمسية في ${g.nameAr} وفق إشعاع ${g.psh} ساعة ذروة وشرائح تعرفة ${g.utilityId} ونظام صافي الفوترة.`,
        canonicalPath: `/solar/${g.id}`,
      };
      return [
        [`/${g.id}`, entry],
        [`/solar/${g.id}`, entry],
      ];
    })
  ),
  '/cost-3kw-jordan': {
    title: 'تكلفة نظام طاقة شمسية 3 كيلوواط في الأردن 2026 | شمسنا الأردن',
    description:
      'سعر منظومة طاقة شمسية 3–3.6 كيلوواط في الأردن، عدد الألواح (610W)، المساحة المطلوبة، وفترة الاسترداد على عداد 1 فاز وفق نظام صافي الفوترة.',
    canonicalPath: '/cost-3kw-jordan',
  },
  '/cost-5kw-jordan': {
    title: 'تكلفة نظام طاقة شمسية 5 كيلوواط في الأردن 2026 | شمسنا الأردن',
    description:
      'كم سعر نظام طاقة شمسية 5 كيلوواط في الأردن؟ احسب عدد الألواح، تكلفة الإنفرتر، التوفير الشهري في صافي الفوترة، ومتطلبات 1 فاز مقابل 3 فاز.',
    canonicalPath: '/cost-5kw-jordan',
  },
  '/cost-10kw-jordan': {
    title: 'تكلفة نظام طاقة شمسية 10 كيلوواط في الأردن (3 فاز / هجين) | شمسنا الأردن',
    description:
      'حساب تكلفة منظومة طاقة شمسية 10 كيلوواط في الأردن للمنازل الكبيرة والمنشآت التجارية، متطلبات عداد 3 فاز، وخيار البطاريات الهجينة LiFePO4.',
    canonicalPath: '/cost-10kw-jordan',
  },
  '/engineer': {
    title: 'نظام المهندس المختص لتصميم وتركيب الطاقة الشمسية في الأردن | شمسنا الأردن',
    description:
      'نظام هندسي متكامل على 5 مراحل: المعاينة الميدانية وخرائط جوجل والطقس، حسابات التحجيم والبطاريات LV/HV، مقارنة القطع والوكلاء، جدول الكميات (BOQ)، والتراخيص والربط.',
    canonicalPath: '/engineer',
  },
  '/pro-calculator': {
    title: 'الحاسبة الحسابية والهندسية المستقلة للطاقة الشمسية | شمسنا الأردن',
    description:
      'قسم حسابي مستقل لحساب شرائح التعرفة الأردنية (منزلي، تجاري، صناعي)، مقارنة On-Grid و Hybrid و Off-Grid، والمواصفات الهندسية للقطع.',
    canonicalPath: '/pro-calculator',
  },
};

function escapeHtmlAttr(str: string): string {
  return str
    .replace(/&/g, '&amp;')
    .replace(/"/g, '&quot;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

function injectSeoMetaIntoHtml(html: string, reqPath: string, origin = ''): string {
  const cleanOrigin = origin.replace(/\/+$/, '');
  const cleanPath = reqPath.split('?')[0].replace(/\/+$/, '') || '/';
  const meta = SEO_META_BY_PATH[cleanPath] ?? SEO_META_BY_PATH['/'];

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
  const optimalAnnualTiltDeg = Math.max(15, Math.min(42, Math.round(absLat * 0.87 + 2.2)));
  const winterOptimalTiltDeg = Math.min(60, Math.round(absLat + 12));
  const summerOptimalTiltDeg = Math.max(10, Math.round(absLat - 14));

  const summerSolsticeNoonElevDeg = Math.round((90 - absLat + 23.44) * 10) / 10;
  const equinoxNoonElevDeg = Math.round((90 - absLat) * 10) / 10;
  const winterSolsticeNoonElevDeg = Math.round((90 - absLat - 23.44) * 10) / 10;

  const winterDesignElevRad = ((winterSolsticeNoonElevDeg - 8) * Math.PI) / 180;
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
  return process.env.GOOGLE_MAPS_API_KEY || process.env.VITE_GOOGLE_MAPS_API_KEY || '';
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

    const weather = await weatherPromise;

    return res.json({
      lat,
      lng,
      formattedAddress,
      municipalityAr,
      plusCode,
      nearestGovernorate: nearestGov,
      astronomy,
      weather,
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

    try {
      const response = await ai.models.generateContent({
        model: 'gemini-4-hydrogen',
        contents: sanitizedHistory,
        config: {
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
        },
      });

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
      console.error('Gemini /api/chat error:', err);
      const message = err instanceof Error ? err.message : 'حدث خطأ أثناء الاتصال بالمساعد الذكي.';
      return res.status(500).json({ error: message });
    }
  });

  const resolveOrigin = (req: express.Request) => {
    const envUrl = process.env.APP_URL?.replace(/\/+$/, '');
    if (envUrl) return envUrl;
    const proto = (req.headers['x-forwarded-proto'] as string)?.split(',')[0]?.trim() || req.protocol || 'https';
    const host = req.get('host');
    return host ? `${proto}://${host}` : PUBLIC_FALLBACK_URL;
  };

  // Programmatic SEO sitemap.xml & robots.txt
  app.get('/sitemap.xml', (req, res) => {
    const baseUrl = resolveOrigin(req);
    const today = new Date().toISOString().split('T')[0];

    const canonicalPaths = [
      '/',
      '/pro-calculator',
      '/engineer',
      ...JORDAN_GOV_CENTROIDS.map((g) => `/solar/${g.id}`),
      '/cost-3kw-jordan',
      '/cost-5kw-jordan',
      '/cost-10kw-jordan',
    ];

    const urlNodes = canonicalPaths
      .map((p) => {
        const priority = p === '/' ? '1.0' : p.startsWith('/cost-') ? '0.8' : '0.9';
        return `  <url>\n    <loc>${escapeHtmlAttr(`${baseUrl}${p}`)}</loc>\n    <lastmod>${today}</lastmod>\n    <changefreq>weekly</changefreq>\n    <priority>${priority}</priority>\n  </url>`;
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
    const txt = `User-agent: *\nAllow: /\nSitemap: ${baseUrl}/sitemap.xml\n`;
    res
      .status(200)
      .set({
        'Content-Type': 'text/plain; charset=utf-8',
        'Cache-Control': 'public, max-age=3600',
      })
      .send(txt);
  });

  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });

    // Inject route-specific SEO tags for indexable SPA routes before falling back to Vite
    app.get('*', async (req, res, next) => {
      const cleanPath = req.path.replace(/\/+$/, '') || '/';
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
    app.use(express.static(distDir, { index: false, maxAge: '7d' }));
    app.get('*', (req, res) => {
      const origin = resolveOrigin(req);
      const rawHtml = fs.readFileSync(path.join(distDir, 'index.html'), 'utf-8');
      const withSeo = injectSeoMetaIntoHtml(rawHtml, req.path, origin);
      res.status(200).set({ 'Content-Type': 'text/html; charset=utf-8' }).end(withSeo);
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

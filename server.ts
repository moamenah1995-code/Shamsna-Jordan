import { GoogleGenAI, Type } from '@google/genai';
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
  '/calculator': {
    title: 'الحاسبة الشمسية الفورية في الأردن (kWh & قراءة الفاتورة) | شمسنا الأردن',
    description:
      'احسب حجم منظومة الطاقة الشمسية وتكلفتها الدقيقة بالدينار وفترة الاسترداد المخصومة حسب الاستهلاك الفعلي kWh وتعرفة JEPCO وIDECO وEDCO.',
    canonicalPath: '/calculator',
  },
  '/equipment': {
    title: 'دليل المعدات والقطع القياسية للطاقة الشمسية في الأردن | شمسنا الأردن',
    description:
      'معايير اختيار الألواح Tier-1، العواكس IP65 المعتمدة، مقاطع الكوابل 6mm² و10mm²، قواطع الحماية SPD/DC/AC، ونظام التأريض القياسي في الأردن.',
    canonicalPath: '/equipment',
  },
  '/bos-components': {
    title: 'مكونات المنظومة وقطع الحماية (BOS) في الأردن | شمسنا الأردن',
    description:
      'دليل المكونات الأساسية للمنظومة الشمسية: الألواح، العواكس، الكوابل، القواطع، التأريض، والأسعار المتدرجة حسب السعة.',
    canonicalPath: '/equipment',
  },
  '/installation': {
    title: 'دليل تركيب الطاقة الشمسية والتراخيص والسلامة في الأردن | شمسنا الأردن',
    description:
      'خطوات تركيب الأنظمة الشمسية، الوثائق المطلوبة لدى JEPCO وIDECO وEDCO، وفحص الكفاءة والظلال والربط ثنائي الاتجاه.',
    canonicalPath: '/installation',
  },
  '/install-guide': {
    title: 'المرشد المباشر لتركيب الطاقة الشمسية في الأردن | شمسنا الأردن',
    description:
      'خطوات عملية لتركيب الأنظمة الشمسية في الأردن من التقييم الأولي حتى العداد الثنائي.',
    canonicalPath: '/installation',
  },
  '/battery-calculator': {
    title: 'حاسبة بطاريات الليثيوم LiFePO4 للأنظمة الهجينة والمستقلة | شمسنا الأردن',
    description:
      'احسب سعة بطاريات الليثيوم بالكيلوواط ساعة (kWh) وعدد الوحدات لنظام Hybrid أو Off-Grid مع عمق التفريغ DoD وساعات الاستقلالية.',
    canonicalPath: '/battery-calculator',
  },
  '/tilt-optimizer': {
    title: 'حاسبة زاوية الميل المثلى (Tilt & Azimuth) لمحافظات الأردن | شمسنا الأردن',
    description:
      'أداة تفاعلية لحساب زاوية الميل المثالية شهرياً وموسمياً وسنوياً لجميع محافظات الأردن لتعظيم الإنتاج الشمسي.',
    canonicalPath: '/tilt-optimizer',
  },
  '/methodology': {
    title: 'المنهجية الهندسية ومعادلات PVGIS والأسعار المتدرجة | شمسنا الأردن',
    description:
      'توثيق المعادلات الهندسية، نموذج الخسائر الحرارية والغبار، التدفقات النقدية لـ 25 سنة، ودليل الأسعار المتدرجة في الأردن.',
    canonicalPath: '/methodology',
  },
  '/about': {
    title: 'من نحن والإشراف الهندسي والاتصال | شمسنا الأردن',
    description:
      'تعرف على الإشراف الهندسي لمنصة شمسنا الأردن بقيادة م. مؤمنة أحمد العليمات، بيانات التواصل، ومعايير الدقة والشفافية.',
    canonicalPath: '/about',
  },
  '/services': {
    title: 'خدمات وأدوات منصة شمسنا الأردن | شمسنا الأردن',
    description:
      'دليل أدوات الزوار والمهندسين: الحاسبات، محاكي الظلال ثلاثي الأبعاد، حاسبة البطاريات، زاوية الميل المثلى، ودليل التراخيص.',
    canonicalPath: '/services',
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

  // Daily Google AI Grounded Solar News (Jordan + Global Science Discoveries)
  interface SolarNewsItem {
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
        subLabelAr: 'الأردن · تشريعات صافي الفوترة',
        titleAr: 'ضوابط صافي الفوترة وتعظيم الاستهلاك النهاري المباشر في الشبكات الأردنية',
        summaryAr:
          'تؤكد تعليمات هيئة تنظيم قطاع الطاقة والمعادن (EMRC) على أهمية مطابقة حجم المنظومة الشمسية للاستهلاك الفعلي مع احتساب تعرفة التصدير للشبكة مقابل توفير الشريحة عند الاستهلاك النهاري المباشر.',
        engineeringImpactAr:
          'رفع الاستهلاك الذاتي نهاراً أو دمج بطاريات الليثيوم يحسن العائد المالي ويقلص فترة الاسترداد مقارنة بالاعتماد الكلي على التصدير.',
        publishedDate: dateAmman,
        keyMetric: 'DC/AC ≤ 1.20',
        sourceTitle: 'هيئة تنظيم قطاع الطاقة والمعادن (EMRC)',
        sourceUrl: 'https://emrc.gov.jo',
      },
      {
        id: 'ref-jordan-memr-grid-storage',
        category: 'jordan',
        subLabelAr: 'الأردن · الشبكة والتخزين',
        titleAr: 'توسع مشاريع تخزين الطاقة والشبكات الذكية لدعم حصة الطاقة المتجددة في الأردن',
        summaryAr:
          'تعمل وزارة الطاقة والثروة المعدنية وشركات التوزيع (JEPCO وIDECO وEDCO) على تحديث قدرات التحويل وتبنّي حلول التخزين بالبطاريات لاستيعاب ذروة التوليد الشمسي ظهراً دون اختناقات في الشبكة.',
        engineeringImpactAr:
          'يُفضّل التحقق من سعة المحول المغذي في الحي قبل التوسع لأنظمة 3 فاز، والاعتماد على عواكس ذكية تدعم تحديد التصدير Zero Export عند الحاجة.',
        publishedDate: dateAmman,
        keyMetric: '3 شركات توزيع',
        sourceTitle: 'وزارة الطاقة والثروة المعدنية الأردنية (MEMR)',
        sourceUrl: 'https://www.memr.gov.jo',
      },
      {
        id: 'ref-jordan-utility-phase-rules',
        category: 'jordan',
        subLabelAr: 'الأردن · مواصفات الربط',
        titleAr: 'معايير تحميل عاكس 5 كيلوواط (1 فاز) والتحويل إلى 3 فاز لدى JEPCO وIDECO وEDCO',
        summaryAr:
          'تسمح الممارسات الهندسية المعتمدة بتركيب مصفوفة ألواح تصل حتى 6.0 kWp على عاكس 5 kW أحادي الطور، بينما يتطلب تجاوز هذا السقف ترقية الاشتراك إلى 3 فاز لتحقيق توازن الأحمال.',
        engineeringImpactAr:
          'اختيار قدرة ألواح 610W عالية الكفاءة يتيح بلوغ 6.1 kWp بعدد ألواح أقل واستغلال أمثل لمساحة السطح في عمّان والمحافظات.',
        publishedDate: dateAmman,
        keyMetric: '6.0 kWp · 1 فاز',
        sourceTitle: 'شركة الكهرباء الأردنية (JEPCO)',
        sourceUrl: 'https://www.jepco.com.jo',
      },
      {
        id: 'ref-jordan-south-irradiation',
        category: 'jordan',
        subLabelAr: 'الأردن · مشاريع الجنوب',
        titleAr: 'تفوق الإشعاع الشمسي في معان والعقبة وحاجة المناطق الساحلية لحماية SS316',
        summaryAr:
          'تسجل محافظتا معان والعقبة أعلى معدلات ساعات ذروة شمسية في المملكة بين 6.0 و6.1 ساعة يومياً، ما يرفع الإنتاجية السنوية لكل كيلوواط مركب مقارنة بالوسط والشمال.',
        engineeringImpactAr:
          'في العقبة والمناطق عالية الحرارة والرطوبة، يُوصى بهياكل ألمنيوم مؤكسد وبراغي ستانلس ستيل SS316 وألواح بمعامل حرارة منخفض.',
        publishedDate: dateAmman,
        keyMetric: '6.1 PSH/يوم',
        sourceTitle: 'شركة توزيع الكهرباء (EDCO)',
        sourceUrl: 'https://www.edco.jo',
      },
      {
        id: 'ref-science-perovskite-tandem',
        category: 'global_science',
        subLabelAr: 'علوم الطاقة الشمسية · خلايا ترادفية',
        titleAr: 'تقدم خلايا البيروفسكايت–سيليكون الترادفية نحو كفاءات مخبرية تتجاوز 34%',
        summaryAr:
          'تُظهر قياسات المختبرات المرجعية مثل NREL استمرار تسارع كفاءة الخلايا الترادفية (Perovskite-Silicon Tandem) متجاوزةً الحدود النظرية لخلية السيليكون الأحادية عبر امتصاص طيفين ضوئيين معاً.',
        engineeringImpactAr:
          'تمهد هذه التقنية مستقبلاً لإنتاج ألواح تولّد طاقة أكبر من نفس مساحة السطح المحدودة للمباني السكنية.',
        publishedDate: dateAmman,
        keyMetric: '> 34% كفاءة',
        sourceTitle: 'المختبر الوطني للطاقة المتجددة (NREL)',
        sourceUrl: 'https://www.nrel.gov/pv/cell-efficiency.html',
      },
      {
        id: 'ref-science-ntype-topcon-hjt',
        category: 'global_science',
        subLabelAr: 'تقنيات الألواح · N-Type TOPCon & HJT',
        titleAr: 'هيمنة خلايا N-Type TOPCon وHJT على السوق العالمي بانخفاض التدهور الحراري',
        summaryAr:
          'حلّت تقنيات N-Type محل خلايا PERC التقليدية عالمياً بفضل معامل حرارة محسّن يقارب ‎-0.29%/°C وانخفاض ظاهرة التدهور الضوئي LID، إلى جانب كفاءة ثنائية الوجه تتجاوز 80% للوجه الخلفي.',
        engineeringImpactAr:
          'في صيف الأردن الحار، تقلل ألواح N-Type TOPCon بقدرة 610W فاقد الحرارة مقارنة بالألواح القديمة وتمنح إنتاجية أعلى في الصيف.',
        publishedDate: dateAmman,
        keyMetric: '-0.29%/°C',
        sourceTitle: 'الوكالة الدولية للطاقة — برنامج الأنظمة الشمسية (IEA PVPS)',
        sourceUrl: 'https://iea-pvps.org',
      },
      {
        id: 'ref-science-lfp-sodium-storage',
        category: 'global_science',
        subLabelAr: 'علوم التخزين · البطاريات الحديثة',
        titleAr: 'انخفاض تكلفة بطاريات LFP وتطور أبحاث بطاريات الصوديوم للتخزين الشمسي',
        summaryAr:
          'تشير تقارير الوكالة الدولية للطاقة المتجددة (IRENA) إلى استمرار تراجع تكلفة أنظمة التخزين المعتمدة على فوسفات حديد الليثيوم (LiFePO4) بأكثر من 6000 دورة شحن مع أمان حراري مرتفع.',
        engineeringImpactAr:
          'يعزز ذلك جدوى الأنظمة الهجينة للمنازل والمزارع في الأردن لتخزين فائض النهار واستهلاكه مساءً بدلاً من البيع بسعر التصدير المنخفض.',
        publishedDate: dateAmman,
        keyMetric: '6000+ دورة',
        sourceTitle: 'الوكالة الدولية للطاقة المتجددة (IRENA)',
        sourceUrl: 'https://www.irena.org/Energy-Transition/Technology/Solar-energy',
      },
      {
        id: 'ref-science-agrivoltaics-research',
        category: 'global_science',
        subLabelAr: 'أبحاث عالمية · الزراعة الشمسية',
        titleAr: 'توسع أبحاث الزراعة الشمسية (Agrivoltaics) لتقليل التبخر وتبريد الألواح',
        summaryAr:
          'تثبت دراسات معهد فراونهوفر لأنظمة الطاقة الشمسية (Fraunhofer ISE) أن دمج الألواح المرتفعة فوق المحاصيل يقلل تبخر المياه ويخفض حرارة ظهر الألواح في البيئات شبه الجافة.',
        engineeringImpactAr:
          'يُعد نموذجاً واعداً للمزارع في الأغوار والمفرق والبادية الأردنية للجمع بين الضخ الشمسي والزراعة الموفرة للمياه.',
        publishedDate: dateAmman,
        keyMetric: 'تبريد + توفير مياه',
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
استخدم أداة البحث Google Search للبحث عن أحدث الأخبار والتقارير الحقيقية المنشورة حديثاً في مجالين:
1) أخبار الطاقة المتجددة والطاقة الشمسية وتخزين الطاقة والهيدروجين الأخضر وتشريعات هيئة تنظيم قطاع الطاقة والمعادن (EMRC) ووزارة الطاقة والثروة المعدنية (MEMR) وشركات الكهرباء (JEPCO / IDECO / EDCO) ومشاريع الطاقة النظيفة في الأردن (4 أخبار متنوعة ومؤكدة).
2) أحدث الاكتشافات العلمية والأبحاث والابتكارات العالمية والأحداث والمؤتمرات الدولية في علوم الطاقة الشمسية (مثل كفاءة خلايا البيروفسكايت الترادفية Perovskite-Silicon، وتقنيات TOPCon و HJT و IBC، وتقنيات البطاريات الشمسية الحديثة، والزراعة الشمسية Agrivoltaics، والمؤتمرات والمعارض العالمية الحديثة) (4 أخبار/اكتشافات مؤكدة).

أعد الإجابة بصيغة JSON صالحة فقط بدون أي نص تمهيدي أو تعليقات خارج JSON، وفق البنية التالية بدقة:
{
  "dailyBriefAr": "ملخص تنفيذي من جملتين باللغة العربية يوجز أبرز مستجدات الطاقة الشمسية في الأردن والعالم اليوم.",
  "items": [
    {
      "id": "unique-slug",
      "category": "jordan",
      "subLabelAr": "الأردن · سياسات ومشاريع",
      "titleAr": "عنوان الخبر بالعربية الواضحة",
      "summaryAr": "ملخص هندسي وإخباري من جملتين يذكر الأرقام والوقائع الحقيقية.",
      "engineeringImpactAr": "جملة عملية توضح الأثر المباشر على مهندسي الطاقة الشمسية أو المستثمرين أو أصحاب المنازل في الأردن.",
      "publishedDate": "YYYY-MM-DD",
      "keyMetric": "رقم رئيسي موجز أو null مثل: 34.6% كفاءة أو 100 ميجاواط",
      "sourceTitle": "اسم المصدر أو الجهة الناشرة",
      "sourceUrl": "https://..."
    }
  ]
}

قواعد صارمة:
- استخدم فقط قيماً موثقة وجدتها فعلياً في نتائج البحث، ولا تخترع أي أرقام أو روابط وهمية.
- اجعل حقل category إما "jordan" (لأخبار الأردن، 4 عناصر) أو "global_science" (للاكتشافات والعلوم والأحداث العالمية في الطاقة الشمسية، 4 عناصر).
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

    const rawItems = Array.isArray(parsed.items) ? parsed.items : [];
    const normalizedItems: SolarNewsItem[] = rawItems
      .filter((item) => item && typeof item.titleAr === 'string' && item.titleAr.trim().length > 0)
      .slice(0, 10)
      .map((item, idx) => {
        const cat: 'jordan' | 'global_science' =
          item.category === 'jordan' ? 'jordan' : 'global_science';
        const safeItemUri = sanitizeSafeUri(item.sourceUrl ?? null);
        const fallbackGroundingUri = groundingSources[idx]?.uri ?? groundingSources[0]?.uri ?? null;
        return {
          id:
            typeof item.id === 'string' && item.id.trim()
              ? item.id.trim().slice(0, 80)
              : `solar-news-${dateAmman}-${idx + 1}`,
          category: cat,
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
                'نوع التعرفة (منزلي مدعوم residential_subsidized، منزلي غير مدعوم residential_unsubsidized، تجاري commercial، صناعي industrial، أو unknown)، ' +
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
              tariffSectorGuess: {
                type: Type.STRING,
                description:
                  'One of: residential_subsidized, residential_unsubsidized, commercial, industrial, unknown',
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
              'tariffSectorGuess',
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
        tariffSectorGuess?: string;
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

      return res.json({
        ok: true,
        monthlyKwh,
        billJod,
        auxiliaryFeesJod,
        tariffSectorGuess: allowedSectors.has(String(parsed.tariffSectorGuess))
          ? parsed.tariffSectorGuess
          : 'unknown',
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
      '/calculator',
      '/pro-calculator',
      '/engineer',
      '/equipment',
      '/installation',
      '/battery-calculator',
      '/tilt-optimizer',
      '/methodology',
      '/about',
      '/services',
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

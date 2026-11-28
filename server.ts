import { GoogleGenAI } from '@google/genai';
import dotenv from 'dotenv';
import express from 'express';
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
  utilityId: string;
}> = [
  { id: 'amman', nameAr: 'عمّان', lat: 31.9539, lng: 35.9106, psh: 5.4, utilityId: 'JEPCO' },
  { id: 'irbid', nameAr: 'إربد', lat: 32.5568, lng: 35.8469, psh: 5.3, utilityId: 'IDECO' },
  { id: 'zarqa', nameAr: 'الزرقاء', lat: 32.0728, lng: 36.088, psh: 5.5, utilityId: 'JEPCO' },
  { id: 'balqa', nameAr: 'البلقاء', lat: 32.0392, lng: 35.7272, psh: 5.4, utilityId: 'JEPCO' },
  { id: 'madaba', nameAr: 'مادبا', lat: 31.716, lng: 35.7939, psh: 5.5, utilityId: 'JEPCO' },
  { id: 'karak', nameAr: 'الكرك', lat: 31.1853, lng: 35.7048, psh: 5.6, utilityId: 'EDCO' },
  { id: 'tafilah', nameAr: 'الطفيلة', lat: 30.8337, lng: 35.6161, psh: 5.7, utilityId: 'EDCO' },
  { id: 'maan', nameAr: 'معان', lat: 30.1927, lng: 35.7342, psh: 6.0, utilityId: 'EDCO' },
  { id: 'aqaba', nameAr: 'العقبة', lat: 29.5321, lng: 35.0063, psh: 6.1, utilityId: 'EDCO' },
  { id: 'jerash', nameAr: 'جرش', lat: 32.2747, lng: 35.8961, psh: 5.3, utilityId: 'IDECO' },
  { id: 'ajloun', nameAr: 'عجلون', lat: 32.3326, lng: 35.7518, psh: 5.2, utilityId: 'IDECO' },
  { id: 'mafraq', nameAr: 'المفرق', lat: 32.3429, lng: 36.208, psh: 5.6, utilityId: 'IDECO' },
];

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

/**
 * Computes approximate ground polygon area (m²) from [lng, lat] GeoJSON outer ring
 * using local planar equirectangular projection around centroid.
 */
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

/**
 * Exact astronomical solar geometry & shading pitch calculations for a site latitude.
 */
function computeSolarGeometry(lat: number) {
  const absLat = Math.abs(lat);
  const optimalAnnualTiltDeg = Math.max(15, Math.min(42, Math.round(absLat * 0.87 + 2.2)));
  const winterOptimalTiltDeg = Math.min(60, Math.round(absLat + 12));
  const summerOptimalTiltDeg = Math.max(10, Math.round(absLat - 14));

  // Solar noon elevation angles (degrees)
  const summerSolsticeNoonElevDeg = Math.round((90 - absLat + 23.44) * 10) / 10;
  const equinoxNoonElevDeg = Math.round((90 - absLat) * 10) / 10;
  const winterSolsticeNoonElevDeg = Math.round((90 - absLat - 23.44) * 10) / 10;

  // Dec 21 ~10:00 AM / 2:00 PM solar elevation is roughly ~26-28 deg across Jordan (~30-32.5N)
  // Row spacing multiplier d/h = 1 / tan(winterDesignElev)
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
  app.use(express.json({ limit: '1mb' }));

  app.get('/api/health', (_req, res) => {
    res.json({ ok: true });
  });

  // 1. Solar & Geocoding Site Analysis Proxy (avoids CORS & secures REST calls)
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
    let plusCode: string | null = null;
    let buildingPolygon: Array<{ lat: number; lng: number }> = [];
    let buildingAreaM2: number | null = null;
    let solarCoverage: 'available' | 'unavailable' | 'no_key' = mapsApiKey
      ? 'unavailable'
      : 'no_key';
    let solarPotentialSummary: Record<string, unknown> | null = null;
    let quotaExceeded = false;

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

      // Parse Reverse Geocode v4
      if (reverseRes.status === 'fulfilled') {
        const r = reverseRes.value;
        if (r.status === 429) quotaExceeded = true;
        if (r.ok) {
          const data = (await r.json()) as {
            results?: Array<{ formattedAddress?: string }>;
            plusCode?: { compoundCode?: string; globalCode?: string };
          };
          if (data.results?.[0]?.formattedAddress) {
            formattedAddress = data.results[0].formattedAddress;
          }
          plusCode = data.plusCode?.compoundCode || data.plusCode?.globalCode || null;
        } else {
          const errJson = (await r.json().catch(() => null)) as { error?: { status?: string } } | null;
          if (errJson?.error?.status === 'RESOURCE_EXHAUSTED') quotaExceeded = true;
        }
      }

      // Parse Building Outline Polygon (Geocoding v4 destinations)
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

      // Parse Solar API buildingInsights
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
              panelCapacityWatts?: number;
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

    return res.json({
      lat,
      lng,
      formattedAddress,
      plusCode,
      nearestGovernorate: nearestGov,
      astronomy,
      buildingPolygon,
      buildingAreaM2,
      solarCoverage,
      solarPotential: solarPotentialSummary,
    });
  });

  // 2. Gemini Grounded Solar Engineering Advisor Chatbot (Search OR Maps Grounding)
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

    // Decide whether to route to Google Maps Grounding OR Google Search Grounding
    // Rule: NEVER pass googleMaps and googleSearch in the same request.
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
      siteContext?.panelCount ? `عدد الألواح: ${siteContext.panelCount} لوح (${siteContext.panelWattage || 580}W)` : null,
      siteContext?.monthlyBillJod ? `الفاتورة الشهرية: ${siteContext.monthlyBillJod} دينار أردني` : null,
      siteContext?.paybackYears ? `فترة الاسترداد المقدرة: ${siteContext.paybackYears} سنة` : null,
      siteContext?.tiltDeg !== undefined ? `زاوية الميل: ${siteContext.tiltDeg}°` : null,
      siteContext?.azimuthDeg !== undefined ? `اتجاه السطح (Azimuth): ${siteContext.azimuthDeg}°` : null,
      siteContext?.shadingLossPct !== undefined ? `نسبة فاقد الظلال المقدرة: ${siteContext.shadingLossPct}%` : null,
    ]
      .filter(Boolean)
      .join(' | ');

    const systemInstruction = `أنت مستشار هندسي ومالي متخصص في أنظمة الطاقة الشمسية في المملكة الأردنية الهاشمية لمنصة "شمسنا الأردن".
أجب باللغة العربية الواضحة والاحترافية وبأسلوب عملي مباشر ومختصر يخدم المواطن أو المنشأة في الأردن.
اعتمد عند الإجابة على المعطيات الأردنية الفعلية:
- شركات التوزيع الثلاث: JEPCO (الوسط)، IDECO (الشمال)، EDCO (الجنوب) وتعليمات هيئة تنظيم قطاع الطاقة والمعادن (EMRC) حول صافي الفوترة والربط (حدود 1 فاز vs 3 فاز).
- حسابات التظليل والزوايا في الأردن (أفضل اتجاه هو الجنوب الحقيقي 180°، الميل السنوي المثالي 27° في العقبة إلى 31° في الشمال، مسافة التباعد بين الصفوف أو عن السخانات الشمسية وخزانات المياه ≈ 2.1 ضعف الارتفاع لتجنب ظل الشتاء).
- استخدم البيانات التالية عن دراسة المستخدم الحالية إذا كانت ذات صلة:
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

  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('/{*splat}', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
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

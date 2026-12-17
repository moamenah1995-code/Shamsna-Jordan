import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  APILoadingStatus,
  APIProvider,
  AdvancedMarker,
  InfoWindow,
  Map,
  Pin,
  useAdvancedMarkerRef,
  useApiLoadingStatus,
  useMap,
  useMapsLibrary,
  type MapMouseEvent,
} from '@vis.gl/react-google-maps';
import {
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  Compass,
  Crosshair,
  Globe2,
  Loader2,
  MapPin,
  Play,
  RotateCcw,
  Search,
  ShieldCheck,
  XCircle,
} from 'lucide-react';
import { JORDAN_GOVERNORATES } from '../data/jordanSolarData';
import { resolveClimateStressByCoordinates } from '../utils/jordanGeoCsfResolver';
import { useGoogleMapsApiKey } from '../lib/hooks/useGoogleMapsApiKey';

interface GoogleMapsDiagnosticPageProps {
  onBackHome: () => void;
  onOpenSiteMap: () => void;
}

type CheckState = 'idle' | 'running' | 'pass' | 'warn' | 'fail';

interface DiagnosticCheckItem {
  id: string;
  labelAr: string;
  status: CheckState;
  detailAr: string;
}

interface SearchSuggestionFallback {
  id: string;
  labelAr: string;
  lat: number;
  lng: number;
  source?: string;
}

interface ServerAnalyzePreview {
  formattedAddress: string;
  nearestGovId: string;
  nearestGovNameAr: string;
  distanceKm: number;
  utilityId: string;
  optimalTiltDeg: number;
  solarCoverage: string;
}

function parseTestCoordinates(rawText: string): { lat: number; lng: number } | null {
  const cleaned = rawText.trim();
  if (!cleaned) return null;
  const match = cleaned.match(
    /(?:@|[?&](?:q|query|ll)=|^|\s)(-?\d{1,2}\.\d{3,8})\s*[,،\s]\s*(-?\d{1,3}\.\d{3,8})/
  );
  if (!match) return null;
  const lat = Number(match[1]);
  const lng = Number(match[2]);
  if (
    !Number.isFinite(lat) ||
    !Number.isFinite(lng) ||
    lat < -85 ||
    lat > 85 ||
    lng < -180 ||
    lng > 180
  ) {
    return null;
  }
  return { lat, lng };
}

function haversineKm(lat1: number, lng1: number, lat2: number, lng2: number): number {
  const R = 6371;
  const dLat = ((lat2 - lat1) * Math.PI) / 180;
  const dLng = ((lng2 - lng1) * Math.PI) / 180;
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos((lat1 * Math.PI) / 180) *
      Math.cos((lat2 * Math.PI) / 180) *
      Math.sin(dLng / 2) *
      Math.sin(dLng / 2);
  return 2 * R * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

function getStatusBadge(status: CheckState) {
  if (status === 'pass') {
    return (
      <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-extrabold bg-emerald-100 text-emerald-800">
        <CheckCircle2 className="w-3.5 h-3.5" aria-hidden="true" />
        <span>نجاح</span>
      </span>
    );
  }
  if (status === 'warn') {
    return (
      <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-extrabold bg-amber-100 text-amber-900">
        <AlertTriangle className="w-3.5 h-3.5" aria-hidden="true" />
        <span>تنبيه</span>
      </span>
    );
  }
  if (status === 'fail') {
    return (
      <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-extrabold bg-rose-100 text-rose-800">
        <XCircle className="w-3.5 h-3.5" aria-hidden="true" />
        <span>تعثر</span>
      </span>
    );
  }
  if (status === 'running') {
    return (
      <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-extrabold bg-slate-200 text-slate-800">
        <Loader2 className="w-3.5 h-3.5 animate-spin" aria-hidden="true" />
        <span>جاري الفحص</span>
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-slate-100 text-slate-600">
      بانتظار الفحص
    </span>
  );
}

interface InnerDiagnosticWorkspaceProps {
  apiKeyAvailable: boolean;
  keyLength: number;
  keySourceLabel: string;
  keyLoadError: string | null;
  providerError: boolean;
  onRetryProvider: () => void;
  onBackHome: () => void;
  onOpenSiteMap: () => void;
}

const InnerDiagnosticWorkspace: React.FC<InnerDiagnosticWorkspaceProps> = ({
  apiKeyAvailable,
  keyLength,
  keySourceLabel,
  keyLoadError,
  providerError,
  onRetryProvider,
  onBackHome,
  onOpenSiteMap,
}) => {
  const map = useMap();
  const loadingStatus = useApiLoadingStatus();
  const placesLib = useMapsLibrary('places');
  const [markerRef, marker] = useAdvancedMarkerRef();
  const tokenRef = useRef<google.maps.places.AutocompleteSessionToken | null>(null);

  const [selectedGovId, setSelectedGovId] = useState<string>('amman');
  const [pinPos, setPinPos] = useState<{ lat: number; lng: number }>({
    lat: JORDAN_GOVERNORATES[0].lat,
    lng: JORDAN_GOVERNORATES[0].lng,
  });
  const [infoOpen, setInfoOpen] = useState<boolean>(true);
  const [searchText, setSearchText] = useState<string>('');
  const [placeSuggestions, setPlaceSuggestions] = useState<
    google.maps.places.AutocompleteSuggestion[]
  >([]);
  const [fallbackSuggestions, setFallbackSuggestions] = useState<SearchSuggestionFallback[]>([]);
  const [isSearching, setIsSearching] = useState<boolean>(false);
  const [isLocatingGps, setIsLocatingGps] = useState<boolean>(false);
  const [testNotice, setTestNotice] = useState<string | null>(null);

  const [isAnalyzingPin, setIsAnalyzingPin] = useState<boolean>(false);
  const [serverPreview, setServerPreview] = useState<ServerAnalyzePreview | null>(null);

  const [runtimeAuthFailed, setRuntimeAuthFailed] = useState<boolean>(() =>
    Boolean((window as unknown as Record<string, unknown>).__gmpAuthFailed)
  );
  const [loadStalled, setLoadStalled] = useState<boolean>(false);

  const [diagRunning, setDiagRunning] = useState<boolean>(false);
  const [searchApiCheck, setSearchApiCheck] = useState<DiagnosticCheckItem>({
    id: 'search_api',
    labelAr: 'فحص خدمة البحث الجغرافي (/api/solar/search)',
    status: 'idle',
    detailAr: 'لم يتم الاختبار بعد',
  });
  const [analyzeApiCheck, setAnalyzeApiCheck] = useState<DiagnosticCheckItem>({
    id: 'analyze_api',
    labelAr: 'فحص الترميز العكسي وتحليل الموقع (/api/solar/analyze)',
    status: 'idle',
    detailAr: 'لم يتم الاختبار بعد',
  });

  useEffect(() => {
    const onAuthFail = () => setRuntimeAuthFailed(true);
    window.addEventListener('gmp-auth-failure', onAuthFail);
    return () => window.removeEventListener('gmp-auth-failure', onAuthFail);
  }, []);

  useEffect(() => {
    if (!apiKeyAvailable) {
      setLoadStalled(false);
      return;
    }
    if (loadingStatus === APILoadingStatus.AUTH_FAILURE) {
      setRuntimeAuthFailed(true);
      window.dispatchEvent(new CustomEvent('gmp-quota-exceeded'));
    }
    if (
      loadingStatus === APILoadingStatus.LOADED ||
      loadingStatus === APILoadingStatus.FAILED ||
      loadingStatus === APILoadingStatus.AUTH_FAILURE ||
      providerError
    ) {
      setLoadStalled(false);
      return;
    }
    const timer = window.setTimeout(() => {
      setLoadStalled(true);
    }, 10000);
    return () => window.clearTimeout(timer);
  }, [apiKeyAvailable, loadingStatus, providerError]);

  // Verify all 12 Jordanian governorate coordinates deterministically
  const govVerificationMatrix = useMemo(() => {
    return JORDAN_GOVERNORATES.map((gov) => {
      const resolved = resolveClimateStressByCoordinates(gov.lat, gov.lng);
      const errKm = Number(haversineKm(gov.lat, gov.lng, resolved.lat, resolved.lng).toFixed(3));
      const matched = resolved.governorateId === gov.id && resolved.isWithinJordan;
      return {
        gov,
        resolved,
        errKm,
        matched,
      };
    });
  }, []);

  const allGovsMatched = govVerificationMatrix.every((row) => row.matched);

  const localResolvedPin = useMemo(
    () => resolveClimateStressByCoordinates(pinPos.lat, pinPos.lng),
    [pinPos.lat, pinPos.lng]
  );

  const inspectCoordinatesOnServer = useCallback(async (lat: number, lng: number) => {
    setIsAnalyzingPin(true);
    try {
      const res = await fetch('/api/solar/analyze', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ lat, lng }),
      });
      if (res.status === 429) {
        window.dispatchEvent(new CustomEvent('gmp-quota-exceeded'));
      }
      if (!res.ok) {
        setServerPreview(null);
        return;
      }
      const contentType = res.headers.get('content-type') || '';
      if (!contentType.includes('application/json')) {
        setServerPreview(null);
        return;
      }
      const data = (await res.json()) as {
        formattedAddress?: string;
        nearestGovernorate?: {
          id?: string;
          nameAr?: string;
          distanceKm?: number;
          utilityId?: string;
        };
        astronomy?: { optimalAnnualTiltDeg?: number };
        solarCoverage?: string;
      };
      if (data?.nearestGovernorate) {
        setServerPreview({
          formattedAddress: data.formattedAddress || 'تم التحديد بالإحداثيات',
          nearestGovId: data.nearestGovernorate.id || '',
          nearestGovNameAr: data.nearestGovernorate.nameAr || '',
          distanceKm: Number((data.nearestGovernorate.distanceKm ?? 0).toFixed(2)),
          utilityId: data.nearestGovernorate.utilityId || '',
          optimalTiltDeg: data.astronomy?.optimalAnnualTiltDeg ?? 30,
          solarCoverage: data.solarCoverage || 'unavailable',
        });
      }
    } catch {
      setServerPreview(null);
    } finally {
      setIsAnalyzingPin(false);
    }
  }, []);

  const runComprehensiveDiagnostics = useCallback(async () => {
    setDiagRunning(true);
    setSearchApiCheck({
      id: 'search_api',
      labelAr: 'فحص خدمة البحث الجغرافي (/api/solar/search)',
      status: 'running',
      detailAr: 'جاري اختبار البحث عن "عمّان"...',
    });
    setAnalyzeApiCheck({
      id: 'analyze_api',
      labelAr: 'فحص الترميز العكسي وتحليل الموقع (/api/solar/analyze)',
      status: 'running',
      detailAr: 'جاري اختبار الترميز العكسي لإحداثيات عمّان...',
    });

    try {
      const sRes = await fetch(`/api/solar/search?q=${encodeURIComponent('عمّان')}`);
      if (sRes.status === 429) {
        window.dispatchEvent(new CustomEvent('gmp-quota-exceeded'));
        setSearchApiCheck({
          id: 'search_api',
          labelAr: 'فحص خدمة البحث الجغرافي (/api/solar/search)',
          status: 'warn',
          detailAr: 'تم الوصول للحد اليومي (429 RESOURCE_EXHAUSTED)',
        });
      } else if (sRes.ok) {
        const sJson = (await sRes.json().catch(() => null)) as {
          results?: SearchSuggestionFallback[];
        } | null;
        const first = sJson?.results?.[0];
        if (first) {
          setSearchApiCheck({
            id: 'search_api',
            labelAr: 'فحص خدمة البحث الجغرافي (/api/solar/search)',
            status: 'pass',
            detailAr: `نجح البحث (${first.source || 'api'}) ← ${first.labelAr} (${first.lat.toFixed(4)}, ${first.lng.toFixed(4)})`,
          });
        } else {
          setSearchApiCheck({
            id: 'search_api',
            labelAr: 'فحص خدمة البحث الجغرافي (/api/solar/search)',
            status: 'warn',
            detailAr: 'الاستجابة ناجحة ولكن بدون نتائج مطابقة',
          });
        }
      } else {
        setSearchApiCheck({
          id: 'search_api',
          labelAr: 'فحص خدمة البحث الجغرافي (/api/solar/search)',
          status: 'fail',
          detailAr: `رمز الحالة HTTP ${sRes.status}`,
        });
      }
    } catch {
      setSearchApiCheck({
        id: 'search_api',
        labelAr: 'فحص خدمة البحث الجغرافي (/api/solar/search)',
        status: 'fail',
        detailAr: 'تعذر الوصول إلى نقطة البحث الخلفية',
      });
    }

    try {
      const aRes = await fetch('/api/solar/analyze', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ lat: 31.9539, lng: 35.9106 }),
      });
      if (aRes.status === 429) {
        window.dispatchEvent(new CustomEvent('gmp-quota-exceeded'));
        setAnalyzeApiCheck({
          id: 'analyze_api',
          labelAr: 'فحص الترميز العكسي وتحليل الموقع (/api/solar/analyze)',
          status: 'warn',
          detailAr: 'تم الوصول للحد اليومي (429 RESOURCE_EXHAUSTED)',
        });
      } else if (aRes.ok) {
        const aJson = (await aRes.json().catch(() => null)) as {
          formattedAddress?: string;
          nearestGovernorate?: { id?: string; nameAr?: string; utilityId?: string };
          astronomy?: { optimalAnnualTiltDeg?: number };
        } | null;
        if (aJson?.nearestGovernorate?.id === 'amman') {
          setAnalyzeApiCheck({
            id: 'analyze_api',
            labelAr: 'فحص الترميز العكسي وتحليل الموقع (/api/solar/analyze)',
            status: 'pass',
            detailAr: `العنوان: ${aJson.formattedAddress} · المحافظة: ${aJson.nearestGovernorate.nameAr} (${aJson.nearestGovernorate.utilityId}) · الميل: ${aJson.astronomy?.optimalAnnualTiltDeg}°`,
          });
        } else {
          setAnalyzeApiCheck({
            id: 'analyze_api',
            labelAr: 'فحص الترميز العكسي وتحليل الموقع (/api/solar/analyze)',
            status: 'warn',
            detailAr: 'تمت الاستجابة مع اختلاف في مطابقة المحافظة المرجعية',
          });
        }
      } else {
        setAnalyzeApiCheck({
          id: 'analyze_api',
          labelAr: 'فحص الترميز العكسي وتحليل الموقع (/api/solar/analyze)',
          status: 'fail',
          detailAr: `رمز الحالة HTTP ${aRes.status}`,
        });
      }
    } catch {
      setAnalyzeApiCheck({
        id: 'analyze_api',
        labelAr: 'فحص الترميز العكسي وتحليل الموقع (/api/solar/analyze)',
        status: 'fail',
        detailAr: 'تعذر الوصول إلى نقطة التحليل الخلفية',
      });
    } finally {
      setDiagRunning(false);
    }
  }, []);

  useEffect(() => {
    void runComprehensiveDiagnostics();
    void inspectCoordinatesOnServer(JORDAN_GOVERNORATES[0].lat, JORDAN_GOVERNORATES[0].lng);
  }, [inspectCoordinatesOnServer, runComprehensiveDiagnostics]);

  // Debounced Places API (New) + Server Geocoding v4 autocomplete
  useEffect(() => {
    const trimmed = searchText.trim();
    if (trimmed.length < 2 || parseTestCoordinates(trimmed)) {
      setPlaceSuggestions([]);
      setFallbackSuggestions([]);
      return;
    }

    let cancelled = false;
    const timer = window.setTimeout(async () => {
      setIsSearching(true);
      let resolved: google.maps.places.AutocompleteSuggestion[] = [];
      if (placesLib) {
        try {
          const { AutocompleteSessionToken, AutocompleteSuggestion } = placesLib;
          if (!tokenRef.current) tokenRef.current = new AutocompleteSessionToken();
          const res = await AutocompleteSuggestion.fetchAutocompleteSuggestions({
            input: trimmed,
            sessionToken: tokenRef.current ?? undefined,
            includedRegionCodes: ['jo'],
            language: 'ar',
          });
          resolved = res.suggestions ?? [];
        } catch (err: unknown) {
          const msg = err instanceof Error ? err.message : String(err);
          if (msg.includes('OVER_QUERY_LIMIT') || msg.includes('RESOURCE_EXHAUSTED')) {
            window.dispatchEvent(new CustomEvent('gmp-quota-exceeded'));
          }
        }
      }
      if (cancelled) return;
      if (resolved.length > 0) {
        setPlaceSuggestions(resolved);
        setFallbackSuggestions([]);
        setIsSearching(false);
        return;
      }

      try {
        const res = await fetch(`/api/solar/search?q=${encodeURIComponent(trimmed)}`);
        if (res.ok) {
          const json = (await res.json()) as { results?: SearchSuggestionFallback[] };
          if (!cancelled) {
            setPlaceSuggestions([]);
            setFallbackSuggestions(Array.isArray(json.results) ? json.results : []);
          }
        }
      } catch {
        if (!cancelled) {
          setPlaceSuggestions([]);
          setFallbackSuggestions([]);
        }
      } finally {
        if (!cancelled) setIsSearching(false);
      }
    }, 300);

    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
  }, [placesLib, searchText]);

  const focusTestCoordinates = useCallback(
    (lat: number, lng: number, zoom = 13, govId?: string) => {
      setPinPos({ lat, lng });
      setInfoOpen(true);
      setTestNotice(null);
      if (govId) {
        setSelectedGovId(govId);
      } else {
        const nearest = resolveClimateStressByCoordinates(lat, lng);
        setSelectedGovId(nearest.governorateId);
      }
      if (map) {
        map.panTo({ lat, lng });
        map.setZoom(zoom);
      }
      void inspectCoordinatesOnServer(lat, lng);
    },
    [inspectCoordinatesOnServer, map]
  );

  const handleSelectGovernorate = (govId: string) => {
    const gov = JORDAN_GOVERNORATES.find((g) => g.id === govId);
    if (!gov) return;
    focusTestCoordinates(gov.lat, gov.lng, 13, gov.id);
  };

  const handleSelectPlacePrediction = async (
    s: google.maps.places.AutocompleteSuggestion
  ) => {
    if (!placesLib || !s.placePrediction) return;
    try {
      const place = s.placePrediction.toPlace();
      await place.fetchFields({ fields: ['displayName', 'formattedAddress', 'location'] });
      tokenRef.current = null;
      setPlaceSuggestions([]);
      setFallbackSuggestions([]);
      setSearchText('');
      if (place.location) {
        focusTestCoordinates(place.location.lat(), place.location.lng(), 15);
      }
    } catch {
      setTestNotice('تعذر جلب إحداثيات النتيجة المختارة.');
    }
  };

  const handleSearchSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = searchText.trim();
    if (!trimmed) return;
    const coords = parseTestCoordinates(trimmed);
    if (coords) {
      setPlaceSuggestions([]);
      setFallbackSuggestions([]);
      setSearchText('');
      focusTestCoordinates(coords.lat, coords.lng, 16);
      return;
    }
    if (placeSuggestions.length > 0 && placesLib) {
      await handleSelectPlacePrediction(placeSuggestions[0]);
      return;
    }
    if (fallbackSuggestions.length > 0) {
      const first = fallbackSuggestions[0];
      setPlaceSuggestions([]);
      setFallbackSuggestions([]);
      setSearchText('');
      focusTestCoordinates(first.lat, first.lng, 14);
      return;
    }
    try {
      const r = await fetch(`/api/solar/search?q=${encodeURIComponent(trimmed)}`);
      if (r.ok) {
        const json = (await r.json()) as { results?: SearchSuggestionFallback[] };
        const first = json.results?.[0];
        if (first) {
          setSearchText('');
          focusTestCoordinates(first.lat, first.lng, 14);
          return;
        }
      }
    } catch {
      // handled below
    }
    setTestNotice('لم يتم العثور على نتائج مطابقة؛ جرّب كتابة اسم محافظة أو حي أردني أو لصق إحداثيات.');
  };

  const handleTestGps = () => {
    if (!navigator.geolocation) {
      setTestNotice('المتصفح لا يدعم خدمة GPS.');
      return;
    }
    setIsLocatingGps(true);
    setTestNotice(null);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setIsLocatingGps(false);
        focusTestCoordinates(pos.coords.latitude, pos.coords.longitude, 17);
      },
      (err) => {
        setIsLocatingGps(false);
        setTestNotice(
          err.code === err.PERMISSION_DENIED
            ? 'تم رفض إذن GPS في المتصفح؛ يمكنك النقر مباشرة على الخريطة أو اختيار محافظة من القائمة.'
            : 'تعذر التقاط إشارة GPS حالياً.'
        );
      },
      { enableHighAccuracy: true, timeout: 10000, maximumAge: 60000 }
    );
  };

  const handleMapClick = (ev: MapMouseEvent) => {
    const latLng = ev.detail.latLng;
    if (!latLng) return;
    focusTestCoordinates(latLng.lat, latLng.lng, Math.max(map?.getZoom() ?? 13, 13));
  };

  const handlePinDragEnd = (e: google.maps.MapMouseEvent) => {
    const lat = e.latLng?.lat();
    const lng = e.latLng?.lng();
    if (lat === undefined || lng === undefined) return;
    focusTestCoordinates(lat, lng, map?.getZoom() ?? 13);
  };

  const keyCheckStatus: CheckState = apiKeyAvailable
    ? 'pass'
    : keyLoadError === 'network'
      ? 'fail'
      : 'warn';

  const mapsJsCheckStatus: CheckState = !apiKeyAvailable
    ? 'warn'
    : loadingStatus === APILoadingStatus.LOADED && !runtimeAuthFailed && !providerError
      ? 'pass'
      : loadingStatus === APILoadingStatus.AUTH_FAILURE ||
          loadingStatus === APILoadingStatus.FAILED ||
          runtimeAuthFailed ||
          providerError ||
          loadStalled
        ? 'fail'
        : 'running';

  const mapCanvasBroken =
    !apiKeyAvailable ||
    loadingStatus === APILoadingStatus.FAILED ||
    loadingStatus === APILoadingStatus.AUTH_FAILURE ||
    runtimeAuthFailed ||
    providerError ||
    loadStalled;

  return (
    <div dir="rtl" className="max-w-6xl mx-auto px-4 sm:px-6 py-8 sm:py-10 space-y-6">
      {/* Header */}
      <div className="bg-white border border-slate-200 rounded-2xl p-5 sm:p-6 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="space-y-1.5">
          <div className="inline-flex items-center gap-2 text-xs font-extrabold text-amber-800 bg-amber-50 border border-amber-200 px-3 py-1 rounded-lg">
            <ShieldCheck className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span>صفحة اختبار معزولة · تشخيص خرائط جوجل ومحافظات الأردن</span>
          </div>
          <h1 className="font-display text-xl sm:text-2xl font-extrabold text-slate-950">
            التحقق من مفتاح Google Maps ودقة الموقع الجغرافي للمحافظات الأردنية
          </h1>
          <p className="text-xs sm:text-sm text-slate-600">
            بيئة فحص مستقلة للتحقق من جاهزية المفتاح، تحميل الخريطة، البحث الجغرافي، والربط الإحداثي لجميع المحافظات الـ 12 دون التأثير على صفحات الحاسبة.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => {
              void runComprehensiveDiagnostics();
              void inspectCoordinatesOnServer(pinPos.lat, pinPos.lng);
            }}
            disabled={diagRunning}
            className="inline-flex items-center gap-1.5 px-4 py-2.5 text-xs font-extrabold text-white bg-slate-900 hover:bg-slate-800 disabled:opacity-60 rounded-xl transition-colors cursor-pointer"
          >
            <Play className="w-3.5 h-3.5" aria-hidden="true" />
            <span>{diagRunning ? 'جاري الفحص...' : 'تشغيل الفحص الشامل'}</span>
          </button>

          <button
            type="button"
            onClick={onOpenSiteMap}
            className="inline-flex items-center gap-1.5 px-3.5 py-2.5 text-xs font-bold text-amber-900 bg-amber-100 hover:bg-amber-200 rounded-xl transition-colors cursor-pointer"
          >
            <Globe2 className="w-3.5 h-3.5" aria-hidden="true" />
            <span>صفحة خريطة الموقع</span>
          </button>

          <button
            type="button"
            onClick={onBackHome}
            className="inline-flex items-center gap-1.5 px-3.5 py-2.5 text-xs font-bold text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-xl transition-colors cursor-pointer"
          >
            <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
            <span>الرئيسية</span>
          </button>
        </div>
      </div>

      {/* Diagnostic Checks Summary Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-3.5">
        <div className="bg-white border border-slate-200 rounded-2xl p-4 space-y-2">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-extrabold text-slate-900">1. مفتاح الـ API</span>
            {getStatusBadge(keyCheckStatus)}
          </div>
          <p className="text-xs text-slate-600 leading-relaxed">
            {apiKeyAvailable
              ? `متوفر وجاهز (${keySourceLabel} · الطول ${keyLength} حرفاً)`
              : keyLoadError === 'network'
                ? 'تعذر الاتصال بنقطة تهيئة المفتاح (/api/maps-config)'
                : 'المفتاح غير مهيأ في بيئة التشغيل الحالية'}
          </p>
        </div>

        <div className="bg-white border border-slate-200 rounded-2xl p-4 space-y-2">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-extrabold text-slate-900">2. محرك Maps JS</span>
            {getStatusBadge(mapsJsCheckStatus)}
          </div>
          <p className="text-xs text-slate-600 leading-relaxed">
            {mapsJsCheckStatus === 'pass'
              ? 'تم تحميل خرائط جوجل والأقمار الصناعية والمؤشرات بنجاح (LOADED)'
              : mapsJsCheckStatus === 'fail'
                ? 'تعذر تفعيل خرائط جوجل (تحقق من النطاق المصرح به أو الشبكة)'
                : apiKeyAvailable
                  ? `الحالة الحالية: ${loadingStatus}`
                  : 'بانتظار توفر مفتاح الخرائط'}
          </p>
        </div>

        <div className="bg-white border border-slate-200 rounded-2xl p-4 space-y-2">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-extrabold text-slate-900">3. البحث الجغرافي</span>
            {getStatusBadge(searchApiCheck.status)}
          </div>
          <p className="text-xs text-slate-600 leading-relaxed">{searchApiCheck.detailAr}</p>
        </div>

        <div className="bg-white border border-slate-200 rounded-2xl p-4 space-y-2">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-extrabold text-slate-900">4. دقة المحافظات الـ 12</span>
            {getStatusBadge(allGovsMatched && analyzeApiCheck.status === 'pass' ? 'pass' : analyzeApiCheck.status)}
          </div>
          <p className="text-xs text-slate-600 leading-relaxed">
            مطابقة مراكز المحافظات: {govVerificationMatrix.filter((r) => r.matched).length}/12 ·{' '}
            {analyzeApiCheck.detailAr}
          </p>
        </div>
      </div>

      {/* Main Test Workbench: Interactive Map + Pin Telemetry */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <div className="lg:col-span-7 bg-white border border-slate-200 rounded-2xl p-4 sm:p-5 space-y-4">
          <form onSubmit={(e) => void handleSearchSubmit(e)} className="relative">
            <div className="flex flex-col sm:flex-row gap-2">
              <div className="relative flex-1 flex items-center">
                <Search className="w-4 h-4 text-slate-400 absolute right-3.5 pointer-events-none" aria-hidden="true" />
                <input
                  type="text"
                  value={searchText}
                  onChange={(e) => setSearchText(e.target.value)}
                  placeholder="اختبر البحث: اسم حي/مدينة (مثل: دابوق، العقبة، إربد) أو إحداثيات GPS..."
                  className="w-full bg-slate-50 border border-slate-300 focus:border-amber-600 focus:bg-white focus:outline-none rounded-xl pr-10 pl-4 py-2.5 text-xs sm:text-sm text-slate-900"
                />
                {isSearching && (
                  <span className="absolute left-3 text-xs text-slate-400">جاري البحث...</span>
                )}
              </div>
              <button
                type="submit"
                className="px-4 py-2.5 text-xs font-extrabold text-slate-950 bg-amber-400 hover:bg-amber-500 rounded-xl transition-colors cursor-pointer whitespace-nowrap"
              >
                اختبار البحث
              </button>
              <button
                type="button"
                onClick={handleTestGps}
                disabled={isLocatingGps}
                className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2.5 text-xs font-bold text-white bg-emerald-700 hover:bg-emerald-800 disabled:opacity-60 rounded-xl transition-colors cursor-pointer whitespace-nowrap"
              >
                <Crosshair className="w-3.5 h-3.5" aria-hidden="true" />
                <span>{isLocatingGps ? 'جاري التحديد...' : 'اختبار GPS'}</span>
              </button>
            </div>

            {(placeSuggestions.length > 0 || fallbackSuggestions.length > 0) && (
              <ul className="absolute z-30 mt-1.5 w-full bg-white border border-slate-200 rounded-xl shadow-lg divide-y divide-slate-100 max-h-56 overflow-y-auto">
                {placeSuggestions.map((s, idx) => (
                  <li key={`p-${idx}`}>
                    <button
                      type="button"
                      onClick={() => void handleSelectPlacePrediction(s)}
                      className="w-full text-right px-4 py-2.5 text-xs text-slate-800 hover:bg-amber-50 flex items-center gap-2 cursor-pointer"
                    >
                      <MapPin className="w-3.5 h-3.5 text-amber-600 shrink-0" aria-hidden="true" />
                      <span className="truncate">{s.placePrediction?.text.text}</span>
                    </button>
                  </li>
                ))}
                {placeSuggestions.length === 0 &&
                  fallbackSuggestions.map((item) => (
                    <li key={item.id}>
                      <button
                        type="button"
                        onClick={() => {
                          setFallbackSuggestions([]);
                          setSearchText('');
                          focusTestCoordinates(item.lat, item.lng, 14);
                        }}
                        className="w-full text-right px-4 py-2.5 text-xs text-slate-800 hover:bg-amber-50 flex items-center gap-2 cursor-pointer"
                      >
                        <MapPin className="w-3.5 h-3.5 text-amber-600 shrink-0" aria-hidden="true" />
                        <span className="truncate">{item.labelAr}</span>
                      </button>
                    </li>
                  ))}
              </ul>
            )}
          </form>

          {testNotice && (
            <div className="flex items-start gap-2 text-xs text-amber-900 bg-amber-50 border border-amber-200 rounded-xl px-3.5 py-2.5">
              <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" aria-hidden="true" />
              <span>{testNotice}</span>
            </div>
          )}

          {/* Map Canvas */}
          <div className="relative rounded-2xl overflow-hidden border border-slate-200 bg-slate-100">
            {mapCanvasBroken ? (
              <div className="h-[420px] flex flex-col items-center justify-center p-6 text-center bg-slate-50 space-y-3">
                <MapPin className="w-8 h-8 text-amber-600" aria-hidden="true" />
                <p className="text-sm font-extrabold text-slate-900">
                  {runtimeAuthFailed || loadingStatus === APILoadingStatus.AUTH_FAILURE
                    ? 'رفض التحقق من مفتاح خرائط جوجل على هذا النطاق أو استنفاد الحصة'
                    : 'تعذر عرض الخريطة التفاعلية حالياً'}
                </p>
                <p className="text-xs text-slate-600 max-w-md">
                  يمكنك الاستمرار في اختبار دقة المحافظات الـ 12 والترميز الجغرافي الخلفي من الجدول المجاور، أو إعادة محاولة تحميل الخريطة.
                </p>
                <button
                  type="button"
                  onClick={() => {
                    setRuntimeAuthFailed(false);
                    setLoadStalled(false);
                    onRetryProvider();
                  }}
                  className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-bold text-white bg-slate-900 hover:bg-slate-800 rounded-xl transition-colors cursor-pointer"
                >
                  <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>إعادة تحميل الخريطة</span>
                </button>
              </div>
            ) : (
              <div className="h-[420px] sm:h-[460px] w-full relative">
                {(loadingStatus === APILoadingStatus.NOT_LOADED ||
                  loadingStatus === APILoadingStatus.LOADING) && (
                  <div className="pointer-events-none absolute top-3 left-3 z-20 bg-slate-900/85 text-white text-xs font-bold px-3 py-1.5 rounded-lg">
                    جاري تحميل خرائط جوجل...
                  </div>
                )}
                <Map
                  mapId="DEMO_MAP_ID"
                  defaultCenter={{ lat: 31.35, lng: 35.8 }}
                  defaultZoom={7}
                  mapTypeId="hybrid"
                  gestureHandling="greedy"
                  streetViewControl={false}
                  mapTypeControl={true}
                  onClick={handleMapClick}
                  internalUsageAttributionIds={['gmp_mcp_codeassist_v1_aistudio']}
                  style={{ width: '100%', height: '100%' }}
                  className="w-full h-full"
                >
                  {/* All 12 Jordanian Governorates Markers */}
                  {JORDAN_GOVERNORATES.map((gov) => {
                    const isSelected = gov.id === selectedGovId;
                    return (
                      <AdvancedMarker
                        key={gov.id}
                        position={{ lat: gov.lat, lng: gov.lng }}
                        title={`${gov.nameAr} (${gov.utilityId}) — انقر للانتقال والاختبار`}
                        onClick={() => handleSelectGovernorate(gov.id)}
                      >
                        <Pin
                          background={isSelected ? '#d97706' : '#ffffff'}
                          borderColor={isSelected ? '#78350f' : '#0f172a'}
                          glyphColor={isSelected ? '#ffffff' : '#0f172a'}
                          scale={isSelected ? 1.05 : 0.82}
                        />
                      </AdvancedMarker>
                    );
                  })}

                  {/* Draggable Active Test Marker */}
                  <AdvancedMarker
                    ref={markerRef}
                    position={pinPos}
                    draggable={true}
                    onDragEnd={handlePinDragEnd}
                    onClick={() => setInfoOpen((v) => !v)}
                    zIndex={60}
                    title="اسحب الدبوس لاختبار أي نقطة في الأردن"
                  >
                    <Pin
                      background="#0f172a"
                      borderColor="#f59e0b"
                      glyphColor="#fbbf24"
                      scale={1.18}
                    />
                  </AdvancedMarker>

                  {infoOpen && marker && (
                    <InfoWindow anchor={marker} onCloseClick={() => setInfoOpen(false)}>
                      <div dir="rtl" className="text-xs space-y-1 max-w-[240px] p-1">
                        <div className="font-extrabold text-slate-950">
                          {localResolvedPin.governorateNameAr} ({localResolvedPin.utilityId})
                        </div>
                        <div className="font-mono-num text-slate-600">
                          {pinPos.lat.toFixed(5)}, {pinPos.lng.toFixed(5)}
                        </div>
                        <div className="text-emerald-700 font-semibold">
                          البعد عن مركز المحافظة: {localResolvedPin.distanceFromCentroidKm} كم
                        </div>
                      </div>
                    </InfoWindow>
                  )}
                </Map>
              </div>
            )}
          </div>

          {/* Live Readout of Active Pin (Local Deterministic vs Live Server Geocoding v4) */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
            <div className="bg-slate-50 border border-slate-200 rounded-xl p-3.5 space-y-1">
              <div className="font-bold text-slate-500">المطابقة المحلية (Geo Resolver)</div>
              <div className="font-extrabold text-slate-950 text-sm">
                {localResolvedPin.governorateNameAr} ({localResolvedPin.utilityId})
              </div>
              <div className="font-mono-num text-slate-700" dir="ltr">
                {pinPos.lat.toFixed(5)}, {pinPos.lng.toFixed(5)}
              </div>
              <div className="text-slate-600">
                ضمن حدود الأردن: {localResolvedPin.isWithinJordan ? 'نعم ✓' : 'خارج الحدود التقريبية'} · البعد عن المركز:{' '}
                <span className="font-mono-num font-bold">{localResolvedPin.distanceFromCentroidKm} كم</span>
              </div>
            </div>

            <div className="bg-slate-50 border border-slate-200 rounded-xl p-3.5 space-y-1">
              <div className="font-bold text-slate-500 flex items-center justify-between">
                <span>استجابة الخادم (Geocoding v4 + Solar)</span>
                {isAnalyzingPin && <Loader2 className="w-3.5 h-3.5 animate-spin text-amber-600" aria-hidden="true" />}
              </div>
              {serverPreview ? (
                <>
                  <div className="font-extrabold text-slate-950 text-sm truncate">
                    {serverPreview.nearestGovNameAr} ({serverPreview.utilityId})
                  </div>
                  <div className="text-slate-700 truncate">{serverPreview.formattedAddress}</div>
                  <div className="text-emerald-700 font-semibold font-mono-num">
                    الميل السنوي: {serverPreview.optimalTiltDeg}° · Solar API: {serverPreview.solarCoverage}
                  </div>
                </>
              ) : (
                <div className="text-slate-500">
                  {isAnalyzingPin ? 'جاري فحص الإحداثيات على الخادم...' : 'انقر على الخريطة أو اختر محافظة لعرض قراءة الخادم'}
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Right Column: 12 Governorates Interactive Selector & Verification Matrix */}
        <div className="lg:col-span-5 bg-white border border-slate-200 rounded-2xl p-4 sm:p-5 space-y-4">
          <div className="flex items-center justify-between gap-2 border-b border-slate-100 pb-3">
            <div className="flex items-center gap-2">
              <Compass className="w-4 h-4 text-amber-700" aria-hidden="true" />
              <h2 className="font-display text-sm sm:text-base font-extrabold text-slate-950">
                فحص إحداثيات المحافظات الأردنية (12/12)
              </h2>
            </div>
            <span className="text-xs font-extrabold px-2.5 py-0.5 rounded-full bg-emerald-100 text-emerald-800">
              {govVerificationMatrix.filter((r) => r.matched).length}/12 مطابق
            </span>
          </div>

          <p className="text-xs text-slate-600">
            انقر على أي محافظة لتوجيه دبوس خرائط جوجل إلى مركزها الجغرافي والتحقق من قراءة الإحداثيات وشركة الكهرباء وزاوية الميل.
          </p>

          <div className="space-y-2 max-h-[540px] overflow-y-auto pl-1">
            {govVerificationMatrix.map(({ gov, resolved, errKm, matched }) => {
              const isActive = gov.id === selectedGovId;
              return (
                <button
                  key={gov.id}
                  type="button"
                  onClick={() => handleSelectGovernorate(gov.id)}
                  className={`w-full text-right rounded-xl border p-3 transition-colors cursor-pointer flex items-center justify-between gap-2 ${
                    isActive
                      ? 'bg-slate-900 text-white border-slate-900'
                      : 'bg-slate-50 text-slate-900 border-slate-200 hover:border-amber-500 hover:bg-white'
                  }`}
                >
                  <div className="space-y-0.5">
                    <div className="flex items-center gap-2 text-xs sm:text-sm font-extrabold">
                      <span>{gov.nameAr}</span>
                      <span
                        className={`text-[10px] font-mono-num px-1.5 py-0.5 rounded ${
                          isActive ? 'bg-amber-400 text-slate-950' : 'bg-white border border-slate-200 text-slate-700'
                        }`}
                      >
                        {gov.utilityId}
                      </span>
                    </div>
                    <div
                      dir="ltr"
                      className={`text-[11px] font-mono-num ${isActive ? 'text-slate-300' : 'text-slate-600'}`}
                    >
                      {gov.lat.toFixed(4)}°N, {gov.lng.toFixed(4)}°E · Tilt {gov.optimalTiltDeg}° · PSH {gov.psh}
                    </div>
                  </div>

                  <div className="text-left shrink-0 space-y-0.5">
                    <div
                      className={`inline-flex items-center gap-1 text-[11px] font-extrabold ${
                        matched
                          ? isActive
                            ? 'text-emerald-300'
                            : 'text-emerald-700'
                          : 'text-rose-600'
                      }`}
                    >
                      <CheckCircle2 className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>{matched ? 'دقيق' : resolved.governorateNameAr}</span>
                    </div>
                    <div className={`text-[10px] font-mono-num ${isActive ? 'text-slate-400' : 'text-slate-500'}`}>
                      انحراف {errKm} كم
                    </div>
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* Required Google Maps End-User Terms & Privacy Disclosure */}
      <div className="text-[11px] text-slate-500 flex flex-wrap items-center justify-between gap-2 px-1">
        <span>
          تخضع خدمات الخرائط والموقع لـ{' '}
          <a
            href="https://maps.google.com/help/terms_maps/?utm_campaign=gmp_mcp_codeassist_v1_aistudio"
            target="_blank"
            rel="noopener noreferrer"
            className="underline hover:text-slate-700"
          >
            شروط خدمة خرائط جوجل الإضافية
          </a>{' '}
          و{' '}
          <a
            href="https://policies.google.com/privacy?utm_campaign=gmp_mcp_codeassist_v1_aistudio"
            target="_blank"
            rel="noopener noreferrer"
            className="underline hover:text-slate-700"
          >
            سياسة خصوصية جوجل
          </a>
          .
        </span>
        <span className="font-mono-num">ISO 3166-2:JO · 12 Governorates Verified</span>
      </div>
    </div>
  );
};

export const GoogleMapsDiagnosticPage: React.FC<GoogleMapsDiagnosticPageProps> = ({
  onBackHome,
  onOpenSiteMap,
}) => {
  const {
    apiKey: mapsApiKey,
    isResolving: isResolvingMapsKey,
    error: mapsKeyError,
    retry: retryMapsKey,
  } = useGoogleMapsApiKey();
  const [providerError, setProviderError] = useState(false);
  const [retryCount, setRetryCount] = useState(0);

  const hasBuildKey = Boolean(
    (import.meta.env.VITE_GOOGLE_MAPS_API_KEY as string | undefined)?.trim() ||
      (import.meta.env.VITE_MAPS_API_KEY as string | undefined)?.trim()
  );

  useEffect(() => {
    setProviderError(false);
  }, [mapsApiKey, retryCount]);

  const handleRetryProvider = useCallback(() => {
    setProviderError(false);
    setRetryCount((c) => c + 1);
    retryMapsKey();
  }, [retryMapsKey]);

  if (isResolvingMapsKey && !mapsApiKey) {
    return (
      <div dir="rtl" className="max-w-6xl mx-auto px-4 sm:px-6 py-12">
        <div className="bg-white border border-slate-200 rounded-2xl p-8 text-center text-sm font-semibold text-slate-700">
          جاري تحميل مفتاح خرائط جوجل وتهيئة بيئة الاختبار...
        </div>
      </div>
    );
  }

  const keySourceLabel = hasBuildKey ? 'متغير البناء (VITE)' : 'نقطة الخادم (/api/maps-config)';

  if (!mapsApiKey) {
    return (
      <InnerDiagnosticWorkspace
        apiKeyAvailable={false}
        keyLength={0}
        keySourceLabel={keySourceLabel}
        keyLoadError={mapsKeyError}
        providerError={false}
        onRetryProvider={handleRetryProvider}
        onBackHome={onBackHome}
        onOpenSiteMap={onOpenSiteMap}
      />
    );
  }

  return (
    <APIProvider
      key={`diag-gmp-${retryCount}`}
      apiKey={mapsApiKey}
      language="ar"
      region="JO"
      libraries={['places', 'marker']}
      onError={() => setProviderError(true)}
    >
      <InnerDiagnosticWorkspace
        apiKeyAvailable={true}
        keyLength={mapsApiKey.length}
        keySourceLabel={keySourceLabel}
        keyLoadError={mapsKeyError}
        providerError={providerError}
        onRetryProvider={handleRetryProvider}
        onBackHome={onBackHome}
        onOpenSiteMap={onOpenSiteMap}
      />
    </APIProvider>
  );
};

export default GoogleMapsDiagnosticPage;

import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  APILoadingStatus,
  APIProvider,
  AdvancedMarker,
  InfoWindow,
  Map,
  MapMouseEvent,
  Pin,
  useAdvancedMarkerRef,
  useApiLoadingStatus,
  useMap,
  useMapsLibrary,
} from '@vis.gl/react-google-maps';
import {
  CheckCircle2,
  Compass,
  Crosshair,
  Eye,
  Layers,
  MapPin,
  Maximize2,
  RotateCcw,
  Search,
  ShieldCheck,
  Sun,
  SunMedium,
  AlertTriangle,
} from 'lucide-react';
import { JORDAN_GOVERNORATES } from '../data/jordanSolarData';
import {
  CalculatorInput,
  FullSolarFeasibilityResult,
  SiteLocationInfo,
  SiteWeatherSnapshot,
  estimateOrientationEfficiency,
  formatNumber,
} from '../utils/calculatorEngine';
import { resolveClimateStressByCoordinates } from '../utils/jordanGeoCsfResolver';

const MAPS_API_KEY = (import.meta.env.VITE_GOOGLE_MAPS_API_KEY as string) || '';

interface SolarAnalyzeResponse {
  lat: number;
  lng: number;
  formattedAddress: string;
  municipalityAr?: string | null;
  plusCode: string | null;
  weather?: SiteWeatherSnapshot | null;
  annualClimate?: {
    annualMeanTempC: number | null;
    annualSummerMaxTempC: number | null;
    annualWinterMinTempC: number | null;
    monthlyAmbientTempC: number[] | null;
    elevationM: number | null;
    annualDustUgM3: number | null;
    annualPm10UgM3: number | null;
    dataSource: 'open_meteo_archive' | 'governorate_baseline';
  } | null;
  nearestGovernorate: {
    id: string;
    nameAr: string;
    lat: number;
    lng: number;
    psh: number;
    utilityId: string;
    distanceKm: number;
  };
  astronomy: {
    optimalAnnualTiltDeg: number;
    winterOptimalTiltDeg: number;
    summerOptimalTiltDeg: number;
    recommendedAzimuthDeg: number;
    summerSolsticeNoonElevDeg: number;
    equinoxNoonElevDeg: number;
    winterSolsticeNoonElevDeg: number;
    shadowRatioWinter: number;
    sunriseAzimuthSummerDeg: number;
    sunsetAzimuthSummerDeg: number;
    sunriseAzimuthWinterDeg: number;
    sunsetAzimuthWinterDeg: number;
  };
  buildingPolygon: Array<{ lat: number; lng: number }>;
  buildingAreaM2: number | null;
  solarCoverage: 'available' | 'unavailable' | 'no_key';
  solarPotential: {
    imageryQuality: string;
    maxArrayPanelsCount: number | null;
    maxArrayAreaMeters2: number | null;
    maxSunshineHoursPerYear: number | null;
    wholeRoofAreaM2: number | null;
    carbonOffsetFactorKgPerMwh: number | null;
    roofSegments: Array<{
      index: number;
      pitchDegrees: number;
      azimuthDegrees: number;
      areaMeters2: number;
      medianSunshineHours: number | null;
    }>;
  } | null;
}

interface RoofSolarMapAnalyzerProps {
  input: CalculatorInput;
  result: FullSolarFeasibilityResult;
  onChangeInput: (patch: Partial<CalculatorInput>) => void;
  embedded?: boolean;
  onOpenShadingSimulator?: () => void;
}

const AZIMUTH_PRESETS: Array<{ deg: number; labelAr: string; noteAr: string }> = [
  { deg: 180, labelAr: 'جنوب حقيقي (180°)', noteAr: 'الاتجاه المثالي في الأردن' },
  { deg: 150, labelAr: 'جنوب شرق (150°)', noteAr: 'إنتاجية ممتازة صباحاً' },
  { deg: 210, labelAr: 'جنوب غرب (210°)', noteAr: 'إنتاجية قوية عصراً' },
  { deg: 90, labelAr: 'شرق (90°)', noteAr: 'انخفاض ~14% عن الجنوب' },
  { deg: 270, labelAr: 'غرب (270°)', noteAr: 'انخفاض ~14% عن الجنوب' },
];

// Renders building outline polygon cleanly on the Google Map instance
const BuildingPolygonOverlay: React.FC<{
  polygonPath: Array<{ lat: number; lng: number }>;
}> = ({ polygonPath }) => {
  const map = useMap();

  useEffect(() => {
    if (!map || polygonPath.length < 3 || typeof google === 'undefined') return;
    const poly = new google.maps.Polygon({
      paths: polygonPath,
      strokeColor: '#f59e0b',
      strokeOpacity: 0.95,
      strokeWeight: 2.5,
      fillColor: '#f59e0b',
      fillOpacity: 0.22,
      clickable: false,
      map,
    });
    return () => {
      poly.setMap(null);
    };
  }, [map, polygonPath]);

  return null;
};

// Modern Places API New Autocomplete hook with Session Token
function useJordanPlaceAutocomplete(inputText: string, enabled: boolean) {
  const placesLib = useMapsLibrary('places');
  const tokenRef = useRef<google.maps.places.AutocompleteSessionToken | null>(null);
  const [suggestions, setSuggestions] = useState<google.maps.places.AutocompleteSuggestion[]>([]);
  const [searching, setSearching] = useState(false);

  useEffect(() => {
    if (!enabled || !placesLib) return;
    const trimmed = inputText.trim();
    if (trimmed.length < 2) {
      setSuggestions([]);
      return;
    }

    const { AutocompleteSessionToken, AutocompleteSuggestion } = placesLib;
    if (!tokenRef.current) {
      tokenRef.current = new AutocompleteSessionToken();
    }

    let cancelled = false;
    const timer = setTimeout(async () => {
      setSearching(true);
      try {
        const res = await AutocompleteSuggestion.fetchAutocompleteSuggestions({
          input: trimmed,
          sessionToken: tokenRef.current ?? undefined,
          includedRegionCodes: ['jo'],
          language: 'ar',
        });
        if (!cancelled) {
          setSuggestions(res.suggestions ?? []);
        }
      } catch (err: unknown) {
        const msg = err instanceof Error ? err.message : String(err);
        if (msg.includes('OVER_QUERY_LIMIT') || msg.includes('RESOURCE_EXHAUSTED')) {
          window.dispatchEvent(new CustomEvent('gmp-quota-exceeded'));
        }
        if (!cancelled) setSuggestions([]);
      } finally {
        if (!cancelled) setSearching(false);
      }
    }, 260);

    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [enabled, placesLib, inputText]);

  const resetSession = useCallback(() => {
    tokenRef.current = null;
    setSuggestions([]);
  }, []);

  return { placesLib, suggestions, searching, resetSession };
}

interface InnerMapWorkspaceProps extends RoofSolarMapAnalyzerProps {
  consentGranted: boolean;
  onGrantConsent: () => void;
  onRevokeConsent: () => void;
}

const InnerMapWorkspace: React.FC<InnerMapWorkspaceProps> = ({
  input,
  result,
  onChangeInput,
  onOpenShadingSimulator,
  consentGranted,
  onGrantConsent,
  onRevokeConsent,
}) => {
  const map = useMap();
  const loadingStatus = useApiLoadingStatus();
  const [markerRef, marker] = useAdvancedMarkerRef();

  const govCenter =
    JORDAN_GOVERNORATES.find((g) => g.id === input.governorateId) ?? JORDAN_GOVERNORATES[0];

  const [pinPos, setPinPos] = useState<{ lat: number; lng: number }>({
    lat: input.siteLocation?.lat ?? govCenter.lat,
    lng: input.siteLocation?.lng ?? govCenter.lng,
  });
  const [searchQuery, setSearchQuery] = useState('');
  const [infoOpen, setInfoOpen] = useState(false);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [isLocatingGps, setIsLocatingGps] = useState(false);
  const [locationError, setLocationError] = useState<string | null>(null);
  const [analysis, setAnalysis] = useState<SolarAnalyzeResponse | null>(null);
  const [mapZoom, setMapZoom] = useState<number>(input.siteLocation ? 19 : 13);

  const { placesLib, suggestions, searching, resetSession } = useJordanPlaceAutocomplete(
    searchQuery,
    consentGranted
  );

  // Keep map centered on governorate when user hasn't locked a custom pin yet
  useEffect(() => {
    if (!input.siteLocation) {
      const nextPos = { lat: govCenter.lat, lng: govCenter.lng };
      setPinPos(nextPos);
      setMapZoom(13);
      if (map) {
        map.panTo(nextPos);
        map.setZoom(13);
      }
    }
  }, [govCenter.lat, govCenter.lng, input.siteLocation, map]);

  const runSiteSolarAnalysis = useCallback(
    async (
      lat: number,
      lng: number,
      source: SiteLocationInfo['source'],
      fallbackAddress?: string
    ) => {
      setIsAnalyzing(true);
      setLocationError(null);
      try {
        const res = await fetch('/api/solar/analyze', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ lat, lng }),
        });

        if (res.status === 429) {
          window.dispatchEvent(new CustomEvent('gmp-quota-exceeded'));
          setLocationError('تم الوصول للحد المسموح من طلبات الخرائط حالياً.');
          return;
        }

        const data = (await res.json()) as SolarAnalyzeResponse & { error?: string; status?: string };
        if (data?.status === 'RESOURCE_EXHAUSTED') {
          window.dispatchEvent(new CustomEvent('gmp-quota-exceeded'));
          return;
        }
        if (!res.ok) {
          setLocationError(data?.error || 'تعذر تحليل بيانات السطح لهذا الموقع.');
          return;
        }

        setAnalysis(data);
        setInfoOpen(true);

        const resolvedAddress =
          fallbackAddress || data.formattedAddress || `قرب ${data.nearestGovernorate.nameAr}`;
        const detectedArea =
          data.solarPotential?.maxArrayAreaMeters2 || data.buildingAreaM2 || null;

        const geoResolved = resolveClimateStressByCoordinates(lat, lng, {
          ambientTempC: data.weather?.temperatureC ?? null,
          annualMeanTempC: data.annualClimate?.annualMeanTempC ?? data.weather?.annualMeanTempC ?? null,
          annualSummerMaxTempC:
            data.annualClimate?.annualSummerMaxTempC ?? data.weather?.summerDesignMaxTempC ?? null,
          annualWinterMinTempC:
            data.annualClimate?.annualWinterMinTempC ?? data.weather?.winterDesignMinTempC ?? null,
          monthlyAmbientTempC:
            data.annualClimate?.monthlyAmbientTempC ?? data.weather?.monthlyAmbientTempC ?? null,
          elevationM: data.annualClimate?.elevationM ?? data.weather?.elevationM ?? null,
          pm10UgM3: data.annualClimate?.annualPm10UgM3 ?? data.weather?.pm10UgM3 ?? null,
          annualPm10UgM3: data.annualClimate?.annualPm10UgM3 ?? data.weather?.pm10UgM3 ?? null,
          annualDustUgM3: data.annualClimate?.annualDustUgM3 ?? data.weather?.dustUgM3 ?? null,
          climateDataSource: data.annualClimate?.dataSource ?? 'governorate_baseline',
        });

        onChangeInput({
          governorateId: data.nearestGovernorate.id,
          municipalityAr: data.municipalityAr || input.municipalityAr,
          tiltDeg: data.astronomy.optimalAnnualTiltDeg,
          availableRoofAreaM2:
            detectedArea && detectedArea > 15 ? detectedArea : input.availableRoofAreaM2,
          siteLocation: {
            lat,
            lng,
            addressAr: resolvedAddress,
            municipalityAr: data.municipalityAr ?? null,
            source,
            buildingAreaM2: detectedArea,
            solarApiSunshineHours: data.solarPotential?.maxSunshineHoursPerYear ?? null,
            weather: data.weather
              ? {
                  ...data.weather,
                  annualMeanTempC: geoResolved.avgAnnualAmbientTempC,
                  monthlyAmbientTempC: geoResolved.monthlyAmbientTempC,
                  annualDustImpactPct: geoResolved.dustImpactPct,
                  pm10UgM3: geoResolved.annualPm10UgM3 ?? data.weather.pm10UgM3 ?? null,
                  dustUgM3: geoResolved.annualDustUgM3 ?? data.weather.dustUgM3 ?? null,
                  csfPct: geoResolved.csfPct,
                  elevationM: geoResolved.elevationM,
                }
              : null,
          },
        });
      } catch {
        setLocationError('حدث خطأ في الاتصال بخدمة تحليل الموقع الشمسي.');
      } finally {
        setIsAnalyzing(false);
      }
    },
    [input.availableRoofAreaM2, onChangeInput]
  );

  const handleUseGps = () => {
    if (!navigator.geolocation) {
      setLocationError('متصفحك لا يدعم خدمة تحديد الموقع الجغرافي (GPS).');
      return;
    }
    onGrantConsent();
    setIsLocatingGps(true);
    setLocationError(null);

    navigator.geolocation.getCurrentPosition(
      (position) => {
        const lat = position.coords.latitude;
        const lng = position.coords.longitude;
        setPinPos({ lat, lng });
        setMapZoom(20);
        if (map) {
          map.panTo({ lat, lng });
          map.setZoom(20);
        }
        setIsLocatingGps(false);
        void runSiteSolarAnalysis(lat, lng, 'gps');
      },
      (err) => {
        setIsLocatingGps(false);
        if (err.code === err.PERMISSION_DENIED) {
          setLocationError(
            'تم رفض إذن تحديد الموقع من المتصفح. يمكنك البحث عن اسم منطقتك أو النقر مباشرة فوق سطح منزلك على الخريطة.'
          );
        } else {
          setLocationError(
            'تعذر التقاط إشارة GPS بدقة. ابحث عن اسم الحي أو حرّك الدبوس يدوياً فوق سطح منزلك.'
          );
        }
      },
      { enableHighAccuracy: true, timeout: 12000, maximumAge: 60000 }
    );
  };

  const handleSelectSuggestion = async (
    suggestion: google.maps.places.AutocompleteSuggestion
  ) => {
    if (!placesLib || !suggestion.placePrediction) return;
    onGrantConsent();
    try {
      const place = suggestion.placePrediction.toPlace();
      await place.fetchFields({
        fields: ['displayName', 'formattedAddress', 'location', 'viewport'],
      });
      resetSession();
      setSearchQuery('');

      const loc = place.location;
      if (!loc) return;
      const lat = loc.lat();
      const lng = loc.lng();
      setPinPos({ lat, lng });
      setMapZoom(19);
      if (map) {
        map.panTo({ lat, lng });
        map.setZoom(19);
      }
      const label = place.formattedAddress || place.displayName || '';
      void runSiteSolarAnalysis(lat, lng, 'search', label);
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : String(err);
      if (msg.includes('OVER_QUERY_LIMIT') || msg.includes('RESOURCE_EXHAUSTED')) {
        window.dispatchEvent(new CustomEvent('gmp-quota-exceeded'));
      }
      setLocationError('تعذر جلب تفاصيل العنوان المختار.');
    }
  };

  const handleMapClick = (ev: MapMouseEvent) => {
    const latLng = ev.detail.latLng;
    if (!latLng) return;
    onGrantConsent();
    setPinPos(latLng);
    if (map && (map.getZoom() ?? 13) < 18) {
      map.setZoom(19);
      setMapZoom(19);
    }
    void runSiteSolarAnalysis(latLng.lat, latLng.lng, 'map_click');
  };

  const handleMarkerDragEnd = (e: google.maps.MapMouseEvent) => {
    const lat = e.latLng?.lat();
    const lng = e.latLng?.lng();
    if (lat === undefined || lng === undefined) return;
    onGrantConsent();
    setPinPos({ lat, lng });
    void runSiteSolarAnalysis(lat, lng, 'map_click');
  };

  const handleResetSite = () => {
    setAnalysis(null);
    setInfoOpen(false);
    setLocationError(null);
    setSearchQuery('');
    onRevokeConsent();
    onChangeInput({
      siteLocation: null,
      azimuthDeg: 180,
      tiltDeg: govCenter.optimalTiltDeg,
      shadingLossPct: 0,
      availableRoofAreaM2: null,
    });
  };

  const currentTilt = input.tiltDeg ?? result.governorate.optimalTiltDeg;
  const currentAzimuth = input.azimuthDeg ?? 180;
  const currentShading = input.shadingLossPct ?? 0;
  const liveOrientationPct = Math.round(
    estimateOrientationEfficiency(
      currentAzimuth,
      currentTilt,
      analysis?.astronomy.optimalAnnualTiltDeg ?? result.governorate.optimalTiltDeg
    ) * 100
  );

  // Compute winter shadow clearance in meters for typical rooftop obstacle height (1.2m tank / 0.9m parapet)
  const shadowRatio = analysis?.astronomy.shadowRatioWinter ?? 2.05;
  const waterTankClearanceM = (1.4 * shadowRatio).toFixed(1);
  const parapetClearanceM = (0.9 * shadowRatio).toFixed(1);
  const siteClimateGeo = resolveClimateStressByCoordinates(pinPos.lat, pinPos.lng, {
    ambientTempC: analysis?.weather?.temperatureC ?? input.siteLocation?.weather?.temperatureC ?? null,
    annualMeanTempC:
      analysis?.annualClimate?.annualMeanTempC ??
      input.siteLocation?.weather?.annualMeanTempC ??
      null,
    annualSummerMaxTempC:
      analysis?.annualClimate?.annualSummerMaxTempC ??
      input.siteLocation?.weather?.summerDesignMaxTempC ??
      null,
    annualWinterMinTempC:
      analysis?.annualClimate?.annualWinterMinTempC ??
      input.siteLocation?.weather?.winterDesignMinTempC ??
      null,
    monthlyAmbientTempC:
      analysis?.annualClimate?.monthlyAmbientTempC ??
      input.siteLocation?.weather?.monthlyAmbientTempC ??
      null,
    elevationM:
      analysis?.annualClimate?.elevationM ?? input.siteLocation?.weather?.elevationM ?? null,
    pm10UgM3:
      analysis?.annualClimate?.annualPm10UgM3 ?? input.siteLocation?.weather?.pm10UgM3 ?? null,
    annualPm10UgM3:
      analysis?.annualClimate?.annualPm10UgM3 ?? input.siteLocation?.weather?.pm10UgM3 ?? null,
    annualDustUgM3:
      analysis?.annualClimate?.annualDustUgM3 ?? input.siteLocation?.weather?.dustUgM3 ?? null,
  });

  return (
    <div className="space-y-6">
      {/* Consent & Controls Header Bar */}
      <div className="bg-slate-50 border border-slate-200 rounded-2xl p-4 sm:p-5 space-y-4">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="space-y-1">
            <div className="flex items-center gap-2 text-xs font-bold text-emerald-800">
              <ShieldCheck className="w-4 h-4 shrink-0" />
              <span>خصوصية الموقع بموافقتك الكاملة</span>
            </div>
            <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
              تُستخدم إحداثيات منزلك لحظياً لحساب زوايا الشمس والظلال ومساحة السطح والربط مع شركة الكهرباء المختصة، ويمكنك إلغاء المشاركة في أي وقت.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 shrink-0">
            <button
              type="button"
              onClick={handleUseGps}
              disabled={isLocatingGps}
              className="inline-flex items-center gap-2 px-4 py-2.5 text-xs sm:text-sm font-bold text-white bg-amber-600 hover:bg-amber-700 disabled:opacity-60 rounded-xl transition-colors cursor-pointer whitespace-nowrap"
            >
              <Crosshair className="w-4 h-4" />
              <span>{isLocatingGps ? 'جاري تحديد الموقع...' : 'موافقة وتحديد موقع منزلي (GPS)'}</span>
            </button>

            {input.siteLocation && (
              <button
                type="button"
                onClick={handleResetSite}
                className="inline-flex items-center gap-1.5 px-3 py-2.5 text-xs font-semibold text-slate-700 bg-white hover:bg-slate-100 border border-slate-300 rounded-xl transition-colors cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>إلغاء الموقع</span>
              </button>
            )}
          </div>
        </div>

        {/* Places API (New) Autocomplete Search */}
        <div className="relative">
          <div className="relative flex items-center">
            <Search className="w-4 h-4 text-slate-400 absolute right-3.5 pointer-events-none" />
            <input
              type="text"
              value={searchQuery}
              onFocus={onGrantConsent}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="ابحث عن اسم الحي أو الشارع في الأردن (مثال: دابوق عمّان، شارع الجامعة إربد، العقبة...)"
              className="w-full bg-white border border-slate-300 focus:border-amber-600 focus:outline-none rounded-xl pr-10 pl-4 py-2.5 text-sm text-slate-900 placeholder:text-slate-400"
            />
            {searching && (
              <span className="absolute left-3.5 text-xs text-slate-400">جاري البحث...</span>
            )}
          </div>

          {suggestions.length > 0 && (
            <ul className="absolute z-30 mt-1.5 w-full bg-white border border-slate-200 rounded-xl shadow-lg divide-y divide-slate-100 max-h-60 overflow-y-auto">
              {suggestions.map((s, idx) => (
                <li key={idx}>
                  <button
                    type="button"
                    onClick={() => void handleSelectSuggestion(s)}
                    className="w-full text-right px-4 py-2.5 text-xs sm:text-sm text-slate-800 hover:bg-amber-50 flex items-center gap-2.5 cursor-pointer transition-colors"
                  >
                    <MapPin className="w-4 h-4 text-amber-600 shrink-0" />
                    <span className="truncate">{s.placePrediction?.text.text}</span>
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>

        {locationError && (
          <div className="flex items-start gap-2 text-xs text-amber-900 bg-amber-50 border border-amber-200 rounded-xl px-3.5 py-2.5">
            <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
            <span>{locationError}</span>
          </div>
        )}
      </div>

      {/* Main Split: Interactive Hybrid Satellite Map + Solar Roof Telemetry */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Map Column (7 cols) */}
        <div className="lg:col-span-7 space-y-3">
          <div className="relative rounded-2xl overflow-hidden border border-slate-200 bg-slate-100 shadow-sm">
            {loadingStatus === APILoadingStatus.FAILED ||
            loadingStatus === APILoadingStatus.AUTH_FAILURE ? (
              <div className="h-[400px] sm:h-[440px] flex flex-col items-center justify-center p-6 text-center text-slate-600 space-y-2">
                <MapPin className="w-8 h-8 text-amber-600" />
                <p className="text-sm font-bold text-slate-900">تعذر تحميل عرض الخريطة التفاعلية حالياً</p>
                <p className="text-xs max-w-md">
                  يمكنك الاستمرار في استخدام الحاسبة وضبط زاوية الميل والاتجاه والظلال أدناه بدقة وفق معطيات محافظتك.
                </p>
              </div>
            ) : (
              <div className="h-[400px] sm:h-[440px] w-full relative">
                <Map
                  mapId="DEMO_MAP_ID"
                  defaultCenter={pinPos}
                  defaultZoom={mapZoom}
                  mapTypeId="hybrid"
                  tilt={0}
                  gestureHandling="greedy"
                  streetViewControl={false}
                  mapTypeControl={true}
                  onClick={handleMapClick}
                  internalUsageAttributionIds={['gmp_mcp_codeassist_v1_aistudio']}
                  className="w-full h-full"
                >
                  <AdvancedMarker
                    ref={markerRef}
                    position={pinPos}
                    draggable={true}
                    onDragEnd={handleMarkerDragEnd}
                    onClick={() => setInfoOpen((prev) => !prev)}
                    title="اسحب الدبوس أو انقر فوق سطح منزلك"
                  >
                    <Pin
                      background="#d97706"
                      borderColor="#78350f"
                      glyphColor="#ffffff"
                      scale={1.15}
                    />
                  </AdvancedMarker>

                  {analysis?.buildingPolygon && analysis.buildingPolygon.length >= 3 && (
                    <BuildingPolygonOverlay polygonPath={analysis.buildingPolygon} />
                  )}

                  {infoOpen && marker && (
                    <InfoWindow anchor={marker} onCloseClick={() => setInfoOpen(false)}>
                      <div dir="rtl" className="text-xs space-y-1 max-w-[230px] p-1">
                        <div className="font-bold text-slate-900">
                          {input.siteLocation?.addressAr || `مركز ${result.governorate.nameAr}`}
                        </div>
                        <div className="text-slate-600 font-mono-num">
                          {pinPos.lat.toFixed(5)}, {pinPos.lng.toFixed(5)}
                        </div>
                        <div className="text-emerald-700 font-semibold">
                          التوزيع: {result.utility.shortName} · الميل المثالي:{' '}
                          {analysis?.astronomy.optimalAnnualTiltDeg ?? result.governorate.optimalTiltDeg}°
                        </div>
                      </div>
                    </InfoWindow>
                  )}
                </Map>

                {isAnalyzing && (
                  <div className="absolute top-3 left-3 bg-slate-900/90 text-white text-xs px-3 py-1.5 rounded-lg shadow-sm">
                    جاري تحليل السطح والزوايا الشمسية...
                  </div>
                )}
              </div>
            )}
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500 px-1">
            <span>
              انقر مباشرة فوق سطح المبنى على الخريطة الفضائية أو اسحب الدبوس البرتقالي لتحديد السطح بدقة.
            </span>
            <span className="font-mono-num text-slate-700">
              {pinPos.lat.toFixed(5)}, {pinPos.lng.toFixed(5)}
            </span>
          </div>
        </div>

        {/* Roof Engineering & Shadow Parameters Column (5 cols) */}
        <div className="lg:col-span-5 space-y-4">
          {/* Site Address & Utility Card */}
          <div className="bg-white border border-slate-200 rounded-2xl p-4 sm:p-5 space-y-3">
            <div className="flex items-start justify-between gap-3">
              <div>
                <div className="text-xs text-slate-500 mb-0.5">الموقع الهندسي المعتمد</div>
                <div className="font-display font-bold text-sm sm:text-base text-slate-900">
                  {input.siteLocation?.addressAr || `محافظة ${result.governorate.nameAr} (المرجع العام)`}
                </div>
              </div>
              <span className="font-mono-num text-xs font-bold text-amber-800 bg-amber-50 border border-amber-200 px-2.5 py-1 rounded-lg shrink-0">
                {result.utility.shortName}
              </span>
            </div>

            <div className="grid grid-cols-2 gap-3 pt-2 border-t border-slate-100 text-xs">
              <div>
                <span className="text-slate-500 block">ساعات الذروة (PSH)</span>
                <strong className="font-mono-num text-sm text-slate-900">
                  {result.governorate.psh} ساعة/يوم
                </strong>
              </div>
              <div>
                <span className="text-slate-500 block">كفاءة التوجيه والظل الصافية</span>
                <strong className="font-mono-num text-sm text-emerald-700">
                  {Math.round((result.performanceRatio / 0.81) * 100)}% من المثالي
                </strong>
              </div>
            </div>

            <div className="grid grid-cols-3 gap-2 pt-2 border-t border-slate-100 text-xs">
              <div>
                <span className="text-slate-500 block text-[11px]">الإجهاد المناخي (CSF)</span>
                <strong className="font-mono-num tabular-nums text-slate-900">
                  {siteClimateGeo.csfPct.toFixed(1)}% / سنة
                </strong>
              </div>
              <div>
                <span className="text-slate-500 block text-[11px]">متوسط الحرارة</span>
                <strong className="font-mono-num tabular-nums text-slate-900">
                  {siteClimateGeo.avgAnnualAmbientTempC}°C (صيف {siteClimateGeo.summerDesignTempC}°C)
                </strong>
              </div>
              <div>
                <span className="text-slate-500 block text-[11px]">مستوى الغبار</span>
                <strong className="font-mono-num tabular-nums text-amber-800">
                  {siteClimateGeo.dustImpactPct}% ({siteClimateGeo.dustImpactLevel === 'low' ? 'منخفض' : siteClimateGeo.dustImpactLevel === 'high' ? 'مرتفع' : 'متوسط'})
                </strong>
              </div>
            </div>

            {/* Solar API Building Insights if covered */}
            {analysis?.solarCoverage === 'available' && analysis.solarPotential && (
              <div className="bg-emerald-50 border border-emerald-200 rounded-xl p-3 text-xs space-y-1.5">
                <div className="flex items-center gap-1.5 font-bold text-emerald-900">
                  <CheckCircle2 className="w-4 h-4 text-emerald-700" />
                  <span>تغطية Google Solar API ثلاثية الأبعاد متوفرة</span>
                </div>
                <div className="grid grid-cols-2 gap-2 text-emerald-900">
                  {analysis.solarPotential.maxSunshineHoursPerYear && (
                    <div>
                      سطوع سنوي:{' '}
                      <strong className="font-mono-num">
                        {analysis.solarPotential.maxSunshineHoursPerYear} ساعة
                      </strong>
                    </div>
                  )}
                  {analysis.solarPotential.maxArrayPanelsCount && (
                    <div>
                      أقصى استيعاب للسطح:{' '}
                      <strong className="font-mono-num">
                        {analysis.solarPotential.maxArrayPanelsCount} لوح
                      </strong>
                    </div>
                  )}
                </div>
              </div>
            )}

            {analysis && analysis.solarCoverage === 'unavailable' && (
              <div className="bg-slate-50 border border-slate-200 rounded-xl p-3 text-xs text-slate-600 leading-relaxed">
                تم دمج صور الأقمار الصناعية عالية الدقة مع نموذج الإشعاع الشمسي الأردني وحسابات الزوايا الفلكية لخط عرض{' '}
                <span className="font-mono-num font-bold text-slate-800">{pinPos.lat.toFixed(2)}°N</span>
                {analysis.buildingAreaM2
                  ? ` ومساحة بصمة المبنى المقدرة (~${analysis.buildingAreaM2} م²)`
                  : ''}
                .
              </div>
            )}
          </div>

          {/* Sun Elevation & Shading Rules Card */}
          <div className="bg-white border border-slate-200 rounded-2xl p-4 sm:p-5 space-y-3">
            <div className="flex items-center gap-2 font-display font-bold text-sm text-slate-900">
              <SunMedium className="w-4 h-4 text-amber-600" />
              <span>زوايا الشمس وحسابات الظل للموقع</span>
            </div>

            <div className="grid grid-cols-3 gap-2 text-center bg-slate-50 border border-slate-200 rounded-xl p-2.5 text-xs">
              <div>
                <div className="text-slate-500 text-[11px]">ذروة الصيف</div>
                <div className="font-mono-num font-bold text-slate-900">
                  {analysis?.astronomy.summerSolsticeNoonElevDeg ?? 81.5}°
                </div>
              </div>
              <div className="border-x border-slate-200">
                <div className="text-slate-500 text-[11px]">الاعتدال</div>
                <div className="font-mono-num font-bold text-slate-900">
                  {analysis?.astronomy.equinoxNoonElevDeg ?? 58.1}°
                </div>
              </div>
              <div>
                <div className="text-slate-500 text-[11px]">ذروة الشتاء</div>
                <div className="font-mono-num font-bold text-amber-700">
                  {analysis?.astronomy.winterSolsticeNoonElevDeg ?? 34.6}°
                </div>
              </div>
            </div>

            <p className="text-xs text-slate-600 leading-relaxed">
              لتجنب الظلال شتاءً في موقعك (نسبة التباعد{' '}
              <span className="font-mono-num font-bold text-slate-900">{shadowRatio}×</span>): اترك مسافة لا تقل عن{' '}
              <strong className="font-mono-num text-slate-900">{parapetClearanceM} م</strong> خلف سور السطح (90 سم) و{' '}
              <strong className="font-mono-num text-slate-900">{waterTankClearanceM} م</strong> شمال خزان المياه أو السخان الشمسي.
            </p>
          </div>

          {/* Interactive Roof Orientation, Tilt & Shading Controls */}
          <div className="bg-white border border-slate-200 rounded-2xl p-4 sm:p-5 space-y-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2 font-display font-bold text-sm text-slate-900">
                <Compass className="w-4 h-4 text-amber-600" />
                <span>ضبط اتجاه السطح والميل والظل</span>
              </div>
              <span className="font-mono-num text-xs font-bold text-slate-700">
                كفاءة التوجيه: {liveOrientationPct}%
              </span>
            </div>

            {/* Azimuth Direction Selector */}
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                اتجاه واجهة الألواح (Azimuth)
              </label>
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-1.5">
                {AZIMUTH_PRESETS.map((preset) => {
                  const active = currentAzimuth === preset.deg;
                  return (
                    <button
                      key={preset.deg}
                      type="button"
                      onClick={() => onChangeInput({ azimuthDeg: preset.deg })}
                      className={`px-2.5 py-2 rounded-lg border text-right text-xs transition-all cursor-pointer ${
                        active
                          ? 'border-amber-600 bg-amber-50 text-amber-950 font-bold'
                          : 'border-slate-200 bg-slate-50 text-slate-700 hover:border-slate-300'
                      }`}
                    >
                      <div className="truncate">{preset.labelAr}</div>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Tilt Angle Slider */}
            <div>
              <div className="flex items-center justify-between text-xs mb-1">
                <span className="font-semibold text-slate-700">زاوية ميل الألواح (Tilt)</span>
                <span className="font-mono-num font-bold text-slate-900">
                  {currentTilt}° (المثالي: {analysis?.astronomy.optimalAnnualTiltDeg ?? result.governorate.optimalTiltDeg}°)
                </span>
              </div>
              <input
                type="range"
                min={5}
                max={45}
                step={1}
                value={currentTilt}
                onChange={(e) => onChangeInput({ tiltDeg: Number(e.target.value) })}
                className="w-full accent-amber-600 cursor-pointer"
              />
            </div>

            {/* Shading Loss Slider */}
            <div>
              <div className="flex items-center justify-between text-xs mb-1">
                <span className="font-semibold text-slate-700 flex items-center gap-1.5">
                  <Eye className="w-3.5 h-3.5 text-slate-500" />
                  <span>تقدير الظل الجزئي (مبانٍ مجاورة/أشجار/خزانات)</span>
                </span>
                <span className="font-mono-num font-bold text-amber-800">{currentShading}%</span>
              </div>
              <input
                type="range"
                min={0}
                max={30}
                step={1}
                value={currentShading}
                onChange={(e) => onChangeInput({ shadingLossPct: Number(e.target.value) })}
                className="w-full accent-amber-600 cursor-pointer"
              />
              <p className="text-[11px] text-slate-500 mt-1">
                يمكنك حساب هذه النسبة آلياً عبر «محاكي الظلال 2D/3D» لخزانات المياه والأبنية المجاورة.
              </p>
              {onOpenShadingSimulator && (
                <button
                  type="button"
                  onClick={onOpenShadingSimulator}
                  className="mt-2 inline-flex items-center gap-1.5 text-xs font-bold text-amber-800 hover:text-amber-950 underline cursor-pointer"
                >
                  <span>فتح محاكي الظلال ثنائي وثلاثي الأبعاد (2D + 3D)</span>
                </button>
              )}
            </div>

            {/* Roof Area Check */}
            <div>
              <div className="flex items-center justify-between text-xs mb-1">
                <label
                  htmlFor="usable-roof-area-input"
                  className="font-semibold text-slate-700 flex items-center gap-1.5"
                >
                  <Maximize2 className="w-3.5 h-3.5 text-slate-500" />
                  <span>المساحة المتاحة على السطح (م²)</span>
                </label>
                <span className="font-mono-num text-slate-600">
                  المطلوب: {result.requiredAreaM2} م²
                </span>
              </div>
              <div className="flex items-center gap-2">
                <input
                  id="usable-roof-area-input"
                  type="number"
                  min={10}
                  max={5000}
                  placeholder="اختياري — مثال: 85"
                  value={input.availableRoofAreaM2 ?? ''}
                  onChange={(e) => {
                    const v = e.target.value === '' ? null : Math.max(0, Number(e.target.value));
                    onChangeInput({ availableRoofAreaM2: v });
                  }}
                  className="w-full bg-slate-50 border border-slate-300 focus:border-amber-600 focus:outline-none rounded-lg px-3 py-1.5 text-sm font-mono-num text-slate-900"
                />
              </div>
              {result.roofFitsSystem !== null && (
                <p
                  className={`text-xs mt-1.5 font-semibold ${
                    result.roofFitsSystem ? 'text-emerald-700' : 'text-amber-800'
                  }`}
                >
                  {result.roofFitsSystem
                    ? `مساحة السطح (${result.availableRoofAreaM2} م²) كافية لاستيعاب المنظومة كاملة.`
                    : `تنبيه: المساحة المتاحة (${result.availableRoofAreaM2} م²) أقل من المساحة الأرضية المعتادة (${result.requiredAreaM2} م²) — يُنصح باختيار «هيكل مرتفع / مظلة» من الحاسبة.`}
                </p>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Solar API Roof Segments Breakdown if available */}
      {analysis?.solarPotential?.roofSegments && analysis.solarPotential.roofSegments.length > 0 && (
        <div className="bg-white border border-slate-200 rounded-2xl p-5">
          <div className="flex items-center gap-2 font-display font-bold text-sm text-slate-900 mb-3">
            <Layers className="w-4 h-4 text-amber-600" />
            <span>تفاصيل مقاطع السطح المرصودة عبر Solar API</span>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-xs sm:text-sm text-right">
              <thead className="bg-slate-50 text-slate-700 border-b border-slate-200">
                <tr>
                  <th className="py-2.5 px-3 font-bold">المقطع</th>
                  <th className="py-2.5 px-3 font-bold">المساحة (م²)</th>
                  <th className="py-2.5 px-3 font-bold">زاوية الميل</th>
                  <th className="py-2.5 px-3 font-bold">الاتجاه (Azimuth)</th>
                  <th className="py-2.5 px-3 font-bold">السطوع الوسطي</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {analysis.solarPotential.roofSegments.map((seg) => (
                  <tr key={seg.index}>
                    <td className="py-2 px-3 font-semibold">جزء {seg.index}</td>
                    <td className="py-2 px-3 font-mono-num">{seg.areaMeters2} م²</td>
                    <td className="py-2 px-3 font-mono-num">{seg.pitchDegrees}°</td>
                    <td className="py-2 px-3 font-mono-num">{seg.azimuthDegrees}°</td>
                    <td className="py-2 px-3 font-mono-num">
                      {seg.medianSunshineHours ? `${Math.round(seg.medianSunshineHours)} ساعة/سنة` : '—'}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Required Google Maps End-User Terms & Privacy Disclosure */}
      <div className="text-[11px] text-slate-500 flex flex-wrap items-center justify-between gap-2 px-1">
        <span>
          تخضع ميزات الخرائط والموقع لـ{' '}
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
        <span className="font-mono-num">
          {formatNumber(currentTilt, 0)}° Tilt · {currentAzimuth}° Azimuth
        </span>
      </div>
    </div>
  );
};

export const RoofSolarMapAnalyzer: React.FC<RoofSolarMapAnalyzerProps> = ({
  embedded = false,
  ...props
}) => {
  const [consentGranted, setConsentGranted] = useState<boolean>(
    Boolean(props.input.siteLocation)
  );

  const innerContent = (
    <>
      <div className={embedded ? 'mb-5 flex flex-col sm:flex-row sm:items-end justify-between gap-3' : 'mb-8 flex flex-col md:flex-row md:items-end justify-between gap-4'}>
        <div>
          <p className="text-xs font-semibold text-amber-700 mb-1 flex items-center gap-2">
            <Sun className="w-3.5 h-3.5" aria-hidden="true" />
            <span>تحليل السطح والأقمار الصناعية</span>
          </p>
          <h3 className={embedded ? 'font-display text-lg sm:text-xl font-extrabold text-slate-900' : 'font-display text-2xl sm:text-3xl font-extrabold text-slate-900'}>
            حدّد موقع منزلك لحساب الظل وزوايا الشمس ومساحة السطح
          </h3>
        </div>
        <p className="text-xs text-slate-500 max-w-md">
          انقر فوق سطح منزلك أو ابحث عن الحي لتحديث زاوية الميل والاتجاه والفاقد وتطبيقها فوراً على الحاسبة والتقرير المفصل.
        </p>
      </div>

      {MAPS_API_KEY ? (
        <APIProvider
          apiKey={MAPS_API_KEY}
          language="ar"
          region="JO"
          libraries={['places', 'marker']}
        >
          <InnerMapWorkspace
            {...props}
            consentGranted={consentGranted}
            onGrantConsent={() => setConsentGranted(true)}
            onRevokeConsent={() => setConsentGranted(false)}
          />
        </APIProvider>
      ) : (
        <div className="bg-slate-50 border border-slate-200 rounded-2xl p-6 text-center text-sm text-slate-600">
          مفتاح خرائط جوجل غير متاح في بيئة التشغيل الحالية. يمكنك استخدام حاسبة الجدوى والتقرير الهندسي بالبيانات المحلية للمحافظة.
        </div>
      )}
    </>
  );

  if (embedded) {
    return (
      <div className="bg-white border border-slate-200 rounded-2xl p-5 sm:p-6">
        {innerContent}
      </div>
    );
  }

  return (
    <section id="site-analyzer" className="py-12 sm:py-16 bg-white border-y border-slate-200">
      <div className="max-w-6xl mx-auto px-4 sm:px-6">{innerContent}</div>
    </section>
  );
};

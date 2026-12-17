import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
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
  AlertTriangle,
  Check,
  CheckCircle2,
  Compass,
  Crosshair,
  Eye,
  Layers,
  MapPin,
  Maximize2,
  Pentagon,
  Plus,
  RotateCcw,
  Ruler,
  Search,
  ShieldCheck,
  Sun,
  SunMedium,
  Trash2,
  Undo2,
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
import { describeAzimuthDirectionAr } from '../utils/engineeringAssumptions';
import { analyzeGovernorateTiltAngles } from '../utils/tiltOptimizerEngine';
import {
  LatLngPoint,
  MeasuredRoofZone,
  analyzePolygonRoofGeometry,
  computeGeodesicPolygonAreaM2,
  estimateRoofSolarCapacity,
} from '../utils/roofGeometryMeasure';
import {
  MeasuredBearingResult,
  RoofAreaMeasureLayer,
  RoofMapInteractionMode,
} from './RoofAreaMeasureLayer';
import { useGoogleMapsApiKey } from '../lib/hooks/useGoogleMapsApiKey';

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

interface FallbackGeoSuggestion {
  id: string;
  labelAr: string;
  lat: number;
  lng: number;
}

function parseCoordinatesFromInput(rawText: string): { lat: number; lng: number } | null {
  const cleaned = rawText.trim();
  if (!cleaned) return null;
  // Match Google Maps @lat,lng or q=lat,lng or direct "lat, lng" / "lat lng"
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

// Modern Places API New Autocomplete hook with Session Token + server Geocoding v4 fallback
function useJordanPlaceAutocomplete(inputText: string, enabled: boolean) {
  const placesLib = useMapsLibrary('places');
  const tokenRef = useRef<google.maps.places.AutocompleteSessionToken | null>(null);
  const lastFetchedKeyRef = useRef<string>('');
  const [suggestions, setSuggestions] = useState<google.maps.places.AutocompleteSuggestion[]>([]);
  const [fallbackSuggestions, setFallbackSuggestions] = useState<FallbackGeoSuggestion[]>([]);
  const [searching, setSearching] = useState(false);

  useEffect(() => {
    if (!enabled) return;
    const trimmed = inputText.trim();
    if (trimmed.length < 2) {
      setSuggestions([]);
      setFallbackSuggestions([]);
      return;
    }
    if (parseCoordinatesFromInput(trimmed)) {
      setSuggestions([]);
      setFallbackSuggestions([]);
      return;
    }
    if (lastFetchedKeyRef.current === trimmed) return;

    let cancelled = false;
    const timer = setTimeout(async () => {
      setSearching(true);
      let resolvedPlaces: google.maps.places.AutocompleteSuggestion[] = [];

      if (placesLib) {
        try {
          const { AutocompleteSessionToken, AutocompleteSuggestion } = placesLib;
          if (!tokenRef.current) {
            tokenRef.current = new AutocompleteSessionToken();
          }
          const res = await AutocompleteSuggestion.fetchAutocompleteSuggestions({
            input: trimmed,
            sessionToken: tokenRef.current ?? undefined,
            includedRegionCodes: ['jo'],
            language: 'ar',
          });
          resolvedPlaces = res.suggestions ?? [];
        } catch (err: unknown) {
          const msg = err instanceof Error ? err.message : String(err);
          if (msg.includes('OVER_QUERY_LIMIT') || msg.includes('RESOURCE_EXHAUSTED')) {
            window.dispatchEvent(new CustomEvent('gmp-quota-exceeded'));
          }
        }
      }

      if (cancelled) return;

      if (resolvedPlaces.length > 0) {
        lastFetchedKeyRef.current = trimmed;
        setSuggestions(resolvedPlaces);
        setFallbackSuggestions([]);
        setSearching(false);
        return;
      }

      // Server Geocoding v4 / Jordan district fallback if Places JS SDK had no predictions or failed
      try {
        const res = await fetch(`/api/solar/search?q=${encodeURIComponent(trimmed)}`);
        if (res.status === 429) {
          window.dispatchEvent(new CustomEvent('gmp-quota-exceeded'));
        }
        if (res.ok) {
          const data = (await res.json()) as { results?: FallbackGeoSuggestion[] };
          if (!cancelled) {
            setSuggestions([]);
            setFallbackSuggestions(Array.isArray(data.results) ? data.results : []);
          }
        } else if (!cancelled) {
          setSuggestions([]);
          setFallbackSuggestions([]);
        }
      } catch {
        if (!cancelled) {
          setSuggestions([]);
          setFallbackSuggestions([]);
        }
      } finally {
        if (!cancelled) {
          lastFetchedKeyRef.current = trimmed;
          setSearching(false);
        }
      }
    }, 280);

    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [enabled, placesLib, inputText]);

  const resetSession = useCallback(() => {
    tokenRef.current = null;
    lastFetchedKeyRef.current = '';
    setSuggestions([]);
    setFallbackSuggestions([]);
  }, []);

  return { placesLib, suggestions, fallbackSuggestions, searching, resetSession };
}

interface InnerMapWorkspaceProps extends RoofSolarMapAnalyzerProps {
  consentGranted: boolean;
  onGrantConsent: () => void;
  onRevokeConsent: () => void;
  providerError?: boolean;
  onRetryMap?: () => void;
}

const InnerMapWorkspace: React.FC<InnerMapWorkspaceProps> = ({
  input,
  result,
  onChangeInput,
  onOpenShadingSimulator,
  consentGranted,
  onGrantConsent,
  onRevokeConsent,
  providerError = false,
  onRetryMap,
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

  // Interactive rooftop survey & area measurement state
  const [surveyMode, setSurveyMode] = useState<RoofMapInteractionMode>('pin');
  const [measuredZones, setMeasuredZones] = useState<MeasuredRoofZone[]>([]);
  const [activeZoneId, setActiveZoneId] = useState<string | null>(null);
  const [draftPath, setDraftPath] = useState<LatLngPoint[]>([]);
  const [usableAreaRatio, setUsableAreaRatio] = useState<0.75 | 0.85 | 1.0>(0.85);
  const [bearingMeasurement, setBearingMeasurement] = useState<MeasuredBearingResult | null>(
    null
  );
  const [areaAppliedNotice, setAreaAppliedNotice] = useState(false);

  const {
    placesLib,
    suggestions,
    fallbackSuggestions,
    searching,
    resetSession,
  } = useJordanPlaceAutocomplete(searchQuery, consentGranted);

  const [runtimeAuthFailed, setRuntimeAuthFailed] = useState<boolean>(() =>
    Boolean((window as unknown as Record<string, unknown>).__gmpAuthFailed)
  );
  const [loadStalled, setLoadStalled] = useState<boolean>(false);

  useEffect(() => {
    const onAuthFailure = () => setRuntimeAuthFailed(true);
    window.addEventListener('gmp-auth-failure', onAuthFailure);
    return () => window.removeEventListener('gmp-auth-failure', onAuthFailure);
  }, []);

  useEffect(() => {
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
  }, [loadingStatus, providerError]);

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

  const applyLocalFallbackSiteLocation = useCallback(
    (
      lat: number,
      lng: number,
      source: SiteLocationInfo['source'],
      fallbackAddress?: string
    ) => {
      const geoResolved = resolveClimateStressByCoordinates(lat, lng);
      const govTilt = analyzeGovernorateTiltAngles({
        governorateId: geoResolved.governorateId,
        latitudeDegOverride: lat,
        systemPr: result.pureSystemPr,
      });
      const resolvedAddress =
        fallbackAddress ||
        `موقع محدد (${lat.toFixed(4)}, ${lng.toFixed(4)}) — قرب ${geoResolved.governorateNameAr}`;

      onChangeInput({
        governorateId: geoResolved.governorateId,
        tiltDeg: govTilt.pvgisCalibratedAnnualTiltDeg,
        siteLocation: {
          lat,
          lng,
          addressAr: resolvedAddress,
          municipalityAr: null,
          source,
          buildingAreaM2: input.availableRoofAreaM2 ?? null,
          solarApiSunshineHours: null,
          weather: null,
        },
      });
    },
    [input.availableRoofAreaM2, onChangeInput, result.pureSystemPr]
  );

  const runSiteSolarAnalysis = useCallback(
    async (
      lat: number,
      lng: number,
      source: SiteLocationInfo['source'],
      fallbackAddress?: string
    ) => {
      setIsAnalyzing(true);
      setLocationError(null);
      // Lock coordinates locally right away so pin & calculator always update immediately
      applyLocalFallbackSiteLocation(lat, lng, source, fallbackAddress);

      try {
        const res = await fetch('/api/solar/analyze', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ lat, lng }),
        });

        if (res.status === 429) {
          window.dispatchEvent(new CustomEvent('gmp-quota-exceeded'));
          setLocationError('تم حفظ إحداثيات منزلك محلياً؛ تم الوصول للحد المسموح من طلبات الخرائط الإضافية حالياً.');
          return;
        }

        const contentType = res.headers.get('content-type') || '';
        if (!contentType.includes('application/json')) {
          return;
        }

        const data = (await res.json()) as SolarAnalyzeResponse & { error?: string; status?: string };
        if (data?.status === 'RESOURCE_EXHAUSTED') {
          window.dispatchEvent(new CustomEvent('gmp-quota-exceeded'));
          return;
        }
        if (!res.ok) {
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
        // Coordinates & local governorate astronomy are already saved cleanly
      } finally {
        setIsAnalyzing(false);
      }
    },
    [applyLocalFallbackSiteLocation, input.availableRoofAreaM2, input.municipalityAr, onChangeInput]
  );

  const focusMapPin = useCallback(
    (lat: number, lng: number, targetZoom = 19) => {
      setPinPos({ lat, lng });
      setMapZoom(targetZoom);
      setInfoOpen(true);
      if (map) {
        map.panTo({ lat, lng });
        map.setZoom(targetZoom);
      }
    },
    [map]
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
        focusMapPin(lat, lng, 20);
        setIsLocatingGps(false);
        void runSiteSolarAnalysis(lat, lng, 'gps');
      },
      (err) => {
        setIsLocatingGps(false);
        if (err.code === err.PERMISSION_DENIED) {
          setLocationError(
            'لم يتم منح المتصفح إذن GPS. يمكنك كتابة اسم الحي أو لصق إحداثيات الموقع أعلاه أو النقر مباشرة فوق سطح منزلك على الخريطة.'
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
      focusMapPin(lat, lng, 19);
      const label = place.formattedAddress || place.displayName || '';
      void runSiteSolarAnalysis(lat, lng, 'search', label);
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : String(err);
      if (msg.includes('OVER_QUERY_LIMIT') || msg.includes('RESOURCE_EXHAUSTED')) {
        window.dispatchEvent(new CustomEvent('gmp-quota-exceeded'));
      }
      // Try server search as immediate fallback for the typed text
      const fallbackText = suggestion.placePrediction.text?.text || searchQuery;
      if (fallbackText.trim().length >= 2) {
        try {
          const r = await fetch(`/api/solar/search?q=${encodeURIComponent(fallbackText.trim())}`);
          if (r.ok) {
            const data = (await r.json()) as { results?: FallbackGeoSuggestion[] };
            const first = data.results?.[0];
            if (first) {
              resetSession();
              setSearchQuery('');
              focusMapPin(first.lat, first.lng, 18);
              void runSiteSolarAnalysis(first.lat, first.lng, 'search', first.labelAr);
              return;
            }
          }
        } catch {
          // ignore
        }
      }
      setLocationError('تعذر جلب تفاصيل العنوان المختار. يمكنك النقر مباشرة على سطح المنزل فوق الخريطة.');
    }
  };

  const handleSelectFallbackSuggestion = (item: FallbackGeoSuggestion) => {
    onGrantConsent();
    resetSession();
    setSearchQuery('');
    focusMapPin(item.lat, item.lng, 18);
    void runSiteSolarAnalysis(item.lat, item.lng, 'search', item.labelAr);
  };

  const handleSearchSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    onGrantConsent();
    const trimmed = searchQuery.trim();
    if (!trimmed) return;

    const parsedCoords = parseCoordinatesFromInput(trimmed);
    if (parsedCoords) {
      resetSession();
      setSearchQuery('');
      focusMapPin(parsedCoords.lat, parsedCoords.lng, 19);
      void runSiteSolarAnalysis(parsedCoords.lat, parsedCoords.lng, 'search');
      return;
    }

    if (suggestions.length > 0 && placesLib) {
      await handleSelectSuggestion(suggestions[0]);
      return;
    }

    if (fallbackSuggestions.length > 0) {
      handleSelectFallbackSuggestion(fallbackSuggestions[0]);
      return;
    }

    setLocationError(null);
    try {
      const r = await fetch(`/api/solar/search?q=${encodeURIComponent(trimmed)}`);
      if (r.status === 429) {
        window.dispatchEvent(new CustomEvent('gmp-quota-exceeded'));
      }
      if (r.ok) {
        const data = (await r.json()) as { results?: FallbackGeoSuggestion[] };
        const first = data.results?.[0];
        if (first) {
          handleSelectFallbackSuggestion(first);
          return;
        }
      }
    } catch {
      // handled below
    }

    setLocationError(
      'لم يتم العثور على هذا العنوان؛ جرّب كتابة اسم المحافظة والحي (مثل: دابوق عمّان) أو انقر فوق سطح منزلك على الخريطة.'
    );
  };

  const handleMapClick = (ev: MapMouseEvent) => {
    if (surveyMode !== 'pin') return;
    const latLng = ev.detail.latLng;
    if (!latLng) return;
    onGrantConsent();
    setPinPos(latLng);
    setInfoOpen(true);
    if (map) {
      map.panTo(latLng);
      if ((map.getZoom() ?? 13) < 18) {
        map.setZoom(19);
        setMapZoom(19);
      }
    }
    void runSiteSolarAnalysis(latLng.lat, latLng.lng, 'map_click');
  };

  const handleMarkerDragEnd = (e: google.maps.MapMouseEvent) => {
    const lat = e.latLng?.lat();
    const lng = e.latLng?.lng();
    if (lat === undefined || lng === undefined) return;
    onGrantConsent();
    setPinPos({ lat, lng });
    setInfoOpen(true);
    if (map) {
      map.panTo({ lat, lng });
    }
    void runSiteSolarAnalysis(lat, lng, 'map_click');
  };

  const handleResetSite = () => {
    setAnalysis(null);
    setInfoOpen(false);
    setLocationError(null);
    setSearchQuery('');
    setMeasuredZones([]);
    setActiveZoneId(null);
    setDraftPath([]);
    setBearingMeasurement(null);
    setSurveyMode('pin');
    onRevokeConsent();
    onChangeInput({
      siteLocation: null,
      azimuthDeg: 180,
      tiltDeg: govCenter.optimalTiltDeg,
      shadingLossPct: 0,
      availableRoofAreaM2: null,
    });
  };

  const handleSwitchGovernorateOnMap = (govId: string) => {
    const target = JORDAN_GOVERNORATES.find((g) => g.id === govId);
    if (!target) return;
    const nextPos = { lat: target.lat, lng: target.lng };
    setAnalysis(null);
    setInfoOpen(false);
    setLocationError(null);
    setMeasuredZones([]);
    setActiveZoneId(null);
    setDraftPath([]);
    setBearingMeasurement(null);
    setSurveyMode('pin');
    setPinPos(nextPos);
    setMapZoom(14);
    if (map) {
      map.panTo(nextPos);
      map.setZoom(14);
    }
    onChangeInput({
      governorateId: target.id,
      siteLocation: null,
      tiltDeg: target.optimalTiltDeg,
    });
  };

  const handleCompletePolygon = useCallback(
    (path: LatLngPoint[]) => {
      if (path.length < 3) return;
      const geom = analyzePolygonRoofGeometry(path);
      const nextIdx = measuredZones.length + 1;
      const newZone: MeasuredRoofZone = {
        id: `roof-zone-${Date.now()}`,
        labelAr: `مقطع السطح ${nextIdx}`,
        path: [...path],
        grossAreaM2: geom.grossAreaM2,
        perimeterM: geom.perimeterM,
        longestEdgeM: geom.longestEdgeM,
        suggestedAzimuthDeg: geom.suggestedAzimuthDeg,
        wallBearingDeg: geom.wallBearingDeg,
      };
      const updatedZones = [...measuredZones, newZone];
      setMeasuredZones(updatedZones);
      setActiveZoneId(newZone.id);
      setDraftPath([]);
      setSurveyMode('pin');
      setAreaAppliedNotice(false);

      const totalGross = updatedZones.reduce((sum, z) => sum + z.grossAreaM2, 0);
      const cap = estimateRoofSolarCapacity({
        grossAreaM2: totalGross,
        usableRatio: usableAreaRatio,
        panelWattage: input.panelWattage ?? 610,
        tiltDeg: input.tiltDeg ?? govCenter.optimalTiltDeg,
        latitudeDeg: pinPos.lat,
      });
      if (cap.netUsableAreaM2 >= 8) {
        onChangeInput({ availableRoofAreaM2: Math.round(cap.netUsableAreaM2) });
      }
    },
    [
      govCenter.optimalTiltDeg,
      input.panelWattage,
      input.tiltDeg,
      measuredZones,
      onChangeInput,
      pinPos.lat,
      usableAreaRatio,
    ]
  );

  const handleUpdateZonePath = useCallback(
    (zoneId: string, nextPath: LatLngPoint[]) => {
      const geom = analyzePolygonRoofGeometry(nextPath);
      setMeasuredZones((prev) => {
        const updated = prev.map((z) =>
          z.id === zoneId
            ? {
                ...z,
                path: nextPath,
                grossAreaM2: geom.grossAreaM2,
                perimeterM: geom.perimeterM,
                longestEdgeM: geom.longestEdgeM,
                suggestedAzimuthDeg: geom.suggestedAzimuthDeg,
                wallBearingDeg: geom.wallBearingDeg,
              }
            : z
        );
        const totalGross = updated.reduce((sum, z) => sum + z.grossAreaM2, 0);
        const cap = estimateRoofSolarCapacity({
          grossAreaM2: totalGross,
          usableRatio: usableAreaRatio,
          panelWattage: input.panelWattage ?? 610,
          tiltDeg: input.tiltDeg ?? govCenter.optimalTiltDeg,
          latitudeDeg: pinPos.lat,
        });
        if (cap.netUsableAreaM2 >= 8) {
          onChangeInput({ availableRoofAreaM2: Math.round(cap.netUsableAreaM2) });
        }
        return updated;
      });
    },
    [
      govCenter.optimalTiltDeg,
      input.panelWattage,
      input.tiltDeg,
      onChangeInput,
      pinPos.lat,
      usableAreaRatio,
    ]
  );

  const handleDeleteZone = (zoneId: string) => {
    setMeasuredZones((prev) => {
      const remaining = prev.filter((z) => z.id !== zoneId);
      if (activeZoneId === zoneId) {
        setActiveZoneId(remaining[0]?.id ?? null);
      }
      if (remaining.length > 0) {
        const totalGross = remaining.reduce((sum, z) => sum + z.grossAreaM2, 0);
        const cap = estimateRoofSolarCapacity({
          grossAreaM2: totalGross,
          usableRatio: usableAreaRatio,
          panelWattage: input.panelWattage ?? 610,
          tiltDeg: input.tiltDeg ?? govCenter.optimalTiltDeg,
          latitudeDeg: pinPos.lat,
        });
        onChangeInput({ availableRoofAreaM2: Math.round(cap.netUsableAreaM2) });
      }
      return remaining;
    });
  };

  const handleImportFootprintToMeasure = () => {
    if (!analysis?.buildingPolygon || analysis.buildingPolygon.length < 3) return;
    handleCompletePolygon(analysis.buildingPolygon);
  };

  const currentTilt = input.tiltDeg ?? result.governorate.optimalTiltDeg;
  const currentAzimuth = input.azimuthDeg ?? 180;
  const currentShading = input.shadingLossPct ?? 0;

  const siteTiltAnalysis = useMemo(
    () =>
      analyzeGovernorateTiltAngles({
        governorateId: result.governorate.id,
        latitudeDegOverride: pinPos.lat,
        systemPr: result.pureSystemPr,
        customBaselineTiltDeg: currentTilt,
      }),
    [currentTilt, pinPos.lat, result.governorate.id, result.pureSystemPr]
  );

  const optimalAnnualTiltDeg = siteTiltAnalysis.pvgisCalibratedAnnualTiltDeg;
  const liveOrientationPct = Math.round(
    estimateOrientationEfficiency(currentAzimuth, currentTilt, optimalAnnualTiltDeg) * 100
  );

  const totalMeasuredGrossM2 = useMemo(
    () => Number(measuredZones.reduce((sum, z) => sum + z.grossAreaM2, 0).toFixed(1)),
    [measuredZones]
  );

  const measuredCapacityEstimate = useMemo(
    () =>
      estimateRoofSolarCapacity({
        grossAreaM2: totalMeasuredGrossM2,
        usableRatio: usableAreaRatio,
        panelWattage: input.panelWattage ?? 610,
        tiltDeg: currentTilt,
        latitudeDeg: pinPos.lat,
      }),
    [currentTilt, input.panelWattage, pinPos.lat, totalMeasuredGrossM2, usableAreaRatio]
  );

  const activeZone =
    measuredZones.find((z) => z.id === activeZoneId) ?? measuredZones[0] ?? null;
  const draftPreviewAreaM2 =
    draftPath.length >= 3 ? computeGeodesicPolygonAreaM2(draftPath) : 0;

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

        {/* Places API (New) Autocomplete & Coordinate Search */}
        <form onSubmit={(e) => void handleSearchSubmit(e)} className="relative">
          <div className="flex flex-col sm:flex-row gap-2">
            <div className="relative flex-1 flex items-center">
              <Search className="w-4 h-4 text-slate-400 absolute right-3.5 pointer-events-none" />
              <input
                type="text"
                value={searchQuery}
                onFocus={onGrantConsent}
                onChange={(e) => {
                  onGrantConsent();
                  setSearchQuery(e.target.value);
                }}
                placeholder="ابحث عن الحي أو الشارع (مثل: دابوق عمّان) أو الصق إحداثيات GPS..."
                className="w-full bg-white border border-slate-300 focus:border-amber-600 focus:outline-none rounded-xl pr-10 pl-4 py-2.5 text-sm text-slate-900 placeholder:text-slate-400"
              />
              {searching && (
                <span className="absolute left-3.5 text-xs text-slate-400">جاري البحث...</span>
              )}
            </div>
            <button
              type="submit"
              className="px-4 py-2.5 text-xs sm:text-sm font-bold text-slate-950 bg-amber-400 hover:bg-amber-500 rounded-xl transition-colors cursor-pointer whitespace-nowrap shrink-0"
            >
              بحث وتحديد
            </button>
          </div>

          {(suggestions.length > 0 || fallbackSuggestions.length > 0) && (
            <ul className="absolute z-30 mt-1.5 w-full bg-white border border-slate-200 rounded-xl shadow-lg divide-y divide-slate-100 max-h-60 overflow-y-auto">
              {suggestions.map((s, idx) => (
                <li key={`place-${idx}`}>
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
              {suggestions.length === 0 &&
                fallbackSuggestions.map((item) => (
                  <li key={item.id}>
                    <button
                      type="button"
                      onClick={() => handleSelectFallbackSuggestion(item)}
                      className="w-full text-right px-4 py-2.5 text-xs sm:text-sm text-slate-800 hover:bg-amber-50 flex items-center gap-2.5 cursor-pointer transition-colors"
                    >
                      <MapPin className="w-4 h-4 text-amber-600 shrink-0" />
                      <span className="truncate">{item.labelAr}</span>
                    </button>
                  </li>
                ))}
            </ul>
          )}
        </form>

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
          {/* Unified Governorate Switcher & Interactive Roof Survey Toolbar */}
          <div className="bg-white border border-slate-200 rounded-2xl p-3 flex flex-col gap-2.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <label
                  htmlFor="map-governorate-jump"
                  className="text-xs font-bold text-slate-700 whitespace-nowrap"
                >
                  المحافظة المرجعية:
                </label>
                <select
                  id="map-governorate-jump"
                  value={result.governorate.id}
                  onChange={(e) => handleSwitchGovernorateOnMap(e.target.value)}
                  className="bg-slate-50 border border-slate-300 focus:border-amber-600 focus:outline-none rounded-lg px-2.5 py-1.5 text-xs font-bold text-slate-900 cursor-pointer"
                >
                  {JORDAN_GOVERNORATES.map((gov) => (
                    <option key={gov.id} value={gov.id}>
                      {gov.nameAr} (أمثل {gov.optimalTiltDeg}° · {gov.utilityId})
                    </option>
                  ))}
                </select>
              </div>

              {analysis?.buildingPolygon &&
                analysis.buildingPolygon.length >= 3 &&
                measuredZones.length === 0 && (
                  <button
                    type="button"
                    onClick={handleImportFootprintToMeasure}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-bold text-emerald-900 bg-emerald-50 hover:bg-emerald-100 border border-emerald-200 rounded-lg transition-colors cursor-pointer whitespace-nowrap"
                  >
                    <Pentagon className="w-3.5 h-3.5 shrink-0" />
                    <span>استيراد بصمة المبنى للقياس ({analysis.buildingAreaM2 ?? '—'} م²)</span>
                  </button>
                )}
            </div>

            <div className="flex flex-wrap items-center gap-1.5 bg-slate-100 p-1 rounded-xl">
              <button
                type="button"
                onClick={() => {
                  setDraftPath([]);
                  setSurveyMode('pin');
                }}
                className={`flex-1 min-w-[130px] inline-flex items-center justify-center gap-1.5 px-3 py-2 text-xs font-bold rounded-lg transition-colors cursor-pointer whitespace-nowrap ${
                  surveyMode === 'pin'
                    ? 'bg-white text-slate-950 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                <MapPin className="w-3.5 h-3.5 text-amber-600 shrink-0" />
                <span>تحديد المنزل (دبوس)</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  onGrantConsent();
                  setSurveyMode('draw_area');
                }}
                className={`flex-1 min-w-[140px] inline-flex items-center justify-center gap-1.5 px-3 py-2 text-xs font-bold rounded-lg transition-colors cursor-pointer whitespace-nowrap ${
                  surveyMode === 'draw_area'
                    ? 'bg-emerald-700 text-white shadow-xs'
                    : 'text-slate-700 hover:text-slate-950'
                }`}
              >
                <Pentagon className="w-3.5 h-3.5 shrink-0" />
                <span>قياس مساحة السطح (مضلع)</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  onGrantConsent();
                  setDraftPath([]);
                  setSurveyMode('measure_azimuth');
                }}
                className={`flex-1 min-w-[130px] inline-flex items-center justify-center gap-1.5 px-3 py-2 text-xs font-bold rounded-lg transition-colors cursor-pointer whitespace-nowrap ${
                  surveyMode === 'measure_azimuth'
                    ? 'bg-cyan-700 text-white shadow-xs'
                    : 'text-slate-700 hover:text-slate-950'
                }`}
              >
                <Ruler className="w-3.5 h-3.5 shrink-0" />
                <span>قياس اتجاه الحافة</span>
              </button>
            </div>
          </div>

          <div className="relative rounded-2xl overflow-hidden border border-slate-200 bg-slate-100 shadow-sm">
            {loadingStatus === APILoadingStatus.FAILED ||
            loadingStatus === APILoadingStatus.AUTH_FAILURE ||
            runtimeAuthFailed ||
            providerError ||
            loadStalled ? (
              <div className="min-h-[360px] sm:min-h-[420px] flex flex-col items-center justify-center p-6 text-center text-slate-700 bg-slate-50 space-y-4">
                <div className="w-12 h-12 rounded-2xl bg-amber-100 text-amber-700 flex items-center justify-center">
                  <MapPin className="w-6 h-6" />
                </div>
                <div className="space-y-1.5 max-w-lg">
                  <p className="text-sm sm:text-base font-extrabold text-slate-900">
                    {loadingStatus === APILoadingStatus.AUTH_FAILURE || runtimeAuthFailed
                      ? 'تعذر تفعيل عرض خرائط جوجل التفاعلية على هذا النطاق أو تم بلوغ الحصة اليومية'
                      : 'تعذر تحميل طبقة خرائط جوجل التفاعلية حالياً'}
                  </p>
                  <p className="text-xs text-slate-600 leading-relaxed">
                    يمكنك الاستمرار بسلاسة عبر البحث عن اسم الحي أو لصق إحداثيات منزلك في شريط البحث أعلاه أو اختيار محافظتك أدناه، وسيتم تحديث زاوية الميل المثلى والجدوى تلقائياً.
                  </p>
                </div>
                <div className="flex flex-wrap items-center justify-center gap-2 text-xs">
                  <span className="px-3 py-1.5 rounded-lg bg-white border border-slate-200 font-mono-num text-slate-800">
                    الموقع النشط: {pinPos.lat.toFixed(4)}, {pinPos.lng.toFixed(4)} ({result.governorate.nameAr})
                  </span>
                  {onRetryMap && (
                    <button
                      type="button"
                      onClick={() => {
                        setLoadStalled(false);
                        setRuntimeAuthFailed(false);
                        onRetryMap();
                      }}
                      className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-slate-900 hover:bg-slate-800 text-white font-bold transition-colors cursor-pointer"
                    >
                      <RotateCcw className="w-3.5 h-3.5" />
                      <span>إعادة تحميل الخريطة</span>
                    </button>
                  )}
                </div>
              </div>
            ) : (
              <div className="h-[420px] sm:h-[460px] w-full relative">
                {(loadingStatus === APILoadingStatus.NOT_LOADED ||
                  loadingStatus === APILoadingStatus.LOADING) && (
                  <div className="pointer-events-none absolute top-3 left-3 z-20 bg-slate-900/85 text-white text-xs font-semibold px-3 py-1.5 rounded-lg shadow-xs">
                    جاري تحميل خرائط جوجل والأقمار الصناعية...
                  </div>
                )}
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
                  style={{ width: '100%', height: '100%' }}
                  className="w-full h-full"
                >
                  <AdvancedMarker
                    ref={markerRef}
                    position={pinPos}
                    draggable={surveyMode === 'pin'}
                    onDragEnd={handleMarkerDragEnd}
                    onClick={() => {
                      if (surveyMode === 'pin') setInfoOpen((prev) => !prev);
                    }}
                    title="اسحب الدبوس أو انقر فوق سطح منزلك"
                  >
                    <Pin
                      background="#d97706"
                      borderColor="#78350f"
                      glyphColor="#ffffff"
                      scale={1.1}
                    />
                  </AdvancedMarker>

                  {analysis?.buildingPolygon &&
                    analysis.buildingPolygon.length >= 3 &&
                    measuredZones.length === 0 && (
                      <BuildingPolygonOverlay polygonPath={analysis.buildingPolygon} />
                    )}

                  <RoofAreaMeasureLayer
                    mode={surveyMode}
                    zones={measuredZones}
                    activeZoneId={activeZoneId}
                    draftPath={draftPath}
                    bearingLine={bearingMeasurement}
                    onDraftPathChange={setDraftPath}
                    onCompletePolygon={handleCompletePolygon}
                    onSelectZone={setActiveZoneId}
                    onUpdateZonePath={handleUpdateZonePath}
                    onMeasuredBearingChange={setBearingMeasurement}
                    onCancelDraft={() => {
                      setDraftPath([]);
                      setSurveyMode('pin');
                    }}
                  />

                  {infoOpen && marker && surveyMode === 'pin' && (
                    <InfoWindow anchor={marker} onCloseClick={() => setInfoOpen(false)}>
                      <div dir="rtl" className="text-xs space-y-1 max-w-[240px] p-1">
                        <div className="font-bold text-slate-900">
                          {input.siteLocation?.addressAr || `مركز ${result.governorate.nameAr}`}
                        </div>
                        <div className="text-slate-600 font-mono-num">
                          {pinPos.lat.toFixed(5)}, {pinPos.lng.toFixed(5)}
                        </div>
                        <div className="text-emerald-700 font-semibold">
                          التوزيع: {result.utility.shortName} · الميل المثالي:{' '}
                          {optimalAnnualTiltDeg}° (صيف {siteTiltAnalysis.twoSeasonTilts.summerAprToSepDeg}° / شتاء {siteTiltAnalysis.twoSeasonTilts.winterOctToMarDeg}°)
                        </div>
                      </div>
                    </InfoWindow>
                  )}
                </Map>

                {/* Active Survey Mode Floating Controls Overlay */}
                {surveyMode !== 'pin' && (
                  <div className="absolute top-3 right-3 z-20 max-w-[92%] bg-slate-950/90 backdrop-blur-xs text-white border border-slate-700 rounded-xl px-3 py-2 shadow-lg flex flex-wrap items-center gap-2 text-xs">
                    {surveyMode === 'draw_area' ? (
                      <>
                        <span className="font-bold text-emerald-300">
                          انقر على زوايا السطح ({draftPath.length} نقاط
                          {draftPreviewAreaM2 > 0 ? ` · ${draftPreviewAreaM2} م²` : ''})
                        </span>
                        {draftPath.length > 0 && (
                          <button
                            type="button"
                            onClick={() => setDraftPath((prev) => prev.slice(0, -1))}
                            className="inline-flex items-center gap-1 px-2 py-1 rounded-md bg-slate-800 hover:bg-slate-700 text-slate-200 cursor-pointer"
                          >
                            <Undo2 className="w-3 h-3" />
                            <span>تراجع</span>
                          </button>
                        )}
                        {draftPath.length >= 3 && (
                          <button
                            type="button"
                            onClick={() => handleCompletePolygon(draftPath)}
                            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md bg-emerald-600 hover:bg-emerald-500 text-white font-bold cursor-pointer"
                          >
                            <Check className="w-3.5 h-3.5" />
                            <span>إنهاء القياس</span>
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => {
                            setDraftPath([]);
                            setSurveyMode('pin');
                          }}
                          className="px-2 py-1 rounded-md bg-slate-800 hover:bg-slate-700 text-slate-300 cursor-pointer"
                        >
                          إلغاء
                        </button>
                      </>
                    ) : (
                      <>
                        <span className="font-bold text-cyan-300">
                          انقر بداية حافة السطح ثم نهايتها لقياس الطول والاتجاه
                        </span>
                        <button
                          type="button"
                          onClick={() => setSurveyMode('pin')}
                          className="px-2 py-1 rounded-md bg-slate-800 hover:bg-slate-700 text-slate-300 cursor-pointer"
                        >
                          إلغاء
                        </button>
                      </>
                    )}
                  </div>
                )}

                {/* Visual Orientation Compass Overlay on Satellite Map */}
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute bottom-3 right-3 z-10 flex items-center gap-2.5 rounded-xl bg-slate-950/85 backdrop-blur-xs border border-slate-700/80 px-2.5 py-2 text-white shadow-md"
                >
                  <div className="relative w-11 h-11 rounded-full border border-slate-600 flex items-center justify-center shrink-0">
                    <span className="absolute top-0.5 text-[8px] font-bold text-slate-300 leading-none">
                      ش
                    </span>
                    <span className="absolute bottom-0.5 text-[8px] font-extrabold text-emerald-400 leading-none">
                      ج
                    </span>
                    <span className="absolute right-1 text-[8px] font-bold text-slate-300 leading-none">
                      ق
                    </span>
                    <span className="absolute left-1 text-[8px] font-bold text-slate-300 leading-none">
                      غ
                    </span>
                    <svg
                      viewBox="0 0 24 24"
                      className="w-5 h-5 text-amber-400 transition-transform duration-200"
                      style={{ transform: `rotate(${currentAzimuth}deg)` }}
                    >
                      <path
                        fill="currentColor"
                        d="M12 2L16.5 14H13.5V21H10.5V14H7.5L12 2Z"
                      />
                    </svg>
                  </div>
                  <div className="text-[10px] leading-tight space-y-0.5">
                    <div className="font-bold text-amber-300">اتجاه الألواح</div>
                    <div className="font-mono-num font-extrabold text-white">
                      {currentAzimuth}° ({liveOrientationPct}%)
                    </div>
                    <div className="text-emerald-300">الجنوب 180° مثالي</div>
                  </div>
                </div>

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
              {surveyMode === 'draw_area'
                ? 'حدّد زوايا السطح حول الخزان وبيت الدرج ثم اضغط على النقطة الخضراء الأولى أو «إنهاء القياس».'
                : surveyMode === 'measure_azimuth'
                  ? 'انقر نقطتين على امتداد جدار المبنى لحساب طول الضلع واتجاه الألواح العمودي.'
                  : 'انقر فوق سطح المبنى لتحديد الموقع، أو استخدم «قياس مساحة السطح» لرسم المساحة الصافية وتعديل زواياها بالسحب.'}
            </span>
            <span className="font-mono-num text-slate-700">
              {pinPos.lat.toFixed(5)}, {pinPos.lng.toFixed(5)}
            </span>
          </div>

          {/* Interactive Roof Measurement & PV Capacity Panel */}
          <div className="bg-white border border-slate-200 rounded-2xl p-4 sm:p-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2 font-display font-bold text-sm text-slate-900">
                <Pentagon className="w-4 h-4 text-emerald-700" />
                <span>الطبقة التفاعلية لقياس المساحات المتاحة للألواح</span>
              </div>
              {measuredZones.length > 0 && (
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      onGrantConsent();
                      setSurveyMode('draw_area');
                    }}
                    className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-bold text-emerald-800 bg-emerald-50 hover:bg-emerald-100 border border-emerald-200 rounded-lg cursor-pointer"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>إضافة جزء سطح</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setMeasuredZones([]);
                      setActiveZoneId(null);
                    }}
                    className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-semibold text-slate-600 hover:text-rose-700 bg-slate-100 hover:bg-rose-50 rounded-lg cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    <span>مسح القياسات</span>
                  </button>
                </div>
              )}
            </div>

            {measuredZones.length === 0 ? (
              <div className="bg-slate-50 border border-slate-200 rounded-xl p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <p className="text-xs text-slate-600 leading-relaxed">
                  ارسم مضلعاً فوق الجزء الخالي من العوائق على سطح منزلك لحساب المساحة الدقيقة بالمتر المربع وعدد الألواح الممكن تركيبها دون تعارض مع خزانات المياه أو بيت الدرج.
                </p>
                <button
                  type="button"
                  onClick={() => {
                    onGrantConsent();
                    setSurveyMode('draw_area');
                  }}
                  className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2 text-xs font-bold text-white bg-emerald-700 hover:bg-emerald-800 rounded-xl transition-colors cursor-pointer whitespace-nowrap shrink-0"
                >
                  <Pentagon className="w-3.5 h-3.5" />
                  <span>ابدأ قياس السطح الآن</span>
                </button>
              </div>
            ) : (
              <div className="space-y-3">
                {/* Usable Clearance Factor Switcher */}
                <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                  <span className="font-semibold text-slate-700">
                    نسبة صافي الاستغلال (بعد خصم الممرات والارتداد):
                  </span>
                  <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-lg">
                    {(
                      [
                        { val: 0.75, label: '75% مريح (خزانات وممرات)' },
                        { val: 0.85, label: '85% قياسي' },
                        { val: 1.0, label: '100% مساحة صافية' },
                      ] as const
                    ).map((opt) => (
                      <button
                        key={opt.val}
                        type="button"
                        onClick={() => {
                          setUsableAreaRatio(opt.val);
                          setAreaAppliedNotice(false);
                        }}
                        className={`px-2.5 py-1 text-[11px] font-bold rounded-md transition-colors cursor-pointer whitespace-nowrap ${
                          usableAreaRatio === opt.val
                            ? 'bg-white text-slate-900 shadow-xs'
                            : 'text-slate-600 hover:text-slate-900'
                        }`}
                      >
                        {opt.label}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Live Geodesic Area & Capacity Readout */}
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 bg-slate-50 border border-slate-200 rounded-xl p-3 text-xs">
                  <div>
                    <span className="text-slate-500 block text-[11px]">المساحة المرسومة</span>
                    <strong className="font-mono-num tabular-nums text-base text-slate-900">
                      {measuredCapacityEstimate.grossAreaM2} م²
                    </strong>
                  </div>
                  <div>
                    <span className="text-slate-500 block text-[11px]">المساحة الصافية للألواح</span>
                    <strong className="font-mono-num tabular-nums text-base text-emerald-700">
                      {measuredCapacityEstimate.netUsableAreaM2} م²
                    </strong>
                  </div>
                  <div>
                    <span className="text-slate-500 block text-[11px]">
                      السعة المقدرة ({measuredCapacityEstimate.panelWattage}W)
                    </span>
                    <strong className="font-mono-num tabular-nums text-base text-slate-900">
                      {measuredCapacityEstimate.maxPanelsCount} لوح ({measuredCapacityEstimate.maxCapacityKwp} kWp)
                    </strong>
                  </div>
                  <div>
                    <span className="text-slate-500 block text-[11px]">
                      أطول ضلع / الاتجاه المقاس
                    </span>
                    <strong className="font-mono-num tabular-nums text-sm text-cyan-800">
                      {activeZone ? `${activeZone.longestEdgeM} م · ${activeZone.suggestedAzimuthDeg}°` : '—'}
                    </strong>
                  </div>
                </div>

                {/* Zones list for split roofs */}
                <div className="divide-y divide-slate-100 border border-slate-200 rounded-xl overflow-hidden text-xs">
                  {measuredZones.map((zone) => {
                    const isSel = zone.id === activeZone?.id;
                    return (
                      <div
                        key={zone.id}
                        className={`flex flex-wrap items-center justify-between gap-2 px-3 py-2 ${
                          isSel ? 'bg-emerald-50/60' : 'bg-white'
                        }`}
                      >
                        <button
                          type="button"
                          onClick={() => setActiveZoneId(zone.id)}
                          className="flex items-center gap-2 text-right font-semibold text-slate-800 hover:text-emerald-800 cursor-pointer"
                        >
                          <span className="font-bold">{zone.labelAr}</span>
                          <span className="text-slate-400">·</span>
                          <span className="font-mono-num tabular-nums text-emerald-800 font-bold">
                            {zone.grossAreaM2} م²
                          </span>
                          <span className="text-slate-400">·</span>
                          <span className="font-mono-num tabular-nums text-slate-500">
                            محيط {zone.perimeterM} م
                          </span>
                        </button>
                        <div className="flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => onChangeInput({ azimuthDeg: zone.suggestedAzimuthDeg })}
                            className="px-2 py-1 text-[11px] font-bold text-cyan-900 bg-cyan-50 hover:bg-cyan-100 rounded-md cursor-pointer"
                          >
                            اعتماد اتجاه الضلع ({zone.suggestedAzimuthDeg}°)
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDeleteZone(zone.id)}
                            aria-label={`حذف ${zone.labelAr}`}
                            className="p-1 text-slate-400 hover:text-rose-600 cursor-pointer"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>

                {/* Primary Apply Area Action */}
                <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                  <span className="text-[11px] text-slate-500">
                    يمكنك سحب أي نقطة بيضاء على المضلع الأخضر لتعديل حدود السطح بدقة.
                  </span>
                  <button
                    type="button"
                    onClick={() => {
                      onChangeInput({
                        availableRoofAreaM2: Math.round(measuredCapacityEstimate.netUsableAreaM2),
                      });
                      setAreaAppliedNotice(true);
                    }}
                    className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-extrabold text-white bg-slate-900 hover:bg-slate-800 rounded-xl transition-colors cursor-pointer whitespace-nowrap"
                  >
                    <Check className="w-3.5 h-3.5 text-emerald-400" />
                    <span>
                      {areaAppliedNotice
                        ? `تم اعتماد ${Math.round(measuredCapacityEstimate.netUsableAreaM2)} م² في الحاسبة`
                        : `اعتماد المساحة الصافية (${Math.round(measuredCapacityEstimate.netUsableAreaM2)} م²) في الحاسبة`}
                    </span>
                  </button>
                </div>
              </div>
            )}

            {/* Wall Edge Bearing Measurement Result */}
            {bearingMeasurement && (
              <div className="bg-cyan-50/70 border border-cyan-200 rounded-xl p-3 flex flex-wrap items-center justify-between gap-2 text-xs">
                <div className="space-y-0.5">
                  <div className="font-bold text-cyan-950">
                    قياس حافة السطح: طول{' '}
                    <span className="font-mono-num tabular-nums">{bearingMeasurement.lengthM} م</span>{' '}
                    · ميل الجدار{' '}
                    <span className="font-mono-num tabular-nums">
                      {bearingMeasurement.wallBearingDeg}°
                    </span>
                  </div>
                  <div className="text-cyan-900">
                    الاتجاه العمودي المقترح للألواح (باتجاه الجنوب):{' '}
                    <strong className="font-mono-num tabular-nums">
                      {bearingMeasurement.suggestedAzimuthDeg}° (
                      {describeAzimuthDirectionAr(bearingMeasurement.suggestedAzimuthDeg)})
                    </strong>
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() =>
                      onChangeInput({ azimuthDeg: bearingMeasurement.suggestedAzimuthDeg })
                    }
                    className="px-3 py-1.5 text-xs font-bold text-white bg-cyan-800 hover:bg-cyan-900 rounded-lg cursor-pointer"
                  >
                    تطبيق {bearingMeasurement.suggestedAzimuthDeg}° للألواح
                  </button>
                  <button
                    type="button"
                    onClick={() => setBearingMeasurement(null)}
                    className="px-2 py-1.5 text-xs text-cyan-800 hover:text-cyan-950 cursor-pointer"
                  >
                    إزالة
                  </button>
                </div>
              </div>
            )}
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

              {/* Fine Azimuth Slider matching Roof Orientation on Map */}
              <div className="mt-2.5">
                <div className="flex items-center justify-between text-[11px] text-slate-600 mb-1">
                  <span>ضبط دقيق لزاوية انحراف السطح (Azimuth)</span>
                  <span dir="ltr" className="font-mono-num font-bold text-slate-900">
                    {currentAzimuth}°
                  </span>
                </div>
                <input
                  type="range"
                  min={60}
                  max={300}
                  step={5}
                  value={Math.max(60, Math.min(300, currentAzimuth))}
                  onChange={(e) => onChangeInput({ azimuthDeg: Number(e.target.value) })}
                  className="w-full accent-amber-600 cursor-pointer"
                />
              </div>
            </div>

            {/* Calibrated Jordanian Governorate & Site Latitude Tilt Precision Panel */}
            <div className="bg-slate-50 border border-slate-200 rounded-xl p-3 space-y-2.5">
              <div className="flex items-center justify-between text-xs">
                <span className="font-bold text-slate-800">
                  زوايا الميل الدقيقة لمحافظة {result.governorate.nameAr} ({pinPos.lat.toFixed(2)}°N)
                </span>
                <span className="font-mono-num tabular-nums text-[11px] text-slate-500">
                  تباعد الصفوف: {measuredCapacityEstimate.rowPitchM} م
                </span>
              </div>

              <div className="grid grid-cols-3 gap-1.5 text-center">
                <button
                  type="button"
                  onClick={() => onChangeInput({ tiltDeg: optimalAnnualTiltDeg })}
                  className={`p-2 rounded-lg border text-xs transition-colors cursor-pointer ${
                    currentTilt === optimalAnnualTiltDeg
                      ? 'bg-amber-50 border-amber-500 text-amber-950 font-bold'
                      : 'bg-white border-slate-200 text-slate-700 hover:border-slate-300'
                  }`}
                >
                  <span className="block text-[10px] text-slate-500">سنوي ثابت مثالي</span>
                  <span className="font-mono-num tabular-nums text-sm font-extrabold">
                    {optimalAnnualTiltDeg}°
                  </span>
                </button>

                <button
                  type="button"
                  onClick={() =>
                    onChangeInput({ tiltDeg: siteTiltAnalysis.twoSeasonTilts.summerAprToSepDeg })
                  }
                  className={`p-2 rounded-lg border text-xs transition-colors cursor-pointer ${
                    currentTilt === siteTiltAnalysis.twoSeasonTilts.summerAprToSepDeg
                      ? 'bg-amber-50 border-amber-500 text-amber-950 font-bold'
                      : 'bg-white border-slate-200 text-slate-700 hover:border-slate-300'
                  }`}
                >
                  <span className="block text-[10px] text-slate-500">ميل صيفي (نيسان–أيلول)</span>
                  <span className="font-mono-num tabular-nums text-sm font-extrabold">
                    {siteTiltAnalysis.twoSeasonTilts.summerAprToSepDeg}°
                  </span>
                </button>

                <button
                  type="button"
                  onClick={() =>
                    onChangeInput({ tiltDeg: siteTiltAnalysis.twoSeasonTilts.winterOctToMarDeg })
                  }
                  className={`p-2 rounded-lg border text-xs transition-colors cursor-pointer ${
                    currentTilt === siteTiltAnalysis.twoSeasonTilts.winterOctToMarDeg
                      ? 'bg-amber-50 border-amber-500 text-amber-950 font-bold'
                      : 'bg-white border-slate-200 text-slate-700 hover:border-slate-300'
                  }`}
                >
                  <span className="block text-[10px] text-slate-500">ميل شتوي (ت1–آذار)</span>
                  <span className="font-mono-num tabular-nums text-sm font-extrabold">
                    {siteTiltAnalysis.twoSeasonTilts.winterOctToMarDeg}°
                  </span>
                </button>
              </div>
            </div>

            {/* Tilt Angle Slider */}
            <div>
              <div className="flex items-center justify-between text-xs mb-1">
                <span className="font-semibold text-slate-700">زاوية ميل الألواح (Tilt)</span>
                <span className="font-mono-num tabular-nums font-bold text-slate-900">
                  {currentTilt}° (المثالي: {optimalAnnualTiltDeg}°)
                </span>
              </div>
              <input
                type="range"
                min={5}
                max={48}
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
                  <th className="py-2.5 px-3 font-bold">تطبيق</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {analysis.solarPotential.roofSegments.map((seg) => (
                  <tr key={seg.index} className="hover:bg-amber-50/40 transition-colors">
                    <td className="py-2 px-3 font-semibold">جزء {seg.index}</td>
                    <td className="py-2 px-3 font-mono-num">{seg.areaMeters2} م²</td>
                    <td className="py-2 px-3 font-mono-num">{seg.pitchDegrees}°</td>
                    <td className="py-2 px-3 font-mono-num">{seg.azimuthDegrees}°</td>
                    <td className="py-2 px-3 font-mono-num">
                      {seg.medianSunshineHours ? `${Math.round(seg.medianSunshineHours)} ساعة/سنة` : '—'}
                    </td>
                    <td className="py-2 px-3">
                      <button
                        type="button"
                        onClick={() =>
                          onChangeInput({
                            azimuthDeg: Math.round(seg.azimuthDegrees),
                            tiltDeg: Math.max(5, Math.min(45, Math.round(seg.pitchDegrees || 25))),
                            availableRoofAreaM2:
                              seg.areaMeters2 > 10 ? Math.round(seg.areaMeters2) : input.availableRoofAreaM2,
                          })
                        }
                        className="px-2.5 py-1 text-[11px] font-bold text-amber-900 bg-amber-100 hover:bg-amber-200 rounded-lg cursor-pointer transition-colors"
                      >
                        اعتماد المقطع
                      </button>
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
  const {
    apiKey: mapsApiKey,
    isResolving: isResolvingMapsKey,
    error: mapsKeyError,
    retry: retryMapsKey,
  } = useGoogleMapsApiKey();
  const [consentGranted, setConsentGranted] = useState<boolean>(
    Boolean(props.input.siteLocation)
  );
  const [providerError, setProviderError] = useState<boolean>(false);
  const [providerRetryKey, setProviderRetryKey] = useState<number>(0);

  useEffect(() => {
    setProviderError(false);
  }, [mapsApiKey, providerRetryKey]);

  const handleRetryMap = useCallback(() => {
    setProviderError(false);
    setProviderRetryKey((k) => k + 1);
    retryMapsKey();
  }, [retryMapsKey]);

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

      {mapsApiKey ? (
        <APIProvider
          key={`gmp-${providerRetryKey}`}
          apiKey={mapsApiKey}
          language="ar"
          region="JO"
          libraries={['places', 'marker', 'geometry']}
          onError={() => setProviderError(true)}
        >
          <InnerMapWorkspace
            {...props}
            consentGranted={consentGranted}
            onGrantConsent={() => setConsentGranted(true)}
            onRevokeConsent={() => setConsentGranted(false)}
            providerError={providerError}
            onRetryMap={handleRetryMap}
          />
        </APIProvider>
      ) : isResolvingMapsKey ? (
        <div className="bg-slate-50 border border-slate-200 rounded-2xl p-6 text-center text-sm text-slate-600">
          جاري تهيئة خرائط جوجل والأقمار الصناعية...
        </div>
      ) : (
        <div className="bg-slate-50 border border-slate-200 rounded-2xl p-5 sm:p-6 space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="space-y-1">
              <div className="flex items-center gap-2 text-sm font-extrabold text-slate-900">
                <MapPin className="w-4 h-4 text-amber-600 shrink-0" />
                <span>
                  {mapsKeyError === 'network'
                    ? 'تعذر الاتصال بخادم تهيئة خرائط جوجل حالياً'
                    : 'تعمل الحاسبة الآن بالوضع المحلي السريع لجميع محافظات الأردن'}
                </span>
              </div>
              <p className="text-xs text-slate-600">
                اختر محافظتك أدناه لضبط زاوية الميل المثلى والإشعاع الشمسي فوراً، ويمكنك إعادة محاولة تحميل الخريطة في أي وقت.
              </p>
            </div>
            <button
              type="button"
              onClick={handleRetryMap}
              className="inline-flex items-center justify-center gap-1.5 px-4 py-2 text-xs font-bold text-white bg-slate-900 hover:bg-slate-800 rounded-xl transition-colors cursor-pointer shrink-0"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>إعادة محاولة تحميل الخريطة</span>
            </button>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-6 gap-2">
            {JORDAN_GOVERNORATES.map((gov) => {
              const active = props.result.governorate.id === gov.id;
              return (
                <button
                  key={gov.id}
                  type="button"
                  onClick={() =>
                    props.onChangeInput({
                      governorateId: gov.id,
                      tiltDeg: gov.optimalTiltDeg,
                      siteLocation: {
                        lat: gov.lat,
                        lng: gov.lng,
                        addressAr: `محافظة ${gov.nameAr}`,
                        municipalityAr: null,
                        source: 'search',
                        buildingAreaM2: props.input.availableRoofAreaM2 ?? null,
                        solarApiSunshineHours: null,
                        weather: null,
                      },
                    })
                  }
                  className={`text-right px-3 py-2 rounded-xl border text-xs transition-colors cursor-pointer ${
                    active
                      ? 'bg-slate-900 text-white border-slate-900 font-extrabold'
                      : 'bg-white text-slate-800 border-slate-200 hover:border-amber-500'
                  }`}
                >
                  <div>{gov.nameAr}</div>
                  <div className={`text-[10px] font-mono-num ${active ? 'text-amber-300' : 'text-slate-500'}`}>
                    ميل {gov.optimalTiltDeg}° · {gov.utilityId}
                  </div>
                </button>
              );
            })}
          </div>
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

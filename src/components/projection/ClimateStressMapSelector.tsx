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
  Crosshair,
  Globe2,
  MapPin,
  RotateCcw,
  Search,
  Thermometer,
  Wind,
  Zap,
} from 'lucide-react';
import { JORDAN_GOVERNORATES } from '../../data/jordanSolarData';
import {
  getCsfZoneColorHex,
  getCsfZoneLabelAr,
  resolveClimateStressByCoordinates,
  type ResolvedGeoCsfProfile,
  type SiteLiveClimateTelemetry,
} from '../../utils/jordanGeoCsfResolver';
import { useGoogleMapsApiKey } from '../../lib/hooks/useGoogleMapsApiKey';

export interface ClimateStressMapSelectorProps {
  selectedLat: number;
  selectedLng: number;
  liveTelemetry: SiteLiveClimateTelemetry | null;
  onSelectCoordinates: (
    lat: number,
    lng: number,
    telemetry?: SiteLiveClimateTelemetry | null
  ) => void;
  onTelemetryResolved?: (telemetry: SiteLiveClimateTelemetry | null) => void;
}

interface FallbackGeoSuggestion {
  id: string;
  labelAr: string;
  lat: number;
  lng: number;
}

function parseCsfCoordinatesFromInput(rawText: string): { lat: number; lng: number } | null {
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

/** Places API (New) Autocomplete hook scoped to Jordan with session tokens, debounce & server Geocoding v4 fallback */
function useJordanCsfPlaceAutocomplete(query: string, enabled: boolean) {
  const placesLib = useMapsLibrary('places');
  const tokenRef = useRef<google.maps.places.AutocompleteSessionToken | null>(null);
  const lastFetchedKeyRef = useRef<string>('');
  const [suggestions, setSuggestions] = useState<google.maps.places.AutocompleteSuggestion[]>([]);
  const [fallbackSuggestions, setFallbackSuggestions] = useState<FallbackGeoSuggestion[]>([]);
  const [searching, setSearching] = useState(false);

  useEffect(() => {
    if (!enabled) return;
    const trimmed = query.trim();
    if (trimmed.length < 2) {
      setSuggestions([]);
      setFallbackSuggestions([]);
      return;
    }
    if (parseCsfCoordinatesFromInput(trimmed)) {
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
    }, 300);

    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [enabled, placesLib, query]);

  const resetSession = useCallback(() => {
    tokenRef.current = null;
    lastFetchedKeyRef.current = '';
    setSuggestions([]);
    setFallbackSuggestions([]);
  }, []);

  return { placesLib, suggestions, fallbackSuggestions, searching, resetSession };
}

interface InnerCsfMapProps extends ClimateStressMapSelectorProps {
  profile: ResolvedGeoCsfProfile;
  isFetchingTelemetry: boolean;
  onTriggerFetch: (lat: number, lng: number, addressOverride?: string) => void;
  providerError?: boolean;
  onRetryMap?: () => void;
}

const InnerCsfGoogleMap: React.FC<InnerCsfMapProps> = ({
  selectedLat,
  selectedLng,
  profile,
  isFetchingTelemetry,
  onTriggerFetch,
  providerError = false,
  onRetryMap,
}) => {
  const map = useMap();
  const loadingStatus = useApiLoadingStatus();
  const [pinMarkerRef, pinMarker] = useAdvancedMarkerRef();

  const [searchQuery, setSearchQuery] = useState('');
  const [infoOpen, setInfoOpen] = useState(true);
  const [isLocatingGps, setIsLocatingGps] = useState(false);
  const [mapNotice, setMapNotice] = useState<string | null>(null);
  const [runtimeAuthFailed, setRuntimeAuthFailed] = useState<boolean>(() =>
    Boolean((window as unknown as Record<string, unknown>).__gmpAuthFailed)
  );
  const [loadStalled, setLoadStalled] = useState<boolean>(false);

  const { placesLib, suggestions, fallbackSuggestions, searching, resetSession } =
    useJordanCsfPlaceAutocomplete(searchQuery, true);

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

  // Pan map gently when selected coordinates change via governorate dropdown or external sync
  useEffect(() => {
    if (!map) return;
    map.panTo({ lat: selectedLat, lng: selectedLng });
  }, [map, selectedLat, selectedLng]);

  const handleSelectFallbackSuggestion = (item: FallbackGeoSuggestion) => {
    resetSession();
    setSearchQuery('');
    if (map) {
      map.panTo({ lat: item.lat, lng: item.lng });
      if ((map.getZoom() ?? 8) < 12) {
        map.setZoom(12);
      }
    }
    setInfoOpen(true);
    setMapNotice(null);
    onTriggerFetch(item.lat, item.lng, item.labelAr);
  };

  const handleSelectSuggestion = async (
    suggestion: google.maps.places.AutocompleteSuggestion
  ) => {
    if (!placesLib || !suggestion.placePrediction) return;
    try {
      const place = suggestion.placePrediction.toPlace();
      await place.fetchFields({
        fields: ['displayName', 'formattedAddress', 'location'],
      });
      resetSession();
      setSearchQuery('');

      const loc = place.location;
      if (!loc) return;
      const nextLat = loc.lat();
      const nextLng = loc.lng();
      if (map) {
        map.panTo({ lat: nextLat, lng: nextLng });
        if ((map.getZoom() ?? 8) < 12) {
          map.setZoom(12);
        }
      }
      setInfoOpen(true);
      setMapNotice(null);
      onTriggerFetch(
        nextLat,
        nextLng,
        place.formattedAddress || place.displayName || undefined
      );
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : String(err);
      if (msg.includes('OVER_QUERY_LIMIT') || msg.includes('RESOURCE_EXHAUSTED')) {
        window.dispatchEvent(new CustomEvent('gmp-quota-exceeded'));
      }
      const fallbackText = suggestion.placePrediction.text?.text || searchQuery;
      if (fallbackText.trim().length >= 2) {
        try {
          const r = await fetch(`/api/solar/search?q=${encodeURIComponent(fallbackText.trim())}`);
          if (r.ok) {
            const data = (await r.json()) as { results?: FallbackGeoSuggestion[] };
            const first = data.results?.[0];
            if (first) {
              handleSelectFallbackSuggestion(first);
              return;
            }
          }
        } catch {
          // ignore
        }
      }
      setMapNotice('تعذر جلب إحداثيات الموقع المختار من البحث.');
    }
  };

  const handleSearchSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = searchQuery.trim();
    if (!trimmed) return;

    const coords = parseCsfCoordinatesFromInput(trimmed);
    if (coords) {
      resetSession();
      setSearchQuery('');
      if (map) {
        map.panTo(coords);
        map.setZoom(14);
      }
      setInfoOpen(true);
      setMapNotice(null);
      onTriggerFetch(coords.lat, coords.lng);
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

    setMapNotice('لم يتم العثور على هذا الموقع؛ جرّب كتابة اسم المدينة أو الحي أو الصق إحداثيات GPS.');
  };

  const handleMapClick = (ev: MapMouseEvent) => {
    const latLng = ev.detail.latLng;
    if (!latLng) return;
    setMapNotice(null);
    setInfoOpen(true);
    onTriggerFetch(latLng.lat, latLng.lng);
  };

  const handlePinDragEnd = (e: google.maps.MapMouseEvent) => {
    const nextLat = e.latLng?.lat();
    const nextLng = e.latLng?.lng();
    if (nextLat === undefined || nextLng === undefined) return;
    setMapNotice(null);
    setInfoOpen(true);
    onTriggerFetch(nextLat, nextLng);
  };

  const handleUseGps = () => {
    if (!navigator.geolocation) {
      setMapNotice('متصفحك لا يدعم خدمة تحديد الموقع الجغرافي (GPS).');
      return;
    }
    setIsLocatingGps(true);
    setMapNotice(null);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const nextLat = pos.coords.latitude;
        const nextLng = pos.coords.longitude;
        setIsLocatingGps(false);
        if (map) {
          map.panTo({ lat: nextLat, lng: nextLng });
          map.setZoom(12);
        }
        setInfoOpen(true);
        onTriggerFetch(nextLat, nextLng);
      },
      (err) => {
        setIsLocatingGps(false);
        if (err.code === err.PERMISSION_DENIED) {
          setMapNotice(
            'تم رفض إذن GPS من المتصفح. يمكنك البحث عن منطقتك أو النقر مباشرة على الخريطة.'
          );
        } else {
          setMapNotice('تعذر التقاط إشارة GPS. انقر على موقعك على الخريطة أو اختر المحافظة.');
        }
      },
      { enableHighAccuracy: true, timeout: 10000, maximumAge: 60000 }
    );
  };

  const zoneColor = getCsfZoneColorHex(profile.climateRegion);

  return (
    <div className="space-y-3">
      {/* Search + GPS Controls */}
      <form onSubmit={(e) => void handleSearchSubmit(e)} className="flex flex-col sm:flex-row gap-2.5">
        <div className="relative flex-1">
          <div className="relative flex items-center">
            <Search
              className="w-4 h-4 text-slate-400 absolute right-3.5 pointer-events-none"
              aria-hidden="true"
            />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="ابحث عن موقع المشروع في الأردن (مثل: معان، الغور، الأزرق) أو الصق إحداثيات..."
              aria-label="البحث عن موقع في الأردن لتحديد الإجهاد المناخي"
              className="w-full bg-slate-50 border border-slate-300 focus:border-emerald-600 focus:bg-white focus:outline-none rounded-xl pr-10 pl-4 py-2 text-xs sm:text-sm text-slate-900 placeholder:text-slate-400"
            />
            {searching && (
              <span className="absolute left-3 text-[11px] text-slate-500">جاري البحث...</span>
            )}
          </div>

          {(suggestions.length > 0 || fallbackSuggestions.length > 0) && (
            <ul className="absolute z-30 mt-1 w-full bg-white border border-slate-200 rounded-xl shadow-lg divide-y divide-slate-100 max-h-56 overflow-y-auto">
              {suggestions.map((s, idx) => (
                <li key={`place-${idx}`}>
                  <button
                    type="button"
                    onClick={() => void handleSelectSuggestion(s)}
                    className="w-full text-right px-3.5 py-2 text-xs text-slate-800 hover:bg-emerald-50 flex items-center gap-2 cursor-pointer"
                  >
                    <MapPin className="w-3.5 h-3.5 text-emerald-700 shrink-0" aria-hidden="true" />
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
                      className="w-full text-right px-3.5 py-2 text-xs text-slate-800 hover:bg-emerald-50 flex items-center gap-2 cursor-pointer"
                    >
                      <MapPin className="w-3.5 h-3.5 text-emerald-700 shrink-0" aria-hidden="true" />
                      <span className="truncate">{item.labelAr}</span>
                    </button>
                  </li>
                ))}
            </ul>
          )}
        </div>

        <button
          type="submit"
          className="inline-flex items-center justify-center px-3.5 py-2 text-xs font-extrabold text-slate-950 bg-amber-400 hover:bg-amber-500 rounded-xl transition-colors cursor-pointer whitespace-nowrap shrink-0"
        >
          بحث
        </button>

        <button
          type="button"
          onClick={handleUseGps}
          disabled={isLocatingGps}
          className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2 text-xs font-extrabold text-white bg-emerald-700 hover:bg-emerald-800 disabled:opacity-60 rounded-xl transition-colors cursor-pointer whitespace-nowrap shrink-0"
        >
          <Crosshair className="w-3.5 h-3.5" aria-hidden="true" />
          <span>{isLocatingGps ? 'جاري التحديد...' : 'موقعي الحالي (GPS)'}</span>
        </button>
      </form>

      {mapNotice && (
        <div className="flex items-start gap-2 text-xs text-amber-900 bg-amber-50 border border-amber-200 rounded-xl px-3 py-2">
          <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" aria-hidden="true" />
          <span>{mapNotice}</span>
        </div>
      )}

      {/* Interactive Google Map Canvas (explicit height prevents 0x0 collapse) */}
      <div className="relative rounded-2xl overflow-hidden border border-slate-200 bg-slate-100">
        {loadingStatus === APILoadingStatus.FAILED ||
        loadingStatus === APILoadingStatus.AUTH_FAILURE ||
        runtimeAuthFailed ||
        providerError ||
        loadStalled ? (
          <div className="min-h-[340px] sm:min-h-[380px] flex flex-col items-center justify-center p-6 text-center text-slate-600 bg-slate-50 space-y-3">
            <MapPin className="w-8 h-8 text-amber-600" aria-hidden="true" />
            <p className="text-sm font-bold text-slate-900">
              {loadingStatus === APILoadingStatus.AUTH_FAILURE || runtimeAuthFailed
                ? 'تعذر تفعيل طبقة خرائط جوجل على هذا النطاق أو تم بلوغ الحصة اليومية'
                : 'تعذر تحميل الخريطة التفاعلية حالياً'}
            </p>
            <p className="text-xs max-w-md leading-relaxed">
              يمكنك اختيار أي محافظة من القائمة أعلاه أو البحث باسم المدينة أو إدخال الإحداثيات لحساب الإجهاد المناخي (CSF) والغبار والحرارة تلقائياً.
            </p>
            {onRetryMap && (
              <button
                type="button"
                onClick={() => {
                  setLoadStalled(false);
                  setRuntimeAuthFailed(false);
                  onRetryMap();
                }}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold transition-colors cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
                <span>إعادة تحميل الخريطة</span>
              </button>
            )}
          </div>
        ) : (
          <div className="h-[340px] sm:h-[380px] w-full relative">
            {(loadingStatus === APILoadingStatus.NOT_LOADED ||
              loadingStatus === APILoadingStatus.LOADING) && (
              <div className="pointer-events-none absolute top-3 left-3 z-20 bg-slate-900/85 text-white text-[11px] font-bold px-3 py-1.5 rounded-lg shadow-xs">
                جاري تحميل خرائط جوجل...
              </div>
            )}
            <Map
              mapId="DEMO_MAP_ID"
              defaultCenter={{ lat: 31.35, lng: 35.8 }}
              defaultZoom={7}
              gestureHandling="greedy"
              streetViewControl={false}
              mapTypeControl={true}
              onClick={handleMapClick}
              internalUsageAttributionIds={['gmp_mcp_codeassist_v1_aistudio']}
              style={{ width: '100%', height: '100%' }}
              className="w-full h-full"
            >
              {/* All 12 Jordanian Governorate Reference Pins colored by CSF zone */}
              {JORDAN_GOVERNORATES.map((gov) => {
                const govProfile = resolveClimateStressByCoordinates(gov.lat, gov.lng);
                const govColor = getCsfZoneColorHex(govProfile.climateRegion);
                const isNearest = gov.id === profile.governorateId;
                return (
                  <AdvancedMarker
                    key={gov.id}
                    position={{ lat: gov.lat, lng: gov.lng }}
                    title={`${gov.nameAr} · CSF ${(govProfile.csf * 100).toFixed(1)}% · غبار ${gov.dustImpactPct}%`}
                    onClick={() => {
                      setInfoOpen(true);
                      onTriggerFetch(gov.lat, gov.lng, `مركز محافظة ${gov.nameAr}`);
                    }}
                  >
                    <Pin
                      background={isNearest ? govColor : '#ffffff'}
                      borderColor={govColor}
                      glyphColor={isNearest ? '#ffffff' : govColor}
                      scale={isNearest ? 0.95 : 0.78}
                    />
                  </AdvancedMarker>
                );
              })}

              {/* Selected Draggable Target Coordinate Pin */}
              <AdvancedMarker
                ref={pinMarkerRef}
                position={{ lat: selectedLat, lng: selectedLng }}
                draggable={true}
                onDragEnd={handlePinDragEnd}
                onClick={() => setInfoOpen((prev) => !prev)}
                zIndex={50}
                title="موقع التقييم المختار — اسحب الدبوس أو انقر على الخريطة"
              >
                <Pin
                  background="#0f172a"
                  borderColor={zoneColor}
                  glyphColor="#fbbf24"
                  scale={1.18}
                />
              </AdvancedMarker>

              {infoOpen && pinMarker && (
                <InfoWindow anchor={pinMarker} onCloseClick={() => setInfoOpen(false)}>
                  <div dir="rtl" className="text-xs space-y-1 max-w-[235px] p-0.5 text-slate-900">
                    <div className="font-extrabold text-slate-950">
                      {profile.governorateNameAr} ({profile.utilityId})
                    </div>
                    {profile.formattedAddressAr && (
                      <div className="text-[11px] text-slate-600 line-clamp-2">
                        {profile.formattedAddressAr}
                      </div>
                    )}
                    <div className="font-mono-num tabular-nums text-[11px] font-bold text-slate-800">
                      CSF: {profile.csfPct}% · سنوي {profile.avgAnnualAmbientTempC}°C · غبار {profile.dustImpactPct}%
                    </div>
                  </div>
                </InfoWindow>
              )}
            </Map>

            {isFetchingTelemetry && (
              <div className="absolute top-3 left-3 bg-slate-900/90 text-white text-[11px] font-bold px-3 py-1.5 rounded-lg shadow-sm">
                جاري مزامنة الطقس السنوي والغبار للموقع...
              </div>
            )}
          </div>
        )}
      </div>

      {/* Zone Legend & Coordinates Readout */}
      <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-600 px-1">
        <div className="flex flex-wrap items-center gap-3">
          <span className="inline-flex items-center gap-1.5 font-semibold">
            <span className="w-2.5 h-2.5 rounded-sm bg-emerald-600 inline-block" aria-hidden="true" />
            الشمال: 0.3% CSF
          </span>
          <span className="inline-flex items-center gap-1.5 font-semibold">
            <span className="w-2.5 h-2.5 rounded-sm bg-amber-500 inline-block" aria-hidden="true" />
            الوسط: 0.6% CSF
          </span>
          <span className="inline-flex items-center gap-1.5 font-semibold">
            <span className="w-2.5 h-2.5 rounded-sm bg-rose-600 inline-block" aria-hidden="true" />
            الجنوب والعقبة: 1.0% CSF
          </span>
        </div>
        <span dir="ltr" className="font-mono-num tabular-nums font-bold text-slate-700">
          {profile.lat.toFixed(4)}°N, {profile.lng.toFixed(4)}°E · {profile.elevationM}m
        </span>
      </div>
    </div>
  );
};

export const ClimateStressMapSelector: React.FC<ClimateStressMapSelectorProps> = ({
  selectedLat,
  selectedLng,
  liveTelemetry,
  onSelectCoordinates,
  onTelemetryResolved,
}) => {
  const {
    apiKey: mapsApiKey,
    isResolving: isResolvingMapsKey,
    error: mapsKeyError,
    retry: retryMapsKey,
  } = useGoogleMapsApiKey();
  const [providerError, setProviderError] = useState(false);
  const [providerRetryKey, setProviderRetryKey] = useState(0);
  const [isFetchingTelemetry, setIsFetchingTelemetry] = useState(false);
  const requestSeqRef = useRef(0);

  useEffect(() => {
    setProviderError(false);
  }, [mapsApiKey, providerRetryKey]);

  const handleRetryMap = useCallback(() => {
    setProviderError(false);
    setProviderRetryKey((k) => k + 1);
    retryMapsKey();
  }, [retryMapsKey]);

  const profile = useMemo(
    () => resolveClimateStressByCoordinates(selectedLat, selectedLng, liveTelemetry),
    [selectedLat, selectedLng, liveTelemetry]
  );

  const triggerLocationTelemetry = useCallback(
    async (lat: number, lng: number, addressOverride?: string) => {
      const seq = ++requestSeqRef.current;
      // Instant deterministic coordinate update first (zero lag on map click/drag)
      onSelectCoordinates(
        lat,
        lng,
        addressOverride ? { formattedAddressAr: addressOverride } : null
      );

      setIsFetchingTelemetry(true);
      try {
        const res = await fetch('/api/solar/climate-profile', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ lat, lng }),
        });

        if (res.status === 429) {
          window.dispatchEvent(new CustomEvent('gmp-quota-exceeded'));
          return;
        }

        const data = (await res.json().catch(() => null)) as {
          status?: string;
          telemetry?: SiteLiveClimateTelemetry;
        } | null;

        if (data?.status === 'RESOURCE_EXHAUSTED') {
          window.dispatchEvent(new CustomEvent('gmp-quota-exceeded'));
          return;
        }

        if (res.ok && data?.telemetry && seq === requestSeqRef.current) {
          const mergedTelemetry: SiteLiveClimateTelemetry = {
            ...data.telemetry,
            formattedAddressAr: addressOverride || data.telemetry.formattedAddressAr,
          };
          onTelemetryResolved?.(mergedTelemetry);
          onSelectCoordinates(lat, lng, mergedTelemetry);
        }
      } catch {
        // Offline/local fallback remains active seamlessly via deterministic resolver
      } finally {
        if (seq === requestSeqRef.current) {
          setIsFetchingTelemetry(false);
        }
      }
    },
    [onSelectCoordinates, onTelemetryResolved]
  );

  const csfToneClass =
    profile.climateRegion === 'north'
      ? 'text-emerald-700'
      : profile.climateRegion === 'south'
        ? 'text-rose-700'
        : 'text-amber-800';

  const dustToneClass =
    profile.dustImpactLevel === 'low'
      ? 'text-emerald-700'
      : profile.dustImpactLevel === 'high'
        ? 'text-rose-700'
        : 'text-amber-800';

  return (
    <div dir="rtl" className="bg-white border border-slate-200 rounded-2xl p-5 sm:p-6 space-y-5">
      {/* Header */}
      <div className="flex flex-wrap items-start justify-between gap-3 pb-4 border-b border-slate-100">
        <div className="space-y-1">
          <div className="flex items-center gap-2 text-xs font-extrabold text-emerald-700">
            <Globe2 className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span>الربط الجغرافي التلقائي لحاسبة الإجهاد المناخي (CSF Geo-Telemetry)</span>
          </div>
          <h3 className="font-display text-base sm:text-lg font-extrabold text-slate-900">
            انقر على خريطة Google Maps لقراءة الحرارة السنوية ومستوى الغبار وتحديث الإجهاد المناخي تلقائياً
          </h3>
        </div>

        {/* Quick Governorate Select synced with Map */}
        <div className="flex items-center gap-2 shrink-0">
          <label htmlFor="csf-gov-quick-select" className="text-xs font-bold text-slate-600">
            الانتقال لمحافظة:
          </label>
          <select
            id="csf-gov-quick-select"
            value={profile.governorateId}
            onChange={(e) => {
              const gov = JORDAN_GOVERNORATES.find((g) => g.id === e.target.value);
              if (gov) {
                void triggerLocationTelemetry(gov.lat, gov.lng, `محافظة ${gov.nameAr}`);
              }
            }}
            className="bg-slate-50 border border-slate-300 rounded-lg px-2.5 py-1.5 text-xs font-bold text-slate-900 focus:outline-none focus:border-emerald-600 cursor-pointer"
          >
            {JORDAN_GOVERNORATES.map((g) => (
              <option key={g.id} value={g.id}>
                {g.nameAr} ({g.regionAr})
              </option>
            ))}
          </select>
        </div>
      </div>

      {!profile.isWithinJordan && (
        <div className="flex items-start gap-2 text-xs text-amber-900 bg-amber-50 border border-amber-200 rounded-xl px-3.5 py-2.5">
          <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" aria-hidden="true" />
          <span>
            الإحداثيات المختارة تقع خارج الحدود التقريبية للمملكة الأردنية الهاشمية؛ تم ربط الحسابات بأقرب محافظة أردنية وهي{' '}
            <strong>{profile.governorateNameAr}</strong> (على بُعد{' '}
            <span className="font-mono-num tabular-nums">{profile.distanceFromCentroidKm} كم</span>).
          </span>
        </div>
      )}

      {/* Split Layout: Interactive Map + 4 Auto-Resolved CSF/Temp/Dust Cards */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        {/* Interactive Map Column */}
        <div className="lg:col-span-7">
          {mapsApiKey ? (
            <APIProvider
              key={`csf-gmp-${providerRetryKey}`}
              apiKey={mapsApiKey}
              language="ar"
              region="JO"
              libraries={['places', 'marker']}
              onError={() => setProviderError(true)}
            >
              <InnerCsfGoogleMap
                selectedLat={selectedLat}
                selectedLng={selectedLng}
                liveTelemetry={liveTelemetry}
                onSelectCoordinates={onSelectCoordinates}
                onTelemetryResolved={onTelemetryResolved}
                profile={profile}
                isFetchingTelemetry={isFetchingTelemetry}
                onTriggerFetch={(lat, lng, addr) => void triggerLocationTelemetry(lat, lng, addr)}
                providerError={providerError}
                onRetryMap={handleRetryMap}
              />
            </APIProvider>
          ) : isResolvingMapsKey ? (
            <div className="border border-slate-200 rounded-2xl p-6 bg-slate-50 h-[340px] sm:h-[380px] flex items-center justify-center text-xs sm:text-sm font-semibold text-slate-600">
              جاري تهيئة خرائط جوجل وقراءات الإجهاد المناخي...
            </div>
          ) : (
            /* Clean Interactive Fallback Grid if Maps Key is unavailable */
            <div className="border border-slate-200 rounded-2xl p-4 bg-slate-50 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="text-xs font-bold text-slate-700">
                  {mapsKeyError === 'network'
                    ? 'تعذر الاتصال بخادم الخرائط — اختر المحافظة لحساب الإجهاد المناخي والغبار:'
                    : 'اختر المحافظة أو أدخل إحداثيات الموقع لحساب الإجهاد المناخي والغبار:'}
                </div>
                <button
                  type="button"
                  onClick={handleRetryMap}
                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-white border border-slate-300 hover:border-slate-500 text-[11px] font-bold text-slate-800 cursor-pointer"
                >
                  <RotateCcw className="w-3 h-3" aria-hidden="true" />
                  <span>إعادة المحاولة</span>
                </button>
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                {JORDAN_GOVERNORATES.map((gov) => {
                  const active = gov.id === profile.governorateId;
                  return (
                    <button
                      key={gov.id}
                      type="button"
                      onClick={() => void triggerLocationTelemetry(gov.lat, gov.lng, `محافظة ${gov.nameAr}`)}
                      className={`text-right px-3 py-2 rounded-xl border text-xs transition-colors cursor-pointer ${
                        active
                          ? 'bg-slate-900 text-white border-slate-900 font-extrabold'
                          : 'bg-white text-slate-800 border-slate-200 hover:border-slate-400'
                      }`}
                    >
                      <div>{gov.nameAr}</div>
                      <div className={`text-[10px] font-mono-num ${active ? 'text-amber-300' : 'text-slate-500'}`}>
                        {gov.avgAnnualAmbientTempC}°C · غبار {gov.dustImpactPct}%
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          )}
        </div>

        {/* Auto-Derived Engineering Telemetry Column */}
        <div className="lg:col-span-5 space-y-3">
          {/* Card 1: Governorate & Utility Auto-Detection */}
          <div className="bg-slate-50 border border-slate-200 rounded-xl p-4 space-y-1.5">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-semibold text-slate-600 flex items-center gap-1.5">
                <MapPin className="w-3.5 h-3.5 text-emerald-700" aria-hidden="true" />
                <span>المحافظة وشركة التوزيع المحددة تلقائياً</span>
              </span>
              <span className="font-mono-num text-xs font-extrabold text-slate-900">
                {profile.utilityId}
              </span>
            </div>
            <div className="font-display text-lg font-extrabold text-slate-950">
              {profile.governorateNameAr}{' '}
              <span className="text-xs font-bold text-slate-600">
                ({profile.regionAr} · ارتفاع {profile.elevationM} م)
              </span>
            </div>
            <div className="text-[11px] text-slate-600 truncate">
              {profile.formattedAddressAr || `ضمن نطاق ${profile.governorateNameAr} (يبعد ${profile.distanceFromCentroidKm} كم عن المركز)`}
            </div>
          </div>

          {/* Card 2: Dynamic Climate Stress Factor (CSF) */}
          <div className="bg-slate-50 border border-slate-200 rounded-xl p-4 space-y-1.5">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-semibold text-slate-600 flex items-center gap-1.5">
                <Zap className="w-3.5 h-3.5 text-amber-600" aria-hidden="true" />
                <span>عامل الإجهاد المناخي المحدّث (CSF)</span>
              </span>
              <span dir="ltr" className={`font-mono-num tabular-nums text-xl font-extrabold ${csfToneClass}`}>
                {profile.csfPct.toFixed(2)}% / yr
              </span>
            </div>
            <div className="text-xs font-bold text-slate-800">
              {getCsfZoneLabelAr(profile.climateRegion)}
            </div>
            <div className="text-[11px] text-slate-700 font-mono-num tabular-nums">
              {profile.csfBreakdownAr}
            </div>
            <div className="text-[11px] text-slate-600">
              {profile.csfSource === 'coordinate_telemetry'
                ? `محدّث تلقائياً من القراءات المناخية والغبار لإحداثيات الموقع · الملاءمة المناخية (${profile.climateSuitabilityBonus}/10).`
                : `يُخصم سنوياً في منحنى الإنتاج غير الخطي · الملاءمة المناخية (${profile.climateSuitabilityBonus}/10).`}
            </div>
          </div>

          {/* Card 3: Annual & Live Temperature Profile */}
          <div className="bg-slate-50 border border-slate-200 rounded-xl p-4 space-y-2">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-semibold text-slate-600 flex items-center gap-1.5">
                <Thermometer className="w-3.5 h-3.5 text-rose-600" aria-hidden="true" />
                <span>قراءات درجات الحرارة السنوية والحية</span>
              </span>
              {profile.liveAmbientTempC !== null && (
                <span className="font-mono-num tabular-nums text-xs font-extrabold text-emerald-700">
                  الآن: {profile.liveAmbientTempC}°C
                </span>
              )}
            </div>

            <div className="grid grid-cols-3 gap-2 text-center bg-white border border-slate-200 rounded-lg p-2 text-xs">
              <div>
                <div className="text-[10px] text-slate-500">المتوسط السنوي</div>
                <div className="font-mono-num tabular-nums font-extrabold text-slate-900">
                  {profile.avgAnnualAmbientTempC}°C
                </div>
              </div>
              <div className="border-x border-slate-200">
                <div className="text-[10px] text-slate-500">ذروة الصيف</div>
                <div className="font-mono-num tabular-nums font-extrabold text-rose-700">
                  {profile.summerDesignTempC}°C
                </div>
              </div>
              <div>
                <div className="text-[10px] text-slate-500">حرارة الخلية</div>
                <div className="font-mono-num tabular-nums font-extrabold text-amber-800">
                  {profile.avgDaytimeCellTempC}°C
                </div>
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-1 text-[11px] text-slate-600">
              <span>
                الشتاء: {profile.winterDesignTempC}°C
                {profile.annualTempDeltaC !== 0 &&
                  ` (فرق سنوي ${profile.annualTempDeltaC > 0 ? '+' : ''}${profile.annualTempDeltaC}°C)`}
              </span>
              <span>غرفة البطاريات: {profile.recommendedBatteryRoomTempC}°C</span>
            </div>
          </div>

          {/* Card 4: Dust / Soiling Level & Recommended Cleaning */}
          <div className="bg-slate-50 border border-slate-200 rounded-xl p-4 space-y-1.5">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-semibold text-slate-600 flex items-center gap-1.5">
                <Wind className="w-3.5 h-3.5 text-amber-700" aria-hidden="true" />
                <span>مستوى الغبار وفقد الاتساخ السنوي</span>
              </span>
              <span dir="ltr" className={`font-mono-num tabular-nums text-base font-extrabold ${dustToneClass}`}>
                -{profile.dustImpactPct}%
              </span>
            </div>

            <div className="text-xs font-extrabold text-slate-900">
              التصنيف: <span className={dustToneClass}>{profile.dustImpactLevelAr}</span>
            </div>

            <p className="text-[11px] text-slate-600 leading-relaxed">{profile.dustImpactAr}</p>

            <div className="flex flex-wrap items-center justify-between gap-2 pt-1.5 border-t border-slate-200/80 text-[11px] font-semibold text-slate-700">
              <span>الغسيل الموصى به: {profile.recommendedCleaningFrequency} مرات/سنة</span>
              {(profile.annualPm10UgM3 !== null || profile.annualDustUgM3 !== null) && (
                <span dir="ltr" className="font-mono-num tabular-nums text-slate-800">
                  {profile.annualPm10UgM3 !== null ? `PM10: ${profile.annualPm10UgM3} µg/m³` : ''}
                  {profile.annualPm10UgM3 !== null && profile.annualDustUgM3 !== null ? ' · ' : ''}
                  {profile.annualDustUgM3 !== null ? `Dust: ${profile.annualDustUgM3} µg/m³` : ''}
                </span>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Required Google Maps Terms & Privacy Disclosure */}
      <div className="text-[11px] text-slate-500 flex flex-wrap items-center justify-between gap-2 pt-1">
        <span>
          تخضع خدمات الخرائط والموقع الجغرافي لـ{' '}
          <a
            href="https://maps.google.com/help/terms_maps/?utm_campaign=gmp_mcp_codeassist_v1_aistudio"
            target="_blank"
            rel="noopener noreferrer"
            className="underline hover:text-slate-700"
          >
            شروط خدمة خرائط جوجل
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
        <span className="font-mono-num tabular-nums">
          الوضع المناخي: {profile.governorate.climateCode}
        </span>
      </div>
    </div>
  );
};

export default ClimateStressMapSelector;

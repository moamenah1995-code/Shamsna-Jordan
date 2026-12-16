import React, { useEffect, useRef } from 'react';
import { useMap, useMapsLibrary } from '@vis.gl/react-google-maps';
import {
  LatLngPoint,
  MeasuredRoofZone,
  analyzePolygonRoofGeometry,
  computeGeodesicDistanceM,
} from '../utils/roofGeometryMeasure';

export type RoofMapInteractionMode = 'pin' | 'draw_area' | 'measure_azimuth';

export interface MeasuredBearingResult {
  line: [LatLngPoint, LatLngPoint];
  lengthM: number;
  wallBearingDeg: number;
  suggestedAzimuthDeg: number;
}

interface RoofAreaMeasureLayerProps {
  mode: RoofMapInteractionMode;
  zones: MeasuredRoofZone[];
  activeZoneId: string | null;
  draftPath: LatLngPoint[];
  bearingLine: MeasuredBearingResult | null;
  onDraftPathChange: (nextPath: LatLngPoint[]) => void;
  onCompletePolygon: (path: LatLngPoint[]) => void;
  onSelectZone: (zoneId: string) => void;
  onUpdateZonePath: (zoneId: string, nextPath: LatLngPoint[]) => void;
  onMeasuredBearingChange: (bearing: MeasuredBearingResult | null) => void;
  onCancelDraft: () => void;
}

function createVertexDotElement(colorHex: string, isFirstSnap = false): HTMLDivElement {
  const el = document.createElement('div');
  el.style.width = isFirstSnap ? '16px' : '11px';
  el.style.height = isFirstSnap ? '16px' : '11px';
  el.style.borderRadius = '9999px';
  el.style.backgroundColor = colorHex;
  el.style.border = '2.5px solid #ffffff';
  el.style.boxShadow = isFirstSnap
    ? '0 0 0 3px rgba(16, 185, 129, 0.35), 0 2px 6px rgba(0,0,0,0.4)'
    : '0 1px 4px rgba(0,0,0,0.45)';
  el.style.cursor = isFirstSnap ? 'pointer' : 'crosshair';
  el.style.transform = 'translate(0, 50%)';
  return el;
}

export const RoofAreaMeasureLayer: React.FC<RoofAreaMeasureLayerProps> = ({
  mode,
  zones,
  activeZoneId,
  draftPath,
  bearingLine,
  onDraftPathChange,
  onCompletePolygon,
  onSelectZone,
  onUpdateZonePath,
  onMeasuredBearingChange,
  onCancelDraft,
}) => {
  const map = useMap();
  const geometryLib = useMapsLibrary('geometry');
  const markerLib = useMapsLibrary('marker');

  // Keep latest callbacks & reactive state in refs so imperative map listeners never go stale
  const modeRef = useRef(mode);
  const draftPathRef = useRef<LatLngPoint[]>(draftPath);
  const bearingStartRef = useRef<LatLngPoint | null>(null);
  const callbacksRef = useRef({
    onDraftPathChange,
    onCompletePolygon,
    onSelectZone,
    onUpdateZonePath,
    onMeasuredBearingChange,
    onCancelDraft,
  });

  useEffect(() => {
    modeRef.current = mode;
    if (mode !== 'measure_azimuth') {
      bearingStartRef.current = null;
    }
  }, [mode]);

  useEffect(() => {
    draftPathRef.current = draftPath;
  }, [draftPath]);

  useEffect(() => {
    callbacksRef.current = {
      onDraftPathChange,
      onCompletePolygon,
      onSelectZone,
      onUpdateZonePath,
      onMeasuredBearingChange,
      onCancelDraft,
    };
  }, [
    onDraftPathChange,
    onCompletePolygon,
    onSelectZone,
    onUpdateZonePath,
    onMeasuredBearingChange,
    onCancelDraft,
  ]);

  // Refs for imperative Google Maps overlays (never stored in React state)
  const zonePolygonsRef = useRef<Record<string, google.maps.Polygon>>({});
  const draftPolygonRef = useRef<google.maps.Polygon | null>(null);
  const previewLineRef = useRef<google.maps.Polyline | null>(null);
  const draftMarkersRef = useRef<google.maps.marker.AdvancedMarkerElement[]>([]);
  const bearingPolylineRef = useRef<google.maps.Polyline | null>(null);

  // Sync map cursor & double-click zoom while drawing/measuring
  useEffect(() => {
    if (!map) return;
    const isInteractiveSurvey = mode === 'draw_area' || mode === 'measure_azimuth';
    map.setOptions({
      draggableCursor: isInteractiveSurvey ? 'crosshair' : null,
      disableDoubleClickZoom: mode === 'draw_area',
    });
    return () => {
      map.setOptions({
        draggableCursor: null,
        disableDoubleClickZoom: false,
      });
    };
  }, [map, mode]);

  // Keyboard shortcuts: Enter closes draft polygon, Escape cancels draft
  useEffect(() => {
    const handleKeyDown = (ev: KeyboardEvent) => {
      if (modeRef.current !== 'draw_area') return;
      if (ev.key === 'Escape') {
        callbacksRef.current.onCancelDraft();
      } else if (ev.key === 'Enter' && draftPathRef.current.length >= 3) {
        ev.preventDefault();
        callbacksRef.current.onCompletePolygon(draftPathRef.current);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);

  // Render & keep finalized editable polygons synced
  useEffect(() => {
    if (!map || typeof google === 'undefined') return;

    // Cleanup old polygons first
    Object.values(zonePolygonsRef.current).forEach((poly) => {
      google.maps.event.clearInstanceListeners(poly);
      poly.setMap(null);
    });
    zonePolygonsRef.current = {};

    const pathListeners: google.maps.MapsEventListener[] = [];

    zones.forEach((zone) => {
      if (zone.path.length < 3) return;
      const isSelected = zone.id === activeZoneId;
      const poly = new google.maps.Polygon({
        paths: zone.path,
        strokeColor: isSelected ? '#059669' : '#0284c7',
        strokeOpacity: 0.96,
        strokeWeight: isSelected ? 2.8 : 2,
        fillColor: isSelected ? '#10b981' : '#38bdf8',
        fillOpacity: isSelected ? 0.28 : 0.16,
        editable: isSelected && mode === 'pin',
        draggable: false,
        clickable: mode === 'pin',
        zIndex: isSelected ? 30 : 20,
        map,
      });

      const clickListener = poly.addListener('click', () => {
        callbacksRef.current.onSelectZone(zone.id);
      });
      pathListeners.push(clickListener);

      if (isSelected && mode === 'pin') {
        const mvcPath = poly.getPath();
        const syncEditedPath = () => {
          const updated: LatLngPoint[] = [];
          const len = mvcPath.getLength();
          for (let i = 0; i < len; i++) {
            const pt = mvcPath.getAt(i);
            updated.push({ lat: pt.lat(), lng: pt.lng() });
          }
          if (updated.length >= 3) {
            callbacksRef.current.onUpdateZonePath(zone.id, updated);
          }
        };
        pathListeners.push(
          mvcPath.addListener('set_at', syncEditedPath),
          mvcPath.addListener('insert_at', syncEditedPath),
          mvcPath.addListener('remove_at', syncEditedPath)
        );
      }

      zonePolygonsRef.current[zone.id] = poly;
    });

    return () => {
      pathListeners.forEach((l) => google.maps.event.removeListener(l));
      Object.values(zonePolygonsRef.current).forEach((poly) => {
        google.maps.event.clearInstanceListeners(poly);
        poly.setMap(null);
      });
      zonePolygonsRef.current = {};
    };
  }, [map, zones, activeZoneId, mode]);

  // Render in-progress polygon vertices and snap marker
  useEffect(() => {
    if (!map || typeof google === 'undefined') return;

    if (draftPolygonRef.current) {
      draftPolygonRef.current.setMap(null);
      draftPolygonRef.current = null;
    }
    draftMarkersRef.current.forEach((m) => {
      google.maps.event.clearInstanceListeners(m);
      m.map = null;
    });
    draftMarkersRef.current = [];

    if (mode !== 'draw_area' || draftPath.length === 0) {
      if (previewLineRef.current) {
        previewLineRef.current.setMap(null);
        previewLineRef.current = null;
      }
      return;
    }

    if (draftPath.length >= 2) {
      draftPolygonRef.current = new google.maps.Polygon({
        paths: draftPath,
        strokeColor: '#059669',
        strokeOpacity: 0.9,
        strokeWeight: 2.2,
        fillColor: '#10b981',
        fillOpacity: draftPath.length >= 3 ? 0.24 : 0,
        clickable: false,
        zIndex: 40,
        map,
      });
    }

    const AdvancedMarker =
      markerLib?.AdvancedMarkerElement ?? google.maps.marker?.AdvancedMarkerElement;

    if (AdvancedMarker) {
      draftPath.forEach((pt, idx) => {
        const isFirst = idx === 0;
        const canClose = isFirst && draftPath.length >= 3;
        const dotEl = createVertexDotElement(isFirst ? '#10b981' : '#f59e0b', canClose);
        const vertexMarker = new AdvancedMarker({
          map,
          position: pt,
          content: dotEl,
          gmpClickable: canClose,
          zIndex: isFirst ? 99 : 80,
          title: canClose ? 'انقر لإغلاق مضلع السطح' : `نقطة ${idx + 1}`,
        });

        if (canClose) {
          vertexMarker.addListener('click', () => {
            callbacksRef.current.onCompletePolygon(draftPathRef.current);
          });
        }
        draftMarkersRef.current.push(vertexMarker);
      });
    }

    return () => {
      if (draftPolygonRef.current) {
        draftPolygonRef.current.setMap(null);
        draftPolygonRef.current = null;
      }
      draftMarkersRef.current.forEach((m) => {
        google.maps.event.clearInstanceListeners(m);
        m.map = null;
      });
      draftMarkersRef.current = [];
    };
  }, [map, markerLib, mode, draftPath]);

  // Render measured bearing arrow line (for Roof Edge Azimuth measurement)
  useEffect(() => {
    if (!map || typeof google === 'undefined') return;
    if (bearingPolylineRef.current) {
      bearingPolylineRef.current.setMap(null);
      bearingPolylineRef.current = null;
    }

    if (!bearingLine) return;

    bearingPolylineRef.current = new google.maps.Polyline({
      path: bearingLine.line,
      strokeColor: '#06b6d4',
      strokeOpacity: 0.95,
      strokeWeight: 3.5,
      clickable: false,
      zIndex: 55,
      icons: [
        {
          icon: {
            path: google.maps.SymbolPath.FORWARD_CLOSED_ARROW,
            scale: 3.5,
            strokeColor: '#0e7490',
            fillColor: '#22d3ee',
            fillOpacity: 1,
          },
          offset: '100%',
        },
      ],
      map,
    });

    return () => {
      if (bearingPolylineRef.current) {
        bearingPolylineRef.current.setMap(null);
        bearingPolylineRef.current = null;
      }
    };
  }, [map, bearingLine]);

  // Attach imperative map listeners for drawing polygons & wall bearing measurements
  useEffect(() => {
    if (!map || typeof google === 'undefined') return;

    const ensurePreviewLine = () => {
      if (!previewLineRef.current) {
        previewLineRef.current = new google.maps.Polyline({
          strokeColor: '#f59e0b',
          strokeOpacity: 0,
          strokeWeight: 2,
          clickable: false,
          zIndex: 45,
          icons: [
            {
              icon: { path: 'M 0,-1 0,1', strokeOpacity: 0.9, scale: 3 },
              offset: '0',
              repeat: '12px',
            },
          ],
          map,
        });
      }
      return previewLineRef.current;
    };

    const handleClick = (ev: google.maps.MapMouseEvent) => {
      if (!ev.latLng) return;
      const activeMode = modeRef.current;
      const clickedPt: LatLngPoint = { lat: ev.latLng.lat(), lng: ev.latLng.lng() };

      if (activeMode === 'draw_area') {
        const current = draftPathRef.current;
        // Snap-close if user clicks within ~1.8m of the starting vertex when >=3 points exist
        if (current.length >= 3) {
          const distToFirst = computeGeodesicDistanceM(current[0], clickedPt);
          if (distToFirst <= 1.8) {
            callbacksRef.current.onCompletePolygon(current);
            return;
          }
        }
        callbacksRef.current.onDraftPathChange([...current, clickedPt]);
        return;
      }

      if (activeMode === 'measure_azimuth') {
        if (!bearingStartRef.current) {
          bearingStartRef.current = clickedPt;
          callbacksRef.current.onMeasuredBearingChange(null);
        } else {
          const startPt = bearingStartRef.current;
          bearingStartRef.current = null;
          if (previewLineRef.current) {
            previewLineRef.current.setMap(null);
            previewLineRef.current = null;
          }
          const geom = analyzePolygonRoofGeometry([startPt, clickedPt]);
          callbacksRef.current.onMeasuredBearingChange({
            line: [startPt, clickedPt],
            lengthM: geom.longestEdgeM,
            wallBearingDeg: geom.wallBearingDeg,
            suggestedAzimuthDeg: geom.suggestedAzimuthDeg,
          });
        }
      }
    };

    const handleMouseMove = (ev: google.maps.MapMouseEvent) => {
      if (!ev.latLng) return;
      const activeMode = modeRef.current;
      const cursorPt: LatLngPoint = { lat: ev.latLng.lat(), lng: ev.latLng.lng() };

      if (activeMode === 'draw_area' && draftPathRef.current.length >= 1) {
        const line = ensurePreviewLine();
        const lastPt = draftPathRef.current[draftPathRef.current.length - 1];
        line.setPath([lastPt, cursorPt]);
        return;
      }

      if (activeMode === 'measure_azimuth' && bearingStartRef.current) {
        const line = ensurePreviewLine();
        line.setPath([bearingStartRef.current, cursorPt]);
        return;
      }

      if (previewLineRef.current) {
        previewLineRef.current.setMap(null);
        previewLineRef.current = null;
      }
    };

    const handleDblClick = (ev: google.maps.MapMouseEvent) => {
      if (modeRef.current !== 'draw_area') return;
      ev.domEvent?.preventDefault?.();
      ev.domEvent?.stopPropagation?.();
      const path = draftPathRef.current;
      if (path.length >= 3) {
        callbacksRef.current.onCompletePolygon(path);
      }
    };

    const clickL = map.addListener('click', handleClick);
    const moveL = map.addListener('mousemove', handleMouseMove);
    const dblL = map.addListener('dblclick', handleDblClick);

    return () => {
      google.maps.event.removeListener(clickL);
      google.maps.event.removeListener(moveL);
      google.maps.event.removeListener(dblL);
      if (previewLineRef.current) {
        previewLineRef.current.setMap(null);
        previewLineRef.current = null;
      }
    };
  }, [map, geometryLib]);

  return null;
};

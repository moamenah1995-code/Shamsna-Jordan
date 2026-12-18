import React, { useEffect, useRef } from 'react';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import {
  type LatLngPoint,
  type MeasuredRoofZone,
  analyzePolygonRoofGeometry,
  computeGeodesicDistanceM,
} from '../utils/roofGeometryMeasure';
import type { RoofMapTypeId } from '../utils/visitorFlowStorage';
import type {
  MeasuredBearingResult,
  RoofMapInteractionMode,
} from './RoofAreaMeasureLayer';

interface InteractiveSatelliteFallbackMapProps {
  pinPos: LatLngPoint;
  panTarget: LatLngPoint;
  panZoom: number;
  panTrigger: number;
  mapType: RoofMapTypeId;
  mode: RoofMapInteractionMode;
  zones: MeasuredRoofZone[];
  activeZoneId: string | null;
  draftPath: LatLngPoint[];
  bearingLine: MeasuredBearingResult | null;
  onPinChange: (pt: LatLngPoint) => void;
  onDraftPathChange: (nextPath: LatLngPoint[]) => void;
  onCompletePolygon: (path: LatLngPoint[]) => void;
  onSelectZone: (zoneId: string) => void;
  onMeasuredBearingChange: (bearing: MeasuredBearingResult | null) => void;
}

function createPinIcon(): L.DivIcon {
  return L.divIcon({
    className: 'shamsuna-leaflet-pin',
    html: `<div style="width:28px;height:28px;border-radius:9999px 9999px 9999px 0;transform:rotate(-45deg);background:#f59e0b;border:3px solid #0f172a;box-shadow:0 3px 10px rgba(0,0,0,0.45);display:flex;align-items:center;justify-content:center;"><div style="width:9px;height:9px;border-radius:9999px;background:#0f172a;"></div></div>`,
    iconSize: [28, 28],
    iconAnchor: [14, 28],
  });
}

function createVertexIcon(colorHex: string, isFirstSnap = false): L.DivIcon {
  const size = isFirstSnap ? 16 : 12;
  return L.divIcon({
    className: 'shamsuna-leaflet-vertex',
    html: `<div style="width:${size}px;height:${size}px;border-radius:9999px;background:${colorHex};border:2.5px solid #ffffff;box-shadow:${
      isFirstSnap
        ? '0 0 0 3px rgba(16,185,129,0.4),0 2px 6px rgba(0,0,0,0.4)'
        : '0 1px 4px rgba(0,0,0,0.45)'
    };cursor:${isFirstSnap ? 'pointer' : 'crosshair'};"></div>`,
    iconSize: [size, size],
    iconAnchor: [size / 2, size / 2],
  });
}

function buildTileLayers(mapType: RoofMapTypeId): L.TileLayer[] {
  if (mapType === 'satellite') {
    return [
      L.tileLayer(
        'https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}',
        {
          attribution: 'Imagery © Esri',
          maxNativeZoom: 18,
          maxZoom: 21,
        }
      ),
    ];
  }

  if (mapType === 'hybrid') {
    return [
      L.tileLayer(
        'https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}',
        {
          attribution: 'Imagery © Esri',
          maxNativeZoom: 18,
          maxZoom: 21,
        }
      ),
      L.tileLayer(
        'https://services.arcgisonline.com/ArcGIS/rest/services/Reference/World_Boundaries_and_Places/MapServer/tile/{z}/{y}/{x}',
        {
          maxNativeZoom: 18,
          maxZoom: 21,
          opacity: 0.9,
        }
      ),
    ];
  }

  if (mapType === 'terrain') {
    return [
      L.tileLayer(
        'https://server.arcgisonline.com/ArcGIS/rest/services/World_Topo_Map/MapServer/tile/{z}/{y}/{x}',
        {
          attribution: 'Topo © Esri',
          maxNativeZoom: 18,
          maxZoom: 20,
        }
      ),
    ];
  }

  // roadmap
  return [
    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      attribution: '© OpenStreetMap',
      maxNativeZoom: 19,
      maxZoom: 21,
    }),
  ];
}

export const InteractiveSatelliteFallbackMap: React.FC<
  InteractiveSatelliteFallbackMapProps
> = ({
  pinPos,
  panTarget,
  panZoom,
  panTrigger,
  mapType,
  mode,
  zones,
  activeZoneId,
  draftPath,
  bearingLine,
  onPinChange,
  onDraftPathChange,
  onCompletePolygon,
  onSelectZone,
  onMeasuredBearingChange,
}) => {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<L.Map | null>(null);
  const tileLayerGroupRef = useRef<L.LayerGroup | null>(null);
  const overlayGroupRef = useRef<L.LayerGroup | null>(null);
  const pinMarkerRef = useRef<L.Marker | null>(null);
  const previewLineRef = useRef<L.Polyline | null>(null);
  const bearingStartRef = useRef<LatLngPoint | null>(null);

  const modeRef = useRef(mode);
  const draftPathRef = useRef(draftPath);
  const callbacksRef = useRef({
    onPinChange,
    onDraftPathChange,
    onCompletePolygon,
    onSelectZone,
    onMeasuredBearingChange,
  });

  useEffect(() => {
    modeRef.current = mode;
    if (mode !== 'measure_azimuth') {
      bearingStartRef.current = null;
    }
    if (containerRef.current) {
      containerRef.current.style.cursor =
        mode === 'draw_area' || mode === 'measure_azimuth' ? 'crosshair' : 'grab';
    }
  }, [mode]);

  useEffect(() => {
    draftPathRef.current = draftPath;
  }, [draftPath]);

  useEffect(() => {
    callbacksRef.current = {
      onPinChange,
      onDraftPathChange,
      onCompletePolygon,
      onSelectZone,
      onMeasuredBearingChange,
    };
  }, [
    onPinChange,
    onDraftPathChange,
    onCompletePolygon,
    onSelectZone,
    onMeasuredBearingChange,
  ]);

  // Initialize Leaflet map once
  useEffect(() => {
    const el = containerRef.current;
    if (!el || mapRef.current) return;

    const map = L.map(el, {
      center: [pinPos.lat, pinPos.lng],
      zoom: 18,
      maxZoom: 21,
      minZoom: 6,
      zoomControl: true,
      doubleClickZoom: true,
    });

    const tileGroup = L.layerGroup().addTo(map);
    const overlayGroup = L.layerGroup().addTo(map);

    const pinMarker = L.marker([pinPos.lat, pinPos.lng], {
      icon: createPinIcon(),
      draggable: true,
      title: 'موقع المنزل (اسحب للتعديل)',
    }).addTo(map);

    pinMarker.on('dragend', () => {
      const ll = pinMarker.getLatLng();
      callbacksRef.current.onPinChange({
        lat: Number(ll.lat.toFixed(6)),
        lng: Number(ll.lng.toFixed(6)),
      });
    });

    map.on('click', (ev: L.LeafletMouseEvent) => {
      const clickedPt: LatLngPoint = {
        lat: Number(ev.latlng.lat.toFixed(6)),
        lng: Number(ev.latlng.lng.toFixed(6)),
      };
      const activeMode = modeRef.current;

      if (activeMode === 'pin') {
        callbacksRef.current.onPinChange(clickedPt);
        return;
      }

      if (activeMode === 'draw_area') {
        const current = draftPathRef.current;
        if (current.length >= 3) {
          const distToFirst = computeGeodesicDistanceM(current[0], clickedPt);
          if (distToFirst <= 2.2) {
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
            previewLineRef.current.remove();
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
    });

    map.on('mousemove', (ev: L.LeafletMouseEvent) => {
      const activeMode = modeRef.current;
      const cursorPt: LatLngPoint = { lat: ev.latlng.lat, lng: ev.latlng.lng };

      const ensureLine = () => {
        if (!previewLineRef.current) {
          previewLineRef.current = L.polyline([], {
            color: '#f59e0b',
            weight: 2.2,
            dashArray: '6 6',
            interactive: false,
          }).addTo(map);
        }
        return previewLineRef.current;
      };

      if (activeMode === 'draw_area' && draftPathRef.current.length >= 1) {
        const last = draftPathRef.current[draftPathRef.current.length - 1];
        ensureLine().setLatLngs([
          [last.lat, last.lng],
          [cursorPt.lat, cursorPt.lng],
        ]);
        return;
      }

      if (activeMode === 'measure_azimuth' && bearingStartRef.current) {
        const start = bearingStartRef.current;
        ensureLine().setLatLngs([
          [start.lat, start.lng],
          [cursorPt.lat, cursorPt.lng],
        ]);
        return;
      }

      if (previewLineRef.current) {
        previewLineRef.current.remove();
        previewLineRef.current = null;
      }
    });

    map.on('dblclick', () => {
      if (modeRef.current === 'draw_area' && draftPathRef.current.length >= 3) {
        callbacksRef.current.onCompletePolygon(draftPathRef.current);
      }
    });

    mapRef.current = map;
    tileLayerGroupRef.current = tileGroup;
    overlayGroupRef.current = overlayGroup;
    pinMarkerRef.current = pinMarker;

    // Ensure proper rendering inside animated/flex modal
    const t1 = window.setTimeout(() => map.invalidateSize(), 120);
    const t2 = window.setTimeout(() => map.invalidateSize(), 420);

    return () => {
      window.clearTimeout(t1);
      window.clearTimeout(t2);
      if (previewLineRef.current) {
        previewLineRef.current.remove();
        previewLineRef.current = null;
      }
      map.remove();
      mapRef.current = null;
      tileLayerGroupRef.current = null;
      overlayGroupRef.current = null;
      pinMarkerRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Update doubleClickZoom based on active mode
  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;
    if (mode === 'draw_area') {
      map.doubleClickZoom.disable();
    } else {
      map.doubleClickZoom.enable();
    }
  }, [mode]);

  // Swap tile layers when user changes mapType
  useEffect(() => {
    const group = tileLayerGroupRef.current;
    if (!group) return;
    group.clearLayers();
    buildTileLayers(mapType).forEach((layer) => layer.addTo(group));
  }, [mapType]);

  // Sync pin marker position
  useEffect(() => {
    if (pinMarkerRef.current) {
      pinMarkerRef.current.setLatLng([pinPos.lat, pinPos.lng]);
    }
  }, [pinPos.lat, pinPos.lng]);

  // Smooth pan/zoom only on explicit trigger (search, GPS, preset buttons, governorate click)
  useEffect(() => {
    const map = mapRef.current;
    if (!map || panTrigger === 0) return;
    map.setView([panTarget.lat, panTarget.lng], Math.min(21, Math.max(6, panZoom)), {
      animate: true,
    });
  }, [panTarget.lat, panTarget.lng, panZoom, panTrigger]);

  // Render finalized roof zones, in-progress polygon vertices, and measured wall bearing line
  useEffect(() => {
    const group = overlayGroupRef.current;
    if (!group) return;
    group.clearLayers();

    zones.forEach((zone) => {
      if (zone.path.length < 3) return;
      const isSelected = zone.id === activeZoneId;
      const poly = L.polygon(
        zone.path.map((p) => [p.lat, p.lng] as [number, number]),
        {
          color: isSelected ? '#059669' : '#0284c7',
          weight: isSelected ? 3 : 2,
          fillColor: isSelected ? '#10b981' : '#38bdf8',
          fillOpacity: isSelected ? 0.28 : 0.18,
        }
      ).addTo(group);

      poly.on('click', () => {
        if (modeRef.current === 'pin') {
          callbacksRef.current.onSelectZone(zone.id);
        }
      });
    });

    if (mode === 'draw_area' && draftPath.length > 0) {
      if (draftPath.length >= 2) {
        L.polygon(
          draftPath.map((p) => [p.lat, p.lng] as [number, number]),
          {
            color: '#059669',
            weight: 2.2,
            fillColor: '#10b981',
            fillOpacity: draftPath.length >= 3 ? 0.25 : 0,
            interactive: false,
          }
        ).addTo(group);
      }

      draftPath.forEach((pt, idx) => {
        const isFirst = idx === 0;
        const canClose = isFirst && draftPath.length >= 3;
        const vertex = L.marker([pt.lat, pt.lng], {
          icon: createVertexIcon(isFirst ? '#10b981' : '#f59e0b', canClose),
          interactive: canClose,
          title: canClose ? 'انقر لإغلاق مضلع السطح' : `نقطة ${idx + 1}`,
        }).addTo(group);

        if (canClose) {
          vertex.on('click', (ev) => {
            L.DomEvent.stopPropagation(ev);
            callbacksRef.current.onCompletePolygon(draftPathRef.current);
          });
        }
      });
    }

    if (bearingLine) {
      L.polyline(
        bearingLine.line.map((p) => [p.lat, p.lng] as [number, number]),
        {
          color: '#06b6d4',
          weight: 3.5,
          interactive: false,
        }
      ).addTo(group);

      const endPt = bearingLine.line[1];
      L.circleMarker([endPt.lat, endPt.lng], {
        radius: 5,
        color: '#0e7490',
        fillColor: '#22d3ee',
        fillOpacity: 1,
        weight: 2,
        interactive: false,
      }).addTo(group);
    }
  }, [zones, activeZoneId, mode, draftPath, bearingLine]);

  return (
    <div
      ref={containerRef}
      dir="ltr"
      className="w-full h-full z-0"
      aria-label="خريطة الأقمار الصناعية التفاعلية لتحديد المنزل والسطح"
    />
  );
};

export default InteractiveSatelliteFallbackMap;

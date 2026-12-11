import {
  DEFAULT_ROOF_DEPTH_M,
  DEFAULT_ROOF_WIDTH_M,
  SeasonProfileId,
  ShadingSimulationConfig,
  ShadingSimulationSnapshot,
  ShadingSimulationUserState,
  computeSolarPosition,
  createDefaultShadingState,
  runShadingSimulation,
} from './solarShadingSimulation';

export interface StoredShading3dSnapshot {
  dataUrl: string;
  season: SeasonProfileId;
  solarHour: number;
  capturedAt: number;
}

let latestShading3dSnapshot: StoredShading3dSnapshot | null = null;

export function setLatestShading3dSnapshot(snapshot: StoredShading3dSnapshot) {
  latestShading3dSnapshot = snapshot;
}

export function getLatestShading3dSnapshot(): StoredShading3dSnapshot | null {
  return latestShading3dSnapshot;
}

export interface BuildShadingReportParams {
  latitudeDeg: number;
  optimalTiltDeg: number;
  mountingType: 'rooftop' | 'elevated';
  requiredAreaM2: number;
  panelCount: number;
  panelWattage: number;
  azimuthDeg?: number;
  tiltDeg?: number;
  shadingSimConfig?: ShadingSimulationUserState;
  season?: SeasonProfileId;
  solarHour?: number;
}

export interface ComputedShadingReportData {
  config: ShadingSimulationConfig;
  snapshot: ShadingSimulationSnapshot;
  season: SeasonProfileId;
  solarHour: number;
}

export function buildShadingReportData(
  params: BuildShadingReportParams
): ComputedShadingReportData {
  const userState: ShadingSimulationUserState =
    params.shadingSimConfig ?? createDefaultShadingState();

  const config: ShadingSimulationConfig = {
    ...userState,
    latitudeDeg: params.latitudeDeg,
    mountingType: params.mountingType,
    requiredAreaM2: Math.max(8, params.requiredAreaM2 || 16),
    panelCount: Math.max(1, params.panelCount || 8),
    panelWattage: params.panelWattage || 610,
    panelAzimuthDeg: params.azimuthDeg ?? 180,
    panelTiltDeg: params.tiltDeg ?? params.optimalTiltDeg,
  };

  const season: SeasonProfileId = params.season ?? 'winter';
  const solarHour: number = params.solarHour ?? 10.5;
  const snapshot = runShadingSimulation(config, season, solarHour);

  return {
    config,
    snapshot,
    season,
    solarHour,
  };
}

/**
 * Renders a crisp, high-contrast procedural architectural sun-path & shadow projection
 * diagram onto an offscreen canvas when a live WebGL 3D capture isn't available yet.
 */
export function renderProceduralSunPathSnapshot(
  config: ShadingSimulationConfig,
  snapshot: ShadingSimulationSnapshot,
  season: SeasonProfileId,
  solarHour: number
): string {
  const width = 1120;
  const height = 560;
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) return '';

  // Clean light architectural blueprint backdrop
  const bgGrad = ctx.createLinearGradient(0, 0, 0, height);
  bgGrad.addColorStop(0, '#0f172a');
  bgGrad.addColorStop(1, '#1e293b');
  ctx.fillStyle = bgGrad;
  ctx.fillRect(0, 0, width, height);

  // Subtle coordinate grid
  ctx.strokeStyle = 'rgba(148, 163, 184, 0.1)';
  ctx.lineWidth = 1;
  for (let gx = 0; gx <= width; gx += 40) {
    ctx.beginPath();
    ctx.moveTo(gx, 0);
    ctx.lineTo(gx, height);
    ctx.stroke();
  }
  for (let gy = 0; gy <= height; gy += 40) {
    ctx.beginPath();
    ctx.moveTo(0, gy);
    ctx.lineTo(width, gy);
    ctx.stroke();
  }

  // Left half: Roof Top-Down Architectural CAD + Real Cast Shadows (0..560)
  const padLeft = 48;
  const padTop = 64;
  const mapMaxW = 460;
  const mapMaxH = 420;
  const scale = Math.min(mapMaxW / config.roofWidthM, mapMaxH / config.roofDepthM);
  const drawW = config.roofWidthM * scale;
  const drawH = config.roofDepthM * scale;
  const originX = padLeft + (mapMaxW - drawW) / 2;
  const originY = padTop + (mapMaxH - drawH) / 2;

  // Title Left
  ctx.fillStyle = '#e2e8f0';
  ctx.font = 'bold 16px sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText(
    `Roof CAD & Shadow Footprint (${config.roofWidthM}m x ${config.roofDepthM}m)`,
    padLeft,
    36
  );

  // Roof concrete surface
  ctx.fillStyle = '#e7e5e4';
  ctx.fillRect(originX, originY, drawW, drawH);

  // Roof 1m grid
  ctx.strokeStyle = 'rgba(100, 116, 139, 0.25)';
  ctx.lineWidth = 1;
  for (let x = 0; x <= config.roofWidthM; x++) {
    ctx.beginPath();
    ctx.moveTo(originX + x * scale, originY);
    ctx.lineTo(originX + x * scale, originY + drawH);
    ctx.stroke();
  }
  for (let y = 0; y <= config.roofDepthM; y++) {
    ctx.beginPath();
    ctx.moveTo(originX, originY + y * scale);
    ctx.lineTo(originX + drawW, originY + y * scale);
    ctx.stroke();
  }

  // Parapet walls
  if (config.parapet.enabled) {
    ctx.strokeStyle = '#64748b';
    ctx.lineWidth = 5;
    if (config.parapet.sides.north) {
      ctx.beginPath();
      ctx.moveTo(originX, originY);
      ctx.lineTo(originX + drawW, originY);
      ctx.stroke();
    }
    if (config.parapet.sides.south) {
      ctx.beginPath();
      ctx.moveTo(originX, originY + drawH);
      ctx.lineTo(originX + drawW, originY + drawH);
      ctx.stroke();
    }
    if (config.parapet.sides.east) {
      ctx.beginPath();
      ctx.moveTo(originX + drawW, originY);
      ctx.lineTo(originX + drawW, originY + drawH);
      ctx.stroke();
    }
    if (config.parapet.sides.west) {
      ctx.beginPath();
      ctx.moveTo(originX, originY);
      ctx.lineTo(originX, originY + drawH);
      ctx.stroke();
    }
  }

  // PV Panels
  for (const p of snapshot.panelCells) {
    ctx.fillStyle = p.shaded ? '#dc2626' : '#0f2d5e';
    ctx.fillRect(originX + p.x * scale, originY + p.y * scale, p.w * scale, p.h * scale);
    ctx.strokeStyle = p.shaded ? '#fca5a5' : '#60a5fa';
    ctx.lineWidth = 1;
    ctx.strokeRect(originX + p.x * scale, originY + p.y * scale, p.w * scale, p.h * scale);
  }

  // Cast Shadows clipped to roof
  ctx.save();
  ctx.beginPath();
  ctx.rect(originX, originY, drawW, drawH);
  ctx.clip();
  for (const sh of snapshot.castShadows) {
    if (sh.polygon.length < 3) continue;
    ctx.beginPath();
    ctx.moveTo(originX + sh.polygon[0].x * scale, originY + sh.polygon[0].y * scale);
    for (let i = 1; i < sh.polygon.length; i++) {
      ctx.lineTo(originX + sh.polygon[i].x * scale, originY + sh.polygon[i].y * scale);
    }
    ctx.closePath();
    ctx.fillStyle = 'rgba(15, 23, 42, 0.56)';
    ctx.fill();
  }
  ctx.restore();

  // Water tanks
  for (const tank of config.tanks) {
    if (!tank.enabled) continue;
    ctx.fillStyle = '#0284c7';
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 2;
    const cx = originX + tank.xM * scale;
    const cy = originY + tank.yM * scale;
    if (tank.shape === 'cylinder') {
      ctx.beginPath();
      ctx.arc(cx, cy, (tank.widthM * scale) / 2, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    } else {
      ctx.fillRect(
        cx - (tank.widthM * scale) / 2,
        cy - (tank.depthM * scale) / 2,
        tank.widthM * scale,
        tank.depthM * scale
      );
      ctx.strokeRect(
        cx - (tank.widthM * scale) / 2,
        cy - (tank.depthM * scale) / 2,
        tank.widthM * scale,
        tank.depthM * scale
      );
    }
  }

  // Stairwell bulkhead
  if (config.bulkhead.enabled) {
    ctx.fillStyle = '#475569';
    ctx.strokeStyle = '#cbd5e1';
    ctx.lineWidth = 2;
    const bx = originX + (config.bulkhead.xM - config.bulkhead.widthM / 2) * scale;
    const by = originY + (config.bulkhead.yM - config.bulkhead.depthM / 2) * scale;
    ctx.fillRect(bx, by, config.bulkhead.widthM * scale, config.bulkhead.depthM * scale);
    ctx.strokeRect(bx, by, config.bulkhead.widthM * scale, config.bulkhead.depthM * scale);
  }

  // Right half: Celestial 3D Sun-Path Dome Envelope Projection
  const domeCx = 830;
  const domeCy = 310;
  const domeRx = 220;
  const domeRy = 180;

  ctx.fillStyle = '#e2e8f0';
  ctx.font = 'bold 16px sans-serif';
  ctx.fillText(
    `Sun-Path Dome · Lat ${config.latitudeDeg.toFixed(2)}°N (${season.toUpperCase()})`,
    domeCx - 210,
    36
  );

  // Horizon ellipse
  ctx.strokeStyle = 'rgba(148, 163, 184, 0.45)';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.ellipse(domeCx, domeCy + 60, domeRx, domeRy * 0.48, 0, 0, Math.PI * 2);
  ctx.stroke();

  // Seasonal Sun-Path arcs (project Azimuth/Altitude onto pseudo-3D ellipse)
  const seasonsToDraw: Array<{ id: SeasonProfileId; color: string; width: number }> = [
    { id: 'winter', color: '#ea580c', width: season === 'winter' ? 4 : 2 },
    {
      id: season === 'autumn' ? 'autumn' : 'spring',
      color: '#f59e0b',
      width: season === 'spring' || season === 'autumn' ? 4 : 2,
    },
    { id: 'summer', color: '#eab308', width: season === 'summer' ? 4 : 2 },
  ];

  const projectSun = (altDeg: number, azDeg: number) => {
    const azRad = (azDeg * Math.PI) / 180;
    const altRad = (Math.max(0, altDeg) * Math.PI) / 180;
    const r = domeRx * Math.cos(altRad);
    const sx = domeCx + r * Math.sin(azRad);
    const sy = domeCy + 60 - r * Math.cos(azRad) * 0.45 - domeRy * Math.sin(altRad);
    return { x: sx, y: sy };
  };

  for (const sArc of seasonsToDraw) {
    ctx.strokeStyle = sArc.color;
    ctx.lineWidth = sArc.width;
    ctx.beginPath();
    let started = false;
    for (let h = 5.5; h <= 18.5; h += 0.25) {
      const sp = computeSolarPosition(config.latitudeDeg, sArc.id, h);
      if (!sp.isDaylight) continue;
      const pt = projectSun(sp.altitudeDeg, sp.azimuthDeg);
      if (!started) {
        ctx.moveTo(pt.x, pt.y);
        started = true;
      } else {
        ctx.lineTo(pt.x, pt.y);
      }
    }
    ctx.stroke();
  }

  // Solar Orb & Live Beam
  if (snapshot.solarPos.isDaylight) {
    const orb = projectSun(snapshot.solarPos.altitudeDeg, snapshot.solarPos.azimuthDeg);
    ctx.strokeStyle = 'rgba(251, 191, 36, 0.7)';
    ctx.setLineDash([6, 4]);
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(orb.x, orb.y);
    ctx.lineTo(domeCx, domeCy + 60);
    ctx.stroke();
    ctx.setLineDash([]);

    ctx.fillStyle = '#fbbf24';
    ctx.beginPath();
    ctx.arc(orb.x, orb.y, 11, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 2;
    ctx.stroke();
  }

  // Compass Labels on horizon
  ctx.fillStyle = '#94a3b8';
  ctx.font = 'bold 12px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('N (0°)', domeCx, domeCy + 60 - domeRy * 0.52);
  ctx.fillStyle = '#fbbf24';
  ctx.fillText('S (180°)', domeCx, domeCy + 60 + domeRy * 0.58);
  ctx.fillStyle = '#94a3b8';
  ctx.fillText('E (90°)', domeCx + domeRx + 24, domeCy + 64);
  ctx.fillText('W (270°)', domeCx - domeRx - 26, domeCy + 64);

  // Telemetry Bar at Bottom
  ctx.fillStyle = 'rgba(15, 23, 42, 0.85)';
  ctx.fillRect(0, height - 42, width, 42);
  ctx.fillStyle = '#e2e8f0';
  ctx.font = 'bold 13px monospace';
  ctx.textAlign = 'center';
  ctx.fillText(
    `Solar Hour: ${solarHour.toFixed(1)}h   |   Altitude: ${snapshot.solarPos.altitudeDeg}°   |   Azimuth: ${snapshot.solarPos.azimuthDeg}°   |   Weighted Annual Loss: ${snapshot.annualWeightedShadingLossPct}%`,
    width / 2,
    height - 17
  );

  return canvas.toDataURL('image/jpeg', 0.9);
}

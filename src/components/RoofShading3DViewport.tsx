import React, {
  forwardRef,
  useEffect,
  useImperativeHandle,
  useRef,
  useState,
} from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { Eye, EyeOff, RotateCcw, Sun } from 'lucide-react';
import {
  CardinalDirection4,
  SeasonProfileId,
  ShadingSimulationConfig,
  ShadingSimulationSnapshot,
  computeSolarPosition,
} from '../utils/solarShadingSimulation';

type CameraPresetId = 'isometric' | 'top' | 'south' | 'east' | 'winter_low';

export interface RoofShading3DViewportHandle {
  captureSnapshot: () => string | null;
}

interface RoofShading3DViewportProps {
  config: ShadingSimulationConfig;
  snapshot: ShadingSimulationSnapshot;
  season: SeasonProfileId;
  solarHour: number;
  selectedTankId: string | null;
  onSelectTank?: (tankId: string) => void;
  onSnapshotCaptured?: (dataUrl: string) => void;
}

const DEG_TO_RAD = Math.PI / 180;

// Module-scope reusable scratch math objects (zero GC in animation/render)
const _camTargetPos = new THREE.Vector3();
const _camTargetLook = new THREE.Vector3();
const _nodeMatrix = new THREE.Matrix4();

function detectSoftwareWebGL(): boolean {
  try {
    const probeCanvas = document.createElement('canvas');
    const gl = probeCanvas.getContext('webgl2') || probeCanvas.getContext('webgl');
    if (!gl) return true;
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
    const rendererName = String(gl.getParameter(param) || '');
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(rendererName);
  } catch {
    return true;
  }
}

function createRoofSlabTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.fillStyle = '#e7e5e4';
    ctx.fillRect(0, 0, 512, 512);

    // Subtle limestone/concrete aggregate grain
    ctx.fillStyle = 'rgba(120, 113, 108, 0.08)';
    for (let i = 0; i < 900; i++) {
      const rx = ((i * 73) % 512);
      const ry = ((i * 137) % 512);
      ctx.fillRect(rx, ry, 2, 2);
    }

    // 1-meter architectural tile grid lines
    ctx.strokeStyle = 'rgba(100, 116, 139, 0.25)';
    ctx.lineWidth = 2;
    const step = 64;
    for (let p = 0; p <= 512; p += step) {
      ctx.beginPath();
      ctx.moveTo(p, 0);
      ctx.lineTo(p, 512);
      ctx.stroke();

      ctx.beginPath();
      ctx.moveTo(0, p);
      ctx.lineTo(512, p);
      ctx.stroke();
    }
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(4, 4);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAnisotropy;
  return tex;
}

function createSolarCellTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 512;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.fillStyle = '#0f2347';
    ctx.fillRect(0, 0, 256, 512);

    // Subtle half-cut silicon cells (6 x 12)
    ctx.strokeStyle = 'rgba(148, 163, 184, 0.38)';
    ctx.lineWidth = 2;
    for (let c = 0; c <= 6; c++) {
      const x = (c / 6) * 256;
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, 512);
      ctx.stroke();
    }
    for (let r = 0; r <= 12; r++) {
      const y = (r / 12) * 512;
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(256, y);
      ctx.stroke();
    }

    // Center busbar separator
    ctx.strokeStyle = 'rgba(226, 232, 240, 0.55)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(0, 256);
    ctx.lineTo(256, 256);
    ctx.stroke();
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAnisotropy;
  return tex;
}

function createCompassLabelTexture(text: string, accent = false): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 96;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.clearRect(0, 0, 256, 96);
    ctx.fillStyle = accent ? 'rgba(217, 119, 6, 0.92)' : 'rgba(15, 23, 42, 0.85)';
    ctx.beginPath();
    ctx.roundRect(16, 16, 224, 64, 14);
    ctx.fill();

    ctx.font = 'bold 30px sans-serif';
    ctx.fillStyle = '#ffffff';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(text, 128, 49);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function solarAnglesToVector(altitudeDeg: number, azimuthDeg: number, radius: number): THREE.Vector3 {
  const alt = Math.max(2, altitudeDeg) * DEG_TO_RAD;
  const az = azimuthDeg * DEG_TO_RAD;
  const x = radius * Math.cos(alt) * Math.sin(az);
  const y = radius * Math.sin(alt);
  const z = -radius * Math.cos(alt) * Math.cos(az);
  return new THREE.Vector3(x, y, z);
}

function disposeGroup(group: THREE.Group) {
  group.traverse((obj) => {
    if (obj instanceof THREE.Mesh || obj instanceof THREE.Line || obj instanceof THREE.Points) {
      obj.geometry?.dispose();
      if (Array.isArray(obj.material)) {
        obj.material.forEach((m) => {
          if ('map' in m && m.map instanceof THREE.Texture) m.map.dispose();
          m.dispose();
        });
      } else if (obj.material) {
        if ('map' in obj.material && obj.material.map instanceof THREE.Texture) {
          obj.material.map.dispose();
        }
        obj.material.dispose();
      }
    }
  });
  group.clear();
}

export const RoofShading3DViewport = forwardRef<
  RoofShading3DViewportHandle,
  RoofShading3DViewportProps
>(({
  config,
  snapshot,
  season,
  solarHour,
  selectedTankId,
  onSelectTank,
  onSnapshotCaptured,
}, ref) => {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const [webglFailed, setWebglFailed] = useState(false);
  const [dockExpanded, setDockExpanded] = useState(true);
  const [showSunArc, setShowSunArc] = useState(true);
  const [activePreset, setActivePreset] = useState<CameraPresetId>('isometric');

  // Mutable refs so scene updates never tear down the WebGLRenderer
  const latestPropsRef = useRef({
    config,
    snapshot,
    season,
    solarHour,
    selectedTankId,
    showSunArc,
  });
  latestPropsRef.current = {
    config,
    snapshot,
    season,
    solarHour,
    selectedTankId,
    showSunArc,
  };

  const onSelectTankRef = useRef(onSelectTank);
  onSelectTankRef.current = onSelectTank;

  const sceneRefs = useRef<{
    renderer?: THREE.WebGLRenderer;
    scene?: THREE.Scene;
    camera?: THREE.PerspectiveCamera;
    controls?: OrbitControls;
    sunLight?: THREE.DirectionalLight;
    hemiLight?: THREE.HemisphereLight;
    dynamicRoot?: THREE.Group;
    sunPathGroup?: THREE.Group;
    sunOrb?: THREE.Mesh;
    roofTexture?: THREE.CanvasTexture;
    panelTexture?: THREE.CanvasTexture;
    requestRender?: () => void;
    transitionRef?: { active: boolean; pos: THREE.Vector3; look: THREE.Vector3 };
    clickableMeshes?: THREE.Object3D[];
    isSoftwareGl?: boolean;
  }>({});

  const captureSnapshotInternal = (): string | null => {
    const { renderer, scene, camera } = sceneRefs.current;
    if (!renderer || !scene || !camera) return null;
    try {
      renderer.render(scene, camera);
      const dataUrl = renderer.domElement.toDataURL('image/jpeg', 0.92);
      return dataUrl && dataUrl.startsWith('data:image/') ? dataUrl : null;
    } catch {
      return null;
    }
  };

  useImperativeHandle(ref, () => ({
    captureSnapshot: captureSnapshotInternal,
  }));

  const applyCameraPreset = (preset: CameraPresetId) => {
    setActivePreset(preset);
    const { camera, controls, requestRender, transitionRef } = sceneRefs.current;
    if (!camera || !controls || !transitionRef) return;

    const w = latestPropsRef.current.config.roofWidthM;
    const d = latestPropsRef.current.config.roofDepthM;
    const span = Math.max(w, d);

    if (preset === 'top') {
      _camTargetPos.set(0, span * 1.48, 0.25);
      _camTargetLook.set(0, 0.3, 0);
    } else if (preset === 'south') {
      _camTargetPos.set(-span * 0.15, span * 0.55, span * 1.18);
      _camTargetLook.set(0, 1.0, 0);
    } else if (preset === 'east') {
      _camTargetPos.set(span * 1.18, span * 0.65, span * 0.45);
      _camTargetLook.set(0, 0.9, 0);
    } else if (preset === 'winter_low') {
      _camTargetPos.set(-span * 0.72, span * 0.32, span * 1.24);
      _camTargetLook.set(0, 1.1, -0.5);
    } else {
      _camTargetPos.set(-span * 0.95, span * 0.92, span * 1.05);
      _camTargetLook.set(0, 0.7, 0);
    }

    transitionRef.pos.copy(_camTargetPos);
    transitionRef.look.copy(_camTargetLook);
    transitionRef.active = true;
    requestRender?.();
  };

  // Initialize Three.js WebGL context once
  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const isSoftwareGl = detectSoftwareWebGL();
    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: !isSoftwareGl,
        powerPreference: 'high-performance',
      });
    } catch {
      setWebglFailed(true);
      return;
    }

    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.08;
    renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2));
    renderer.shadowMap.enabled = !isSoftwareGl;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.domElement.style.width = '100%';
    renderer.domElement.style.height = '100%';
    renderer.domElement.style.display = 'block';

    const initW = Math.max(320, container.clientWidth);
    const initH = Math.max(260, container.clientHeight);
    renderer.setSize(initW, initH, false);
    container.innerHTML = '';
    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    scene.background = new THREE.Color('#dce9f7');
    scene.fog = new THREE.FogExp2('#dce9f7', 0.0085);

    const pmremGenerator = new THREE.PMREMGenerator(renderer);
    const envTex = pmremGenerator.fromScene(new RoomEnvironment(), 0.04).texture;
    scene.environment = envTex;
    pmremGenerator.dispose();

    const camera = new THREE.PerspectiveCamera(44, initW / initH, 0.3, 180);
    camera.position.set(-13.5, 13.0, 14.5);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = !isSoftwareGl;
    controls.dampingFactor = 0.07;
    controls.maxPolarAngle = Math.PI * 0.48;
    controls.minPolarAngle = 0.08;
    controls.minDistance = 6.5;
    controls.maxDistance = 46;
    controls.target.set(0, 0.7, 0);
    controls.update();

    // Warm/cool daylight lighting rig
    const hemiLight = new THREE.HemisphereLight('#bfe0ff', '#cbd5e1', 0.72);
    hemiLight.position.set(0, 30, 0);
    scene.add(hemiLight);

    const sunLight = new THREE.DirectionalLight('#fff5de', 2.2);
    sunLight.castShadow = !isSoftwareGl;
    sunLight.shadow.mapSize.width = isSoftwareGl ? 1024 : 2048;
    sunLight.shadow.mapSize.height = isSoftwareGl ? 1024 : 2048;
    sunLight.shadow.camera.near = 1;
    sunLight.shadow.camera.far = 75;
    sunLight.shadow.camera.left = -18;
    sunLight.shadow.camera.right = 18;
    sunLight.shadow.camera.top = 18;
    sunLight.shadow.camera.bottom = -18;
    sunLight.shadow.bias = -0.0004;
    sunLight.shadow.normalBias = 0.025;
    scene.add(sunLight);
    scene.add(sunLight.target);

    // Subtle opposite sky bounce rim
    const fillLight = new THREE.DirectionalLight('#dbeafe', 0.35);
    fillLight.position.set(-18, 12, -16);
    scene.add(fillLight);

    // Extended surrounding ground apron + architectural grid (no floating slab void)
    const groundMat = new THREE.MeshStandardMaterial({
      color: '#cfd8e3',
      roughness: 0.92,
      metalness: 0.02,
    });
    const groundMesh = new THREE.Mesh(new THREE.PlaneGeometry(130, 130), groundMat);
    groundMesh.rotation.x = -Math.PI / 2;
    groundMesh.position.y = -4.2;
    groundMesh.receiveShadow = true;
    scene.add(groundMesh);

    const groundGrid = new THREE.GridHelper(90, 45, 0x94a3b8, 0xb8c4d4);
    groundGrid.position.y = -4.18;
    scene.add(groundGrid);

    const maxAniso = renderer.capabilities.getMaxAnisotropy();
    const roofTexture = createRoofSlabTexture(maxAniso);
    const panelTexture = createSolarCellTexture(maxAniso);

    const dynamicRoot = new THREE.Group();
    const sunPathGroup = new THREE.Group();
    scene.add(dynamicRoot);
    scene.add(sunPathGroup);

    const sunOrbGeo = new THREE.SphereGeometry(0.62, 20, 16);
    const sunOrbMat = new THREE.MeshBasicMaterial({ color: '#f59e0b' });
    const sunOrb = new THREE.Mesh(sunOrbGeo, sunOrbMat);
    const haloGeo = new THREE.SphereGeometry(0.95, 16, 12);
    const haloMat = new THREE.MeshBasicMaterial({
      color: '#fde68a',
      transparent: true,
      opacity: 0.34,
      depthWrite: false,
    });
    sunOrb.add(new THREE.Mesh(haloGeo, haloMat));
    scene.add(sunOrb);

    const transitionRef = {
      active: false,
      pos: new THREE.Vector3(),
      look: new THREE.Vector3(),
    };

    let frameId = 0;
    let renderBusy = false;
    let renderDirty = false;
    let disposed = false;
    let lastTime = performance.now();

    function afterDraw(cb: () => void) {
      const gl = renderer.getContext() as WebGL2RenderingContext;
      if (!gl || typeof gl.fenceSync !== 'function') {
        frameId = window.setTimeout(cb, 80);
        return;
      }
      const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
      gl.flush();
      const poll = () => {
        if (disposed) return;
        const state = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
        if (state === gl.UNSIGNALED) {
          frameId = window.setTimeout(poll, 5);
        } else {
          if (sync) gl.deleteSync(sync);
          frameId = window.setTimeout(cb, 80);
        }
      };
      frameId = window.setTimeout(poll, 5);
    }

    const requestRender = () => {
      if (disposed) return;
      if (renderBusy) {
        renderDirty = true;
        return;
      }
      renderBusy = true;
      frameId = requestAnimationFrame(() => {
        if (disposed) return;
        renderDirty = false;
        const now = performance.now();
        const delta = Math.min(0.05, Math.max(0.001, (now - lastTime) / 1000));
        lastTime = now;

        if (transitionRef.active) {
          camera.position.x = THREE.MathUtils.damp(camera.position.x, transitionRef.pos.x, 8, delta);
          camera.position.y = THREE.MathUtils.damp(camera.position.y, transitionRef.pos.y, 8, delta);
          camera.position.z = THREE.MathUtils.damp(camera.position.z, transitionRef.pos.z, 8, delta);
          controls.target.x = THREE.MathUtils.damp(controls.target.x, transitionRef.look.x, 8, delta);
          controls.target.y = THREE.MathUtils.damp(controls.target.y, transitionRef.look.y, 8, delta);
          controls.target.z = THREE.MathUtils.damp(controls.target.z, transitionRef.look.z, 8, delta);

          const dist = camera.position.distanceTo(transitionRef.pos);
          if (dist < 0.06) {
            camera.position.copy(transitionRef.pos);
            controls.target.copy(transitionRef.look);
            transitionRef.active = false;
          } else {
            renderDirty = true;
          }
        }

        controls.update();
        renderer.render(scene, camera);

        const done = () => {
          renderBusy = false;
          if (renderDirty && !disposed) requestRender();
        };
        if (isSoftwareGl) afterDraw(done);
        else done();
      });
    };

    const handleControlStart = () => {
      transitionRef.active = false;
    };
    const handleControlChange = () => {
      requestRender();
    };
    controls.addEventListener('start', handleControlStart);
    controls.addEventListener('change', handleControlChange);

    // Raycast tank click selection
    const raycaster = new THREE.Raycaster();
    const pointer = new THREE.Vector2();
    let pointerDownPos = { x: 0, y: 0 };

    const onPointerDown = (e: PointerEvent) => {
      pointerDownPos = { x: e.clientX, y: e.clientY };
    };
    const onPointerUp = (e: PointerEvent) => {
      const moved = Math.hypot(e.clientX - pointerDownPos.x, e.clientY - pointerDownPos.y);
      if (moved > 5) return;
      const clickables = sceneRefs.current.clickableMeshes ?? [];
      if (clickables.length === 0) return;

      const rect = renderer.domElement.getBoundingClientRect();
      pointer.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      pointer.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
      raycaster.setFromCamera(pointer, camera);
      const hits = raycaster.intersectObjects(clickables, true);
      if (hits.length > 0) {
        let obj: THREE.Object3D | null = hits[0].object;
        while (obj && !obj.userData.tankId) {
          obj = obj.parent;
        }
        if (obj?.userData.tankId) {
          onSelectTankRef.current?.(String(obj.userData.tankId));
        }
      }
    };
    renderer.domElement.addEventListener('pointerdown', onPointerDown);
    renderer.domElement.addEventListener('pointerup', onPointerUp);

    const onContextLost = (e: Event) => {
      e.preventDefault();
      setWebglFailed(true);
    };
    const onContextRestored = () => {
      setWebglFailed(false);
      requestRender();
    };
    renderer.domElement.addEventListener('webglcontextlost', onContextLost);
    renderer.domElement.addEventListener('webglcontextrestored', onContextRestored);

    const resizeObserver = new ResizeObserver((entries) => {
      for (const entry of entries) {
        const w = Math.max(280, Math.round(entry.contentRect.width));
        const h = Math.max(240, Math.round(entry.contentRect.height));
        camera.aspect = w / h;
        camera.updateProjectionMatrix();
        renderer.setSize(w, h, false);
        requestRender();
      }
    });
    resizeObserver.observe(container);

    sceneRefs.current = {
      renderer,
      scene,
      camera,
      controls,
      sunLight,
      hemiLight,
      dynamicRoot,
      sunPathGroup,
      sunOrb,
      roofTexture,
      panelTexture,
      requestRender,
      transitionRef,
      clickableMeshes: [],
      isSoftwareGl,
    };

    if (!isSoftwareGl) {
      renderer.compile(scene, camera);
    }
    requestRender();

    return () => {
      disposed = true;
      cancelAnimationFrame(frameId);
      clearTimeout(frameId);
      resizeObserver.disconnect();
      controls.removeEventListener('start', handleControlStart);
      controls.removeEventListener('change', handleControlChange);
      controls.dispose();
      renderer.domElement.removeEventListener('pointerdown', onPointerDown);
      renderer.domElement.removeEventListener('pointerup', onPointerUp);
      renderer.domElement.removeEventListener('webglcontextlost', onContextLost);
      renderer.domElement.removeEventListener('webglcontextrestored', onContextRestored);
      disposeGroup(dynamicRoot);
      disposeGroup(sunPathGroup);
      sunOrbGeo.dispose();
      sunOrbMat.dispose();
      haloGeo.dispose();
      haloMat.dispose();
      groundMesh.geometry.dispose();
      groundMat.dispose();
      roofTexture.dispose();
      panelTexture.dispose();
      envTex.dispose();
      renderer.dispose();
    };
  }, []);

  // Rebuild 3D geometry when roof / obstacles / panels / shading snapshot update
  useEffect(() => {
    const refs = sceneRefs.current;
    if (!refs.dynamicRoot || !refs.scene || !refs.roofTexture || !refs.panelTexture) return;

    const root = refs.dynamicRoot;
    disposeGroup(root);
    const clickables: THREE.Object3D[] = [];

    const roofW = config.roofWidthM;
    const roofD = config.roofDepthM;
    const toWorldX = (xM: number) => xM - roofW / 2;
    const toWorldZ = (yM: number) => yM - roofD / 2;

    // 1. Target Building Mass + Roof Slab + Parapet Coping
    const buildingGroup = new THREE.Group();
    const buildingBodyMat = new THREE.MeshStandardMaterial({
      color: '#d6d3d1',
      roughness: 0.88,
      metalness: 0.04,
    });
    const buildingBody = new THREE.Mesh(
      new THREE.BoxGeometry(roofW + 0.16, 4.2, roofD + 0.16),
      buildingBodyMat
    );
    buildingBody.position.set(0, -2.11, 0);
    buildingBody.receiveShadow = true;
    buildingBody.castShadow = true;
    buildingGroup.add(buildingBody);

    refs.roofTexture.repeat.set(Math.max(1, roofW / 4), Math.max(1, roofD / 4));
    const slabMat = new THREE.MeshStandardMaterial({
      map: refs.roofTexture,
      roughness: 0.82,
      metalness: 0.04,
    });
    const roofSlab = new THREE.Mesh(new THREE.BoxGeometry(roofW, 0.08, roofD), slabMat);
    roofSlab.position.set(0, -0.04, 0);
    roofSlab.receiveShadow = true;
    buildingGroup.add(roofSlab);

    // Parapet walls (4 selectable sides with stone coping cap & corner pilasters)
    if (config.parapet.enabled && config.parapet.heightM > 0.08) {
      const pH = config.parapet.heightM;
      const pMat = new THREE.MeshStandardMaterial({ color: '#cbd5e1', roughness: 0.82 });
      const capMat = new THREE.MeshStandardMaterial({ color: '#64748b', roughness: 0.52 });
      const wallThick = 0.22;

      const sideSpecs: Array<{
        dir: CardinalDirection4;
        w: number;
        d: number;
        x: number;
        z: number;
      }> = [
        { dir: 'south', w: roofW, d: wallThick, x: 0, z: roofD / 2 - wallThick / 2 },
        { dir: 'north', w: roofW, d: wallThick, x: 0, z: -roofD / 2 + wallThick / 2 },
        { dir: 'east', w: wallThick, d: roofD, x: roofW / 2 - wallThick / 2, z: 0 },
        { dir: 'west', w: wallThick, d: roofD, x: -roofW / 2 + wallThick / 2, z: 0 },
      ];

      for (const spec of sideSpecs) {
        if (!config.parapet.sides[spec.dir]) continue;
        const wall = new THREE.Mesh(new THREE.BoxGeometry(spec.w, pH, spec.d), pMat);
        wall.position.set(spec.x, pH / 2, spec.z);
        wall.castShadow = true;
        wall.receiveShadow = true;
        buildingGroup.add(wall);

        const cap = new THREE.Mesh(
          new THREE.BoxGeometry(spec.w + 0.08, 0.08, spec.d + 0.08),
          capMat
        );
        cap.position.set(spec.x, pH + 0.04, spec.z);
        cap.castShadow = true;
        buildingGroup.add(cap);
      }

      // Corner structural parapet pilasters for architectural realism
      const corners: Array<[number, number, boolean]> = [
        [roofW / 2 - 0.14, roofD / 2 - 0.14, config.parapet.sides.south || config.parapet.sides.east],
        [-roofW / 2 + 0.14, roofD / 2 - 0.14, config.parapet.sides.south || config.parapet.sides.west],
        [roofW / 2 - 0.14, -roofD / 2 + 0.14, config.parapet.sides.north || config.parapet.sides.east],
        [-roofW / 2 + 0.14, -roofD / 2 + 0.14, config.parapet.sides.north || config.parapet.sides.west],
      ];
      for (const [cx, cz, activeCorner] of corners) {
        if (!activeCorner) continue;
        const pilaster = new THREE.Mesh(new THREE.BoxGeometry(0.32, pH + 0.12, 0.32), capMat);
        pilaster.position.set(cx, (pH + 0.12) / 2, cz);
        pilaster.castShadow = true;
        buildingGroup.add(pilaster);
      }
    }

    // Compass ground plates around roof edges
    const compassItems: Array<{ text: string; x: number; z: number; accent?: boolean }> = [
      { text: 'جنوب S · 180°', x: 0, z: roofD / 2 + 1.05, accent: true },
      { text: 'شمال N · 0°', x: 0, z: -roofD / 2 - 1.05 },
      { text: 'شرق E', x: roofW / 2 + 1.15, z: 0 },
      { text: 'غرب W', x: -roofW / 2 - 1.15, z: 0 },
    ];
    for (const c of compassItems) {
      const tex = createCompassLabelTexture(c.text, c.accent);
      const mat = new THREE.MeshBasicMaterial({
        map: tex,
        transparent: true,
        depthWrite: false,
      });
      const plate = new THREE.Mesh(new THREE.PlaneGeometry(2.4, 0.85), mat);
      plate.rotation.x = -Math.PI / 2;
      plate.position.set(c.x, 0.03, c.z);
      buildingGroup.add(plate);
    }

    root.add(buildingGroup);

    // 2. Solar PV Array (Composite Support Legs + Rails + Individual Tilted Panels)
    const arrayGroup = new THREE.Group();
    const mountH = config.mountingType === 'elevated' ? 2.1 : 0.35;
    const tiltRad = Math.max(5, Math.min(45, config.panelTiltDeg || 25)) * DEG_TO_RAD;
    const b = snapshot.arrayBounds;
    const arrCenterX = toWorldX((b.x1 + b.x2) / 2);
    const arrCenterZ = toWorldZ((b.y1 + b.y2) / 2);
    const arrW = b.x2 - b.x1;
    const arrD = b.y2 - b.y1;

    const steelMat = new THREE.MeshStandardMaterial({
      color: '#94a3b8',
      roughness: 0.32,
      metalness: 0.82,
    });
    const frameMat = new THREE.MeshStandardMaterial({
      color: '#e2e8f0',
      roughness: 0.28,
      metalness: 0.78,
    });

    // Support structure legs
    const legRows = Math.max(2, Math.min(4, snapshot.panelRows));
    const legCols = Math.max(2, Math.min(5, Math.ceil(snapshot.panelCols / 2)));
    for (let r = 0; r < legRows; r++) {
      const zFrac = legRows === 1 ? 0.5 : r / (legRows - 1);
      const lz = arrCenterZ - arrD / 2 + 0.25 + zFrac * Math.max(0.2, arrD - 0.5);
      // Horizontal purlin rail
      const rail = new THREE.Mesh(new THREE.BoxGeometry(arrW + 0.15, 0.06, 0.06), steelMat);
      rail.position.set(arrCenterX, mountH + 0.04, lz);
      rail.castShadow = true;
      arrayGroup.add(rail);

      for (let c = 0; c < legCols; c++) {
        const xFrac = legCols === 1 ? 0.5 : c / (legCols - 1);
        const lx = arrCenterX - arrW / 2 + 0.25 + xFrac * Math.max(0.2, arrW - 0.5);
        const leg = new THREE.Mesh(
          new THREE.CylinderGeometry(0.035, 0.045, mountH, 8),
          steelMat
        );
        leg.position.set(lx, mountH / 2, lz);
        leg.castShadow = true;
        arrayGroup.add(leg);
      }
    }

    // Individual PV modules showing live shading & bypass-diode activation tint
    const optimalPanelMat = new THREE.MeshStandardMaterial({
      map: refs.panelTexture,
      roughness: 0.22,
      metalness: 0.55,
      color: '#ffffff',
    });
    const partialDiodeMat = new THREE.MeshStandardMaterial({
      map: refs.panelTexture,
      roughness: 0.28,
      metalness: 0.45,
      color: '#fbbf24',
      emissive: '#92400e',
      emissiveIntensity: 0.35,
    });
    const heavyShadeMat = new THREE.MeshStandardMaterial({
      map: refs.panelTexture,
      roughness: 0.35,
      metalness: 0.35,
      color: '#f87171',
      emissive: '#7f1d1d',
      emissiveIntensity: 0.45,
    });

    for (const cell of snapshot.panelCells) {
      const panelPivot = new THREE.Group();
      const px = toWorldX(cell.x + cell.w / 2);
      const pz = toWorldZ(cell.y + cell.h / 2);
      const pw = Math.max(0.35, cell.w * 0.91);
      const pd = Math.max(0.35, cell.h * 0.87);

      panelPivot.position.set(px, mountH + 0.12, pz);
      // Tilt toward South (+Z) rotated around X axis, plus slight azimuth deviation from 180°
      const azOffsetRad = ((config.panelAzimuthDeg - 180) * Math.PI) / 180;
      panelPivot.rotation.y = -azOffsetRad * 0.35;
      panelPivot.rotation.x = tiltRad * 0.65;

      const aluminumRim = new THREE.Mesh(new THREE.BoxGeometry(pw, 0.04, pd), frameMat);
      aluminumRim.castShadow = true;
      aluminumRim.receiveShadow = true;
      panelPivot.add(aluminumRim);

      const cellMat =
        cell.shadedSubstrings >= 2
          ? heavyShadeMat
          : cell.shadedSubstrings === 1
            ? partialDiodeMat
            : optimalPanelMat;
      const activeSurface = new THREE.Mesh(
        new THREE.BoxGeometry(pw - 0.04, 0.046, pd - 0.04),
        cellMat
      );
      activeSurface.receiveShadow = true;
      panelPivot.add(activeSurface);

      arrayGroup.add(panelPivot);
    }

    root.add(arrayGroup);

    // 3. Water Tanks (Composite Multi-Part Cylinder & Rectangular Models)
    const tankBodyMat = new THREE.MeshStandardMaterial({
      color: '#e2e8f0',
      roughness: 0.38,
      metalness: 0.12,
    });
    const tankDarkAccentMat = new THREE.MeshStandardMaterial({
      color: '#1e293b',
      roughness: 0.45,
      metalness: 0.45,
    });
    const tankSelectMat = new THREE.MeshBasicMaterial({
      color: '#f59e0b',
      side: THREE.DoubleSide,
    });

    for (const tank of config.tanks) {
      if (!tank.enabled) continue;
      const tGroup = new THREE.Group();
      tGroup.userData.tankId = tank.id;
      const wx = toWorldX(tank.xM);
      const wz = toWorldZ(tank.yM);
      tGroup.position.set(wx, 0, wz);

      const standH = Math.max(0.15, Math.min(tank.heightM * 0.45, tank.standHeightM));
      const bodyH = Math.max(0.5, tank.heightM - standH);

      // Stand base frame (4 vertical legs)
      const legSpanW = Math.max(0.4, tank.widthM * 0.72);
      const legSpanD = Math.max(0.4, (tank.shape === 'cylinder' ? tank.widthM : tank.depthM) * 0.72);
      const legOffsets = [
        [-legSpanW / 2, -legSpanD / 2],
        [legSpanW / 2, -legSpanD / 2],
        [legSpanW / 2, legSpanD / 2],
        [-legSpanW / 2, legSpanD / 2],
      ];
      for (const [ox, oz] of legOffsets) {
        const leg = new THREE.Mesh(new THREE.BoxGeometry(0.07, standH, 0.07), steelMat);
        leg.position.set(ox, standH / 2, oz);
        leg.castShadow = true;
        tGroup.add(leg);
      }

      // Platform tray
      const tray = new THREE.Mesh(
        new THREE.BoxGeometry(legSpanW + 0.14, 0.06, legSpanD + 0.14),
        steelMat
      );
      tray.position.set(0, standH, 0);
      tray.castShadow = true;
      tGroup.add(tray);

      if (tank.shape === 'cylinder') {
        const r = tank.widthM / 2;
        const cyl = new THREE.Mesh(
          new THREE.CylinderGeometry(r, r * 1.02, bodyH * 0.88, 24),
          tankBodyMat
        );
        cyl.position.set(0, standH + (bodyH * 0.88) / 2, 0);
        cyl.castShadow = true;
        cyl.receiveShadow = true;
        tGroup.add(cyl);

        // Ribbed structural rings
        for (const ringFrac of [0.3, 0.65]) {
          const ring = new THREE.Mesh(
            new THREE.CylinderGeometry(r * 1.03, r * 1.03, 0.06, 24),
            tankDarkAccentMat
          );
          ring.position.set(0, standH + bodyH * ringFrac, 0);
          tGroup.add(ring);
        }

        // Top dome + manhole cap
        const dome = new THREE.Mesh(
          new THREE.CylinderGeometry(r * 0.72, r, bodyH * 0.12, 24),
          tankBodyMat
        );
        dome.position.set(0, standH + bodyH * 0.94, 0);
        dome.castShadow = true;
        tGroup.add(dome);

        const cap = new THREE.Mesh(
          new THREE.CylinderGeometry(r * 0.28, r * 0.28, 0.09, 16),
          tankDarkAccentMat
        );
        cap.position.set(0, standH + bodyH + 0.04, 0);
        cap.castShadow = true;
        tGroup.add(cap);

        // PVC vertical outlet pipe + elbow detail
        const pipeRiser = new THREE.Mesh(
          new THREE.CylinderGeometry(0.035, 0.035, standH + bodyH * 0.28, 10),
          tankDarkAccentMat
        );
        pipeRiser.position.set(r + 0.06, (standH + bodyH * 0.28) / 2, 0);
        pipeRiser.castShadow = true;
        tGroup.add(pipeRiser);
      } else {
        // Rectangular tank or solar water heater unit
        const box = new THREE.Mesh(
          new THREE.BoxGeometry(tank.widthM, bodyH * 0.78, tank.depthM),
          tankBodyMat
        );
        box.position.set(0, standH + (bodyH * 0.78) / 2, 0);
        box.castShadow = true;
        box.receiveShadow = true;
        tGroup.add(box);

        // Top solar collector cylinder/panel detail
        const topDrum = new THREE.Mesh(
          new THREE.CylinderGeometry(0.24, 0.24, tank.widthM * 0.92, 16),
          tankDarkAccentMat
        );
        topDrum.rotation.z = Math.PI / 2;
        topDrum.position.set(0, standH + bodyH * 0.86, -tank.depthM * 0.22);
        topDrum.castShadow = true;
        tGroup.add(topDrum);
      }

      if (selectedTankId === tank.id) {
        const ringGeo = new THREE.RingGeometry(
          Math.max(tank.widthM, tank.depthM) * 0.62,
          Math.max(tank.widthM, tank.depthM) * 0.72,
          32
        );
        const selRing = new THREE.Mesh(ringGeo, tankSelectMat);
        selRing.rotation.x = -Math.PI / 2;
        selRing.position.set(0, 0.03, 0);
        tGroup.add(selRing);
      }

      root.add(tGroup);
      clickables.push(tGroup);
    }

    // 4. Stairwell / Elevator Bulkhead (Composite Architectural Room)
    if (config.bulkhead.enabled) {
      const bh = config.bulkhead;
      const bGroup = new THREE.Group();
      bGroup.position.set(toWorldX(bh.xM), 0, toWorldZ(bh.yM));

      const wallMat = new THREE.MeshStandardMaterial({
        color: '#e5e7eb',
        roughness: 0.85,
        metalness: 0.04,
      });
      const trimMat = new THREE.MeshStandardMaterial({
        color: '#475569',
        roughness: 0.6,
        metalness: 0.25,
      });

      const core = new THREE.Mesh(
        new THREE.BoxGeometry(bh.widthM, bh.heightM - 0.14, bh.depthM),
        wallMat
      );
      core.position.set(0, (bh.heightM - 0.14) / 2, 0);
      core.castShadow = true;
      core.receiveShadow = true;
      bGroup.add(core);

      // Overhang roof cornice slab
      const roofCap = new THREE.Mesh(
        new THREE.BoxGeometry(bh.widthM + 0.28, 0.16, bh.depthM + 0.28),
        trimMat
      );
      roofCap.position.set(0, bh.heightM - 0.06, 0);
      roofCap.castShadow = true;
      bGroup.add(roofCap);

      // Metal access door on South face
      const door = new THREE.Mesh(
        new THREE.BoxGeometry(0.95, Math.min(2.05, bh.heightM * 0.75), 0.08),
        trimMat
      );
      door.position.set(0, Math.min(2.05, bh.heightM * 0.75) / 2, bh.depthM / 2 + 0.02);
      bGroup.add(door);

      root.add(bGroup);
    }

    // 4b. User-Drawn Grid Blocks (1m x 1m Painted Obstacles)
    if (config.gridBlocks && config.gridBlocks.length > 0) {
      const gridTankMat = new THREE.MeshStandardMaterial({
        color: '#38bdf8',
        roughness: 0.35,
        metalness: 0.15,
      });
      const gridStairMat = new THREE.MeshStandardMaterial({
        color: '#64748b',
        roughness: 0.8,
        metalness: 0.08,
      });
      const gridAcMat = new THREE.MeshStandardMaterial({
        color: '#818cf8',
        roughness: 0.45,
        metalness: 0.4,
      });
      const gridWallMat = new THREE.MeshStandardMaterial({
        color: '#a8a29e',
        roughness: 0.85,
        metalness: 0.05,
      });

      const gridNeighborMat = new THREE.MeshStandardMaterial({
        color: '#94a3b8',
        roughness: 0.85,
        metalness: 0.08,
      });

      for (const blk of config.gridBlocks) {
        const wx = toWorldX(blk.gx + 0.5);
        const wz = toWorldZ(blk.gy + 0.5);
        const h = Math.max(0.4, blk.heightM);
        if (blk.kind === 'water_tank') {
          const tankMesh = new THREE.Mesh(
            new THREE.CylinderGeometry(0.42, 0.44, h, 18),
            gridTankMat
          );
          tankMesh.position.set(wx, h / 2, wz);
          tankMesh.castShadow = true;
          tankMesh.receiveShadow = true;
          root.add(tankMesh);
        } else {
          const mat =
            blk.kind === 'neighbor_building'
              ? gridNeighborMat
              : blk.kind === 'stairwell'
                ? gridStairMat
                : blk.kind === 'ac_unit'
                  ? gridAcMat
                  : gridWallMat;
          const boxMesh = new THREE.Mesh(new THREE.BoxGeometry(0.96, h, 0.96), mat);
          boxMesh.position.set(wx, h / 2, wz);
          boxMesh.castShadow = true;
          boxMesh.receiveShadow = true;
          root.add(boxMesh);
        }
      }
    }

    // 5. Neighboring Buildings on all 4 Sides (N, S, E, W)
    const neighborBodyMat = new THREE.MeshStandardMaterial({
      color: '#cbd5e1',
      roughness: 0.86,
      metalness: 0.05,
    });
    const neighborWindowMat = new THREE.MeshStandardMaterial({
      color: '#334155',
      roughness: 0.25,
      metalness: 0.6,
    });
    const neighborRoofMat = new THREE.MeshStandardMaterial({
      color: '#94a3b8',
      roughness: 0.78,
    });

    const dirs: CardinalDirection4[] = ['south', 'east', 'west', 'north'];
    for (const dir of dirs) {
      const nb = config.neighbors[dir];
      if (!nb || !nb.enabled) continue;
      const totalH = 4.2 + nb.heightAboveRoofM;
      const bDepth = 4.2;
      const cov = Math.max(0.35, Math.min(1, (nb.coveragePct ?? 85) / 100));

      let w = 4;
      let d = 4;
      let cx = 0;
      let cz = 0;
      if (dir === 'south') {
        w = roofW * cov;
        d = bDepth;
        cx = 0;
        cz = roofD / 2 + nb.distanceM + d / 2;
      } else if (dir === 'north') {
        w = roofW * cov;
        d = bDepth;
        cx = 0;
        cz = -roofD / 2 - nb.distanceM - d / 2;
      } else if (dir === 'east') {
        w = bDepth;
        d = roofD * cov;
        cx = roofW / 2 + nb.distanceM + w / 2;
        cz = 0;
      } else {
        w = bDepth;
        d = roofD * cov;
        cx = -roofW / 2 - nb.distanceM - w / 2;
        cz = 0;
      }

      const nGroup = new THREE.Group();
      nGroup.position.set(cx, -4.2, cz);

      const mass = new THREE.Mesh(new THREE.BoxGeometry(w, totalH, d), neighborBodyMat);
      mass.position.set(0, totalH / 2, 0);
      mass.castShadow = true;
      mass.receiveShadow = true;
      nGroup.add(mass);

      const coping = new THREE.Mesh(new THREE.BoxGeometry(w + 0.16, 0.22, d + 0.16), neighborRoofMat);
      coping.position.set(0, totalH + 0.1, 0);
      coping.castShadow = true;
      nGroup.add(coping);

      // Neighbor rooftop stairwell/water-tank silhouette for authentic urban horizon
      const neighborStairwell = new THREE.Mesh(
        new THREE.BoxGeometry(Math.min(2.6, w * 0.28), 1.4, Math.min(2.2, d * 0.52)),
        neighborBodyMat
      );
      neighborStairwell.position.set(w * 0.22, totalH + 0.85, 0);
      neighborStairwell.castShadow = true;
      nGroup.add(neighborStairwell);

      // Architectural floor window bands for scale clarity
      const floors = Math.max(1, Math.floor(totalH / 3.0));
      for (let f = 1; f <= floors; f++) {
        const wy = f * 2.6 - 0.6;
        if (wy < totalH - 0.6) {
          const band = new THREE.Mesh(
            new THREE.BoxGeometry(w + 0.04, 0.55, d + 0.04),
            neighborWindowMat
          );
          band.position.set(0, wy, 0);
          nGroup.add(band);
        }
      }

      root.add(nGroup);
    }

    refs.clickableMeshes = clickables;
    refs.requestRender?.();
  }, [config, snapshot.arrayBounds, snapshot.panelCells, snapshot.panelRows, snapshot.panelCols, selectedTankId]);

  // Update sun light position, shadow frustum, and sun-path arc without rebuilding building geometry
  useEffect(() => {
    const refs = sceneRefs.current;
    if (!refs.sunLight || !refs.sunPathGroup || !refs.sunOrb || !refs.scene || !refs.hemiLight) return;

    const orbitRadius = Math.max(config.roofWidthM, config.roofDepthM) * 1.15 + 4;
    const pos = snapshot.solarPos;

    // Rebuild full 3-season celestial Sun-Path dome + active seasonal solar nodes + ray vector
    disposeGroup(refs.sunPathGroup);
    if (showSunArc) {
      // Subtle horizon compass circle around building
      const horizonGeo = new THREE.RingGeometry(orbitRadius - 0.06, orbitRadius + 0.06, 72);
      const horizonMat = new THREE.MeshBasicMaterial({
        color: '#64748b',
        transparent: true,
        opacity: 0.24,
        side: THREE.DoubleSide,
        depthWrite: false,
      });
      const horizonRing = new THREE.Mesh(horizonGeo, horizonMat);
      horizonRing.rotation.x = -Math.PI / 2;
      horizonRing.position.y = 0.04;
      refs.sunPathGroup.add(horizonRing);

      // Render Winter, Equinox (Spring/Autumn), and Summer arcs simultaneously so sun-path envelope is clear
      const domeArcs: Array<{
        id: SeasonProfileId;
        color: string;
        isActive: boolean;
      }> = [
        { id: 'winter', color: '#ea580c', isActive: season === 'winter' },
        {
          id: season === 'autumn' ? 'autumn' : 'spring',
          color: '#f59e0b',
          isActive: season === 'spring' || season === 'autumn',
        },
        { id: 'summer', color: '#eab308', isActive: season === 'summer' },
      ];

      for (const arc of domeArcs) {
        const arcPoints: THREE.Vector3[] = [];
        for (let h = 5.5; h <= 18.5; h += 0.35) {
          const sp = computeSolarPosition(config.latitudeDeg, arc.id, h);
          if (sp.isDaylight) {
            arcPoints.push(solarAnglesToVector(sp.altitudeDeg, sp.azimuthDeg, orbitRadius));
          }
        }
        if (arcPoints.length >= 2) {
          const curve = new THREE.CatmullRomCurve3(arcPoints);
          const tubeGeo = new THREE.TubeGeometry(
            curve,
            48,
            arc.isActive ? 0.095 : 0.036,
            8,
            false
          );
          const tubeMat = new THREE.MeshBasicMaterial({
            color: arc.color,
            transparent: true,
            opacity: arc.isActive ? 0.88 : 0.32,
          });
          refs.sunPathGroup.add(new THREE.Mesh(tubeGeo, tubeMat));
        }
      }

      // Instanced hourly solar marker beads along the active season arc
      const hourNodes: THREE.Vector3[] = [];
      for (let h = 7; h <= 17; h += 1) {
        const sp = computeSolarPosition(config.latitudeDeg, season, h);
        if (sp.isDaylight) {
          hourNodes.push(solarAnglesToVector(sp.altitudeDeg, sp.azimuthDeg, orbitRadius));
        }
      }
      if (hourNodes.length > 0) {
        const nodeGeo = new THREE.SphereGeometry(0.18, 10, 8);
        const nodeMat = new THREE.MeshBasicMaterial({ color: '#fbbf24' });
        const instancedNodes = new THREE.InstancedMesh(nodeGeo, nodeMat, hourNodes.length);
        hourNodes.forEach((pt, idx) => {
          _nodeMatrix.makeTranslation(pt.x, pt.y, pt.z);
          instancedNodes.setMatrixAt(idx, _nodeMatrix);
        });
        instancedNodes.instanceMatrix.needsUpdate = true;
        instancedNodes.computeBoundingSphere();
        refs.sunPathGroup.add(instancedNodes);
      }
    }

    if (pos.isDaylight) {
      const sunVec = solarAnglesToVector(pos.altitudeDeg, pos.azimuthDeg, orbitRadius);
      refs.sunLight.position.copy(sunVec);
      refs.sunLight.target.position.set(0, 0.5, 0);
      refs.sunLight.target.updateMatrixWorld();

      // Live directional sunbeam line from current solar orb to roof center
      if (showSunArc) {
        const beamGeo = new THREE.BufferGeometry().setFromPoints([
          sunVec,
          new THREE.Vector3(0, 0.75, 0),
        ]);
        const beamMat = new THREE.LineBasicMaterial({
          color: '#f59e0b',
          transparent: true,
          opacity: 0.55,
        });
        refs.sunPathGroup.add(new THREE.Line(beamGeo, beamMat));
      }

      // Warm golden light at low elevation -> crisp neutral sun at solar noon
      const elevNorm = Math.min(1, Math.max(0, (pos.altitudeDeg - 8) / 52));
      refs.sunLight.intensity = 1.1 + elevNorm * 1.25;
      refs.sunLight.color.setRGB(1.0, 0.78 + elevNorm * 0.2, 0.52 + elevNorm * 0.42);
      refs.hemiLight.intensity = 0.45 + elevNorm * 0.32;

      const skyR = 0.78 + elevNorm * 0.08;
      const skyG = 0.82 + elevNorm * 0.09;
      const skyB = 0.86 + elevNorm * 0.11;
      refs.scene.background = new THREE.Color(skyR, skyG, skyB);
      if (refs.scene.fog instanceof THREE.FogExp2) {
        refs.scene.fog.color.setRGB(skyR, skyG, skyB);
      }

      refs.sunOrb.visible = showSunArc;
      refs.sunOrb.position.copy(sunVec);
    } else {
      refs.sunLight.intensity = 0.2;
      refs.hemiLight.intensity = 0.35;
      refs.sunOrb.visible = false;
      refs.scene.background = new THREE.Color('#94a3b8');
    }

    // Ensure shadow frustum covers dynamic roof + neighbors
    const bound = Math.max(config.roofWidthM, config.roofDepthM) + 8;
    const sc = refs.sunLight.shadow.camera;
    sc.left = -bound;
    sc.right = bound;
    sc.top = bound;
    sc.bottom = -bound;
    sc.updateProjectionMatrix();

    refs.requestRender?.();
  }, [config.latitudeDeg, config.roofWidthM, config.roofDepthM, season, solarHour, snapshot.solarPos, showSunArc]);

  // Periodically notify latest settled 3D canvas snapshot so comprehensive reports embed the live 3D view
  const onSnapshotCapturedRef = useRef(onSnapshotCaptured);
  onSnapshotCapturedRef.current = onSnapshotCaptured;
  useEffect(() => {
    if (!onSnapshotCapturedRef.current || webglFailed) return;
    const timer = window.setTimeout(() => {
      const url = captureSnapshotInternal();
      if (url) onSnapshotCapturedRef.current?.(url);
    }, 450);
    return () => window.clearTimeout(timer);
  }, [config, season, solarHour, activePreset, showSunArc, webglFailed]);

  if (webglFailed) {
    return (
      <div className="h-[360px] rounded-xl border border-slate-200 bg-slate-100 flex flex-col items-center justify-center p-6 text-center space-y-2">
        <Sun className="w-8 h-8 text-amber-600" aria-hidden="true" />
        <p className="text-sm font-bold text-slate-900">
          العرض ثلاثي الأبعاد غير متاح على هذا المتصفح حالياً
        </p>
        <p className="text-xs text-slate-600 max-w-sm">
          تم تفعيل المخطط الهندسي ثنائي الأبعاد وحسابات الفواقد والدايودات بدقة كاملة دون أي تأثر.
        </p>
      </div>
    );
  }

  return (
    <div className="relative h-[380px] sm:h-[430px] rounded-xl border border-slate-200 bg-slate-100 overflow-hidden select-none">
      {/* Isolated WebGL canvas mount */}
      <div ref={mountRef} className="w-full h-full" />

      {/* Minimal Top Corner Telemetry Spec Readout */}
      <div className="pointer-events-none absolute top-3 right-3 bg-slate-950/80 text-white px-3 py-1.5 rounded-lg text-[11px] font-mono-num flex items-center gap-2 border border-white/10">
        <Sun className="w-3.5 h-3.5 text-amber-400 shrink-0" aria-hidden="true" />
        <span>ارتفاع {snapshot.solarPos.altitudeDeg}°</span>
        <span aria-hidden="true">·</span>
        <span>سمت {snapshot.solarPos.azimuthDeg}°</span>
      </div>

      {/* Collapsible Bottom Control Dock (Zero Viewport Center Occlusion, No backdrop-filter) */}
      <div className="absolute bottom-3 left-1/2 -translate-x-1/2 z-10 flex flex-col items-center gap-1.5 max-w-[94%]">
        <button
          type="button"
          onClick={() => setDockExpanded((v) => !v)}
          className="px-2.5 py-1 rounded-md bg-slate-900/90 text-white text-[10px] font-semibold border border-white/15 hover:bg-slate-900 cursor-pointer flex items-center gap-1 whitespace-nowrap"
        >
          {dockExpanded ? (
            <>
              <EyeOff className="w-3 h-3" aria-hidden="true" />
              <span>إخفاء أدوات الكاميرا</span>
            </>
          ) : (
            <>
              <Eye className="w-3 h-3" aria-hidden="true" />
              <span>إظهار أدوات الكاميرا</span>
            </>
          )}
        </button>

        {dockExpanded && (
          <div className="bg-slate-900/92 text-white border border-white/15 rounded-xl px-2 py-1.5 flex flex-wrap items-center justify-center gap-1 shadow-sm">
            {(
              [
                { id: 'isometric', label: 'منظور 3D' },
                { id: 'top', label: 'علوي' },
                { id: 'south', label: 'جنوبي' },
                { id: 'east', label: 'شرقي' },
                { id: 'winter_low', label: 'مسار الشتاء' },
              ] as Array<{ id: CameraPresetId; label: string }>
            ).map((p) => (
              <button
                key={p.id}
                type="button"
                onClick={() => applyCameraPreset(p.id)}
                className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold transition-colors whitespace-nowrap cursor-pointer ${
                  activePreset === p.id
                    ? 'bg-amber-400 text-slate-950'
                    : 'text-slate-200 hover:bg-white/10'
                }`}
              >
                {p.label}
              </button>
            ))}

            <span className="w-px h-4 bg-white/20 mx-0.5" aria-hidden="true" />

            <button
              type="button"
              onClick={() => setShowSunArc((v) => !v)}
              className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold transition-colors whitespace-nowrap cursor-pointer ${
                showSunArc ? 'bg-white/20 text-amber-300' : 'text-slate-300 hover:bg-white/10'
              }`}
            >
              قبة الشمس 3D
            </button>

            <button
              type="button"
              onClick={() => applyCameraPreset('isometric')}
              className="p-1 text-slate-300 hover:text-white rounded-lg hover:bg-white/10 cursor-pointer"
              title="إعادة ضبط الكاميرا"
              aria-label="إعادة ضبط الكاميرا"
            >
              <RotateCcw className="w-3.5 h-3.5" />
            </button>
          </div>
        )}
      </div>
    </div>
  );
});

RoofShading3DViewport.displayName = 'RoofShading3DViewport';

export default RoofShading3DViewport;

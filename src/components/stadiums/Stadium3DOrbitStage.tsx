import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import {
  ChevronDown,
  ChevronUp,
  Compass,
  Moon,
  Pause,
  Play,
  Sun,
  X,
} from 'lucide-react';
import { InternationalStadium } from '../../types/competition';
import { getNationalTeamColors } from '../../data/nationalTeamColors';

export type CameraPresetId = 'aerial' | 'horizon' | 'steep';
export type LightingMode = 'night' | 'day';
export type OrbitSpeed = 0 | 0.5 | 1 | 2;

interface Stadium3DOrbitStageProps {
  stadium: InternationalStadium;
  isTourMode: boolean;
  onExitTour?: () => void;
}

interface CameraPresetConfig {
  id: CameraPresetId;
  label: string;
  radius: number;
  polar: number; // radians from +Y
  targetY: number;
}

const CAMERA_PRESETS: Record<CameraPresetId, CameraPresetConfig> = {
  aerial: {
    id: 'aerial',
    label: 'Aerial Orbit',
    radius: 56,
    polar: 0.92,
    targetY: 2.2,
  },
  horizon: {
    id: 'horizon',
    label: 'Horizon Sweep',
    radius: 62,
    polar: 1.28,
    targetY: 3.0,
  },
  steep: {
    id: 'steep',
    label: 'Steep Bowl',
    radius: 40,
    polar: 0.52,
    targetY: 0.8,
  },
};

const _spherical = new THREE.Spherical();
const _targetVec = new THREE.Vector3();

function detectSoftwareWebGL(): boolean {
  try {
    const canvas = document.createElement('canvas');
    const gl = canvas.getContext('webgl2') || canvas.getContext('webgl');
    if (!gl) return true;
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
    const gpu = String(gl.getParameter(param) ?? '');
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
  } catch {
    return true;
  }
}

function createPitchTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 1024;
  canvas.height = 680;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    // Mowed alternating grass bands
    const stripes = 18;
    const stripeW = canvas.width / stripes;
    for (let i = 0; i < stripes; i++) {
      ctx.fillStyle = i % 2 === 0 ? '#1b6b3a' : '#217a43';
      ctx.fillRect(i * stripeW, 0, stripeW + 1, canvas.height);
    }

    // Subtle turf grain
    ctx.fillStyle = 'rgba(255,255,255,0.03)';
    for (let y = 0; y < canvas.height; y += 8) {
      ctx.fillRect(0, y, canvas.width, 2);
    }

    // Crisp pitch lines
    const padX = 56;
    const padY = 44;
    const w = canvas.width - padX * 2;
    const h = canvas.height - padY * 2;

    ctx.strokeStyle = 'rgba(255,255,255,0.92)';
    ctx.lineWidth = 4;
    ctx.strokeRect(padX, padY, w, h);

    // Halfway line & center circle
    ctx.beginPath();
    ctx.moveTo(canvas.width / 2, padY);
    ctx.lineTo(canvas.width / 2, padY + h);
    ctx.stroke();

    ctx.beginPath();
    ctx.arc(canvas.width / 2, canvas.height / 2, 74, 0, Math.PI * 2);
    ctx.stroke();

    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(canvas.width / 2, canvas.height / 2, 5, 0, Math.PI * 2);
    ctx.fill();

    // Left & right penalty boxes
    const penW = 136;
    const penH = 310;
    const penY = (canvas.height - penH) / 2;
    ctx.strokeRect(padX, penY, penW, penH);
    ctx.strokeRect(padX + w - penW, penY, penW, penH);

    // Six-yard boxes
    const sixW = 48;
    const sixH = 148;
    const sixY = (canvas.height - sixH) / 2;
    ctx.strokeRect(padX, sixY, sixW, sixH);
    ctx.strokeRect(padX + w - sixW, sixY, sixW, sixH);

    // Penalty arcs
    ctx.beginPath();
    ctx.arc(padX + 94, canvas.height / 2, 58, -0.68, 0.68);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(padX + w - 94, canvas.height / 2, 58, Math.PI - 0.68, Math.PI + 0.68);
    ctx.stroke();

    // Corner arcs
    const cR = 16;
    ctx.beginPath();
    ctx.arc(padX, padY, cR, 0, Math.PI / 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(padX + w, padY, cR, Math.PI / 2, Math.PI);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(padX + w, padY + h, cR, Math.PI, (Math.PI * 3) / 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(padX, padY + h, cR, (Math.PI * 3) / 2, Math.PI * 2);
    ctx.stroke();
  }

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = maxAnisotropy;
  texture.needsUpdate = true;
  return texture;
}

function createSeatingBowlTexture(
  primaryHex: string,
  accentHex: string,
  maxAnisotropy: number
): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.fillStyle = '#18223d';
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    // Horizontal concentric seat rows with club/nation accent stripes
    for (let y = 0; y < canvas.height; y += 8) {
      const isAisleRow = y % 64 === 0;
      ctx.fillStyle = isAisleRow
        ? '#0d1324'
        : y % 32 === 16
        ? primaryHex
        : y % 16 === 0
        ? '#28365b'
        : '#1f2b49';
      ctx.fillRect(0, y, canvas.width, 6);
    }

    // Vertical radial staircases & perimeter LED band
    ctx.fillStyle = 'rgba(11, 17, 36, 0.72)';
    for (let x = 0; x < canvas.width; x += 32) {
      ctx.fillRect(x, 0, 3, canvas.height);
    }

    ctx.fillStyle = accentHex;
    ctx.fillRect(0, 0, canvas.width, 10);
    ctx.fillRect(0, canvas.height - 10, canvas.width, 10);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.ClampToEdgeWrapping;
  tex.repeat.set(8, 1);
  tex.anisotropy = maxAnisotropy;
  tex.needsUpdate = true;
  return tex;
}

function createPerimeterPlazaTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    const grad = ctx.createRadialGradient(256, 256, 60, 256, 256, 256);
    grad.addColorStop(0, '#18223d');
    grad.addColorStop(0.55, '#111930');
    grad.addColorStop(1, '#090f20');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 512, 512);

    ctx.strokeStyle = 'rgba(148, 163, 184, 0.08)';
    ctx.lineWidth = 2;
    for (let r = 80; r <= 240; r += 40) {
      ctx.beginPath();
      ctx.arc(256, 256, r, 0, Math.PI * 2);
      ctx.stroke();
    }
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAnisotropy;
  tex.needsUpdate = true;
  return tex;
}

function createBannerTexture(
  stadium: InternationalStadium,
  primaryHex: string,
  accentHex: string,
  maxAnisotropy: number
): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 1024;
  canvas.height = 192;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    const grad = ctx.createLinearGradient(0, 0, canvas.width, 0);
    grad.addColorStop(0, '#091128');
    grad.addColorStop(0.5, primaryHex);
    grad.addColorStop(1, '#091128');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    ctx.strokeStyle = accentHex;
    ctx.lineWidth = 8;
    ctx.strokeRect(4, 4, canvas.width - 8, canvas.height - 8);

    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 44px Inter, system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(stadium.name.toUpperCase(), canvas.width / 2, 76);

    ctx.fillStyle = '#e2e8f0';
    ctx.font = '600 28px JetBrains Mono, monospace';
    ctx.fillText(
      `${stadium.city.toUpperCase()}, ${stadium.country.toUpperCase()}  •  CAP ${stadium.capacity.toLocaleString()}`,
      canvas.width / 2,
      134
    );
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAnisotropy;
  tex.needsUpdate = true;
  return tex;
}

function createContactShadowTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    const grad = ctx.createRadialGradient(128, 128, 40, 128, 128, 128);
    grad.addColorStop(0, 'rgba(0, 0, 0, 0.72)');
    grad.addColorStop(0.65, 'rgba(0, 0, 0, 0.35)');
    grad.addColorStop(1, 'rgba(0, 0, 0, 0)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 256, 256);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.needsUpdate = true;
  return tex;
}

export const Stadium3DOrbitStage: React.FC<Stadium3DOrbitStageProps> = ({
  stadium,
  isTourMode,
  onExitTour,
}) => {
  const mountRef = useRef<HTMLDivElement>(null);
  const [preset, setPreset] = useState<CameraPresetId>('aerial');
  const [lightingMode, setLightingMode] = useState<LightingMode>('night');
  const [orbitSpeed, setOrbitSpeed] = useState<OrbitSpeed>(1);
  const [hudCollapsed, setHudCollapsed] = useState(false);

  const stateRef = useRef({
    preset: 'aerial' as CameraPresetId,
    lightingMode: 'night' as LightingMode,
    orbitSpeed: 1 as OrbitSpeed,
    isTourMode,
    transitionActive: false,
  });

  stateRef.current.preset = preset;
  stateRef.current.lightingMode = lightingMode;
  stateRef.current.orbitSpeed = orbitSpeed;
  stateRef.current.isTourMode = isTourMode;

  const sceneRefs = useRef<{
    applyStadiumVisuals?: (s: InternationalStadium) => void;
    applyLighting?: (mode: LightingMode) => void;
    triggerPreset?: (p: CameraPresetId) => void;
    requestRender?: () => void;
  }>({});

  // Initialize WebGL Scene once
  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const isSoftwareGl = detectSoftwareWebGL();
    const width = Math.max(320, container.clientWidth || 720);
    const height = Math.max(260, container.clientHeight || 420);

    const renderer = new THREE.WebGLRenderer({
      antialias: !isSoftwareGl,
      powerPreference: 'high-performance',
    });
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.12;
    renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2));
    renderer.setSize(width, height);
    renderer.shadowMap.enabled = !isSoftwareGl;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.domElement.style.display = 'block';
    renderer.domElement.style.width = '100%';
    renderer.domElement.style.height = '100%';
    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    scene.background = new THREE.Color('#070d20');
    scene.fog = new THREE.FogExp2('#070d20', 0.0055);

    const pmremGenerator = new THREE.PMREMGenerator(renderer);
    const envTarget = pmremGenerator.fromScene(new RoomEnvironment(), 0.04);
    scene.environment = envTarget.texture;
    pmremGenerator.dispose();

    const camera = new THREE.PerspectiveCamera(45, width / height, 0.5, 450);
    const initCfg = CAMERA_PRESETS.aerial;
    camera.position.setFromSphericalCoords(initCfg.radius, initCfg.polar, 0.6);
    camera.lookAt(0, initCfg.targetY, 0);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = !isSoftwareGl;
    controls.dampingFactor = 0.06;
    controls.minDistance = 24;
    controls.maxDistance = 105;
    controls.minPolarAngle = 0.25;
    controls.maxPolarAngle = Math.PI / 2 - 0.06;
    controls.target.set(0, initCfg.targetY, 0);
    controls.update();

    const onControlsStart = () => {
      stateRef.current.transitionActive = false;
    };
    controls.addEventListener('start', onControlsStart);

    // 3-Point Studio + Floodlight Rig
    const hemiLight = new THREE.HemisphereLight(0x8bb8ff, 0x1a3022, 0.72);
    scene.add(hemiLight);

    const keyLight = new THREE.DirectionalLight(0xfff1dc, 1.8);
    keyLight.position.set(34, 48, 28);
    keyLight.castShadow = !isSoftwareGl;
    keyLight.shadow.mapSize.width = 1024;
    keyLight.shadow.mapSize.height = 1024;
    keyLight.shadow.camera.near = 5;
    keyLight.shadow.camera.far = 140;
    keyLight.shadow.camera.left = -40;
    keyLight.shadow.camera.right = 40;
    keyLight.shadow.camera.top = 40;
    keyLight.shadow.camera.bottom = -40;
    keyLight.shadow.bias = -0.0005;
    keyLight.shadow.normalBias = 0.02;
    scene.add(keyLight);

    const rimLight = new THREE.DirectionalLight(0x60a5fa, 0.75);
    rimLight.position.set(-36, 26, -32);
    scene.add(rimLight);

    const floodLights: THREE.PointLight[] = [];
    const pylonCoords: Array<[number, number]> = [
      [-23, -16],
      [23, -16],
      [-23, 16],
      [23, 16],
    ];
    for (const [px, pz] of pylonCoords) {
      const pLight = new THREE.PointLight(0xeef6ff, 420, 95, 1.8);
      pLight.position.set(px * 0.9, 17, pz * 0.9);
      scene.add(pLight);
      floodLights.push(pLight);
    }

    // Track disposable resources
    const disposables: Array<{ dispose: () => void }> = [envTarget];
    const trackGeo = <T extends THREE.BufferGeometry>(g: T): T => {
      disposables.push(g);
      return g;
    };
    const trackMat = <T extends THREE.Material>(m: T): T => {
      disposables.push(m);
      return m;
    };

    const maxAnisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy());

    // 1. Exterior Plaza & Contact Shadow Grounding
    const plazaTex = createPerimeterPlazaTexture(maxAnisotropy);
    disposables.push(plazaTex);
    const groundMat = trackMat(
      new THREE.MeshStandardMaterial({
        map: plazaTex,
        roughness: 0.92,
        metalness: 0.05,
      })
    );
    const groundMesh = new THREE.Mesh(trackGeo(new THREE.CircleGeometry(140, 64)), groundMat);
    groundMesh.rotation.x = -Math.PI / 2;
    groundMesh.position.y = 0;
    groundMesh.receiveShadow = true;
    scene.add(groundMesh);

    const contactTex = createContactShadowTexture();
    disposables.push(contactTex);
    const contactMesh = new THREE.Mesh(
      trackGeo(new THREE.PlaneGeometry(76, 56)),
      trackMat(
        new THREE.MeshBasicMaterial({
          map: contactTex,
          transparent: true,
          opacity: 0.55,
          depthWrite: false,
        })
      )
    );
    contactMesh.rotation.x = -Math.PI / 2;
    contactMesh.position.y = 0.02;
    scene.add(contactMesh);

    // 2. Composite Stadium Group (10+ distinct architectural components)
    const stadiumGroup = new THREE.Group();
    scene.add(stadiumGroup);

    // 2a. Outer Structural Plinth
    const plinthMat = trackMat(
      new THREE.MeshStandardMaterial({
        color: 0x1b2747,
        roughness: 0.78,
        metalness: 0.18,
      })
    );
    const plinthMesh = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(28.5, 30.0, 2.0, 64)),
      plinthMat
    );
    plinthMesh.scale.set(1.18, 1, 0.86);
    plinthMesh.position.y = 1.0;
    plinthMesh.receiveShadow = true;
    plinthMesh.castShadow = true;
    stadiumGroup.add(plinthMesh);

    // 2b. Pitch Apron & Hybrid Grass Pitch
    const apronMesh = new THREE.Mesh(
      trackGeo(new THREE.PlaneGeometry(42, 28)),
      trackMat(
        new THREE.MeshStandardMaterial({
          color: 0x103628,
          roughness: 0.9,
          metalness: 0.02,
        })
      )
    );
    apronMesh.rotation.x = -Math.PI / 2;
    apronMesh.position.y = 2.02;
    apronMesh.receiveShadow = true;
    stadiumGroup.add(apronMesh);

    const pitchTex = createPitchTexture(maxAnisotropy);
    disposables.push(pitchTex);
    const pitchMesh = new THREE.Mesh(
      trackGeo(new THREE.PlaneGeometry(34, 22)),
      trackMat(
        new THREE.MeshStandardMaterial({
          map: pitchTex,
          roughness: 0.82,
          metalness: 0.02,
        })
      )
    );
    pitchMesh.rotation.x = -Math.PI / 2;
    pitchMesh.position.y = 2.06;
    pitchMesh.receiveShadow = true;
    stadiumGroup.add(pitchMesh);

    // 2c. 3D Football Goals (Both Ends)
    const postMat = trackMat(
      new THREE.MeshStandardMaterial({
        color: 0xf8fafc,
        roughness: 0.25,
        metalness: 0.65,
      })
    );
    const netMat = trackMat(
      new THREE.MeshStandardMaterial({
        color: 0xe2e8f0,
        transparent: true,
        opacity: 0.32,
        roughness: 0.8,
        side: THREE.DoubleSide,
      })
    );
    for (const dir of [-1, 1]) {
      const goalGroup = new THREE.Group();
      const gx = dir * 15.1;
      const postGeo = trackGeo(new THREE.CylinderGeometry(0.08, 0.08, 1.1, 8));
      const pL = new THREE.Mesh(postGeo, postMat);
      pL.position.set(gx, 2.6, -1.65);
      const pR = new THREE.Mesh(postGeo, postMat);
      pR.position.set(gx, 2.6, 1.65);
      const crossbar = new THREE.Mesh(
        trackGeo(new THREE.CylinderGeometry(0.08, 0.08, 3.38, 8)),
        postMat
      );
      crossbar.rotation.x = Math.PI / 2;
      crossbar.position.set(gx, 3.15, 0);
      const net = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.85, 1.05, 3.25)), netMat);
      net.position.set(gx + dir * 0.45, 2.58, 0);
      goalGroup.add(pL, pR, crossbar, net);
      stadiumGroup.add(goalGroup);
    }

    // 2d. Multi-Tiered Seating Bowl (Lower + Upper Sloped Rings via LatheGeometry)
    const bowlMat = trackMat(
      new THREE.MeshStandardMaterial({
        roughness: 0.68,
        metalness: 0.12,
        side: THREE.DoubleSide,
      })
    );
    const bowlPoints = [
      new THREE.Vector2(17.2, 2.1),
      new THREE.Vector2(22.2, 5.4),
      new THREE.Vector2(22.5, 6.2),
      new THREE.Vector2(27.5, 10.6),
      new THREE.Vector2(28.3, 10.6),
      new THREE.Vector2(28.3, 2.0),
    ];
    const bowlGeo = trackGeo(new THREE.LatheGeometry(bowlPoints, 64));
    const bowlMesh = new THREE.Mesh(bowlGeo, bowlMat);
    bowlMesh.scale.set(1.18, 1, 0.86);
    bowlMesh.castShadow = true;
    bowlMesh.receiveShadow = true;
    stadiumGroup.add(bowlMesh);

    // 2e. Instanced Perimeter Facade Columns (24 structural piers)
    const columnCount = 24;
    const colGeo = trackGeo(new THREE.BoxGeometry(0.8, 9.6, 1.4));
    const colMat = trackMat(
      new THREE.MeshStandardMaterial({
        color: 0xcbd5e1,
        roughness: 0.35,
        metalness: 0.72,
      })
    );
    const colInstanced = new THREE.InstancedMesh(colGeo, colMat, columnCount);
    const dummy = new THREE.Object3D();
    for (let i = 0; i < columnCount; i++) {
      const angle = (i / columnCount) * Math.PI * 2;
      const rx = Math.cos(angle) * 28.6 * 1.18;
      const rz = Math.sin(angle) * 28.6 * 0.86;
      dummy.position.set(rx, 6.4, rz);
      dummy.rotation.set(0, -angle, 0);
      dummy.updateMatrix();
      colInstanced.setMatrixAt(i, dummy.matrix);
    }
    colInstanced.instanceMatrix.needsUpdate = true;
    colInstanced.computeBoundingSphere();
    colInstanced.castShadow = true;
    stadiumGroup.add(colInstanced);

    // 2f. Cantilevered Roof Canopy + Metallic Truss Ring + LED Fascia
    const roofMat = trackMat(
      new THREE.MeshPhysicalMaterial({
        color: 0xe2e8f0,
        roughness: 0.28,
        metalness: 0.55,
        clearcoat: 0.45,
        transparent: true,
        opacity: 0.9,
        side: THREE.DoubleSide,
      })
    );
    const roofShape = new THREE.Shape();
    roofShape.absellipse(0, 0, 29.4 * 1.18, 29.4 * 0.86, 0, Math.PI * 2, false, 0);
    const roofHole = new THREE.Path();
    roofHole.absellipse(0, 0, 17.8 * 1.18, 17.8 * 0.86, 0, Math.PI * 2, true, 0);
    roofShape.holes.push(roofHole);

    const roofGeo = trackGeo(
      new THREE.ExtrudeGeometry(roofShape, {
        depth: 0.55,
        bevelEnabled: true,
        bevelSegments: 2,
        steps: 1,
        bevelSize: 0.18,
        bevelThickness: 0.16,
      })
    );
    const roofMesh = new THREE.Mesh(roofGeo, roofMat);
    roofMesh.rotation.x = Math.PI / 2;
    roofMesh.position.y = 11.75;
    roofMesh.castShadow = true;
    stadiumGroup.add(roofMesh);

    // Inner LED Accent Ring
    const fasciaMat = trackMat(
      new THREE.MeshStandardMaterial({
        color: 0x38bdf8,
        emissive: 0x38bdf8,
        emissiveIntensity: 1.4,
        roughness: 0.2,
        metalness: 0.8,
      })
    );
    const fasciaMesh = new THREE.Mesh(
      trackGeo(new THREE.TorusGeometry(18.0, 0.26, 12, 72)),
      fasciaMat
    );
    fasciaMesh.rotation.x = Math.PI / 2;
    fasciaMesh.scale.set(1.18, 0.86, 1);
    fasciaMesh.position.y = 11.15;
    stadiumGroup.add(fasciaMesh);

    // Optional Retractable / Dome Translucent Canopy Truss (shown when roof is Retractable/Dome)
    const domeGroup = new THREE.Group();
    const domeRibMat = trackMat(
      new THREE.MeshStandardMaterial({
        color: 0x94a3b8,
        roughness: 0.25,
        metalness: 0.85,
      })
    );
    for (const zOff of [-10, -4, 4, 10]) {
      const arch = new THREE.Mesh(
        trackGeo(new THREE.BoxGeometry(40, 0.28, 0.38)),
        domeRibMat
      );
      arch.position.set(0, 12.1, zOff);
      domeGroup.add(arch);
    }
    const domeMembrane = new THREE.Mesh(
      trackGeo(new THREE.PlaneGeometry(39, 26)),
      trackMat(
        new THREE.MeshPhysicalMaterial({
          color: 0xdbeafe,
          roughness: 0.2,
          metalness: 0.1,
          transparent: true,
          opacity: 0.24,
          side: THREE.DoubleSide,
          depthWrite: false,
        })
      )
    );
    domeMembrane.rotation.x = -Math.PI / 2;
    domeMembrane.position.y = 12.0;
    domeGroup.add(domeMembrane);
    stadiumGroup.add(domeGroup);

    // 2g. 4 Corner Floodlight Pylons
    const mastMat = trackMat(
      new THREE.MeshStandardMaterial({
        color: 0x64748b,
        roughness: 0.38,
        metalness: 0.82,
      })
    );
    const emitterMat = trackMat(
      new THREE.MeshStandardMaterial({
        color: 0xffffff,
        emissive: 0xe0f2fe,
        emissiveIntensity: 2.2,
        roughness: 0.15,
      })
    );
    for (const [px, pz] of pylonCoords) {
      const tower = new THREE.Group();
      const mast = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.32, 0.48, 17.5, 10)), mastMat);
      mast.position.set(px, 8.75, pz);
      tower.add(mast);

      const head = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(3.2, 1.5, 0.6)), emitterMat);
      head.position.set(px, 17.5, pz);
      head.lookAt(0, 2, 0);
      tower.add(head);
      stadiumGroup.add(tower);
    }

    // 2h. Curved 360-Style Stadium Jumbotron / Banner Panels (North & South Ends)
    const bannerMat = trackMat(
      new THREE.MeshStandardMaterial({
        roughness: 0.3,
        metalness: 0.2,
        emissive: new THREE.Color(0xffffff),
        emissiveIntensity: 0.45,
        side: THREE.DoubleSide,
      })
    );
    const bannerGeoNorth = trackGeo(
      new THREE.CylinderGeometry(19.2, 19.2, 2.5, 32, 1, true, -0.55, 1.1)
    );
    const bannerNorth = new THREE.Mesh(bannerGeoNorth, bannerMat);
    bannerNorth.scale.set(1.18, 1, 0.86);
    bannerNorth.position.y = 10.6;
    stadiumGroup.add(bannerNorth);

    const bannerSouth = new THREE.Mesh(bannerGeoNorth, bannerMat);
    bannerSouth.scale.set(1.18, 1, 0.86);
    bannerSouth.rotation.y = Math.PI;
    bannerSouth.position.y = 10.6;
    stadiumGroup.add(bannerSouth);

    // Dynamic texture holders for active stadium
    let currentBowlTex: THREE.CanvasTexture | null = null;
    let currentBannerTex: THREE.CanvasTexture | null = null;

    const applyStadiumVisuals = (st: InternationalStadium) => {
      const colors = getNationalTeamColors(st.teamId);
      if (currentBowlTex) currentBowlTex.dispose();
      if (currentBannerTex) currentBannerTex.dispose();

      currentBowlTex = createSeatingBowlTexture(colors.primary, colors.accent, maxAnisotropy);
      bowlMat.map = currentBowlTex;
      bowlMat.needsUpdate = true;

      currentBannerTex = createBannerTexture(st, colors.primary, colors.accent, maxAnisotropy);
      bannerMat.map = currentBannerTex;
      bannerMat.emissiveMap = currentBannerTex;
      bannerMat.needsUpdate = true;

      fasciaMat.color.set(colors.accent);
      fasciaMat.emissive.set(colors.accent);

      domeGroup.visible = /retractable|dome/i.test(st.roof);
    };

    const applyLighting = (mode: LightingMode) => {
      if (mode === 'night') {
        scene.background = new THREE.Color('#070d20');
        (scene.fog as THREE.FogExp2).color.set('#070d20');
        hemiLight.intensity = 0.7;
        hemiLight.color.set(0x7cb0ff);
        keyLight.intensity = 1.45;
        keyLight.color.set(0xf5f3ff);
        rimLight.intensity = 0.85;
        emitterMat.emissiveIntensity = 2.4;
        fasciaMat.emissiveIntensity = 1.5;
        bannerMat.emissiveIntensity = 0.55;
        for (const p of floodLights) p.intensity = 460;
      } else {
        scene.background = new THREE.Color('#b6d4f0');
        (scene.fog as THREE.FogExp2).color.set('#b6d4f0');
        hemiLight.intensity = 1.25;
        hemiLight.color.set(0xe0f2fe);
        keyLight.intensity = 2.55;
        keyLight.color.set(0xfff7e6);
        rimLight.intensity = 0.5;
        emitterMat.emissiveIntensity = 0.25;
        fasciaMat.emissiveIntensity = 0.45;
        bannerMat.emissiveIntensity = 0.15;
        for (const p of floodLights) p.intensity = 70;
      }
    };

    applyStadiumVisuals(stadium);
    applyLighting(stateRef.current.lightingMode);

    if (!isSoftwareGl) {
      renderer.compile(scene, camera);
    }

    sceneRefs.current = {
      applyStadiumVisuals,
      applyLighting,
      triggerPreset: () => {
        stateRef.current.transitionActive = true;
      },
      requestRender: () => {
        renderer.render(scene, camera);
      },
    };

    // ResizeObserver for responsive container changes (e.g. Clean View or Tour Height)
    const resizeObserver = new ResizeObserver((entries) => {
      for (const entry of entries) {
        const w = Math.max(320, Math.floor(entry.contentRect.width));
        const h = Math.max(240, Math.floor(entry.contentRect.height));
        camera.aspect = w / h;
        camera.updateProjectionMatrix();
        renderer.setSize(w, h);
      }
    });
    resizeObserver.observe(container);

    // Animation loop with exponential damping + software-WebGL afterDraw pacing
    let frameId = 0;
    let disposed = false;
    const clock = new THREE.Clock();

    const afterDraw = (cb: () => void) => {
      const gl = renderer.getContext() as WebGL2RenderingContext;
      if (!gl || typeof gl.fenceSync !== 'function') {
        frameId = window.setTimeout(cb, 80);
        return;
      }
      const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
      gl.flush();
      const poll = () => {
        if (disposed) {
          if (sync) gl.deleteSync(sync);
          return;
        }
        const status = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
        if (status === gl.UNSIGNALED) {
          frameId = window.setTimeout(poll, 5);
        } else {
          if (sync) gl.deleteSync(sync);
          frameId = window.setTimeout(cb, 80);
        }
      };
      frameId = window.setTimeout(poll, 5);
    };

    const tick = () => {
      if (disposed) return;
      const dt = Math.min(0.05, clock.getDelta());
      const { orbitSpeed: spd, preset: pId, transitionActive, isTourMode: tour } =
        stateRef.current;

      const cfg = CAMERA_PRESETS[pId];

      // Smoothly damp camera toward chosen preset if active
      if (transitionActive) {
        _targetVec.copy(camera.position).sub(controls.target);
        _spherical.setFromVector3(_targetVec);

        _spherical.radius = THREE.MathUtils.damp(_spherical.radius, cfg.radius, 5.2, dt);
        _spherical.phi = THREE.MathUtils.damp(_spherical.phi, cfg.polar, 5.2, dt);
        controls.target.y = THREE.MathUtils.damp(controls.target.y, cfg.targetY, 5.2, dt);

        _targetVec.setFromSpherical(_spherical).add(controls.target);
        camera.position.copy(_targetVec);

        if (
          Math.abs(_spherical.radius - cfg.radius) < 0.15 &&
          Math.abs(_spherical.phi - cfg.polar) < 0.01
        ) {
          stateRef.current.transitionActive = false;
        }
      }

      // Auto-orbit speed (engaged in tour mode when speed > 0)
      const effectiveSpeed = tour ? spd : spd * 0.35;
      controls.autoRotate = !isSoftwareGl && effectiveSpeed > 0;
      controls.autoRotateSpeed = effectiveSpeed * 1.35;
      if (isSoftwareGl && effectiveSpeed > 0) {
        // Gentle deterministic step in software WebGL mode
        _targetVec.copy(camera.position).sub(controls.target);
        _spherical.setFromVector3(_targetVec);
        _spherical.theta += dt * effectiveSpeed * 0.35;
        _targetVec.setFromSpherical(_spherical).add(controls.target);
        camera.position.copy(_targetVec);
      }

      controls.update();
      renderer.render(scene, camera);

      if (isSoftwareGl) {
        afterDraw(tick);
      } else {
        frameId = requestAnimationFrame(tick);
      }
    };

    frameId = requestAnimationFrame(tick);

    return () => {
      disposed = true;
      cancelAnimationFrame(frameId);
      clearTimeout(frameId);
      resizeObserver.disconnect();
      controls.removeEventListener('start', onControlsStart);
      controls.dispose();
      if (currentBowlTex) currentBowlTex.dispose();
      if (currentBannerTex) currentBannerTex.dispose();
      for (const item of disposables) {
        item.dispose();
      }
      renderer.dispose();
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
    };
  }, []);

  // Update procedural textures/colors when stadium changes
  useEffect(() => {
    sceneRefs.current.applyStadiumVisuals?.(stadium);
  }, [stadium]);

  // Update lighting mode
  useEffect(() => {
    sceneRefs.current.applyLighting?.(lightingMode);
  }, [lightingMode]);

  const handleSelectPreset = (next: CameraPresetId) => {
    setPreset(next);
    stateRef.current.preset = next;
    stateRef.current.transitionActive = true;
    sceneRefs.current.triggerPreset?.(next);
  };

  return (
    <div
      data-testid="stadium-3d-orbit-stage"
      className="relative w-full h-full bg-[#070d20] overflow-hidden select-none"
    >
      {/* Dedicated Isolated WebGL Mount Container */}
      <div ref={mountRef} className="w-full h-full" />

      {/* Minimal Top-Left Venue Badge (Solid surface, no backdrop-blur over WebGL) */}
      <div className="absolute top-3 left-3 z-10 pointer-events-none flex items-center gap-2.5 px-3 py-1.5 rounded-xl bg-[#091128]/92 border border-white/15 text-xs shadow-lg">
        <Compass className="w-3.5 h-3.5 text-sky-400 shrink-0" />
        <div>
          <div className="font-bold text-white leading-tight">{stadium.name}</div>
          <div className="font-mono text-[10px] text-sky-300 leading-tight">
            {stadium.city}, {stadium.country} · 3D Orbit View
          </div>
        </div>
      </div>

      {/* Top-Right Exit 3D Tour Action */}
      {onExitTour && (
        <button
          type="button"
          onClick={onExitTour}
          className="absolute top-3 right-3 z-10 inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[#091128]/92 hover:bg-[#132048] border border-white/20 text-xs font-semibold text-white shadow-lg cursor-pointer transition-colors"
        >
          <X className="w-3.5 h-3.5 text-sky-300" />
          <span>Exit 3D Tour</span>
        </button>
      )}

      {/* Collapsible Unified Bottom Control Dock */}
      <div
        className={`absolute left-1/2 -translate-x-1/2 z-10 flex flex-col items-center transition-transform duration-300 w-[94%] max-w-[780px] ${
          hudCollapsed ? 'bottom-2 translate-y-[calc(100%-26px)]' : 'bottom-3 translate-y-0'
        }`}
      >
        <button
          type="button"
          onClick={() => setHudCollapsed((c) => !c)}
          className="inline-flex items-center gap-1 px-3 py-0.5 rounded-t-lg bg-[#091128]/92 border border-b-0 border-white/15 text-[10px] font-mono text-sky-300 hover:text-white cursor-pointer"
        >
          {hudCollapsed ? (
            <>
              <ChevronUp className="w-3 h-3" />
              <span>Show Tour Controls</span>
            </>
          ) : (
            <>
              <ChevronDown className="w-3 h-3" />
              <span>Hide Controls</span>
            </>
          )}
        </button>

        <div className="w-full rounded-xl bg-[#091128]/94 border border-white/15 px-3 py-2 flex flex-wrap items-center justify-between gap-2 text-[11px] shadow-2xl">
          {/* Camera Waypoint Presets */}
          <div className="flex flex-wrap items-center gap-1" role="group" aria-label="3D Camera Presets">
            {(Object.values(CAMERA_PRESETS) as CameraPresetConfig[]).map((cfg) => (
              <button
                key={cfg.id}
                type="button"
                onClick={() => handleSelectPreset(cfg.id)}
                className={`px-2.5 py-1 rounded-lg font-semibold transition-colors cursor-pointer ${
                  preset === cfg.id
                    ? 'bg-[#2B8CE5] text-white'
                    : 'bg-[#121c3b] text-slate-300 hover:text-white border border-white/10'
                }`}
              >
                {cfg.label}
              </button>
            ))}
          </div>

          {/* Orbit Speed & Pause */}
          <div className="flex items-center gap-1 font-mono" role="group" aria-label="Orbit Rotation Speed">
            <button
              type="button"
              onClick={() => setOrbitSpeed((s) => (s === 0 ? 1 : 0))}
              aria-label={orbitSpeed === 0 ? 'Resume 3D orbit rotation' : 'Pause 3D orbit rotation'}
              className={`inline-flex items-center gap-1 px-2 py-1 rounded-lg border cursor-pointer ${
                orbitSpeed === 0
                  ? 'bg-amber-500/20 border-amber-400/50 text-amber-200'
                  : 'bg-[#121c3b] border-white/10 text-emerald-300'
              }`}
            >
              {orbitSpeed === 0 ? <Play className="w-3 h-3" /> : <Pause className="w-3 h-3" />}
              <span>{orbitSpeed === 0 ? 'Paused' : 'Orbit'}</span>
            </button>
            {([0.5, 1, 2] as const).map((spd) => (
              <button
                key={spd}
                type="button"
                onClick={() => setOrbitSpeed(spd)}
                className={`px-2 py-1 rounded-lg border cursor-pointer ${
                  orbitSpeed === spd
                    ? 'bg-sky-500/25 border-sky-400 text-white font-bold'
                    : 'bg-[#121c3b] border-white/10 text-slate-300 hover:text-white'
                }`}
              >
                {spd}x
              </button>
            ))}
          </div>

          {/* Lighting Toggle */}
          <div className="flex items-center gap-1" role="group" aria-label="Stadium Lighting Mode">
            <button
              type="button"
              onClick={() => setLightingMode('night')}
              className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border cursor-pointer ${
                lightingMode === 'night'
                  ? 'bg-indigo-500/30 border-sky-400 text-white font-semibold'
                  : 'bg-[#121c3b] border-white/10 text-slate-300 hover:text-white'
              }`}
            >
              <Moon className="w-3 h-3" />
              <span>Night Floodlights</span>
            </button>
            <button
              type="button"
              onClick={() => setLightingMode('day')}
              className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border cursor-pointer ${
                lightingMode === 'day'
                  ? 'bg-amber-500/25 border-amber-400 text-amber-100 font-semibold'
                  : 'bg-[#121c3b] border-white/10 text-slate-300 hover:text-white'
              }`}
            >
              <Sun className="w-3 h-3" />
              <span>Daylight</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

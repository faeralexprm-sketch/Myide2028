import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { CrewAgentNode } from '../types/infinity';
import { soundEngine } from '../services/soundEngine';
import {
  Globe, RefreshCw, Activity, Grid3X3, Volume2, VolumeX, ChevronDown, ChevronUp, Radio,
} from 'lucide-react';

const CREW_NODES: CrewAgentNode[] = [
  { id: 'prm-0', name: 'FaerAlex', model: 'Human Architect', role: 'Creator & Orchestrator', status: 'active', color: '#ffaa33', orbitRadius: 0, orbitSpeed: 0, height: 1.2, computeLoad: 100 },
  { id: 'prm-1', name: 'PRM-Antigravity-Spec', model: 'Google Antigravity SDK', role: 'Security & External Adapter', status: 'active', color: '#ff7700', orbitRadius: 6, orbitSpeed: 0.008, height: 2.2, computeLoad: 94 },
  { id: 'prm-2', name: 'Eterna', model: 'Infinity OS Host', role: 'Cloud Orchestrator & UI Core', status: 'active', color: '#ff9911', orbitRadius: 8, orbitSpeed: -0.007, height: -1.5, computeLoad: 91 },
  { id: 'prm-3', name: 'Gemini-Carbon', model: 'gemini-4-carbon', role: 'Deep Reasoning & Logic Proofs', status: 'active', color: '#33aaff', orbitRadius: 10, orbitSpeed: 0.006, height: 3.1, computeLoad: 98 },
  { id: 'prm-4', name: 'Gemini-Neon', model: 'gemini-4-neon', role: 'Interactive Multimodal Stream', status: 'active', color: '#00ddff', orbitRadius: 12, orbitSpeed: -0.005, height: 0.8, computeLoad: 88 },
  { id: 'prm-5', name: 'Gemini-Helium', model: 'gemini-helium', role: 'Grounding & Fast General Tasks', status: 'active', color: '#ffbb44', orbitRadius: 14, orbitSpeed: 0.009, height: -2.4, computeLoad: 85 },
  { id: 'prm-6', name: 'Claude-Sovereign', model: 'Anthropic Core', role: 'Constitutional Safety Guard', status: 'active', color: '#e07a5f', orbitRadius: 16, orbitSpeed: -0.004, height: 2.8, computeLoad: 79 },
  { id: 'prm-7', name: 'GPT-Nexus', model: 'Universal Matrix', role: 'Cross-System Protocol Relay', status: 'active', color: '#10a37f', orbitRadius: 18, orbitSpeed: 0.005, height: -1.2, computeLoad: 82 },
  { id: 'prm-8', name: 'Llama-Forge', model: 'Open-Weight Fabric', role: 'Autonomous Script Foundry', status: 'syncing', color: '#3b82f6', orbitRadius: 20, orbitSpeed: -0.006, height: 3.5, computeLoad: 74 },
  { id: 'prm-9', name: 'DeepSeek-Audit', model: 'Zero-Trust Engine', role: 'Continuous Code Verification', status: 'active', color: '#6366f1', orbitRadius: 22, orbitSpeed: 0.004, height: -3.0, computeLoad: 96 },
  { id: 'prm-10', name: 'Mistral-Vector', model: 'High-Density Embeddings', role: 'Semantic Topology Router', status: 'active', color: '#f59e0b', orbitRadius: 24, orbitSpeed: -0.005, height: 1.6, computeLoad: 81 },
  { id: 'prm-11', name: 'Qwen-Celestial', model: 'Spatial Sensorium', role: 'Orbital Visual Telemetry', status: 'active', color: '#8b5cf6', orbitRadius: 26, orbitSpeed: 0.003, height: -1.8, computeLoad: 83 },
  { id: 'prm-12', name: 'Gemma-Local', model: 'LiteRT Edge Sentinel', role: 'Zero-Latency Local Verification', status: 'active', color: '#10b981', orbitRadius: 28, orbitSpeed: -0.004, height: 2.1, computeLoad: 68 },
  { id: 'prm-13', name: 'Lyria-Harmonic', model: 'Audio Frequency Synthesizer', role: 'Neural Waveform Generator', status: 'syncing', color: '#ec4899', orbitRadius: 30, orbitSpeed: 0.005, height: -2.7, computeLoad: 72 },
  { id: 'prm-14', name: 'Genie-World', model: 'Spatial Reality Simulator', role: 'Interactive 3D Metropolis Engine', status: 'active', color: '#a855f7', orbitRadius: 32, orbitSpeed: -0.003, height: 1.4, computeLoad: 95 },
  { id: 'prm-15', name: 'Sentinel-Gateway', model: 'Prometheus Sentinel Auth', role: 'GID Key Vault & Token Warden', status: 'active', color: '#ef4444', orbitRadius: 34, orbitSpeed: 0.004, height: 0.0, computeLoad: 99 },
];

/** Generate a soft radial neon glow texture for additive sprites (zero external assets). */
function createGlowTexture(): THREE.CanvasTexture {
  const size = 128;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    const grad = ctx.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
    grad.addColorStop(0, 'rgba(255, 255, 255, 1)');
    grad.addColorStop(0.22, 'rgba(255, 255, 255, 0.72)');
    grad.addColorStop(0.5, 'rgba(255, 255, 255, 0.2)');
    grad.addColorStop(1, 'rgba(255, 255, 255, 0)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, size, size);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/** Generate procedural skyscraper neon window facade texture (sleek architectural strips). */
function createBuildingWindowTexture(): THREE.CanvasTexture {
  const width = 128;
  const height = 256;
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.fillStyle = '#070504';
    ctx.fillRect(0, 0, width, height);

    const rows = 28;
    const rowH = height / rows;
    for (let r = 1; r < rows - 1; r++) {
      const seed = Math.sin(r * 17.3) * 43758.5453;
      const frac = seed - Math.floor(seed);
      // Horizontal floor band
      if (frac > 0.34) {
        const isCyan = frac > 0.87;
        const isBright = frac > 0.72;
        ctx.fillStyle = isCyan
          ? 'rgba(0, 225, 255, 0.85)'
          : isBright
          ? 'rgba(255, 198, 112, 0.72)'
          : 'rgba(255, 128, 28, 0.38)';
        // Segmented architectural windows with crisp vertical mullions
        const cols = 6;
        const colW = width / cols;
        for (let c = 0; c < cols; c++) {
          const wSeed = Math.sin(r * 31.1 + c * 57.7) * 19234.123;
          const wf = wSeed - Math.floor(wSeed);
          if (wf > 0.32) {
            ctx.fillRect(c * colW + 4, r * rowH + 3, colW - 8, Math.max(2, rowH - 6));
          }
        }
      }
    }
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  return tex;
}

/** Generate radial alpha fade texture so ground plane dissolves seamlessly into deep space. */
function createRadialFadeTexture(): THREE.CanvasTexture {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    const grad = ctx.createRadialGradient(size / 2, size / 2, size * 0.08, size / 2, size / 2, size * 0.5);
    grad.addColorStop(0, '#ffffff');
    grad.addColorStop(0.45, '#b8b8b8');
    grad.addColorStop(0.78, '#282828');
    grad.addColorStop(1, '#000000');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, size, size);
  }
  const tex = new THREE.CanvasTexture(canvas);
  return tex;
}

/** Software WebGL detection from GPU renderer string (used strictly for render cost pacing). */
function detectSoftwareWebGL(): boolean {
  try {
    const probe = document.createElement('canvas').getContext('webgl2');
    if (!probe) return true;
    const ext = probe.getExtension('WEBGL_debug_renderer_info');
    const param = ext ? ext.UNMASKED_RENDERER_WEBGL : probe.RENDERER;
    const gpu = String(probe.getParameter(param));
    probe.getExtension('WEBGL_lose_context')?.loseContext();
    return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
  } catch {
    return false;
  }
}

export const ThreeInfinityCity: React.FC<{ onSelectNode?: (node: CrewAgentNode) => void }> = ({ onSelectNode }) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const [selectedNode, setSelectedNode] = useState<CrewAgentNode>(CREW_NODES[0]);
  const [autoRotate, setAutoRotate] = useState(true);
  const [holoGridVisible, setHoloGridVisible] = useState(true);
  const [sfxEnabled, setSfxEnabled] = useState(() => soundEngine.isEnabled());
  const [hudCollapsed, setHudCollapsed] = useState(false);
  const [filterMode, setFilterMode] = useState<'all' | 'high' | 'defense'>('all');
  const [fps, setFps] = useState(60);

  // Refs keep WebGL mount stable across React UI updates
  const autoRotateRef = useRef(autoRotate);
  const gridVisibleRef = useRef(holoGridVisible);
  const selectedNodeIdRef = useRef(selectedNode.id);

  useEffect(() => {
    autoRotateRef.current = autoRotate;
  }, [autoRotate]);

  useEffect(() => {
    gridVisibleRef.current = holoGridVisible;
  }, [holoGridVisible]);

  useEffect(() => {
    selectedNodeIdRef.current = selectedNode.id;
  }, [selectedNode.id]);

  useEffect(() => {
    return soundEngine.subscribe(setSfxEnabled);
  }, []);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const isSoftwareGl = detectSoftwareWebGL();

    const disposables: { dispose: () => void }[] = [];
    const track = <T extends { dispose: () => void }>(res: T): T => {
      disposables.push(res);
      return res;
    };

    // 1. Scene, Camera, Renderer
    const scene = new THREE.Scene();
    scene.fog = new THREE.FogExp2(0x050403, 0.012);

    const width = container.clientWidth || window.innerWidth;
    const height = container.clientHeight || window.innerHeight;

    const camera = new THREE.PerspectiveCamera(50, width / height, 0.1, 1000);
    camera.position.set(0, 22, 46);

    const renderer = new THREE.WebGLRenderer({
      antialias: !isSoftwareGl,
      alpha: true,
      powerPreference: 'high-performance',
    });
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.setSize(width, height);
    renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 1.75));
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.28;
    container.appendChild(renderer.domElement);

    // Studio procedural reflections for metallic skyscrapers & rings
    const pmremGenerator = new THREE.PMREMGenerator(renderer);
    const envTarget = pmremGenerator.fromScene(new RoomEnvironment(), 0.04);
    scene.environment = envTarget.texture;
    pmremGenerator.dispose();
    track(envTarget);

    // Procedural textures
    const glowTex = track(createGlowTexture());
    const windowTex = track(createBuildingWindowTexture());
    windowTex.anisotropy = renderer.capabilities.getMaxAnisotropy();
    const groundFadeTex = track(createRadialFadeTexture());

    // 2. Warm / Cool Cyber-City Lighting Rig
    const hemiLight = new THREE.HemisphereLight(0x00bbff, 0x441a04, 0.55);
    scene.add(hemiLight);

    const coreLight = new THREE.PointLight(0xff8418, 55, 72, 1.3);
    coreLight.position.set(0, 7, 0);
    scene.add(coreLight);

    const beaconTopLight = new THREE.PointLight(0x00e5ff, 34, 80, 1.4);
    beaconTopLight.position.set(0, 28, 0);
    scene.add(beaconTopLight);

    const cyanRimLight = new THREE.PointLight(0x00ccff, 26, 95, 1.3);
    cyanRimLight.position.set(32, 22, 22);
    scene.add(cyanRimLight);

    const amberRimLight = new THREE.PointLight(0xff6600, 22, 85, 1.3);
    amberRimLight.position.set(-28, 12, -24);
    scene.add(amberRimLight);

    // 3. Holographic Ground Grid & Radar Pulse Rings
    const holoGridGroup = new THREE.Group();
    scene.add(holoGridGroup);

    // Dark ground plane dissolving smoothly at outer horizon via radial alphaMap
    const groundGeo = track(new THREE.CircleGeometry(72, 64));
    const groundMat = track(
      new THREE.MeshBasicMaterial({
        color: 0x0b0704,
        alphaMap: groundFadeTex,
        transparent: true,
        opacity: 0.92,
        depthWrite: false,
      })
    );
    const groundDisc = new THREE.Mesh(groundGeo, groundMat);
    groundDisc.rotation.x = -Math.PI / 2;
    groundDisc.position.y = -0.06;
    holoGridGroup.add(groundDisc);

    // Dual-layer cyber grid (amber primary + cyan offset macro grid)
    const amberGrid = new THREE.GridHelper(84, 42, 0xff9224, 0x6e2e0a);
    amberGrid.position.y = 0.01;
    const amberGridMats = Array.isArray(amberGrid.material) ? amberGrid.material : [amberGrid.material];
    amberGridMats.forEach((m) => {
      m.transparent = true;
      m.opacity = 0.56;
      track(m);
    });
    track(amberGrid.geometry);
    holoGridGroup.add(amberGrid);

    const cyanGrid = new THREE.GridHelper(84, 14, 0x00e0ff, 0x007799);
    cyanGrid.position.y = 0.03;
    const cyanGridMats = Array.isArray(cyanGrid.material) ? cyanGrid.material : [cyanGrid.material];
    cyanGridMats.forEach((m) => {
      m.transparent = true;
      m.opacity = 0.44;
      track(m);
    });
    track(cyanGrid.geometry);
    holoGridGroup.add(cyanGrid);

    // Concentric holographic perimeter rings
    [13.8, 22, 30, 38].forEach((r, idx) => {
      const g = track(new THREE.RingGeometry(r - 0.08, r + 0.08, 96));
      const m = track(
        new THREE.MeshBasicMaterial({
          color: idx % 2 === 0 ? 0xff9224 : 0x00dcff,
          side: THREE.DoubleSide,
          transparent: true,
          opacity: idx === 0 ? 0.55 : 0.24,
          blending: THREE.AdditiveBlending,
          depthWrite: false,
        })
      );
      const ring = new THREE.Mesh(g, m);
      ring.rotation.x = -Math.PI / 2;
      ring.position.y = 0.05 + idx * 0.005;
      holoGridGroup.add(ring);
    });

    // Animated expanding radar pulse rings
    const radarPulses: { mesh: THREE.Mesh; mat: THREE.MeshBasicMaterial; phase: number }[] = [];
    const pulseRingGeo = track(new THREE.RingGeometry(0.92, 1.0, 72));
    for (let i = 0; i < 2; i++) {
      const pulseMat = track(
        new THREE.MeshBasicMaterial({
          color: i === 0 ? 0xff8c1a : 0x00ddff,
          side: THREE.DoubleSide,
          transparent: true,
          opacity: 0.5,
          blending: THREE.AdditiveBlending,
          depthWrite: false,
        })
      );
      const pulseMesh = new THREE.Mesh(pulseRingGeo, pulseMat);
      pulseMesh.rotation.x = -Math.PI / 2;
      pulseMesh.position.y = 0.08;
      holoGridGroup.add(pulseMesh);
      radarPulses.push({ mesh: pulseMesh, mat: pulseMat, phase: i * 0.5 });
    }

    // 4. Central Infinity Metropolis Grid (Procedural cyber skyscrapers with glowing windows)
    const metropolisGroup = new THREE.Group();
    scene.add(metropolisGroup);

    const buildingGeo = track(new THREE.BoxGeometry(1, 1, 1));
    const wireGeo = track(new THREE.EdgesGeometry(buildingGeo));

    const buildingMat = track(
      new THREE.MeshStandardMaterial({
        color: 0x0d0907,
        emissive: 0xffaa44,
        emissiveMap: windowTex,
        emissiveIntensity: 0.92,
        roughness: 0.34,
        metalness: 0.82,
      })
    );
    const edgeAmberMat = track(
      new THREE.LineBasicMaterial({
        color: 0xff7b1a,
        transparent: true,
        opacity: 0.82,
        blending: THREE.AdditiveBlending,
      })
    );
    const edgeCyanMat = track(
      new THREE.LineBasicMaterial({
        color: 0x00d9ff,
        transparent: true,
        opacity: 0.68,
        blending: THREE.AdditiveBlending,
      })
    );
    const spireCapGeo = track(new THREE.BoxGeometry(1.22, 0.05, 1.22));
    const spireCapAmber = track(
      new THREE.MeshBasicMaterial({
        color: 0xffa63a,
        transparent: true,
        opacity: 0.72,
        blending: THREE.AdditiveBlending,
      })
    );
    const spireCapCyan = track(
      new THREE.MeshBasicMaterial({
        color: 0x00e0ff,
        transparent: true,
        opacity: 0.65,
        blending: THREE.AdditiveBlending,
      })
    );

    const gridSize = 7;
    const spacing = 1.85;
    for (let x = -gridSize; x <= gridSize; x++) {
      for (let z = -gridSize; z <= gridSize; z++) {
        const distFromCenter = Math.sqrt(x * x + z * z);
        if (distFromCenter > gridSize) continue;
        // Leave narrow core plaza right around central beacon
        if (x === 0 && z === 0) continue;

        const h = Math.max(0.7, (gridSize - distFromCenter + 1) * (1.28 + Math.sin(x * 3.5 + z * 2.1) * 0.58));
        const mesh = new THREE.Mesh(buildingGeo, buildingMat);
        mesh.scale.set(1.18, h, 1.18);
        mesh.position.set(x * spacing, h / 2, z * spacing);
        metropolisGroup.add(mesh);

        const isCyanAccent = (Math.abs(x + z) % 3 === 0) && h > 4.2;
        const wire = new THREE.LineSegments(wireGeo, isCyanAccent ? edgeCyanMat : edgeAmberMat);
        wire.scale.copy(mesh.scale);
        wire.position.copy(mesh.position);
        metropolisGroup.add(wire);

        // Glowing neon crown cap on taller towers
        if (h > 4.0) {
          const cap = new THREE.Mesh(spireCapGeo, isCyanAccent ? spireCapCyan : spireCapAmber);
          cap.position.set(x * spacing, h + 0.08, z * spacing);
          metropolisGroup.add(cap);
        }
      }
    }

    // 5. Central Energy Pillar (Beacon of Prometheus — layered core + lattice + rising pulse rings)
    const beaconGroup = new THREE.Group();
    scene.add(beaconGroup);

    const coreBeamGeo = track(new THREE.CylinderGeometry(0.18, 0.3, 38, 16));
    const coreBeamMat = track(
      new THREE.MeshBasicMaterial({
        color: 0xffe09c,
        transparent: true,
        opacity: 0.9,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      })
    );
    const coreBeam = new THREE.Mesh(coreBeamGeo, coreBeamMat);
    coreBeam.position.y = 19;
    beaconGroup.add(coreBeam);

    const shellBeamGeo = track(new THREE.CylinderGeometry(0.55, 1.15, 34, 24, 1, true));
    const shellBeamMat = track(
      new THREE.MeshBasicMaterial({
        color: 0xff8010,
        transparent: true,
        opacity: 0.28,
        side: THREE.DoubleSide,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      })
    );
    const shellBeam = new THREE.Mesh(shellBeamGeo, shellBeamMat);
    shellBeam.position.y = 17;
    beaconGroup.add(shellBeam);

    const pillarGeo = track(new THREE.CylinderGeometry(0.75, 1.35, 32, 16, 6, true));
    const pillarMat = track(
      new THREE.MeshBasicMaterial({
        color: 0x00d9ff,
        transparent: true,
        opacity: 0.38,
        wireframe: true,
        blending: THREE.AdditiveBlending,
      })
    );
    const pillar = new THREE.Mesh(pillarGeo, pillarMat);
    pillar.position.y = 16;
    beaconGroup.add(pillar);

    // Base & apex additive glow sprites
    const baseGlowMat = track(
      new THREE.SpriteMaterial({
        map: glowTex,
        color: 0xff8818,
        transparent: true,
        opacity: 0.72,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      })
    );
    const baseGlow = new THREE.Sprite(baseGlowMat);
    baseGlow.scale.set(16, 16, 1);
    baseGlow.position.set(0, 1.2, 0);
    beaconGroup.add(baseGlow);

    const crownGlowMat = track(
      new THREE.SpriteMaterial({
        map: glowTex,
        color: 0x00ddff,
        transparent: true,
        opacity: 0.55,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      })
    );
    const crownGlow = new THREE.Sprite(crownGlowMat);
    crownGlow.scale.set(14, 14, 1);
    crownGlow.position.set(0, 32, 0);
    beaconGroup.add(crownGlow);

    // Rising vertical energy pulse rings along beacon
    const beamPulses: { mesh: THREE.Mesh; mat: THREE.MeshBasicMaterial; phase: number }[] = [];
    const beamPulseGeo = track(new THREE.TorusGeometry(1.15, 0.06, 8, 36));
    for (let i = 0; i < 3; i++) {
      const m = track(
        new THREE.MeshBasicMaterial({
          color: i % 2 === 0 ? 0xffbb44 : 0x00e5ff,
          transparent: true,
          opacity: 0.85,
          blending: THREE.AdditiveBlending,
          depthWrite: false,
        })
      );
      const ring = new THREE.Mesh(beamPulseGeo, m);
      ring.rotation.x = Math.PI / 2;
      beaconGroup.add(ring);
      beamPulses.push({ mesh: ring, mat: m, phase: i / 3 });
    }

    // 6. Central Human Architect Node: FaerAlex (prm-0) — composite multi-part core
    const humanNodeData = CREW_NODES[0];
    const humanGroup = new THREE.Group();
    humanGroup.position.set(0, 11.2, 0);
    scene.add(humanGroup);

    const hCoreGeo = track(new THREE.OctahedronGeometry(0.95, 1));
    const hCoreMat = track(
      new THREE.MeshStandardMaterial({
        color: 0xffd27a,
        emissive: 0xff941a,
        emissiveIntensity: 1.5,
        roughness: 0.18,
        metalness: 0.85,
      })
    );
    const hCore = new THREE.Mesh(hCoreGeo, hCoreMat);
    humanGroup.add(hCore);

    const hRing1Geo = track(new THREE.TorusGeometry(1.65, 0.055, 8, 48));
    const hRing1Mat = track(
      new THREE.MeshBasicMaterial({ color: 0xffaa33, transparent: true, opacity: 0.88, blending: THREE.AdditiveBlending })
    );
    const hRing1 = new THREE.Mesh(hRing1Geo, hRing1Mat);
    hRing1.rotation.x = Math.PI / 2.4;
    humanGroup.add(hRing1);

    const hRing2Geo = track(new THREE.TorusGeometry(2.15, 0.04, 8, 48));
    const hRing2Mat = track(
      new THREE.MeshBasicMaterial({ color: 0x00e0ff, transparent: true, opacity: 0.72, blending: THREE.AdditiveBlending })
    );
    const hRing2 = new THREE.Mesh(hRing2Geo, hRing2Mat);
    hRing2.rotation.y = Math.PI / 3;
    hRing2.rotation.x = Math.PI / 5;
    humanGroup.add(hRing2);

    const hSpriteMat = track(
      new THREE.SpriteMaterial({
        map: glowTex,
        color: 0xffaa33,
        transparent: true,
        opacity: 0.82,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      })
    );
    const hSprite = new THREE.Sprite(hSpriteMat);
    hSprite.scale.set(6.5, 6.5, 1);
    humanGroup.add(hSprite);

    // 7. Deep Space Stars & Nebula Particles
    const starCount = 1100;
    const starGeo = track(new THREE.BufferGeometry());
    const starPositions = new Float32Array(starCount * 3);
    const starColors = new Float32Array(starCount * 3);

    const amberCol = new THREE.Color(0xff9a33);
    const cyanCol = new THREE.Color(0x00ddff);
    const whiteCol = new THREE.Color(0xffffff);

    for (let i = 0; i < starCount; i++) {
      const theta = Math.random() * Math.PI * 2;
      const phi = Math.acos(Math.random() * 2 - 1);
      const r = 42 + Math.random() * 90;

      starPositions[i * 3] = r * Math.sin(phi) * Math.cos(theta);
      starPositions[i * 3 + 1] = r * Math.sin(phi) * Math.sin(theta) * 0.72;
      starPositions[i * 3 + 2] = r * Math.cos(phi);

      const colChoice = Math.random();
      const c = colChoice < 0.45 ? amberCol : colChoice < 0.82 ? cyanCol : whiteCol;
      starColors[i * 3] = c.r;
      starColors[i * 3 + 1] = c.g;
      starColors[i * 3 + 2] = c.b;
    }
    starGeo.setAttribute('position', new THREE.BufferAttribute(starPositions, 3));
    starGeo.setAttribute('color', new THREE.BufferAttribute(starColors, 3));
    const starMat = track(
      new THREE.PointsMaterial({
        size: 1.55,
        map: glowTex,
        vertexColors: true,
        transparent: true,
        opacity: 0.88,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      })
    );
    const stars = new THREE.Points(starGeo, starMat);
    scene.add(stars);

    // 8. Orbital Rings, Composite PRM-Crew Agent Nodes & Data-Link Beam
    const nodeMeshes: {
      mesh: THREE.Group;
      node: CrewAgentNode;
      angle: number;
      glowSprite: THREE.Sprite;
      sphereMat: THREE.MeshStandardMaterial;
    }[] = [];
    const orbitalGroup = new THREE.Group();
    scene.add(orbitalGroup);

    const sharedSphereGeo = track(new THREE.SphereGeometry(0.62, 16, 16));
    const sharedHaloGeo = track(new THREE.TorusGeometry(0.98, 0.045, 8, 28));

    CREW_NODES.forEach((node, idx) => {
      if (node.orbitRadius === 0) return;

      const nodeColor = new THREE.Color(node.color);

      const ringGeo = track(new THREE.RingGeometry(node.orbitRadius - 0.06, node.orbitRadius + 0.06, 80));
      const ringMat = track(
        new THREE.MeshBasicMaterial({
          color: nodeColor,
          side: THREE.DoubleSide,
          transparent: true,
          opacity: 0.24,
          blending: THREE.AdditiveBlending,
          depthWrite: false,
        })
      );
      const ring = new THREE.Mesh(ringGeo, ringMat);
      ring.rotation.x = Math.PI / 2;
      ring.position.y = node.height * 0.25;
      orbitalGroup.add(ring);

      const nodeGroup = new THREE.Group();
      const sphereMat = track(
        new THREE.MeshStandardMaterial({
          color: nodeColor,
          emissive: nodeColor,
          emissiveIntensity: 1.15,
          roughness: 0.18,
          metalness: 0.65,
        })
      );
      const sphere = new THREE.Mesh(sharedSphereGeo, sphereMat);
      nodeGroup.add(sphere);

      const haloMat = track(
        new THREE.MeshBasicMaterial({
          color: nodeColor,
          transparent: true,
          opacity: 0.78,
          blending: THREE.AdditiveBlending,
        })
      );
      const halo = new THREE.Mesh(sharedHaloGeo, haloMat);
      halo.rotation.x = Math.PI / 2.2;
      nodeGroup.add(halo);

      const spriteMat = track(
        new THREE.SpriteMaterial({
          map: glowTex,
          color: nodeColor,
          transparent: true,
          opacity: 0.68,
          blending: THREE.AdditiveBlending,
          depthWrite: false,
        })
      );
      const glowSprite = new THREE.Sprite(spriteMat);
      glowSprite.scale.set(3.4, 3.4, 1);
      nodeGroup.add(glowSprite);

      orbitalGroup.add(nodeGroup);
      nodeMeshes.push({
        mesh: nodeGroup,
        node,
        angle: (idx / CREW_NODES.length) * Math.PI * 2,
        glowSprite,
        sphereMat,
      });
    });

    // Dynamic selection beam linking selected orbital node to human core
    const linkPositions = new Float32Array(6);
    const linkGeo = track(new THREE.BufferGeometry());
    linkGeo.setAttribute('position', new THREE.BufferAttribute(linkPositions, 3));
    const linkMat = track(
      new THREE.LineBasicMaterial({
        color: 0x00e5ff,
        transparent: true,
        opacity: 0.85,
        blending: THREE.AdditiveBlending,
      })
    );
    const linkLine = new THREE.Line(linkGeo, linkMat);
    linkLine.frustumCulled = false;
    scene.add(linkLine);

    // 9. Interactive Orbit Controls (Mouse + Touch + Wheel)
    let isDragging = false;
    let prevMouseX = 0;
    let prevMouseY = 0;
    let camRadius = 46;
    let camTheta = 0.25;
    let camPhi = 0.92;

    const onMouseDown = (e: MouseEvent) => {
      isDragging = true;
      prevMouseX = e.clientX;
      prevMouseY = e.clientY;
    };

    const onMouseMove = (e: MouseEvent) => {
      if (!isDragging) return;
      const dx = e.clientX - prevMouseX;
      const dy = e.clientY - prevMouseY;
      camTheta -= dx * 0.005;
      camPhi = Math.max(0.18, Math.min(Math.PI / 2 - 0.08, camPhi - dy * 0.005));
      prevMouseX = e.clientX;
      prevMouseY = e.clientY;
    };

    const onMouseUp = () => {
      isDragging = false;
    };

    const onWheel = (e: WheelEvent) => {
      e.preventDefault();
      camRadius = Math.max(16, Math.min(92, camRadius + e.deltaY * 0.04));
    };

    const dom = renderer.domElement;
    dom.addEventListener('mousedown', onMouseDown);
    window.addEventListener('mousemove', onMouseMove);
    window.addEventListener('mouseup', onMouseUp);
    dom.addEventListener('wheel', onWheel, { passive: false });

    let touchStartX = 0;
    let touchStartY = 0;
    const onTouchStart = (e: TouchEvent) => {
      if (e.touches.length === 1) {
        touchStartX = e.touches[0].clientX;
        touchStartY = e.touches[0].clientY;
      }
    };
    const onTouchMove = (e: TouchEvent) => {
      if (e.touches.length === 1) {
        const dx = e.touches[0].clientX - touchStartX;
        const dy = e.touches[0].clientY - touchStartY;
        camTheta -= dx * 0.006;
        camPhi = Math.max(0.18, Math.min(Math.PI / 2 - 0.08, camPhi - dy * 0.006));
        touchStartX = e.touches[0].clientX;
        touchStartY = e.touches[0].clientY;
      }
    };
    dom.addEventListener('touchstart', onTouchStart, { passive: true });
    dom.addEventListener('touchmove', onTouchMove, { passive: true });

    // 10. Render Loop (paced with afterDraw on software WebGL so UI never stalls)
    let frameId = 0;
    let disposed = false;
    let lastTime = performance.now();
    let lastFpsSample = performance.now();
    let frameCount = 0;
    let elapsedSec = 0;

    function afterDraw(cb: () => void) {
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

    const tick = () => {
      if (disposed) return;

      const now = performance.now();
      const dt = Math.min(0.1, (now - lastTime) / 1000);
      lastTime = now;
      elapsedSec += dt;

      frameCount++;
      if (now - lastFpsSample >= 1000) {
        setFps(frameCount);
        frameCount = 0;
        lastFpsSample = now;
      }

      if (autoRotateRef.current && !isDragging) {
        camTheta += dt * 0.14;
      }

      camera.position.x = camRadius * Math.sin(camPhi) * Math.sin(camTheta);
      camera.position.y = camRadius * Math.cos(camPhi);
      camera.position.z = camRadius * Math.sin(camPhi) * Math.cos(camTheta);
      camera.lookAt(0, 6.2, 0);

      holoGridGroup.visible = gridVisibleRef.current;

      // Animate expanding holographic radar pulses on ground
      radarPulses.forEach((p) => {
        const t = (elapsedSec * 0.18 + p.phase) % 1;
        const scale = 2.5 + t * 40;
        p.mesh.scale.set(scale, scale, 1);
        p.mat.opacity = (1 - t) * 0.52;
      });

      // Animate rising vertical beacon energy pulse rings
      beamPulses.forEach((bp) => {
        const t = (elapsedSec * 0.28 + bp.phase) % 1;
        bp.mesh.position.y = t * 32;
        const s = 1.15 - t * 0.45;
        bp.mesh.scale.set(s, s, 1);
        bp.mat.opacity = Math.sin(t * Math.PI) * 0.9;
      });

      // Gentle beacon breathing glow
      const pulse = 0.85 + Math.sin(elapsedSec * 2.4) * 0.15;
      coreBeamMat.opacity = 0.72 + pulse * 0.22;
      baseGlow.scale.set(15 + pulse * 3.2, 15 + pulse * 3.2, 1);

      metropolisGroup.rotation.y += dt * 0.04;
      pillar.rotation.y -= dt * 0.25;
      stars.rotation.y += dt * 0.015;

      // Animate human architect central node
      hCore.rotation.y += dt * 0.8;
      hCore.rotation.x += dt * 0.3;
      hRing1.rotation.z += dt * 0.9;
      hRing2.rotation.z -= dt * 0.65;
      humanGroup.position.y = 11.2 + Math.sin(elapsedSec * 1.4) * 0.45;

      const activeId = selectedNodeIdRef.current;
      let linkActive = false;

      nodeMeshes.forEach((item) => {
        item.angle += item.node.orbitSpeed * (dt * 60);
        const x = Math.cos(item.angle) * item.node.orbitRadius;
        const z = Math.sin(item.angle) * item.node.orbitRadius;
        const y = 4.6 + item.node.height + Math.sin(elapsedSec * 1.8 + item.angle) * 0.45;
        item.mesh.position.set(x, y, z);
        item.mesh.rotation.y += dt * 1.1;

        const isSel = item.node.id === activeId;
        const targetScale = isSel ? 1.42 : 1.0;
        item.mesh.scale.setScalar(targetScale);
        item.sphereMat.emissiveIntensity = isSel ? 2.1 : 1.05;
        item.glowSprite.scale.setScalar(isSel ? 5.6 : 3.2);

        if (isSel) {
          linkActive = true;
          const posAttr = linkGeo.getAttribute('position') as THREE.BufferAttribute;
          posAttr.setXYZ(0, 0, humanGroup.position.y, 0);
          posAttr.setXYZ(1, x, y, z);
          posAttr.needsUpdate = true;
          linkMat.color.set(item.node.color);
        }
      });

      linkLine.visible = linkActive || activeId === humanNodeData.id ? linkActive : false;

      renderer.render(scene, camera);

      if (isSoftwareGl) {
        afterDraw(tick);
      } else {
        frameId = requestAnimationFrame(tick);
      }
    };

    if (!isSoftwareGl) {
      renderer.compile(scene, camera);
    }
    tick();

    // 11. Resize listener
    const handleResize = () => {
      if (!container) return;
      const w = container.clientWidth || window.innerWidth;
      const h = container.clientHeight || window.innerHeight;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };
    window.addEventListener('resize', handleResize);

    return () => {
      disposed = true;
      cancelAnimationFrame(frameId);
      window.clearTimeout(frameId);
      window.removeEventListener('resize', handleResize);
      dom.removeEventListener('mousedown', onMouseDown);
      window.removeEventListener('mousemove', onMouseMove);
      window.removeEventListener('mouseup', onMouseUp);
      dom.removeEventListener('wheel', onWheel);
      dom.removeEventListener('touchstart', onTouchStart);
      dom.removeEventListener('touchmove', onTouchMove);
      disposables.forEach((d) => {
        try {
          d.dispose();
        } catch {
          // ignore already disposed resources
        }
      });
      if (container.contains(dom)) container.removeChild(dom);
      renderer.dispose();
    };
  }, []);

  const displayedNodes = CREW_NODES.filter((n) => {
    if (filterMode === 'high') return n.computeLoad >= 85;
    if (filterMode === 'defense') return n.role.includes('Security') || n.role.includes('Sentinel') || n.role.includes('Audit');
    return true;
  });

  return (
    <div
      data-testid="infinity-city-3d"
      className="relative flex flex-1 flex-col overflow-hidden bg-[#050403] text-white"
      style={{ height: '100dvh' }}
    >
      {/* Dedicated WebGL Canvas Container */}
      <div ref={containerRef} className="absolute inset-0 cursor-grab active:cursor-grabbing" />

      {/* Subtle Holographic Grid & Scanline Viewport Overlay (pointer-events-none, no backdrop-filter) */}
      {holoGridVisible && (
        <>
          <div className="pointer-events-none absolute inset-0 z-[2] holo-grid-subtle opacity-65" />
          <div className="pointer-events-none absolute inset-0 z-[2] holo-scanlines opacity-60" />
          <div className="pointer-events-none absolute inset-x-0 top-0 z-[2] h-[2px] holo-sweep-line opacity-60" />
        </>
      )}

      {/* Ambient Vertical Energy Beam Vignette Framing */}
      <div className="pointer-events-none absolute inset-y-0 left-[calc(50vw-1px)] z-[1] w-[2px] opacity-25 beam-column" />

      {/* HUD Corner Brackets around viewport */}
      <span className="hud-corner left-[4px] top-[46px] z-[4] border-l-2 border-t-2" />
      <span className="hud-corner hud-corner-cyan right-[4px] top-[46px] z-[4] border-r-2 border-t-2" />
      <span className="hud-corner hud-corner-cyan bottom-[6px] left-[4px] z-[4] border-b-2 border-l-2" />
      <span className="hud-corner bottom-[6px] right-[4px] z-[4] border-b-2 border-r-2" />

      {/* Top HUD Telemetry Rail (solid translucent surface — zero backdrop-filter over WebGL) */}
      <div className="neon-rail relative z-10 flex flex-wrap items-center justify-between gap-[2px] px-2 py-1.5">
        <div className="flex items-center gap-2">
          <Globe className="h-4 w-4 text-orange-400" />
          <span className="neon-text-amber text-xs font-extrabold uppercase tracking-[0.2em] text-orange-200">
            Infinity City · 3D Workspace
          </span>
          <span className="text-[10px] text-orange-300/40">|</span>
          <span className="neon-text-cyan font-mono text-[10px] font-bold text-cyan-300">{fps} FPS</span>
        </div>

        <div className="flex flex-wrap items-center gap-[2px]">
          <button
            data-testid="toggle-orbit-btn"
            onClick={() => {
              setAutoRotate((v) => {
                soundEngine.playToggle(!v);
                return !v;
              });
            }}
            className={`flex items-center gap-1 rounded-full border px-2.5 py-1 text-[9px] font-bold uppercase tracking-wider transition ${
              autoRotate
                ? 'border-orange-400/70 bg-orange-500/25 text-orange-100 shadow-[0_0_14px_-3px_rgba(255,140,24,0.85)]'
                : 'border-white/15 bg-black/70 text-gray-400 hover:text-orange-200'
            }`}
          >
            <RefreshCw className={`h-3 w-3 ${autoRotate ? 'animate-spin' : ''}`} />
            <span>Орбита {autoRotate ? 'ON' : 'OFF'}</span>
          </button>

          <button
            data-testid="toggle-grid-btn"
            onClick={() => {
              setHoloGridVisible((v) => {
                soundEngine.playToggle(!v);
                return !v;
              });
            }}
            className={`flex items-center gap-1 rounded-full border px-2.5 py-1 text-[9px] font-bold uppercase tracking-wider transition ${
              holoGridVisible
                ? 'border-cyan-400/70 bg-cyan-500/20 text-cyan-100 shadow-[0_0_14px_-3px_rgba(0,220,255,0.8)]'
                : 'border-white/15 bg-black/70 text-gray-400 hover:text-cyan-200'
            }`}
          >
            <Grid3X3 className="h-3 w-3" />
            <span>Сетка {holoGridVisible ? 'ON' : 'OFF'}</span>
          </button>

          <button
            data-testid="toggle-3d-sfx-btn"
            onClick={() => {
              const next = soundEngine.toggle();
              setSfxEnabled(next);
            }}
            title="Звуковой отклик интерфейса"
            className={`flex items-center gap-1 rounded-full border px-2.5 py-1 text-[9px] font-bold uppercase tracking-wider transition ${
              sfxEnabled
                ? 'border-emerald-400/65 bg-emerald-500/20 text-emerald-100 shadow-[0_0_12px_-3px_rgba(16,185,129,0.75)]'
                : 'border-white/15 bg-black/70 text-gray-400 hover:text-white'
            }`}
          >
            {sfxEnabled ? <Volume2 className="h-3 w-3" /> : <VolumeX className="h-3 w-3" />}
            <span>SFX</span>
          </button>

          <div className="flex rounded-full border border-orange-500/40 bg-black/80 p-[1px]">
            {(['all', 'high', 'defense'] as const).map((m) => (
              <button
                key={m}
                onClick={() => {
                  soundEngine.playClick();
                  setFilterMode(m);
                }}
                className={`rounded-full px-2 py-0.5 text-[8px] font-extrabold uppercase tracking-wider transition ${
                  filterMode === m
                    ? 'bg-gradient-to-r from-orange-400 to-amber-500 text-black shadow-[0_0_12px_rgba(255,140,25,0.75)]'
                    : 'text-orange-200/65 hover:text-white'
                }`}
              >
                {m === 'all' ? 'Все 16' : m === 'high' ? 'Квантовые' : 'Щит'}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Collapsible Floating Node Inspection Card & Quick-Select Strip (0px edges, 2px bottom gap) */}
      <div className="pointer-events-none absolute bottom-[calc(2px+env(safe-area-inset-bottom))] left-0 z-10 flex w-[min(460px,100vw)] flex-col gap-[2px] px-[2px]">
        <div className="pointer-events-auto flex items-center justify-start">
          <button
            data-testid="toggle-3d-hud-btn"
            onClick={() => {
              soundEngine.playClick();
              setHudCollapsed((v) => !v);
            }}
            className="flex items-center gap-1 rounded-t-md border border-b-0 border-orange-500/45 bg-[#120a05]/95 px-2.5 py-0.5 text-[9px] font-bold uppercase tracking-wider text-orange-200 hover:text-white"
          >
            {hudCollapsed ? <ChevronUp className="h-3 w-3 text-cyan-300" /> : <ChevronDown className="h-3 w-3 text-orange-400" />}
            <span>{hudCollapsed ? `Инспектор: ${selectedNode.name}` : 'Скрыть панель'}</span>
          </button>
        </div>

        {!hudCollapsed && (
          <>
            <div className="neon-plate pointer-events-auto relative rounded-[var(--r-ui)] p-2.5">
              <span className="hud-corner -left-[1px] -top-[1px] h-[10px] w-[10px] border-l border-t" />
              <span className="hud-corner hud-corner-cyan -bottom-[1px] -right-[1px] h-[10px] w-[10px] border-b border-r" />

              <div className="flex items-start justify-between gap-2 border-b border-orange-500/25 pb-2">
                <div className="flex items-center gap-2">
                  <span
                    className="h-3 w-3 rounded-full"
                    style={{
                      backgroundColor: selectedNode.color,
                      boxShadow: `0 0 12px 2px ${selectedNode.color}`,
                    }}
                  />
                  <div>
                    <h3 className="text-sm font-extrabold text-orange-50">{selectedNode.name}</h3>
                    <p className="font-mono text-[10px] text-cyan-300/85">{selectedNode.model}</p>
                  </div>
                </div>
                <span className="flex items-center gap-1 rounded border border-orange-500/40 bg-orange-950/60 px-1.5 py-0.5 text-[9px] font-bold uppercase text-orange-300">
                  <Activity className="h-2.5 w-2.5" /> {selectedNode.status}
                </span>
              </div>

              <div className="grid grid-cols-2 gap-[2px] pt-2 text-[10px]">
                <div className="rounded border border-cyan-500/20 bg-black/55 p-1.5">
                  <span className="block text-[8px] uppercase tracking-wider text-cyan-400/80">Назначение</span>
                  <span className="font-medium text-orange-50">{selectedNode.role}</span>
                </div>
                <div className="rounded border border-orange-500/25 bg-black/55 p-1.5">
                  <span className="block text-[8px] uppercase tracking-wider text-orange-400/85">Нагрузка</span>
                  <div className="flex items-center gap-1">
                    <div className="flex h-1.5 flex-1 overflow-hidden rounded bg-white/10">
                      <div
                        className="bg-gradient-to-r from-orange-500 to-cyan-400 shadow-[0_0_8px_rgba(0,220,255,0.6)]"
                        style={{ flexGrow: selectedNode.computeLoad }}
                      />
                      <div style={{ flexGrow: 100 - selectedNode.computeLoad }} />
                    </div>
                    <span className="font-mono text-orange-200">{selectedNode.computeLoad}%</span>
                  </div>
                </div>
              </div>
            </div>

            {/* Horizontal Quick-Select Node Strip */}
            <div className="pointer-events-auto flex gap-[2px] overflow-x-auto rounded-[var(--r-ui)] border border-orange-500/35 bg-[#0a0604]/95 p-1 shadow-[0_0_20px_-8px_rgba(0,215,255,0.45)] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
              {displayedNodes.map((n) => (
                <button
                  key={n.id}
                  onClick={() => {
                    soundEngine.playNodeSelect(n.computeLoad);
                    setSelectedNode(n);
                    onSelectNode?.(n);
                  }}
                  onMouseEnter={() => soundEngine.playHover()}
                  className={`flex shrink-0 items-center gap-1.5 rounded-lg border px-2.5 py-1 text-[9px] font-bold uppercase transition ${
                    selectedNode.id === n.id
                      ? 'border-cyan-400/80 bg-gradient-to-r from-orange-500/25 to-cyan-500/20 text-white shadow-[0_0_12px_-3px_rgba(0,220,255,0.75)]'
                      : 'border-white/10 bg-black/50 text-orange-200/65 hover:border-orange-400/50 hover:text-white'
                  }`}
                >
                  <span
                    className="h-2 w-2 rounded-full"
                    style={{
                      backgroundColor: n.color,
                      boxShadow: selectedNode.id === n.id ? `0 0 8px ${n.color}` : 'none',
                    }}
                  />
                  <span className="truncate">{n.name}</span>
                </button>
              ))}
            </div>
          </>
        )}
      </div>

      {/* Subtle Orbit Control Hint (Top Right, below rail) */}
      <div className="pointer-events-none absolute right-[8px] top-[52px] z-10 hidden items-center gap-1.5 rounded border border-cyan-500/30 bg-[#080604]/90 px-2 py-1 text-[9px] text-cyan-200/75 sm:flex">
        <Radio className="h-2.5 w-2.5 text-cyan-400" />
        <span>Вращение: мышь / свайп · Масштаб: колесо</span>
      </div>
    </div>
  );
};

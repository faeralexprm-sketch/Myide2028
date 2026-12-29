import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { CrewAgentNode } from '../types/infinity';
import { Globe, RefreshCw, Eye, Shield, Zap, Cpu, Activity, User, Info, Crosshair } from 'lucide-react';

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

export const ThreeInfinityCity: React.FC<{ onSelectNode?: (node: CrewAgentNode) => void }> = ({ onSelectNode }) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const [selectedNode, setSelectedNode] = useState<CrewAgentNode>(CREW_NODES[0]);
  const [autoRotate, setAutoRotate] = useState(true);
  const [filterMode, setFilterMode] = useState<'all' | 'high' | 'defense'>('all');
  const [fps, setFps] = useState(60);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    // 1. Scene, Camera, Renderer
    const scene = new THREE.Scene();
    scene.fog = new THREE.FogExp2(0x050403, 0.015);

    const width = container.clientWidth || window.innerWidth;
    const height = container.clientHeight || window.innerHeight;

    const camera = new THREE.PerspectiveCamera(50, width / height, 0.1, 1000);
    camera.position.set(0, 22, 45);

    const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'default' });
    renderer.setSize(width, height);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.5));
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.2;
    container.appendChild(renderer.domElement);

    // 2. Lighting
    const ambientLight = new THREE.AmbientLight(0xffa550, 0.6);
    scene.add(ambientLight);

    const coreLight = new THREE.PointLight(0xff7700, 3, 60);
    coreLight.position.set(0, 5, 0);
    scene.add(coreLight);

    const blueRimLight = new THREE.PointLight(0x00ccff, 2, 80);
    blueRimLight.position.set(30, 20, 20);
    scene.add(blueRimLight);

    // 3. Central Infinity Metropolis Grid (Procedural cyber skyscrapers)
    const metropolisGroup = new THREE.Group();
    scene.add(metropolisGroup);

    const buildingGeo = new THREE.BoxGeometry(1, 1, 1);
    const buildingMat = new THREE.MeshStandardMaterial({
      color: 0x0a0705,
      roughness: 0.3,
      metalness: 0.85,
    });
    const edgeMat = new THREE.LineBasicMaterial({ color: 0xff6600, transparent: true, opacity: 0.65 });

    const gridSize = 7;
    const spacing = 1.8;
    for (let x = -gridSize; x <= gridSize; x++) {
      for (let z = -gridSize; z <= gridSize; z++) {
        const distFromCenter = Math.sqrt(x * x + z * z);
        if (distFromCenter > gridSize) continue;

        // Heights taper outwards, highest in center
        const h = Math.max(0.6, (gridSize - distFromCenter + 1) * (1.2 + Math.sin(x * 3.5 + z * 2.1) * 0.6));
        const mesh = new THREE.Mesh(buildingGeo, buildingMat);
        mesh.scale.set(1.2, h, 1.2);
        mesh.position.set(x * spacing, h / 2, z * spacing);
        metropolisGroup.add(mesh);

        // Neon outline
        const wireGeo = new THREE.EdgesGeometry(buildingGeo);
        const wire = new THREE.LineSegments(wireGeo, edgeMat);
        wire.scale.copy(mesh.scale);
        wire.position.copy(mesh.position);
        metropolisGroup.add(wire);
      }
    }

    // 4. Central Energy Pillar (Beacon of Prometheus)
    const pillarGeo = new THREE.CylinderGeometry(0.35, 0.7, 30, 16);
    const pillarMat = new THREE.MeshBasicMaterial({
      color: 0xffaa22,
      transparent: true,
      opacity: 0.85,
      wireframe: true,
    });
    const pillar = new THREE.Mesh(pillarGeo, pillarMat);
    pillar.position.y = 15;
    scene.add(pillar);

    // 5. Deep Space Stars & Nebula Particles
    const starCount = 900;
    const starGeo = new THREE.BufferGeometry();
    const starPositions = new Float32Array(starCount * 3);
    const starColors = new Float32Array(starCount * 3);

    const amberCol = new THREE.Color(0xff8822);
    const cyanCol = new THREE.Color(0x00ccff);
    const whiteCol = new THREE.Color(0xffffff);

    for (let i = 0; i < starCount; i++) {
      const theta = Math.random() * Math.PI * 2;
      const phi = Math.acos(Math.random() * 2 - 1);
      const r = 40 + Math.random() * 80;

      starPositions[i * 3] = r * Math.sin(phi) * Math.cos(theta);
      starPositions[i * 3 + 1] = (r * Math.sin(phi) * Math.sin(theta)) * 0.7;
      starPositions[i * 3 + 2] = r * Math.cos(phi);

      const colChoice = Math.random();
      const c = colChoice < 0.5 ? amberCol : colChoice < 0.8 ? cyanCol : whiteCol;
      starColors[i * 3] = c.r;
      starColors[i * 3 + 1] = c.g;
      starColors[i * 3 + 2] = c.b;
    }
    starGeo.setAttribute('position', new THREE.BufferAttribute(starPositions, 3));
    starGeo.setAttribute('color', new THREE.BufferAttribute(starColors, 3));
    const starMat = new THREE.PointsMaterial({ size: 1.4, vertexColors: true, transparent: true, opacity: 0.75 });
    const stars = new THREE.Points(starGeo, starMat);
    scene.add(stars);

    // 6. Orbital Rings and PRM-Crew Agent Nodes
    const nodeMeshes: { mesh: THREE.Group; node: CrewAgentNode; angle: number }[] = [];
    const orbitalGroup = new THREE.Group();
    scene.add(orbitalGroup);

    CREW_NODES.forEach((node, idx) => {
      if (node.orbitRadius === 0) return; // Center human node handled separately

      // Ring path
      const ringGeo = new THREE.RingGeometry(node.orbitRadius - 0.05, node.orbitRadius + 0.05, 64);
      const ringMat = new THREE.MeshBasicMaterial({
        color: new THREE.Color(node.color),
        side: THREE.DoubleSide,
        transparent: true,
        opacity: 0.14,
      });
      const ring = new THREE.Mesh(ringGeo, ringMat);
      ring.rotation.x = Math.PI / 2;
      orbitalGroup.add(ring);

      // Node mesh container
      const nodeGroup = new THREE.Group();
      const sphereGeo = new THREE.SphereGeometry(0.65, 16, 16);
      const sphereMat = new THREE.MeshStandardMaterial({
        color: new THREE.Color(node.color),
        emissive: new THREE.Color(node.color),
        emissiveIntensity: 0.65,
        roughness: 0.2,
      });
      const sphere = new THREE.Mesh(sphereGeo, sphereMat);
      nodeGroup.add(sphere);

      // Outer Halo
      const haloGeo = new THREE.TorusGeometry(0.95, 0.04, 8, 24);
      const haloMat = new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.6 });
      const halo = new THREE.Mesh(haloGeo, haloMat);
      halo.rotation.x = Math.PI / 2;
      nodeGroup.add(halo);

      orbitalGroup.add(nodeGroup);
      nodeMeshes.push({ mesh: nodeGroup, node, angle: (idx / CREW_NODES.length) * Math.PI * 2 });
    });

    // 7. Interactive Orbit Controls (Smooth drag without full dependencies)
    let isDragging = false;
    let prevMouseX = 0;
    let prevMouseY = 0;
    let camRadius = 45;
    let camTheta = 0;
    let camPhi = 0.55;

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
      camPhi = Math.max(0.12, Math.min(Math.PI / 2 - 0.05, camPhi + dy * 0.005));
      prevMouseX = e.clientX;
      prevMouseY = e.clientY;
    };

    const onMouseUp = () => {
      isDragging = false;
    };

    const onWheel = (e: WheelEvent) => {
      e.preventDefault();
      camRadius = Math.max(16, Math.min(90, camRadius + e.deltaY * 0.04));
    };

    const dom = renderer.domElement;
    dom.addEventListener('mousedown', onMouseDown);
    window.addEventListener('mousemove', onMouseMove);
    window.addEventListener('mouseup', onMouseUp);
    dom.addEventListener('wheel', onWheel, { passive: false });

    // Touch support for mobile devices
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
        camPhi = Math.max(0.12, Math.min(Math.PI / 2 - 0.05, camPhi + dy * 0.006));
        touchStartX = e.touches[0].clientX;
        touchStartY = e.touches[0].clientY;
      }
    };
    dom.addEventListener('touchstart', onTouchStart, { passive: true });
    dom.addEventListener('touchmove', onTouchMove, { passive: true });

    // 8. Animation Loop
    let animId: number;
    let lastTime = performance.now();
    let frameCount = 0;

    const animate = (time: number) => {
      animId = requestAnimationFrame(animate);

      // FPS tracking
      frameCount++;
      if (time - lastTime >= 1000) {
        setFps(frameCount);
        frameCount = 0;
        lastTime = time;
      }

      // Camera auto-orbit
      if (autoRotate && !isDragging) {
        camTheta += 0.0018;
      }

      camera.position.x = camRadius * Math.sin(camPhi) * Math.sin(camTheta);
      camera.position.y = camRadius * Math.cos(camPhi);
      camera.position.z = camRadius * Math.sin(camPhi) * Math.cos(camTheta);
      camera.lookAt(0, 4, 0);

      // Rotate metropolis and pillar
      metropolisGroup.rotation.y += 0.0006;
      pillar.rotation.y -= 0.003;
      stars.rotation.y += 0.0002;

      // Update orbital nodes
      nodeMeshes.forEach((item) => {
        item.angle += item.node.orbitSpeed;
        const x = Math.cos(item.angle) * item.node.orbitRadius;
        const z = Math.sin(item.angle) * item.node.orbitRadius;
        item.mesh.position.set(x, item.node.height + Math.sin(time * 0.002 + item.angle) * 0.4, z);
        item.mesh.rotation.y += 0.02;
      });

      renderer.render(scene, camera);
    };

    animId = requestAnimationFrame(animate);

    // 9. Resize observer
    const handleResize = () => {
      if (!container) return;
      const w = container.clientWidth;
      const h = container.clientHeight;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };
    window.addEventListener('resize', handleResize);

    return () => {
      cancelAnimationFrame(animId);
      window.removeEventListener('resize', handleResize);
      dom.removeEventListener('mousedown', onMouseDown);
      window.removeEventListener('mousemove', onMouseMove);
      window.removeEventListener('mouseup', onMouseUp);
      dom.removeEventListener('wheel', onWheel);
      dom.removeEventListener('touchstart', onTouchStart);
      dom.removeEventListener('touchmove', onTouchMove);
      if (container.contains(dom)) container.removeChild(dom);
      renderer.dispose();
    };
  }, [autoRotate]);

  const displayedNodes = CREW_NODES.filter((n) => {
    if (filterMode === 'high') return n.computeLoad >= 85;
    if (filterMode === 'defense') return n.role.includes('Security') || n.role.includes('Sentinel') || n.role.includes('Audit');
    return true;
  });

  return (
    <div className="relative flex flex-1 flex-col overflow-hidden bg-[#050403] text-white" style={{ height: '100dvh' }}>
      {/* 3D Canvas Container */}
      <div ref={containerRef} className="absolute inset-0 cursor-grab active:cursor-grabbing" />

      {/* Top HUD Telemetry Rail (Zero percentage margins, 2px gaps) */}
      <div className="relative z-10 flex flex-wrap items-center justify-between gap-[2px] border-b border-orange-900/35 bg-black/60 px-2 py-1.5 backdrop-blur-md">
        <div className="flex items-center gap-2">
          <Globe className="h-4 w-4 text-orange-400" />
          <span className="text-xs font-extrabold uppercase tracking-[0.2em] text-orange-300">
            Infinity City · 3D Workspace
          </span>
          <span className="text-[10px] text-orange-200/50">|</span>
          <span className="font-mono text-[10px] text-emerald-400">{fps} FPS</span>
        </div>

        <div className="flex items-center gap-[2px]">
          <button
            onClick={() => setAutoRotate((v) => !v)}
            className={`flex items-center gap-1 rounded-full border px-2.5 py-1 text-[9px] font-bold uppercase tracking-wider transition ${
              autoRotate ? 'border-orange-500/50 bg-orange-500/20 text-orange-200' : 'border-white/10 bg-white/5 text-gray-400'
            }`}
          >
            <RefreshCw className={`h-3 w-3 ${autoRotate ? 'animate-spin' : ''}`} />
            <span>Орбита {autoRotate ? 'ON' : 'OFF'}</span>
          </button>

          <div className="flex rounded-full border border-orange-900/40 bg-black/50 p-[1px]">
            {(['all', 'high', 'defense'] as const).map((m) => (
              <button
                key={m}
                onClick={() => setFilterMode(m)}
                className={`rounded-full px-2 py-0.5 text-[8px] font-extrabold uppercase tracking-wider transition ${
                  filterMode === m ? 'bg-orange-500 text-black shadow-sm' : 'text-orange-200/50 hover:text-white'
                }`}
              >
                {m === 'all' ? 'Все 16' : m === 'high' ? 'Квантовые' : 'Щит'}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Floating Node Inspection Card (Lower Left, strictly 0px edges, 2px bottom gap) */}
      <div className="pointer-events-none absolute bottom-[calc(2px+env(safe-area-inset-bottom))] left-0 z-10 flex flex-col gap-[2px] p-2 sm:max-w-md">
        <div className="pointer-events-auto rounded-[var(--r-ui)] border border-orange-500/35 bg-gradient-to-b from-[#120a05]/95 to-[#070403]/98 p-3 shadow-[0_0_36px_-10px_rgba(255,120,20,0.5)] backdrop-blur-xl">
          <div className="flex items-start justify-between gap-2 border-b border-orange-900/30 pb-2">
            <div className="flex items-center gap-2">
              <span
                className="h-3 w-3 rounded-full shadow-[0_0_8px_currentColor]"
                style={{ backgroundColor: selectedNode.color, color: selectedNode.color }}
              />
              <div>
                <h3 className="text-sm font-extrabold text-orange-50">{selectedNode.name}</h3>
                <p className="font-mono text-[10px] text-orange-300/70">{selectedNode.model}</p>
              </div>
            </div>
            <span className="flex items-center gap-1 rounded bg-orange-950/40 px-1.5 py-0.5 text-[9px] font-bold uppercase text-orange-400">
              <Activity className="h-2.5 w-2.5" /> {selectedNode.status}
            </span>
          </div>

          <div className="grid grid-cols-2 gap-[2px] pt-2 text-[10px]">
            <div className="rounded border border-white/5 bg-white/[0.02] p-1.5">
              <span className="block text-[8px] uppercase tracking-wider text-orange-700">Назначение</span>
              <span className="font-medium text-orange-100">{selectedNode.role}</span>
            </div>
            <div className="rounded border border-white/5 bg-white/[0.02] p-1.5">
              <span className="block text-[8px] uppercase tracking-wider text-orange-700">Нагрузка</span>
              <div className="flex items-center gap-1">
                <div className="flex h-1.5 flex-1 overflow-hidden rounded bg-white/10">
                  <div className="bg-orange-500" style={{ flexGrow: selectedNode.computeLoad }} />
                  <div style={{ flexGrow: 100 - selectedNode.computeLoad }} />
                </div>
                <span className="font-mono text-orange-300">{selectedNode.computeLoad}%</span>
              </div>
            </div>
          </div>
        </div>

        {/* Horizontal Quick-Select Node Strip */}
        <div className="pointer-events-auto flex gap-[2px] overflow-x-auto rounded-[var(--r-ui)] border border-orange-900/40 bg-black/80 p-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
          {displayedNodes.map((n) => (
            <button
              key={n.id}
              onClick={() => {
                setSelectedNode(n);
                onSelectNode?.(n);
              }}
              className={`flex shrink-0 items-center gap-1.5 rounded-lg border px-2.5 py-1 text-[9px] font-bold uppercase transition ${
                selectedNode.id === n.id
                  ? 'border-orange-500 bg-orange-500/20 text-orange-200'
                  : 'border-white/5 bg-white/[0.02] text-orange-200/50 hover:bg-white/10'
              }`}
            >
              <span className="h-2 w-2 rounded-full" style={{ backgroundColor: n.color }} />
              <span className="truncate">{n.name}</span>
            </button>
          ))}
        </div>
      </div>

      {/* Orbit Help Indicator (Top Right) */}
      <div className="pointer-events-none absolute right-2 top-10 z-10 hidden rounded border border-white/5 bg-black/40 px-2 py-1 text-[9px] text-orange-200/50 backdrop-blur-sm sm:block">
        Вращение: левая кнопка мыши / свайп · Масштаб: колесо мыши
      </div>
    </div>
  );
};

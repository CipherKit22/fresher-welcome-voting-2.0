import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { STLLoader } from 'three/examples/jsm/loaders/STLLoader.js';

interface WandCast3DProps {
  titleLabel: string;
  onComplete: () => void;
  durationMs?: number;
}

interface Spark {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  alpha: number;
  decay: number;
  color: string;
  glow: number;
}

const SPARK_COLORS = ['#fff9db', '#f7df8b', '#d4af37', '#ffb74d', '#f5ebd6'];

/** Cache loaded geometries so replaying Prince/Princess/King/Queen is instant */
let cachedWandTopGeo: THREE.BufferGeometry | null = null;
let cachedWandTipGeo: THREE.BufferGeometry | null = null;
let preloadPromise: Promise<void> | null = null;

export function preloadWandModels(): Promise<void> {
  if (preloadPromise) return preloadPromise;
  const loader = new STLLoader();
  const loadOne = (url: string) =>
    new Promise<THREE.BufferGeometry>((resolve, reject) => {
      loader.load(url, resolve, undefined, reject);
    });
  preloadPromise = Promise.all([
    loadOne('/models/wand-top.stl'),
    loadOne('/models/wand-tip.stl'),
  ])
    .then(([topGeo, tipGeo]) => {
      topGeo.computeVertexNormals();
      tipGeo.computeVertexNormals();
      cachedWandTopGeo = topGeo;
      cachedWandTipGeo = tipGeo;
    })
    .catch(() => {
      preloadPromise = null;
    });
  return preloadPromise;
}

/** Orient a BufferGeometry so its longest axis lies along +Y */
function normalizeWandPart(raw: THREE.BufferGeometry): {
  geo: THREE.BufferGeometry;
  length: number;
  size: THREE.Vector3;
} {
  const geo = raw.clone();
  geo.computeBoundingBox();
  const box = geo.boundingBox || new THREE.Box3();
  const size = new THREE.Vector3();
  box.getSize(size);

  if (size.z >= size.x && size.z >= size.y) {
    geo.rotateX(-Math.PI / 2);
  } else if (size.x >= size.y && size.x >= size.z) {
    geo.rotateZ(Math.PI / 2);
  }
  geo.computeBoundingBox();
  const b2 = geo.boundingBox || new THREE.Box3();
  const s2 = new THREE.Vector3();
  b2.getSize(s2);
  const center = new THREE.Vector3();
  b2.getCenter(center);
  geo.translate(-center.x, -center.y, -center.z);
  return { geo, length: s2.y, size: s2 };
}

const WandCast3D: React.FC<WandCast3DProps> = ({
  titleLabel,
  onComplete,
  durationMs = 6500,
}) => {
  const glContainerRef = useRef<HTMLDivElement | null>(null);
  const sparkCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const onCompleteRef = useRef(onComplete);
  const [phase, setPhase] = useState<'wave' | 'charge' | 'burst'>('wave');

  useEffect(() => {
    onCompleteRef.current = onComplete;
  }, [onComplete]);

  useEffect(() => {
    const glContainer = glContainerRef.current;
    const sparkCanvas = sparkCanvasRef.current;
    if (!glContainer || !sparkCanvas) return;

    let disposed = false;
    let rafId = 0;
    let burstTriggered = false;
    let doneTriggered = false;

    const width = window.innerWidth || 1280;
    const height = window.innerHeight || 720;

    // --- 2D Canvas for radiating luminous sparks (အလင်းစက်လေးတွေဖြာထွက်) ---
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    sparkCanvas.width = Math.floor(width * dpr);
    sparkCanvas.height = Math.floor(height * dpr);
    sparkCanvas.style.width = `${width}px`;
    sparkCanvas.style.height = `${height}px`;
    const ctx = sparkCanvas.getContext('2d');
    if (ctx) ctx.scale(dpr, dpr);

    const sparks: Spark[] = [];

    const spawnTrailSparks = (sx: number, sy: number, count: number, power = 1) => {
      for (let i = 0; i < count; i++) {
        const angle = Math.random() * Math.PI * 2;
        const speed = (0.3 + Math.random() * 1.4) * power;
        sparks.push({
          x: sx + (Math.random() - 0.5) * 6,
          y: sy + (Math.random() - 0.5) * 6,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed - 0.25,
          size: 1.0 + Math.random() * 2.4,
          alpha: 0.85,
          decay: 0.011 + Math.random() * 0.014,
          color: SPARK_COLORS[Math.floor(Math.random() * SPARK_COLORS.length)],
          glow: 6 + Math.random() * 8,
        });
      }
    };

    const spawnSoftBurst = (sx: number, sy: number) => {
      for (let i = 0; i < 65; i++) {
        const angle = Math.random() * Math.PI * 2;
        const speed = 1.2 + Math.random() * 4.2;
        sparks.push({
          x: sx,
          y: sy,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed,
          size: 1.1 + Math.random() * 2.6,
          alpha: 0.9,
          decay: 0.012 + Math.random() * 0.012,
          color: SPARK_COLORS[Math.floor(Math.random() * SPARK_COLORS.length)],
          glow: 6 + Math.random() * 10,
        });
      }
    };

    // --- Three.js Scene for the 3D Wand ---
    let renderer: THREE.WebGLRenderer | null = null;
    try {
      renderer = new THREE.WebGLRenderer({
        alpha: true,
        antialias: true,
        powerPreference: 'high-performance',
      });
    } catch {
      renderer = null;
    }

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(36, width / height, 0.1, 100);
    camera.position.set(0, 0, 5.2);

    const extraGeos: THREE.BufferGeometry[] = [];
    const extraMats: THREE.Material[] = [];
    const trackGeo = <T extends THREE.BufferGeometry>(g: T): T => {
      extraGeos.push(g);
      return g;
    };
    const trackMat = <T extends THREE.Material>(m: T): T => {
      extraMats.push(m);
      return m;
    };

    if (renderer) {
      renderer.setPixelRatio(dpr);
      renderer.setSize(width, height);
      renderer.outputColorSpace = THREE.SRGBColorSpace;
      renderer.toneMapping = THREE.ACESFilmicToneMapping;
      renderer.toneMappingExposure = 1.25;
      glContainer.innerHTML = '';
      glContainer.appendChild(renderer.domElement);
    }

    // Lighting
    const ambient = new THREE.AmbientLight(0xf5ebd6, 0.9);
    scene.add(ambient);

    const keyLight = new THREE.DirectionalLight(0xffe1a6, 2.5);
    keyLight.position.set(3, 4, 4);
    scene.add(keyLight);

    const rimLight = new THREE.DirectionalLight(0x7ca2dc, 1.3);
    rimLight.position.set(-3, 2, -2);
    scene.add(rimLight);

    const wandPivot = new THREE.Group();
    scene.add(wandPivot);

    const wandHolder = new THREE.Group();
    wandPivot.add(wandHolder);

    // Tip soft luminous point (no outer halo ring)
    const tipLight = new THREE.PointLight(0xffe082, 2.2, 5);
    const tipOrbMat = trackMat(
      new THREE.MeshBasicMaterial({
        color: 0xfff8dc,
        transparent: true,
        opacity: 0.9,
      })
    );
    const tipOrb = new THREE.Mesh(
      trackGeo(new THREE.SphereGeometry(0.055, 16, 16)),
      tipOrbMat
    );
    const tipAnchor = new THREE.Group();
    tipAnchor.position.set(0, 1.48, 0);
    tipAnchor.add(tipOrb);
    tipAnchor.add(tipLight);
    wandPivot.add(tipAnchor);

    // Graceful procedural fallback wand (visible immediately before STLs finish)
    const fallbackGroup = new THREE.Group();
    const woodMat = trackMat(
      new THREE.MeshStandardMaterial({
        color: 0x3b2416,
        roughness: 0.46,
        metalness: 0.22,
      })
    );
    const goldMat = trackMat(
      new THREE.MeshStandardMaterial({
        color: 0xe6c15a,
        roughness: 0.25,
        metalness: 0.88,
      })
    );
    const shaft = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(0.032, 0.085, 2.85, 28)),
      woodMat
    );
    fallbackGroup.add(shaft);
    const collar = new THREE.Mesh(
      trackGeo(new THREE.TorusGeometry(0.072, 0.018, 12, 24)),
      goldMat
    );
    collar.rotation.x = Math.PI / 2;
    collar.position.y = -0.78;
    fallbackGroup.add(collar);
    wandHolder.add(fallbackGroup);

    // Assemble the user's real 3D wand STLs once loaded
    const mountRealWand = () => {
      if (disposed || !cachedWandTopGeo || !cachedWandTipGeo) return;
      const topNorm = normalizeWandPart(cachedWandTopGeo);
      const tipNorm = normalizeWandPart(cachedWandTipGeo);
      trackGeo(topNorm.geo);
      trackGeo(tipNorm.geo);

      const totalRawLen = topNorm.length + tipNorm.length;
      const targetLen = 3.0;
      const s = targetLen / Math.max(totalRawLen, 0.001);

      const realMat = trackMat(
        new THREE.MeshStandardMaterial({
          color: 0x5c3c27,
          roughness: 0.42,
          metalness: 0.3,
        })
      );

      const realGroup = new THREE.Group();
      const topMesh = new THREE.Mesh(topNorm.geo, realMat);
      topMesh.scale.setScalar(s);
      topMesh.position.y = -targetLen / 2 + (topNorm.length * s) / 2;
      realGroup.add(topMesh);

      const tipMesh = new THREE.Mesh(tipNorm.geo, realMat);
      tipMesh.scale.setScalar(s);
      tipMesh.position.y =
        -targetLen / 2 + topNorm.length * s + (tipNorm.length * s) / 2 - 0.02;
      realGroup.add(tipMesh);

      // Subtle antique gold accent ring at the joining seam
      const seamRing = new THREE.Mesh(
        trackGeo(new THREE.TorusGeometry(0.055, 0.012, 12, 28)),
        goldMat
      );
      seamRing.rotation.x = Math.PI / 2;
      seamRing.position.y = -targetLen / 2 + topNorm.length * s;
      realGroup.add(seamRing);

      wandHolder.clear();
      wandHolder.add(realGroup);
      tipAnchor.position.set(0, targetLen / 2 + 0.04, 0);
    };

    if (cachedWandTopGeo && cachedWandTipGeo) {
      mountRealWand();
    } else {
      preloadWandModels().then(() => {
        mountRealWand();
      });
    }

    const startTime = performance.now();
    const tipWorld = new THREE.Vector3();
    const tipProjected = new THREE.Vector3();

    const handleResize = () => {
      const w = window.innerWidth || 1280;
      const h = window.innerHeight || 720;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      if (renderer) renderer.setSize(w, h);
      sparkCanvas.width = Math.floor(w * dpr);
      sparkCanvas.height = Math.floor(h * dpr);
      sparkCanvas.style.width = `${w}px`;
      sparkCanvas.style.height = `${h}px`;
      if (ctx) {
        ctx.setTransform(1, 0, 0, 1, 0, 0);
        ctx.scale(dpr, dpr);
      }
    };
    window.addEventListener('resize', handleResize);

    const animate = (now: number) => {
      if (disposed) return;
      const elapsed = now - startTime;
      const t = Math.min(1, elapsed / durationMs);

      const cw = window.innerWidth || 1280;
      const ch = window.innerHeight || 720;

      // Update phase labels
      if (t < 0.5) {
        // Phase 1: Graceful figure-8 magical wave
        const p = t / 0.5;
        wandPivot.position.x = Math.sin(p * Math.PI * 2) * 0.9;
        wandPivot.position.y = Math.sin(p * Math.PI * 4) * 0.28 - 0.12;
        wandPivot.rotation.z = -0.35 + Math.cos(p * Math.PI * 2) * 0.55;
        wandPivot.rotation.x = 0.22 + Math.sin(p * Math.PI * 2) * 0.18;
        wandPivot.rotation.y = p * Math.PI * 1.2;
        tipOrb.scale.setScalar(0.85 + Math.sin(elapsed * 0.012) * 0.15);
        tipLight.intensity = 2.0 + Math.sin(elapsed * 0.012) * 0.5;
      } else if (t < 0.74) {
        // Phase 2: Charge & dramatic flick back before casting
        setPhase((prev) => (prev === 'charge' ? prev : 'charge'));
        const p = (t - 0.5) / 0.24;
        const ease = p * p * (3 - 2 * p);
        wandPivot.position.x = THREE.MathUtils.lerp(0, -0.35, ease);
        wandPivot.position.y = THREE.MathUtils.lerp(-0.12, -0.45, ease);
        wandPivot.rotation.z = THREE.MathUtils.lerp(-0.35, -0.78, ease);
        wandPivot.rotation.x = THREE.MathUtils.lerp(0.22, 0.35, ease);
        wandPivot.rotation.y = THREE.MathUtils.lerp(Math.PI * 1.2, Math.PI * 1.85, ease);
        tipOrb.scale.setScalar(1.0 + ease * 0.45);
        tipLight.intensity = 2.5 + ease * 1.5;
      } else {
        // Phase 3: Final swish-and-flick with soft dust release
        setPhase((prev) => (prev === 'burst' ? prev : 'burst'));
        const p = (t - 0.74) / 0.26;
        const snap = 1 - Math.pow(1 - p, 3);
        wandPivot.position.x = THREE.MathUtils.lerp(-0.35, 0.15, snap);
        wandPivot.position.y = THREE.MathUtils.lerp(-0.45, 0.08, snap);
        wandPivot.rotation.z = THREE.MathUtils.lerp(-0.78, -0.18, snap);
        wandPivot.rotation.x = THREE.MathUtils.lerp(0.35, 0.05, snap);
        wandPivot.rotation.y = THREE.MathUtils.lerp(Math.PI * 1.85, Math.PI * 2.05, snap);
        tipOrb.scale.setScalar(1.45 - p * 0.35);
        tipLight.intensity = 3.5 * (1 - p * 0.6);
      }

      // Project wand tip to 2D screen coordinates for spark emission
      wandPivot.updateMatrixWorld(true);
      tipAnchor.getWorldPosition(tipWorld);
      tipProjected.copy(tipWorld).project(camera);
      const sx = (tipProjected.x * 0.5 + 0.5) * cw;
      const sy = (-tipProjected.y * 0.5 + 0.5) * ch;

      if (t < 0.74) {
        spawnTrailSparks(sx, sy, t < 0.5 ? 2 : 4, t < 0.5 ? 0.9 : 1.1);
      } else if (!burstTriggered) {
        burstTriggered = true;
        spawnSoftBurst(sx, sy);
      }

      if (renderer) {
        renderer.render(scene, camera);
      }

      // Draw glowing radiating sparks
      if (ctx) {
        ctx.clearRect(0, 0, cw, ch);
        ctx.globalCompositeOperation = 'lighter';
        for (let i = sparks.length - 1; i >= 0; i--) {
          const sp = sparks[i];
          sp.x += sp.vx;
          sp.y += sp.vy;
          sp.vx *= 0.985;
          sp.vy *= 0.985;
          sp.alpha -= sp.decay;
          if (sp.alpha <= 0) {
            sparks.splice(i, 1);
            continue;
          }
          ctx.save();
          ctx.globalAlpha = sp.alpha;
          ctx.shadowBlur = sp.glow;
          ctx.shadowColor = sp.color;
          ctx.fillStyle = sp.color;
          ctx.beginPath();
          ctx.arc(sp.x, sp.y, sp.size, 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();
        }
        ctx.globalCompositeOperation = 'source-over';
      }

      if (t >= 1 && !doneTriggered) {
        doneTriggered = true;
        onCompleteRef.current();
        return;
      }

      rafId = requestAnimationFrame(animate);
    };

    rafId = requestAnimationFrame(animate);

    return () => {
      disposed = true;
      cancelAnimationFrame(rafId);
      window.removeEventListener('resize', handleResize);
      extraGeos.forEach((g) => g.dispose());
      extraMats.forEach((m) => m.dispose());
      if (renderer) renderer.dispose();
    };
  }, [durationMs]);

  return (
    <div className="fixed inset-0 z-40 flex flex-col items-center justify-center pointer-events-none">
      {/* 3D Wand WebGL layer */}
      <div ref={glContainerRef} className="absolute inset-0" />

      {/* 2D Delicate Light Dust Overlay */}
      <canvas ref={sparkCanvasRef} className="absolute inset-0" />

      {/* Spell caption */}
      <div className="relative z-10 mt-auto mb-16 sm:mb-20 text-center px-6">
        <p
          key={phase}
          className="animate-inkReveal font-display text-sm sm:text-base uppercase tracking-[0.28em] text-[#f7e28b] drop-shadow-[0_0_16px_rgba(212,175,55,0.85)]"
        >
          {phase === 'wave'
            ? `Casting the Spell for Our ${titleLabel}...`
            : phase === 'charge'
              ? 'Lumos Maxima...'
              : `Behold Our ${titleLabel}!`}
        </p>
      </div>
    </div>
  );
};

export default WandCast3D;

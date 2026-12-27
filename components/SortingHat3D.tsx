import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { STLLoader } from 'three/examples/jsm/loaders/STLLoader.js';

interface SortingHat3DProps {
  className?: string;
  modelUrl?: string;
}

const SortingHat3D: React.FC<SortingHat3DProps> = ({
  className = '',
  modelUrl = '/models/sorting-hat.stl',
}) => {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const [status, setStatus] = useState<'loading' | 'ready' | 'error'>('loading');

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    let disposed = false;
    let rafId = 0;
    let renderer: THREE.WebGLRenderer | null = null;
    let geometry: THREE.BufferGeometry | null = null;
    let material: THREE.Material | null = null;
    const extraGeometries: THREE.BufferGeometry[] = [];
    const extraMaterials: THREE.Material[] = [];

    const trackGeo = <T extends THREE.BufferGeometry>(g: T): T => {
      extraGeometries.push(g);
      return g;
    };
    const trackMat = <T extends THREE.Material>(m: T): T => {
      extraMaterials.push(m);
      return m;
    };

    try {
      renderer = new THREE.WebGLRenderer({
        alpha: true,
        antialias: true,
        powerPreference: 'high-performance',
      });
    } catch {
      setStatus('error');
      return;
    }

    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.15;

    const width = container.clientWidth || 160;
    const height = container.clientHeight || 160;
    renderer.setSize(width, height);
    container.innerHTML = '';
    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(34, width / height, 0.1, 100);
    camera.position.set(0, 0.85, 4.35);
    camera.lookAt(0, 0.05, 0);

    // Warm Hogwarts candlelight + cool moonlight rim
    const ambient = new THREE.AmbientLight(0xf5ebd6, 0.82);
    scene.add(ambient);

    const candleLight = new THREE.DirectionalLight(0xffe0a3, 2.7);
    candleLight.position.set(2.4, 3.8, 3.4);
    scene.add(candleLight);

    const fillLight = new THREE.DirectionalLight(0xd9a75f, 1.0);
    fillLight.position.set(-2.2, 1.4, 2.6);
    scene.add(fillLight);

    const moonLight = new THREE.DirectionalLight(0x6b8ec2, 1.15);
    moonLight.position.set(-3, 2.0, -1.8);
    scene.add(moonLight);

    const warmBackGlow = new THREE.PointLight(0xd4a44d, 2.2, 9);
    warmBackGlow.position.set(0, 0.45, -1.8);
    scene.add(warmBackGlow);

    const pivot = new THREE.Group();
    pivot.position.y = -0.18;
    scene.add(pivot);

    // --- Layered Ceremonial Pedestal ---
    const pedestalGroup = new THREE.Group();
    pedestalGroup.position.y = -0.58;
    scene.add(pedestalGroup);

    const obsidianMat = trackMat(
      new THREE.MeshStandardMaterial({
        color: 0x2d3340,
        roughness: 0.48,
        metalness: 0.35,
      })
    );
    const slateMat = trackMat(
      new THREE.MeshStandardMaterial({
        color: 0x454d5c,
        roughness: 0.42,
        metalness: 0.45,
      })
    );
    const goldMat = trackMat(
      new THREE.MeshStandardMaterial({
        color: 0xf4cf58,
        emissive: 0x6b4b08,
        emissiveIntensity: 0.28,
        roughness: 0.22,
        metalness: 0.9,
      })
    );
    const crimsonMat = trackMat(
      new THREE.MeshStandardMaterial({
        color: 0x9b1b1b,
        emissive: 0x3b0505,
        emissiveIntensity: 0.25,
        roughness: 0.35,
        metalness: 0.35,
      })
    );
    const topCapMat = trackMat(
      new THREE.MeshStandardMaterial({
        color: 0x3a2f2a,
        roughness: 0.55,
        metalness: 0.25,
      })
    );

    // Wide lower flared base
    const lowerBase = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(0.95, 1.06, 0.16, 64)),
      slateMat
    );
    lowerBase.position.y = -0.22;
    pedestalGroup.add(lowerBase);

    // Recessed dark neck
    const midNeck = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(0.84, 0.89, 0.22, 64)),
      obsidianMat
    );
    midNeck.position.y = -0.05;
    pedestalGroup.add(midNeck);

    // Gleaming antique gold ring
    const goldRing = new THREE.Mesh(
      trackGeo(new THREE.TorusGeometry(0.97, 0.036, 20, 72)),
      goldMat
    );
    goldRing.rotation.x = Math.PI / 2;
    goldRing.position.y = 0.08;
    pedestalGroup.add(goldRing);

    // Thin crimson accent ring just above gold
    const crimsonRing = new THREE.Mesh(
      trackGeo(new THREE.TorusGeometry(0.945, 0.024, 16, 72)),
      crimsonMat
    );
    crimsonRing.rotation.x = Math.PI / 2;
    crimsonRing.position.y = 0.135;
    pedestalGroup.add(crimsonRing);

    // Dark brushed top disc supporting the hat brim
    const topDisc = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(0.95, 0.99, 0.11, 64)),
      topCapMat
    );
    topDisc.position.y = 0.14;
    pedestalGroup.add(topDisc);

    // --- Subtle Golden Stardust Particles ---
    const particleCount = 44;
    const particlePositions = new Float32Array(particleCount * 3);
    for (let i = 0; i < particleCount; i++) {
      const angle = (i / particleCount) * Math.PI * 2 + Math.random() * 0.6;
      const radius = 0.75 + Math.random() * 1.15;
      particlePositions[i * 3] = Math.cos(angle) * radius;
      particlePositions[i * 3 + 1] = -0.7 + Math.random() * 2.15;
      particlePositions[i * 3 + 2] = Math.sin(angle) * radius * 0.65 - 0.35;
    }
    const particleGeo = trackGeo(new THREE.BufferGeometry());
    particleGeo.setAttribute(
      'position',
      new THREE.BufferAttribute(particlePositions, 3)
    );
    const particleMat = trackMat(
      new THREE.PointsMaterial({
        color: 0xf6db82,
        size: 0.038,
        transparent: true,
        opacity: 0.75,
        depthWrite: false,
      })
    );
    const stardust = new THREE.Points(particleGeo, particleMat);
    scene.add(stardust);

    const resizeObserver = new ResizeObserver((entries) => {
      if (!renderer || disposed) return;
      for (const entry of entries) {
        const w = entry.contentRect.width;
        const h = entry.contentRect.height;
        if (w > 0 && h > 0) {
          camera.aspect = w / h;
          camera.updateProjectionMatrix();
          renderer.setSize(w, h);
        }
      }
    });
    resizeObserver.observe(container);

    const loader = new STLLoader();
    loader.load(
      modelUrl,
      (loadedGeo) => {
        if (disposed) {
          loadedGeo.dispose();
          return;
        }
        geometry = loadedGeo;
        geometry.computeVertexNormals();
        geometry.center();
        geometry.computeBoundingBox();

        const box = geometry.boundingBox;
        const size = new THREE.Vector3();
        if (box) box.getSize(size);
        const maxDim = Math.max(size.x, size.y, size.z, 0.001);
        const scale = 1.72 / maxDim;

        material = new THREE.MeshStandardMaterial({
          color: 0x4b382c,
          roughness: 0.56,
          metalness: 0.22,
        });

        const mesh = new THREE.Mesh(geometry, material);
        // 3D-print STLs typically use +Z as up; rotate -90deg on X to stand upright
        mesh.rotation.x = -Math.PI / 2;
        mesh.scale.setScalar(scale);

        // Seat the hat base flush onto the top disc of the ceremonial pedestal
        const scaledBox = new THREE.Box3().setFromObject(mesh);
        mesh.position.y += -0.22 - scaledBox.min.y;

        pivot.add(mesh);
        setStatus('ready');
      },
      undefined,
      () => {
        if (!disposed) setStatus('error');
      }
    );

    const clock = new THREE.Clock();
    const animate = () => {
      if (disposed || !renderer) return;
      const elapsed = clock.getElapsedTime();
      pivot.rotation.y = elapsed * 0.48;
      stardust.rotation.y = elapsed * 0.06;
      stardust.position.y = Math.sin(elapsed * 0.8) * 0.04;
      renderer.render(scene, camera);
      rafId = requestAnimationFrame(animate);
    };
    rafId = requestAnimationFrame(animate);

    return () => {
      disposed = true;
      cancelAnimationFrame(rafId);
      resizeObserver.disconnect();
      if (geometry) geometry.dispose();
      if (material) material.dispose();
      extraGeometries.forEach((g) => g.dispose());
      extraMaterials.forEach((m) => m.dispose());
      if (renderer) renderer.dispose();
    };
  }, [modelUrl]);

  if (status === 'error') return null;

  return (
    <div className={`relative select-none pointer-events-none ${className}`}>
      {/* Soft warm candlelight halo behind the hat */}
      <div
        aria-hidden="true"
        className="absolute inset-2 rounded-full bg-[radial-gradient(circle,rgba(222,164,88,0.28)_0%,rgba(116,0,1,0.12)_45%,transparent_72%)] blur-xl"
      />
      <div
        ref={containerRef}
        className={`relative z-10 w-full h-full transition-opacity duration-500 ${
          status === 'ready' ? 'opacity-100' : 'opacity-0'
        }`}
      />
      {status === 'loading' && (
        <div className="absolute inset-0 z-10 flex items-center justify-center">
          <div className="w-10 h-10 rounded-full border-2 border-dashed border-[#d4af37]/60 border-t-[#d4af37] animate-orbit" />
        </div>
      )}
    </div>
  );
};

export default SortingHat3D;

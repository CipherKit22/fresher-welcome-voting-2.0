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
    camera.position.set(0, 0.35, 3.6);
    camera.lookAt(0, 0, 0);

    // Warm Hogwarts candlelight + cool moonlight rim
    const ambient = new THREE.AmbientLight(0xf5ebd6, 0.75);
    scene.add(ambient);

    const candleLight = new THREE.DirectionalLight(0xffd479, 2.4);
    candleLight.position.set(2.5, 3.5, 3);
    scene.add(candleLight);

    const moonLight = new THREE.DirectionalLight(0x6b8ec2, 1.0);
    moonLight.position.set(-3, 1.5, 1.5);
    scene.add(moonLight);

    const crimsonRim = new THREE.PointLight(0xa31d1d, 2.0, 10);
    crimsonRim.position.set(0, -1.2, -2.5);
    scene.add(crimsonRim);

    const pivot = new THREE.Group();
    scene.add(pivot);

    let isDragging = false;
    let lastX = 0;
    let lastY = 0;
    let targetRotY = 0;
    let targetRotX = 0.08;

    const onPointerDown = (e: PointerEvent) => {
      isDragging = true;
      lastX = e.clientX;
      lastY = e.clientY;
    };
    const onPointerMove = (e: PointerEvent) => {
      if (!isDragging) return;
      const dx = e.clientX - lastX;
      const dy = e.clientY - lastY;
      lastX = e.clientX;
      lastY = e.clientY;
      targetRotY += dx * 0.012;
      targetRotX = Math.max(-0.45, Math.min(0.55, targetRotX + dy * 0.008));
    };
    const onPointerUp = () => {
      isDragging = false;
    };

    const domEl = renderer.domElement;
    domEl.style.touchAction = 'pan-y';
    domEl.addEventListener('pointerdown', onPointerDown);
    window.addEventListener('pointermove', onPointerMove);
    window.addEventListener('pointerup', onPointerUp);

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
        const scale = 1.9 / maxDim;

        material = new THREE.MeshStandardMaterial({
          color: 0x614026,
          roughness: 0.72,
          metalness: 0.16,
        });

        const mesh = new THREE.Mesh(geometry, material);
        // 3D-print STLs typically use +Z as up; rotate -90deg on X to stand upright
        mesh.rotation.x = -Math.PI / 2;
        mesh.scale.setScalar(scale);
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
      if (!isDragging) {
        targetRotY += 0.006;
      }
      pivot.rotation.y += (targetRotY - pivot.rotation.y) * 0.12;
      pivot.rotation.x += (targetRotX - pivot.rotation.x) * 0.12;
      pivot.position.y = Math.sin(elapsed * 1.8) * 0.045;
      renderer.render(scene, camera);
      rafId = requestAnimationFrame(animate);
    };
    rafId = requestAnimationFrame(animate);

    return () => {
      disposed = true;
      cancelAnimationFrame(rafId);
      resizeObserver.disconnect();
      domEl.removeEventListener('pointerdown', onPointerDown);
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('pointerup', onPointerUp);
      if (geometry) geometry.dispose();
      if (material) material.dispose();
      if (renderer) renderer.dispose();
    };
  }, [modelUrl]);

  if (status === 'error') return null;

  return (
    <div className={`relative select-none ${className}`}>
      <div
        ref={containerRef}
        className={`w-full h-full cursor-grab active:cursor-grabbing transition-opacity duration-500 ${
          status === 'ready' ? 'opacity-100' : 'opacity-0'
        }`}
        title="Drag to rotate the Sorting Hat"
      />
      {status === 'loading' && (
        <div className="absolute inset-0 flex items-center justify-center">
          <div className="w-10 h-10 rounded-full border-2 border-dashed border-[#d4af37]/60 border-t-[#d4af37] animate-orbit" />
        </div>
      )}
    </div>
  );
};

export default SortingHat3D;

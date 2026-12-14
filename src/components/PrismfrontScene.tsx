import React, { useEffect, useRef } from 'react';
import * as THREE from 'three';

interface PrismfrontSceneProps {
  reducedMotion?: boolean;
}

export const PrismfrontScene: React.FC<PrismfrontSceneProps> = ({ reducedMotion = false }) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const motionReduced = reducedMotion || window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        canvas,
        alpha: true,
        antialias: window.devicePixelRatio < 2,
        powerPreference: 'low-power',
      });
    } catch {
      return;
    }

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(42, 1, 0.1, 100);
    camera.position.set(0, 0, 12);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));
    renderer.setClearColor(0x000000, 0);
    renderer.outputColorSpace = THREE.SRGBColorSpace;

    scene.add(new THREE.AmbientLight(0x8ab8d8, 1.15));
    const keyLight = new THREE.DirectionalLight(0xc8f6ff, 2.2);
    keyLight.position.set(-4, 6, 8);
    scene.add(keyLight);
    const cyanLight = new THREE.PointLight(0x06b6d4, 22, 22);
    cyanLight.position.set(4, -1, 5);
    scene.add(cyanLight);
    const violetLight = new THREE.PointLight(0x8b5cf6, 18, 18);
    violetLight.position.set(-5, -3, 3);
    scene.add(violetLight);

    const coreGroup = new THREE.Group();
    scene.add(coreGroup);
    const core = new THREE.Mesh(
      new THREE.IcosahedronGeometry(1.35, 2),
      new THREE.MeshPhysicalMaterial({
        color: 0x0e7490,
        metalness: 0.48,
        roughness: 0.19,
        clearcoat: 1,
        clearcoatRoughness: 0.12,
        emissive: 0x042f42,
        emissiveIntensity: 0.85,
        flatShading: true,
      })
    );
    coreGroup.add(core);

    const innerCore = new THREE.Mesh(
      new THREE.IcosahedronGeometry(0.72, 1),
      new THREE.MeshPhysicalMaterial({
        color: 0x67e8f9,
        metalness: 0.25,
        roughness: 0.12,
        transmission: 0.18,
        transparent: true,
        opacity: 0.82,
        emissive: 0x0891b2,
        emissiveIntensity: 1.2,
      })
    );
    coreGroup.add(innerCore);

    const wire = new THREE.Mesh(
      new THREE.IcosahedronGeometry(1.52, 1),
      new THREE.MeshBasicMaterial({ color: 0xa5f3fc, wireframe: true, transparent: true, opacity: 0.19 })
    );
    coreGroup.add(wire);

    const rings: THREE.Mesh[] = [];
    [2.05, 2.42, 2.78].forEach((radius, index) => {
      const ring = new THREE.Mesh(
        new THREE.TorusGeometry(radius, index === 1 ? 0.012 : 0.019, 8, 140),
        new THREE.MeshBasicMaterial({
          color: index === 1 ? 0xa78bfa : 0x67e8f9,
          transparent: true,
          opacity: index === 1 ? 0.38 : 0.25,
        })
      );
      ring.rotation.set(0.55 + index * 0.48, 0.25 + index * 0.31, index * 0.42);
      coreGroup.add(ring);
      rings.push(ring);
    });

    const crystalGeometries = [
      new THREE.OctahedronGeometry(0.28, 0),
      new THREE.TetrahedronGeometry(0.34, 0),
      new THREE.IcosahedronGeometry(0.25, 1),
    ];
    const crystalMaterials = [
      new THREE.MeshPhysicalMaterial({ color: 0x22d3ee, metalness: 0.38, roughness: 0.16, clearcoat: 1, emissive: 0x083344, emissiveIntensity: 0.55 }),
      new THREE.MeshPhysicalMaterial({ color: 0xa78bfa, metalness: 0.32, roughness: 0.2, clearcoat: 1, emissive: 0x2e1065, emissiveIntensity: 0.48 }),
      new THREE.MeshPhysicalMaterial({ color: 0xfbbf24, metalness: 0.42, roughness: 0.18, clearcoat: 1, emissive: 0x78350f, emissiveIntensity: 0.4 }),
    ];
    const crystals: { mesh: THREE.Mesh; speed: number; phase: number; radius: number }[] = [];
    const count = window.innerWidth < 640 ? 12 : 24;
    for (let i = 0; i < count; i++) {
      const mesh = new THREE.Mesh(
        crystalGeometries[i % crystalGeometries.length],
        crystalMaterials[i % crystalMaterials.length]
      );
      const angle = (i / count) * Math.PI * 2;
      const radius = 3.2 + (i % 4) * 0.72;
      mesh.position.set(Math.cos(angle) * radius, Math.sin(angle) * radius * 0.58, -1.4 - (i % 5) * 0.5);
      const scale = 0.65 + (i % 4) * 0.22;
      mesh.scale.setScalar(scale);
      scene.add(mesh);
      crystals.push({ mesh, speed: 0.12 + (i % 5) * 0.035, phase: angle, radius });
    }

    const starPositions = new Float32Array(900 * 3);
    for (let i = 0; i < 900; i++) {
      starPositions[i * 3] = (Math.random() - 0.5) * 22;
      starPositions[i * 3 + 1] = (Math.random() - 0.5) * 14;
      starPositions[i * 3 + 2] = -3 - Math.random() * 15;
    }
    const starGeometry = new THREE.BufferGeometry();
    starGeometry.setAttribute('position', new THREE.BufferAttribute(starPositions, 3));
    const stars = new THREE.Points(
      starGeometry,
      new THREE.PointsMaterial({ color: 0xcffafe, size: 0.018, transparent: true, opacity: 0.58, sizeAttenuation: true })
    );
    scene.add(stars);

    let width = 0;
    let height = 0;
    const resize = () => {
      width = Math.max(1, canvas.clientWidth);
      height = Math.max(1, canvas.clientHeight);
      renderer.setSize(width, height, false);
      camera.aspect = width / height;
      camera.position.x = width < 640 ? 0.7 : 2.0;
      camera.updateProjectionMatrix();
      coreGroup.position.x = width < 640 ? 1.2 : 2.2;
      coreGroup.position.y = width < 640 ? 0.5 : 0.1;
    };
    resize();
    window.addEventListener('resize', resize);

    let frameId = 0;
    const render = (time: number) => {
      const t = time * 0.00022;
      core.rotation.x = t * 0.7;
      core.rotation.y = t;
      innerCore.rotation.x = -t * 1.5;
      innerCore.rotation.y = t * 1.2;
      wire.rotation.set(t * 0.4, -t * 0.65, t * 0.25);
      rings.forEach((ring, index) => {
        ring.rotation.z += (index % 2 === 0 ? 1 : -1) * 0.0008;
        ring.rotation.x += 0.00025 * (index + 1);
      });
      crystals.forEach(({ mesh, speed, phase, radius }, index) => {
        const angle = phase + t * speed;
        mesh.position.x = coreGroup.position.x + Math.cos(angle) * radius;
        mesh.position.y = coreGroup.position.y + Math.sin(angle * 1.3) * radius * 0.55;
        mesh.rotation.x += 0.0015 + index * 0.00003;
        mesh.rotation.y += 0.0019 + index * 0.00002;
      });
      stars.rotation.y = t * 0.08;
      renderer.render(scene, camera);
      if (!motionReduced) frameId = window.requestAnimationFrame(render);
    };

    if (motionReduced) render(0);
    else frameId = window.requestAnimationFrame(render);

    return () => {
      window.cancelAnimationFrame(frameId);
      window.removeEventListener('resize', resize);
      crystalGeometries.forEach((geometry) => geometry.dispose());
      crystalMaterials.forEach((material) => material.dispose());
      core.geometry.dispose();
      (core.material as THREE.Material).dispose();
      innerCore.geometry.dispose();
      (innerCore.material as THREE.Material).dispose();
      wire.geometry.dispose();
      (wire.material as THREE.Material).dispose();
      rings.forEach((ring) => {
        ring.geometry.dispose();
        (ring.material as THREE.Material).dispose();
      });
      starGeometry.dispose();
      (stars.material as THREE.Material).dispose();
      renderer.dispose();
    };
  }, [reducedMotion]);

  return <canvas ref={canvasRef} className="prismfront-scene" aria-hidden="true" />;
};

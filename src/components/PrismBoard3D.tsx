import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { CandyColor, CandySkinId, Grid } from '../types/game';
import { CandyPiece } from './CandyPiece';

interface PrismBoard3DProps {
  grid: Grid;
  skin: CandySkinId;
  selected: { r: number; c: number } | null;
  hinted: { r: number; c: number }[];
  poppingKeys: Set<string>;
  swapAnim?: { r1: number; c1: number; r2: number; c2: number; phase: 'prep' | 'swapping' | 'shaking' | 'returning' } | null;
  reducedMotion?: boolean;
  totalMatchedByColor?: Partial<Record<CandyColor, number>>;
}

const PALETTE: Record<CandyColor, { main: number; light: number; dark: number }> = {
  red: { main: 0xf43f5e, light: 0xffd1dc, dark: 0x7f1235 },
  blue: { main: 0x28b8ff, light: 0xc8f2ff, dark: 0x075985 },
  green: { main: 0x20d6a0, light: 0xb9ffe9, dark: 0x065f46 },
  yellow: { main: 0xffc94a, light: 0xfff4bd, dark: 0x9a5b08 },
  purple: { main: 0xb58aff, light: 0xf0ddff, dark: 0x5521a8 },
  orange: { main: 0xff914d, light: 0xffdfc2, dark: 0x9a3412 },
  star: { main: 0xffe16b, light: 0xffffff, dark: 0x9a6700 },
};

const BOARD = 8;
const STEP = 1.035;

function crystalGeometry(color: CandyColor): THREE.BufferGeometry {
  // Each family has a distinct silhouette, but every piece reads as a cut gemstone.
  switch (color) {
    case 'red': return new THREE.OctahedronGeometry(0.43, 0);
    case 'blue': return new THREE.IcosahedronGeometry(0.44, 0);
    case 'green': return new THREE.DodecahedronGeometry(0.43, 0);
    case 'yellow': return new THREE.OctahedronGeometry(0.45, 1);
    case 'purple': return new THREE.TetrahedronGeometry(0.49, 0);
    case 'orange': return new THREE.BoxGeometry(0.68, 0.68, 0.62, 1, 1, 1);
    case 'star': return new THREE.OctahedronGeometry(0.47, 1);
  }
}

function addCrystalSetting(group: THREE.Group, color: CandyColor, rank: number, special: string) {
  const tones = PALETTE[color];
  const metal = new THREE.MeshStandardMaterial({ color: 0x9bb5c7, metalness: 0.92, roughness: 0.22 });
  const darkMetal = new THREE.MeshStandardMaterial({ color: 0x263d53, metalness: 0.82, roughness: 0.3 });
  const glow = new THREE.MeshBasicMaterial({ color: tones.light, transparent: true, opacity: 0.72 });

  // A restrained precision-cut collar replaces the old helmet, face and toy uniform.
  const collar = new THREE.Mesh(new THREE.TorusGeometry(0.285, 0.018, 6, 28), rank > 0 ? metal : darkMetal);
  collar.position.z = -0.12;
  collar.rotation.x = 0.12;
  group.add(collar);

  if (rank > 0) {
    const pips = Math.min(4, rank);
    for (let i = 0; i < pips; i++) {
      const pip = new THREE.Mesh(new THREE.OctahedronGeometry(0.035, 0), metal);
      const angle = (i / pips) * Math.PI * 2;
      pip.position.set(Math.cos(angle) * 0.30, Math.sin(angle) * 0.30, 0.12);
      group.add(pip);
    }
  }

  if (special === 'striped_h' || special === 'striped_v') {
    const stripe = new THREE.Mesh(
      new THREE.BoxGeometry(special === 'striped_h' ? 0.82 : 0.12, special === 'striped_v' ? 0.82 : 0.12, 0.055),
      new THREE.MeshPhysicalMaterial({ color: 0xffffff, metalness: 0.48, roughness: 0.12, clearcoat: 1, emissive: tones.light, emissiveIntensity: 0.35 })
    );
    stripe.position.z = 0.31;
    group.add(stripe);
  } else if (special === 'wrapped') {
    const band = new THREE.Mesh(new THREE.TorusGeometry(0.37, 0.045, 8, 36), new THREE.MeshPhysicalMaterial({ color: 0xffe6a6, metalness: 0.82, roughness: 0.16, clearcoat: 1 }));
    band.position.z = 0.02;
    group.add(band);
    const secondBand = band.clone();
    secondBand.rotation.x = Math.PI / 2;
    group.add(secondBand);
  } else if (special === 'color_bomb') {
    const core = new THREE.Mesh(new THREE.IcosahedronGeometry(0.20, 1), new THREE.MeshPhysicalMaterial({ color: 0x101827, metalness: 0.82, roughness: 0.08, clearcoat: 1, emissive: 0x6d28d9, emissiveIntensity: 1.15 }));
    core.position.z = 0.37;
    group.add(core);
    [0xf43f5e, 0x28b8ff, 0x20d6a0, 0xffc94a, 0xb58aff, 0xff914d].forEach((hex, i) => {
      const bead = new THREE.Mesh(new THREE.SphereGeometry(0.045, 10, 8), new THREE.MeshBasicMaterial({ color: hex }));
      const angle = (i / 6) * Math.PI * 2;
      bead.position.set(Math.cos(angle) * 0.34, Math.sin(angle) * 0.34, 0.31);
      group.add(bead);
    });
  } else if (color === 'star') {
    const halo = new THREE.Mesh(new THREE.TorusGeometry(0.22, 0.018, 6, 32), glow);
    halo.position.z = 0.20;
    group.add(halo);
  }
}

export const PrismBoard3D: React.FC<PrismBoard3DProps> = ({
  grid, skin, selected, hinted, poppingKeys, swapAnim = null, reducedMotion = false, totalMatchedByColor = {},
}) => {
  const [webglFailed, setWebglFailed] = useState(false);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const positionCache = useRef<Map<string, THREE.Vector3>>(new Map());

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const motionReduced = reducedMotion || window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: true, powerPreference: 'high-performance' });
    } catch {
      setWebglFailed(true);
      return;
    }
    setWebglFailed(false);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));
    renderer.setClearColor(0x000000, 0);
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.18;
    renderer.shadowMap.enabled = false;

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(34, 1, 0.1, 100);
    camera.position.set(0, 0.12, 15.2);
    camera.lookAt(0, 0, 0);
    scene.add(new THREE.HemisphereLight(0xd9f6ff, 0x101827, 2.0));
    const key = new THREE.DirectionalLight(0xffffff, 3.1);
    key.position.set(-4, 6, 8);
    scene.add(key);
    const rim = new THREE.DirectionalLight(0x55dfff, 2.2);
    rim.position.set(5, -2, 4);
    scene.add(rim);
    const violet = new THREE.PointLight(0x8b5cf6, 12, 14);
    violet.position.set(3, -3, 4);
    scene.add(violet);
    const gold = new THREE.PointLight(0xffd27a, 7, 13);
    gold.position.set(-2, 5, 3);
    scene.add(gold);

    const stage = new THREE.Group();
    stage.rotation.x = -0.045;
    scene.add(stage);
    const backingMat = new THREE.MeshPhysicalMaterial({ color: 0x091727, metalness: 0.78, roughness: 0.3, clearcoat: 0.7 });
    const backing = new THREE.Mesh(new THREE.BoxGeometry(8.75, 8.75, 0.58), backingMat);
    backing.position.z = -0.54;
    stage.add(backing);

    const frameMat = new THREE.MeshStandardMaterial({ color: 0x3ac8ed, metalness: 0.9, roughness: 0.2, emissive: 0x075985, emissiveIntensity: 0.55 });
    const frame = new THREE.Mesh(new THREE.BoxGeometry(8.82, 8.82, 0.12), frameMat);
    frame.position.z = -0.32;
    const frameInner = new THREE.Mesh(new THREE.BoxGeometry(8.65, 8.65, 0.10), new THREE.MeshStandardMaterial({ color: 0x13283c, metalness: 0.85, roughness: 0.28 }));
    frameInner.position.z = -0.28;
    stage.add(frame, frameInner);

    const tileGeometry = new THREE.BoxGeometry(0.99, 0.99, 0.12);
    const tileMaterials = [
      new THREE.MeshStandardMaterial({ color: 0x142b43, metalness: 0.42, roughness: 0.34, emissive: 0x071a2b, emissiveIntensity: 0.22 }),
      new THREE.MeshStandardMaterial({ color: 0x1c3854, metalness: 0.42, roughness: 0.34, emissive: 0x0b2037, emissiveIntensity: 0.2 }),
    ];
    for (let r = 0; r < BOARD; r++) for (let c = 0; c < BOARD; c++) {
      const tile = new THREE.Mesh(tileGeometry, tileMaterials[(r + c) % 2]);
      tile.position.set((c - 3.5) * STEP, (3.5 - r) * STEP, -0.17);
      stage.add(tile);
    }

    const geometries = new Map<CandyColor, THREE.BufferGeometry>();
    (Object.keys(PALETTE) as CandyColor[]).forEach(color => geometries.set(color, crystalGeometry(color)));
    const materials = new Map<CandyColor, THREE.MeshPhysicalMaterial>();
    (Object.entries(PALETTE) as [CandyColor, typeof PALETTE[CandyColor]][]).forEach(([color, tones]) => {
      materials.set(color, new THREE.MeshPhysicalMaterial({
        color: tones.main, metalness: 0.22, roughness: 0.13, clearcoat: 1, clearcoatRoughness: 0.055,
        iridescence: 0.5, iridescenceIOR: 1.32, emissive: tones.dark, emissiveIntensity: 0.16,
        flatShading: true,
      }));
    });

    const actors: { group: THREE.Group; target: THREE.Vector3; phase: number; popping: boolean }[] = [];
    const nextPositions = new Map<string, THREE.Vector3>();
    grid.forEach((row, r) => row.forEach((piece, c) => {
      if (!piece) return;
      const target = new THREE.Vector3((c - 3.5) * STEP, (3.5 - r) * STEP, 0.18);
      if (swapAnim?.phase === 'swapping') {
        if (r === swapAnim.r1 && c === swapAnim.c1) target.set((swapAnim.c2 - 3.5) * STEP, (3.5 - swapAnim.r2) * STEP, 0.18);
        else if (r === swapAnim.r2 && c === swapAnim.c2) target.set((swapAnim.c1 - 3.5) * STEP, (3.5 - swapAnim.r1) * STEP, 0.18);
      }
      nextPositions.set(piece.id, target.clone());
      const group = new THREE.Group();
      const previous = positionCache.current.get(piece.id);
      group.position.copy(previous || new THREE.Vector3(target.x, 6.1, target.z));
      group.scale.setScalar(0.94);

      if (piece.obstacle !== 'none') {
        const obstacleMat = piece.obstacle === 'frost'
          ? new THREE.MeshPhysicalMaterial({ color: 0xb8efff, metalness: 0.08, roughness: 0.10, transmission: 0.42, transparent: true, opacity: 0.88, clearcoat: 1 })
          : piece.obstacle === 'boss_core'
            ? new THREE.MeshPhysicalMaterial({ color: 0x8b5cf6, metalness: 0.72, roughness: 0.12, emissive: 0x7c3aed, emissiveIntensity: 0.95, clearcoat: 1 })
            : new THREE.MeshStandardMaterial({ color: 0x66788b, metalness: 0.78, roughness: 0.32 });
        const obstacle = new THREE.Mesh(piece.obstacle === 'boss_core' ? new THREE.IcosahedronGeometry(0.46, 1) : new THREE.BoxGeometry(0.82, 0.82, 0.56, 1, 1, 1), obstacleMat);
        group.add(obstacle);
        if (piece.obstacle === 'boss_core') {
          const ring = new THREE.Mesh(new THREE.TorusGeometry(0.58, 0.025, 8, 40), new THREE.MeshBasicMaterial({ color: 0xfbbf24 }));
          ring.rotation.x = 0.35;
          group.add(ring);
        } else {
          const crack = new THREE.Mesh(new THREE.TorusGeometry(0.28, 0.018, 6, 18), new THREE.MeshBasicMaterial({ color: piece.obstacle === 'frost' ? 0xffffff : 0x1e293b }));
          crack.position.z = 0.32;
          group.add(crack);
        }
      } else {
        const body = new THREE.Mesh(geometries.get(piece.color)!, materials.get(piece.color)!);
        body.castShadow = false;
        body.rotation.set(0.12, (r * 0.31 + c * 0.17) % 0.8, 0.08);
        group.add(body);
        const rank = Math.floor((totalMatchedByColor[piece.color] || 0) / 1000);
        addCrystalSetting(group, piece.color, rank, piece.special);
      }

      const isSelected = selected?.r === r && selected?.c === c;
      const isHinted = hinted.some(coord => coord.r === r && coord.c === c);
      if (isSelected || isHinted) {
        const ring = new THREE.Mesh(
          new THREE.TorusGeometry(isSelected ? 0.56 : 0.51, isSelected ? 0.035 : 0.022, 8, 36),
          new THREE.MeshBasicMaterial({ color: isSelected ? 0xffffff : 0x67e8f9, transparent: true, opacity: isSelected ? 0.95 : 0.78 })
        );
        ring.position.z = 0.30;
        group.add(ring);
      }

      const isPopping = poppingKeys.has(r + ',' + c);
      if (isPopping) group.scale.setScalar(1.18);
      stage.add(group);
      actors.push({ group, target, phase: (r * 8 + c) * 0.37, popping: isPopping });
    }));
    positionCache.current = nextPositions;

    const resize = () => {
      const width = Math.max(1, canvas.clientWidth);
      const height = Math.max(1, canvas.clientHeight);
      renderer.setSize(width, height, false);
      camera.aspect = width / height;
      camera.position.z = width < 480 ? 15.8 : 15.0;
      camera.updateProjectionMatrix();
    };
    resize();
    const observer = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(resize) : null;
    observer?.observe(canvas);
    window.addEventListener('resize', resize);

    let frame = 0;
    const render = (time: number) => {
      const t = time * 0.001;
      actors.forEach(({ group, target, phase, popping }) => {
        group.position.lerp(target, motionReduced ? 1 : 0.17);
        if (!motionReduced) {
          group.position.y += Math.sin(t * 1.15 + phase) * 0.002;
          group.rotation.y = Math.sin(t * 0.55 + phase) * 0.025;
          if (popping) group.scale.lerp(new THREE.Vector3(0.7, 0.7, 0.7), 0.10);
        }
      });
      renderer.render(scene, camera);
      if (!motionReduced) frame = window.requestAnimationFrame(render);
    };
    if (motionReduced) render(0);
    else frame = window.requestAnimationFrame(render);

    return () => {
      window.cancelAnimationFrame(frame);
      observer?.disconnect();
      window.removeEventListener('resize', resize);
      renderer.dispose();
      const shared = new Set<THREE.Material>([...tileMaterials, ...materials.values(), frameMat, backingMat]);
      stage.traverse(object => {
        if (object instanceof THREE.Mesh) {
          if (!Array.from(geometries.values()).includes(object.geometry) && object.geometry !== tileGeometry) object.geometry.dispose();
          if (Array.isArray(object.material)) object.material.forEach(m => { if (!shared.has(m)) m.dispose(); });
          else if (!shared.has(object.material)) object.material.dispose();
        }
      });
      tileGeometry.dispose();
      tileMaterials.forEach(m => m.dispose());
      geometries.forEach(g => g.dispose());
      materials.forEach(m => m.dispose());
      frameMat.dispose();
      frameInner.material.dispose();
      backingMat.dispose();
      scene.clear();
    };
  }, [grid, skin, selected, hinted, poppingKeys, swapAnim, reducedMotion, totalMatchedByColor]);

  return (
    <>
      <canvas ref={canvasRef} className="prism-board-3d" aria-label="Three-dimensional crystal game board" />
      {webglFailed && (
        <div className="prism-board-fallback" aria-label="Crystal board compatibility renderer">
          <div className="prism-board-fallback-grid">
            {grid.map((row, r) => row.map((piece, c) => (
              <div key={piece?.id || r + '-' + c} className="w-full h-full pointer-events-none">
                {piece && <CandyPiece piece={piece} skin={skin} selected={selected?.r === r && selected?.c === c} hinted={hinted.some(coord => coord.r === r && coord.c === c)} popping={poppingKeys.has(r + ',' + c)} totalMatched={totalMatchedByColor[piece.color] || 0} />}
              </div>
            )))}
          </div>
          <div className="prism-board-fallback-badge">2D COMPATIBILITY MODE · WEBGL UNAVAILABLE</div>
        </div>
      )}
    </>
  );
};

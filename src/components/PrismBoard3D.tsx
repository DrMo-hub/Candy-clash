import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { CandyColor, CandySkinId, getCandyMilitaryRank, Grid } from '../types/game';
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
  red: { main: 0xf43f5e, light: 0xffb3c1, dark: 0x881337 },
  blue: { main: 0x22a7f0, light: 0xb6e6ff, dark: 0x075985 },
  green: { main: 0x19c78a, light: 0xa7f3d0, dark: 0x065f46 },
  yellow: { main: 0xffc247, light: 0xfff0a8, dark: 0x92400e },
  purple: { main: 0xa78bfa, light: 0xe9d5ff, dark: 0x5b21b6 },
  orange: { main: 0xfb873f, light: 0xffd0a8, dark: 0x9a3412 },
  star: { main: 0xffdf55, light: 0xffffff, dark: 0xa16207 },
};

const BOARD = 8;
const STEP = 1.08;

function makeStarGeometry() {
  const shape = new THREE.Shape();
  for (let i = 0; i < 10; i++) {
    const radius = i % 2 === 0 ? 0.46 : 0.22;
    const angle = Math.PI / 2 + (i * Math.PI) / 5;
    const x = Math.cos(angle) * radius;
    const y = Math.sin(angle) * radius;
    if (i === 0) shape.moveTo(x, y);
    else shape.lineTo(x, y);
  }
  shape.closePath();
  return new THREE.ExtrudeGeometry(shape, { depth: 0.22, bevelEnabled: true, bevelSegments: 3, steps: 1, bevelSize: 0.07, bevelThickness: 0.07 });
}

function createCandyGeometry(color: CandyColor): THREE.BufferGeometry {
  switch (color) {
    case 'red': return new THREE.SphereGeometry(0.43, 32, 24);
    case 'blue': return new THREE.OctahedronGeometry(0.48, 1);
    case 'green': return new THREE.DodecahedronGeometry(0.46, 1);
    case 'yellow': return new THREE.TetrahedronGeometry(0.52, 1);
    case 'purple': return new THREE.CapsuleGeometry(0.29, 0.34, 8, 24);
    case 'orange': return new THREE.BoxGeometry(0.72, 0.72, 0.56, 3, 3, 3);
    case 'star': return makeStarGeometry();
  }
}

function makeFace(group: THREE.Group, color: CandyColor) {
  const eyeWhite = new THREE.MeshPhysicalMaterial({ color: 0xffffff, roughness: 0.18, clearcoat: 1 });
  const pupil = new THREE.MeshPhysicalMaterial({ color: 0x101827, roughness: 0.16 });
  const eyeGeometry = new THREE.SphereGeometry(0.075, 14, 12);
  const pupilGeometry = new THREE.SphereGeometry(0.034, 12, 10);
  [-0.135, 0.135].forEach((x) => {
    const eye = new THREE.Mesh(eyeGeometry, eyeWhite);
    eye.position.set(x, 0.055, 0.39);
    eye.scale.set(1, 1.12, 0.48);
    group.add(eye);
    const dot = new THREE.Mesh(pupilGeometry, pupil);
    dot.position.set(x + 0.012, 0.045, 0.435);
    group.add(dot);
  });
  const smileCurve = new THREE.QuadraticBezierCurve3(
    new THREE.Vector3(-0.095, -0.105, 0.405),
    new THREE.Vector3(0, -0.19, 0.435),
    new THREE.Vector3(0.095, -0.105, 0.405)
  );
  const smile = new THREE.Mesh(
    new THREE.TubeGeometry(smileCurve, 12, 0.018, 6, false),
    new THREE.MeshBasicMaterial({ color: 0x3b1726 })
  );
  group.add(smile);

  const shine = new THREE.Mesh(
    new THREE.SphereGeometry(0.105, 16, 12),
    new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.48 })
  );
  shine.position.set(-0.17, 0.22, 0.32);
  shine.scale.set(0.8, 0.42, 0.2);
  group.add(shine);

  if (color === 'star') {
    const crown = new THREE.Mesh(
      new THREE.TorusGeometry(0.18, 0.025, 8, 24),
      new THREE.MeshStandardMaterial({ color: 0xfff0a6, metalness: 0.85, roughness: 0.2, emissive: 0x8a5b09, emissiveIntensity: 0.4 })
    );
    crown.position.set(0, 0.4, 0.12);
    crown.rotation.x = Math.PI / 2.8;
    group.add(crown);
  }
}

function addUniform(group: THREE.Group, rank: number, helmetMaterial: THREE.Material, vestMaterial: THREE.Material, trimMaterial: THREE.Material) {
  const helmet = new THREE.Mesh(new THREE.SphereGeometry(0.3, 18, 12, 0, Math.PI * 2, 0, Math.PI / 2), helmetMaterial);
  helmet.position.set(0, 0.32, 0.13);
  helmet.scale.set(1.08, 0.72, 0.9);
  helmet.castShadow = true;
  group.add(helmet);

  const brim = new THREE.Mesh(new THREE.CylinderGeometry(0.34, 0.34, 0.075, 24), vestMaterial);
  brim.rotation.x = Math.PI / 2;
  brim.position.set(0, 0.27, 0.18);
  group.add(brim);

  const vest = new THREE.Mesh(new THREE.BoxGeometry(0.48, 0.22, 0.14), vestMaterial);
  vest.position.set(0, -0.31, 0.32);
  vest.castShadow = true;
  group.add(vest);

  [-1, 1].forEach((side) => {
    const strap = new THREE.Mesh(new THREE.BoxGeometry(0.065, 0.3, 0.07), trimMaterial);
    strap.position.set(side * 0.21, -0.13, 0.31);
    strap.rotation.z = side * -0.14;
    group.add(strap);
    const pouch = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.105, 0.09), vestMaterial);
    pouch.position.set(side * 0.16, -0.31, 0.42);
    group.add(pouch);
  });

  const badge = new THREE.Mesh(new THREE.BoxGeometry(0.13, 0.09, 0.035), trimMaterial);
  badge.position.set(0, -0.3, 0.42);
  group.add(badge);

  const insigniaCount = rank <= 8 ? Math.min(4, rank) : rank <= 14 ? Math.min(3, rank - 8) : Math.min(4, rank - 14);
  for (let i = 0; i < insigniaCount; i++) {
    if (rank <= 8) {
      const x = (i - (insigniaCount - 1) / 2) * 0.095;
      const left = new THREE.Mesh(new THREE.BoxGeometry(0.075, 0.018, 0.022), trimMaterial);
      left.position.set(x - 0.018, -0.31, 0.45);
      left.rotation.z = 0.62;
      const right = new THREE.Mesh(new THREE.BoxGeometry(0.075, 0.018, 0.022), trimMaterial);
      right.position.set(x + 0.018, -0.31, 0.45);
      right.rotation.z = -0.62;
      group.add(left, right);
    } else if (rank <= 14) {
      const bar = new THREE.Mesh(new THREE.BoxGeometry(0.035, 0.11, 0.026), trimMaterial);
      bar.position.set((i - (insigniaCount - 1) / 2) * 0.075, -0.31, 0.45);
      group.add(bar);
    } else {
      const star = new THREE.Mesh(new THREE.OctahedronGeometry(0.045, 0), trimMaterial);
      star.position.set((i - (insigniaCount - 1) / 2) * 0.095, -0.31, 0.45);
      group.add(star);
    }
  }
}

function addSpecial(group: THREE.Group, special: string) {
  if (special === 'striped_h' || special === 'striped_v') {
    const stripe = new THREE.Mesh(
      new THREE.BoxGeometry(special === 'striped_h' ? 0.88 : 0.16, special === 'striped_v' ? 0.88 : 0.16, 0.09),
      new THREE.MeshPhysicalMaterial({ color: 0xffffff, metalness: 0.25, roughness: 0.14, clearcoat: 1, emissive: 0xffffff, emissiveIntensity: 0.12 })
    );
    stripe.position.z = 0.25;
    group.add(stripe);
  } else if (special === 'wrapped') {
    const band = new THREE.Mesh(
      new THREE.TorusGeometry(0.37, 0.055, 10, 36),
      new THREE.MeshPhysicalMaterial({ color: 0xffe08a, metalness: 0.72, roughness: 0.2, clearcoat: 1 })
    );
    band.position.z = 0.06;
    group.add(band);
  } else if (special === 'color_bomb') {
    const core = new THREE.Mesh(
      new THREE.SphereGeometry(0.22, 24, 18),
      new THREE.MeshPhysicalMaterial({ color: 0x111827, metalness: 0.78, roughness: 0.12, clearcoat: 1, emissive: 0x312e81, emissiveIntensity: 0.8 })
    );
    core.position.z = 0.4;
    group.add(core);
    const orbitColors = [0xf43f5e, 0x22a7f0, 0x19c78a, 0xffc247, 0xa78bfa, 0xfb873f];
    orbitColors.forEach((hex, i) => {
      const angle = (i / orbitColors.length) * Math.PI * 2;
      const bead = new THREE.Mesh(new THREE.SphereGeometry(0.07, 12, 10), new THREE.MeshBasicMaterial({ color: hex }));
      bead.position.set(Math.cos(angle) * 0.39, Math.sin(angle) * 0.39, 0.34);
      group.add(bead);
    });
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

    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.65));
    renderer.setClearColor(0x000000, 0);
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.22;
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(34, 1, 0.1, 100);
    camera.position.set(0, 0.25, 14.5);
    camera.lookAt(0, 0, 0);

    scene.add(new THREE.HemisphereLight(0xd9f6ff, 0x15152e, 2.1));
    const key = new THREE.DirectionalLight(0xffffff, 3.4);
    key.position.set(-4, 7, 9);
    key.castShadow = true;
    scene.add(key);
    const cyan = new THREE.PointLight(0x27d9ff, 22, 18);
    cyan.position.set(-4, 1, 5);
    scene.add(cyan);
    const violet = new THREE.PointLight(0xa855f7, 18, 16);
    violet.position.set(4, -4, 4);
    scene.add(violet);
    const gold = new THREE.PointLight(0xffc766, 8, 13);
    gold.position.set(0, 5, 2);
    scene.add(gold);

    const stage = new THREE.Group();
    scene.add(stage);
    const backing = new THREE.Mesh(
      new THREE.BoxGeometry(9.35, 9.35, 0.44),
      new THREE.MeshPhysicalMaterial({ color: 0x081426, metalness: 0.78, roughness: 0.27, clearcoat: 0.8 })
    );
    backing.position.z = -0.48;
    backing.receiveShadow = true;
    stage.add(backing);

    const frameMaterial = new THREE.MeshStandardMaterial({ color: 0x43d9f5, metalness: 0.82, roughness: 0.2, emissive: 0x075985, emissiveIntensity: 0.72 });
    const frameBars = [
      { x: 0, y: 4.61, w: 9.42, h: 0.055 }, { x: 0, y: -4.61, w: 9.42, h: 0.055 },
      { x: -4.61, y: 0, w: 0.055, h: 9.42 }, { x: 4.61, y: 0, w: 0.055, h: 9.42 },
    ];
    frameBars.forEach(({ x, y, w, h }) => {
      const bar = new THREE.Mesh(new THREE.BoxGeometry(w, h, 0.1), frameMaterial);
      bar.position.set(x, y, -0.12);
      stage.add(bar);
    });

    const tileGeometry = new THREE.PlaneGeometry(1.01, 1.01);
    const tileMaterials = [
      new THREE.MeshStandardMaterial({ color: 0x122640, metalness: 0.38, roughness: 0.4, emissive: 0x071a30, emissiveIntensity: 0.4 }),
      new THREE.MeshStandardMaterial({ color: 0x1a3150, metalness: 0.38, roughness: 0.4, emissive: 0x0b1e37, emissiveIntensity: 0.38 }),
    ];
    for (let r = 0; r < BOARD; r++) for (let c = 0; c < BOARD; c++) {
      const tile = new THREE.Mesh(tileGeometry, tileMaterials[(r + c) % 2]);
      tile.position.set((c - 3.5) * STEP, (3.5 - r) * STEP, -0.18);
      stage.add(tile);
    }

    const geometryByColor = new Map<CandyColor, THREE.BufferGeometry>();
    (Object.keys(PALETTE) as CandyColor[]).forEach((color) => geometryByColor.set(color, createCandyGeometry(color)));
    const materials = new Map<CandyColor, THREE.MeshPhysicalMaterial>();
    const helmetMaterial = new THREE.MeshStandardMaterial({ color: 0x66734a, metalness: 0.56, roughness: 0.34 });
    const vestMaterial = new THREE.MeshStandardMaterial({ color: 0x263b2d, metalness: 0.38, roughness: 0.48 });
    const trimMaterial = new THREE.MeshStandardMaterial({ color: 0xd5b76b, metalness: 0.88, roughness: 0.2, emissive: 0x6b4b16, emissiveIntensity: 0.18 });
    (Object.entries(PALETTE) as [CandyColor, typeof PALETTE[CandyColor]][]).forEach(([color, tones]) => {
      materials.set(color, new THREE.MeshPhysicalMaterial({
        color: tones.main, metalness: color === 'star' ? 0.42 : 0.12, roughness: 0.16, clearcoat: 1,
        clearcoatRoughness: 0.08, iridescence: 0.28, iridescenceIOR: 1.32,
        emissive: tones.dark, emissiveIntensity: 0.2,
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
      group.position.copy(previous || new THREE.Vector3(target.x, 6.2, target.z));
      group.scale.setScalar(0.96);

      if (piece.obstacle !== 'none') {
        const obstacleMaterial = piece.obstacle === 'frost'
          ? new THREE.MeshPhysicalMaterial({ color: 0xb8efff, metalness: 0.08, roughness: 0.12, transmission: 0.32, transparent: true, opacity: 0.88, clearcoat: 1 })
          : piece.obstacle === 'boss_core'
            ? new THREE.MeshPhysicalMaterial({ color: 0x7c3aed, metalness: 0.66, roughness: 0.16, emissive: 0x7f1d1d, emissiveIntensity: 0.85, clearcoat: 1 })
            : new THREE.MeshStandardMaterial({ color: 0x65758b, metalness: 0.72, roughness: 0.38 });
        const obstacle = new THREE.Mesh(
          piece.obstacle === 'boss_core' ? new THREE.IcosahedronGeometry(0.48, 1) : new THREE.BoxGeometry(0.82, 0.82, 0.56, 2, 2, 2),
          obstacleMaterial
        );
        obstacle.castShadow = true;
        group.add(obstacle);
        if (piece.obstacle === 'boss_core') {
          const ring = new THREE.Mesh(new THREE.TorusGeometry(0.58, 0.035, 10, 48), new THREE.MeshBasicMaterial({ color: 0xfbbf24 }));
          ring.rotation.x = 0.3;
          group.add(ring);
        } else {
          const crack = new THREE.Mesh(new THREE.TorusGeometry(0.28, 0.018, 6, 18), new THREE.MeshBasicMaterial({ color: piece.obstacle === 'frost' ? 0xffffff : 0x1e293b }));
          crack.position.z = 0.32;
          group.add(crack);
        }
      } else {
        const body = new THREE.Mesh(geometryByColor.get(piece.color)!, materials.get(piece.color)!);
        body.castShadow = true;
        body.receiveShadow = true;
        group.add(body);
        makeFace(group, piece.color);
        addUniform(group, Math.floor((totalMatchedByColor[piece.color] || 0) / 1000), helmetMaterial, vestMaterial, trimMaterial);
        addSpecial(group, piece.special);

        const rank = Math.floor((totalMatchedByColor[piece.color] || 0) / 1000);
        if (rank > 0) {
          const insignia = new THREE.Mesh(
            new THREE.BoxGeometry(0.18, 0.055, 0.045),
            new THREE.MeshStandardMaterial({ color: rank >= 10 ? 0xffd76a : 0xe5e7eb, metalness: 0.88, roughness: 0.18, emissive: 0x8a5b12, emissiveIntensity: 0.28 })
          );
          insignia.position.set(0, 0.39, 0.36);
          group.add(insignia);
        }
      }

      const isSelected = selected?.r === r && selected?.c === c;
      const isHinted = hinted.some((coord) => coord.r === r && coord.c === c);
      if (isSelected || isHinted) {
        const ring = new THREE.Mesh(
          new THREE.TorusGeometry(isSelected ? 0.57 : 0.52, isSelected ? 0.035 : 0.022, 8, 36),
          new THREE.MeshBasicMaterial({ color: isSelected ? 0xffffff : 0x67e8f9, transparent: true, opacity: isSelected ? 0.95 : 0.72 })
        );
        ring.position.z = 0.28;
        group.add(ring);
      }

      const cellKey = r + ',' + c;
      const isPopping = poppingKeys.has(cellKey);
      if (isPopping) group.scale.setScalar(1.22);
      stage.add(group);
      actors.push({ group, target, phase: (r * 8 + c) * 0.37, popping: isPopping });
    }));
    positionCache.current = nextPositions;

    const resize = () => {
      const width = Math.max(1, canvas.clientWidth);
      const height = Math.max(1, canvas.clientHeight);
      renderer.setSize(width, height, false);
      camera.aspect = width / height;
      camera.position.z = width < 480 ? 17.5 : 16.2;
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
        group.position.lerp(target, motionReduced ? 1 : 0.18);
        if (!motionReduced) {
          group.position.y += Math.sin(t * 1.45 + phase) * 0.0026;
          group.rotation.y = Math.sin(t * 0.7 + phase) * 0.035;
          group.rotation.x = Math.cos(t * 0.55 + phase) * 0.025;
          if (popping) group.scale.lerp(new THREE.Vector3(0.72, 0.72, 0.72), 0.12);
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
      const sharedMaterials = new Set<THREE.Material>([...tileMaterials, ...materials.values(), helmetMaterial, vestMaterial, trimMaterial, frameMaterial]);
      stage.traverse((object) => {
        if (object instanceof THREE.Mesh) {
          if (object.geometry !== tileGeometry && !Array.from(geometryByColor.values()).includes(object.geometry)) object.geometry.dispose();
          if (Array.isArray(object.material)) object.material.forEach((material) => { if (!sharedMaterials.has(material)) material.dispose(); });
          else if (!sharedMaterials.has(object.material)) object.material.dispose();
        }
      });
      tileGeometry.dispose();
      tileMaterials.forEach((material) => material.dispose());
      geometryByColor.forEach((geometry) => geometry.dispose());
      materials.forEach((material) => material.dispose());
      helmetMaterial.dispose();
      vestMaterial.dispose();
      trimMaterial.dispose();
      frameMaterial.dispose();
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
                {piece && (
                  <CandyPiece
                    piece={piece}
                    skin={skin}
                    selected={selected?.r === r && selected?.c === c}
                    hinted={hinted.some((coord) => coord.r === r && coord.c === c)}
                    popping={poppingKeys.has(r + ',' + c)}
                    militaryRank={getCandyMilitaryRank(totalMatchedByColor?.[piece.color] || 0)}
                  />
                )}
              </div>
            )))}
          </div>
          <span className="prism-board-fallback-badge">2D COMPATIBILITY MODE · WEBGL UNAVAILABLE</span>
        </div>
      )}
    </>
  );
};

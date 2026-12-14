import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  Flame,
  Clock,
  Crosshair,
  Lightbulb,
  Pause,
  Shield,
  Shuffle,
  Sparkles,
  Swords,
  Users,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { getPowerUpById, getStackCount } from '../data/powerups';
import { getOverclockModifiers, OVERCLOCKS } from '../data/overclocks';
import {
  CandyColor,
  CandySkinId,
  FieldConsumableId,
  Grid,
  RunState,
} from '../types/game';
import {
  canSwapPieces,
  cloneGrid,
  Coord,
  ensurePlayableBoard,
  findAllValidSwaps,
  findMatchGroups,
  GRID_SIZE,
  resolveCascadeWave,
  triggerRealityBreaker,
} from '../utils/matchEngine';
import { soundEngine } from '../utils/sound';
import { evaluateSynergyModifiers } from '../utils/synergyEngine';
import { PrismBoard3D } from './PrismBoard3D';
import { ObjectiveIcon } from './ObjectiveIcon';

interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  radius: number;
  color: string;
  alpha: number;
  life: number;
  maxLife: number;
}

interface FloatingText {
  id: number;
  r: number;
  c: number;
  text: string;
  color: string;
}

interface GameBoardProps {
  run: RunState;
  skin: CandySkinId;
  muted: boolean;
  reducedMotion: boolean;
  onToggleMute: () => void;
  onPauseMenu: () => void;
  onMoveResolved: (payload: {
    nextGrid: Grid;
    scoreDelta: number;
    xpDelta: number;
    moveDelta: number;
    clearedByColor: Record<CandyColor, number>;
    specialsCreated: number;
    obstaclesBroken: number;
    bossHits: number;
    highestCombo: number;
    disruptorOutgoing: number;
    realityBreakerUsed?: boolean;
    consumableUsed?: FieldConsumableId;
  }) => void;
}

const COLOR_HEX: Record<CandyColor, string> = {
  red: '#F43F5E',
  blue: '#0EA5E9',
  green: '#10B981',
  yellow: '#F59E0B',
  purple: '#A855F7',
  orange: '#F97316',
  star: '#FACC15',
};

export const GameBoard: React.FC<GameBoardProps> = ({
  run,
  skin,
  muted,
  reducedMotion,
  onToggleMute,
  onPauseMenu,
  onMoveResolved,
}) => {
  const [displayGrid, setDisplayGrid] = useState<Grid>(run.grid);
  const [selected, setSelected] = useState<Coord | null>(null);
  const [isAnimating, setIsAnimating] = useState(false);
  const [poppingKeys, setPoppingKeys] = useState<Set<string>>(new Set());
  const [fallingOffsets, setFallingOffsets] = useState<Record<string, number>>({});
  const [hintCoords, setHintCoords] = useState<Coord[]>([]);
  const [comboBanner, setComboBanner] = useState<string | null>(null);
  const [comboDepthDisplay, setComboDepthDisplay] = useState(0);
  const [specialComboCinematic, setSpecialComboCinematic] = useState(false);
  const [legendaryOverlay, setLegendaryOverlay] = useState<string | null>(null);
  const [shakeBoard, setShakeBoard] = useState(false);
  const [floatingTexts, setFloatingTexts] = useState<FloatingText[]>([]);
  const [movesUsedThisRound, setMovesUsedThisRound] = useState(0);
  const [swapAnim, setSwapAnim] = useState<{
    r1: number;
    c1: number;
    r2: number;
    c2: number;
    phase: 'prep' | 'swapping' | 'shaking' | 'returning';
  } | null>(null);

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const particlesRef = useRef<Particle[]>([]);
  const pointerStartRef = useRef<{ r: number; c: number; x: number; y: number } | null>(null);
  const floatIdRef = useRef(0);
  const animTimerRef = useRef<number | null>(null);

  // Sync display grid when round changes or external obstacle/reshuffle arrives
  useEffect(() => {
    if (!isAnimating) {
      setDisplayGrid(run.grid);
    }
  }, [run.grid, isAnimating]);

  useEffect(() => {
    setMovesUsedThisRound(0);
    setSelected(null);
    setHintCoords([]);
  }, [run.currentRound]);

  // 60 FPS Canvas Particle Loop
  useEffect(() => {
    let rafId = 0;
    const renderParticles = () => {
      const canvas = canvasRef.current;
      if (canvas) {
        const ctx = canvas.getContext('2d');
        if (ctx) {
          ctx.clearRect(0, 0, canvas.width, canvas.height);
          const nextParticles: Particle[] = [];
          for (const p of particlesRef.current) {
            p.x += p.vx;
            p.y += p.vy;
            p.vy += 0.14;
            p.life += 1;
            p.alpha = Math.max(0, 1 - p.life / p.maxLife);
            if (p.life < p.maxLife) {
              nextParticles.push(p);
              ctx.save();
              ctx.globalAlpha = p.alpha;
              ctx.fillStyle = p.color;
              ctx.beginPath();
              ctx.arc(p.x, p.y, p.radius, 0, Math.PI * 2);
              ctx.fill();
              ctx.restore();
            }
          }
          particlesRef.current = nextParticles;
        }
      }
      rafId = requestAnimationFrame(renderParticles);
    };
    rafId = requestAnimationFrame(renderParticles);
    return () => cancelAnimationFrame(rafId);
  }, []);

  const spawnParticlesAt = useCallback(
    (coords: Coord[], gridSnap: Grid, cascadeDepth = 1) => {
      if (reducedMotion) return;
      const canvas = canvasRef.current;
      if (!canvas) return;
      const cellW = canvas.width / GRID_SIZE;
      const cellH = canvas.height / GRID_SIZE;

      for (const { r, c } of coords) {
        const piece = gridSnap[r]?.[c];
        const col = piece ? COLOR_HEX[piece.color] : '#FBBF24';
        const cx = (c + 0.5) * cellW;
        const cy = (r + 0.5) * cellH;
        const particleCount = Math.min(16, 5 + cascadeDepth * 2);
        for (let i = 0; i < particleCount; i++) {
          const angle = Math.random() * Math.PI * 2;
          const speed = (1.4 + Math.random() * 3.8) * (1 + Math.min(0.65, (cascadeDepth - 1) * 0.12));
          particlesRef.current.push({
            x: cx,
            y: cy,
            vx: Math.cos(angle) * speed,
            vy: Math.sin(angle) * speed - 1.2,
            radius: 2.2 + Math.random() * 2.8,
            color: i % 3 === 0 ? '#FFFFFF' : col,
            alpha: 1,
            life: 0,
            maxLife: 24 + Math.random() * 14,
          });
        }
      }
    },
    [reducedMotion]
  );

  const pushFloatingText = useCallback((r: number, c: number, text: string, color = '#FDE047') => {
    const id = ++floatIdRef.current;
    setFloatingTexts((prev) => [...prev.slice(-6), { id, r, c, text, color }]);
    setTimeout(() => {
      setFloatingTexts((prev) => prev.filter((f) => f.id !== id));
    }, 950);
  }, []);

  const executeSwap = useCallback(
    async (r1: number, c1: number, r2: number, c2: number) => {
      if (isAnimating || run.status !== 'playing' || run.movesLeft <= 0) return;
      if (Math.abs(r1 - r2) + Math.abs(c1 - c2) !== 1) return;

      const originalPiece1 = displayGrid[r1]?.[c1] ?? null;
      const originalPiece2 = displayGrid[r2]?.[c2] ?? null;
      if (!canSwapPieces(originalPiece1, originalPiece2)) {
        soundEngine.playInvalidSwap();
        setSelected(null);
        return;
      }

      const sleep = (ms: number) =>
        new Promise<void>((res) => {
          animTimerRef.current = window.setTimeout(res, ms);
        });

      const nextFrame = () =>
        new Promise<void>((res) => {
          requestAnimationFrame(() => requestAnimationFrame(() => res()));
        });

      // Lock input & start smooth initial swap animation WITHOUT checking for matches first
      pointerStartRef.current = null;
      setIsAnimating(true);
      setSelected(null);
      setHintCoords([]);
      soundEngine.playSwap();

      const originalGridSnapshot = cloneGrid(displayGrid);
      setSwapAnim({ r1, c1, r2, c2, phase: 'prep' });
      await nextFrame();
      setSwapAnim({ r1, c1, r2, c2, phase: 'swapping' });
      await sleep(reducedMotion ? 110 : 240);

      // Build swapped board state and check the entire board for matches AFTER swap completes
      let workingGrid = cloneGrid(originalGridSnapshot);
      const temp = workingGrid[r1][c1];
      workingGrid[r1][c1] = workingGrid[r2][c2];
      workingGrid[r2][c2] = temp;

      const p1 = workingGrid[r1][c1];
      const p2 = workingGrid[r2][c2];
      const isSpecialSwap =
        (p1 && p2 && (p1.special === 'color_bomb' || p2.special === 'color_bomb')) ||
        (p1 && p2 && p1.special !== 'none' && p2.special !== 'none');
      const isEnhancedTilePair = Boolean(
        p1 && p2 && p1.special !== 'none' && p2.special !== 'none'
      );
      if (isEnhancedTilePair && !reducedMotion) {
        setSpecialComboCinematic(true);
        window.setTimeout(() => setSpecialComboCinematic(false), 1900);
      }

      const matchedGroups = findMatchGroups(workingGrid);

      if (!isSpecialSwap && matchedGroups.length === 0) {
        // NO MATCH: playful synchronized shake/wobble -> smooth return -> NO move consumed
        soundEngine.playInvalidSwap();
        if (workingGrid[r1][c1]) workingGrid[r1][c1]!.expression = 'shocked';
        if (workingGrid[r2][c2]) workingGrid[r2][c2]!.expression = 'shocked';
        setDisplayGrid(workingGrid);
        setSwapAnim({ r1, c1, r2, c2, phase: 'shaking' });
        await sleep(reducedMotion ? 110 : 280);

        setSwapAnim({ r1, c1, r2, c2, phase: 'returning' });
        await sleep(reducedMotion ? 90 : 175);

        setDisplayGrid(originalGridSnapshot);
        setSwapAnim(null);
        setIsAnimating(false);
        return;
      }

      // MATCH FOUND: commit swapped positions, consume 1 move, and execute cascades
      setSwapAnim(null);
      if (workingGrid[r1][c1]) workingGrid[r1][c1]!.expression = 'happy';
      if (workingGrid[r2][c2]) workingGrid[r2][c2]!.expression = 'happy';
      setDisplayGrid(workingGrid);

      const nextMovesUsed = movesUsedThisRound + 1;
      setMovesUsedThisRound(nextMovesUsed);

      let totalScore = 0;
      let totalXp = 0;
      let moveRefundedAny = false;
      let specialsCreated = 0;
      let obstaclesBroken = 0;
      let bossHits = 0;
      let maxCombo = 0;
      let disruptorOutgoing = 0;
      const totalColors: Record<CandyColor, number> = {
        red: 0,
        blue: 0,
        green: 0,
        yellow: 0,
        purple: 0,
        orange: 0,
        star: 0,
      };

      await sleep(reducedMotion ? 70 : isEnhancedTilePair ? 420 : 180);

      let depth = 1;
      while (true) {
        const delta = resolveCascadeWave(
          workingGrid,
          depth,
          run.powerUps,
          run.roundConfig,
          nextMovesUsed,
          depth === 1 && isSpecialSwap ? { r1, c1, r2, c2 } : undefined
        );
        if (!delta) break;

        maxCombo = Math.max(maxCombo, depth);

        // Shock neighbors around exploding candies
        const popSet = new Set(delta.clearedCoords.map((co) => `${co.r},${co.c}`));
        const shockedGrid = cloneGrid(workingGrid);
        for (const co of delta.clearedCoords) {
          const piece = shockedGrid[co.r]?.[co.c];
          if (piece) piece.expression = 'celebrate';
          const dirs = [[-1, 0], [1, 0], [0, -1], [0, 1]];
          for (const [dr, dc] of dirs) {
            const nr = co.r + dr;
            const nc = co.c + dc;
            if (nr >= 0 && nr < GRID_SIZE && nc >= 0 && nc < GRID_SIZE && !popSet.has(`${nr},${nc}`)) {
              const nb = shockedGrid[nr][nc];
              if (nb) nb.expression = 'shocked';
            }
          }
        }
        setDisplayGrid(shockedGrid);
        setPoppingKeys(popSet);

        // Sound + Particles + Floating Score
        if (delta.specialBlastsTriggered > 0) {
          soundEngine.playSpecialBlast();
          if (!reducedMotion) {
            setShakeBoard(true);
            setTimeout(() => setShakeBoard(false), 320);
          }
        } else {
          soundEngine.playMatch(depth, delta.clearedCoords.length);
        }
        if (!reducedMotion && depth >= 3) {
          setShakeBoard(true);
          setTimeout(() => setShakeBoard(false), 320);
        }

        if (delta.obstaclesBrokenCount > 0 || delta.bossHitsCount > 0) {
          soundEngine.playObstacleHit();
        }

        spawnParticlesAt(delta.clearedCoords, workingGrid, depth);

        if (delta.clearedCoords.length > 0) {
          const mid = delta.clearedCoords[Math.floor(delta.clearedCoords.length / 2)];
          pushFloatingText(mid.r, mid.c, `+${delta.scoreEarned.toLocaleString()}`);
        }

        if (delta.legendaryTriggered) {
          soundEngine.playLegendaryActivation();
          setLegendaryOverlay(delta.legendaryTriggered);
          setTimeout(() => setLegendaryOverlay(null), 1500);
        }

        setComboDepthDisplay(depth);
        const comboCommentaries = [
          'NICE MATCH!',
          'THE HEAT IS RISING!',
          'ON FIRE! KEEP IT GOING!',
          'UNSTOPPABLE CASCADE!',
          'ABSOLUTE MELTDOWN!',
          'LEGENDARY CHAIN REACTION!',
          'THE BOARD IS BLAZING!',
          'YOU ARE A COMBO MACHINE!',
        ];
        setComboBanner(delta.calloutText || comboCommentaries[Math.min(depth - 1, comboCommentaries.length - 1)]);


        totalScore += delta.scoreEarned;
        totalXp += delta.xpEarned;
        if (delta.moveRefunded) moveRefundedAny = true;
        specialsCreated += delta.specialsCreatedCount;
        obstaclesBroken += delta.obstaclesBrokenCount;
        bossHits += delta.bossHitsCount;
        disruptorOutgoing += delta.disruptorOutgoing;

        (Object.keys(delta.clearedByColor) as CandyColor[]).forEach((col) => {
          totalColors[col] += delta.clearedByColor[col];
        });

        await sleep(reducedMotion ? 120 : isEnhancedTilePair ? 650 : 360);
        setPoppingKeys(new Set());

        // Track each surviving candy by ID so pieces visibly fall from their
        // previous row instead of teleporting to the gravity result.
        const previousRows = new Map<string, number>();
        workingGrid.forEach((row, rowIndex) => row.forEach((piece) => {
          if (piece) previousRows.set(piece.id, rowIndex);
        }));
        const nextFallingOffsets: Record<string, number> = {};
        delta.nextGrid.forEach((row, rowIndex) => row.forEach((piece) => {
          if (!piece || piece.isNew) return;
          const previousRow = previousRows.get(piece.id);
          if (previousRow !== undefined && rowIndex > previousRow) {
            nextFallingOffsets[piece.id] = rowIndex - previousRow;
          }
        }));
        setFallingOffsets(reducedMotion ? {} : nextFallingOffsets);
        workingGrid = delta.nextGrid;
        setDisplayGrid(workingGrid);
        window.setTimeout(() => setFallingOffsets({}), reducedMotion ? 0 : 620);
        await sleep(reducedMotion ? 90 : isEnhancedTilePair ? 620 : 420);

        depth++;
        if (depth > 18) break;
      }

      const checked = ensurePlayableBoard(workingGrid);
      if (checked.reshuffled) {
        setComboBanner('BOARD RESHUFFLED!');
      }
      workingGrid = checked.grid;
      setDisplayGrid(workingGrid);

      setTimeout(() => {
        setComboBanner(null);
        setComboDepthDisplay(0);
      }, 1500);
      setIsAnimating(false);

      onMoveResolved({
        nextGrid: workingGrid,
        scoreDelta: totalScore,
        xpDelta: totalXp,
        moveDelta: moveRefundedAny ? 0 : -1,
        clearedByColor: totalColors,
        specialsCreated,
        obstaclesBroken,
        bossHits,
        highestCombo: maxCombo,
        disruptorOutgoing,
      });
    },
    [
      isAnimating,
      run.status,
      run.movesLeft,
      run.powerUps,
      run.roundConfig,
      displayGrid,
      movesUsedThisRound,
      reducedMotion,
      spawnParticlesAt,
      pushFloatingText,
      onMoveResolved,
    ]
  );

  useEffect(() => {
    return () => {
      if (animTimerRef.current) clearTimeout(animTimerRef.current);
    };
  }, []);

  const handleCellPointerDown = (r: number, c: number, e: React.PointerEvent) => {
    if (isAnimating || run.status !== 'playing') return;
    pointerStartRef.current = { r, c, x: e.clientX, y: e.clientY };
  };

  const handleCellPointerMove = (e: React.PointerEvent) => {
    const start = pointerStartRef.current;
    if (!start || isAnimating || run.status !== 'playing') return;
    const dx = e.clientX - start.x;
    const dy = e.clientY - start.y;
    const threshold = 22;
    if (Math.abs(dx) < threshold && Math.abs(dy) < threshold) return;

    pointerStartRef.current = null;
    let nr = start.r;
    let nc = start.c;
    if (Math.abs(dx) > Math.abs(dy)) {
      nc += dx > 0 ? 1 : -1;
    } else {
      nr += dy > 0 ? 1 : -1;
    }
    if (nr >= 0 && nr < GRID_SIZE && nc >= 0 && nc < GRID_SIZE) {
      executeSwap(start.r, start.c, nr, nc);
    }
  };

  const handleCellClick = (r: number, c: number) => {
    if (isAnimating || run.status !== 'playing') return;
    if (!selected) {
      soundEngine.playClick();
      setSelected({ r, c });
      return;
    }
    if (selected.r === r && selected.c === c) {
      setSelected(null);
      return;
    }
    const dist = Math.abs(selected.r - r) + Math.abs(selected.c - c);
    if (dist === 1) {
      executeSwap(selected.r, selected.c, r, c);
    } else {
      soundEngine.playClick();
      setSelected({ r, c });
    }
  };

  const handleShowHint = () => {
    const swaps = findAllValidSwaps(displayGrid);
    if (swaps.length > 0) {
      const pick = swaps[0];
      soundEngine.playClick();
      setHintCoords([pick.from, pick.to]);
      setTimeout(() => setHintCoords([]), 1600);
    }
  };

  const hasRealityBreaker =
    getStackCount(run.powerUps, 'reality_breaker') > 0 && !run.realityBreakerUsedThisRound;

  const handleActivateRealityBreaker = () => {
    if (!hasRealityBreaker || isAnimating) return;
    soundEngine.playLegendaryActivation();
    const reshaped = triggerRealityBreaker(displayGrid);
    setDisplayGrid(reshaped);
    setLegendaryOverlay('Reality Breaker');
    setTimeout(() => setLegendaryOverlay(null), 1500);
    onMoveResolved({
      nextGrid: reshaped,
      scoreDelta: 0,
      xpDelta: 0,
      moveDelta: 0,
      clearedByColor: { red: 0, blue: 0, green: 0, yellow: 0, purple: 0, orange: 0, star: 0 },
      specialsCreated: 0,
      obstaclesBroken: 0,
      bossHits: 0,
      highestCombo: 0,
      disruptorOutgoing: 0,
      realityBreakerUsed: true,
    });
  };

  const consumableCounts = run.consumables || { chrono_charge: 0, recalibration: 0, orbital_strike: 0 };
  const canUseSupplies = !isAnimating && run.status === 'playing';

  const useChronoCharge = () => {
    if (!canUseSupplies || consumableCounts.chrono_charge <= 0) return;
    soundEngine.playLevelUp();
    onMoveResolved({
      nextGrid: displayGrid, scoreDelta: 0, xpDelta: 0, moveDelta: 3,
      clearedByColor: { red: 0, blue: 0, green: 0, yellow: 0, purple: 0, orange: 0, star: 0 },
      specialsCreated: 0, obstaclesBroken: 0, bossHits: 0, highestCombo: 0,
      disruptorOutgoing: 0, consumableUsed: 'chrono_charge',
    });
    setLegendaryOverlay('CHRONO CHARGE · +3 MOVES');
    window.setTimeout(() => setLegendaryOverlay(null), 1500);
  };

  const useRecalibration = () => {
    if (!canUseSupplies || consumableCounts.recalibration <= 0) return;
    soundEngine.playLegendaryActivation();
    const reshaped = triggerRealityBreaker(displayGrid);
    setDisplayGrid(reshaped);
    onMoveResolved({
      nextGrid: reshaped, scoreDelta: 0, xpDelta: 0, moveDelta: 0,
      clearedByColor: { red: 0, blue: 0, green: 0, yellow: 0, purple: 0, orange: 0, star: 0 },
      specialsCreated: 0, obstaclesBroken: 0, bossHits: 0, highestCombo: 0,
      disruptorOutgoing: 0, consumableUsed: 'recalibration',
    });
    setLegendaryOverlay('FIELD RECALIBRATION');
    window.setTimeout(() => setLegendaryOverlay(null), 1500);
  };

  const useOrbitalStrike = () => {
    if (!canUseSupplies || consumableCounts.orbital_strike <= 0) return;
    let target: { r: number; c: number } | null = null;
    for (let r = 0; r < GRID_SIZE; r++) {
      for (let c = 0; c < GRID_SIZE; c++) {
        if (displayGrid[r][c]?.obstacle === 'boss_core') target = { r, c };
      }
    }
    if (!target) {
      for (let r = 0; r < GRID_SIZE && !target; r++) {
        for (let c = 0; c < GRID_SIZE; c++) {
          if (displayGrid[r][c] && displayGrid[r][c]!.obstacle !== 'none') {
            target = { r, c };
            break;
          }
        }
      }
    }
    if (!target) return;
    const nextGrid = cloneGrid(displayGrid);
    const piece = nextGrid[target.r][target.c];
    if (!piece) return;
    const wasBoss = piece.obstacle === 'boss_core';
    piece.obstacleHp -= 1;
    const destroyed = piece.obstacleHp <= 0;
    const obstaclesBroken = destroyed && !wasBoss ? 1 : 0;
    if (destroyed) {
      piece.obstacle = 'none';
      piece.obstacleHp = 0;
    }
    setDisplayGrid(nextGrid);
    soundEngine.playSpecialBlast();
    onMoveResolved({
      nextGrid, scoreDelta: 0, xpDelta: 0, moveDelta: 0,
      clearedByColor: { red: 0, blue: 0, green: 0, yellow: 0, purple: 0, orange: 0, star: 0 },
      specialsCreated: 0, obstaclesBroken, bossHits: wasBoss ? 1 : 0, highestCombo: 0,
      disruptorOutgoing: 0, consumableUsed: 'orbital_strike',
    });
    setLegendaryOverlay(wasBoss ? 'ORBITAL STRIKE · BOSS ARMOR HIT' : 'ORBITAL STRIKE · OBSTACLE HIT');
    window.setTimeout(() => setLegendaryOverlay(null), 1500);
  };

  const synState = evaluateSynergyModifiers(run.powerUps);
  const overclockState = getOverclockModifiers(run.overclocks || []);
  const xpPct = Math.min(100, Math.round((run.xp / run.xpToNext) * 100));

  return (
    <div className="relative z-10 w-full max-w-6xl mx-auto px-2.5 sm:px-6 py-2 sm:py-4 flex flex-col lg:grid lg:grid-cols-12 gap-3 sm:gap-5 items-start">
      {/* LEFT COMMAND PANEL (Objectives, Round, Opponent Telemetry) */}
      <div className="w-full lg:col-span-4 space-y-2.5 sm:space-y-3">
        {/* Top Compact Round & Moves Strip */}
        <div className="rounded-2xl bg-[#121a32]/90 border border-slate-700/70 p-3 sm:p-4 shadow-xl">
          <div className="flex items-center justify-between gap-2 mb-2.5">
            <div>
              <div className="text-[11px] font-mono-tabular text-amber-400 font-semibold">
                {run.mode === 'solo' ? `ROUND ${run.currentRound} · ENDLESS · ${run.difficulty}` : `ROUND ${run.currentRound} / ${run.totalRounds} · ${run.difficulty}`}
              </div>
              {run.doctrine && (
                <div className="mt-1 inline-flex items-center rounded-full border border-cyan-400/30 bg-cyan-500/10 px-2 py-0.5 text-[9px] font-black tracking-[0.12em] text-cyan-200">
                  COMMAND DOCTRINE · {run.doctrine.replace(/_/g, ' ').toUpperCase()}
                </div>
              )}
              <h2 className="text-base sm:text-lg font-extrabold text-white leading-tight flex items-center gap-1.5">
                {run.roundConfig.isBoss && <Flame className="w-4 h-4 text-rose-400 shrink-0" />}
                {run.roundConfig.isElite && <Swords className="w-4 h-4 text-purple-400 shrink-0" />}
                <span className="truncate">{run.roundConfig.title}</span>
              </h2>
              {run.currentRound <= 5 && (
                <div className="mt-1 inline-flex items-center gap-1 rounded-full border border-amber-400/35 bg-amber-500/10 px-2 py-0.5 text-[9px] font-black tracking-[0.12em] text-amber-200">
                  <Sparkles className="h-3 w-3" />
                  WELCOME STREAK · CASCADE ASSIST
                </div>
              )}
            </div>

            <div className="flex items-center gap-1.5 shrink-0">
              <button
                type="button"
                onClick={onToggleMute}
                aria-label={muted ? 'Unmute Audio' : 'Mute Audio'}
                className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl bg-slate-800/80 border border-slate-700 text-slate-300 hover:text-white"
              >
                {muted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
              </button>
              <button
                type="button"
                onClick={onPauseMenu}
                aria-label="Pause Menu"
                className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl bg-slate-800/80 border border-slate-700 text-slate-300 hover:text-white"
              >
                <Pause className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* Moves + Score + Level Metrics */}
          <div className="grid grid-cols-3 gap-2">
            <div className="rounded-xl bg-[#0a1020] border border-slate-800 p-2 text-center">
              <div className="text-[10px] text-slate-400">Moves Left</div>
              <div
                className={`text-xl sm:text-2xl font-extrabold font-mono-tabular ${
                  run.movesLeft <= 3 ? 'text-rose-400' : 'text-emerald-400'
                }`}
              >
                {run.movesLeft}
              </div>
            </div>
            <div className="rounded-xl bg-[#0a1020] border border-slate-800 p-2 text-center">
              <div className="text-[10px] text-slate-400">Score</div>
              <div className="text-base sm:text-lg font-extrabold font-mono-tabular text-amber-300 truncate">
                {run.score.toLocaleString()}
              </div>
            </div>
            <div className="rounded-xl bg-[#0a1020] border border-slate-800 p-2 text-center">
              <div className="text-[10px] text-slate-400">Run Level</div>
              <div className="text-base sm:text-lg font-extrabold font-mono-tabular text-sky-300">
                Lv.{run.runLevel}
              </div>
            </div>
          </div>

          {/* Experience Bar */}
          <div className="mt-2.5">
            <div className="flex justify-between text-[11px] text-slate-400 mb-1">
              <span>Experience</span>
              <span className="font-mono-tabular text-sky-300">
                {run.xp} / {run.xpToNext} XP
              </span>
            </div>
            <div className="h-2 w-full rounded-full bg-[#090e1c] overflow-hidden border border-slate-800">
              <div
                className="h-full bg-gradient-to-r from-sky-500 to-amber-400 transition-all duration-300"
                style={{ width: `${xpPct}%` }}
              />
            </div>
          </div>
        </div>

        {/* Objectives Box */}
        <div className="rounded-2xl bg-[#121a32]/90 border border-slate-700/70 p-3 sm:p-4 space-y-2">
          <div className="flex items-center justify-between text-xs font-semibold text-slate-200">
            <span>Round Objectives</span>
            {run.movePoolReserve > 0 && (
              <span className="font-mono-tabular text-emerald-400">
                +{run.movePoolReserve} Reserve Moves
              </span>
            )}
          </div>
          {run.roundConfig.bossMechanicDesc && (
            <p className="text-[11px] text-rose-200/90 bg-rose-950/40 border border-rose-500/30 rounded-xl px-2.5 py-1.5">
              {run.roundConfig.bossMechanicDesc}
            </p>
          )}
          <div className="space-y-2">
            {run.roundConfig.objectives.map((obj) => {
              const pct = Math.min(100, Math.round((obj.current / obj.target) * 100));
              const done = obj.current >= obj.target;
              return (
                <div key={obj.id} className="space-y-1">
                  <div className="flex justify-between items-center gap-2 text-xs">
                    <span className={`flex min-w-0 items-center gap-2 ${done ? 'text-emerald-400 font-semibold' : 'text-slate-200'}`}>
                      <ObjectiveIcon objective={obj} skin={skin} />
                      <span>{obj.label}</span>
                    </span>
                    <span className="shrink-0 font-mono-tabular text-slate-300">
                      {Math.min(obj.current, obj.target).toLocaleString()} / {obj.target.toLocaleString()}
                    </span>
                  </div>
                  <div className="h-2 rounded-full bg-[#090e1c] overflow-hidden">
                    <div
                      className={`h-full transition-all duration-300 ${
                        done ? 'bg-emerald-400' : 'bg-amber-400'
                      }`}
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Multiplayer Progress Panel */}
        {run.mode !== 'solo' && (
          <div className="rounded-2xl bg-[#121a32]/90 border border-indigo-500/40 p-3 sm:p-4 space-y-2">
            <div className="flex items-center justify-between text-xs font-bold text-indigo-300">
              <span className="flex items-center gap-1.5">
                {run.mode === 'coop' ? <Users className="w-4 h-4" /> : <Swords className="w-4 h-4" />}
                {run.mode === 'coop' ? 'Allied Partner' : 'Rival Commander'}
              </span>
              {run.roomCode && <span className="font-mono-tabular text-slate-400">Room {run.roomCode}</span>}
            </div>
            <div className="flex items-center justify-between text-xs">
              <span className="text-white font-semibold">{run.opponentName || 'Opponent'}</span>
              <span className="font-mono-tabular text-amber-300">
                Rd {run.opponentRound ?? 1}/{run.totalRounds} · {(run.opponentScore ?? 0).toLocaleString()} pts
              </span>
            </div>
            <div className="h-2 rounded-full bg-[#090e1c] overflow-hidden">
              <div
                className="h-full bg-indigo-400 transition-all duration-500"
                style={{ width: `${run.opponentObjectivePct ?? 0}%` }}
              />
            </div>
            {run.mode === 'coop' && (
              <div className="text-[11px] text-emerald-300 font-mono-tabular">
                Combined Team Score: {(run.score + (run.coopPartnerScore ?? 0)).toLocaleString()}
              </div>
            )}
          </div>
        )}
      </div>

      {/* CENTER 8x8 CANDY CLASH GRID */}
      <div className="w-full lg:col-span-5 flex flex-col items-center prismfront-board-frame">
        <div
          className={`relative w-full max-w-[460px] aspect-square rounded-3xl p-2 sm:p-3 prismfront-board-frame bg-gradient-to-b from-[#17213f] to-[#0b1123] border-2 border-amber-500/35 shadow-[0_20px_50px_rgba(0,0,0,0.65)] select-none touch-none ${
            shakeBoard ? 'animate-screen-shake' : '',
            specialComboCinematic ? 'animate-special-combo-zoom' : ''
          }`}
        >
          {/* Combo Callout + escalating flame meter */}
          {comboBanner && (
            <div className="pointer-events-none absolute -top-3 left-1/2 -translate-x-1/2 z-30 px-4 py-1 rounded-full bg-gradient-to-r from-amber-500 to-rose-500 text-white text-xs sm:text-sm font-extrabold shadow-lg whitespace-nowrap animate-cascade-pulse">
              {comboBanner}
            </div>
          )}
          <div className={`pointer-events-none absolute top-2 left-2 z-20 flex flex-col items-center gap-1 ${comboDepthDisplay > 0 ? 'combo-radar-active' : ''}`}>
            <div className="relative h-[76px] w-[76px] sm:h-[88px] sm:w-[88px]">
              <svg viewBox="0 0 100 100" className="h-full w-full -rotate-90 drop-shadow-[0_0_8px_rgba(245,158,11,0.35)]">
                <circle cx="50" cy="50" r="42" fill="#101827" stroke="#64748b" strokeWidth="7" />
                <circle cx="50" cy="50" r="42" fill="none" stroke="#334155" strokeWidth="3" strokeDasharray="4 4" />
                <circle
                  cx="50" cy="50" r="42" fill="none"
                  stroke={comboDepthDisplay >= 5 ? '#ef4444' : comboDepthDisplay >= 3 ? '#f97316' : '#eab308'}
                  strokeWidth="7" strokeLinecap="round"
                  strokeDasharray={263.9}
                  strokeDashoffset={263.9 * (1 - Math.min(1, comboDepthDisplay / 7))}
                  className={comboDepthDisplay > 0 ? 'combo-radar-ring' : ''}
                />
                <path d="M50 9 L54 16 L50 23 L46 16 Z" fill="#f8fafc" />
              </svg>
              <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
                <span className="text-[8px] font-black tracking-[0.16em] text-amber-200">COMBO</span>
                <span className="font-mono text-xl sm:text-2xl font-black leading-none text-white">{comboDepthDisplay > 0 ? `x${comboDepthDisplay}` : '—'}</span>
                <span className="text-[7px] font-bold tracking-[0.12em] text-slate-300">HEAT</span>
              </div>
            </div>
            <div className="rounded-md border border-emerald-500/50 bg-slate-950/90 px-2 py-0.5 text-[7px] font-black tracking-[0.16em] text-emerald-300 shadow-lg">TACTICAL OPS</div>
          </div>
          {specialComboCinematic && (
            <div className="pointer-events-none absolute inset-0 z-[35] rounded-3xl flex items-center justify-center bg-orange-950/25">
              <div className="rounded-2xl border border-amber-300/80 bg-slate-950/90 px-5 py-3 text-center shadow-[0_0_45px_rgba(249,115,22,0.65)] animate-cinematic-callout">
                <div className="text-[10px] font-black tracking-[0.25em] text-orange-300">SPECIAL COMBO</div>
                <div className="text-xl sm:text-2xl font-black text-white">POWER PAIR!</div>
                <div className="text-xs font-bold text-amber-200">Watch this chain reaction…</div>
              </div>
            </div>
          )}

          {/* Legendary Cinematic Activation Overlay */}
          {legendaryOverlay && (
            <div className="pointer-events-none absolute inset-0 z-40 rounded-3xl bg-amber-500/20 border-2 border-amber-300 flex items-center justify-center backdrop-blur-[2px]">
              <div className="text-center px-5 py-3 rounded-2xl bg-[#090e1c]/90 border border-amber-400 shadow-2xl">
                <div className="text-[11px] font-bold tracking-widest text-amber-400">LEGENDARY ACTIVATION</div>
                <div className="text-xl sm:text-2xl font-extrabold text-white">{legendaryOverlay}</div>
              </div>
            </div>
          )}

          {/* 8x8 Board Grid */}
          <div className="relative w-full h-full grid grid-cols-8 grid-rows-8 gap-0.5 sm:gap-1 rounded-2xl prismfront-board-grid bg-[#080d1b] p-1 border border-white/10">
            <PrismBoard3D grid={displayGrid} selected={selected} hinted={hintCoords} poppingKeys={poppingKeys} swapAnim={swapAnim} reducedMotion={reducedMotion} totalMatchedByColor={run.totalMatchedByColor} />
            {displayGrid.map((row, r) =>
              row.map((piece, c) => {
                const isSelected = selected?.r === r && selected?.c === c;
                const isHinted = hintCoords.some((h) => h.r === r && h.c === c);
                const isPopping = poppingKeys.has(`${r},${c}`);
                const fallingDistance = piece ? fallingOffsets[piece.id] || 0 : 0;
                const darkChecker = (r + c) % 2 === 1;

                const isSwapFirst = swapAnim?.r1 === r && swapAnim?.c1 === c;
                const isSwapSecond = swapAnim?.r2 === r && swapAnim?.c2 === c;
                const isSwapParticipant = isSwapFirst || isSwapSecond;

                let swapTransform = 'translate3d(0, 0, 0)';
                let enableTransition = false;

                if (swapAnim && isSwapParticipant) {
                  const dx = swapAnim.c2 - swapAnim.c1;
                  const dy = swapAnim.r2 - swapAnim.r1;
                  if (swapAnim.phase === 'swapping') {
                    enableTransition = true;
                    const mult = isSwapFirst ? 1 : -1;
                    swapTransform = `translate3d(calc(${dx * mult} * (100% + 4px)), calc(${dy * mult} * (100% + 4px)), 0)`;
                  } else if (swapAnim.phase === 'returning') {
                    enableTransition = true;
                    const mult = isSwapSecond ? -1 : 1;
                    swapTransform = `translate3d(calc(${dx * mult} * (100% + 4px)), calc(${dy * mult} * (100% + 4px)), 0)`;
                  }
                }

                const isShakingReject = Boolean(
                  swapAnim && swapAnim.phase === 'shaking' && isSwapParticipant
                );

                return (
                  <button
                    key={`${r}_${c}`}
                    type="button"
                    onPointerDown={(e) => handleCellPointerDown(r, c, e)}
                    onPointerMove={handleCellPointerMove}
                    onClick={() => handleCellClick(r, c)}
                    aria-label={piece ? `${piece.color} candy at row ${r + 1} col ${c + 1}` : 'Empty tile'}
                    className="prismfront-cell relative z-10 w-full h-full rounded-lg bg-transparent flex items-center justify-center focus:outline-none focus-visible:ring-2 focus-visible:ring-cyan-300"
                  >
                    <span className="sr-only">{piece ? `${piece.color} crystal` : "Empty tile"}</span>
                  </button>
                );
              })
            )}

            {/* Floating Score Numbers */}
            {floatingTexts.map((ft) => (
              <div
                key={ft.id}
                className="pointer-events-none absolute z-30 font-mono-tabular font-extrabold text-xs sm:text-sm drop-shadow-[0_2px_4px_rgba(0,0,0,0.9)] animate-float-score"
                style={{
                  left: `${((ft.c + 0.5) / GRID_SIZE) * 100}%`,
                  top: `${((ft.r + 0.5) / GRID_SIZE) * 100}%`,
                  color: ft.color,
                  transform: 'translate(-50%, -50%)',
                }}
              >
                {ft.text}
              </div>
            ))}

            {/* 60 FPS Canvas Particles Overlay */}
            <canvas
              ref={canvasRef}
              width={400}
              height={400}
              className="pointer-events-none absolute inset-0 w-full h-full z-20"
            />
          </div>
        </div>

        {/* Tactical Board Controls (Hint + Reality Breaker) */}
        <div className="w-full max-w-[460px] mt-2.5 flex items-center justify-between gap-2">
          <button
            type="button"
            onClick={handleShowHint}
            className="min-h-[44px] px-4 rounded-xl bg-[#16203c] border border-slate-700 text-xs font-semibold text-slate-200 hover:text-white flex items-center gap-2"
          >
            <Lightbulb className="w-4 h-4 text-amber-400" />
            Find Move
          </button>

          {getStackCount(run.powerUps, 'reality_breaker') > 0 && (
            <button
              type="button"
              disabled={!hasRealityBreaker || isAnimating}
              onClick={handleActivateRealityBreaker}
              className={`min-h-[44px] px-4 rounded-xl text-xs font-bold flex items-center gap-2 border transition-all ${
                hasRealityBreaker
                  ? 'bg-amber-500/20 border-amber-400 text-amber-200 hover:bg-amber-500/30 shadow-lg'
                  : 'bg-slate-900/60 border-slate-800 text-slate-500 cursor-not-allowed'
              }`}
            >
              <Shuffle className="w-4 h-4" />
              {hasRealityBreaker ? 'Reality Breaker (Ready)' : 'Reality Breaker (Used)'}
            </button>
          )}
        </div>
      </div>

      {/* RIGHT BUILD PANEL (Active Power-Ups & Synergies) */}
      <div className="w-full lg:col-span-3 space-y-2.5 sm:space-y-3">
        <div className="rounded-2xl bg-[#121a32]/90 border border-slate-700/70 p-3 sm:p-4 space-y-3">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-slate-200 flex items-center gap-1.5">
              <Sparkles className="w-4 h-4 text-amber-400" />
              Active Build ({run.powerUps.reduce((acc, p) => acc + p.stacks, 0)})
            </span>
            {synState.godMultiplier > 1 && (
              <span className="text-[11px] font-mono-tabular font-bold text-amber-300">
                {synState.godMultiplier}x Power
              </span>
            )}
          </div>

          {run.powerUps.length === 0 ? (
            <p className="text-xs text-slate-400">
              Match candies to earn XP. Every level-up offers 3 tactical power-ups.
            </p>
          ) : (
            <div className="flex flex-wrap lg:flex-col gap-1.5 max-h-56 overflow-y-auto pr-1">
              {run.powerUps.map((owned) => {
                const def = getPowerUpById(owned.defId);
                if (!def) return null;
                const rarityColor =
                  def.rarity === 'Legendary'
                    ? 'border-amber-400/70 text-amber-300 bg-amber-950/30'
                    : def.rarity === 'Epic'
                    ? 'border-purple-400/60 text-purple-300 bg-purple-950/30'
                    : def.rarity === 'Rare'
                    ? 'border-sky-400/60 text-sky-300 bg-sky-950/30'
                    : def.rarity === 'Uncommon'
                    ? 'border-emerald-400/50 text-emerald-300 bg-emerald-950/20'
                    : 'border-slate-700 text-slate-300 bg-[#0b1122]';
                return (
                  <div
                    key={owned.defId}
                    className={`rounded-xl border px-2.5 py-1.5 text-xs flex items-center justify-between gap-2 ${rarityColor}`}
                    title={def.description}
                  >
                    <span className="font-semibold truncate">{def.name}</span>
                    <span className="font-mono-tabular text-[11px] shrink-0">
                      {owned.stacks > 1 ? `x${owned.stacks}` : def.rarity}
                    </span>
                  </div>
                );
              })}
            </div>
          )}

          {run.overclocks && run.overclocks.length > 0 && (
            <div className="pt-2.5 border-t border-fuchsia-400/20 space-y-2">
              <div className="text-xs font-bold text-fuchsia-300 flex items-center gap-1.5">
                <Sparkles className="w-3.5 h-3.5" />
                Reactor Overclocks ({run.overclocks.length}/5)
              </div>
              {run.overclocks.map((id) => {
                const item = OVERCLOCKS.find((candidate) => candidate.id === id);
                if (!item) return null;
                const tone = item.tier === 'Stable' ? 'text-emerald-300 border-emerald-400/25'
                  : item.tier === 'Unstable' ? 'text-amber-300 border-amber-400/25'
                  : 'text-rose-300 border-rose-400/25';
                return <div key={id} className={`rounded-lg border bg-slate-950/50 px-2.5 py-1.5 text-[10px] ${tone}`}>{item.tier.toUpperCase()} · {item.name}</div>;
              })}
              <div className="text-[10px] leading-relaxed text-slate-400">
                +{Math.round(overclockState.scoreBonus * 100)}% match score · +{Math.round(overclockState.cascadeBonus * 100)}% cascade score · +{Math.round(overclockState.coinBonus * 100)}% credits
                {overclockState.movePenalty > 0 ? ` · −${overclockState.movePenalty} moves next sector` : ''}
                {overclockState.objectivePenalty > 0 ? ` · +${Math.round(overclockState.objectivePenalty * 100)}% objectives` : ''}
              </div>
            </div>
          )}

          <div className="pt-2.5 border-t border-cyan-400/20 space-y-2">
            <div className="text-xs font-bold text-cyan-200 flex items-center gap-1.5">
              <Crosshair className="w-3.5 h-3.5" /> FIELD CONSUMABLES
            </div>
            <div className="grid grid-cols-3 gap-1.5">
              <button type="button" disabled={!canUseSupplies || consumableCounts.chrono_charge <= 0} onClick={useChronoCharge} className="rounded-lg border border-cyan-400/25 bg-cyan-950/30 p-2 text-left disabled:opacity-35">
                <Clock className="w-4 h-4 text-cyan-300 mb-1" />
                <div className="text-[9px] font-extrabold text-white">Chrono</div>
                <div className="text-[9px] text-cyan-200">+3 moves</div>
                <div className="text-[9px] font-mono text-slate-400">×{consumableCounts.chrono_charge}</div>
              </button>
              <button type="button" disabled={!canUseSupplies || consumableCounts.recalibration <= 0} onClick={useRecalibration} className="rounded-lg border border-violet-400/25 bg-violet-950/30 p-2 text-left disabled:opacity-35">
                <Shuffle className="w-4 h-4 text-violet-300 mb-1" />
                <div className="text-[9px] font-extrabold text-white">Recalibrate</div>
                <div className="text-[9px] text-violet-200">Reshape board</div>
                <div className="text-[9px] font-mono text-slate-400">×{consumableCounts.recalibration}</div>
              </button>
              <button type="button" disabled={!canUseSupplies || consumableCounts.orbital_strike <= 0 || !displayGrid.some((row) => row.some((piece) => piece && piece.obstacle !== 'none'))} onClick={useOrbitalStrike} className="rounded-lg border border-rose-400/25 bg-rose-950/30 p-2 text-left disabled:opacity-35">
                <Crosshair className="w-4 h-4 text-rose-300 mb-1" />
                <div className="text-[9px] font-extrabold text-white">Orbital</div>
                <div className="text-[9px] text-rose-200">Hit 1 obstacle</div>
                <div className="text-[9px] font-mono text-slate-400">×{consumableCounts.orbital_strike}</div>
              </button>
            </div>
          </div>

          {/* Active Synergies */}
          {synState.activeSynergies.length > 0 && (
            <div className="pt-2.5 border-t border-slate-800 space-y-2">
              <div className="text-xs font-bold text-amber-300 flex items-center gap-1.5">
                <Shield className="w-3.5 h-3.5" />
                Active Synergies ({synState.activeSynergies.length})
              </div>
              {synState.activeSynergies.map((syn) => (
                <div
                  key={syn.id}
                  className="rounded-xl bg-amber-500/10 border border-amber-400/35 p-2 text-[11px]"
                >
                  <div className="font-bold text-amber-200">{syn.name}</div>
                  <div className="text-slate-300">{syn.bonusText}</div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

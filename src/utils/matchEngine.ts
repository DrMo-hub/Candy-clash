import {
  getGodMultiplier,
  getStackCount,
} from '../data/powerups';
import {
  CandyColor,
  CandyPiece,
  Grid,
  OwnedPowerUp,
  RoundConfig,
  SpecialType,
} from '../types/game';
import { evaluateSynergyModifiers } from './synergyEngine';

export const GRID_SIZE = 8;
const BASIC_COLORS: Exclude<CandyColor, 'star'>[] = ['red', 'blue', 'green', 'yellow', 'purple', 'orange'];

let pieceCounter = 0;
export function nextPieceId(): string {
  pieceCounter += 1;
  return `c_${Date.now().toString(36)}_${pieceCounter}`;
}

export function randomCandyColor(
  owned: OwnedPowerUp[],
  roundConfig: RoundConfig,
  rng: () => number = Math.random
): CandyColor {
  const starObjective = roundConfig.objectives.some((o) => o.kind === 'collect_stars');
  const starStacks = getStackCount(owned, 'star_collector');
  const predictorStacks = getStackCount(owned, 'starfield_predictor');
  const godMult = getGodMultiplier(owned);
  const starChance = (starObjective ? 0.14 : 0.04) + starStacks * 0.05 * godMult + predictorStacks * 0.05;
  if (rng() < Math.min(0.42, starChance)) return 'star';

  const cardIds: Record<Exclude<CandyColor, 'star'>, string> = {
    red: 'ruby_probability_array',
    blue: 'sapphire_probability_array',
    green: 'emerald_probability_array',
    yellow: 'amber_probability_array',
    purple: 'amethyst_probability_array',
    orange: 'tangerine_probability_array',
  };
  const weighted = BASIC_COLORS.map((color) => ({
    color,
    weight: 1 + Math.min(2.5, getStackCount(owned, cardIds[color]) * 0.35),
  }));
  const totalWeight = weighted.reduce((sum, item) => sum + item.weight, 0);
  let roll = rng() * totalWeight;
  for (const item of weighted) {
    roll -= item.weight;
    if (roll <= 0) return item.color;
  }
  return 'orange';
}

function rollFabricatedSpecial(owned: OwnedPowerUp[], rng: () => number = Math.random): SpecialType {
  const chance = Math.min(0.2, getStackCount(owned, 'special_fabricator') * 0.04);
  if (rng() >= chance) return 'none';
  const roll = rng();
  if (roll < 0.72) return 'striped_h';
  if (roll < 0.96) return 'wrapped';
  return 'color_bomb';
}

export function createPiece(
  color: CandyColor,
  special: SpecialType = 'none',
  isNew = false
): CandyPiece {
  return {
    id: nextPieceId(),
    color,
    special,
    obstacle: 'none',
    obstacleHp: 0,
    expression: 'idle',
    isNew,
  };
}

export function cloneGrid(grid: Grid): Grid {
  return grid.map((row) => row.map((cell) => (cell ? { ...cell } : null)));
}

export interface Coord {
  r: number;
  c: number;
}

export interface MatchGroup {
  coords: Coord[];
  color: CandyColor;
  spawnSpecial: SpecialType;
  spawnAt: Coord;
}

export function findMatchGroups(grid: Grid): MatchGroup[] {
  const horizRuns: { r: number; cols: number[]; color: CandyColor }[] = [];
  const vertRuns: { c: number; rows: number[]; color: CandyColor }[] = [];

  for (let r = 0; r < GRID_SIZE; r++) {
    let c = 0;
    while (c < GRID_SIZE) {
      const p = grid[r][c];
      if (!p || p.obstacle === 'stone' || p.obstacle === 'boss_core') {
        c++;
        continue;
      }
      const cols = [c];
      let nc = c + 1;
      while (nc < GRID_SIZE) {
        const np = grid[r][nc];
        if (np && np.obstacle !== 'stone' && np.obstacle !== 'boss_core' && np.color === p.color) {
          cols.push(nc);
          nc++;
        } else {
          break;
        }
      }
      if (cols.length >= 3) {
        horizRuns.push({ r, cols, color: p.color });
      }
      c = nc;
    }
  }

  for (let c = 0; c < GRID_SIZE; c++) {
    let r = 0;
    while (r < GRID_SIZE) {
      const p = grid[r][c];
      if (!p || p.obstacle === 'stone' || p.obstacle === 'boss_core') {
        r++;
        continue;
      }
      const rows = [r];
      let nr = r + 1;
      while (nr < GRID_SIZE) {
        const np = grid[nr][c];
        if (np && np.obstacle !== 'stone' && np.obstacle !== 'boss_core' && np.color === p.color) {
          rows.push(nr);
          nr++;
        } else {
          break;
        }
      }
      if (rows.length >= 3) {
        vertRuns.push({ c, rows, color: p.color });
      }
      r = nr;
    }
  }

  // Merge intersecting runs of same color
  const groups: MatchGroup[] = [];
  const usedVert = new Set<number>();

  for (const h of horizRuns) {
    const hSet = new Set(h.cols.map((col) => `${h.r},${col}`));
    let mergedCoords: Coord[] = h.cols.map((col) => ({ r: h.r, c: col }));
    let hasIntersect = false;

    vertRuns.forEach((v, vIdx) => {
      if (usedVert.has(vIdx) || v.color !== h.color) return;
      const intersects = v.rows.some((row) => hSet.has(`${row},${v.c}`));
      if (intersects) {
        hasIntersect = true;
        usedVert.add(vIdx);
        for (const row of v.rows) {
          if (!hSet.has(`${row},${v.c}`)) {
            mergedCoords.push({ r: row, c: v.c });
          }
        }
      }
    });

    let spawnSpecial: SpecialType = 'none';
    if (mergedCoords.length >= 5 && !hasIntersect) {
      spawnSpecial = 'color_bomb';
    } else if (hasIntersect) {
      spawnSpecial = 'wrapped';
    } else if (h.cols.length === 4) {
      spawnSpecial = 'striped_v';
    }

    const spawnAt = mergedCoords[Math.floor(mergedCoords.length / 2)];
    groups.push({ coords: mergedCoords, color: h.color, spawnSpecial, spawnAt });
  }

  vertRuns.forEach((v, vIdx) => {
    if (usedVert.has(vIdx)) return;
    const coords = v.rows.map((row) => ({ r: row, c: v.c }));
    let spawnSpecial: SpecialType = 'none';
    if (coords.length >= 5) {
      spawnSpecial = 'color_bomb';
    } else if (coords.length === 4) {
      spawnSpecial = 'striped_h';
    }
    const spawnAt = coords[Math.floor(coords.length / 2)];
    groups.push({ coords, color: v.color, spawnSpecial, spawnAt });
  });

  return groups;
}

export function canSwapPieces(a: CandyPiece | null, b: CandyPiece | null): boolean {
  if (!a || !b) return false;
  if (a.obstacle === 'stone' || a.obstacle === 'boss_core' || a.obstacle === 'frost') return false;
  if (b.obstacle === 'stone' || b.obstacle === 'boss_core' || b.obstacle === 'frost') return false;
  return true;
}

export function isValidSwap(grid: Grid, r1: number, c1: number, r2: number, c2: number): boolean {
  if (Math.abs(r1 - r2) + Math.abs(c1 - c2) !== 1) return false;
  const a = grid[r1][c1];
  const b = grid[r2][c2];
  if (!canSwapPieces(a, b)) return false;

  // Special + Special or Color Bomb + any candy is always valid
  if (a!.special === 'color_bomb' || b!.special === 'color_bomb') return true;
  if (a!.special !== 'none' && b!.special !== 'none') return true;

  const testGrid = cloneGrid(grid);
  testGrid[r1][c1] = b ? { ...b } : null;
  testGrid[r2][c2] = a ? { ...a } : null;
  return findMatchGroups(testGrid).length > 0;
}

export function findAllValidSwaps(grid: Grid): { from: Coord; to: Coord }[] {
  const moves: { from: Coord; to: Coord }[] = [];
  for (let r = 0; r < GRID_SIZE; r++) {
    for (let c = 0; c < GRID_SIZE; c++) {
      if (c + 1 < GRID_SIZE && isValidSwap(grid, r, c, r, c + 1)) {
        moves.push({ from: { r, c }, to: { r, c: c + 1 } });
      }
      if (r + 1 < GRID_SIZE && isValidSwap(grid, r, c, r + 1, c)) {
        moves.push({ from: { r, c }, to: { r: r + 1, c } });
      }
    }
  }
  return moves;
}

export function ensurePlayableBoard(grid: Grid): { grid: Grid; reshuffled: boolean } {
  if (findAllValidSwaps(grid).length > 0) {
    return { grid, reshuffled: false };
  }

  // Reshuffle movable candies until valid move exists without pre-existing matches
  const movableCoords: Coord[] = [];
  const movablePieces: CandyPiece[] = [];
  for (let r = 0; r < GRID_SIZE; r++) {
    for (let c = 0; c < GRID_SIZE; c++) {
      const p = grid[r][c];
      if (p && p.obstacle === 'none') {
        movableCoords.push({ r, c });
        movablePieces.push({ ...p });
      }
    }
  }

  for (let attempt = 0; attempt < 25; attempt++) {
    const next = cloneGrid(grid);
    // Fisher-Yates shuffle
    for (let i = movablePieces.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [movablePieces[i], movablePieces[j]] = [movablePieces[j], movablePieces[i]];
    }
    movableCoords.forEach((coord, idx) => {
      next[coord.r][coord.c] = { ...movablePieces[idx], isNew: true };
    });
    if (findMatchGroups(next).length === 0 && findAllValidSwaps(next).length > 0) {
      return { grid: next, reshuffled: true };
    }
  }

  // Guaranteed force-pair fallback
  const forced = cloneGrid(grid);
  for (let r = 0; r < GRID_SIZE - 1; r++) {
    for (let c = 0; c < GRID_SIZE - 2; c++) {
      const p1 = forced[r][c];
      const p2 = forced[r][c + 1];
      const p3 = forced[r + 1][c + 2];
      if (p1 && p2 && p3 && p1.obstacle === 'none' && p2.obstacle === 'none' && p3.obstacle === 'none') {
        const col = p1.color;
        forced[r][c + 1] = { ...p2, color: col };
        forced[r + 1][c + 2] = { ...p3, color: col };
        if (findAllValidSwaps(forced).length > 0) {
          return { grid: forced, reshuffled: true };
        }
      }
    }
  }

  return { grid: forced, reshuffled: true };
}

export function createInitialBoard(
  roundConfig: RoundConfig,
  ownedPowerUps: OwnedPowerUp[]
): Grid {
  const grid: Grid = Array.from({ length: GRID_SIZE }, () =>
    Array.from({ length: GRID_SIZE }, () => null)
  );

  for (let r = 0; r < GRID_SIZE; r++) {
    for (let c = 0; c < GRID_SIZE; c++) {
      let color = randomCandyColor(ownedPowerUps, roundConfig);
      let tries = 0;
      while (tries < 20) {
        const left2 =
          c >= 2 && grid[r][c - 1]?.color === color && grid[r][c - 2]?.color === color;
        const up2 =
          r >= 2 && grid[r - 1][c]?.color === color && grid[r - 2][c]?.color === color;
        if (!left2 && !up2) break;
        color = BASIC_COLORS[Math.floor(Math.random() * BASIC_COLORS.length)];
        tries++;
      }
      grid[r][c] = createPiece(color, rollFabricatedSpecial(ownedPowerUps), false);
    }
  }

  // Place Obstacles / Boss Cores
  const mod = roundConfig.modifier;
  const needsObstacles = roundConfig.objectives.some((o) => o.kind === 'destroy_obstacles');

  if (roundConfig.isBoss) {
    const coreCoords: Coord[] = [
      { r: 3, c: 3 },
      { r: 3, c: 4 },
      { r: 4, c: 3 },
      { r: 4, c: 4 },
    ];
    for (const cc of coreCoords) {
      const p = grid[cc.r][cc.c]!;
      p.obstacle = 'boss_core';
      p.obstacleHp = mod === 'boss_tempest' ? 4 : 3;
    }
    const guardCoords: Coord[] = [
      { r: 2, c: 3 },
      { r: 2, c: 4 },
      { r: 5, c: 3 },
      { r: 5, c: 4 },
    ];
    for (const gc of guardCoords) {
      const p = grid[gc.r][gc.c]!;
      p.obstacle = mod === 'boss_tempest' ? 'stone' : 'frost';
      p.obstacleHp = mod === 'boss_tempest' ? 2 : 1;
    }
  } else if (mod === 'challenge_frozen' || needsObstacles) {
    const positions = [
      [2, 2], [2, 5], [5, 2], [5, 5],
      [3, 1], [3, 6], [4, 1], [4, 6],
      [1, 3], [1, 4], [6, 3], [6, 4],
    ];
    const limit = mod === 'elite' ? 12 : 8;
    for (let i = 0; i < Math.min(limit, positions.length); i++) {
      const [r, c] = positions[i];
      grid[r][c]!.obstacle = 'frost';
      grid[r][c]!.obstacleHp = 1;
    }
  } else if (mod === 'challenge_stone' || mod === 'elite') {
    const positions = [
      [2, 2], [2, 5], [5, 2], [5, 5],
      [3, 3], [4, 4],
    ];
    for (const [r, c] of positions) {
      grid[r][c]!.obstacle = mod === 'challenge_stone' ? 'stone' : 'frost';
      grid[r][c]!.obstacleHp = mod === 'challenge_stone' ? 2 : 1;
    }
  }

  // Early-game welcome boost: seed one visible special candy in each of
  // the first five rounds so new players can discover special-tile reactions.
  if (roundConfig.roundNumber <= 5) {
    const starterCells: Coord[] = [];
    for (let r = 1; r < GRID_SIZE - 1; r++) {
      for (let c = 1; c < GRID_SIZE - 1; c++) {
        if (grid[r][c]?.obstacle === 'none' && grid[r][c]?.special === 'none') {
          starterCells.push({ r, c });
        }
      }
    }
    if (starterCells.length > 0) {
      const pick = starterCells[Math.floor(Math.random() * starterCells.length)];
      const starterSpecial: SpecialType =
        roundConfig.roundNumber === 3 ? 'wrapped' : 'striped_h';
      grid[pick.r][pick.c]!.special = starterSpecial;
    }
  }

  // Round-start Power-ups & Synergies
  const syn = evaluateSynergyModifiers(ownedPowerUps);
  const godMult = syn.godMultiplier;
  const salvoStacks = getStackCount(ownedPowerUps, 'opening_salvo');
  const apocalypseStacks = getStackCount(ownedPowerUps, 'sweet_apocalypse');
  const cloverStacks = getStackCount(ownedPowerUps, 'lucky_clover');

  const freeCells: Coord[] = [];
  for (let r = 0; r < GRID_SIZE; r++) {
    for (let c = 0; c < GRID_SIZE; c++) {
      if (grid[r][c]?.obstacle === 'none') freeCells.push({ r, c });
    }
  }
  const pickFree = () => {
    if (freeCells.length === 0) return null;
    const idx = Math.floor(Math.random() * freeCells.length);
    return freeCells.splice(idx, 1)[0];
  };

  for (let i = 0; i < salvoStacks * godMult + syn.extraOpeningStriped; i++) {
    const pos = pickFree();
    if (pos && grid[pos.r][pos.c]) {
      grid[pos.r][pos.c]!.special = i % 2 === 0 ? 'striped_h' : 'striped_v';
    }
  }

  if (apocalypseStacks > 0) {
    const r0 = 1 + Math.floor(Math.random() * 4);
    const c0 = 1 + Math.floor(Math.random() * 4);
    const sector: Coord[] = [
      { r: r0, c: c0 },
      { r: r0, c: c0 + 1 },
      { r: r0 + 1, c: c0 },
      { r: r0 + 1, c: c0 + 1 },
    ];
    sector.forEach((sc, idx) => {
      const cell = grid[sc.r][sc.c];
      if (cell && cell.obstacle === 'none') {
        cell.special = idx === 0 ? 'wrapped' : idx === 3 ? 'color_bomb' : 'striped_h';
      }
    });
  }

  for (let i = 0; i < cloverStacks * godMult; i++) {
    const pos = pickFree();
    if (pos && grid[pos.r][pos.c]) {
      grid[pos.r][pos.c]!.color = 'star';
    }
  }

  return ensurePlayableBoard(grid).grid;
}

export interface ResolutionDelta {
  nextGrid: Grid;
  clearedCoords: Coord[];
  clearedByColor: Record<CandyColor, number>;
  specialsCreatedCount: number;
  obstaclesBrokenCount: number;
  bossHitsCount: number;
  scoreEarned: number;
  xpEarned: number;
  moveRefunded: boolean;
  legendaryTriggered?: string;
  calloutText?: string;
  disruptorOutgoing: number;
  specialBlastsTriggered: number;
}

function addSpecialExplosionTargets(
  grid: Grid,
  r: number,
  c: number,
  targetSet: Set<string>,
  visitedSpecials: Set<string>,
  owned: OwnedPowerUp[],
  godMult: number
) {
  const key = `${r},${c}`;
  if (visitedSpecials.has(key)) return;
  const p = grid[r]?.[c];
  if (!p) return;
  visitedSpecials.add(key);
  targetSet.add(key);

  if (p.special === 'striped_h') {
    for (let col = 0; col < GRID_SIZE; col++) {
      targetSet.add(`${r},${col}`);
    }
    if (getStackCount(owned, 'resonance_array') > 0 && Math.random() < 0.3 * godMult) {
      for (let row = 0; row < GRID_SIZE; row++) {
        targetSet.add(`${row},${c}`);
      }
    }
  } else if (p.special === 'striped_v') {
    for (let row = 0; row < GRID_SIZE; row++) {
      targetSet.add(`${row},${c}`);
    }
    if (getStackCount(owned, 'resonance_array') > 0 && Math.random() < 0.3 * godMult) {
      for (let col = 0; col < GRID_SIZE; col++) {
        targetSet.add(`${r},${col}`);
      }
    }
  } else if (p.special === 'wrapped') {
    for (let dr = -1; dr <= 1; dr++) {
      for (let dc = -1; dc <= 1; dc++) {
        const nr = r + dr;
        const nc = c + dc;
        if (nr >= 0 && nr < GRID_SIZE && nc >= 0 && nc < GRID_SIZE) {
          targetSet.add(`${nr},${nc}`);
        }
      }
    }
  } else if (p.special === 'color_bomb') {
    const targetColor = BASIC_COLORS[Math.floor(Math.random() * BASIC_COLORS.length)];
    for (let rr = 0; rr < GRID_SIZE; rr++) {
      for (let cc = 0; cc < GRID_SIZE; cc++) {
        if (grid[rr][cc]?.color === targetColor) {
          targetSet.add(`${rr},${cc}`);
        }
      }
    }
  }

  // Echo chamber + Shockwave Armageddon synergy adds extra adjacent shockwave tiles
  if (p.special !== 'none' && getStackCount(owned, 'echo_chamber') > 0) {
    const syn = evaluateSynergyModifiers(owned);
    const dirs = [[-2, 0], [2, 0], [0, -2], [0, 2]];
    if (syn.echoExtraRadius > 0) {
      dirs.push([-2, -2], [-2, 2], [2, -2], [2, 2]);
    }
    for (const [dr, dc] of dirs) {
      const nr = r + dr;
      const nc = c + dc;
      if (nr >= 0 && nr < GRID_SIZE && nc >= 0 && nc < GRID_SIZE) {
        targetSet.add(`${nr},${nc}`);
      }
    }
  }
}

export function resolveCascadeWave(
  currentGrid: Grid,
  cascadeDepth: number,
  ownedPowerUps: OwnedPowerUp[],
  roundConfig: RoundConfig,
  movesUsedThisRound: number,
  swappedSpecialPair?: { r1: number; c1: number; r2: number; c2: number }
): ResolutionDelta | null {
  const grid = cloneGrid(currentGrid);
  const syn = evaluateSynergyModifiers(ownedPowerUps);
  const godMult = syn.godMultiplier;
  const activeSynergies = syn.activeSynergies;
  const hasSyn = (id: string) => activeSynergies.some((s) => s.id === id);

  const royalDecreeStacks = getStackCount(ownedPowerUps, 'royal_decree');
  const royalAmplify = 1 + royalDecreeStacks * 0.5 * godMult;

  const toClear = new Set<string>();
  const visitedSpecials = new Set<string>();
  const specialSpawns: { coord: Coord; color: CandyColor; special: SpecialType }[] = [];
  let specialsCreatedCount = 0;
  let specialBlastsTriggered = 0;
  let legendaryTriggered: string | undefined;
  let calloutText: string | undefined;

  // Handle explicit Special+Special or Color Bomb swap on depth === 1
  if (cascadeDepth === 1 && swappedSpecialPair) {
    const { r1, c1, r2, c2 } = swappedSpecialPair;
    const p1 = grid[r1][c1];
    const p2 = grid[r2][c2];
    if (p1 && p2) {
      if (p1.special === 'color_bomb' && p2.special === 'color_bomb') {
        for (let r = 0; r < GRID_SIZE; r++) {
          for (let c = 0; c < GRID_SIZE; c++) {
            toClear.add(`${r},${c}`);
          }
        }
        calloutText = 'DUAL PRISM SUPERNOVA!';
        specialBlastsTriggered += 2;
      } else if (p1.special === 'color_bomb' || p2.special === 'color_bomb') {
        const bombCoord = p1.special === 'color_bomb' ? { r: r1, c: c1 } : { r: r2, c: c2 };
        const other = p1.special === 'color_bomb' ? p2 : p1;
        toClear.add(`${bombCoord.r},${bombCoord.c}`);
        for (let r = 0; r < GRID_SIZE; r++) {
          for (let c = 0; c < GRID_SIZE; c++) {
            const cell = grid[r][c];
            if (cell && cell.color === other.color) {
              if (other.special !== 'none' && other.special !== 'color_bomb') {
                cell.special = other.special;
                addSpecialExplosionTargets(grid, r, c, toClear, visitedSpecials, ownedPowerUps, godMult);
              }
              toClear.add(`${r},${c}`);
            }
          }
        }
        // Tactical Airstrike: Color Bomb blasts a full row
        if (getStackCount(ownedPowerUps, 'tactical_airstrike') > 0) {
          const row = Math.floor(Math.random() * GRID_SIZE);
          for (let c = 0; c < GRID_SIZE; c++) toClear.add(`${row},${c}`);
        }
        specialBlastsTriggered += 1;
        calloutText = 'COLOR BOMB DETONATION!';
      } else if (p1.special !== 'none' && p2.special !== 'none') {
        if (
          (p1.special === 'striped_h' || p1.special === 'striped_v') &&
          p2.special === 'wrapped' ||
          (p2.special === 'striped_h' || p2.special === 'striped_v') &&
          p1.special === 'wrapped'
        ) {
          // 3 rows & 3 cols giant cross
          for (let dr = -1; dr <= 1; dr++) {
            const rr = r2 + dr;
            if (rr >= 0 && rr < GRID_SIZE) {
              for (let c = 0; c < GRID_SIZE; c++) toClear.add(`${rr},${c}`);
            }
          }
          for (let dc = -1; dc <= 1; dc++) {
            const cc = c2 + dc;
            if (cc >= 0 && cc < GRID_SIZE) {
              for (let r = 0; r < GRID_SIZE; r++) toClear.add(`${r},${cc}`);
            }
          }
          calloutText = 'MEGA CROSS BLAST!';
          specialBlastsTriggered += 2;
        } else if (p1.special === 'wrapped' && p2.special === 'wrapped') {
          for (let dr = -2; dr <= 2; dr++) {
            for (let dc = -2; dc <= 2; dc++) {
              const rr = r2 + dr;
              const cc = c2 + dc;
              if (rr >= 0 && rr < GRID_SIZE && cc >= 0 && cc < GRID_SIZE) {
                toClear.add(`${rr},${cc}`);
              }
            }
          }
          calloutText = '5x5 TITAN BLAST!';
          specialBlastsTriggered += 2;
        } else {
          // Striped + Striped
          for (let c = 0; c < GRID_SIZE; c++) toClear.add(`${r2},${c}`);
          for (let r = 0; r < GRID_SIZE; r++) toClear.add(`${r},${c2}`);
          calloutText = 'CROSS LINE STRIKE!';
          specialBlastsTriggered += 2;
        }
      }
    }
  }

  const groups = findMatchGroups(grid);
  if (groups.length === 0 && toClear.size === 0) {
    return null;
  }

  const matchColorsThisWave = new Set<CandyColor>();
  for (const g of groups) {
    matchColorsThisWave.add(g.color);
    for (const coord of g.coords) {
      toClear.add(`${coord.r},${coord.c}`);
    }
    if (g.spawnSpecial !== 'none') {
      specialSpawns.push({ coord: g.spawnAt, color: g.color, special: g.spawnSpecial });
      specialsCreatedCount += 1;
    }

    // Infinity Candy (Legendary): 4+ match has chance to trigger board-wide color explosion!
    const infStacks = getStackCount(ownedPowerUps, 'infinity_candy');
    if (infStacks > 0 && g.coords.length >= 4 && Math.random() < 0.4 * godMult) {
      legendaryTriggered = 'Infinity Candy';
      calloutText = 'INFINITY CANDY SINGULARITY!';
      for (let r = 0; r < GRID_SIZE; r++) {
        for (let c = 0; c < GRID_SIZE; c++) {
          if (grid[r][c]?.color === g.color) {
            toClear.add(`${r},${c}`);
          }
        }
      }
      if (hasSyn('syn_infinity_eternal')) {
        const randRow = Math.floor(Math.random() * GRID_SIZE);
        for (let c = 0; c < GRID_SIZE; c++) toClear.add(`${randRow},${c}`);
      }
    }
  }

  // Chain Reaction for specials caught inside `toClear`
  let expanded = true;
  while (expanded) {
    expanded = false;
    for (const key of Array.from(toClear)) {
      const [rStr, cStr] = key.split(',');
      const r = Number(rStr);
      const c = Number(cStr);
      const p = grid[r]?.[c];
      if (p && p.special !== 'none' && !visitedSpecials.has(key)) {
        expanded = true;
        specialBlastsTriggered += 1;
        addSpecialExplosionTargets(grid, r, c, toClear, visitedSpecials, ownedPowerUps, godMult);
      }
    }
  }

  // Double Trouble (Uncommon): 16% chance to spark a 3x3 mini-blast (+ Chain Detonation line strike)
  const dtStacks = getStackCount(ownedPowerUps, 'double_trouble');
  if (dtStacks > 0 && toClear.size >= 3 && Math.random() < 0.16 * dtStacks * godMult) {
    const keys = Array.from(toClear);
    const pick = keys[Math.floor(Math.random() * keys.length)];
    const [pr, pc] = pick.split(',').map(Number);
    for (let dr = -1; dr <= 1; dr++) {
      for (let dc = -1; dc <= 1; dc++) {
        const nr = pr + dr;
        const nc = pc + dc;
        if (nr >= 0 && nr < GRID_SIZE && nc >= 0 && nc < GRID_SIZE) {
          toClear.add(`${nr},${nc}`);
        }
      }
    }
    if (syn.doubleTroubleTriggersLine) {
      for (let c = 0; c < GRID_SIZE; c++) toClear.add(`${pr},${c}`);
      calloutText = calloutText || 'CHAIN DETONATION SYNERGY!';
    } else if (!calloutText) {
      calloutText = 'DOUBLE TROUBLE BLAST!';
    }
  }

  // Candy Storm (Rare): combo >= 3 rains bolts destroying 5 random candies (+ Gilded Tempest synergy)
  const stormStacks = getStackCount(ownedPowerUps, 'candy_storm');
  if (stormStacks > 0 && cascadeDepth >= 3) {
    const bolts = 5 * stormStacks * godMult + syn.extraStormBolts;
    for (let b = 0; b < Math.min(18, bolts); b++) {
      const rr = Math.floor(Math.random() * GRID_SIZE);
      const cc = Math.floor(Math.random() * GRID_SIZE);
      toClear.add(`${rr},${cc}`);
    }
    if (!calloutText) {
      calloutText = hasSyn('syn_sweet_storm') ? 'GILDED TEMPEST SYNERGY!' : 'CANDY STORM BARRAGE!';
    }
  }

  // Orbital Sugar Strike (Epic): every 4th move clears obstacles in a random row
  if (
    cascadeDepth === 1 &&
    getStackCount(ownedPowerUps, 'artillery_command') > 0 &&
    movesUsedThisRound > 0 &&
    movesUsedThisRound % 4 === 0
  ) {
    const rr = Math.floor(Math.random() * GRID_SIZE);
    for (let c = 0; c < GRID_SIZE; c++) {
      if (grid[rr][c]?.obstacle !== 'none') {
        toClear.add(`${rr},${c}`);
      }
    }
    calloutText = 'ORBITAL SUGAR STRIKE!';
  }

  // Sovereign Arsenal (Legendary): every 3rd move spawns Color Bomb or Wrapped
  if (
    cascadeDepth === 1 &&
    getStackCount(ownedPowerUps, 'sovereign_arsenal') > 0 &&
    movesUsedThisRound > 0 &&
    movesUsedThisRound % 3 === 0
  ) {
    legendaryTriggered = legendaryTriggered || 'Sovereign Arsenal';
    const r = Math.floor(Math.random() * GRID_SIZE);
    const c = Math.floor(Math.random() * GRID_SIZE);
    if (grid[r][c] && grid[r][c]!.obstacle === 'none') {
      grid[r][c]!.special = hasSyn('syn_god_arsenal') ? 'color_bomb' : 'wrapped';
    }
  }

  // Damage obstacles adjacent to normal match cells
  const adjacentHitSet = new Set<string>();
  for (const g of groups) {
    for (const coord of g.coords) {
      const dirs = [[-1, 0], [1, 0], [0, -1], [0, 1]];
      for (const [dr, dc] of dirs) {
        const nr = coord.r + dr;
        const nc = coord.c + dc;
        if (nr >= 0 && nr < GRID_SIZE && nc >= 0 && nc < GRID_SIZE) {
          const neighbor = grid[nr][nc];
          if (neighbor && neighbor.obstacle !== 'none') {
            adjacentHitSet.add(`${nr},${nc}`);
          }
        }
      }
    }
  }

  // Apply clears and obstacle damage
  const clearedByColor: Record<CandyColor, number> = {
    red: 0,
    blue: 0,
    green: 0,
    yellow: 0,
    purple: 0,
    orange: 0,
    star: 0,
  };

  let obstaclesBrokenCount = 0;
  let bossHitsCount = 0;
  const clearedCoords: Coord[] = [];

  const vanguardDouble =
    getStackCount(ownedPowerUps, 'vanguard_surge') > 0 && movesUsedThisRound <= 3 ? 2 : 1;
  const malletBonus =
    getStackCount(ownedPowerUps, 'heavy_mallet') > 0 && Math.random() < 0.25 * godMult ? 2 : 1;
  const chronoPierce = getStackCount(ownedPowerUps, 'chrono_citadel') > 0 ? 1 : 0;

  const allImpacted = new Set<string>([...toClear, ...adjacentHitSet]);
  for (const key of allImpacted) {
    const [r, c] = key.split(',').map(Number);
    const cell = grid[r][c];
    if (!cell) continue;

    if (cell.obstacle !== 'none') {
      const dmg =
        1 * vanguardDouble * malletBonus +
        syn.extraObstacleDamage +
        (cell.obstacle === 'boss_core' ? chronoPierce : 0);
      cell.obstacleHp -= dmg;
      if (cell.obstacle === 'boss_core') {
        bossHitsCount += dmg;
      }
      if (cell.obstacleHp <= 0) {
        if (cell.obstacle === 'frost' || cell.obstacle === 'stone') {
          obstaclesBrokenCount += 1;
        }
        cell.obstacle = 'none';
        cell.obstacleHp = 0;
        if (toClear.has(key)) {
          clearedByColor[cell.color] += 1;
          clearedCoords.push({ r, c });
          grid[r][c] = null;
        }
      }
    } else if (toClear.has(key)) {
      clearedByColor[cell.color] += 1;
      clearedCoords.push({ r, c });
      grid[r][c] = null;
    }
  }

  // Thermite Glaze (Uncommon): auto-cracks 1 obstacle every 2 moves
  if (
    cascadeDepth === 1 &&
    getStackCount(ownedPowerUps, 'frost_breaker') > 0 &&
    movesUsedThisRound % 2 === 0
  ) {
    for (let r = 0; r < GRID_SIZE; r++) {
      let broken = false;
      for (let c = 0; c < GRID_SIZE; c++) {
        const p = grid[r][c];
        if (p && (p.obstacle === 'frost' || p.obstacle === 'stone')) {
          p.obstacleHp -= 1;
          if (p.obstacleHp <= 0) {
            p.obstacle = 'none';
            p.obstacleHp = 0;
            obstaclesBrokenCount += 1;
          }
          broken = true;
          break;
        }
      }
      if (broken) break;
    }
  }

  // Spawn new special candies from 4/5/L/T matches
  for (const sp of specialSpawns) {
    grid[sp.coord.r][sp.coord.c] = createPiece(sp.color, sp.special, true);
  }

  // Gravity drop & refill
  const magnetStacks =
    getStackCount(ownedPowerUps, 'candy_magnet') +
    getStackCount(ownedPowerUps, 'prism_magnet') +
    (getStackCount(ownedPowerUps, 'eternal_cascade') > 0 && cascadeDepth >= 2 ? 2 : 0);

  for (let c = 0; c < GRID_SIZE; c++) {
    let writeRow = GRID_SIZE - 1;
    for (let r = GRID_SIZE - 1; r >= 0; r--) {
      const p = grid[r][c];
      if (p !== null) {
        if (p.obstacle === 'stone' || p.obstacle === 'boss_core') {
          writeRow = r - 1;
        } else {
          if (r !== writeRow) {
            // Find next non-immovable slot at or above writeRow
            while (
              writeRow > r &&
              grid[writeRow][c] !== null &&
              (grid[writeRow][c]!.obstacle === 'stone' || grid[writeRow][c]!.obstacle === 'boss_core')
            ) {
              writeRow--;
            }
            if (writeRow !== r && grid[writeRow][c] === null) {
              grid[writeRow][c] = { ...p, isNew: false };
              grid[r][c] = null;
            }
          }
          writeRow--;
        }
      }
    }

    // Refill empty slots from top
    for (let r = 0; r < GRID_SIZE; r++) {
      if (grid[r][c] === null) {
        let color = randomCandyColor(ownedPowerUps, roundConfig);

        // Gentle onboarding assist: during rounds 1-5, occasionally complete a
        // visible pair as candies refill. This increases satisfying cascades
        // without forcing a match on every refill or changing later-round odds.
        if (roundConfig.roundNumber <= 5 && Math.random() < 0.42) {
          const leftA = c >= 1 ? grid[r][c - 1] : null;
          const leftB = c >= 2 ? grid[r][c - 2] : null;
          const belowA = r + 1 < GRID_SIZE ? grid[r + 1][c] : null;
          const belowB = r + 2 < GRID_SIZE ? grid[r + 2][c] : null;
          const horizontalPair =
            leftA && leftB &&
            leftA.obstacle === 'none' && leftB.obstacle === 'none' &&
            leftA.color === leftB.color ? leftA.color : null;
          const verticalPair =
            belowA && belowB &&
            belowA.obstacle === 'none' && belowB.obstacle === 'none' &&
            belowA.color === belowB.color ? belowA.color : null;
          const assistedColor = horizontalPair || verticalPair;
          if (assistedColor) color = assistedColor;
        }

        // Candy Magnet / Eternal Cascade / Hyper-Polarized synergy attraction bias
        const magnetChance = Math.min(0.75, 0.14 * magnetStacks + syn.magnetBiasBonus);
        if ((magnetStacks > 0 || syn.magnetBiasBonus > 0) && Math.random() < magnetChance) {
          const neighborColor =
            (r + 1 < GRID_SIZE && grid[r + 1][c]?.color) ||
            (c > 0 && grid[r][c - 1]?.color) ||
            (c + 1 < GRID_SIZE && grid[r][c + 1]?.color);
          if (neighborColor && neighborColor !== 'star') {
            color = neighborColor;
          }
        }
        grid[r][c] = createPiece(color, rollFabricatedSpecial(ownedPowerUps), true);
      }
    }
  }

  // Boss behaviours resolve once per player move, after gravity and refill.
  if (cascadeDepth === 1 && roundConfig.isBoss) {
    if (roundConfig.modifier === 'boss_citadel' && movesUsedThisRound % 3 === 0) {
      let repairTarget: CandyPiece | null = null;
      for (let r = 0; r < GRID_SIZE && !repairTarget; r++) {
        for (let c = 0; c < GRID_SIZE; c++) {
          const cell = grid[r][c];
          if (cell?.obstacle === 'boss_core' && cell.obstacleHp < 3) {
            repairTarget = cell;
            break;
          }
        }
      }
      if (repairTarget) {
        repairTarget.obstacleHp += 1;
        calloutText = calloutText || 'CITADEL REINFORCES · CORE ARMOR RESTORED';
      }
    } else if (roundConfig.modifier === 'boss_mirror') {
      const candidates: Coord[] = [];
      for (let r = 1; r < GRID_SIZE - 1; r++) {
        for (let c = 1; c < GRID_SIZE - 1; c++) {
          const cell = grid[r][c];
          const mirror = grid[GRID_SIZE - 1 - r][GRID_SIZE - 1 - c];
          if (cell && mirror && cell.obstacle === 'none' && mirror.obstacle === 'none' && (r !== GRID_SIZE - 1 - r || c !== GRID_SIZE - 1 - c)) {
            candidates.push({ r, c });
          }
        }
      }
      if (candidates.length > 0) {
        const source = candidates[Math.floor(Math.random() * candidates.length)];
        const target = { r: GRID_SIZE - 1 - source.r, c: GRID_SIZE - 1 - source.c };
        const sourcePiece = grid[source.r][source.c];
        const targetPiece = grid[target.r][target.c];
        if (sourcePiece && targetPiece) {
          targetPiece.color = sourcePiece.color;
          calloutText = calloutText || 'MIRROR ECHO · CRYSTAL PATTERN COPIED';
        }
      }
    } else if (roundConfig.modifier === 'boss_tempest' && movesUsedThisRound % 3 === 0) {
      let fortified = false;
      const edgeCells: Coord[] = [];
      for (let c = 1; c < GRID_SIZE - 1; c++) {
        edgeCells.push({ r: 0, c }, { r: GRID_SIZE - 1, c });
      }
      for (let r = 1; r < GRID_SIZE - 1; r++) {
        edgeCells.push({ r, c: 0 }, { r, c: GRID_SIZE - 1 });
      }
      for (const coord of edgeCells) {
        const cell = grid[coord.r][coord.c];
        if (cell && cell.obstacle === 'none') {
          cell.obstacle = 'stone';
          cell.obstacleHp = 1;
          fortified = true;
          break;
        }
      }
      if (fortified) calloutText = calloutText || 'TEMPEST FORTIFICATION · NEW STONE BARRIER';
    }
  }

  // Rainbow Chain + Chromatic Magnetism synergy: harmonizes adjacent tiles to spark cascade
  if (syn.rainbowHarmonizeChance > 0 && Math.random() < syn.rainbowHarmonizeChance) {
    for (let h = 0; h < syn.rainbowHarmonizeCount; h++) {
      const r = 1 + Math.floor(Math.random() * (GRID_SIZE - 2));
      const c = 1 + Math.floor(Math.random() * (GRID_SIZE - 2));
      const center = grid[r][c];
      const right = grid[r][c + 1];
      if (center && right && center.obstacle === 'none' && right.obstacle === 'none') {
        right.color = center.color;
      }
    }
    if (!calloutText && hasSyn('syn_rainbow_magnet')) {
      calloutText = 'CHROMATIC MAGNETISM!';
    }
  }

  // Score calculation with Power-Up & Synergy multipliers
  const baseTileScore = clearedCoords.length * 60;
  const cascadeMult =
    1 +
    (cascadeDepth - 1) *
      (0.5 +
        getStackCount(ownedPowerUps, 'cascade_amp') * 0.35 * godMult +
        getStackCount(ownedPowerUps, 'chain_reaction') * 0.6 * godMult);

  const extraSweetStacks = getStackCount(ownedPowerUps, 'extra_sweet');
  const scoreBoost = 1 + extraSweetStacks * 0.25 * godMult * royalAmplify;

  const bossGoldMult =
    (roundConfig.isBoss || roundConfig.isElite) && getStackCount(ownedPowerUps, 'gold_standard') > 0
      ? 2
      : getStackCount(ownedPowerUps, 'gold_standard') > 0
      ? 1.35
      : 1;

  const stormSynergyMult =
    stormStacks > 0 && cascadeDepth >= 3 ? syn.stormScoreMultiplier : 1;

  const specialFlatBonus =
    specialBlastsTriggered *
    (getStackCount(ownedPowerUps, 'mint_precision') * 350 +
      syn.stripedFlatBonus +
      getStackCount(ownedPowerUps, 'caramel_wrap') * 450 +
      400);

  const citrusBonus =
    (clearedByColor.yellow > 0 || clearedByColor.orange > 0)
      ? getStackCount(ownedPowerUps, 'citrus_spark') * 120 * godMult
      : 0;

  const scoreEarned = Math.round(
    (baseTileScore * cascadeMult * scoreBoost * bossGoldMult * stormSynergyMult * vanguardDouble) +
      specialFlatBonus +
      citrusBonus
  );

  // XP earned
  const scholarStacks = getStackCount(ownedPowerUps, 'scholar_ration');
  const amethystBonus =
    clearedByColor.purple > 0 ? getStackCount(ownedPowerUps, 'amethyst_echo') * 0.15 : 0;
  const chronoXpBonus = getStackCount(ownedPowerUps, 'chrono_citadel') > 0 ? 0.5 : 0;
  const xpMult = 1 + scholarStacks * 0.2 * godMult + amethystBonus + chronoXpBonus;
  const xpEarned = Math.max(2, Math.round((clearedCoords.length * 1.3 + cascadeDepth * 4) * xpMult));

  // Time Distortion + Temporal Loop move refund check
  let moveRefunded = false;
  const tdStacks = getStackCount(ownedPowerUps, 'time_distortion');
  if (tdStacks > 0 && cascadeDepth >= 2) {
    const refundChance =
      0.22 * tdStacks * godMult + (cascadeDepth >= 3 ? syn.extraMoveRefundChance : 0);
    if (Math.random() < Math.min(0.75, refundChance)) {
      moveRefunded = true;
      calloutText = calloutText || 'TIME DISTORTION: +1 MOVE!';
    }
  }

  // Multiplayer disruptor calculation
  let disruptorOutgoing = 0;
  if (cascadeDepth >= 3) {
    disruptorOutgoing += 1 + getStackCount(ownedPowerUps, 'sabotage_payload');
  }
  if (specialBlastsTriggered >= 2) {
    disruptorOutgoing += 1;
  }

  // Eternal Cascade legend callout
  if (!legendaryTriggered && getStackCount(ownedPowerUps, 'eternal_cascade') > 0 && cascadeDepth >= 4) {
    legendaryTriggered = 'Eternal Cascade';
  }

  return {
    nextGrid: grid,
    clearedCoords,
    clearedByColor,
    specialsCreatedCount,
    obstaclesBrokenCount,
    bossHitsCount,
    scoreEarned,
    xpEarned,
    moveRefunded,
    legendaryTriggered,
    calloutText,
    disruptorOutgoing,
    specialBlastsTriggered,
  };
}

export function triggerRealityBreaker(grid: Grid): Grid {
  const next = cloneGrid(grid);
  // Build two guaranteed 5-match/4-match cluster rows and inject 2 Color Bombs
  const colors: CandyColor[] = ['red', 'blue', 'green', 'yellow'];
  for (let r = 0; r < GRID_SIZE; r++) {
    for (let c = 0; c < GRID_SIZE; c++) {
      const cell = next[r][c];
      if (cell && cell.obstacle === 'none') {
        if (r === 2 && c >= 1 && c <= 4) {
          cell.color = colors[0];
        } else if (r === 3 && c === 5) {
          cell.color = colors[0];
        } else if (r === 5 && c >= 2 && c <= 5) {
          cell.color = colors[1];
          if (c === 3) cell.special = 'wrapped';
        } else if (r === 4 && c === 1) {
          cell.color = colors[1];
        } else if ((r === 1 && c === 3) || (r === 6 && c === 4)) {
          cell.special = 'color_bomb';
        }
        cell.isNew = true;
      }
    }
  }
  return ensurePlayableBoard(next).grid;
}

export function injectDisruptorObstacles(
  grid: Grid,
  count: number,
  ownedPowerUps: OwnedPowerUp[]
): { grid: Grid; deflected: boolean } {
  const glazedStacks = getStackCount(ownedPowerUps, 'glazed_armor');
  if (glazedStacks > 0 && Math.random() < Math.min(0.8, 0.3 * glazedStacks)) {
    return { grid, deflected: true };
  }
  const next = cloneGrid(grid);
  let placed = 0;
  for (let attempt = 0; attempt < 30 && placed < count; attempt++) {
    const r = Math.floor(Math.random() * GRID_SIZE);
    const c = Math.floor(Math.random() * GRID_SIZE);
    const p = next[r][c];
    if (p && p.obstacle === 'none' && p.special === 'none') {
      p.obstacle = 'frost';
      p.obstacleHp = 1;
      placed++;
    }
  }
  return { grid: ensurePlayableBoard(next).grid, deflected: false };
}

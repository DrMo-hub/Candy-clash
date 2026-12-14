import { OwnedPowerUp } from '../types/game';

export interface DoctrineDef {
  id: string;
  name: string;
  callsign: string;
  description: string;
  tacticalBonus: string;
  startingMoves: number;
  startingPowerUps: string[];
  accent: string;
}

export const DOCTRINES: DoctrineDef[] = [
  {
    id: 'vanguard',
    name: 'Vanguard Protocol',
    callsign: 'FRONTLINE',
    description: 'A durable opening built to break fortified lanes and survive pressure.',
    tacticalBonus: '+2 opening moves · Sugar Mallet · Glazed Plating',
    startingMoves: 2,
    startingPowerUps: ['heavy_mallet', 'glazed_armor'],
    accent: 'cyan',
  },
  {
    id: 'artificer',
    name: 'Prism Artificer',
    callsign: 'ENGINEER',
    description: 'Starts with offensive ordnance and improved striped-candy control.',
    tacticalBonus: 'Opening Salvo · Mint Precision',
    startingMoves: 0,
    startingPowerUps: ['opening_salvo', 'mint_precision'],
    accent: 'violet',
  },
  {
    id: 'navigator',
    name: 'Star Navigator',
    callsign: 'PATHFINDER',
    description: 'A precision build that seeks rare Star crystals and reduces mission pressure.',
    tacticalBonus: '+1 opening move · Starlight Pouch · Golden Compass',
    startingMoves: 1,
    startingPowerUps: ['star_collector', 'golden_compass'],
    accent: 'amber',
  },
  {
    id: 'quartermaster',
    name: 'Quartermaster Corps',
    callsign: 'LOGISTICS',
    description: 'A resource-focused build that attracts cascades and funds future upgrades.',
    tacticalBonus: '+1 opening move · Quartermaster Mint · Candy Magnet',
    startingMoves: 1,
    startingPowerUps: ['coin_mint', 'candy_magnet'],
    accent: 'emerald',
  },
];

export function getDoctrineById(id: string): DoctrineDef {
  return DOCTRINES.find((doctrine) => doctrine.id === id) || DOCTRINES[0];
}

export function createDoctrineLoadout(id: string): OwnedPowerUp[] {
  return getDoctrineById(id).startingPowerUps.map((defId) => ({ defId, stacks: 1 }));
}

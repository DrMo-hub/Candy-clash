import React from 'react';
import { Target } from 'lucide-react';
import { CandyColor, CandyPiece as CandyPieceType, CandySkinId, RoundObjective } from '../types/game';
import { CandyPiece } from './CandyPiece';

interface ObjectiveIconProps {
  objective: RoundObjective;
  skin: CandySkinId;
}

function previewPiece(
  id: string,
  color: CandyColor,
  obstacle: CandyPieceType['obstacle'] = 'none',
  special: CandyPieceType['special'] = 'none'
): CandyPieceType {
  return {
    id,
    color,
    special,
    obstacle,
    obstacleHp: obstacle === 'boss_core' ? 3 : obstacle === 'stone' ? 2 : 0,
    expression: 'idle',
  };
}

function CandyPreview({ piece, skin }: { piece: CandyPieceType; skin: CandySkinId }) {
  return (
    <div className="h-8 w-8 shrink-0">
      <CandyPiece piece={piece} skin={skin} selected={false} />
    </div>
  );
}

export const ObjectiveIcon: React.FC<ObjectiveIconProps> = ({ objective, skin }) => {
  const label = objective.label;

  if (objective.kind === 'collect_color' || objective.kind === 'destroy_color') {
    const color = objective.targetColor ?? 'red';
    return (
      <span role="img" aria-label={label} title={label} className="inline-flex h-9 w-9 shrink-0 items-center justify-center">
        <CandyPreview piece={previewPiece(`objective-${objective.id}`, color)} skin={skin} />
      </span>
    );
  }

  if (objective.kind === 'collect_stars') {
    return (
      <span role="img" aria-label="Star candy" title="Star candy" className="inline-flex h-9 w-9 shrink-0 items-center justify-center">
        <CandyPreview piece={previewPiece(`objective-${objective.id}`, 'star')} skin={skin} />
      </span>
    );
  }

  if (objective.kind === 'destroy_obstacles') {
    return (
      <span role="img" aria-label="Frost and stone tiles" title="Frost and stone tiles" className="inline-flex items-center gap-0.5">
        <CandyPreview piece={previewPiece(`objective-${objective.id}-frost`, 'blue', 'frost')} skin={skin} />
        <CandyPreview piece={previewPiece(`objective-${objective.id}-stone`, 'orange', 'stone')} skin={skin} />
      </span>
    );
  }

  if (objective.kind === 'create_specials') {
    return (
      <span role="img" aria-label="Special candies" title="Special candies" className="inline-flex items-center gap-0.5">
        <CandyPreview piece={previewPiece(`objective-${objective.id}-striped`, 'blue', 'none', 'striped_h')} skin={skin} />
        <CandyPreview piece={previewPiece(`objective-${objective.id}-wrapped`, 'purple', 'none', 'wrapped')} skin={skin} />
      </span>
    );
  }

  if (objective.kind === 'boss_encounter') {
    return (
      <span role="img" aria-label="Boss core" title="Boss core" className="inline-flex h-9 w-9 shrink-0 items-center justify-center">
        <CandyPreview piece={previewPiece(`objective-${objective.id}`, 'red', 'boss_core')} skin={skin} />
      </span>
    );
  }

  return (
    <span role="img" aria-label="Score target" title="Score target" className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-amber-400/10 text-amber-300">
      <Target className="h-6 w-6" />
    </span>
  );
};

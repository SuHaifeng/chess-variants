import type { Color, PieceType } from '../engine/types';
import { PIECE_GLYPHS, PIECE_NAMES } from './pieces';

interface Props {
  color: Color;
  choices: PieceType[];
  onPick(type: PieceType): void;
  onCancel(): void;
}

export function PromotionPicker({ color, choices, onPick, onCancel }: Props) {
  return (
    <div className="overlay" onClick={onCancel}>
      <div className="promotion" onClick={(e) => e.stopPropagation()} role="dialog" aria-label="Choose promotion piece">
        {choices.map((t) => (
          <button key={t} className={`piece ${color === 'w' ? 'white' : 'black'}`} title={PIECE_NAMES[t]} onClick={() => onPick(t)}>
            {PIECE_GLYPHS[t]}
          </button>
        ))}
      </div>
    </div>
  );
}

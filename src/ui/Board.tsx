import { useState } from 'react';
import { findKing } from '../engine/movegen';
import { FILES, squareAt, squareName } from '../engine/squares';
import type { Color, Move, PieceType, Position, Square } from '../engine/types';
import { PIECE_GLYPHS, PIECE_NAMES } from './pieces';
import { PromotionPicker } from './PromotionPicker';

interface BoardProps {
  position: Position;
  /** Legal moves for the side to move; empty when the user may not move. */
  legalMoves: Move[];
  orientation: Color;
  lastMove?: Move;
  inCheck: boolean;
  onMove(move: Move): void;
}

/**
 * Interactive board: click a piece then a target square, or drag and drop.
 * The board never decides legality itself; it only offers moves from `legalMoves`.
 */
export function Board({ position, legalMoves, orientation, lastMove, inCheck, onMove }: BoardProps) {
  const [selected, setSelected] = useState<Square | null>(null);
  const [pendingPromotion, setPendingPromotion] = useState<Move[] | null>(null);

  const targets = selected === null ? [] : legalMoves.filter((m) => m.from === selected);
  const checkedKing = inCheck ? findKing(position, position.turn) : null;

  const tryMove = (from: Square, to: Square): boolean => {
    const candidates = legalMoves.filter((m) => m.from === from && m.to === to);
    if (candidates.length === 0) return false;
    if (candidates.length > 1 && candidates.every((m) => m.promotion)) {
      setPendingPromotion(candidates);
    } else {
      onMove(candidates[0]);
    }
    setSelected(null);
    return true;
  };

  const handleSquareClick = (sq: Square) => {
    if (pendingPromotion) return;
    if (selected !== null && tryMove(selected, sq)) return;
    const piece = position.board[sq];
    const movable = piece && legalMoves.some((m) => m.from === sq);
    setSelected(movable && selected !== sq ? sq : null);
  };

  const ranks = orientation === 'w' ? [7, 6, 5, 4, 3, 2, 1, 0] : [0, 1, 2, 3, 4, 5, 6, 7];
  const files = orientation === 'w' ? [0, 1, 2, 3, 4, 5, 6, 7] : [7, 6, 5, 4, 3, 2, 1, 0];

  return (
    <div className="board-wrap">
      <div className="board" role="grid" aria-label="Chess board">
        {ranks.map((rank, ri) =>
          files.map((file, fi) => {
            const sq = squareAt(file, rank);
            const piece = position.board[sq];
            const light = (file + rank) % 2 === 1;
            const target = targets.find((m) => m.to === sq);
            const classes = [
              'square',
              light ? 'light' : 'dark',
              selected === sq && 'selected',
              lastMove && (lastMove.from === sq || lastMove.to === sq) && 'last-move',
              checkedKing === sq && 'in-check',
            ]
              .filter(Boolean)
              .join(' ');
            const draggable = !!piece && legalMoves.some((m) => m.from === sq);
            return (
              <div
                key={sq}
                className={classes}
                data-square={squareName(sq)}
                onClick={() => handleSquareClick(sq)}
                onDragOver={(e) => e.preventDefault()}
                onDrop={(e) => {
                  e.preventDefault();
                  const from = Number(e.dataTransfer.getData('text/plain'));
                  if (!Number.isNaN(from)) tryMove(from, sq);
                }}
              >
                {fi === 0 && <span className="coord rank">{rank + 1}</span>}
                {ri === 7 && <span className="coord file">{FILES[file]}</span>}
                {piece && (
                  <span
                    className={`piece ${piece.color === 'w' ? 'white' : 'black'}`}
                    draggable={draggable}
                    aria-label={`${piece.color === 'w' ? 'white' : 'black'} ${PIECE_NAMES[piece.type]}`}
                    onDragStart={(e) => {
                      e.dataTransfer.setData('text/plain', String(sq));
                      setSelected(sq);
                    }}
                  >
                    {PIECE_GLYPHS[piece.type]}
                  </span>
                )}
                {target && <span className={target.captured ? 'hint capture' : 'hint'} />}
              </div>
            );
          }),
        )}
      </div>
      {pendingPromotion && (
        <PromotionPicker
          color={position.turn}
          choices={pendingPromotion.map((m) => m.promotion as PieceType)}
          onPick={(type) => {
            const move = pendingPromotion.find((m) => m.promotion === type);
            setPendingPromotion(null);
            if (move) onMove(move);
          }}
          onCancel={() => setPendingPromotion(null)}
        />
      )}
    </div>
  );
}

import { isInsufficientMaterial } from '../engine/draws';
import { parseFen, STANDARD_START_FEN } from '../engine/fen';
import { applyMove, isInCheck, legalMoves } from '../engine/movegen';
import { opposite, type GameOutcome, type Move, type Position } from '../engine/types';
import type { OutcomeContext, Variant } from './types';

/**
 * Standard FIDE chess.
 *
 * Draw handling is automatic (no claims): threefold repetition and the
 * 50-move rule end the game as soon as they occur.
 */
export class ClassicVariant implements Variant {
  readonly id = 'classic' as const;
  readonly name = 'Classic';
  readonly description = 'Standard chess with the usual FIDE rules.';

  startPosition(): Position {
    return parseFen(STANDARD_START_FEN);
  }

  legalMoves(pos: Position): Move[] {
    return legalMoves(pos);
  }

  applyMove(pos: Position, move: Move): Position {
    return applyMove(pos, move);
  }

  isInCheck(pos: Position): boolean {
    return isInCheck(pos, pos.turn);
  }

  outcome(pos: Position, ctx: OutcomeContext): GameOutcome | null {
    if (this.legalMoves(pos).length === 0) {
      if (this.isInCheck(pos)) {
        const winner = opposite(pos.turn);
        return { result: winner === 'w' ? '1-0' : '0-1', reason: 'checkmate', winner };
      }
      return { result: '1/2-1/2', reason: 'stalemate', winner: null };
    }
    if (isInsufficientMaterial(pos)) return { result: '1/2-1/2', reason: 'insufficient-material', winner: null };
    if (ctx.repetitions >= 3) return { result: '1/2-1/2', reason: 'threefold-repetition', winner: null };
    if (pos.halfmoveClock >= 100) return { result: '1/2-1/2', reason: 'fifty-move-rule', winner: null };
    return null;
  }
}

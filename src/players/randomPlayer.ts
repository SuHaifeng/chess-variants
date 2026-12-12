import type { Move, Position } from '../engine/types';
import type { Variant } from '../variants/types';
import type { MoveSource } from './types';

/**
 * Placeholder computer opponent: plays a uniformly random legal move after a
 * short delay. Works for any variant because it only uses the Variant API.
 */
export class RandomPlayer implements MoveSource {
  readonly name = 'Random mover';

  constructor(private readonly delayMs = 400) {}

  chooseMove(position: Position, variant: Variant, signal: AbortSignal): Promise<Move> {
    return new Promise((resolve, reject) => {
      const moves = variant.legalMoves(position);
      if (moves.length === 0) {
        reject(new Error('No legal moves'));
        return;
      }
      const timer = setTimeout(() => resolve(moves[Math.floor(Math.random() * moves.length)]), this.delayMs);
      signal.addEventListener('abort', () => {
        clearTimeout(timer);
        reject(new DOMException('Aborted', 'AbortError'));
      });
    });
  }
}

import type { Move, Position } from '../engine/types';
import type { Variant } from '../variants/types';

/**
 * Anything that can pick a move: a local human (driven by the UI), a bot,
 * an external engine, or a remote opponent.
 */
export interface MoveSource {
  readonly name: string;
  /**
   * Resolves with a legal move for `position`. Implementations should reject
   * with an AbortError when `signal` is aborted (new game, undo, etc.).
   */
  chooseMove(position: Position, variant: Variant, signal: AbortSignal): Promise<Move>;
}

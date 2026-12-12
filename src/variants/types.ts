import type { NotationRules } from '../engine/notation';
import type { GameOutcome, Move, Position } from '../engine/types';

export type VariantId = 'classic' | 'antichess' | 'chess960' | 'bughouse' | 'crazyhouse' | 'king-of-the-hill';

/** Facts about the game so far that a single Position does not contain. */
export interface OutcomeContext {
  /** How many times the current position (by repetition key) has occurred, including now. */
  repetitions: number;
}

/**
 * A rule set. The Game, the UI and (eventually) AI players and the server only
 * talk to rules through this interface, so adding a variant should not require
 * touching them unless the variant needs genuinely new state.
 */
export interface Variant extends NotationRules {
  readonly id: VariantId;
  readonly name: string;
  readonly description: string;

  /** Initial position. Variants with randomized setups may return a different one each call. */
  startPosition(): Position;
  legalMoves(pos: Position): Move[];
  applyMove(pos: Position, move: Move): Position;
  /** Whether the side to move is in check (variants without check return false). */
  isInCheck(pos: Position): boolean;
  /** Returns the outcome if the game is over in `pos`, otherwise null. */
  outcome(pos: Position, ctx: OutcomeContext): GameOutcome | null;
}

export interface VariantInfo {
  id: VariantId;
  name: string;
  description: string;
  status: 'available' | 'planned';
}

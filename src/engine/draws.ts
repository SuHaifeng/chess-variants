import { castlingToFen, placementToFen } from './fen';
import { isLightSquare } from './squares';
import type { Move, Position } from './types';

/**
 * Key used for repetition detection: placement, side to move, castling rights and
 * the en-passant square, but only when an en-passant capture is actually available
 * (per FIDE, a position is "the same" only if the same moves are possible).
 */
export function repetitionKey(pos: Position, legal: Move[]): string {
  const epMatters = pos.epSquare !== null && legal.some((m) => m.kind === 'en-passant');
  return [placementToFen(pos.board), pos.turn, castlingToFen(pos.castling), epMatters ? pos.epSquare : '-'].join(' ');
}

/**
 * Dead-position detection for the common cases: K v K, K+minor v K,
 * and K+B v K+B with all bishops on the same square color.
 */
export function isInsufficientMaterial(pos: Position): boolean {
  const others: { type: string; sq: number }[] = [];
  for (let sq = 0; sq < 64; sq++) {
    const p = pos.board[sq];
    if (p && p.type !== 'k') others.push({ type: p.type, sq });
  }
  if (others.length === 0) return true;
  if (others.length === 1) return others[0].type === 'n' || others[0].type === 'b';
  if (others.every((o) => o.type === 'b')) {
    const light = others.map((o) => isLightSquare(o.sq));
    return light.every((l) => l === light[0]);
  }
  return false;
}

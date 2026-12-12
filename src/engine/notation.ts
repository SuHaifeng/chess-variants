import { applyMove } from './movegen';
import { fileOf, parseSquare, rankOf, squareName } from './squares';
import type { Move, PieceType, Position } from './types';

/**
 * The minimum a notation routine needs from a rule set. Both the classic rules
 * and any variant satisfy this, which keeps SAN correct per variant
 * (e.g. a variant without check never appends "+").
 */
export interface NotationRules {
  legalMoves(pos: Position): Move[];
  isInCheck(pos: Position): boolean;
}

/** Long algebraic / UCI form, e.g. "e2e4", "e7e8q". */
export function toUci(move: Move): string {
  return squareName(move.from) + squareName(move.to) + (move.promotion ?? '');
}

export function fromUci(pos: Position, uci: string, rules: NotationRules): Move | null {
  if (!/^[a-h][1-8][a-h][1-8][qrbnk]?$/.test(uci)) return null;
  const from = parseSquare(uci.slice(0, 2));
  const to = parseSquare(uci.slice(2, 4));
  const promotion = (uci[4] as PieceType | undefined) ?? undefined;
  return rules.legalMoves(pos).find((m) => m.from === from && m.to === to && m.promotion === promotion) ?? null;
}

/** Standard Algebraic Notation for a legal move in `pos`. */
export function toSan(pos: Position, move: Move, rules: NotationRules): string {
  let san: string;
  if (move.kind === 'castle-king') {
    san = 'O-O';
  } else if (move.kind === 'castle-queen') {
    san = 'O-O-O';
  } else {
    const capture = move.captured !== undefined;
    if (move.piece === 'p') {
      san = (capture ? squareName(move.from)[0] + 'x' : '') + squareName(move.to);
      if (move.promotion) san += '=' + move.promotion.toUpperCase();
    } else {
      // Disambiguate against other pieces of the same type that can reach the same square.
      const rivals = rules
        .legalMoves(pos)
        .filter((m) => m.piece === move.piece && m.to === move.to && m.from !== move.from);
      let disambig = '';
      if (rivals.length > 0) {
        const sameFile = rivals.some((m) => fileOf(m.from) === fileOf(move.from));
        const sameRank = rivals.some((m) => rankOf(m.from) === rankOf(move.from));
        const from = squareName(move.from);
        if (!sameFile) disambig = from[0];
        else if (!sameRank) disambig = from[1];
        else disambig = from;
      }
      san = move.piece.toUpperCase() + disambig + (capture ? 'x' : '') + squareName(move.to);
    }
  }

  const after = applyMove(pos, move);
  if (rules.isInCheck(after)) {
    san += rules.legalMoves(after).length === 0 ? '#' : '+';
  }
  return san;
}

/** Strip check/mate markers and annotation glyphs so SAN can be compared loosely. */
function normalizeSan(san: string): string {
  return san.replace(/[+#?!]+$/g, '').replace(/^0-0-0$/, 'O-O-O').replace(/^0-0$/, 'O-O');
}

/** Finds the legal move matching a SAN string, or null. */
export function fromSan(pos: Position, san: string, rules: NotationRules): Move | null {
  const wanted = normalizeSan(san.trim());
  for (const m of rules.legalMoves(pos)) {
    if (normalizeSan(toSan(pos, m, rules)) === wanted) return m;
  }
  return null;
}

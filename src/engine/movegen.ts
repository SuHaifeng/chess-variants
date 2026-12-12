import { fileOf, onBoard, rankOf, squareAt } from './squares';
import { opposite, type Color, type Move, type PieceType, type Position, type Square } from './types';

/**
 * Move generation for the standard piece set.
 *
 * Variants build on these primitives: `pseudoLegalMoves` knows how pieces move,
 * `isSquareAttacked` / `isInCheck` know about attacks, and `applyMove` knows how
 * to update a Position. Classic legality ("don't leave your king in check") is
 * layered on top in `legalMoves` and can be replaced by a variant.
 */

const KNIGHT_DELTAS: ReadonlyArray<[number, number]> = [
  [1, 2], [2, 1], [2, -1], [1, -2], [-1, -2], [-2, -1], [-2, 1], [-1, 2],
];
const KING_DELTAS: ReadonlyArray<[number, number]> = [
  [1, 0], [1, 1], [0, 1], [-1, 1], [-1, 0], [-1, -1], [0, -1], [1, -1],
];
const BISHOP_DIRS: ReadonlyArray<[number, number]> = [[1, 1], [1, -1], [-1, 1], [-1, -1]];
const ROOK_DIRS: ReadonlyArray<[number, number]> = [[1, 0], [-1, 0], [0, 1], [0, -1]];

export const DEFAULT_PROMOTIONS: ReadonlyArray<PieceType> = ['q', 'r', 'b', 'n'];

export interface MoveGenOptions {
  /** Pieces a pawn may promote to. */
  promotionPieces?: ReadonlyArray<PieceType>;
  /** Whether castling moves are generated at all. */
  allowCastling?: boolean;
}

function pushStepMoves(
  pos: Position,
  from: Square,
  deltas: ReadonlyArray<[number, number]>,
  piece: PieceType,
  out: Move[],
): void {
  const color = pos.turn;
  const f = fileOf(from);
  const r = rankOf(from);
  for (const [df, dr] of deltas) {
    const nf = f + df;
    const nr = r + dr;
    if (!onBoard(nf, nr)) continue;
    const to = squareAt(nf, nr);
    const target = pos.board[to];
    if (!target) out.push({ from, to, piece, color, kind: 'normal' });
    else if (target.color !== color) out.push({ from, to, piece, color, kind: 'normal', captured: target.type });
  }
}

function pushSlidingMoves(
  pos: Position,
  from: Square,
  dirs: ReadonlyArray<[number, number]>,
  piece: PieceType,
  out: Move[],
): void {
  const color = pos.turn;
  for (const [df, dr] of dirs) {
    let nf = fileOf(from) + df;
    let nr = rankOf(from) + dr;
    while (onBoard(nf, nr)) {
      const to = squareAt(nf, nr);
      const target = pos.board[to];
      if (!target) {
        out.push({ from, to, piece, color, kind: 'normal' });
      } else {
        if (target.color !== color) out.push({ from, to, piece, color, kind: 'normal', captured: target.type });
        break;
      }
      nf += df;
      nr += dr;
    }
  }
}

function pushPawnMoves(pos: Position, from: Square, promotions: ReadonlyArray<PieceType>, out: Move[]): void {
  const color = pos.turn;
  const dir = color === 'w' ? 1 : -1;
  const startRank = color === 'w' ? 1 : 6;
  const lastRank = color === 'w' ? 7 : 0;
  const f = fileOf(from);
  const r = rankOf(from);

  const add = (to: Square, kind: Move['kind'], captured?: PieceType) => {
    if (rankOf(to) === lastRank) {
      for (const promotion of promotions) out.push({ from, to, piece: 'p', color, kind, captured, promotion });
    } else {
      out.push({ from, to, piece: 'p', color, kind, captured });
    }
  };

  const one = squareAt(f, r + dir);
  if (onBoard(f, r + dir) && !pos.board[one]) {
    add(one, 'normal');
    const two = squareAt(f, r + 2 * dir);
    if (r === startRank && !pos.board[two]) out.push({ from, to: two, piece: 'p', color, kind: 'double-push' });
  }

  for (const df of [-1, 1]) {
    const nf = f + df;
    const nr = r + dir;
    if (!onBoard(nf, nr)) continue;
    const to = squareAt(nf, nr);
    const target = pos.board[to];
    if (target && target.color !== color) add(to, 'normal', target.type);
    else if (to === pos.epSquare) out.push({ from, to, piece: 'p', color, kind: 'en-passant', captured: 'p' });
  }
}

/**
 * Standard castling: king on e1/e8, rook on h- or a-file, squares between empty,
 * king not in check and not passing through or landing on an attacked square.
 *
 * NOTE: this assumes the classic starting squares. Chess960 castling needs the
 * king/rook start files to come from the position instead.
 */
function pushCastlingMoves(pos: Position, out: Move[]): void {
  const color = pos.turn;
  const enemy = opposite(color);
  const back = color === 'w' ? 0 : 7;
  const kingSq = squareAt(4, back);
  const king = pos.board[kingSq];
  if (!king || king.type !== 'k' || king.color !== color) return;
  if (isSquareAttacked(pos, kingSq, enemy)) return;

  const canK = color === 'w' ? pos.castling.wk : pos.castling.bk;
  const canQ = color === 'w' ? pos.castling.wq : pos.castling.bq;

  const rookAt = (file: number) => {
    const p = pos.board[squareAt(file, back)];
    return p !== null && p.type === 'r' && p.color === color;
  };
  const empty = (file: number) => !pos.board[squareAt(file, back)];
  const safe = (file: number) => !isSquareAttacked(pos, squareAt(file, back), enemy);

  if (canK && rookAt(7) && empty(5) && empty(6) && safe(5) && safe(6)) {
    out.push({ from: kingSq, to: squareAt(6, back), piece: 'k', color, kind: 'castle-king' });
  }
  if (canQ && rookAt(0) && empty(1) && empty(2) && empty(3) && safe(3) && safe(2)) {
    out.push({ from: kingSq, to: squareAt(2, back), piece: 'k', color, kind: 'castle-queen' });
  }
}

/** All moves obeying piece movement rules, ignoring whether the king is left in check. */
export function pseudoLegalMoves(pos: Position, options: MoveGenOptions = {}): Move[] {
  const promotions = options.promotionPieces ?? DEFAULT_PROMOTIONS;
  const out: Move[] = [];
  for (let sq = 0; sq < 64; sq++) {
    const p = pos.board[sq];
    if (!p || p.color !== pos.turn) continue;
    switch (p.type) {
      case 'p': pushPawnMoves(pos, sq, promotions, out); break;
      case 'n': pushStepMoves(pos, sq, KNIGHT_DELTAS, 'n', out); break;
      case 'b': pushSlidingMoves(pos, sq, BISHOP_DIRS, 'b', out); break;
      case 'r': pushSlidingMoves(pos, sq, ROOK_DIRS, 'r', out); break;
      case 'q': pushSlidingMoves(pos, sq, [...BISHOP_DIRS, ...ROOK_DIRS], 'q', out); break;
      case 'k': pushStepMoves(pos, sq, KING_DELTAS, 'k', out); break;
    }
  }
  if (options.allowCastling !== false) pushCastlingMoves(pos, out);
  return out;
}

/** True if any piece of `by` attacks `sq`. */
export function isSquareAttacked(pos: Position, sq: Square, by: Color): boolean {
  const f = fileOf(sq);
  const r = rankOf(sq);
  const at = (nf: number, nr: number) => (onBoard(nf, nr) ? pos.board[squareAt(nf, nr)] : null);

  // Pawns: a white pawn attacks diagonally upward, so look one rank *below* sq.
  const pawnRank = by === 'w' ? r - 1 : r + 1;
  for (const df of [-1, 1]) {
    const p = at(f + df, pawnRank);
    if (p && p.color === by && p.type === 'p') return true;
  }
  for (const [df, dr] of KNIGHT_DELTAS) {
    const p = at(f + df, r + dr);
    if (p && p.color === by && p.type === 'n') return true;
  }
  for (const [df, dr] of KING_DELTAS) {
    const p = at(f + df, r + dr);
    if (p && p.color === by && p.type === 'k') return true;
  }
  const slide = (dirs: ReadonlyArray<[number, number]>, types: PieceType[]) => {
    for (const [df, dr] of dirs) {
      let nf = f + df;
      let nr = r + dr;
      while (onBoard(nf, nr)) {
        const p = pos.board[squareAt(nf, nr)];
        if (p) {
          if (p.color === by && types.includes(p.type)) return true;
          break;
        }
        nf += df;
        nr += dr;
      }
    }
    return false;
  };
  return slide(BISHOP_DIRS, ['b', 'q']) || slide(ROOK_DIRS, ['r', 'q']);
}

export function findKing(pos: Position, color: Color): Square | null {
  for (let sq = 0; sq < 64; sq++) {
    const p = pos.board[sq];
    if (p && p.type === 'k' && p.color === color) return sq;
  }
  return null;
}

export function isInCheck(pos: Position, color: Color = pos.turn): boolean {
  const k = findKing(pos, color);
  return k !== null && isSquareAttacked(pos, k, opposite(color));
}

/** Returns the position after `move`. Does not check legality. */
export function applyMove(pos: Position, move: Move): Position {
  const board = pos.board.slice();
  const color = pos.turn;
  const back = color === 'w' ? 0 : 7;

  board[move.from] = null;
  board[move.to] = { color, type: move.promotion ?? move.piece };

  if (move.kind === 'en-passant') {
    board[squareAt(fileOf(move.to), rankOf(move.from))] = null;
  } else if (move.kind === 'castle-king') {
    board[squareAt(7, back)] = null;
    board[squareAt(5, back)] = { color, type: 'r' };
  } else if (move.kind === 'castle-queen') {
    board[squareAt(0, back)] = null;
    board[squareAt(3, back)] = { color, type: 'r' };
  }

  const castling = { ...pos.castling };
  if (move.piece === 'k') {
    if (color === 'w') castling.wk = castling.wq = false;
    else castling.bk = castling.bq = false;
  }
  // Any move from or to a rook's home square removes that right.
  for (const sq of [move.from, move.to]) {
    if (sq === 0) castling.wq = false;
    if (sq === 7) castling.wk = false;
    if (sq === 56) castling.bq = false;
    if (sq === 63) castling.bk = false;
  }

  const epSquare = move.kind === 'double-push' ? (move.from + move.to) / 2 : null;
  const resetsClock = move.piece === 'p' || move.captured !== undefined;

  return {
    board,
    turn: opposite(color),
    castling,
    epSquare,
    halfmoveClock: resetsClock ? 0 : pos.halfmoveClock + 1,
    fullmoveNumber: color === 'b' ? pos.fullmoveNumber + 1 : pos.fullmoveNumber,
  };
}

/** Classic legality: pseudo-legal moves that don't leave the mover's own king in check. */
export function legalMoves(pos: Position, options: MoveGenOptions = {}): Move[] {
  return pseudoLegalMoves(pos, options).filter((m) => !isInCheck(applyMove(pos, m), pos.turn));
}

export function movesEqual(a: Move, b: Move): boolean {
  return a.from === b.from && a.to === b.to && a.promotion === b.promotion;
}

/**
 * Core chess data types shared by every variant.
 *
 * Squares are numbered 0..63 with a1 = 0, b1 = 1, ..., h1 = 7, a2 = 8, ..., h8 = 63.
 * `file = sq & 7`, `rank = sq >> 3`.
 */

export type Color = 'w' | 'b';
export type PieceType = 'p' | 'n' | 'b' | 'r' | 'q' | 'k';
export type Square = number;

export interface Piece {
  color: Color;
  type: PieceType;
}

export interface CastlingRights {
  /** White may castle king side (O-O). */
  wk: boolean;
  /** White may castle queen side (O-O-O). */
  wq: boolean;
  bk: boolean;
  bq: boolean;
}

/**
 * A complete, immutable snapshot of a single board.
 * Engine functions never mutate a Position; they return a new one.
 */
export interface Position {
  board: ReadonlyArray<Piece | null>;
  turn: Color;
  castling: CastlingRights;
  /** Square a pawn may capture onto en passant, or null. */
  epSquare: Square | null;
  /** Plies since the last capture or pawn move (for the 50-move rule). */
  halfmoveClock: number;
  /** Starts at 1 and increments after Black moves. */
  fullmoveNumber: number;
}

export type MoveKind = 'normal' | 'double-push' | 'en-passant' | 'castle-king' | 'castle-queen';

export interface Move {
  from: Square;
  to: Square;
  piece: PieceType;
  color: Color;
  kind: MoveKind;
  /** Type of the captured piece, if any (the pawn for en passant). */
  captured?: PieceType;
  promotion?: PieceType;
}

export type GameResult = '1-0' | '0-1' | '1/2-1/2';

export type TerminationReason =
  | 'checkmate'
  | 'stalemate'
  | 'insufficient-material'
  | 'threefold-repetition'
  | 'fifty-move-rule'
  | 'resignation'
  | 'agreement'
  | 'timeout'
  | 'variant-win';

export interface GameOutcome {
  result: GameResult;
  reason: TerminationReason;
  winner: Color | null;
}

export const opposite = (c: Color): Color => (c === 'w' ? 'b' : 'w');

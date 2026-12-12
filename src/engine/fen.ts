import { parseSquare, squareAt, squareName } from './squares';
import type { CastlingRights, Color, Piece, PieceType, Position } from './types';

export const STANDARD_START_FEN = 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1';

const PIECE_CHARS = 'pnbrqk';

export function pieceToChar(p: Piece): string {
  return p.color === 'w' ? p.type.toUpperCase() : p.type;
}

export function charToPiece(ch: string): Piece {
  const lower = ch.toLowerCase();
  if (!PIECE_CHARS.includes(lower)) throw new Error(`Invalid piece character: ${ch}`);
  return { color: ch === lower ? 'b' : 'w', type: lower as PieceType };
}

/**
 * Parses standard FEN. Castling uses the classic KQkq notation only;
 * Shredder-FEN / X-FEN (needed for Chess960) is not supported yet.
 */
export function parseFen(fen: string): Position {
  const parts = fen.trim().split(/\s+/);
  if (parts.length < 4) throw new Error(`FEN needs at least 4 fields: ${fen}`);
  const [placement, turnStr, castlingStr, epStr, halfStr = '0', fullStr = '1'] = parts;

  const rows = placement.split('/');
  if (rows.length !== 8) throw new Error(`FEN placement must have 8 ranks: ${placement}`);
  const board: (Piece | null)[] = new Array(64).fill(null);
  rows.forEach((row, i) => {
    const rank = 7 - i;
    let file = 0;
    for (const ch of row) {
      if (/[1-8]/.test(ch)) {
        file += Number(ch);
      } else {
        if (file > 7) throw new Error(`FEN rank overflow: ${row}`);
        board[squareAt(file, rank)] = charToPiece(ch);
        file += 1;
      }
    }
    if (file !== 8) throw new Error(`FEN rank does not have 8 files: ${row}`);
  });

  if (turnStr !== 'w' && turnStr !== 'b') throw new Error(`Invalid side to move: ${turnStr}`);

  if (!/^(-|[KQkq]{1,4})$/.test(castlingStr)) throw new Error(`Invalid castling field: ${castlingStr}`);
  const castling: CastlingRights = {
    wk: castlingStr.includes('K'),
    wq: castlingStr.includes('Q'),
    bk: castlingStr.includes('k'),
    bq: castlingStr.includes('q'),
  };

  const epSquare = epStr === '-' ? null : parseSquare(epStr);
  const halfmoveClock = Number(halfStr);
  const fullmoveNumber = Number(fullStr);
  if (!Number.isInteger(halfmoveClock) || halfmoveClock < 0) throw new Error(`Invalid halfmove clock: ${halfStr}`);
  if (!Number.isInteger(fullmoveNumber) || fullmoveNumber < 1) throw new Error(`Invalid fullmove number: ${fullStr}`);

  return { board, turn: turnStr as Color, castling, epSquare, halfmoveClock, fullmoveNumber };
}

export function placementToFen(board: ReadonlyArray<Piece | null>): string {
  const rows: string[] = [];
  for (let rank = 7; rank >= 0; rank--) {
    let row = '';
    let empty = 0;
    for (let file = 0; file < 8; file++) {
      const p = board[squareAt(file, rank)];
      if (!p) {
        empty++;
      } else {
        if (empty) row += String(empty);
        empty = 0;
        row += pieceToChar(p);
      }
    }
    if (empty) row += String(empty);
    rows.push(row);
  }
  return rows.join('/');
}

export function castlingToFen(c: CastlingRights): string {
  const s = (c.wk ? 'K' : '') + (c.wq ? 'Q' : '') + (c.bk ? 'k' : '') + (c.bq ? 'q' : '');
  return s || '-';
}

export function toFen(pos: Position): string {
  return [
    placementToFen(pos.board),
    pos.turn,
    castlingToFen(pos.castling),
    pos.epSquare === null ? '-' : squareName(pos.epSquare),
    pos.halfmoveClock,
    pos.fullmoveNumber,
  ].join(' ');
}

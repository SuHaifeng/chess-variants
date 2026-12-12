import { describe, expect, it } from 'vitest';
import { parseFen, STANDARD_START_FEN, toFen } from '../src/engine';

describe('FEN', () => {
  it('round-trips the start position', () => {
    expect(toFen(parseFen(STANDARD_START_FEN))).toBe(STANDARD_START_FEN);
  });

  it('round-trips a middlegame position with en passant', () => {
    const fen = 'rnbqkbnr/ppp1p1pp/8/3pPp2/8/8/PPPP1PPP/RNBQKBNR w KQkq f6 0 3';
    expect(toFen(parseFen(fen))).toBe(fen);
  });

  it.each([
    'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP w KQkq - 0 1',
    'rnbqkbnr/pppppppp/9/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1',
    'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR x KQkq - 0 1',
    'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNX w KQkq - 0 1',
  ])('rejects malformed FEN %s', (fen) => {
    expect(() => parseFen(fen)).toThrow();
  });
});

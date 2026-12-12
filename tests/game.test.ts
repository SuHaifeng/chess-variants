import { describe, expect, it } from 'vitest';
import { Game, parseFen } from '../src/engine';
import { ClassicVariant } from '../src/variants/classic';

const classic = new ClassicVariant();
const play = (moves: string) => {
  const g = new Game(classic);
  for (const san of moves.split(/\s+/).filter(Boolean)) g.move(san);
  return g;
};

describe('Game (classic)', () => {
  it("detects fool's mate", () => {
    const g = play('f3 e5 g4 Qh4#');
    expect(g.outcome()).toEqual({ result: '0-1', reason: 'checkmate', winner: 'b' });
    expect(g.history[3].san).toBe('Qh4#');
    expect(g.legalMoves()).toHaveLength(0);
  });

  it('detects stalemate', () => {
    const g = new Game(classic, parseFen('7k/5Q2/6K1/8/8/8/8/8 b - - 0 1'));
    expect(g.outcome()?.reason).toBe('stalemate');
  });

  it('detects threefold repetition', () => {
    const g = play('Nf3 Nf6 Ng1 Ng8 Nf3 Nf6 Ng1 Ng8');
    expect(g.outcome()?.reason).toBe('threefold-repetition');
  });

  it('detects insufficient material', () => {
    const g = new Game(classic, parseFen('8/8/4k3/8/8/2B5/4K3/8 w - - 0 1'));
    expect(g.outcome()?.reason).toBe('insufficient-material');
    const sameColorBishops = new Game(classic, parseFen('8/8/4kb2/8/8/2B5/4K3/8 w - - 0 1'));
    expect(sameColorBishops.outcome()?.reason).toBe('insufficient-material');
    const oppositeBishops = new Game(classic, parseFen('8/8/4k1b1/8/8/2B5/4K3/8 w - - 0 1'));
    expect(oppositeBishops.outcome()).toBeNull();
  });

  it('applies the fifty-move rule', () => {
    const g = new Game(classic, parseFen('8/8/4k3/8/8/2R5/4K3/8 w - - 99 80'));
    expect(g.outcome()).toBeNull();
    g.move('Rc4');
    expect(g.outcome()?.reason).toBe('fifty-move-rule');
  });

  it('writes SAN for castling, promotion, en passant and disambiguation', () => {
    const g = new Game(classic, parseFen('r3k2r/1P6/8/3pP3/8/8/8/R3K1NR w KQkq d6 0 1'));
    expect(g.move('exd6').san).toBe('exd6');
    g.undo();
    expect(g.move({ from: 'b7', to: 'a8', promotion: 'q' }).san).toBe('bxa8=Q+');
    g.undo();
    expect(g.move('O-O-O').san).toBe('O-O-O');
    g.undo();
    const knights = new Game(classic, parseFen('4k3/8/8/8/8/5N2/8/1N2K3 w - - 0 1'));
    expect(knights.move('Nbd2').san).toBe('Nbd2');
  });

  it('loses castling rights when a rook is captured', () => {
    const g = new Game(classic, parseFen('r3k2r/8/8/8/8/8/8/R3K2R w KQkq - 0 1'));
    g.move('Rxa8+');
    expect(g.fen().split(' ')[2]).toBe('Kk');
  });

  it('undo restores the previous position', () => {
    const g = play('e4 e5');
    const before = g.fen();
    g.move('Nf3');
    g.undo();
    expect(g.fen()).toBe(before);
  });

  it('resignation ends the game and undo clears it', () => {
    const g = play('e4');
    g.resign('b');
    expect(g.outcome()).toEqual({ result: '1-0', reason: 'resignation', winner: 'w' });
    expect(g.legalMoves()).toHaveLength(0);
    g.undo();
    expect(g.outcome()).toBeNull();
  });

  it('exports PGN', () => {
    const g = play('e4 e5 Nf3 Nc6 Bb5 a6');
    const pgn = g.toPgn({ White: 'Alice', Black: 'Bob', Date: '2026.01.01' });
    expect(pgn).toContain('[White "Alice"]');
    expect(pgn).toContain('1. e4 e5 2. Nf3 Nc6 3. Bb5 a6 *');
    expect(pgn).not.toContain('[FEN');
  });

  it('rejects illegal moves', () => {
    const g = new Game(classic);
    expect(() => g.move('e5')).toThrow(/Illegal/);
    expect(() => g.move({ from: 'e1', to: 'e2' })).toThrow(/Illegal/);
  });
});

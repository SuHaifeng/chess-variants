import { repetitionKey } from './draws';
import { toFen } from './fen';
import { movesEqual } from './movegen';
import { fromSan, toSan, toUci } from './notation';
import { parseSquare } from './squares';
import { opposite, type Color, type GameOutcome, type Move, type PieceType, type Position } from './types';
import type { Variant } from '../variants/types';

export interface HistoryEntry {
  move: Move;
  san: string;
  uci: string;
  /** Position after the move. */
  position: Position;
}

export interface MoveInput {
  from: string;
  to: string;
  promotion?: PieceType;
}

export interface PgnHeaders {
  [tag: string]: string;
}

/**
 * A single game: a variant, a starting position and the moves played.
 * Mutable, but every Position inside it is an immutable snapshot, so
 * `positionAt(ply)` is cheap and safe to hand to the UI or an AI player.
 */
export class Game {
  readonly variant: Variant;
  readonly startPosition: Position;
  private readonly entries: HistoryEntry[] = [];
  private readonly keys: string[];
  /** Set when the game ends by something other than the board (resignation, agreement, timeout). */
  private manualOutcome: GameOutcome | null = null;

  constructor(variant: Variant, startPosition: Position = variant.startPosition()) {
    this.variant = variant;
    this.startPosition = startPosition;
    this.keys = [repetitionKey(startPosition, variant.legalMoves(startPosition))];
  }

  get position(): Position {
    return this.entries.length ? this.entries[this.entries.length - 1].position : this.startPosition;
  }

  get history(): ReadonlyArray<HistoryEntry> {
    return this.entries;
  }

  get turn(): Color {
    return this.position.turn;
  }

  get ply(): number {
    return this.entries.length;
  }

  /** Position after `ply` half-moves (0 = start position). */
  positionAt(ply: number): Position {
    if (ply < 0 || ply > this.entries.length) throw new RangeError(`ply ${ply} out of range`);
    return ply === 0 ? this.startPosition : this.entries[ply - 1].position;
  }

  fen(): string {
    return toFen(this.position);
  }

  legalMoves(): Move[] {
    return this.isOver() ? [] : this.variant.legalMoves(this.position);
  }

  isInCheck(): boolean {
    return this.variant.isInCheck(this.position);
  }

  outcome(): GameOutcome | null {
    if (this.manualOutcome) return this.manualOutcome;
    const key = this.keys[this.keys.length - 1];
    const repetitions = this.keys.filter((k) => k === key).length;
    return this.variant.outcome(this.position, { repetitions });
  }

  isOver(): boolean {
    return this.outcome() !== null;
  }

  /**
   * Plays a move given as a Move object, a SAN string ("Nf3") or squares
   * ({ from: 'e7', to: 'e8', promotion: 'q' }). Throws if it is illegal.
   */
  move(input: Move | MoveInput | string): HistoryEntry {
    if (this.isOver()) throw new Error('Game is over');
    const pos = this.position;
    const move = this.resolve(pos, input);
    if (!move) throw new Error(`Illegal move: ${typeof input === 'string' ? input : JSON.stringify(input)}`);

    const san = toSan(pos, move, this.variant);
    const next = this.variant.applyMove(pos, move);
    const entry: HistoryEntry = { move, san, uci: toUci(move), position: next };
    this.entries.push(entry);
    this.keys.push(repetitionKey(next, this.variant.legalMoves(next)));
    return entry;
  }

  /** Takes back the last move. Also clears a resignation/agreement. */
  undo(): HistoryEntry | null {
    this.manualOutcome = null;
    const entry = this.entries.pop() ?? null;
    if (entry) this.keys.pop();
    return entry;
  }

  resign(color: Color): void {
    const winner = opposite(color);
    this.manualOutcome = { result: winner === 'w' ? '1-0' : '0-1', reason: 'resignation', winner };
  }

  agreeDraw(): void {
    this.manualOutcome = { result: '1/2-1/2', reason: 'agreement', winner: null };
  }

  toPgn(headers: PgnHeaders = {}): string {
    const outcome = this.outcome();
    const result = outcome?.result ?? '*';
    const tags: PgnHeaders = {
      Event: 'Casual game',
      Site: 'Chess Variants',
      Date: new Date().toISOString().slice(0, 10).replace(/-/g, '.'),
      Round: '-',
      White: 'White',
      Black: 'Black',
      Result: result,
      ...headers,
    };
    if (this.variant.id !== 'classic') tags.Variant = this.variant.name;
    const startFen = toFen(this.startPosition);
    const standard = toFen(this.variant.startPosition());
    if (startFen !== standard || this.variant.id !== 'classic') {
      tags.SetUp = '1';
      tags.FEN = startFen;
    }

    const tagLines = Object.entries(tags).map(([k, v]) => `[${k} "${v.replace(/\\/g, '\\\\').replace(/"/g, '\\"')}"]`);

    const tokens: string[] = [];
    let moveNo = this.startPosition.fullmoveNumber;
    let color = this.startPosition.turn;
    this.entries.forEach((e, i) => {
      if (color === 'w') tokens.push(`${moveNo}.`);
      else if (i === 0) tokens.push(`${moveNo}...`);
      tokens.push(e.san);
      if (color === 'b') moveNo++;
      color = opposite(color);
    });
    tokens.push(result);

    // Wrap movetext at 80 columns as the PGN spec recommends.
    const lines: string[] = [];
    let line = '';
    for (const t of tokens) {
      if (line && line.length + 1 + t.length > 80) {
        lines.push(line);
        line = t;
      } else {
        line = line ? `${line} ${t}` : t;
      }
    }
    if (line) lines.push(line);

    return `${tagLines.join('\n')}\n\n${lines.join('\n')}\n`;
  }

  private resolve(pos: Position, input: Move | MoveInput | string): Move | null {
    if (typeof input === 'string') return fromSan(pos, input, this.variant);
    const legal = this.variant.legalMoves(pos);
    if ('kind' in input) return legal.find((m) => movesEqual(m, input)) ?? null;
    const from = parseSquare(input.from);
    const to = parseSquare(input.to);
    return legal.find((m) => m.from === from && m.to === to && m.promotion === input.promotion) ?? null;
  }
}

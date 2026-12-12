# Chess Variants

A browser chess app built around a pluggable rules engine. Classic chess is
playable today; the codebase is laid out so that variants (Antichess,
Fischer Random, Crazyhouse, Bughouse, ...), computer opponents, game analysis
and online multiplayer can be added without rewriting the core.

## Quick start

```bash
npm install
npm run dev        # http://localhost:5173
npm test           # engine tests, including perft
npm run bench      # perft suite with node counts and nodes/second
npm run perft -- --fen "<FEN>" --depth 5 [--divide]
npm run typecheck
npm run build
```

Requires Node 20+. No network access is needed at runtime.

## What works today

- Full classic rules: castling, en passant, promotion, check, checkmate,
  stalemate, threefold repetition, the fifty-move rule and insufficient material.
- Move generation verified with perft against the standard reference positions.
- FEN import/export, SAN and UCI move notation, PGN export.
- A React board with click-to-move and drag-and-drop, legal-move hints,
  last-move and check highlighting, promotion picker, board flip, undo and resign.
- Hot-seat play on one device, or a placeholder "computer" that plays random legal moves.

## Architecture

```
src/
  engine/            Variant-agnostic chess primitives (no React, no DOM)
    types.ts         Position, Move, Piece, GameOutcome ...
    squares.ts       0..63 square indexing (a1 = 0, h8 = 63)
    fen.ts           FEN parse/serialize (classic KQkq castling only)
    movegen.ts       Pseudo-legal moves, attacks, applyMove, classic legalMoves
    notation.ts      SAN / UCI, parameterised by a rule set
    draws.ts         Repetition keys, insufficient material
    game.ts          Game: history, undo, outcome, resign, PGN export
  variants/
    types.ts         The Variant interface every rule set implements
    classic.ts       Standard chess
    registry.ts      Catalog of known variants + factory for implemented ones
  players/
    types.ts         MoveSource: anything that can choose a move (bot, engine, remote)
    randomPlayer.ts  Placeholder computer opponent
  ui/                React components and the useGame hook
tests/               Vitest suites (perft, FEN, game rules)
```

### Key ideas

- **Positions are immutable.** `applyMove` returns a new `Position`. The `Game`
  keeps every position in its history, which makes undo, history browsing and
  analysis straightforward.
- **Rules live behind `Variant`.** `Game`, SAN generation and the UI only call
  `variant.legalMoves`, `variant.applyMove`, `variant.isInCheck` and
  `variant.outcome`. A new variant implements that interface and registers a
  factory in `variants/registry.ts`.
- **Players are `MoveSource`s.** The UI asks a `MoveSource` for a move and
  passes an `AbortSignal` so that a new game or an undo cancels a pending search.
  A Stockfish worker, a built-in search, or a WebSocket opponent should all fit
  this shape.

### Engine performance baseline

`npm run bench` runs perft on the five standard reference positions (12.15M
nodes in total) and fails if any count is wrong. On a 4-core Linux VM with
Node 22 the current engine does about **0.95M nodes/second** (about 13 s for the
suite). It is a straightforward mailbox generator that copies the board on
every move and tests legality by making each move and looking for attacks on
the king, so there is a lot of headroom.

### Known limitations (deliberate starting points)

- `Position` models a single board with no piece pockets, so drop variants
  (Crazyhouse, Bughouse) will need the model extended.
- Castling assumes the king starts on the e-file and rooks on a/h, and FEN only
  understands `KQkq`. Chess960 needs both generalised (X-FEN / Shredder-FEN).
- Move generation is correct but slow (see above), there is no Zobrist hashing,
  and there is no search or evaluation: the computer opponent is random.
- PGN can be exported but not imported, and you cannot step back through the
  moves of a game to review them.
- No clocks, no persistence, no server.

## Roadmap

The core of the project is its own engine: move generation, search and
evaluation written here, for classic chess and the variants.

1. Fast move generation: make/unmake, legal generation with pin and check masks,
   Zobrist hashing, generalised castling for Chess960. Checked with perft.
2. Search and evaluation: alpha-beta with iterative deepening, transposition
   table, quiescence and pruning, plus a UCI front end. Checked with tactical
   test suites and fixed-depth timing.
3. A match runner that plays the engine against a reference engine (Stockfish,
   strength-limited) and against its own earlier versions, with Elo estimates and SPRT.
4. Variant engines: Antichess and Crazyhouse move generation, search and evaluation.
5. Game analysis on top of our own engine, then online multiplayer and Bughouse.

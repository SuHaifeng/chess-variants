/**
 * Perft and move-generation benchmark.
 *
 *   npm run perft -- [--fen "<FEN>"] [--depth N] [--divide]
 *   npm run bench            # fixed suite, prints total nodes and nodes/second
 *
 * Perft counts every leaf node of the legal move tree to a fixed depth. Matching
 * published counts is the standard correctness check for a move generator, and
 * nodes/second is the standard speed measure.
 */
import { applyMove, legalMoves, parseFen, STANDARD_START_FEN, toUci, type Position } from '../src/engine';

function perft(pos: Position, depth: number): number {
  if (depth === 0) return 1;
  const moves = legalMoves(pos);
  if (depth === 1) return moves.length;
  let n = 0;
  for (const m of moves) n += perft(applyMove(pos, m), depth - 1);
  return n;
}

// Reference counts from https://www.chessprogramming.org/Perft_Results
const SUITE: { name: string; fen: string; depth: number; nodes: number }[] = [
  { name: 'start', fen: STANDARD_START_FEN, depth: 5, nodes: 4865609 },
  { name: 'kiwipete', fen: 'r3k2r/p1ppqpb1/bn2pnp1/3PN3/1p2P3/2N2Q1p/PPPBBPPP/R3K2R w KQkq - 0 1', depth: 4, nodes: 4085603 },
  { name: 'position3', fen: '8/2p5/3p4/KP5r/1R3p1k/8/4P1P1/8 w - - 0 1', depth: 5, nodes: 674624 },
  { name: 'position4', fen: 'r3k2r/Pppp1ppp/1b3nbN/nP6/BBP1P3/q4N2/Pp1P2PP/R2Q1RK1 w kq - 0 1', depth: 4, nodes: 422333 },
  { name: 'position5', fen: 'rnbq1k1r/pp1Pbppp/2p5/8/2B5/8/PPP1NnPP/RNBQK2R w KQ - 1 8', depth: 4, nodes: 2103487 },
];

function arg(name: string): string | undefined {
  const i = process.argv.indexOf(`--${name}`);
  return i >= 0 ? process.argv[i + 1] : undefined;
}

function timed(pos: Position, depth: number) {
  const t0 = performance.now();
  const nodes = perft(pos, depth);
  const ms = performance.now() - t0;
  return { nodes, ms, nps: Math.round((nodes / ms) * 1000) };
}

const fmt = (n: number) => n.toLocaleString('en-US');

if (process.argv.includes('--bench')) {
  let total = 0;
  let totalMs = 0;
  let failed = false;
  for (const c of SUITE) {
    const r = timed(parseFen(c.fen), c.depth);
    const ok = r.nodes === c.nodes;
    failed ||= !ok;
    total += r.nodes;
    totalMs += r.ms;
    console.log(
      `${c.name.padEnd(10)} d${c.depth}  ${fmt(r.nodes).padStart(11)}  ${ok ? 'OK ' : `MISMATCH (expected ${fmt(c.nodes)})`}  ${(r.ms / 1000).toFixed(2)}s  ${fmt(r.nps)} nps`,
    );
  }
  console.log(`total            ${fmt(total).padStart(11)}       ${(totalMs / 1000).toFixed(2)}s  ${fmt(Math.round((total / totalMs) * 1000))} nps`);
  process.exit(failed ? 1 : 0);
} else {
  const pos = parseFen(arg('fen') ?? STANDARD_START_FEN);
  const depth = Number(arg('depth') ?? 4);
  if (process.argv.includes('--divide')) {
    let total = 0;
    for (const m of legalMoves(pos)) {
      const n = depth > 1 ? perft(applyMove(pos, m), depth - 1) : 1;
      total += n;
      console.log(`${toUci(m)}: ${n}`);
    }
    console.log(`\nNodes searched: ${total}`);
  } else {
    const r = timed(pos, depth);
    console.log(`depth ${depth}: ${fmt(r.nodes)} nodes in ${(r.ms / 1000).toFixed(2)}s (${fmt(r.nps)} nps)`);
  }
}

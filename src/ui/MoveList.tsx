import type { HistoryEntry } from '../engine/game';
import type { Color } from '../engine/types';

interface Props {
  history: ReadonlyArray<HistoryEntry>;
  startTurn: Color;
  startMoveNumber: number;
}

export function MoveList({ history, startTurn, startMoveNumber }: Props) {
  // Group plies into rows of [white, black], padding when Black moved first.
  const plies: (HistoryEntry | null)[] = startTurn === 'b' ? [null, ...history] : [...history];
  const rows: { no: number; white: HistoryEntry | null; black: HistoryEntry | null }[] = [];
  for (let i = 0; i < plies.length; i += 2) {
    rows.push({ no: startMoveNumber + i / 2, white: plies[i], black: plies[i + 1] ?? null });
  }

  return (
    <ol className="move-list" aria-label="Moves">
      {rows.length === 0 && <li className="empty">No moves yet</li>}
      {rows.map((r) => (
        <li key={r.no}>
          <span className="no">{r.no}.</span>
          <span className="san">{r.white?.san ?? '…'}</span>
          <span className="san">{r.black?.san ?? ''}</span>
        </li>
      ))}
    </ol>
  );
}

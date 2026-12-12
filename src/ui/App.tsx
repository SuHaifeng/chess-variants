import { useEffect, useMemo, useState } from 'react';
import type { Color, GameOutcome, Move } from '../engine/types';
import { RandomPlayer } from '../players/randomPlayer';
import type { MoveSource } from '../players/types';
import { isVariantAvailable, VARIANT_CATALOG } from '../variants/registry';
import type { VariantId } from '../variants/types';
import { Board } from './Board';
import { MoveList } from './MoveList';
import { useGame } from './useGame';

type Opponent = 'human' | 'computer';

interface Settings {
  variant: VariantId;
  opponent: Opponent;
  humanColor: Color;
}

const REASON_TEXT: Record<GameOutcome['reason'], string> = {
  checkmate: 'checkmate',
  stalemate: 'stalemate',
  'insufficient-material': 'insufficient material',
  'threefold-repetition': 'threefold repetition',
  'fifty-move-rule': 'the fifty-move rule',
  resignation: 'resignation',
  agreement: 'agreement',
  timeout: 'timeout',
  'variant-win': 'variant rules',
};

function describeOutcome(o: GameOutcome): string {
  if (o.winner) return `${o.winner === 'w' ? 'White' : 'Black'} wins by ${REASON_TEXT[o.reason]}`;
  return `Draw by ${REASON_TEXT[o.reason]}`;
}

export function App() {
  const [settings, setSettings] = useState<Settings>({ variant: 'classic', opponent: 'human', humanColor: 'w' });
  const [draft, setDraft] = useState<Settings>(settings);
  const [flipped, setFlipped] = useState(false);
  const { game, position, history, outcome, inCheck, legalMoves, newGame, play, undo, resign } = useGame(settings.variant);

  const computer: MoveSource | null = useMemo(
    () => (settings.opponent === 'computer' ? new RandomPlayer() : null),
    [settings.opponent],
  );
  const computerColor: Color | null = computer ? (settings.humanColor === 'w' ? 'b' : 'w') : null;
  const computerToMove = computerColor !== null && position.turn === computerColor && !outcome;

  // Let the computer move when it is its turn. Aborted if the game changes first.
  useEffect(() => {
    if (!computer || !computerToMove) return;
    const controller = new AbortController();
    computer
      .chooseMove(position, game.variant, controller.signal)
      .then((m) => play(m))
      .catch((err) => {
        if (err?.name !== 'AbortError') console.error(err);
      });
    return () => controller.abort();
  }, [computer, computerToMove, position, game, play]);

  const startNewGame = () => {
    const humanColor = draft.humanColor;
    setSettings({ ...draft, humanColor });
    setFlipped(draft.opponent === 'computer' && humanColor === 'b');
    newGame(draft.variant);
  };

  const handleUndo = () => {
    // Against the computer, take back the computer's reply as well as your own move.
    const plies = computer && history.length >= 2 && !computerToMove ? 2 : 1;
    undo(Math.min(plies, history.length));
  };

  const copy = (text: string) => void navigator.clipboard?.writeText(text);

  const userMoves: Move[] = computerToMove ? [] : legalMoves;
  const lastMove = history.length ? history[history.length - 1].move : undefined;

  let status: string;
  if (outcome) status = describeOutcome(outcome);
  else status = `${position.turn === 'w' ? 'White' : 'Black'} to move${inCheck ? ' (check)' : ''}`;

  return (
    <div className="app">
      <header>
        <h1>Chess Variants</h1>
        <span className="variant-badge">{game.variant.name}</span>
      </header>

      <main>
        <section className="board-column">
          <Board
            position={position}
            legalMoves={userMoves}
            orientation={flipped ? 'b' : 'w'}
            lastMove={lastMove}
            inCheck={inCheck}
            onMove={play}
          />
          <div className={`status ${outcome ? 'over' : ''}`} role="status">
            {status}
            {computerToMove && <span className="thinking"> · computer is thinking…</span>}
          </div>
        </section>

        <aside className="side-panel">
          <div className="panel">
            <h2>New game</h2>
            <label>
              Variant
              <select value={draft.variant} onChange={(e) => setDraft({ ...draft, variant: e.target.value as VariantId })}>
                {VARIANT_CATALOG.map((v) => (
                  <option key={v.id} value={v.id} disabled={!isVariantAvailable(v.id)}>
                    {v.name}
                    {isVariantAvailable(v.id) ? '' : ' (coming soon)'}
                  </option>
                ))}
              </select>
            </label>
            <p className="hint-text">{VARIANT_CATALOG.find((v) => v.id === draft.variant)?.description}</p>
            <label>
              Opponent
              <select value={draft.opponent} onChange={(e) => setDraft({ ...draft, opponent: e.target.value as Opponent })}>
                <option value="human">Human (same device)</option>
                <option value="computer">Computer (random mover)</option>
              </select>
            </label>
            {draft.opponent === 'computer' && (
              <label>
                Play as
                <select value={draft.humanColor} onChange={(e) => setDraft({ ...draft, humanColor: e.target.value as Color })}>
                  <option value="w">White</option>
                  <option value="b">Black</option>
                </select>
              </label>
            )}
            <button className="primary" onClick={startNewGame}>
              Start
            </button>
          </div>

          <div className="panel">
            <h2>Moves</h2>
            <MoveList
              history={history}
              startTurn={game.startPosition.turn}
              startMoveNumber={game.startPosition.fullmoveNumber}
            />
            <div className="button-row">
              <button onClick={() => setFlipped((f) => !f)}>Flip</button>
              <button onClick={handleUndo} disabled={history.length === 0}>
                Undo
              </button>
              <button
                onClick={() => resign(computer ? settings.humanColor : position.turn)}
                disabled={!!outcome}
              >
                Resign
              </button>
            </div>
            <div className="button-row">
              <button onClick={() => copy(game.toPgn())}>Copy PGN</button>
              <button onClick={() => copy(game.fen())}>Copy FEN</button>
            </div>
          </div>
        </aside>
      </main>
    </div>
  );
}

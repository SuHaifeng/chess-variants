import { useCallback, useMemo, useState } from 'react';
import { Game } from '../engine/game';
import type { Move } from '../engine/types';
import { createVariant } from '../variants/registry';
import type { VariantId } from '../variants/types';

/**
 * React binding for the mutable Game object. Every mutation goes through one of
 * the returned callbacks, which bump a version counter so components re-render.
 */
export function useGame(initialVariant: VariantId = 'classic') {
  const [game, setGame] = useState(() => new Game(createVariant(initialVariant)));
  const [version, setVersion] = useState(0);
  const bump = useCallback(() => setVersion((v) => v + 1), []);

  const newGame = useCallback(
    (variantId: VariantId) => {
      setGame(new Game(createVariant(variantId)));
      bump();
    },
    [bump],
  );

  const play = useCallback(
    (move: Move) => {
      game.move(move);
      bump();
    },
    [game, bump],
  );

  const undo = useCallback(
    (plies = 1) => {
      for (let i = 0; i < plies; i++) game.undo();
      bump();
    },
    [game, bump],
  );

  const resign = useCallback(
    (color: 'w' | 'b') => {
      game.resign(color);
      bump();
    },
    [game, bump],
  );

  // A snapshot object that changes identity whenever the game changes.
  const snapshot = useMemo(
    () => ({
      position: game.position,
      history: [...game.history],
      outcome: game.outcome(),
      inCheck: game.isInCheck(),
      legalMoves: game.legalMoves(),
      version,
    }),
    [game, version],
  );

  return { game, ...snapshot, newGame, play, undo, resign };
}

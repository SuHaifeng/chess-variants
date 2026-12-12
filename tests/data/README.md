# Reference perft data

Perft node counts used to check move generators. They were produced with
python-chess 2.0.0, an independent, well-tested implementation.

- `chess960-perft.json`: all 960 Chess960 start positions (Shredder-FEN castling
  fields), depths 1-4, plus depth 5 for every 48th position.
- `variant-perft.json`: Antichess (Lichess rules: no castling) and Crazyhouse
  positions. Crazyhouse FENs carry the pocket in `[...]` and mark promoted pieces
  with `~`.

The standard-chess reference positions live in `tests/perft.test.ts` and
`scripts/perft.ts`.

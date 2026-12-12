import type { Square } from './types';

export const FILES = 'abcdefgh';

export const fileOf = (sq: Square): number => sq & 7;
export const rankOf = (sq: Square): number => sq >> 3;
export const squareAt = (file: number, rank: number): Square => rank * 8 + file;
export const onBoard = (file: number, rank: number): boolean =>
  file >= 0 && file < 8 && rank >= 0 && rank < 8;

export function squareName(sq: Square): string {
  return FILES[fileOf(sq)] + String(rankOf(sq) + 1);
}

export function parseSquare(name: string): Square {
  if (!/^[a-h][1-8]$/.test(name)) throw new Error(`Invalid square: ${name}`);
  return squareAt(FILES.indexOf(name[0]), Number(name[1]) - 1);
}

/** True when the square is a light square (h1 is light, a1 is dark). */
export const isLightSquare = (sq: Square): boolean => (fileOf(sq) + rankOf(sq)) % 2 === 1;

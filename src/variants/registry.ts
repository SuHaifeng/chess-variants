import { ClassicVariant } from './classic';
import type { Variant, VariantId, VariantInfo } from './types';

/** Every variant the app knows about, including ones that are not implemented yet. */
export const VARIANT_CATALOG: ReadonlyArray<VariantInfo> = [
  { id: 'classic', name: 'Classic', description: 'Standard chess with the usual FIDE rules.', status: 'available' },
  {
    id: 'antichess',
    name: 'Antichess',
    description: 'Lose all your pieces to win. Captures are compulsory and the king has no royal power.',
    status: 'planned',
  },
  {
    id: 'chess960',
    name: 'Fischer Random (Chess960)',
    description: 'Back-rank pieces are shuffled into one of 960 starting positions. Castling still exists.',
    status: 'planned',
  },
  {
    id: 'crazyhouse',
    name: 'Crazyhouse',
    description: 'Captured pieces switch sides and can be dropped back onto the board.',
    status: 'planned',
  },
  {
    id: 'bughouse',
    name: 'Bughouse',
    description: 'Two boards, two teams. Pieces you capture go to your partner, who can drop them.',
    status: 'planned',
  },
  {
    id: 'king-of-the-hill',
    name: 'King of the Hill',
    description: 'Win by checkmate or by bringing your king to one of the four center squares.',
    status: 'planned',
  },
];

const factories: Partial<Record<VariantId, () => Variant>> = {
  classic: () => new ClassicVariant(),
};

export function isVariantAvailable(id: VariantId): boolean {
  return id in factories;
}

export function createVariant(id: VariantId): Variant {
  const factory = factories[id];
  if (!factory) throw new Error(`Variant "${id}" is not implemented yet`);
  return factory();
}

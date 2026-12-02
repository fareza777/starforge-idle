import { ItemDef } from '../types/game';

/** Shared rarity palette for item cards, borders and glows. */
export const RARITY_COLORS: Record<ItemDef['rarity'], string> = {
  common: '#94a3b8',
  uncommon: '#34d399',
  rare: '#38bdf8',
  epic: '#c084fc',
  legendary: '#f6c445',
};

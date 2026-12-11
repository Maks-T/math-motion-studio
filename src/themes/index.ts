import type { Theme, ThemeId } from './types';
import { neonLimeTheme } from './neon-lime';
import { neonMintTheme } from './neon-mint';
import { neonBlueTheme } from './neon-blue';

export type { Theme, ThemeId } from './types';
export { neonLimeTheme } from './neon-lime';
export { neonMintTheme } from './neon-mint';
export { neonBlueTheme } from './neon-blue';

export const THEMES: Record<ThemeId, Theme> = {
  'neon-lime': neonLimeTheme,
  'neon-mint': neonMintTheme,
  'neon-blue': neonBlueTheme,
};

export function getTheme(id: ThemeId): Theme {
  const theme = THEMES[id];
  if (!theme) {
    throw new Error(`Unknown theme id: "${String(id)}"`);
  }
  return theme;
}

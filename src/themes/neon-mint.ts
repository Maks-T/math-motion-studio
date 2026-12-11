import type { Theme } from './types';

export const neonMintTheme: Theme = {
  id: 'neon-mint',
  label: 'Химия',
  categoryLabel: 'ХИМИЯ',
  uiAccent: '#2EE6B8',
  uiAccentHover: '#22D3A6',
  uiSecondary: '#4CC9F0',
  bgCenter: '#0F2630',
  bgMid: '#0A1A22',
  bgEdge: '#060F14',
  dotColor: 'rgba(46, 230, 184, 0.075)',
  colors: {
    orange: '#FFBE42',
    purple: '#4CC9F0',
    lime: '#2EE6B8',
    coral: '#FF5D6C',
    white: '#FFFFFF',
    muted: '#94AAB8',
    cardInk: '#07131A',
    ink: '#E8F2F6',
    caption: '#F5F7FA',
  },
  swatchLabels: {
    orange: 'Масса / число / индекс (янтарный)',
    purple: 'Элемент / формула (бирюзовый)',
    lime: 'Акцент / множитель (мята)',
    coral: 'Ошибка (коралловый)',
  },
};

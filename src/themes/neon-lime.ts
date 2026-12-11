import type { Theme } from './types';

export const neonLimeTheme: Theme = {
  id: 'neon-lime',
  label: 'Алгебра',
  categoryLabel: 'АЛГЕБРА',
  uiAccent: '#D4F32A',
  uiAccentHover: '#C5E41F',
  uiSecondary: '#9F8DF7',
  bgCenter: '#181628',
  bgMid: '#11101D',
  bgEdge: '#090812',
  dotColor: 'rgba(190, 198, 255, 0.065)',
  colors: {
    orange: '#F6A665',
    purple: '#9F8DF7',
    lime: '#D4F32A',
    coral: '#F06464',
    white: '#FFFFFF',
    muted: '#9AA0B4',
    cardInk: '#11101C',
    ink: '#E8F2F6',
    caption: '#F5F7FA',
  },
  swatchLabels: {
    orange: 'Константа (оранжевый)',
    purple: 'Переменная (фиолетовый)',
    lime: 'Акцент (лайм)',
    coral: 'Ошибка (коралловый)',
  },
};

import type { Theme } from './types';

export const neonBlueTheme: Theme = {
  id: 'neon-blue',
  label: 'Физика',
  categoryLabel: 'ФИЗИКА',
  uiAccent: '#38BDF8',
  uiAccentHover: '#0EA5E9',
  uiSecondary: '#818CF8',
  bgCenter: '#0C1D3A',
  bgMid: '#081429',
  bgEdge: '#040A17',
  dotColor: 'rgba(56, 189, 248, 0.085)',
  colors: {
    orange: '#FBBF24',
    purple: '#818CF8',
    lime: '#38BDF8',
    coral: '#FB7185',
    white: '#FFFFFF',
    muted: '#93A9C7',
    cardInk: '#061121',
    ink: '#E8F2F6',
    caption: '#F5F7FA',
  },
  swatchLabels: {
    orange: 'Число / единица (золотой)',
    purple: 'Величина (индиго-синий)',
    lime: 'Акцент / закон (голубой)',
    coral: 'Ошибка (коралловый)',
  },
};

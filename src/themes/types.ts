export type ThemeId = 'neon-lime' | 'neon-mint' | 'neon-blue';

export interface Theme {
  id: ThemeId;
  label: string;
  categoryLabel: string;
  uiAccent: string;
  uiAccentHover: string;
  uiSecondary: string;
  bgCenter: string;
  bgMid: string;
  bgEdge: string;
  dotColor: string;
  colors: {
    orange: string;
    purple: string;
    lime: string;
    coral: string;
    white: string;
    muted: string;
    cardInk: string;
    ink: string;
    caption: string;
  };
  swatchLabels: {
    orange: string;
    purple: string;
    lime: string;
    coral: string;
  };
}

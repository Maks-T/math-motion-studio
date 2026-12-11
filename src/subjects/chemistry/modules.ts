import type { ModuleDef } from '../../core/plugin';

export const CHEMISTRY_MODULES: ModuleDef[] = [
  { id: 'formula', title: 'Химическая формула', order: 1, textbookRef: '§7' },
  { id: 'molecular-mass', title: 'Относительная молекулярная масса', order: 2, textbookRef: '§8' },
  { id: 'valence', title: 'Валентность', order: 3, textbookRef: '§9' },
];

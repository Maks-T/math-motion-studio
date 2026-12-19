import type { ModuleDef } from '../../core/plugin';

export const ALGEBRA_MODULES: ModuleDef[] = [
  { id: 'brackets-signs', title: 'Скобки и знаки', order: 1 },
  { id: 'multiplication', title: 'Умножение на скобку', order: 2 },
  { id: 'like-terms', title: 'Подобные слагаемые', order: 3 },
  { id: 'summary', title: 'Итоговые разборы', order: 4 },
  {
    id: 'short-multiplication',
    title: 'Формулы сокращённого умножения',
    order: 5,
    textbookRef: 'Модуль 2',
  },
  { id: 'numbers-powers', title: 'Числа и степени', order: 6 },
];

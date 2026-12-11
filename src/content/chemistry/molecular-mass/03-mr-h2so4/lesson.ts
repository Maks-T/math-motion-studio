import type { ScenarioManifest } from '../../../../core/dsl';
import {
  LessonDefinition,
  LessonMeta,
  resolveManifestMedia,
} from '../../../../core/metaSchema';
import rawMeta from './meta.json';

const meta = rawMeta as LessonMeta;

export const CHEM_03_MR_H2SO4: ScenarioManifest = {
  id: 'chem-03-mr-h2so4',
  title: 'ОТНОСИТЕЛЬНАЯ МОЛЕКУЛЯРНАЯ МАССА H₂SO₄',
  subject: 'chemistry',
  category: 'ХИМИЯ',
  baseExpression: 'Mr(H₂SO₄)',
  script: `Как за пятнадцать секунд посчитать относительную молекулярную массу серной кислоты? Формула — аш два эс о четыре.

Главная ошибка новичков — просто сложить атомные массы из таблицы. Один плюс тридцать два плюс шестнадцать — сорок девять. Так нельзя!

Нужно учитывать число атомов. Это маленькие цифры внизу, индексы. Водорода два атома, значит, два умножить на один.

Серы один атом. Индекс один не пишут, поэтому просто плюс тридцать два.

Кислорода четыре атома. Четыре умножить на шестнадцать — шестьдесят четыре.

Складываем. Два плюс тридцать два плюс шестьдесят четыре. Получаем ровно девяносто восемь!

Запомни правило. Относительная молекулярная масса — это сумма атомных масс всех элементов с учётом индексов.`,
  steps: [
    {
      id: 'c3_1',
      startTime: 0.00,
      endTime: 6.15,
      triggerWord: 'за 15 секунд',
      headlineWhite: 'КАК ПОСЧИТАТЬ',
      headlineAccent: 'МАССУ Mr',
      accentMode: 'lime',
      action: 'intro',
      transitionStyle: 'fade',
      caption: 'Найдём относительную массу',
      captionAccent: 'серной кислоты H₂SO₄.',
    },
    {
      id: 'c3_2',
      startTime: 6.15,
      endTime: 19.50,
      triggerWord: 'главная ошибка',
      headlineWhite: 'ЧАСТАЯ',
      headlineAccent: 'ОШИБКА',
      accentMode: 'coral',
      action: 'show_wrong_branch',
      wrongExpression: '1 + 32 + 16 = 49',
      crossAt: '49',
      transitionStyle: 'pop',
      caption: 'Забыли умножить на индексы 2 и 4!',
      captionAccent: 'Считать нужно каждый атом.',
    },
    {
      id: 'c3_3',
      startTime: 19.50,
      endTime: 23.40,
      triggerWord: 'водорода два атома',
      headlineWhite: 'УЧИТЫВАЕМ',
      headlineAccent: 'ИНДЕКСЫ',
      accentMode: 'lime',
      action: 'substitute_mass',
      target: 'H',
      annotationText: 'Ar(H) = 1',
      subEquation: '2 · Ar(H) + Ar(S) + 4 · Ar(O)',
      cards: [{ id: 'm_h', text: '2·1', color: 'orange' }],
      transitionStyle: 'slide',
      caption: 'Водорода два атома:',
      captionAccent: '2 × 1 = 2.',
      captionAccentColored: true,
    },
    {
      id: 'c3_4',
      startTime: 23.40,
      endTime: 29.15,
      triggerWord: 'серы один атом',
      headlineWhite: 'ДОБАВЛЯЕМ',
      headlineAccent: 'СЕРУ И O₄',
      accentMode: 'lime',
      action: 'substitute_mass',
      target: 'O',
      annotationText: 'Ar(O) = 16',
      belowCardsFormula: 'Ar(H)=1 · Ar(S)=32 · Ar(O)=16',
      cards: [
        { id: 'm_h', text: '2', color: 'orange' },
        { id: 'm_s', text: '+ 32', color: 'purple' },
        { id: 'm_o', text: '+ 4·16', color: 'orange' },
      ],
      transitionStyle: 'slide',
      caption: 'У серы индекс 1 — пишем 32.',
      captionAccent: 'У кислорода индекс 4 — берём 4·16.',
    },
    {
      id: 'c3_5',
      startTime: 29.15,
      endTime: 34.20,
      triggerWord: 'это 64',
      headlineWhite: 'УМНОЖАЕМ',
      headlineAccent: 'КИСЛОРОД',
      accentMode: 'lime',
      action: 'drop_term',
      subEquation: '=',
      cards: [
        { id: 'm_h', text: '2', color: 'orange' },
        { id: 'm_s', text: '+ 32', color: 'purple' },
        { id: 'm_o', text: '+ 64', color: 'orange' },
      ],
      transitionStyle: 'morph',
      caption: '4 умножить на 16 — это 64.',
      captionAccent: 'Осталось сложить три числа.',
    },
    {
      id: 'c3_6',
      startTime: 34.20,
      endTime: 40.65,
      triggerWord: 'получаем ровно 98',
      headlineWhite: 'СКЛАДЫВАЕМ',
      headlineAccent: 'ВСЁ ВМЕСТЕ',
      accentMode: 'lime',
      action: 'collect_constants',
      subEquation: '2 + 32 + 64',
      cards: [{ id: 'm_total', text: '98', color: 'lime' }],
      transitionStyle: 'morph',
      caption: '2 + 32 + 64 = 98.',
      captionAccent: 'Масса молекулы в 98 раз больше а.е.м.',
      captionAccentColored: true,
    },
    {
      id: 'c3_7',
      startTime: 40.65,
      endTime: 47.64,
      triggerWord: 'запомни формулу',
      headlineWhite: 'ИТОГОВЫЙ',
      headlineAccent: 'ОТВЕТ',
      accentMode: 'lime',
      action: 'show_final_answer',
      subEquation: '=',
      cards: [{ id: 'm_total', text: '98', color: 'lime' }],
      transitionStyle: 'fade',
      caption: 'Mr(H₂SO₄) = 98',
      captionAccent: 'Всегда умножай Ar на индекс!',
      captionAccentColored: true,
    },
  ],
};

export const lesson: LessonDefinition = {
  subject: 'chemistry',
  module: 'molecular-mass',
  slug: '03-mr-h2so4',
  order: 2,
  code: meta.code,
  fileName: '09_(56-58)_§8_mr-h2so4.txt',
  durationSec: 47.64,
  meta,
  manifest: {
    ...CHEM_03_MR_H2SO4,
    ...resolveManifestMedia(meta),
  },
};

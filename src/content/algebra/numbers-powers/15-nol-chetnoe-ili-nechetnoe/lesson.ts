import type { ScenarioManifest } from '../../../../core/dsl';
import {
  LessonDefinition,
  LessonMeta,
  resolveManifestMedia,
} from '../../../../core/metaSchema';
import rawMeta from './meta.json';

const meta = rawMeta as LessonMeta;

/**
 * Project 15 — Числа и степени: ноль — чётное или нечётное? Три доказательства.
 * Тайминги шагов предварительные (по длине текста); после озвучки: npm run msm -- ingest.
 */
const rawManifest: ScenarioManifest = {
  id: '15-nol-chetnoe-ili-nechetnoe',
  title: 'НОЛЬ — ЧЁТНЫЙ ИЛИ НЕЧЁТНЫЙ?',
  subject: 'algebra',
  category: 'АЛГЕБРА',
  baseExpression: '0 = ?',
  script: `Ноль — чётное число или нечётное? Тут путаются даже взрослые. Одни говорят «чётное», другие — «ни то ни другое». Сейчас докажу, кто прав. Будет три доказательства, и последнее — самое наглядное.

Начнём с определения. Чётное число — это число, которое делится на два без остатка. Например, восемь разделить на два — четыре, остатка нет. А у нечётных остаток всегда один.

Доказательство первое. Делим ноль на два. Ноль разделить на два — это ноль, и остатка нет. Остаток не единица, а ноль — значит, ноль чётный.

Доказательство второе. Выпишем числа подряд: минус три, минус два, минус один, ноль, один, два, три. Чётные и нечётные идут строго по очереди.

Минус один — нечётное, один — нечётное, а между ними стоит ноль. По очереди тут может быть только чётное.

Доказательство третье. Чётное плюс нечётное — всегда нечётное. Два плюс три — пять.

А теперь прибавим к трём ноль: получим снова три, нечётное. Ноль ведёт себя как чётное число. Значит, он чётный.

Откуда же путаница? Ноль — ни положительное, ни отрицательное число. Вот это «ни то ни другое» — про знак. А про чётность у нуля ответ есть.

Итак, ноль — чётное число. Три способа, и все приводят к одному ответу. Сохрани, чтобы не забыть, и покажи тому, кто спорит.`,
  steps: [
    {
      id: 'z1',
      startTime: 0.0,
      endTime: 15.75,
      triggerWord: 'ноль чётное число или нечётное',
      headlineWhite: 'НОЛЬ —',
      headlineAccent: 'ЧЁТ ИЛИ НЕЧЁТ?',
      accentMode: 'lime',
      action: 'intro',
      topExpressionOverride: '0 = ?',
      cards: [
        { id: 'c_even', text: 'чётное', color: 'lime' },
        { id: 'c_odd', text: 'нечётное', color: 'coral' },
      ],
      highlights: [
        { match: '0', color: 'lime', atStart: 0.05, atEnd: 0.5, label: 'кто прав?', labelPosition: 'top' },
        { match: 'card:c_even', color: 'lime', atStart: 0.3, atEnd: 0.6 },
        { match: 'card:c_odd', color: 'coral', atStart: 0.6, atEnd: 0.85 },
      ],
      focusArrows: [
        { from: 'card:c_even', to: 'card:c_odd', color: 'lime', style: 'compare', badge: 'спор!', atStart: 0.3, atEnd: 1.0 },
      ],
      transitionStyle: 'pop',
      caption: 'Ноль — чётное число',
      captionAccent: 'или нечётное?',
      captionAccentColored: true,
    },
    {
      id: 'z2',
      startTime: 15.75,
      endTime: 29.91,
      triggerWord: 'начнём с определения',
      headlineWhite: 'ЧЁТНОЕ —',
      headlineAccent: 'ДЕЛИТСЯ НА 2',
      accentMode: 'lime',
      action: 'intro',
      topExpressionOverride: '8 : 2 = 4',
      cards: [
        { id: 'c_div', text: '8 : 2 = 4', color: 'purple' },
        { id: 'c_rem', text: 'остаток 0', color: 'lime' },
      ],
      highlights: [
        { match: '8 : 2 = 4', color: 'purple', atStart: 0.3, atEnd: 0.7, label: 'делится нацело', labelPosition: 'top' },
        { match: 'card:c_rem', color: 'lime', atStart: 0.6, atEnd: 1.0 },
      ],
      transitionStyle: 'slide',
      caption: 'Чётное число делится на 2',
      captionAccent: 'без остатка.',
      captionAccentColored: true,
    },
    {
      id: 'z3',
      startTime: 29.91,
      endTime: 41.37,
      triggerWord: 'доказательство первое',
      headlineWhite: 'ДОКАЗАТЕЛЬСТВО',
      headlineAccent: '№ 1',
      accentMode: 'lime',
      action: 'intro',
      topExpressionOverride: '0 : 2 = 0',
      cards: [
        { id: 'c_div', text: '0 : 2 = 0', color: 'purple' },
        { id: 'c_rem', text: 'остаток 0', color: 'lime' },
      ],
      highlights: [
        { match: '0 : 2 = 0', color: 'purple', atStart: 0.2, atEnd: 0.6, label: 'делим ноль на 2', labelPosition: 'top' },
        { match: 'card:c_rem', color: 'lime', atStart: 0.55, atEnd: 1.0, label: 'не 1, а 0!', labelPosition: 'bottom' },
      ],
      transitionStyle: 'morph',
      caption: 'Остатка нет —',
      captionAccent: 'значит, ноль чётный.',
      captionAccentColored: true,
    },
    {
      id: 'z4',
      startTime: 41.37,
      endTime: 52.99,
      triggerWord: 'доказательство второе',
      headlineWhite: 'ДОКАЗАТЕЛЬСТВО',
      headlineAccent: '№ 2',
      accentMode: 'lime',
      action: 'intro',
      topExpressionOverride: '-3, -2, -1, 0, 1, 2, 3',
      cards: [
        { id: 'c_neg', text: '−2', color: 'purple' },
        { id: 'c_zero', text: '0', color: 'lime' },
        { id: 'c_pos', text: '2', color: 'purple' },
      ],
      highlights: [
        { match: '-3', color: 'coral', atStart: 0.35, atEnd: 0.55, label: 'нечётное', labelPosition: 'top' },
        { match: '-2', color: 'purple', atStart: 0.45, atEnd: 0.65, label: 'чётное', labelPosition: 'top' },
        { match: '2', occurrence: 1, color: 'purple', atStart: 0.75, atEnd: 0.95, label: 'чётное', labelPosition: 'top' },
        { match: '3', occurrence: 1, color: 'coral', atStart: 0.85, atEnd: 1.0, label: 'нечётное', labelPosition: 'top' },
      ],
      transitionStyle: 'slide',
      caption: 'Чётные и нечётные',
      captionAccent: 'идут строго по очереди.',
      captionAccentColored: true,
    },
    {
      id: 'z5',
      startTime: 52.99,
      endTime: 61.67,
      triggerWord: 'минус один нечётное один нечётное',
      headlineWhite: 'МЕЖДУ ДВУМЯ',
      headlineAccent: 'НЕЧЁТНЫМИ',
      accentMode: 'lime',
      action: 'intro',
      topExpressionOverride: '-1, 0, 1',
      cards: [
        { id: 'c_neg', text: '−1', color: 'coral' },
        { id: 'c_zero', text: '0', color: 'lime' },
        { id: 'c_pos', text: '1', color: 'coral' },
      ],
      highlights: [
        { match: '-1', color: 'coral', atStart: 0.05, atEnd: 0.4, label: 'нечётное', labelPosition: 'top' },
        { match: '1', occurrence: 1, color: 'coral', atStart: 0.4, atEnd: 0.7, label: 'нечётное', labelPosition: 'top' },
        { match: '0', color: 'lime', atStart: 0.7, atEnd: 1.0, label: 'чётное!', labelPosition: 'top' },
      ],
      focusArrows: [
        { from: 'card:c_neg', to: 'card:c_pos', color: 'coral', style: 'over', badge: 'нечётные', atStart: 0.2, atEnd: 0.7 },
      ],
      transitionStyle: 'morph',
      caption: 'Между двумя нечётными',
      captionAccent: 'может стоять только чётное.',
      captionAccentColored: true,
    },
    {
      id: 'z6',
      startTime: 61.67,
      endTime: 68.61,
      triggerWord: 'доказательство третье',
      headlineWhite: 'ДОКАЗАТЕЛЬСТВО',
      headlineAccent: '№ 3',
      accentMode: 'lime',
      action: 'intro',
      topExpressionOverride: '2 + 3 = 5',
      cards: [
        { id: 'c_even', text: '2', color: 'purple' },
        { id: 'c_odd', text: '3', color: 'coral' },
        { id: 'c_sum', text: '5', color: 'coral' },
      ],
      highlights: [
        { match: '2', color: 'purple', atStart: 0.2, atEnd: 0.5, label: 'чётное', labelPosition: 'top' },
        { match: '3', color: 'coral', atStart: 0.4, atEnd: 0.75, label: 'нечётное', labelPosition: 'top' },
        { match: '5', color: 'coral', atStart: 0.7, atEnd: 1.0, label: 'нечётное', labelPosition: 'top' },
      ],
      belowCardsFormula: 'чётное + нечётное = нечётное',
      transitionStyle: 'slide',
      caption: 'Чётное + нечётное',
      captionAccent: 'всегда нечётное.',
      captionAccentColored: true,
    },
    {
      id: 'z7',
      startTime: 68.61,
      endTime: 77.85,
      triggerWord: 'а теперь прибавим к трём ноль',
      headlineWhite: 'ПРИБАВИМ',
      headlineAccent: 'НОЛЬ',
      accentMode: 'lime',
      action: 'intro',
      topExpressionOverride: '0 + 3 = 3',
      cards: [
        { id: 'c_even', text: '0', color: 'lime' },
        { id: 'c_odd', text: '3', color: 'coral' },
        { id: 'c_sum', text: '3', color: 'coral' },
      ],
      highlights: [
        { match: '0', color: 'lime', atStart: 0.1, atEnd: 0.5, label: 'ведёт себя как 2', labelPosition: 'top' },
        { match: '3', occurrence: 1, color: 'coral', atStart: 0.5, atEnd: 1.0, label: 'снова нечётное', labelPosition: 'top' },
      ],
      belowCardsFormula: 'ноль — чётный',
      transitionStyle: 'morph',
      caption: '0 + 3 = 3 — нечётное,',
      captionAccent: 'значит, ноль чётный.',
      captionAccentColored: true,
    },
    {
      id: 'z8',
      startTime: 77.85,
      endTime: 89.31,
      triggerWord: 'откуда же путаница',
      headlineWhite: 'ОТКУДА',
      headlineAccent: 'ПУТАНИЦА?',
      accentMode: 'coral',
      action: 'show_error_card',
      topExpressionOverride: '0',
      cards: [
        { id: 'c_plus', text: '+', color: 'coral', crossedOut: true },
        { id: 'c_minus', text: '−', color: 'coral', crossedOut: true },
      ],
      highlights: [
        { match: '0', color: 'coral', atStart: 0.1, atEnd: 0.6, label: 'не + и не −', labelPosition: 'top' },
        { match: '0', color: 'lime', atStart: 0.65, atEnd: 1.0, label: 'это про знак!', labelPosition: 'top' },
      ],
      transitionStyle: 'pop',
      caption: '«Ни то ни другое» —',
      captionAccent: 'это про знак, а не про чётность.',
      captionAccentColored: true,
    },
    {
      id: 'z9',
      startTime: 89.31,
      endTime: 99.5,
      triggerWord: 'итак ноль чётное число',
      headlineWhite: 'НОЛЬ —',
      headlineAccent: 'ЧЁТНОЕ ЧИСЛО',
      accentMode: 'lime',
      action: 'show_final_answer',
      topExpressionOverride: '0',
      subEquation: '=',
      cards: [{ id: 'c_answer', text: 'чётное', color: 'lime' }],
      transitionStyle: 'pop',
      caption: 'Ноль — чётное число.',
      captionAccent: 'Доказано тремя способами!',
      captionAccentColored: true,
    },
  ],
};

export const lesson: LessonDefinition = {
  subject: 'algebra',
  module: 'numbers-powers',
  slug: '15-nol-chetnoe-ili-nechetnoe',
  order: 15,
  code: meta.code,
  fileName: '15-nol-chetnoe-ili-nechetnoe.txt',
  durationSec: 99.5,
  meta,
  manifest: {
    ...rawManifest,
    ...resolveManifestMedia(meta),
  },
};

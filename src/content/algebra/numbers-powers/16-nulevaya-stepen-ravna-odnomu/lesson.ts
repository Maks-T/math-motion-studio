import type { ScenarioManifest } from '../../../../core/dsl';
import {
  LessonDefinition,
  LessonMeta,
  resolveManifestMedia,
} from '../../../../core/metaSchema';
import rawMeta from './meta.json';

const meta = rawMeta as LessonMeta;

/**
 * Project 16 — Числа и степени: почему любое число (кроме 0) в нулевой степени равно 1.
 * Тайминги шагов предварительные (по длине текста); после озвучки: npm run msm -- ingest.
 */
const rawManifest: ScenarioManifest = {
  id: '16-nulevaya-stepen-ravna-odnomu',
  title: 'НУЛЕВАЯ СТЕПЕНЬ РАВНА 1',
  subject: 'algebra',
  category: 'АЛГЕБРА',
  baseExpression: '5⁰ = 1',
  script: `Сколько будет пять в нулевой степени? А девятьсот девяносто девять в нулевой степени? Ответ один — единица. Не ноль, как многие думают, а именно единица. Сейчас покажу, почему.

Смотри на степени двойки. Два в четвёртой — шестнадцать. Два в кубе — восемь. Два в квадрате — четыре. Два в первой — два. Видишь закономерность? Показатель уменьшается на один, а число каждый раз делится на два.

Делаем следующий шаг. Показатель становится ноль, а два делим на два — получаем один. Значит, два в нулевой степени равно единице.

Проверим на десятке. Десять в кубе — тысяча, десять в квадрате — сто, десять в первой — десять. Следующий шаг — делим на десять. Десять в нулевой — один.

Есть и второе объяснение. Любое число, разделённое на само себя, даёт единицу. Пять в кубе делим на пять в кубе — это сто двадцать пять на сто двадцать пять, то есть один.

А по правилу степеней показатели вычитаются: три минус три — ноль. Получили пять в нулевой степени, и она равна единице.

А почему не ноль? Степень — это умножение. Ноль множителей — значит, мы вообще ничего не умножали, и остаётся единица: она при умножении ничего не меняет.

Одно исключение: ноль в нулевой степени. Этот случай в школе не рассматривают.

Запомни: любое число, кроме нуля, в нулевой степени равно единице. Сохрани, чтобы не забыть.`,
  steps: [
    {
      id: 'p1',
      startTime: 0.0,
      endTime: 14.32,
      triggerWord: 'сколько будет пять в нулевой степени',
      headlineWhite: 'НУЛЕВАЯ СТЕПЕНЬ',
      headlineAccent: 'ЭТО НЕ НОЛЬ!',
      accentMode: 'lime',
      action: 'intro',
      topExpressionOverride: '5⁰ = ?',
      cards: [
        { id: 'c_five', text: '5⁰', color: 'orange' },
        { id: 'c_big', text: '999⁰', color: 'purple' },
      ],
      highlights: [
        { match: '5⁰', color: 'orange', atStart: 0.1, atEnd: 0.45, label: 'сколько?', labelPosition: 'top' },
        { match: 'card:c_five', color: 'orange', atStart: 0.15, atEnd: 0.45 },
        { match: 'card:c_big', color: 'purple', atStart: 0.45, atEnd: 0.7 },
        { match: '?', color: 'lime', atStart: 0.72, atEnd: 1.0, label: 'единица!', labelPosition: 'top' },
      ],
      transitionStyle: 'pop',
      caption: 'Не ноль, как многие думают,',
      captionAccent: 'а именно единица.',
      captionAccentColored: true,
    },
    {
      id: 'p2',
      startTime: 14.32,
      endTime: 31.5,
      triggerWord: 'смотри на степени двойки',
      headlineWhite: 'СТЕПЕНИ',
      headlineAccent: 'ДВОЙКИ',
      accentMode: 'lime',
      action: 'intro',
      topExpressionOverride: '2⁴, 2³, 2², 2¹',
      cards: [
        { id: 'c16', text: '16', color: 'purple' },
        { id: 'c8', text: '8', color: 'purple' },
        { id: 'c4', text: '4', color: 'purple' },
        { id: 'c2', text: '2', color: 'purple' },
      ],
      highlights: [
        { match: '2⁴', color: 'purple', atStart: 0.1, atEnd: 0.3 },
        { match: '2³', color: 'purple', atStart: 0.2, atEnd: 0.4 },
        { match: '2²', color: 'purple', atStart: 0.3, atEnd: 0.5 },
        { match: '2¹', color: 'purple', atStart: 0.4, atEnd: 0.6 },
      ],
      focusArrows: [
        { from: 'card:c16', to: 'card:c8', color: 'lime', style: 'over', badge: '÷ 2', atStart: 0.6, atEnd: 1.0 },
        { from: 'card:c8', to: 'card:c4', color: 'lime', style: 'over', badge: '÷ 2', atStart: 0.7, atEnd: 1.0 },
        { from: 'card:c4', to: 'card:c2', color: 'lime', style: 'over', badge: '÷ 2', atStart: 0.8, atEnd: 1.0 },
      ],
      belowCardsFormula: 'показатель −1  →  число ÷ 2',
      transitionStyle: 'slide',
      caption: 'Показатель уменьшается на 1,',
      captionAccent: 'а число делится на 2.',
      captionAccentColored: true,
    },
    {
      id: 'p3',
      startTime: 31.5,
      endTime: 42.17,
      triggerWord: 'делаем следующий шаг',
      headlineWhite: 'СЛЕДУЮЩИЙ',
      headlineAccent: 'ШАГ — НОЛЬ',
      accentMode: 'lime',
      action: 'intro',
      topExpressionOverride: '2⁴, 2³, 2², 2¹, 2⁰',
      cards: [
        { id: 'c16', text: '16', color: 'purple' },
        { id: 'c8', text: '8', color: 'purple' },
        { id: 'c4', text: '4', color: 'purple' },
        { id: 'c2', text: '2', color: 'purple' },
        { id: 'c1', text: '1', color: 'lime' },
      ],
      highlights: [
        { match: '2⁰', color: 'lime', atStart: 0.15, atEnd: 1.0, label: 'нулевая!', labelPosition: 'top' },
        { match: 'card:c1', color: 'lime', atStart: 0.5, atEnd: 1.0, label: '2 : 2 = 1', labelPosition: 'bottom' },
      ],
      focusArrows: [
        { from: 'card:c2', to: 'card:c1', color: 'lime', style: 'over', badge: '÷ 2', atStart: 0.4, atEnd: 1.0 },
      ],
      belowCardsFormula: '2⁰ = 1',
      transitionStyle: 'morph',
      caption: 'Два делим на два —',
      captionAccent: 'получаем один: 2⁰ = 1.',
      captionAccentColored: true,
    },
    {
      id: 'p4',
      startTime: 42.17,
      endTime: 54.66,
      triggerWord: 'проверим на десятке',
      headlineWhite: 'ПРОВЕРИМ',
      headlineAccent: 'НА ДЕСЯТКЕ',
      accentMode: 'lime',
      action: 'intro',
      topExpressionOverride: '10³, 10², 10¹, 10⁰',
      cards: [
        { id: 'd1000', text: '1000', color: 'orange' },
        { id: 'd100', text: '100', color: 'orange' },
        { id: 'd10', text: '10', color: 'orange' },
        { id: 'd1', text: '1', color: 'lime' },
      ],
      highlights: [
        { match: '10³', color: 'orange', atStart: 0.1, atEnd: 0.3 },
        { match: '10²', color: 'orange', atStart: 0.25, atEnd: 0.45 },
        { match: '10¹', color: 'orange', atStart: 0.4, atEnd: 0.6 },
        { match: '10⁰', color: 'lime', atStart: 0.7, atEnd: 1.0, label: 'это 1', labelPosition: 'top' },
        { match: 'card:d1', color: 'lime', atStart: 0.7, atEnd: 1.0 },
      ],
      focusArrows: [
        { from: 'card:d10', to: 'card:d1', color: 'lime', style: 'over', badge: '÷ 10', atStart: 0.6, atEnd: 1.0 },
      ],
      belowCardsFormula: '10⁰ = 1',
      transitionStyle: 'slide',
      caption: 'С десяткой то же самое:',
      captionAccent: '10⁰ = 1.',
      captionAccentColored: true,
    },
    {
      id: 'p5',
      startTime: 54.66,
      endTime: 68.58,
      triggerWord: 'есть и второе объяснение',
      headlineWhite: 'ВТОРОЕ',
      headlineAccent: 'ОБЪЯСНЕНИЕ',
      accentMode: 'lime',
      action: 'intro',
      topExpressionOverride: '5³ : 5³',
      cards: [
        { id: 'c_val', text: '125 : 125', color: 'purple' },
        { id: 'c_one', text: '= 1', color: 'lime' },
      ],
      highlights: [
        { match: '5³ : 5³', color: 'orange', atStart: 0.1, atEnd: 0.45, label: 'само на себя', labelPosition: 'top' },
        { match: 'card:c_val', color: 'purple', atStart: 0.5, atEnd: 0.75 },
        { match: 'card:c_one', color: 'lime', atStart: 0.78, atEnd: 1.0 },
      ],
      transitionStyle: 'slide',
      caption: 'Число, поделённое на само себя,',
      captionAccent: 'всегда даёт единицу.',
      captionAccentColored: true,
    },
    {
      id: 'p6',
      startTime: 68.58,
      endTime: 78.45,
      triggerWord: 'а по правилу степеней показатели вычитаются',
      headlineWhite: 'ПОКАЗАТЕЛИ',
      headlineAccent: 'ВЫЧИТАЕМ',
      accentMode: 'lime',
      action: 'intro',
      topExpressionOverride: '5³ : 5³',
      cards: [
        { id: 'c_exp', text: '3 − 3 = 0', color: 'coral' },
        { id: 'c_res', text: '5⁰ = 1', color: 'lime' },
      ],
      highlights: [
        { match: 'card:c_exp', color: 'coral', atStart: 0.1, atEnd: 0.55, label: 'показатели', labelPosition: 'bottom' },
        { match: 'card:c_res', color: 'lime', atStart: 0.6, atEnd: 1.0 },
      ],
      focusArrows: [
        { from: 'card:c_exp', to: 'card:c_res', color: 'lime', style: 'over', badge: 'вот оно', atStart: 0.55, atEnd: 1.0 },
      ],
      transitionStyle: 'morph',
      caption: '5³ : 5³ = 5⁰, а это 1,',
      captionAccent: 'значит, 5⁰ = 1.',
      captionAccentColored: true,
    },
    {
      id: 'p7',
      startTime: 78.45,
      endTime: 91.02,
      triggerWord: 'а почему не ноль',
      headlineWhite: 'А ПОЧЕМУ',
      headlineAccent: 'НЕ НОЛЬ?',
      accentMode: 'coral',
      action: 'intro',
      topExpressionOverride: '5⁰ = 1',
      cards: [
        { id: 'c_x5', text: '× 5', color: 'orange', crossedOut: true },
        { id: 'c_unit', text: '1', color: 'lime' },
      ],
      highlights: [
        { match: '5⁰', color: 'orange', atStart: 0.25, atEnd: 0.6, label: 'ноль множителей', labelPosition: 'top' },
        { match: 'card:c_unit', color: 'lime', atStart: 0.65, atEnd: 1.0, label: 'ничего не меняет', labelPosition: 'bottom' },
      ],
      transitionStyle: 'pop',
      caption: 'Степень — это умножение.',
      captionAccent: 'Нет множителей — остаётся 1.',
      captionAccentColored: true,
    },
    {
      id: 'p8',
      startTime: 91.02,
      endTime: 97.56,
      triggerWord: 'одно исключение',
      headlineWhite: 'ОДНО',
      headlineAccent: 'ИСКЛЮЧЕНИЕ',
      accentMode: 'coral',
      action: 'show_error_card',
      topExpressionOverride: '0⁰ = ?',
      cards: [{ id: 'c_zero_zero', text: '0⁰', color: 'coral', crossedOut: true, errorLabel: 'не считаем' }],
      highlights: [
        { match: '0⁰', color: 'coral', atStart: 0.1, atEnd: 1.0, label: 'в школе не рассматривают', labelPosition: 'top' },
      ],
      transitionStyle: 'pop',
      caption: 'Ноль в нулевой степени',
      captionAccent: 'в школе не рассматривают.',
      captionAccentColored: true,
    },
    {
      id: 'p9',
      startTime: 97.56,
      endTime: 105.21,
      triggerWord: 'запомни любое число кроме нуля',
      headlineWhite: 'НУЛЕВАЯ СТЕПЕНЬ',
      headlineAccent: '= ЕДИНИЦА',
      accentMode: 'lime',
      action: 'show_final_answer',
      topExpressionOverride: 'a⁰ = 1',
      subEquation: '=',
      cards: [{ id: 'c_rule', text: 'a не 0', color: 'lime' }],
      transitionStyle: 'pop',
      caption: 'Любое число, кроме нуля,',
      captionAccent: 'в нулевой степени равно 1.',
      captionAccentColored: true,
    },
  ],
};

export const lesson: LessonDefinition = {
  subject: 'algebra',
  module: 'numbers-powers',
  slug: '16-nulevaya-stepen-ravna-odnomu',
  order: 16,
  code: meta.code,
  fileName: '16-nulevaya-stepen-ravna-odnomu.txt',
  durationSec: 105.2,
  meta,
  manifest: {
    ...rawManifest,
    ...resolveManifestMedia(meta),
  },
};

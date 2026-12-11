import type { ScenarioManifest } from '../../../../core/dsl';
import {
  LessonDefinition,
  LessonMeta,
  resolveManifestMedia,
} from '../../../../core/metaSchema';
import rawMeta from './meta.json';

const meta = rawMeta as LessonMeta;

const rawManifest: ScenarioManifest = {
  id: '03-minus-pered-skobkoy',
  title: 'МИНУС ПЕРЕД СКОБКОЙ',
  category: 'АЛГЕБРА',
  baseExpression: '5 - (3x - 2)',
  script: `В этом примере легко потерять один плюс.

Смотри. Из пяти вычитаем всё, что в скобках. А там три икс минус два.

Минус перед скобкой меняет знак у каждого слагаемого.

Перед тремя икс прячется плюс. Мы его просто не пишем.

Меняем плюс на минус. Получаем минус три икс.

А теперь следи за двойкой.

Вот тут часто забывают поменять знак.

Было минус два, стало плюс два.

Получаем пять минус три икс плюс два.

Переносим двойку поближе к пятёрке. И плюс забираем с собой!

Пять плюс два — семь.

Осталось семь минус три икс.

Поставим икс на первое место.

Готово! Минус три икс плюс семь.`,
  steps: [
    {
      id: 's1',
      startTime: 0.0,
      endTime: 2.3,
      triggerWord: 'потерять один плюс',
      headlineWhite: 'МИНУС ПЕРЕД',
      headlineAccent: 'СКОБКОЙ',
      accentMode: 'lime',
      action: 'intro',
      transitionStyle: 'fade',
      caption: 'В этом примере легко',
      captionAccent: 'потерять один плюс.',
    },
    {
      id: 's2',
      startTime: 2.3,
      endTime: 5.7,
      triggerWord: 'вычитаем всё, что в скобках',
      headlineWhite: 'МИНУС ПЕРЕД',
      headlineAccent: 'СКОБКОЙ',
      accentMode: 'lime',
      action: 'highlight_sign',
      target: 'minus_bracket',
      annotationText: 'вот он',
      transitionStyle: 'fade',
      caption: 'Из пяти вычитаем всё,',
      captionAccent: 'что стоит в скобках.',
    },
    {
      id: 's3',
      startTime: 5.7,
      endTime: 8.6,
      triggerWord: 'три икс минус два',
      headlineWhite: 'ЧАСТАЯ',
      headlineAccent: 'ОШИБКА',
      accentMode: 'coral',
      action: 'show_wrong_branch',
      wrongExpression: '5 - 3x - 2',
      crossAt: 'last_minus',
      transitionStyle: 'pop',
      caption: 'Забыли поменять знак у двойки.',
      captionAccent: 'Сейчас покажем, как правильно.',
    },
    {
      id: 's4',
      startTime: 8.6,
      endTime: 12.2,
      triggerWord: 'меняет знак у каждого слагаемого',
      headlineWhite: 'МЕНЯЕМ',
      headlineAccent: 'ОБА ЗНАКА',
      accentMode: 'lime',
      action: 'highlight_terms',
      transitionStyle: 'fade',
      caption: 'Разберём каждое слагаемое',
      captionAccent: 'по очереди.',
    },
    {
      id: 's5',
      startTime: 12.2,
      endTime: 16.4,
      triggerWord: 'прячется плюс',
      headlineWhite: 'СКРЫТЫЙ',
      headlineAccent: 'ПЛЮС',
      accentMode: 'lime',
      action: 'reveal_hidden_plus',
      topExpressionOverride: '5 - (+3x - 2)',
      annotationText: 'скрытый +',
      cards: [{ id: 'c5', text: '5', color: 'orange' }],
      transitionStyle: 'slide',
      caption: 'Перед 3x есть плюс.',
      captionAccent: 'Обычно его не пишут.',
    },
    {
      id: 's6',
      startTime: 16.4,
      endTime: 20.4,
      triggerWord: 'меняем плюс на минус',
      headlineWhite: 'ПЛЮС СТАЛ',
      headlineAccent: 'МИНУСОМ',
      accentMode: 'lime',
      action: 'apply_distributive_minus',
      target: 'c3x',
      topExpressionOverride: '5 - (+3x - 2)',
      cards: [
        { id: 'c5', text: '5', color: 'orange' },
        { id: 'c3x', text: '− 3x', color: 'purple' },
      ],
      transitionStyle: 'morph',
      caption: 'Первое слагаемое',
      captionAccent: '+3x  →  −3x',
      captionAccentColored: true,
    },
    {
      id: 's7',
      startTime: 20.4,
      endTime: 24.4,
      triggerWord: 'следи за двойкой',
      headlineWhite: 'СЛЕДИ ЗА',
      headlineAccent: 'ДВОЙКОЙ',
      accentMode: 'lime',
      action: 'show_error_card',
      target: '2',
      topExpressionOverride: '5 - (+3x - 2)',
      cards: [
        { id: 'c5', text: '5', color: 'orange' },
        { id: 'c3x', text: '− 3x', color: 'purple' },
        { id: 'c2', text: '− 2', color: 'coral', crossedOut: true, errorLabel: 'ошибка' },
      ],
      transitionStyle: 'pop',
      caption: 'Здесь часто забывают',
      captionAccent: 'поменять знак у двойки.',
      captionAccentColored: true,
    },
    {
      id: 's8',
      startTime: 24.4,
      endTime: 28.4,
      triggerWord: 'стало плюс два',
      headlineWhite: 'МИНУС СТАЛ',
      headlineAccent: 'ПЛЮСОМ',
      accentMode: 'lime',
      action: 'apply_distributive_minus',
      target: 'c2',
      topExpressionOverride: '5 - (+3x - 2)',
      cards: [
        { id: 'c5', text: '5', color: 'orange' },
        { id: 'c3x', text: '− 3x', color: 'purple' },
        { id: 'c2', text: '+ 2', color: 'orange' },
      ],
      transitionStyle: 'morph',
      caption: 'Второе слагаемое',
      captionAccent: '−2  →  +2',
      captionAccentColored: true,
    },
    {
      id: 's9',
      startTime: 28.4,
      endTime: 31.6,
      triggerWord: 'пять минус три икс плюс два',
      headlineWhite: 'СКОБКИ',
      headlineAccent: 'РАСКРЫТЫ',
      accentMode: 'lime',
      action: 'drop_term',
      topExpressionOverride: '5 - (+3x - 2)',
      cards: [
        { id: 'c5', text: '5', color: 'orange' },
        { id: 'c3x', text: '− 3x', color: 'purple' },
        { id: 'c2', text: '+ 2', color: 'orange' },
      ],
      transitionStyle: 'fade',
      caption: 'Пятёрка осталась на месте.',
      captionAccent: 'Внутри сменились оба знака.',
    },
    {
      id: 's10',
      startTime: 31.6,
      endTime: 35.6,
      triggerWord: 'поближе к пятёрке',
      headlineWhite: 'ЧИСЛА',
      headlineAccent: 'ВМЕСТЕ',
      accentMode: 'lime',
      action: 'group_terms',
      terms: ['5', '+2'],
      topExpressionOverride: '5 - (+3x - 2)',
      cards: [
        { id: 'c5', text: '5', color: 'orange' },
        { id: 'c2', text: '+ 2', color: 'orange' },
        { id: 'c3x', text: '− 3x', color: 'purple' },
      ],
      transitionStyle: 'slide',
      caption: 'Двойку переносим к пятёрке',
      captionAccent: 'вместе со знаком плюс.',
    },
    {
      id: 's11',
      startTime: 35.6,
      endTime: 37.9,
      triggerWord: 'пять плюс два — семь',
      headlineWhite: 'СКЛАДЫВАЕМ',
      headlineAccent: 'ЧИСЛА',
      accentMode: 'lime',
      action: 'collect_constants',
      terms: ['5', '+2'],
      topExpressionOverride: '5 - (+3x - 2)',
      cards: [
        { id: 'c7', text: '7', color: 'orange' },
        { id: 'c3x', text: '− 3x', color: 'purple' },
      ],
      transitionStyle: 'morph',
      caption: '5 + 2 = 7',
      captionAccent: 'Слагаемое −3x оставляем целиком.',
    },
    {
      id: 's12',
      startTime: 37.9,
      endTime: 40.3,
      triggerWord: 'семь минус три икс',
      headlineWhite: 'ВЫРАЖЕНИЕ',
      headlineAccent: 'УПРОСТИЛИ',
      accentMode: 'lime',
      action: 'drop_term',
      topExpressionOverride: '5 - (+3x - 2)',
      cards: [
        { id: 'c7', text: '7', color: 'orange' },
        { id: 'c3x', text: '− 3x', color: 'purple' },
      ],
      transitionStyle: 'fade',
      caption: 'Осталось поставить слагаемое',
      captionAccent: 'с иксом на первое место.',
    },
    {
      id: 's13',
      startTime: 40.3,
      endTime: 43.0,
      triggerWord: 'икс на первое место',
      headlineWhite: 'МЕНЯЕМ',
      headlineAccent: 'МЕСТАМИ',
      accentMode: 'lime',
      action: 'swap_terms',
      topExpressionOverride: '5 - (+3x - 2)',
      cards: [
        { id: 'c3x', text: '− 3x', color: 'purple' },
        { id: 'c7', text: '+ 7', color: 'orange' },
      ],
      transitionStyle: 'slide',
      caption: 'Минус остаётся с 3x.',
      captionAccent: 'Перед семёркой пишем плюс.',
    },
    {
      id: 's14',
      startTime: 43.0,
      endTime: 46.2,
      triggerWord: 'минус три икс плюс семь',
      headlineWhite: 'ИТОГОВЫЙ',
      headlineAccent: 'ОТВЕТ',
      accentMode: 'lime',
      action: 'show_final_answer',
      topExpressionOverride: '5 - (+3x - 2)',
      subEquation: '=',
      cards: [
        { id: 'c3x', text: '− 3x', color: 'purple' },
        { id: 'c7', text: '+ 7', color: 'orange' },
      ],
      transitionStyle: 'fade',
      caption: 'Минус перед скобкой меняет знак',
      captionAccent: 'каждого слагаемого внутри.',
      captionAccentColored: true,
    },
  ],
};

export const PRESET_01_MINUS_BRACKET: ScenarioManifest = {
  ...rawManifest,
  ...resolveManifestMedia(meta),
};

export const lesson: LessonDefinition = {
  subject: 'algebra',
  module: 'brackets-signs',
  slug: '03-minus-pered-skobkoy',
  order: 1,
  code: meta.code,
  fileName: '03-minus-pered-skobkoy.txt',
  durationSec: 46.2,
  meta,
  manifest: PRESET_01_MINUS_BRACKET,
};

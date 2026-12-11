import type { ScenarioManifest } from '../../../../core/dsl';
import {
  LessonDefinition,
  LessonMeta,
  resolveManifestMedia,
} from '../../../../core/metaSchema';
import rawMeta from './meta.json';

const meta = rawMeta as LessonMeta;

export const CHEM_06_VALENCE_CROSS: ScenarioManifest = {
  id: 'chem-06-valence-cross',
  title: 'КРЕСТ-НАКРЕСТ И ЛОВУШКА CO₂',
  subject: 'chemistry',
  category: 'ХИМИЯ',
  baseExpression: 'P[V] O[II]',
  script: `Правило крест-накрест для химических формул работает за три секунды. Но в нём есть одна ловушка!

Сначала простой пример. Фосфор с валентностью пять и кислород с валентностью два. Спускаем валентности крест-накрест. Пятёрка идёт к кислороду, двойка — к фосфору.

Получаем пэ два о пять. Двойка и пятёрка не сокращаются, ответ готов!

А теперь ловушка. Углерод с валентностью четыре и кислород с валентностью два.

Если просто перенести крест-накрест, выйдет цэ два о четыре. Стоп! Это частая ошибка! Оба индекса делятся на два, их обязательно нужно сократить.

Делим на два. Получается цэ один о два. Индекс один в химии не пишется.

Правильная формула — цэ о два, углекислый газ! Всегда проверяй, можно ли сократить индексы.`,
  steps: [
    {
      id: 'c6_1',
      startTime: 0.0,
      endTime: 3.2,
      triggerWord: 'есть одна ловушка',
      headlineWhite: 'ПРАВИЛО',
      headlineAccent: 'КРЕСТ-НАКРЕСТ',
      accentMode: 'lime',
      action: 'show_valence',
      transitionStyle: 'fade',
      caption: 'Составим формулу за 3 секунды,',
      captionAccent: 'но берегись одной ловушки!',
      captionAccentColored: true,
    },
    {
      id: 'c6_2',
      startTime: 3.2,
      endTime: 7.4,
      triggerWord: 'спускаем крест-накрест',
      headlineWhite: 'ПЕРЕНОСИМ',
      headlineAccent: 'КРЕСТ-НАКРЕСТ',
      accentMode: 'lime',
      action: 'cross_valence',
      cards: [{ id: 'p2o5', text: 'P₂O₅', color: 'lime' }],
      transitionStyle: 'pop',
      caption: 'V идёт индексом к кислороду,',
      captionAccent: 'II идёт индексом к фосфору.',
      captionAccentColored: true,
    },
    {
      id: 'c6_3',
      startTime: 7.4,
      endTime: 10.8,
      triggerWord: 'не сокращаются',
      headlineWhite: 'ПРОВЕРЯЕМ',
      headlineAccent: 'ИНДЕКСЫ',
      accentMode: 'lime',
      action: 'drop_term',
      topExpressionOverride: 'P₂O₅',
      subEquation: '2 и 5 не сокращаются',
      cards: [{ id: 'p2o5', text: 'P₂O₅', color: 'lime' }],
      transitionStyle: 'fade',
      caption: 'Общего делителя у 2 и 5 нет.',
      captionAccent: 'Формула P₂O₅ готова!',
    },
    {
      id: 'c6_4',
      startTime: 10.8,
      endTime: 14.8,
      triggerWord: 'а теперь ловушка',
      headlineWhite: 'А ТЕПЕРЬ',
      headlineAccent: 'ЛОВУШКА',
      accentMode: 'lime',
      action: 'cross_valence',
      topExpressionOverride: 'C[IV] O[II]',
      cards: [{ id: 'c2o4', text: 'C₂O₄', color: 'orange' }],
      transitionStyle: 'pop',
      caption: 'Углерод (IV) и кислород (II).',
      captionAccent: 'Крест-накрест даёт C₂O₄...',
    },
    {
      id: 'c6_5',
      startTime: 14.8,
      endTime: 18.8,
      triggerWord: 'это частая ошибка',
      headlineWhite: 'ЧАСТАЯ',
      headlineAccent: 'ОШИБКА',
      accentMode: 'coral',
      action: 'show_error_card',
      topExpressionOverride: 'C₂O₄',
      cards: [
        {
          id: 'c2o4',
          text: 'C₂O₄',
          color: 'coral',
          crossedOut: true,
          errorLabel: 'не сократили!',
        },
      ],
      transitionStyle: 'pop',
      caption: 'Оставлять C₂O₄ нельзя!',
      captionAccent: 'Оба индекса делятся на 2.',
      captionAccentColored: true,
    },
    {
      id: 'c6_6',
      startTime: 18.8,
      endTime: 23.0,
      triggerWord: 'делим на 2',
      headlineWhite: 'СОКРАЩАЕМ',
      headlineAccent: 'НА ДВА',
      accentMode: 'lime',
      action: 'simplify_indices',
      topExpressionOverride: 'C₂O₄',
      annotationText: '÷ 2',
      subEquation: '2 : 2 = 1   ·   4 : 2 = 2',
      cards: [
        { id: 'c1o2', text: 'C₁O₂', color: 'purple' },
        { id: 'co2', text: 'CO₂', color: 'lime' },
      ],
      transitionStyle: 'morph',
      caption: 'Индекс 1 в формулах не пишут.',
      captionAccent: 'C₁O₂  →  CO₂!',
      captionAccentColored: true,
    },
    {
      id: 'c6_7',
      startTime: 23.0,
      endTime: 26.8,
      triggerWord: 'проверяй можно ли сократить',
      headlineWhite: 'ИТОГОВЫЙ',
      headlineAccent: 'ОТВЕТ',
      accentMode: 'lime',
      action: 'show_final_answer',
      topExpressionOverride: 'C[IV]O[II]₂',
      subEquation: '=',
      cards: [{ id: 'co2', text: 'CO₂', color: 'lime' }],
      transitionStyle: 'fade',
      caption: 'После «крест-накрест» всегда проверяй,',
      captionAccent: 'можно ли сократить индексы!',
      captionAccentColored: true,
    },
  ],
};

export const lesson: LessonDefinition = {
  subject: 'chemistry',
  module: 'valence',
  slug: '06-valence-cross',
  order: 4,
  code: meta.code,
  fileName: '10_(58-63)_§9_krest-nakrest.txt',
  durationSec: 26.8,
  meta,
  manifest: {
    ...CHEM_06_VALENCE_CROSS,
    ...resolveManifestMedia(meta),
  },
};

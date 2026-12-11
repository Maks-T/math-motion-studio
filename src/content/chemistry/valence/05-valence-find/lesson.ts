import type { ScenarioManifest } from '../../../../core/dsl';
import {
  LessonDefinition,
  LessonMeta,
  resolveManifestMedia,
} from '../../../../core/metaSchema';
import rawMeta from './meta.json';

const meta = rawMeta as LessonMeta;

export const CHEM_05_VALENCE_FIND: ScenarioManifest = {
  id: 'chem-05-valence-find',
  title: 'КАК НАЙТИ ВАЛЕНТНОСТЬ В SO₃ И SO₂',
  subject: 'chemistry',
  category: 'ХИМИЯ',
  baseExpression: 'S[x]O[II]₃',
  script: `Как узнать валентность серы в эс о три, если в таблице у неё три разных варианта? Два, четыре и шесть.

Запомни золотое правило бинарных соединений. Общее число единиц валентности у обоих элементов всегда равно!

Кислород почти всегда двухвалентен. Ставим над ним римскую два. Валентность два умножаем на индекс три. Получаем шесть единиц.

У серы индекс один. Значит, икс умножить на один тоже равно шести.

Отсюда валентность серы в эс о три равна шести. Пишем римскую шесть.

А теперь проверь себя на эс о два! У кислорода снова два. Умножаем на индекс два — получаем четыре. Значит, здесь валентность серы равна четырём.

Одно правило, и переменная валентность больше не пугает.`,
  steps: [
    {
      id: 'c5_1',
      startTime: 0.0,
      endTime: 3.4,
      triggerWord: 'три разных варианта',
      headlineWhite: 'ПЕРЕМЕННАЯ',
      headlineAccent: 'ВАЛЕНТНОСТЬ',
      accentMode: 'lime',
      action: 'show_valence',
      target: 'S',
      annotationText: 'ищем x',
      transitionStyle: 'fade',
      caption: 'У серы валентность бывает II, IV, VI.',
      captionAccent: 'Какая именно в формуле SO₃?',
      captionAccentColored: true,
    },
    {
      id: 'c5_2',
      startTime: 3.4,
      endTime: 7.0,
      triggerWord: 'кислород двухвалентен',
      headlineWhite: 'ПОСТОЯННАЯ',
      headlineAccent: 'ВАЛЕНТНОСТЬ O',
      accentMode: 'lime',
      action: 'show_valence',
      target: 'O',
      annotationText: 'всегда II',
      transitionStyle: 'pop',
      caption: 'Кислород в оксидах всегда имеет',
      captionAccent: 'постоянную валентность II.',
      captionAccentColored: true,
    },
    {
      id: 'c5_3',
      startTime: 7.0,
      endTime: 11.0,
      triggerWord: 'два умножаем на три',
      headlineWhite: 'УМНОЖАЕМ',
      headlineAccent: 'НА ИНДЕКС',
      accentMode: 'lime',
      action: 'drop_term',
      subEquation: 'II · 3 = 6',
      cards: [
        { id: 'v_o', text: 'II · 3', color: 'orange' },
        { id: 'v_6', text: '= 6', color: 'lime' },
      ],
      transitionStyle: 'slide',
      caption: 'Число единиц валентности кислорода:',
      captionAccent: 'валентность × индекс = 6.',
    },
    {
      id: 'c5_4',
      startTime: 11.0,
      endTime: 15.0,
      triggerWord: 'x умножить на 1 равно 6',
      headlineWhite: 'ПРИРАВНИВАЕМ',
      headlineAccent: 'ОБЕ ЧАСТИ',
      accentMode: 'lime',
      action: 'drop_term',
      subEquation: 'x · 1 = II · 3 = 6',
      cards: [
        { id: 'v_s', text: 'x = 6 : 1', color: 'purple' },
        { id: 'v_ans', text: 'VI', color: 'lime' },
      ],
      transitionStyle: 'morph',
      caption: 'Делим 6 на индекс серы (1)',
      captionAccent: 'и записываем римской цифрой: VI.',
      captionAccentColored: true,
    },
    {
      id: 'c5_5',
      startTime: 15.0,
      endTime: 18.6,
      triggerWord: 'валентность серы равна шести',
      headlineWhite: 'ВАЛЕНТНОСТЬ',
      headlineAccent: 'НАЙДЕНА',
      accentMode: 'lime',
      action: 'show_valence',
      topExpressionOverride: 'S[VI]O[II]₃',
      subEquation: 'VI · 1 = II · 3',
      cards: [{ id: 'v_ans', text: 'S (VI)', color: 'lime' }],
      transitionStyle: 'pop',
      caption: 'В оксиде серы SO₃',
      captionAccent: 'сера шестивалентна (VI).',
      captionAccentColored: true,
    },
    {
      id: 'c5_6',
      startTime: 18.6,
      endTime: 22.8,
      triggerWord: 'проверь себя на SO2',
      headlineWhite: 'А ТЕПЕРЬ',
      headlineAccent: 'В ФОРМУЛЕ SO₂',
      accentMode: 'lime',
      action: 'show_valence',
      target: 'S',
      annotationText: 'x · 1 = II · 2',
      topExpressionOverride: 'S[x]O[II]₂',
      subEquation: 'II · 2 = 4  →  x = IV',
      cards: [
        { id: 'v_o2', text: 'II · 2 = 4', color: 'orange' },
        { id: 'v_s2', text: 'S (IV)', color: 'lime' },
      ],
      transitionStyle: 'slide',
      caption: 'В SO₂ у кислорода 4 единицы.',
      captionAccent: 'Значит, у серы здесь валентность IV!',
      captionAccentColored: true,
    },
    {
      id: 'c5_7',
      startTime: 22.8,
      endTime: 26.5,
      triggerWord: 'сумма единиц всегда равна',
      headlineWhite: 'ЗОЛОТОЕ',
      headlineAccent: 'ПРАВИЛО',
      accentMode: 'lime',
      action: 'show_final_answer',
      topExpressionOverride: 'S[IV]O[II]₂',
      subEquation: 'IV · 1 = II · 2',
      cards: [
        { id: 'f_so3', text: 'SO₃ → VI', color: 'purple' },
        { id: 'f_so2', text: 'SO₂ → IV', color: 'lime' },
      ],
      transitionStyle: 'fade',
      caption: 'Валентность × индекс слева',
      captionAccent: '= валентность × индекс справа!',
      captionAccentColored: true,
    },
  ],
};

export const lesson: LessonDefinition = {
  subject: 'chemistry',
  module: 'valence',
  slug: '05-valence-find',
  order: 3,
  code: meta.code,
  fileName: '10_(58-63)_§9_valentnost-so3.txt',
  durationSec: 26.5,
  meta,
  manifest: {
    ...CHEM_05_VALENCE_FIND,
    ...resolveManifestMedia(meta),
  },
};

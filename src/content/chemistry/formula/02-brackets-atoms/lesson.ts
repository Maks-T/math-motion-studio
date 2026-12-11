import type { ScenarioManifest } from '../../../../core/dsl';
import {
  LessonDefinition,
  LessonMeta,
  resolveManifestMedia,
} from '../../../../core/metaSchema';
import rawMeta from './meta.json';

const meta = rawMeta as LessonMeta;

export const CHEM_02_BRACKETS_ATOMS: ScenarioManifest = {
  id: 'chem-02-brackets-atoms',
  title: 'СКОБКИ В ФОРМУЛЕ: Al₂(SO₄)₃',
  subject: 'chemistry',
  category: 'ХИМИЯ',
  baseExpression: 'Al₂(SO₄)₃',
  script: `Сколько всего атомов в формуле Al₂(SO₄)₃? Почти все ошибаются при первом подсчёте!

Читаем формулу правильно: алюминий-два-эс-о-четыре-трижды.

Частая ошибка: складывают видимые цифры 2 + 1 + 4 = 7 и забывают про скобки!

Запомни правило: индекс 3 за скобкой умножает число КАЖДОГО атома внутри скобки.

Алюминий стоит до скобки — его просто 2 атома.

Внутри скобки одна сера S: умножаем 1 на 3 — получаем 3 атома серы.

Кислорода внутри 4: умножаем 4 на 3 — получаем 12 атомов кислорода!

Теперь складываем все атомы: 2 + 3 + 12 = 17 атомов.

Запомни: скобки в химии работают точно так же, как множитель за скобкой в алгебре!`,
  steps: [
    {
      id: 'c2_1',
      startTime: 0.0,
      endTime: 3.2,
      triggerWord: 'сколько всего атомов',
      headlineWhite: 'СКОЛЬКО АТОМОВ',
      headlineAccent: 'В ФОРМУЛЕ?',
      accentMode: 'lime',
      action: 'intro',
      transitionStyle: 'fade',
      caption: 'Посчитаем общее число атомов',
      captionAccent: 'в формуле Al₂(SO₄)₃.',
      captionAccentColored: true,
    },
    {
      id: 'c2_2',
      startTime: 3.2,
      endTime: 6.8,
      triggerWord: 'частая ошибка',
      headlineWhite: 'ЧАСТАЯ',
      headlineAccent: 'ОШИБКА',
      accentMode: 'coral',
      action: 'show_wrong_branch',
      wrongExpression: '2 + 1 + 4 = 7',
      crossAt: '7',
      transitionStyle: 'pop',
      caption: 'Забыли умножить на индекс 3',
      captionAccent: 'за круглыми скобками!',
    },
    {
      id: 'c2_3',
      startTime: 6.8,
      endTime: 10.6,
      triggerWord: 'умножает каждый атом внутри',
      headlineWhite: 'РАСКРЫВАЕМ',
      headlineAccent: 'СКОБКУ ×3',
      accentMode: 'lime',
      action: 'expand_brackets',
      target: 'bracket_subscript',
      annotationText: 'трижды!',
      transitionStyle: 'fade',
      caption: 'Индекс 3 за скобкой относится',
      captionAccent: 'ко всей группе (SO₄).',
      captionAccentColored: true,
    },
    {
      id: 'c2_4',
      startTime: 10.6,
      endTime: 14.8,
      triggerWord: 'алюминия 2, серы 3',
      headlineWhite: 'СЧИТАЕМ',
      headlineAccent: 'КАЖДЫЙ ЭЛЕМЕНТ',
      accentMode: 'lime',
      action: 'drop_term',
      subEquation: 'Al: 2  ·  S: 1×3  ·  O: 4×3',
      cards: [
        { id: 'a_al', text: 'Al: 2', color: 'purple' },
        { id: 'a_s', text: 'S: 3', color: 'purple' },
        { id: 'a_o', text: 'O: 12', color: 'orange' },
      ],
      transitionStyle: 'slide',
      caption: 'Алюминий вне скобки — 2.',
      captionAccent: 'Серы 1·3 = 3, кислорода 4·3 = 12.',
      captionAccentColored: true,
    },
    {
      id: 'c2_5',
      startTime: 14.8,
      endTime: 19.0,
      triggerWord: 'складываем все атомы',
      headlineWhite: 'СКЛАДЫВАЕМ',
      headlineAccent: 'ВСЕ АТОМЫ',
      accentMode: 'lime',
      action: 'collect_constants',
      subEquation: '2 + 3 + 12',
      cards: [{ id: 'a_total', text: '17 атомов', color: 'lime' }],
      transitionStyle: 'morph',
      caption: '2 + 3 + 12 = 17 атомов',
      captionAccent: 'в одной формульной единице!',
      captionAccentColored: true,
    },
    {
      id: 'c2_6',
      startTime: 19.0,
      endTime: 22.8,
      triggerWord: 'как в алгебре',
      headlineWhite: 'ИТОГОВЫЙ',
      headlineAccent: 'ОТВЕТ',
      accentMode: 'lime',
      action: 'show_final_answer',
      subEquation: 'Al : S : O = 2 : 3 : 12',
      cards: [{ id: 'a_total', text: '17 атомов', color: 'lime' }],
      transitionStyle: 'fade',
      caption: 'Индекс за скобкой умножает',
      captionAccent: 'каждый индекс внутри скобки!',
      captionAccentColored: true,
    },
  ],
};

export const lesson: LessonDefinition = {
  subject: 'chemistry',
  module: 'formula',
  slug: '02-brackets-atoms',
  order: 6,
  code: meta.code,
  fileName: '08_(53-56)_§7_skobki-atomi.txt',
  durationSec: 22.8,
  meta,
  manifest: {
    ...CHEM_02_BRACKETS_ATOMS,
    ...resolveManifestMedia(meta),
  },
};

import type { ScenarioManifest } from '../../../../core/dsl';
import {
  LessonDefinition,
  LessonMeta,
  resolveManifestMedia,
} from '../../../../core/metaSchema';
import rawMeta from './meta.json';

const meta = rawMeta as LessonMeta;

export const CHEM_04_MR_AL2SO43: ScenarioManifest = {
  id: 'chem-04-mr-al2so43',
  title: 'ЛОВУШКА СО СКОБКАМИ: Mr(Al₂(SO₄)₃)',
  subject: 'chemistry',
  category: 'ХИМИЯ',
  baseExpression: 'Mr(Al₂(SO₄)₃)',
  script: `Эта формула со скобками валит каждого второго на контрольной по химии. Нужно найти относительную молекулярную массу сульфата алюминия. Алюминий два, эс о четыре, трижды.

Частая ошибка. Берут один атом серы и четыре атома кислорода и забывают про тройку за скобкой!

Смотри. Индекс три за скобкой умножает каждый элемент внутри скобки.

Алюминий стоит вне скобок, его два атома. Серы один умножить на три — три атома. Кислорода четыре умножить на три — двенадцать атомов!

Теперь берём атомные массы из таблицы Менделеева. Алюминий — двадцать семь, сера — тридцать два, кислород — шестнадцать.

Считаем по частям. Дважды двадцать семь — пятьдесят четыре. Трижды тридцать два — девяносто шесть. И двенадцать на шестнадцать — ровно сто девяносто два.

Складываем всё вместе. Пятьдесят четыре плюс девяносто шесть плюс сто девяносто два. Получаем триста сорок два.

Готово! Относительная молекулярная масса равна трёмстам сорока двум. И помни: это безразмерная величина.`,
  steps: [
    {
      id: 'c4_1',
      startTime: 0.0,
      endTime: 3.0,
      triggerWord: 'валит каждого второго',
      headlineWhite: 'МОЛЕКУЛЯРНАЯ',
      headlineAccent: 'МАССА Mr',
      accentMode: 'lime',
      action: 'intro',
      transitionStyle: 'fade',
      caption: 'Эта формула со скобками',
      captionAccent: 'валит 90% на контрольной.',
      captionAccentColored: true,
    },
    {
      id: 'c4_2',
      startTime: 3.0,
      endTime: 6.4,
      triggerWord: 'частая ошибка',
      headlineWhite: 'ЧАСТАЯ',
      headlineAccent: 'ОШИБКА',
      accentMode: 'coral',
      action: 'show_wrong_branch',
      wrongExpression: '2·27 + 32 + 4·16',
      crossAt: '4·16',
      transitionStyle: 'pop',
      caption: 'Забыли умножить группу (SO₄)',
      captionAccent: 'на индекс 3 за скобкой!',
    },
    {
      id: 'c4_3',
      startTime: 6.4,
      endTime: 10.2,
      triggerWord: 'тройка за скобкой умножает',
      headlineWhite: 'ТРОЙКА УМНОЖАЕТ',
      headlineAccent: 'ВСЮ СКОБКУ',
      accentMode: 'lime',
      action: 'expand_brackets',
      target: 'bracket_subscript',
      annotationText: 'умножаем ×3',
      transitionStyle: 'fade',
      caption: 'Индекс 3 за скобкой относится',
      captionAccent: 'и к сере S, и к кислороду O₄.',
      captionAccentColored: true,
    },
    {
      id: 'c4_4',
      startTime: 10.2,
      endTime: 13.8,
      triggerWord: 'алюминия два атома',
      headlineWhite: 'СЧИТАЕМ',
      headlineAccent: 'АТОМЫ',
      accentMode: 'lime',
      action: 'substitute_mass',
      target: 'Al',
      subEquation: 'Al: 2  ·  S: 1×3 = 3  ·  O: 4×3 = 12',
      cards: [
        { id: 'k_al', text: '2 Al', color: 'purple' },
        { id: 'k_s', text: '3 S', color: 'purple' },
        { id: 'k_o', text: '12 O', color: 'lime' },
      ],
      transitionStyle: 'slide',
      caption: 'Серы стало 3 атома,',
      captionAccent: 'а кислорода — целых 12!',
      captionAccentColored: true,
    },
    {
      id: 'c4_5',
      startTime: 13.8,
      endTime: 18.0,
      triggerWord: 'из таблицы Менделеева',
      headlineWhite: 'ПОДСТАВЛЯЕМ',
      headlineAccent: 'МАССЫ Ar',
      accentMode: 'lime',
      action: 'substitute_mass',
      subEquation: '2·Ar(Al) + 3·Ar(S) + 12·Ar(O)',
      belowCardsFormula: 'Ar(Al)=27 · Ar(S)=32 · Ar(O)=16',
      cards: [
        { id: 'k_al', text: '2·27', color: 'orange' },
        { id: 'k_s', text: '+ 3·32', color: 'orange' },
        { id: 'k_o', text: '+ 12·16', color: 'orange' },
      ],
      transitionStyle: 'morph',
      caption: 'Берём округлённые атомные массы',
      captionAccent: 'из таблицы Менделеева.',
    },
    {
      id: 'c4_6',
      startTime: 18.0,
      endTime: 22.8,
      triggerWord: 'считаем по частям',
      headlineWhite: 'СЧИТАЕМ',
      headlineAccent: 'ПО ЧАСТЯМ',
      accentMode: 'lime',
      action: 'drop_term',
      subEquation: '=',
      cards: [
        { id: 'k_al', text: '54', color: 'orange' },
        { id: 'k_s', text: '+ 96', color: 'orange' },
        { id: 'k_o', text: '+ 192', color: 'orange' },
      ],
      transitionStyle: 'morph',
      caption: '2·27 = 54,  3·32 = 96,',
      captionAccent: '12·16 = 192.',
      captionAccentColored: true,
    },
    {
      id: 'c4_7',
      startTime: 22.8,
      endTime: 26.8,
      triggerWord: 'складываем всё вместе',
      headlineWhite: 'СКЛАДЫВАЕМ',
      headlineAccent: 'МАССЫ',
      accentMode: 'lime',
      action: 'collect_constants',
      subEquation: '54 + 96 + 192',
      cards: [{ id: 'k_sum', text: '342', color: 'lime' }],
      transitionStyle: 'morph',
      caption: '54 + 96 = 150',
      captionAccent: '150 + 192 = 342.',
      captionAccentColored: true,
    },
    {
      id: 'c4_8',
      startTime: 26.8,
      endTime: 30.5,
      triggerWord: 'безразмерная величина',
      headlineWhite: 'ИТОГОВЫЙ',
      headlineAccent: 'ОТВЕТ',
      accentMode: 'lime',
      action: 'show_final_answer',
      subEquation: '=',
      cards: [{ id: 'k_sum', text: '342', color: 'lime' }],
      caption: 'Mr — величина безразмерная:',
      captionAccent: 'граммов в ответе не пишем!',
      captionAccentColored: true,
      transitionStyle: 'fade',
    },
  ],
};

export const lesson: LessonDefinition = {
  subject: 'chemistry',
  module: 'molecular-mass',
  slug: '04-mr-al2so43',
  order: 1,
  code: meta.code,
  fileName: '09_(56-58)_§8_mr-al2so43.txt',
  durationSec: 30.5,
  meta,
  manifest: {
    ...CHEM_04_MR_AL2SO43,
    ...resolveManifestMedia(meta),
  },
};

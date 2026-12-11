import type { ScenarioManifest } from '../../../../core/dsl';
import {
  LessonDefinition,
  LessonMeta,
  resolveManifestMedia,
} from '../../../../core/metaSchema';
import rawMeta from './meta.json';

const meta = rawMeta as LessonMeta;

export const CHEM_01_FORMULA_COEFF: ScenarioManifest = {
  id: 'chem-01-formula-coeff',
  title: 'ИНДЕКС И КОЭФФИЦИЕНТ: 2H₂O',
  subject: 'chemistry',
  category: 'ХИМИЯ',
  baseExpression: '2H₂O',
  script: `Почему запись 2H₂ и 4H — это вообще не одно и то же?

Запомни два числа в химической формуле.

Большая цифра СПЕРЕДИ — это коэффициент. Она показывает число отдельных молекул.

Маленькая цифра СНИЗУ справа — это индекс. Она показывает число атомов внутри одной молекулы.

Смотри на 2H₂O: коэффициент 2 означает две молекулы воды.

Частая ошибка: считают, что здесь всего два атома водорода.

Нет! Коэффициент умножает каждый индекс в молекуле.

Водорода: 2 умножить на 2 — получаем 4 атома H.

Кислорода: у него скрытый индекс 1, умножаем на 2 — получаем 2 атома O.

Итог: в 2H₂O — четыре атома водорода и два атома кислорода!`,
  steps: [
    {
      id: 'c1_1',
      startTime: 0.0,
      endTime: 3.2,
      triggerWord: 'не одно и то же',
      headlineWhite: 'ИНДЕКС И',
      headlineAccent: 'КОЭФФИЦИЕНТ',
      accentMode: 'lime',
      action: 'intro',
      transitionStyle: 'fade',
      caption: 'Две цифры в формуле 2H₂O,',
      captionAccent: 'которые постоянно путают.',
      captionAccentColored: true,
    },
    {
      id: 'c1_2',
      startTime: 3.2,
      endTime: 6.8,
      triggerWord: 'большая цифра спереди',
      headlineWhite: 'ЦИФРА СПЕРЕДИ',
      headlineAccent: 'КОЭФФИЦИЕНТ',
      accentMode: 'lime',
      action: 'highlight_sign',
      target: 'coefficient',
      annotationText: 'число молекул',
      cards: [{ id: 'f_mol', text: '2 молекулы', color: 'lime' }],
      transitionStyle: 'pop',
      caption: 'Коэффициент стоит перед формулой',
      captionAccent: 'и показывает число молекул.',
    },
    {
      id: 'c1_3',
      startTime: 6.8,
      endTime: 10.6,
      triggerWord: 'маленькая цифра снизу',
      headlineWhite: 'ЦИФРА СНИЗУ',
      headlineAccent: 'ИНДЕКС',
      accentMode: 'lime',
      action: 'substitute_mass',
      target: '2',
      topExpressionOverride: 'H₂O',
      annotationText: 'атомы в 1 молекуле',
      cards: [
        { id: 'f_h1', text: '2 H', color: 'purple' },
        { id: 'f_o1', text: '1 O', color: 'orange' },
      ],
      transitionStyle: 'slide',
      caption: 'Индекс 2 говорит: в одной молекуле',
      captionAccent: 'два атома водорода и один кислорода.',
    },
    {
      id: 'c1_4',
      startTime: 10.6,
      endTime: 14.2,
      triggerWord: 'частая ошибка',
      headlineWhite: 'ЧАСТАЯ',
      headlineAccent: 'ОШИБКА',
      accentMode: 'coral',
      action: 'show_wrong_branch',
      wrongExpression: '2H₂O → 2 атома H',
      crossAt: '2 атома',
      transitionStyle: 'pop',
      caption: 'Забыли умножить коэффициент на индекс!',
      captionAccent: 'Две молекулы — атомов вдвое больше.',
    },
    {
      id: 'c1_5',
      startTime: 14.2,
      endTime: 18.2,
      triggerWord: 'коэффициент умножает каждый индекс',
      headlineWhite: 'УМНОЖАЕМ',
      headlineAccent: 'НА КОЭФФИЦИЕНТ',
      accentMode: 'lime',
      action: 'show_distribution_arcs',
      target: 'coefficient',
      subEquation: 'H: 2 · 2 = 4   ·   O: 2 · 1 = 2',
      cards: [
        { id: 'f_h2', text: '4 H', color: 'purple' },
        { id: 'f_o2', text: '2 O', color: 'orange' },
      ],
      transitionStyle: 'morph',
      caption: 'Коэффициент 2 умножает и H₂, и O.',
      captionAccent: 'Получаем 4 атома H и 2 атома O.',
      captionAccentColored: true,
    },
    {
      id: 'c1_6',
      startTime: 18.2,
      endTime: 22.0,
      triggerWord: 'всего 6 атомов',
      headlineWhite: 'ИТОГОВЫЙ',
      headlineAccent: 'СОСТАВ',
      accentMode: 'lime',
      action: 'show_final_answer',
      subEquation: '4 + 2 = 6 атомов',
      cards: [
        { id: 'f_h2', text: '4 H', color: 'purple' },
        { id: 'f_o2', text: '2 O', color: 'orange' },
      ],
      transitionStyle: 'fade',
      caption: 'Коэффициент — сколько молекул.',
      captionAccent: 'Индекс — сколько атомов в молекуле!',
      captionAccentColored: true,
    },
  ],
};

export const lesson: LessonDefinition = {
  subject: 'chemistry',
  module: 'formula',
  slug: '01-formula-coeff',
  order: 5,
  code: meta.code,
  fileName: '08_(53-56)_§7_indeks-koeff.txt',
  durationSec: 22,
  meta,
  manifest: {
    ...CHEM_01_FORMULA_COEFF,
    ...resolveManifestMedia(meta),
  },
};

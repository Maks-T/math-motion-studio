import { ScenarioManifest } from './dsl';

/**
 * CHEM-04 (§8 Относительная молекулярная масса, стр. 51 учебника):
 * Mr(Al₂(SO₄)₃) = 2·27 + 3·32 + 12·16 = 342
 * Classic exam trap: forgetting to multiply S and O₄ by outer bracket index 3!
 */
export const CHEM_04_MR_AL2SO43: ScenarioManifest = {
  id: 'chem-04-mr-al2so43',
  title: 'ЛОВУШКА СО СКОБКАМИ: Mr(Al₂(SO₄)₃)',
  subject: 'chemistry',
  category: 'ХИМИЯ',
  baseExpression: 'Mr(Al₂(SO₄)₃)',
  script: `Эта формула со скобками валит каждого второго на контрольной по химии.

Нужно найти относительную молекулярную массу сульфата алюминия — алюминий-два-эс-о-четыре-трижды.

Частая ошибка: берут один атом серы и четыре кислорода, забыв про тройку за скобкой!

Смотри. Индекс три за скобкой умножает КАЖДЫЙ элемент внутри скобки.

Алюминий стоит вне скобок — его два атома.

Серы внутри скобки один атом, умножаем на три — получаем три атома серы.

Кислорода внутри четыре, умножаем на три — получаем двенадцать атомов кислорода!

Теперь берём атомные массы из таблицы Менделеева: алюминий — 27, сера — 32, кислород — 16.

Считаем по частям: дважды 27 — это 54.

Трижды 32 — это 96.

И двенадцать на 16 — ровно 192.

Складываем всё вместе: 54 плюс 96 плюс 192 равно 342.

Готово! Относительная молекулярная масса равна 342. И помни: это безразмерная величина!`,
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

/**
 * CHEM-03 (§8 Относительная молекулярная масса, стр. 50 учебника):
 * Mr(H₂SO₄) = 2·1 + 32 + 4·16 = 98
 */
export const CHEM_03_MR_H2SO4: ScenarioManifest = {
  id: 'chem-03-mr-h2so4',
  title: 'ОТНОСИТЕЛЬНАЯ МОЛЕКУЛЯРНАЯ МАССА H₂SO₄',
  subject: 'chemistry',
  category: 'ХИМИЯ',
  baseExpression: 'Mr(H₂SO₄)',
  script: `Как за 15 секунд посчитать относительную молекулярную массу серной кислоты H₂SO₄?

Главная ошибка новичков — просто сложить атомные массы из таблицы: 1 + 32 + 16 = 49.

Так нельзя! Нужно учитывать число атомов — маленькие индексы внизу.

Водорода два атома: берём 2 умножить на 1.

Серы один атом — индекс 1 не пишут, значит просто плюс 32.

Кислорода четыре атома: 4 умножаем на 16 — это 64.

Складываем: 2 плюс 32 плюс 64 — получаем ровно 98!

Запомни формулу: Mr — это сумма атомных масс всех элементов с учётом их индексов.`,
  steps: [
    {
      id: 'c3_1',
      startTime: 0.0,
      endTime: 3.0,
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
      startTime: 3.0,
      endTime: 6.4,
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
      startTime: 6.4,
      endTime: 10.2,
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
      startTime: 10.2,
      endTime: 13.8,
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
      startTime: 13.8,
      endTime: 17.4,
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
      startTime: 17.4,
      endTime: 21.5,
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
      startTime: 21.5,
      endTime: 25.0,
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

/**
 * CHEM-05 (§9 Валентность, стр. 54–55 учебника):
 * Определение валентности по формуле: SO₃ (VI) и SO₂ (IV)
 */
export const CHEM_05_VALENCE_FIND: ScenarioManifest = {
  id: 'chem-05-valence-find',
  title: 'КАК НАЙТИ ВАЛЕНТНОСТЬ В SO₃ И SO₂',
  subject: 'chemistry',
  category: 'ХИМИЯ',
  baseExpression: 'S[x]O[II]₃',
  script: `Как узнать валентность серы в SO₃, если в таблице у неё три разных варианта: II, IV и VI?

Запомни золотое правило бинарных соединений: общее число единиц валентности у обоих элементов всегда равно!

Кислород почти всегда двухвалентен — ставим над ним римскую II.

Считаем все единицы валентности у кислорода: валентность два умножаем на индекс три — получаем 6.

У серы индекс 1. Значит, x умножить на 1 тоже равно 6!

Отсюда валентность серы в SO₃ равна шести — пишем римскую VI.

А теперь проверь себя на SO₂!

У кислорода снова II, умножаем на индекс 2 — получаем 4.

Значит, здесь валентность серы равна четырём — IV!

Одна формула — и переменная валентность больше не пугает.`,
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

/**
 * CHEM-06 (§9 Валентность, стр. 56 учебника):
 * Составление формул крест-накрест: P[V]O[II] → P₂O₅ и ловушка C[IV]O[II] → C₂O₄ → CO₂
 */
export const CHEM_06_VALENCE_CROSS: ScenarioManifest = {
  id: 'chem-06-valence-cross',
  title: 'КРЕСТ-НАКРЕСТ И ЛОВУШКА CO₂',
  subject: 'chemistry',
  category: 'ХИМИЯ',
  baseExpression: 'P[V] O[II]',
  script: `Правило крест-накрест для химических формул работает за 3 секунды... но в нём есть одна ловушка!

Сначала простой пример: фосфор с валентностью V и кислород с валентностью II.

Спускаем валентности крест-накрест вниз: пятёрка идёт к кислороду, двойка — к фосфору.

Получаем формулу P₂O₅. Двойка и пятёрка не сокращаются — ответ готов!

А теперь ловушка! Углерод с валентностью IV и кислород с валентностью II.

Если просто перенести крест-накрест, выйдет C₂O₄.

СТОП! Это частая ошибка! Оба индекса делятся на два — их обязательно нужно сократить!

Делим на 2: получаем C₁O₂. Индекс 1 в химии не пишется.

Правильная формула — CO₂, углекислый газ! Всегда проверяй, можно ли сократить индексы.`,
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

/**
 * CHEM-01 (§7 Химическая формула, стр. 47–48 учебника, Таблица 3):
 * Индекс vs Коэффициент: 2H₂ vs 3H и подсчёт атомов в 2H₂O
 */
export const CHEM_01_FORMULA_COEFF: ScenarioManifest = {
  id: 'chem-01-formula-coeff',
  title: 'ИНДЕКС И КОЭФФИЦИЕНТ: 2H₂O',
  subject: 'chemistry',
  category: 'ХИМИЯ',
  baseExpression: '2H₂O',
  script: `В записи два аш два о стоят две разные цифры. Их постоянно путают.

Большая цифра спереди — это коэффициент. Она показывает число молекул. Здесь их две.

Маленькая цифра снизу — это индекс. Она показывает число атомов в одной молекуле. В одной молекуле воды два атома водорода и один атом кислорода. У кислорода индекс не написан — значит, он равен единице.

Теперь частая ошибка. Здесь считают всего два атома водорода. Но ведь молекул две!

Коэффициент умножает каждый индекс. Водорода — два умножить на два, четыре атома. Кислорода — два умножить на один, два атома.

Итого шесть атомов: четыре водорода и два кислорода. Коэффициент — сколько молекул. Индекс — сколько атомов в одной молекуле.`,
  steps: [
    {
      id: 'c1_1',
      startTime: 0.0,
      endTime: 6.4,
      triggerWord: 'в записи два аш',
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
      startTime: 6.4,
      endTime: 12.0,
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
      startTime: 12.0,
      endTime: 25.05,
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
      startTime: 25.05,
      endTime: 30.85,
      triggerWord: 'теперь частая ошибка',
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
      startTime: 30.85,
      endTime: 39.75,
      triggerWord: 'коэффициент умножает каждый',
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
      startTime: 39.75,
      endTime: 48.29,
      triggerWord: 'итого шесть атомов',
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

/**
 * CHEM-02 (§7 Химическая формула, стр. 48–49 учебника, Задание 5):
 * Скобки в формуле: сколько всего атомов в Al₂(SO₄)₃?
 */
export const CHEM_02_BRACKETS_ATOMS: ScenarioManifest = {
  id: 'chem-02-brackets-atoms',
  title: 'СКОБКИ В ФОРМУЛЕ: Al₂(SO₄)₃',
  subject: 'chemistry',
  category: 'ХИМИЯ',
  baseExpression: 'Al₂(SO₄)₃',
  script: `Сколько атомов в формуле алюминий два, эс о четыре, трижды? Почти все ошибаются при первом подсчёте.

Частая ошибка. Складывают видимые цифры: два плюс один плюс четыре — семь. И забывают про скобки.

Запомни правило. Индекс три за скобкой умножает каждый атом внутри. Сначала серу, потом кислород.

Алюминий стоит до скобки — его просто два атома. Серы один умножить на три — три атома. Кислорода четыре умножить на три — двенадцать атомов.

Теперь складываем все атомы. Два плюс три плюс двенадцать — семнадцать.

Итого семнадцать атомов: два алюминия, три серы и двенадцать кислорода. Скобки в химии работают как множитель за скобкой в алгебре.`,
  steps: [
    {
      id: 'c2_1',
      startTime: 0.0,
      endTime: 7.51,
      triggerWord: 'сколько атомов в формуле',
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
      startTime: 7.51,
      endTime: 14.69,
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
      startTime: 14.69,
      endTime: 20.15,
      triggerWord: 'запомни правило',
      headlineWhite: 'РАСКРЫВАЕМ',
      headlineAccent: 'СКОБКУ ×3',
      accentMode: 'lime',
      action: 'highlight_sign',
      target: 'bracket_subscript',
      annotationText: 'трижды!',
      transitionStyle: 'fade',
      caption: 'Индекс 3 за скобкой относится',
      captionAccent: 'ко всей группе (SO₄).',
      captionAccentColored: true,
    },
    {
      id: 'c2_3b',
      startTime: 20.15,
      endTime: 22.31,
      triggerWord: 'сначала серу',
      headlineWhite: 'СНАЧАЛА S,',
      headlineAccent: 'ПОТОМ O',
      accentMode: 'lime',
      action: 'expand_brackets',
      target: 'bracket_subscript',
      annotationText: 'трижды!',
      transitionStyle: 'fade',
      caption: 'Индекс 3 умножает каждый атом',
      captionAccent: 'в скобке: сначала S, потом O.',
      captionAccentColored: true,
    },
    {
      id: 'c2_4',
      startTime: 22.31,
      endTime: 32.32,
      triggerWord: 'алюминий стоит до скобки',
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
      startTime: 32.32,
      endTime: 37.23,
      triggerWord: 'теперь складываем все',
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
      startTime: 37.23,
      endTime: 47.93,
      triggerWord: 'итого семнадцать атомов',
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

export const ALL_CHEMISTRY_PRESETS: ScenarioManifest[] = [
  CHEM_04_MR_AL2SO43,
  CHEM_03_MR_H2SO4,
  CHEM_05_VALENCE_FIND,
  CHEM_06_VALENCE_CROSS,
  CHEM_01_FORMULA_COEFF,
  CHEM_02_BRACKETS_ATOMS,
];

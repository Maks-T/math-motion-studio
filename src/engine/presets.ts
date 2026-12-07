import { ScenarioManifest } from './dsl';

export interface ScriptLibraryItem {
  code: string;
  fileName: string;
  title: string;
  expression: string;
  topic: string;
  durationSec: number;
  hasReferenceVideo: boolean;
  manifest: ScenarioManifest;
}

/**
 * Project 01 — Exact choreography matching reference video algebra-01_fe3ce294.mp4
 * Expression: 5 - (3x - 2) -> -3x + 7
 */
export const PRESET_01_MINUS_BRACKET: ScenarioManifest = {
  id: '03-minus-pered-skobkoy',
  title: 'МИНУС ПЕРЕД СКОБКОЙ',
  category: 'АЛГЕБРА',
  baseExpression: '5 - (3x - 2)',
  audioUrl: '/assets/aistudio/algebra-01_fe3ce294.mp4',
  referenceVideoUrl: '/assets/aistudio/algebra-01_fe3ce294.mp4',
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

/**
 * Project 02 — Exact choreography matching reference video algebra-02_55f831c3.mp4
 * Expression: -(3x - 2) -> -3x + 2
 */
export const PRESET_02_MINUS_START: ScenarioManifest = {
  id: '02-minus-v-nachale-skobki',
  title: 'МИНУС В НАЧАЛЕ СТРОКИ',
  category: 'АЛГЕБРА',
  baseExpression: '-(3x - 2)',
  audioUrl: '/assets/aistudio/algebra-02_55f831c3.mp4',
  referenceVideoUrl: '/assets/aistudio/algebra-02_55f831c3.mp4',
  script: `Минус в самом начале строки выглядит одиноким. На самом деле за ним прячется целый множитель. Минус один.

В скобках у нас три икс минус два. Умножим каждое слагаемое на минус один.

Сначала три икс. Перед ним подразумевается плюс. После умножения получаем минус три икс.

Теперь берём двойку вместе с её знаком. Минус два умножаем на минус один. Два минуса при умножении дают плюс. Получаем плюс два.

Скобки раскрыты. Ответ — минус три икс плюс два.

Если в конце у тебя остался минус перед двойкой, значит, ты пропустил второе умножение.`,
  steps: [
    {
      id: 'm1',
      startTime: 0.0,
      endTime: 2.8,
      triggerWord: 'выглядит одиноким',
      headlineWhite: 'МИНУС В НАЧАЛЕ',
      headlineAccent: 'СТРОКИ',
      accentMode: 'lime',
      action: 'highlight_sign',
      target: 'minus_bracket',
      annotationText: 'вот он',
      transitionStyle: 'fade',
      caption: 'Что скрывается за минусом?',
    },
    {
      id: 'm2',
      startTime: 2.8,
      endTime: 6.7,
      triggerWord: 'целый множитель минус один',
      headlineWhite: 'СКРЫТЫЙ',
      headlineAccent: 'МНОЖИТЕЛЬ',
      accentMode: 'lime',
      action: 'reveal_hidden_factor',
      target: 'factor',
      topExpressionOverride: '-1·(3x - 2)',
      transitionStyle: 'pop',
      caption: 'Минус перед скобкой означает',
      captionAccent: 'умножение на −1.',
    },
    {
      id: 'm3',
      startTime: 6.7,
      endTime: 9.4,
      triggerWord: 'три икс минус два',
      headlineWhite: 'ДВА',
      headlineAccent: 'СЛАГАЕМЫХ',
      accentMode: 'lime',
      action: 'highlight_terms',
      topExpressionOverride: '-1·(3x - 2)',
      transitionStyle: 'fade',
      caption: 'Внутри скобки два слагаемых.',
      captionAccent: 'У каждого свой знак.',
    },
    {
      id: 'm4',
      startTime: 9.4,
      endTime: 12.1,
      triggerWord: 'умножим каждое слагаемое',
      headlineWhite: 'УМНОЖАЕМ',
      headlineAccent: 'КАЖДОЕ',
      accentMode: 'lime',
      action: 'show_distribution_arcs',
      topExpressionOverride: '-1·(3x - 2)',
      subEquation: '−1 × 3x',
      transitionStyle: 'fade',
      caption: 'Умножаем на −1 сначала 3x,',
      captionAccent: 'затем −2.',
    },
    {
      id: 'm5',
      startTime: 12.1,
      endTime: 14.9,
      triggerWord: 'подразумевается плюс',
      headlineWhite: 'СКРЫТЫЙ',
      headlineAccent: 'ПЛЮС',
      accentMode: 'lime',
      action: 'reveal_hidden_plus',
      topExpressionOverride: '-1·(+3x - 2)',
      cards: [{ id: 'c3x', text: '+ 3x', color: 'purple' }],
      transitionStyle: 'slide',
      caption: 'Перед 3x есть плюс.',
      captionAccent: 'Обычно его не пишут.',
    },
    {
      id: 'm6',
      startTime: 14.9,
      endTime: 18.0,
      triggerWord: 'получаем минус три икс',
      headlineWhite: 'ПЛЮС СТАЛ',
      headlineAccent: 'МИНУСОМ',
      accentMode: 'lime',
      action: 'apply_distributive_multiply',
      target: '3x',
      topExpressionOverride: '-1·(+3x - 2)',
      subEquation: '(+3x) × (−1)',
      cards: [{ id: 'c3x', text: '− 3x', color: 'purple' }],
      transitionStyle: 'morph',
      caption: 'Первое слагаемое',
      captionAccent: '+3x  →  −3x',
      captionAccentColored: true,
    },
    {
      id: 'm7',
      startTime: 18.0,
      endTime: 20.6,
      triggerWord: 'берём двойку вместе с её знаком',
      headlineWhite: 'СЛЕДИ ЗА',
      headlineAccent: 'ДВОЙКОЙ',
      accentMode: 'lime',
      action: 'drop_term',
      target: '2',
      topExpressionOverride: '-1·(+3x - 2)',
      cards: [
        { id: 'c3x', text: '− 3x', color: 'purple' },
        { id: 'c2', text: '− 2', color: 'orange' },
      ],
      transitionStyle: 'slide',
      caption: 'Берём двойку вместе',
      captionAccent: 'с её знаком.',
    },
    {
      id: 'm8',
      startTime: 20.6,
      endTime: 23.2,
      triggerWord: 'минус два умножаем на минус один',
      headlineWhite: 'ВТОРОЕ',
      headlineAccent: 'УМНОЖЕНИЕ',
      accentMode: 'lime',
      action: 'apply_distributive_multiply',
      target: '2',
      topExpressionOverride: '-1·(+3x - 2)',
      subEquation: '(−2) × (−1)',
      cards: [
        { id: 'c3x', text: '− 3x', color: 'purple' },
        { id: 'c2', text: '− 2', color: 'orange' },
      ],
      transitionStyle: 'fade',
      caption: 'Умножаем −2 на −1.',
      captionAccent: 'Какой получится знак?',
    },
    {
      id: 'm9',
      startTime: 23.2,
      endTime: 25.4,
      triggerWord: 'два минуса при умножении дают плюс',
      headlineWhite: 'МИНУС СТАЛ',
      headlineAccent: 'ПЛЮСОМ',
      accentMode: 'lime',
      action: 'apply_distributive_multiply',
      target: '2',
      topExpressionOverride: '-1·(+3x - 2)',
      subEquation: '(−2) × (−1)',
      belowCardsFormula: '(−) × (−) = (+)',
      cards: [
        { id: 'c3x', text: '− 3x', color: 'purple' },
        { id: 'c2', text: '− 2', color: 'orange' },
      ],
      transitionStyle: 'fade',
      caption: 'Два минуса при умножении',
      captionAccent: 'дают плюс.',
    },
    {
      id: 'm10',
      startTime: 25.4,
      endTime: 27.6,
      triggerWord: 'получаем плюс два',
      headlineWhite: 'ПОЛУЧАЕМ',
      headlineAccent: 'ПЛЮС ДВА',
      accentMode: 'lime',
      action: 'drop_term',
      topExpressionOverride: '-1·(+3x - 2)',
      subEquation: '(−2) × (−1)',
      cards: [
        { id: 'c3x', text: '− 3x', color: 'purple' },
        { id: 'c2', text: '+ 2', color: 'orange' },
      ],
      transitionStyle: 'morph',
      caption: 'Второе слагаемое',
      captionAccent: '−2  →  +2',
      captionAccentColored: true,
    },
    {
      id: 'm11',
      startTime: 27.6,
      endTime: 30.2,
      triggerWord: 'скобки раскрыты',
      headlineWhite: 'ИТОГОВЫЙ',
      headlineAccent: 'ОТВЕТ',
      accentMode: 'lime',
      action: 'show_final_answer',
      topExpressionOverride: '-(3x - 2)',
      subEquation: '=',
      cards: [
        { id: 'c3x', text: '− 3x', color: 'purple' },
        { id: 'c2', text: '+ 2', color: 'orange' },
      ],
      transitionStyle: 'fade',
      caption: 'Из +3x получилось −3x.',
      captionAccent: 'Из −2 получилось +2.',
    },
    {
      id: 'm12',
      startTime: 30.2,
      endTime: 33.1,
      triggerWord: 'остался минус перед двойкой',
      headlineWhite: 'ЧАСТАЯ',
      headlineAccent: 'ОШИБКА',
      accentMode: 'coral',
      action: 'show_wrong_branch',
      topExpressionOverride: '-(3x - 2)',
      wrongExpression: '-3x - 2',
      crossAt: 'last_minus',
      cards: [
        { id: 'c3x', text: '− 3x', color: 'purple' },
        { id: 'c2', text: '+ 2', color: 'orange' },
      ],
      transitionStyle: 'pop',
      caption: 'Остался минус перед двойкой?',
      captionAccent: 'Проверь второе умножение.',
    },
    {
      id: 'm13',
      startTime: 33.1,
      endTime: 35.8,
      triggerWord: 'пропустил второе умножение',
      headlineWhite: 'ПРОВЕРЬ',
      headlineAccent: 'ВТОРОЙ ЗНАК',
      accentMode: 'lime',
      action: 'show_final_answer',
      topExpressionOverride: '-(3x - 2)',
      subEquation: '=',
      cards: [
        { id: 'c3x', text: '− 3x', color: 'purple' },
        { id: 'c2', text: '+ 2', color: 'orange' },
      ],
      transitionStyle: 'fade',
      caption: 'Минус перед скобкой меняет знак',
      captionAccent: 'каждого слагаемого внутри.',
      captionAccentColored: true,
    },
  ],
};

/**
 * Additional pre-compiled projects built directly from the user's attached Russian scripts (01..13).
 */
export const SCRIPT_LIBRARY: ScriptLibraryItem[] = [
  {
    code: '03',
    fileName: '03-minus-pered-skobkoy.txt',
    title: 'Минус перед скобкой',
    expression: '5 - (3x - 2)',
    topic: 'Раскрытие скобок',
    durationSec: 46.2,
    hasReferenceVideo: true,
    manifest: PRESET_01_MINUS_BRACKET,
  },
  {
    code: '02',
    fileName: '02-minus-v-nachale-skobki.txt',
    title: 'Минус в начале строки',
    expression: '-(3x - 2)',
    topic: 'Скрытый множитель −1',
    durationSec: 35.8,
    hasReferenceVideo: true,
    manifest: PRESET_02_MINUS_START,
  },
  {
    code: '01',
    fileName: '01-minus-pered-skobkoy-bazovyy.txt',
    title: 'Минус перед скобкой (базовый)',
    expression: 'a - (b - c)',
    topic: 'Буквенные выражения',
    durationSec: 26.0,
    hasReferenceVideo: false,
    manifest: {
      id: '01-minus-pered-skobkoy-bazovyy',
      title: 'МИНУС ПЕРЕД СКОБКОЙ',
      category: 'АЛГЕБРА',
      baseExpression: 'a - (b - c)',
      script: `Вот откуда берётся плюс, когда мы раскрываем скобки с минусом.

Из а вычитаем разность бэ и цэ. Буква а стоит снаружи. Её оставляем на месте.

Теперь заглянем в скобки. Перед бэ прячется плюс. А перед цэ уже написан минус.

Минус перед скобкой меняет оба знака. Поэтому получаем минус бэ и плюс цэ.

Вся строка теперь читается так. А минус бэ плюс цэ.

Проверим на числах. Из десяти вычитаем разность семи и двух. В скобках пять. Десять минус пять — пять.

А теперь без скобок. Десять минус семь — три. Прибавляем два, и снова пять. Вот зачем понадобился плюс!`,
      steps: [
        {
          id: 'b1',
          startTime: 0,
          endTime: 4.0,
          triggerWord: 'откуда берётся плюс',
          headlineWhite: 'ОТКУДА',
          headlineAccent: 'БЕРЁТСЯ ПЛЮС',
          accentMode: 'lime',
          action: 'highlight_sign',
          target: 'minus_bracket',
          annotationText: 'вот он',
          transitionStyle: 'fade',
          caption: 'Из a вычитаем разность b и c.',
          captionAccent: 'Буква a остаётся на месте.',
        },
        {
          id: 'b2',
          startTime: 4.0,
          endTime: 9.0,
          triggerWord: 'перед бэ прячется плюс',
          headlineWhite: 'СКРЫТЫЙ',
          headlineAccent: 'ПЛЮС',
          accentMode: 'lime',
          action: 'reveal_hidden_plus',
          topExpressionOverride: 'a - (+b - c)',
          annotationText: 'скрытый +',
          cards: [{ id: 'ca', text: 'a', color: 'purple' }],
          transitionStyle: 'slide',
          caption: 'Перед b прячется плюс,',
          captionAccent: 'перед c уже стоит минус.',
        },
        {
          id: 'b3',
          startTime: 9.0,
          endTime: 14.5,
          triggerWord: 'меняет оба знака',
          headlineWhite: 'МЕНЯЕМ',
          headlineAccent: 'ОБА ЗНАКА',
          accentMode: 'lime',
          action: 'apply_distributive_minus',
          target: 'cc',
          topExpressionOverride: 'a - (+b - c)',
          cards: [
            { id: 'ca', text: 'a', color: 'purple' },
            { id: 'cb', text: '− b', color: 'purple' },
            { id: 'cc', text: '+ c', color: 'orange' },
          ],
          transitionStyle: 'morph',
          caption: 'Получаем −b и +c.',
          captionAccent: 'a − b + c',
          captionAccentColored: true,
        },
        {
          id: 'b4',
          startTime: 14.5,
          endTime: 20.5,
          triggerWord: 'проверим на числах',
          headlineWhite: 'ПРОВЕРКА',
          headlineAccent: 'НА ЧИСЛАХ',
          accentMode: 'lime',
          action: 'drop_term',
          topExpressionOverride: '10 - (7 - 2)',
          subEquation: '10 − 5 = 5',
          cards: [
            { id: 'c10', text: '10', color: 'orange' },
            { id: 'c7', text: '− 7', color: 'orange' },
            { id: 'c2', text: '+ 2', color: 'orange' },
          ],
          transitionStyle: 'slide',
          caption: '10 − 7 = 3, прибавляем 2 — снова 5.',
          captionAccent: 'Вот зачем понадобился плюс!',
        },
        {
          id: 'b5',
          startTime: 20.5,
          endTime: 26.0,
          triggerWord: 'вот зачем понадобился плюс',
          headlineWhite: 'ИТОГОВЫЙ',
          headlineAccent: 'ОТВЕТ',
          accentMode: 'lime',
          action: 'show_final_answer',
          topExpressionOverride: 'a - (b - c)',
          subEquation: '=',
          cards: [
            { id: 'ca', text: 'a', color: 'purple' },
            { id: 'cb', text: '− b', color: 'purple' },
            { id: 'cc', text: '+ c', color: 'orange' },
          ],
          transitionStyle: 'fade',
          caption: 'Минус перед скобкой меняет',
          captionAccent: 'знак каждого слагаемого.',
          captionAccentColored: true,
        },
      ],
    },
  },
  {
    code: '04',
    fileName: '04-plus-pered-skobkoy.txt',
    title: 'Плюс перед скобкой',
    expression: '(2a + 3b) + (a - b)',
    topic: 'Приведение подобных',
    durationSec: 28.0,
    hasReferenceVideo: false,
    manifest: {
      id: '04-plus-pered-skobkoy',
      title: 'ПЛЮС ПЕРЕД СКОБКОЙ',
      category: 'АЛГЕБРА',
      baseExpression: '(2a + 3b) + (a - b)',
      script: `Здесь две скобки, а менять знаки вообще не придётся.

В первой скобке два а плюс три бэ. К ним прибавляем вторую скобку. В ней а минус бэ.

Между скобками плюс. Убираем скобки и сохраняем все знаки. Даже последний минус перед бэ.

Теперь соберём одинаковые буквы.

Два а и ещё одно а. Вместе три а.

А вот к трём бэ подходит минус бэ. Это значит, что одно бэ нужно вычесть. Остаётся два бэ.

Получаем три а плюс два бэ.

Дальше складывать нечего. У первого слагаемого буква а, у второго — бэ.`,
      steps: [
        {
          id: 'p1',
          startTime: 0,
          endTime: 5.5,
          triggerWord: 'менять знаки вообще не придётся',
          headlineWhite: 'ПЛЮС ПЕРЕД',
          headlineAccent: 'СКОБКОЙ',
          accentMode: 'lime',
          action: 'highlight_sign',
          target: 'minus_bracket',
          annotationText: 'сохраняет знаки',
          transitionStyle: 'fade',
          caption: 'Между скобками стоит плюс.',
          captionAccent: 'Знаки внутри не меняются.',
        },
        {
          id: 'p2',
          startTime: 5.5,
          endTime: 11.0,
          triggerWord: 'убираем скобки',
          headlineWhite: 'УБИРАЕМ',
          headlineAccent: 'СКОБКИ',
          accentMode: 'lime',
          action: 'drop_term',
          cards: [
            { id: 'c2a', text: '2a', color: 'purple' },
            { id: 'c3b', text: '+ 3b', color: 'orange' },
            { id: 'ca', text: '+ a', color: 'purple' },
            { id: 'cb', text: '− b', color: 'orange' },
          ],
          transitionStyle: 'slide',
          caption: 'Сохраняем все знаки,',
          captionAccent: 'включая минус перед b.',
        },
        {
          id: 'p3',
          startTime: 11.0,
          endTime: 17.0,
          triggerWord: 'соберём одинаковые буквы',
          headlineWhite: 'ГРУППИРУЕМ',
          headlineAccent: 'ПОДОБНЫЕ',
          accentMode: 'lime',
          action: 'group_terms',
          terms: ['2a', '+a'],
          cards: [
            { id: 'c2a', text: '2a', color: 'purple' },
            { id: 'ca', text: '+ a', color: 'purple' },
            { id: 'c3b', text: '+ 3b', color: 'orange' },
            { id: 'cb', text: '− b', color: 'orange' },
          ],
          transitionStyle: 'slide',
          caption: 'Собираем a к a,',
          captionAccent: 'а b к b вместе со знаками.',
        },
        {
          id: 'p4',
          startTime: 17.0,
          endTime: 22.5,
          triggerWord: 'вместе три а',
          headlineWhite: 'СКЛАДЫВАЕМ',
          headlineAccent: 'КОЭФФИЦИЕНТЫ',
          accentMode: 'lime',
          action: 'collect_constants',
          cards: [
            { id: 'c3a', text: '3a', color: 'purple' },
            { id: 'c2b', text: '+ 2b', color: 'orange' },
          ],
          transitionStyle: 'morph',
          caption: '2a + a = 3a  ·  3b − b = 2b',
          captionAccent: 'Дальше складывать нечего.',
        },
        {
          id: 'p5',
          startTime: 22.5,
          endTime: 28.0,
          triggerWord: 'три а плюс два бэ',
          headlineWhite: 'ИТОГОВЫЙ',
          headlineAccent: 'ОТВЕТ',
          accentMode: 'lime',
          action: 'show_final_answer',
          subEquation: '=',
          cards: [
            { id: 'c3a', text: '3a', color: 'purple' },
            { id: 'c2b', text: '+ 2b', color: 'orange' },
          ],
          transitionStyle: 'fade',
          caption: 'Плюс перед скобкой просто',
          captionAccent: 'убирает скобки без смены знаков.',
          captionAccentColored: true,
        },
      ],
    },
  },
  {
    code: '05',
    fileName: '05-umnozhenie-na-skobku-so-znakom.txt',
    title: 'Умножение на скобку со знаком',
    expression: '-6(2t - 3) + 5(t + 7)',
    topic: 'Распределительный закон',
    durationSec: 34.0,
    hasReferenceVideo: false,
    manifest: {
      id: '05-umnozhenie-na-skobku-so-znakom',
      title: 'УМНОЖЕНИЕ НА СКОБКУ',
      category: 'АЛГЕБРА',
      baseExpression: '-6(2t - 3) + 5(t + 7)',
      script: `Здесь легко получить минус восемнадцать. Следи за тройкой, и увидишь, почему на самом деле получится плюс.

Перед первой скобкой стоит минус шесть. Внутри — два тэ минус три.

Умножаем минус шесть на два тэ. Получаем минус двенадцать тэ.

Теперь умножаем минус шесть на минус три. Вот они, два минуса! Получаем плюс восемнадцать.

Переходим ко второй скобке. Пять умножаем на каждое слагаемое внутри. На тэ — получаем пять тэ. На семь — тридцать пять.

Собираем слагаемые с буквой тэ. Минус двенадцать плюс пять — минус семь. Значит, минус семь тэ.

И складываем числа. Восемнадцать плюс тридцать пять — пятьдесят три.

Ответ — минус семь тэ плюс пятьдесят три.`,
      steps: [
        {
          id: 'u1',
          startTime: 0,
          endTime: 5.5,
          triggerWord: 'легко получить минус восемнадцать',
          headlineWhite: 'ЧАСТАЯ',
          headlineAccent: 'ОШИБКА',
          accentMode: 'coral',
          action: 'show_wrong_branch',
          wrongExpression: '-12t - 18',
          crossAt: 'last_minus',
          transitionStyle: 'pop',
          caption: 'Следи за знаком у тройки:',
          captionAccent: 'здесь умножаются два минуса.',
        },
        {
          id: 'u2',
          startTime: 5.5,
          endTime: 12.0,
          triggerWord: 'умножаем минус шесть на два тэ',
          headlineWhite: 'ПЕРВАЯ',
          headlineAccent: 'СКОБКА',
          accentMode: 'lime',
          action: 'show_distribution_arcs',
          topExpressionOverride: '-6·(2t - 3)',
          subEquation: '(−6) × (2t)  и  (−6) × (−3)',
          cards: [
            { id: 'c12t', text: '− 12t', color: 'purple' },
            { id: 'c18', text: '+ 18', color: 'orange' },
          ],
          transitionStyle: 'morph',
          caption: '−6 · 2t = −12t',
          captionAccent: '−6 · (−3) = +18',
          captionAccentColored: true,
        },
        {
          id: 'u3',
          startTime: 12.0,
          endTime: 19.0,
          triggerWord: 'переходим ко второй скобке',
          headlineWhite: 'ВТОРАЯ',
          headlineAccent: 'СКОБКА',
          accentMode: 'lime',
          action: 'drop_term',
          topExpressionOverride: '-6(2t - 3) + 5(t + 7)',
          cards: [
            { id: 'c12t', text: '− 12t', color: 'purple' },
            { id: 'c18', text: '+ 18', color: 'orange' },
            { id: 'c5t', text: '+ 5t', color: 'purple' },
            { id: 'c35', text: '+ 35', color: 'orange' },
          ],
          transitionStyle: 'slide',
          caption: '5 · t = +5t,  5 · 7 = +35.',
          captionAccent: 'Все четыре слагаемых раскрыты.',
        },
        {
          id: 'u4',
          startTime: 19.0,
          endTime: 26.5,
          triggerWord: 'собираем слагаемые с буквой тэ',
          headlineWhite: 'ГРУППИРУЕМ',
          headlineAccent: 'ПОДОБНЫЕ',
          accentMode: 'lime',
          action: 'group_terms',
          terms: ['-12t', '+5t'],
          cards: [
            { id: 'c12t', text: '− 12t', color: 'purple' },
            { id: 'c5t', text: '+ 5t', color: 'purple' },
            { id: 'c18', text: '+ 18', color: 'orange' },
            { id: 'c35', text: '+ 35', color: 'orange' },
          ],
          transitionStyle: 'slide',
          caption: '−12t + 5t = −7t',
          captionAccent: '18 + 35 = 53',
          captionAccentColored: true,
        },
        {
          id: 'u5',
          startTime: 26.5,
          endTime: 34.0,
          triggerWord: 'минус семь тэ плюс пятьдесят три',
          headlineWhite: 'ИТОГОВЫЙ',
          headlineAccent: 'ОТВЕТ',
          accentMode: 'lime',
          action: 'show_final_answer',
          subEquation: '=',
          cards: [
            { id: 'c7t', text: '− 7t', color: 'purple' },
            { id: 'c53', text: '+ 53', color: 'orange' },
          ],
          transitionStyle: 'morph',
          caption: 'Два минуса при умножении',
          captionAccent: 'всегда дают плюс.',
          captionAccentColored: true,
        },
      ],
    },
  },
  {
    code: '06',
    fileName: '06-odnochlen-na-mnogochlen-minus.txt',
    title: 'Одночлен на многочлен с минусом',
    expression: '-5a(2a² - 3ab)',
    topic: 'Степени и одночлены',
    durationSec: 28.0,
    hasReferenceVideo: false,
    manifest: {
      id: '06-odnochlen-na-mnogochlen-minus',
      title: 'ОТКУДА В ОТВЕТЕ КУБ',
      category: 'АЛГЕБРА',
      baseExpression: '-5a·(2a² - 3ab)',
      script: `Откуда в ответе куб, если в скобках самая большая степень — квадрат?

Посмотри на множитель перед скобкой. Там минус пять а. Вот эта дополнительная буква а и даст нам куб.

Умножаем минус пять а на два а в квадрате.

Сначала числа. Минус пять умножить на два — минус десять. Теперь буквы. А умножить на а в квадрате — а в кубе.

Первое произведение готово. Минус десять а в кубе.

Возвращаемся к минус пяти а. Теперь умножаем на минус три а бэ.

Минус на минус даёт плюс. Пять на три — пятнадцать. Две буквы а дают квадрат, а буква бэ остаётся.

Ответ — минус десять а в кубе плюс пятнадцать а в квадрате бэ.`,
      steps: [
        {
          id: 'o1',
          startTime: 0,
          endTime: 6.0,
          triggerWord: 'откуда в ответе куб',
          headlineWhite: 'ОТКУДА В ОТВЕТЕ',
          headlineAccent: 'КУБ?',
          accentMode: 'lime',
          action: 'highlight_sign',
          target: 'factor',
          annotationText: 'ещё одна a',
          transitionStyle: 'fade',
          caption: 'Перед скобкой стоит −5a.',
          captionAccent: 'Эта буква a и поднимет степень.',
        },
        {
          id: 'o2',
          startTime: 6.0,
          endTime: 14.0,
          triggerWord: 'умножаем минус пять а на два а в квадрате',
          headlineWhite: 'ПЕРВОЕ',
          headlineAccent: 'ПРОИЗВЕДЕНИЕ',
          accentMode: 'lime',
          action: 'apply_distributive_multiply',
          target: '2a²',
          subEquation: '(−5a) × (2a²)',
          cards: [{ id: 'ca3', text: '− 10a³', color: 'purple' }],
          transitionStyle: 'pop',
          caption: '−5 · 2 = −10,  a · a² = a³.',
          captionAccent: 'Получаем −10a³.',
          captionAccentColored: true,
        },
        {
          id: 'o3',
          startTime: 14.0,
          endTime: 22.0,
          triggerWord: 'умножаем на минус три а бэ',
          headlineWhite: 'ВТОРОЕ',
          headlineAccent: 'ПРОИЗВЕДЕНИЕ',
          accentMode: 'lime',
          action: 'apply_distributive_multiply',
          target: '3ab',
          subEquation: '(−5a) × (−3ab)',
          belowCardsFormula: '(−) × (−) = (+)',
          cards: [
            { id: 'ca3', text: '− 10a³', color: 'purple' },
            { id: 'ca2b', text: '+ 15a²b', color: 'orange' },
          ],
          transitionStyle: 'slide',
          caption: 'Две буквы a дают a², b остаётся.',
          captionAccent: '+15a²b',
          captionAccentColored: true,
        },
        {
          id: 'o4',
          startTime: 22.0,
          endTime: 28.0,
          triggerWord: 'минус десять а в кубе',
          headlineWhite: 'ИТОГОВЫЙ',
          headlineAccent: 'ОТВЕТ',
          accentMode: 'lime',
          action: 'show_final_answer',
          subEquation: '=',
          cards: [
            { id: 'ca3', text: '− 10a³', color: 'purple' },
            { id: 'ca2b', text: '+ 15a²b', color: 'orange' },
          ],
          transitionStyle: 'fade',
          caption: 'Складывать степени при умножении:',
          captionAccent: 'a¹ · a² = a³.',
          captionAccentColored: true,
        },
      ],
    },
  },
  {
    code: '07',
    fileName: '07-odnochlen-na-trehchlen.txt',
    title: 'Одночлен на трёхчлен',
    expression: '3ab·(a + 2b + c)',
    topic: 'Три стрелки раскрытия',
    durationSec: 26.0,
    hasReferenceVideo: false,
    manifest: {
      id: '07-odnochlen-na-trehchlen',
      title: 'ТРИ СТРЕЛКИ',
      category: 'АЛГЕБРА',
      baseExpression: '3ab·(a + 2b + c)',
      script: `В скобках три слагаемых. Значит, от множителя перед скобкой пойдут три стрелки. Проследим за каждой.

Снаружи стоит три а бэ. Внутри — а плюс два бэ плюс цэ.

Первая стрелка идёт к букве а. Умножаем три а бэ на а. Теперь у нас две буквы а. Получаем три а в квадрате бэ.

Вторая стрелка идёт к двум бэ. Трижды два — шесть. На этот раз повторяется буква бэ. Получаем плюс шесть а бэ в квадрате.

И последняя стрелка — к букве цэ. Она просто добавляется к произведению. Плюс три а бэ цэ.

Собираем ответ. Три а в квадрате бэ плюс шесть а бэ в квадрате плюс три а бэ цэ.`,
      steps: [
        {
          id: 't1',
          startTime: 0,
          endTime: 6.5,
          triggerWord: 'пойдут три стрелки',
          headlineWhite: 'ТРИ',
          headlineAccent: 'СТРЕЛКИ',
          accentMode: 'lime',
          action: 'show_distribution_arcs',
          transitionStyle: 'fade',
          caption: 'Умножаем 3ab на каждое',
          captionAccent: 'из трёх слагаемых в скобке.',
        },
        {
          id: 't2',
          startTime: 6.5,
          endTime: 13.0,
          triggerWord: 'первая стрелка идёт к букве а',
          headlineWhite: 'ПЕРВАЯ',
          headlineAccent: 'СТРЕЛКА',
          accentMode: 'lime',
          action: 'apply_distributive_multiply',
          target: 'a',
          subEquation: '3ab × a',
          cards: [{ id: 'ct1', text: '3a²b', color: 'purple' }],
          transitionStyle: 'slide',
          caption: 'Повторяется буква a:',
          captionAccent: 'получаем 3a²b.',
        },
        {
          id: 't3',
          startTime: 13.0,
          endTime: 19.5,
          triggerWord: 'вторая стрелка идёт к двум бэ',
          headlineWhite: 'ВТОРАЯ И ТРЕТЬЯ',
          headlineAccent: 'СТРЕЛКИ',
          accentMode: 'lime',
          action: 'apply_distributive_multiply',
          target: '2b',
          subEquation: '3ab × 2b  ·  3ab × c',
          cards: [
            { id: 'ct1', text: '3a²b', color: 'purple' },
            { id: 'ct2', text: '+ 6ab²', color: 'orange' },
            { id: 'ct3', text: '+ 3abc', color: 'purple' },
          ],
          transitionStyle: 'slide',
          caption: '3·2 = 6, две буквы b дают b².',
          captionAccent: 'Буква c просто добавляется.',
        },
        {
          id: 't4',
          startTime: 19.5,
          endTime: 26.0,
          triggerWord: 'собираем ответ',
          headlineWhite: 'ИТОГОВЫЙ',
          headlineAccent: 'ОТВЕТ',
          accentMode: 'lime',
          action: 'show_final_answer',
          subEquation: '=',
          cards: [
            { id: 'ct1', text: '3a²b', color: 'purple' },
            { id: 'ct2', text: '+ 6ab²', color: 'orange' },
            { id: 'ct3', text: '+ 3abc', color: 'purple' },
          ],
          transitionStyle: 'fade',
          caption: 'Все три произведения готовы.',
        },
      ],
    },
  },
  {
    code: '08',
    fileName: '08-podobnye-slagaemye-koeff-1.txt',
    title: 'Подобные слагаемые (коэфф. 1)',
    expression: '3x + 4x - 6x',
    topic: 'Скрытая единица',
    durationSec: 24.0,
    hasReferenceVideo: false,
    manifest: {
      id: '08-podobnye-slagaemye-koeff-1',
      title: 'КОЭФФИЦИЕНТ ОДИН',
      category: 'АЛГЕБРА',
      baseExpression: '3x + 4x - 6x',
      script: `В начале строки три икса, потом ещё четыре, а в ответе останется всего один.

Смотри. Три икс плюс четыре икс минус шесть икс.

У всех слагаемых одинаковая буквенная часть. Значит, можно собрать числа перед иксом и посчитать их отдельно.

Три плюс четыре — семь. Семь минус шесть — один.

Возвращаем букву. Получается один икс.

А теперь маленькая хитрость записи. Единицу перед буквой обычно не пишут. Поэтому в ответе всего одна буква — икс.

Кстати, квадрат здесь не появляется. Мы складывали иксы. Квадрат получился бы при умножении икса на икс.`,
      steps: [
        {
          id: 'k1',
          startTime: 0,
          endTime: 6.0,
          triggerWord: 'одинаковая буквенная часть',
          headlineWhite: 'ПОДОБНЫЕ',
          headlineAccent: 'СЛАГАЕМЫЕ',
          accentMode: 'lime',
          action: 'drop_term',
          cards: [
            { id: 'k3', text: '3x', color: 'purple' },
            { id: 'k4', text: '+ 4x', color: 'purple' },
            { id: 'k6', text: '− 6x', color: 'purple' },
          ],
          transitionStyle: 'slide',
          caption: 'У всех слагаемых одна буква x.',
          captionAccent: 'Посчитаем коэффициенты отдельно.',
        },
        {
          id: 'k2',
          startTime: 6.0,
          endTime: 13.0,
          triggerWord: 'семь минус шесть — один',
          headlineWhite: 'СЧИТАЕМ',
          headlineAccent: 'ЧИСЛА',
          accentMode: 'lime',
          action: 'collect_constants',
          subEquation: '3 + 4 − 6 = 1',
          cards: [{ id: 'k1x', text: '1x', color: 'purple' }],
          transitionStyle: 'morph',
          caption: '3 + 4 = 7,  7 − 6 = 1.',
          captionAccent: 'Возвращаем букву: 1x.',
          captionAccentColored: true,
        },
        {
          id: 'k3',
          startTime: 13.0,
          endTime: 19.0,
          triggerWord: 'единицу перед буквой не пишут',
          headlineWhite: 'СКРЫТАЯ',
          headlineAccent: 'ЕДИНИЦА',
          accentMode: 'lime',
          action: 'show_final_answer',
          subEquation: '1x  =  x',
          cards: [{ id: 'kx', text: 'x', color: 'purple' }],
          transitionStyle: 'morph',
          caption: 'Единицу перед буквой опускают.',
          captionAccent: 'В ответе просто x.',
        },
        {
          id: 'k4',
          startTime: 19.0,
          endTime: 24.0,
          triggerWord: 'квадрат здесь не появляется',
          headlineWhite: 'НЕ ПУТАЙ',
          headlineAccent: 'С УМНОЖЕНИЕМ',
          accentMode: 'coral',
          action: 'show_wrong_branch',
          wrongExpression: 'x²',
          crossAt: 'last_minus',
          cards: [{ id: 'kx', text: 'x', color: 'purple' }],
          transitionStyle: 'pop',
          caption: 'При сложении степень не растёт.',
          captionAccent: 'Квадрат бывает только при x · x.',
        },
      ],
    },
  },
  {
    code: '09',
    fileName: '09-podobnye-slagaemye-minus-x.txt',
    title: 'Подобные слагаемые (ответ −x)',
    expression: 'x - 2x',
    topic: 'Отрицательный коэффициент −1',
    durationSec: 22.0,
    hasReferenceVideo: false,
    manifest: {
      id: '09-podobnye-slagaemye-minus-x',
      title: 'ПОТЕРЯННЫЙ МИНУС',
      category: 'АЛГЕБРА',
      baseExpression: 'x - 2x',
      script: `Икс минус два икс. Короткий пример, в котором легко потерять минус.

Посмотри на первый икс. Перед ним нет числа, но мы всегда можем дописать единицу.

Теперь видно, сколько иксов было в начале. Один. А вычитаем два.

Один минус два — минус один.

Умножаем минус один на икс. Единицу можно убрать из записи, а минус обязательно оставляем.

Ответ — минус икс.

Для проверки подставим вместо икса три. Три минус шесть — минус три. Всё сходится.`,
      steps: [
        {
          id: 'nx1',
          startTime: 0,
          endTime: 6.0,
          triggerWord: 'можем дописать единицу',
          headlineWhite: 'СКРЫТАЯ',
          headlineAccent: 'ЕДИНИЦА',
          accentMode: 'lime',
          action: 'reveal_hidden_factor',
          topExpressionOverride: '1x - 2x',
          cards: [
            { id: 'c1x', text: '1x', color: 'purple' },
            { id: 'c2x', text: '− 2x', color: 'purple' },
          ],
          transitionStyle: 'slide',
          caption: 'Перед первым x стоит 1.',
          captionAccent: 'Вычитаем два из одного.',
        },
        {
          id: 'nx2',
          startTime: 6.0,
          endTime: 13.0,
          triggerWord: 'один минус два — минус один',
          headlineWhite: 'СЧИТАЕМ',
          headlineAccent: 'КОЭФФИЦИЕНТ',
          accentMode: 'lime',
          action: 'collect_constants',
          topExpressionOverride: '1x - 2x',
          subEquation: '1 − 2 = −1',
          cards: [{ id: 'cm1x', text: '− 1x', color: 'purple' }],
          transitionStyle: 'morph',
          caption: 'Единицу убираем из записи,',
          captionAccent: 'а минус обязательно оставляем.',
          captionAccentColored: true,
        },
        {
          id: 'nx3',
          startTime: 13.0,
          endTime: 22.0,
          triggerWord: 'ответ — минус икс',
          headlineWhite: 'ИТОГОВЫЙ',
          headlineAccent: 'ОТВЕТ',
          accentMode: 'lime',
          action: 'show_final_answer',
          subEquation: '=',
          belowCardsFormula: 'x = 3  ⇒  3 − 6 = −3',
          cards: [{ id: 'cmx', text: '− x', color: 'purple' }],
          transitionStyle: 'morph',
          caption: 'Проверка: при x = 3 всё сходится.',
        },
      ],
    },
  },
  {
    code: '10',
    fileName: '10-vlozhennye-skobki.txt',
    title: 'Вложенные скобки',
    expression: '4x - (2x - (x - 3))',
    topic: 'Двойная смена знака',
    durationSec: 28.0,
    hasReferenceVideo: false,
    manifest: {
      id: '10-vlozhennye-skobki',
      title: 'ВЛОЖЕННЫЕ СКОБКИ',
      category: 'АЛГЕБРА',
      baseExpression: '4x - (2x - (x - 3))',
      script: `Здесь одни скобки спрятались внутри других. И перед каждой парой стоит минус. Будем раскрывать их по очереди.

Четыре икс пока оставим в покое. Заглянем внутрь большой скобки.

Там из двух икс вычитаем маленькую скобку. В ней икс минус три.

Раскрываем маленькую скобку. Получаем два икс минус икс плюс три. Упрощаем. Остаётся икс плюс три.

И вот здесь легко остановиться слишком рано. Перед большой скобкой нас всё ещё ждёт минус!

Из четырёх икс вычитаем всю сумму. Получаем четыре икс минус икс минус три.

Четыре икс минус икс — три икс.

Ответ — три икс минус три. Заметь, тройка поменяла знак дважды.`,
      steps: [
        {
          id: 'v1',
          startTime: 0,
          endTime: 7.0,
          triggerWord: 'раскрывать по очереди',
          headlineWhite: 'ВНУТРЕННЯЯ',
          headlineAccent: 'СКОБКА',
          accentMode: 'lime',
          action: 'highlight_terms',
          topExpressionOverride: '2x - (x - 3)',
          cards: [
            { id: 'v2x', text: '2x', color: 'purple' },
            { id: 'vx', text: '− x', color: 'purple' },
            { id: 'v3', text: '+ 3', color: 'orange' },
          ],
          transitionStyle: 'slide',
          caption: 'Сначала раскрываем малую скобку:',
          captionAccent: '2x − x + 3 = x + 3.',
        },
        {
          id: 'v2',
          startTime: 7.0,
          endTime: 15.0,
          triggerWord: 'всё ещё ждёт минус',
          headlineWhite: 'ВНЕШНИЙ',
          headlineAccent: 'МИНУС',
          accentMode: 'lime',
          action: 'highlight_sign',
          target: 'minus_bracket',
          annotationText: 'не забудь!',
          topExpressionOverride: '4x - (x + 3)',
          cards: [
            { id: 'v4x', text: '4x', color: 'purple' },
            { id: 'vmx', text: '− x', color: 'purple' },
            { id: 'vm3', text: '− 3', color: 'orange' },
          ],
          transitionStyle: 'morph',
          caption: 'Внешний минус снова меняет знаки:',
          captionAccent: '4x − x − 3.',
          captionAccentColored: true,
        },
        {
          id: 'v3',
          startTime: 15.0,
          endTime: 28.0,
          triggerWord: 'тройка поменяла знак дважды',
          headlineWhite: 'ИТОГОВЫЙ',
          headlineAccent: 'ОТВЕТ',
          accentMode: 'lime',
          action: 'show_final_answer',
          subEquation: '=',
          cards: [
            { id: 'v3x', text: '3x', color: 'purple' },
            { id: 'vm3', text: '− 3', color: 'orange' },
          ],
          transitionStyle: 'morph',
          caption: '4x − x = 3x.',
          captionAccent: 'Тройка сменила знак дважды!',
          captionAccentColored: true,
        },
      ],
    },
  },
  {
    code: '11',
    fileName: '11-umnozhenie-mnogochlenov.txt',
    title: 'Умножение многочленов',
    expression: '(2x - 3)(x + 4)',
    topic: 'Четыре произведения',
    durationSec: 28.0,
    hasReferenceVideo: false,
    manifest: {
      id: '11-umnozhenie-mnogochlenov',
      title: 'УМНОЖЕНИЕ СКОБОК',
      category: 'АЛГЕБРА',
      baseExpression: '(2x - 3)·(x + 4)',
      script: `Две скобки перемножаются. В каждой по два слагаемых. Значит, до упрощения должно получиться четыре произведения. Это удобный способ проверить, всё ли мы учли.

В первой скобке два икс минус три. Во второй — икс плюс четыре.

Берём два икс. Умножаем на икс — получаем два икс в квадрате. Умножаем на четыре — плюс восемь икс.

Теперь очередь минус трёх. Знак берём с собой.

Умножаем на икс — минус три икс. Умножаем на четыре — минус двенадцать.

Все четыре произведения на месте.

В середине можно объединить восемь икс и минус три икс. Получится плюс пять икс.

А квадрат и число остаются на своих местах.

Ответ — два икс в квадрате плюс пять икс минус двенадцать.`,
      steps: [
        {
          id: 'mn1',
          startTime: 0,
          endTime: 7.0,
          triggerWord: 'берём два икс',
          headlineWhite: 'УМНОЖАЕМ',
          headlineAccent: 'НА 2X',
          accentMode: 'lime',
          action: 'drop_term',
          subEquation: '2x · x  и  2x · 4',
          cards: [
            { id: 'm2x2', text: '2x²', color: 'purple' },
            { id: 'm8x', text: '+ 8x', color: 'purple' },
          ],
          transitionStyle: 'slide',
          caption: 'Первые два произведения:',
          captionAccent: '2x² + 8x.',
        },
        {
          id: 'mn2',
          startTime: 7.0,
          endTime: 15.0,
          triggerWord: 'очередь минус трёх',
          headlineWhite: 'УМНОЖАЕМ',
          headlineAccent: 'НА −3',
          accentMode: 'lime',
          action: 'drop_term',
          subEquation: '(−3) · x  и  (−3) · 4',
          cards: [
            { id: 'm2x2', text: '2x²', color: 'purple' },
            { id: 'm8x', text: '+ 8x', color: 'purple' },
            { id: 'm3x', text: '− 3x', color: 'purple' },
            { id: 'm12', text: '− 12', color: 'orange' },
          ],
          transitionStyle: 'slide',
          caption: 'Все 4 произведения на месте.',
          captionAccent: 'Знак −3 берём с собой.',
        },
        {
          id: 'mn3',
          startTime: 15.0,
          endTime: 28.0,
          triggerWord: 'объединить восемь икс и минус три икс',
          headlineWhite: 'ИТОГОВЫЙ',
          headlineAccent: 'ОТВЕТ',
          accentMode: 'lime',
          action: 'collect_constants',
          subEquation: '8x − 3x = +5x',
          cards: [
            { id: 'm2x2', text: '2x²', color: 'purple' },
            { id: 'm5x', text: '+ 5x', color: 'purple' },
            { id: 'm12', text: '− 12', color: 'orange' },
          ],
          transitionStyle: 'morph',
          caption: 'Квадрат и число остаются на месте.',
          captionAccent: '2x² + 5x − 12',
          captionAccentColored: true,
        },
      ],
    },
  },
  {
    code: '12',
    fileName: '12-uchebnik-minus-a-plus-b-minus-c.txt',
    title: 'Взаимное уничтожение слагаемых',
    expression: '-(5x²y + 7x²y² - 3x²y - 2y) + (-3x²y² + 5x²y + 4y) - (7x²y - 7x²y²)',
    topic: 'Три скобки и сокращение',
    durationSec: 32.0,
    hasReferenceVideo: false,
    manifest: {
      id: '12-uchebnik-minus-a-plus-b-minus-c',
      title: 'ВЗАИМНОЕ УНИЧТОЖЕНИЕ',
      category: 'АЛГЕБРА',
      baseExpression: '-(...)+(...)-(...)',
      script: `В этом длинном примере сразу четыре слагаемых взаимно уничтожатся. Чтобы их заметить, сначала разберёмся со знаками.

У нас три скобки. Перед первой минус, перед второй плюс, перед третьей снова минус.

Начнём с первой. Меняем все четыре знака. Получается минус пять, минус семь, плюс три и плюс два. Буквы и их степени остаются на месте.

Во второй скобке сохраняем знаки. Минус три, плюс пять и плюс четыре.

В последней скобке меняем оба знака. Получаем минус семь и плюс семь.

Сначала соберём те, где обе буквы в квадрате. Коэффициенты — минус семь, минус три и плюс семь. Минус семь и плюс семь дают ноль. Остаётся минус три икс в квадрате игрек в квадрате.

Теперь берём слагаемые, где в квадрате только икс. Минус пять и плюс пять тоже дают ноль. Осталось три минус семь — минус четыре.

И наконец, два игрек плюс четыре игрек — шесть игрек.

Вот и всё. Из девяти слагаемых осталось три.`,
      steps: [
        {
          id: 'c1',
          startTime: 0,
          endTime: 10.0,
          triggerWord: 'сначала соберём обе буквы в квадрате',
          headlineWhite: 'ГРУППА',
          headlineAccent: 'X²Y²',
          accentMode: 'lime',
          action: 'collect_constants',
          topExpressionOverride: '-7x²y² - 3x²y² + 7x²y²',
          subEquation: '−7 + 7 = 0',
          cards: [{ id: 'g1', text: '− 3x²y²', color: 'purple' }],
          transitionStyle: 'morph',
          caption: '−7 и +7 взаимно уничтожаются!',
          captionAccent: 'Остаётся −3x²y².',
        },
        {
          id: 'c2',
          startTime: 10.0,
          endTime: 20.0,
          triggerWord: 'в квадрате только икс',
          headlineWhite: 'ГРУППА',
          headlineAccent: 'X²Y',
          accentMode: 'lime',
          action: 'collect_constants',
          topExpressionOverride: '-5x²y + 3x²y + 5x²y - 7x²y',
          subEquation: '−5 + 5 = 0  ·  3 − 7 = −4',
          cards: [
            { id: 'g1', text: '− 3x²y²', color: 'purple' },
            { id: 'g2', text: '− 4x²y', color: 'purple' },
          ],
          transitionStyle: 'morph',
          caption: 'Вторая пара (−5 и +5) даёт ноль.',
          captionAccent: 'Остаётся −4x²y.',
        },
        {
          id: 'c3',
          startTime: 20.0,
          endTime: 32.0,
          triggerWord: 'из девяти слагаемых осталось три',
          headlineWhite: 'ИТОГОВЫЙ',
          headlineAccent: 'ОТВЕТ',
          accentMode: 'lime',
          action: 'show_final_answer',
          topExpressionOverride: '2y + 4y = 6y',
          subEquation: '=',
          cards: [
            { id: 'g1', text: '− 3x²y²', color: 'purple' },
            { id: 'g2', text: '− 4x²y', color: 'purple' },
            { id: 'g3', text: '+ 6y', color: 'orange' },
          ],
          transitionStyle: 'fade',
          caption: 'Из девяти слагаемых осталось три.',
        },
      ],
    },
  },
  {
    code: '13',
    fileName: '13-tema-celikom.txt',
    title: 'Тема целиком: 4 правила раскрытия',
    expression: '5 - (3x - 2)',
    topic: 'Обзорный урок (4 примера)',
    durationSec: 30.0,
    hasReferenceVideo: false,
    manifest: {
      id: '13-tema-celikom',
      title: 'ВСЕ ПРАВИЛА СКОБОК',
      category: 'АЛГЕБРА',
      baseExpression: '+(a - b)  ·  -(a - b)  ·  k(a - b)',
      script: `Один знак перед скобкой может изменить весь ответ. А если перед скобкой стоит число с буквой, то в ответе может даже появиться куб.

Давай соберём всё в одно короткое правило.

Перед скобкой плюс — сохраняем знаки.

Минус — меняем каждый знак внутри.

Стоит множитель — умножаем на него каждое слагаемое.

А когда скобки раскрыты, ищем одинаковые буквы с одинаковыми степенями. Складываем коэффициенты, и готово.

И ещё одна привычка, которая спасает от ошибок. Когда двигаешь слагаемое, всегда забирай его знак с собой.`,
      steps: [
        {
          id: 'all1',
          startTime: 0,
          endTime: 7.5,
          triggerWord: 'перед скобкой плюс',
          headlineWhite: 'ПРАВИЛО 1:',
          headlineAccent: 'ПЛЮС',
          accentMode: 'lime',
          action: 'drop_term',
          topExpressionOverride: '(2a + 3b) + (a - b)',
          cards: [
            { id: 'r1', text: '3a', color: 'purple' },
            { id: 'r2', text: '+ 2b', color: 'orange' },
          ],
          transitionStyle: 'slide',
          caption: 'Перед скобкой плюс —',
          captionAccent: 'сохраняем все знаки.',
        },
        {
          id: 'all2',
          startTime: 7.5,
          endTime: 15.0,
          triggerWord: 'минус — меняем каждый знак',
          headlineWhite: 'ПРАВИЛО 2:',
          headlineAccent: 'МИНУС',
          accentMode: 'lime',
          action: 'drop_term',
          topExpressionOverride: '5 - (3x - 2)',
          cards: [
            { id: 'r3', text: '− 3x', color: 'purple' },
            { id: 'r4', text: '+ 7', color: 'orange' },
          ],
          transitionStyle: 'morph',
          caption: 'Перед скобкой минус —',
          captionAccent: 'меняем каждый знак внутри.',
          captionAccentColored: true,
        },
        {
          id: 'all3',
          startTime: 15.0,
          endTime: 22.5,
          triggerWord: 'стоит множитель',
          headlineWhite: 'ПРАВИЛО 3:',
          headlineAccent: 'МНОЖИТЕЛЬ',
          accentMode: 'lime',
          action: 'show_distribution_arcs',
          topExpressionOverride: '-5a·(2a² - 3ab)',
          cards: [
            { id: 'r5', text: '− 10a³', color: 'purple' },
            { id: 'r6', text: '+ 15a²b', color: 'orange' },
          ],
          transitionStyle: 'slide',
          caption: 'Умножаем множитель на',
          captionAccent: 'каждое слагаемое в скобке.',
        },
        {
          id: 'all4',
          startTime: 22.5,
          endTime: 30.0,
          triggerWord: 'всегда забирай знак с собой',
          headlineWhite: 'ГЛАВНАЯ',
          headlineAccent: 'ПРИВЫЧКА',
          accentMode: 'lime',
          action: 'swap_terms',
          topExpressionOverride: '7 - 3x',
          cards: [
            { id: 'r7', text: '− 3x', color: 'purple' },
            { id: 'r8', text: '+ 7', color: 'orange' },
          ],
          transitionStyle: 'slide',
          caption: 'Когда двигаешь слагаемое,',
          captionAccent: 'всегда забирай его знак с собой.',
          captionAccentColored: true,
        },
      ],
    },
  },
];

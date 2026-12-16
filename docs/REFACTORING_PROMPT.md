# ПРОМТ ДЛЯ АГЕНТА: масштабный рефакторинг репозитория Math Motion Studio

> **Как пользоваться этим файлом.**
> Часть A («Общий контекст») вставляйте агенту **всегда, целиком, в начале каждой сессии**.
> Затем вставляйте **только одну** фазу из части B (Фаза 0, потом Фаза 1 и т.д.). Не давайте агенту несколько фаз сразу: он потеряется.
> После каждой фазы просите агента выдать отчёт по шаблону из раздела A.9 и присылайте мне код/отчёт на проверку.

---

# ЧАСТЬ A. ОБЩИЙ КОНТЕКСТ (вставлять всегда)

## A.1. Кто ты и что делаешь

Ты — разработчик, который аккуратно, маленькими шагами перестраивает существующий TypeScript-проект **Math Motion Studio** (репозиторий `Maks-T/math-motion-studio`, ветка — та, в которой ты сейчас находишься; новую ветку создай командой `git switch -c refactor/layers`).

Проект делает вертикальные обучающие видео 1080×1920, 30 кадров/с (математика, химия, в будущем физика) для TikTok-канала. Владелец — русскоязычный, все тексты в видео на русском.

**Цель рефакторинга:** чтобы можно было дёшево добавлять новые предметы, модули (главы) и уроки. Сейчас всё лежит в куче: огромные файлы, цвета зашиты в код, уроки перечислены вручную, часть данных живёт в Python-скриптах вне репозитория. Мы делим проект на слои и превращаем уроки из «кода» в «данные».

**Самое главное правило: видео, которые уже сделаны, не должны измениться ни на один пиксель.** Это рефакторинг, а не переделка. Если после твоих правок хоть один из 19 существующих уроков выглядит или тайминги отличаются — ты сломал проект, откати последний шаг.

## A.2. Железные правила (нарушать нельзя)

1. **Один шаг — один коммит.** После каждого мелкого шага, который компилируется и проходит проверки, делай коммит. Не копи изменения.
2. **Формат сообщений коммитов:** по-английски, conventional commits, **только заголовок**, без тела и без подписей. Примеры: `refactor(core): extract theme tokens`, `feat(cli): add pack command`, `test(golden): add timeline snapshots`. Никаких `Co-Authored-By` и пр.
3. **Не меняй поведение.** Не «улучшай», не «упрощай», не переименовывай то, что тебя не просили. Не меняй значения цветов, размеров, таймингов, текстов анимаций.
4. **Не переименовывай и не удаляй** поля `id`, `code`, `fileName` у существующих уроков. Файлы в `public/assets/aistudio/` (видео, аудио, `.txt`) **не трогай до шага 3.6 Фазы 3**; там их перенос разрешён, и только командой `git mv` с обновлением `meta.json`. Файлы `.txt` из этой папки остаются на месте всегда (их читает `server.ts`).
5. **Не добавляй зависимости без необходимости.** Разрешены только перечисленные в фазах. Если нужна другая — остановись и спроси.
6. **Не отключай проверки.** Нельзя ставить `// @ts-ignore`, `any` «чтобы заработало», удалять тесты, ослаблять `tsconfig`. Если тест падал ДО тебя — запиши это в отчёт, но не «чини» молча.
7. **Если не уверен — остановись и спроси.** Лучше вопрос, чем угаданная архитектура. Особенно в Фазе 2.
8. **Не трогай** `.env*`, секреты, ключи. Не печатай их в отчёты.
9. **Не создавай новые файлы с «заглушками» и TODO вместо кода**, которые ничего не делают, кроме случаев, прямо описанных в фазах.
10. После **каждого** коммита должны проходить: `npm run lint` (это `tsc --noEmit`) и тесты (см. A.5). Если не проходят — не коммить.

## A.3. Как устроен проект СЕЙЧАС (факты, проверенные по репозиторию)

Стек: Node + TypeScript (`typescript` 7, `tsx`), React 19 + Vite 8, Express (`server.ts`), `zod` 4 для схем. Тесты написаны на встроенном `node:test` (`import test from 'node:test'`). В `package.json` скрипты: `dev` (`tsx server.ts`), `build` (`vite build`), `lint` (`tsc --noEmit`). **Скрипта `test` нет** — ты добавишь его в Фазе 0.

Корень репозитория: `README.md` (пока шаблонный от AI Studio), `index.html`, `package.json`, `server.ts` (428 строк), `src/`, `public/`, `tools/video-pipeline/`, `voiceover-texts.md`, `tsconfig.json`, `vite.config.ts`, `.gitignore`.

Папка `src/engine/` (весь «движок», сейчас единым куском):

| Файл | Строк | Что внутри |
|---|---|---|
| `dsl.ts` | ~400 | zod-схемы: `SubjectIdSchema` = `'chemistry' \| 'algebra' \| 'physics'`; тип `SubjectTheme` и объект `SUBJECT_THEMES` (палитры по предметам, **уже есть**); `resolveManifestSubject`, `getSubjectTheme`; `STYLEBOOK`; `TokenColorSchema` (`orange, purple, lime, coral, white`); `AccentModeSchema` (`lime, coral`); `MacroActionSchema` (список действий анимации); `ScenarioManifest` и схема шага (`id, startTime, endTime, triggerWord, headlineWhite, headlineAccent, accentMode, action, target, terms, cards, caption, ...`) |
| `compiler.ts` | ~1300 | токенайзеры выражений (`tokenizeExpression` для алгебры ~строки 80–290, `tokenizeChemistryExpression` ~290–519, диспетчер `tokenizeForSubject` ~519), `computeCardSlots`, `validateManifest`, **`compileManifest`** (~строки 773–1194, огромная функция с цепочками `if (step.action === '…')`, где алгебраические и химические действия перемешаны), `evaluateTimelineAt` |
| `renderer.ts` | ~1000 | отрисовка кадра на canvas (`renderFrame`). Принимает `theme: SubjectTheme`, берёт цвета токенов из `theme.colors`, **но в нескольких местах цвета зашиты прямо в код**: `'#FFFFFF'`, `'#E8F2F6'`, `'#F5F7FA'` (строки ~203, 268, 578, 645, 910, 916) |
| `presets.ts` | ~810 | импортирует все уроки; интерфейс `ScriptLibraryItem` (`code, subject, fileName, title, expression, topic, durationSec, hasReferenceVideo, manifest`); массивы **`CHEMISTRY_LIBRARY`** и **`ALGEBRA_LIBRARY`**, собранные вручную; `SCRIPT_LIBRARY = [...CHEMISTRY_LIBRARY, ...ALGEBRA_LIBRARY]`; в этом же файле лежат ещё и сами манифесты первых уроков (`PRESET_01_MINUS_BRACKET`, `PRESET_02_MINUS_START`, …) |
| `preset01.ts`, `preset04.ts` … `preset13.ts` | 160–330 | по одному манифесту алгебры в файле (`PRESET_01_BASIC_MINUS`, `PRESET_04_PLUS_BRACKET`, … `PRESET_13_FOUR_RULES`) |
| `chemistryPresets.ts` | ~916 | **шесть** химических манифестов в одном файле: `CHEM_01_FORMULA_COEFF`, `CHEM_02_BRACKETS_ATOMS`, `CHEM_03_MR_H2SO4`, `CHEM_04_MR_AL2SO43`, `CHEM_05_VALENCE_FIND`, `CHEM_06_VALENCE_CROSS`, плюс `ALL_CHEMISTRY_PRESETS` |
| `alignment.ts` (+`.test.ts`) | ~230 | выравнивание шагов по аудио (используется серверным маршрутом `/api/audio/align`) |
| `exporter.ts` | ~290 | экспорт видео в браузере (`mp4-muxer`) |
| `compiler.test.ts`, `chemistry.test.ts`, `alignment.test.ts` | | существующие тесты |

Остальное:
* `src/App.tsx` (~700 строк) и `src/components/*.tsx` (7 компонентов: `AiDirectorView`, `CanvasPreview`, `DslInspectorView`, `ExportModal`, `InspectorPanel`, `ScriptLibraryView`, `TimelinePanel`). Они импортируют `SCRIPT_LIBRARY` и тип `ScriptLibraryItem` из `../engine/presets`.
* `server.ts` — Express: `/api/health`, `/api/scripts` (читает `.txt` из `public/assets/aistudio/`), `/api/director/generate` (Gemini), `/api/audio/align`.
* `public/assets/aistudio/` — **не трогать**: тексты `01-…txt` … `13-…txt`, видео `algebra-01…07.mp4`, аудио `algebra-03/05/06/07-voice.wav`.
* `tools/video-pipeline/` — Python-инструменты: `scenarios.py` (абзацы и шаги для уроков 01, 06–13), `build.py` (выравнивание по паузам через ffmpeg), `retime.py`, `gen_all.py`, `render.mts` (рендер манифеста в mp4 или PNG через `@napi-rs/canvas` + ffmpeg), `README.md`. В папке закоммичен `__pycache__` — это мусор.
* Мусор в репозитории, который надо убрать из git (Фаза 0): `tools/video-pipeline/__pycache__/*`, `.idea/*`, `.aistudio/artifacts/**/.tempmediaStorage/*.png`.

**Существующие 19 уроков** (их `manifest.id` и `code` менять нельзя):

Алгебра (`ALGEBRA_LIBRARY`, код → переменная манифеста): `03` → `PRESET_01_MINUS_BRACKET`; `02` → `PRESET_02_MINUS_START`; `01` → `PRESET_01_BASIC_MINUS`; `04` → `PRESET_04_PLUS_BRACKET`; `05` → `PRESET_05_DISTRIBUTE`; `06` → `PRESET_06_MONOMIAL_MINUS`; `07` → `PRESET_07_MONOMIAL_TRINOMIAL`; `08` → `PRESET_08_LIKE_TERMS`; `09` → `PRESET_09_NEGATIVE_X`; `10` → `PRESET_10_NESTED`; `11` → `PRESET_11_POLY_PRODUCT`; `12` → `PRESET_12_CANCELLATION`; `13` → `PRESET_13_FOUR_RULES`. (Нумерация кодов и названий файлов исторически не совпадает с названиями переменных — **так и оставь, ничего не «исправляй»**. Точный список бери из `presets.ts`, а не из этой таблицы.)

Химия (`CHEMISTRY_LIBRARY`, код → манифест): `Х-01` → `CHEM_04_MR_AL2SO43`; `Х-02` → `CHEM_03_MR_H2SO4`; `Х-03` → `CHEM_05_VALENCE_FIND`; `Х-04` → `CHEM_06_VALENCE_CROSS`; `Х-05` → `CHEM_01_FORMULA_COEFF`; `Х-06` → `CHEM_02_BRACKETS_ATOMS`.

## A.4. Целевая архитектура

```
src/
  core/                      # ЯДРО: ничего не знает про алгебру/химию
    dsl.ts                   # схемы zod, ScenarioManifest, типы (бывший dsl.ts без палитр)
    timeline.ts              # compileManifest-диспетчер, evaluateTimelineAt, easing, computeCardSlots, validateManifest
    plugin.ts                # интерфейс SubjectPlugin + реестр registerSubject/getSubject
    render/                  # renderer.ts и примитивы отрисовки (пока можно оставить одним файлом renderer.ts)
    alignment.ts             # (+ alignment.test.ts) перенос без изменений
    exporter.ts              # перенос без изменений
  themes/
    types.ts                 # интерфейс Theme (токены)
    index.ts                 # реестр тем: getTheme(id), THEMES
    neon-lime.ts             # тема алгебры (значения 1:1 из SUBJECT_THEMES.algebra)
    neon-mint.ts             # тема химии  (1:1 из SUBJECT_THEMES.chemistry)
    neon-amber.ts            # тема физики (1:1 из SUBJECT_THEMES.physics)
  subjects/
    algebra/
      index.ts               # registerSubject({... }) для алгебры
      tokenizer.ts           # бывший tokenizeExpression
      actions.ts             # алгебраические действия анимации
      modules.ts             # список модулей алгебры
    chemistry/
      index.ts  tokenizer.ts  actions.ts  modules.ts
    physics/
      index.ts  modules.ts   # пустой каркас, без уроков
  content/                   # УРОКИ КАК ДАННЫЕ (код и метаинформация)
    algebra/<module-id>/<NN-slug>/lesson.ts   # анимация (манифест)
    algebra/<module-id>/<NN-slug>/meta.json   # метаинформация урока, её правит владелец руками
    chemistry/<module-id>/<NN-slug>/lesson.ts
    chemistry/<module-id>/<NN-slug>/meta.json
  catalog.generated.ts       # ГЕНЕРИРУЕТСЯ скриптом, коммитится в git
  catalog.ts                 # SCRIPT_LIBRARY, ScriptLibraryItem (бывший presets.ts) + группировка по предмету/модулю
  components/  App.tsx  main.tsx  index.css   # UI (только импорты поправить)
public/
  lessons/                   # МЕДИАФАЙЛЫ УРОКОВ, путь зеркален src/content
    <subject>/<module-id>/<NN-slug>/
      <NN-slug>.voice.wav    # озвучка
      <NN-slug>.video.mp4    # готовое видео
      <NN-slug>.poster.jpg   # обложка (или .png)
tools/
  msm/                       # CLI «msm» (команды из Фазы 4)
  video-pipeline/            # Python-инструменты (до Фазы 5 не трогать)
brand/                       # бренд-пакет: описание стиля постеров и референсы
prompts/                     # шаблоны текстов (постер, описание)
docs/ARCHITECTURE.md
out/                         # результаты команд CLI (в .gitignore)
```

### Интерфейсы (используй именно такие имена и формы)

```ts
// src/themes/types.ts
export type ThemeId = 'neon-lime' | 'neon-mint' | 'neon-amber';
export interface Theme {
  id: ThemeId;
  label: string;
  categoryLabel: string;
  uiAccent: string; uiAccentHover: string; uiSecondary: string;
  bgCenter: string; bgMid: string; bgEdge: string; dotColor: string;
  colors: {
    orange: string; purple: string; lime: string; coral: string; white: string;
    muted: string; cardInk: string;
    ink: string;      // сейчас зашито '#E8F2F6' (текст формулы)
    caption: string;  // сейчас зашито '#F5F7FA' (субтитры)
  };
  swatchLabels: { orange: string; purple: string; lime: string; coral: string };
}
```
**Тема = только токены (цвета, подписи).** Шрифты, размеры карточек, easing и скорости анимации в тему НЕ выносим — они остаются в ядре.

```ts
// src/core/plugin.ts
export interface SubjectPlugin {
  id: SubjectId;
  label: string;
  defaultThemeId: ThemeId;                 // тема по умолчанию для предмета
  tokenize(expr: string): BaseToken[];     // разбор выражения на токены
  actions: Partial<Record<MacroAction, ActionHandler>>; // обработчики действий предмета
  modules: ModuleDef[];                    // главы предмета
}
export interface ModuleDef { id: string; title: string; order: number; textbookRef?: string }
export function registerSubject(plugin: SubjectPlugin): void;
export function getSubject(id: SubjectId): SubjectPlugin;   // бросает понятную ошибку, если не зарегистрирован
```
`ActionHandler` ты спроектируешь в Фазе 2 по реальному коду `compileManifest` (см. фазу), **не угадывай его заранее**.

```ts
// src/catalog.ts  (+ тип урока)
export interface LessonDefinition {
  code: string;               // как сейчас: '03', 'Х-01'
  subject: SubjectId;
  module: string;             // id модуля из modules.ts
  themeId?: ThemeId;          // необязательно: переопределяет тему предмета
  fileName: string;           // как сейчас (имя txt-файла из public/assets/aistudio или псевдоимя)
  title: string;
  expression: string;
  topic: string;
  durationSec: number;
  hasReferenceVideo: boolean;
  hook?: string;              // 1 предложение-крючок для описания ролика (необязательно)
  tags?: string[];            // доп. хэштеги без решётки (необязательно)
  manifest: ScenarioManifest;
}
export type ScriptLibraryItem = LessonDefinition; // псевдоним для обратной совместимости с компонентами
```

### Метаинформация урока: `meta.json` и медиафайлы (важно)

Владелец хочет для каждого урока **одну папку с метаданными и отдельно складывать аудио, видео, постер**, причём **все файлы урока называются одинаково** (по слагу `NN-slug`), а ссылки на них хранятся в JSON, который он может править руками.

`src/content/<предмет>/<модуль>/<NN-slug>/meta.json` — единственный источник правды о медиа и публикации. Формат (все поля, порядок ключей сохраняй):

```json
{
  "code": "08",
  "title": "Подобные слагаемые",
  "topic": "Подобные слагаемые",
  "expression": "3x + 4x - 6x",
  "hook": "",
  "tags": [],
  "themeId": null,
  "status": "draft",
  "audio": null,
  "video": null,
  "poster": null,
  "publish": { "tiktokUrl": null, "publishedAt": null, "caption": null }
}
```
* `status` — одно из: `draft` (только сценарий), `voiced` (есть аудио), `rendered` (есть видео), `published`.
* `audio`, `video`, `poster` — пути **относительно `public/`** вида `lessons/algebra/like-terms/08-podobnye-slagaemye-koeff-1/08-podobnye-slagaemye-koeff-1.voice.wav`, либо `null`, если файла ещё нет. Расширение подставляется по факту (`.wav`/`.mp3`, `.mp4`, `.jpg`/`.png`).
* Имя файла **всегда** `<NN-slug>.<роль>.<расширение>`, роли: `voice`, `video`, `poster`. Никаких других имён.
* `lesson.ts` **импортирует** `meta.json` (`import meta from './meta.json'`; включи `"resolveJsonModule": true` в `tsconfig.json`, если выключено) и берёт из него `code`, `title`, `topic`, `expression`, `hook`, `tags`, `themeId`, а также собирает `audioUrl` (`'/' + meta.audio`) и `referenceVideoUrl` (`'/' + meta.video`) для манифеста; `hasReferenceVideo = meta.video !== null`. Поля `module`, `subject`, `manifest` (шаги анимации) остаются в `lesson.ts`. Дублировать значения в двух местах нельзя.
* Валидируй `meta.json` схемой zod (`src/core/metaSchema.ts`); тест `src/catalog.test.ts` проверяет, что для каждого непустого `audio`/`video`/`poster` файл реально существует в `public/` и что его имя соответствует правилу выше.

### Решения владельца по умолчанию (приняты, пока он не скажет иное)

1. Тема = только цветовые токены (см. выше).
2. Каждому предмету назначена тема по умолчанию (`algebra` → `neon-lime`, `chemistry` → `neon-mint`, `physics` → `neon-amber`); у урока можно переопределить через `themeId`.
3. В `devDependencies` разрешено добавить `@napi-rs/canvas` (для рендера и проверок кадров) и в `dependencies` — `fflate` (для упаковки zip). `ffmpeg` остаётся внешней программой, его в зависимости не добавляй.

## A.5. Как запускать проверки

Тесты на `node:test`; запускай их через `tsx`. В Фазе 0 ты найдёшь рабочую команду, начни с:
```
npx tsx --test "src/**/*.test.ts"
```
Если не работает — подбери рабочий вариант (например `node --import tsx --test …`), затем добавь в `package.json` скрипт `"test"` с найденной командой. Записывай в отчёт: сколько тестов, сколько прошло, сколько упало, **и были ли падения до твоих правок**.

Типы: `npm run lint`. Сборка UI: `npm run build` (запускай в конце каждой фазы, не после каждого коммита).

## A.6. «Золотые» проверки (страховка от поломки видео) — создаются в Фазе 0

1. **Снимок таймлайнов** (`golden timelines`): для каждого из 19 манифестов из `SCRIPT_LIBRARY`: берём `compileManifest(manifest)`, **исключаем из данных поля `script`, `audioUrl`, `referenceVideoUrl`** (текст озвучки и ссылки на медиа могут законно меняться), сериализуем в JSON с отсортированными ключами, считаем `sha256`. Дополнительно считаем `sha256` от `evaluateTimelineAt` в моментах: `0`, середина каждого шага, `duration`. Результат хранится в `src/__golden__/timelines.json` (коммитится). Тест `src/golden.test.ts` пересчитывает и сравнивает. Пересоздать эталон можно только командой `UPDATE_GOLDEN=1 npm test` — **и только если фаза прямо разрешает**.
2. **Сравнение кадров** (`golden stills`): скрипт `tools/golden/stills.mts` рендерит PNG (через `@napi-rs/canvas`, как в `tools/video-pipeline/render.mts`) три кадра на урок: в начале, в середине, в конце. Команда `npm run golden:stills -- baseline` кладёт их в `out/stills-baseline/`, команда `npm run golden:stills -- compare` рендерит в `out/stills-current/` и **побайтово** сравнивает с baseline, печатая `OK`/`DIFF <урок> <кадр>`. Папка `out/` в `.gitignore`. Эталон кадров создаётся **один раз в Фазе 0 на той же машине**, где потом будут сравнения (шрифты на разных машинах различаются, поэтому в git он не лежит).

Правило для всех фаз: **в конце фазы и golden timelines, и golden stills обязаны проходить без пересоздания эталона.**

## A.7. Как действовать, если что-то непонятно

* Сначала **прочитай** нужный файл целиком (или нужный диапазон строк), потом правь.
* Если в этом промте строки/названия не совпадают с реальным кодом — **доверяй коду**, но запиши расхождение в отчёт.
* Двигай код **без изменений содержимого** (copy → paste → поправить импорты → проверить). Не переписывай логику «по-своему».
* При переносе файлов используй `git mv`, чтобы сохранялась история.
* Если после правок golden-проверка упала, не пересоздавай эталон. Сделай `git diff`, найди, что изменилось по сути, и откати/исправь.

## A.8. Чего делать НЕЛЬЗЯ (повтор для надёжности)

* Нельзя менять значения цветов, размеры, тайминги, тексты кадров.
* Нельзя трогать `public/assets/aistudio/*` до шага 3.6 (и `.txt` оттуда — никогда).
* Нельзя менять `id` и `code` уроков.
* Нельзя пересоздавать golden-эталон без разрешения фазы.
* Нельзя объединять несколько фаз в один коммит.
* Нельзя добавлять динамическую загрузку плагинов, декораторы, DI-контейнеры, классы-фабрики. Реестр — это обычный `Map` и две функции.
* Нельзя переписывать UI-компоненты (в Фазе 5 разрешена только мелкая правка).

## A.9. Формат отчёта после каждой фазы

```
ФАЗА N — отчёт
1. Коммиты: (список заголовков)
2. Файлы: создано / перемещено / изменено / удалено (списком)
3. Проверки: lint — OK/FAIL; tests — X из Y; golden timelines — OK/FAIL; golden stills — OK/FAIL; build — OK/FAIL
4. Расхождения с промтом: (что в коде оказалось не так, как описано)
5. Что не сделано и почему
6. Вопросы ко мне
```

---

# ЧАСТЬ B. ФАЗЫ (вставлять по одной)

---

## ФАЗА 0 — Гигиена репозитория и страховочные тесты

**Цель:** привести репозиторий в чистое состояние и создать «золотые» проверки, ничего не меняя в логике.

Шаги:

0.1. Создай ветку: `git switch -c refactor/layers`.

0.2. Запусти `npm install`, затем `npm run lint` и подбери команду тестов (см. A.5). Запиши в отчёт **исходное состояние**: lint OK/FAIL, сколько тестов проходит/падает. Добавь скрипт `"test"` в `package.json`. Коммит: `chore(test): add npm test script`.

0.3. Обнови `.gitignore`: добавь строки `__pycache__/`, `*.pyc`, `.idea/`, `.aistudio/artifacts/`, `out/`. Затем удали уже закоммиченное из индекса (**не с диска у других, а из git**): `git rm -r --cached tools/video-pipeline/__pycache__ .idea .aistudio/artifacts`. (Если путь не существует — пропусти.) Коммит: `chore: ignore pycache, idea and aistudio artifacts`.

0.4. Установи `@napi-rs/canvas` как devDependency (`npm i -D @napi-rs/canvas`). В `tools/video-pipeline/render.mts` он уже используется, но в `package.json` его нет — это пробел. Коммит: `chore(deps): add @napi-rs/canvas for stills and rendering`.

0.5. Создай тест `src/golden.test.ts` и эталон `src/__golden__/timelines.json` по описанию A.6 пункт 1. Источник манифестов — `SCRIPT_LIBRARY` из `src/engine/presets.ts`. Поддержи переменную окружения `UPDATE_GOLDEN=1` для пересоздания. Сгенерируй эталон один раз. Коммит: `test(golden): add timeline snapshots for all lessons`.

0.6. Создай `tools/golden/stills.mts` и npm-скрипт `golden:stills` по описанию A.6 пункт 2. Шрифты регистрируй так же, как `tools/video-pipeline/render.mts` (переменная `FONTS_DIR`, системный Montserrat). Выполни `npm run golden:stills -- baseline`, затем сразу `npm run golden:stills -- compare` — должно быть `OK` для всех. Коммит: `test(golden): add still-frame baseline and compare tool`.

0.7. Замени шаблонный `README.md` кратким описанием проекта на русском (что это, как запустить `npm run dev`, `npm test`, `npm run lint`, ссылка на `docs/ARCHITECTURE.md`, который появится позже). Коммит: `docs: replace boilerplate readme`.

**Критерии приёмки:** `npm test` проходит (включая golden), `npm run lint` не хуже исходного, `npm run golden:stills -- compare` печатает `OK` для 19 уроков × 3 кадра, `git status` чист, `__pycache__`/`.idea` больше не отслеживаются.

---

## ФАЗА 1 — Темы как токены

**Цель:** вынести палитры в отдельный слой `themes/` и убрать зашитые цвета из рендерера. Внешний вид не меняется.

Фон: в `dsl.ts` уже есть `SUBJECT_THEMES` с тремя палитрами (`chemistry`, `algebra`, `physics`) и тип `SubjectTheme`. Мы превращаем их в независимые темы.

Шаги:

1.1. Создай `src/themes/types.ts` с интерфейсом `Theme` (см. A.4). Поля `colors.ink` и `colors.caption` — новые.

1.2. Создай три файла тем: `neon-lime.ts` (значения 1:1 из `SUBJECT_THEMES.algebra`), `neon-mint.ts` (1:1 из `chemistry`), `neon-amber.ts` (1:1 из `physics`). Новые поля во ВСЕХ трёх темах заполни **теми значениями, которые сейчас зашиты в `renderer.ts`**: `ink: '#E8F2F6'`, `caption: '#F5F7FA'`. `white` остаётся `'#FFFFFF'`.

1.3. Создай `src/themes/index.ts`: `export const THEMES: Record<ThemeId, Theme>` и `export function getTheme(id: ThemeId): Theme`.

1.4. В `dsl.ts` оставь экспорты `SubjectTheme`, `SUBJECT_THEMES`, `resolveManifestSubject`, `getSubjectTheme`, `STYLEBOOK` **работающими**, но реализуй через новые темы: `type SubjectTheme = Theme` (алиас), `SUBJECT_THEMES = { algebra: THEMES['neon-lime'], chemistry: THEMES['neon-mint'], physics: THEMES['neon-amber'] }`. Добавь `DEFAULT_THEME_BY_SUBJECT`. Так компоненты и тесты не ломаются. Осторожно с циклическими импортами: `themes/*` не должны импортировать из `dsl.ts` ничего, кроме типа `SubjectId` через `import type`.

1.5. В `renderer.ts` замени каждое зашитое `'#FFFFFF'` на `theme.colors.white`, `'#E8F2F6'` на `theme.colors.ink`, `'#F5F7FA'` на `theme.colors.caption`. В функциях, куда `theme` не передаётся, аккуратно прокинь параметр (сначала найди все вызовы: `grep -n "#[0-9A-Fa-f]\{6\}" src/engine/renderer.ts src/engine/compiler.ts`). Если нашёл другие зашитые цвета — **не заменяй самовольно**, запиши в отчёт и спроси.

1.6. Добавь тест `src/themes/themes.test.ts`: у каждой темы есть все ключи; значения `neon-lime.colors` равны исходным значениям алгебры (захардкодь в тест эталонные hex из этого промта: `lime '#D4F32A'`, `purple '#9F8DF7'`, `orange '#F6A665'`, `coral '#F06464'`).

**Коммиты (по одному на шаг):** `refactor(themes): add Theme type and registry`, `refactor(themes): move subject palettes into theme files`, `refactor(renderer): read hardcoded colors from theme tokens`, `test(themes): add theme token tests`.

**Критерии приёмки:** `npm test` (включая golden timelines) — OK; `npm run golden:stills -- compare` — **OK без пересоздания baseline**; `npm run lint` и `npm run build` — OK.

---

## ФАЗА 2 — Ядро и плагины предметов

**Цель:** разрезать `compiler.ts` на ядро и предметные модули через реестр. Это самая сложная фаза: **двигайся мелкими шагами и показывай мне промежуточный отчёт после 2.1 и 2.3.**

### 2.1. Реестр и перенос файлов (без изменения логики)

* Создай `src/core/` и перенеси (`git mv`) туда: `dsl.ts`, `compiler.ts` (пока под тем же именем), `renderer.ts`, `alignment.ts`, `alignment.test.ts`, `exporter.ts`, `compiler.test.ts`. Поправь **все** импорты (`grep -rn "engine/" src server.ts tools`). Пресеты (`preset*.ts`, `chemistryPresets.ts`, `chemistry.test.ts`, `presets.ts`) пока оставь в `src/engine/` — они переедут в Фазе 3. Для совместимости оставь в `src/engine/` файл-«переходник» только если без него что-то ломается; иначе не плодим.
* Создай `src/core/plugin.ts` с интерфейсом `SubjectPlugin` **без поля `actions`** (пока) и реестром на `Map` (`registerSubject`, `getSubject`).
* Создай `src/subjects/algebra/index.ts`, `src/subjects/chemistry/index.ts`, `src/subjects/physics/index.ts`, каждый регистрирует свой плагин (`tokenize` пока ссылается на уже существующие функции из `compiler.ts`; `modules: []` — модули появятся в Фазе 3). Подключение: создай `src/subjects/register.ts`, который импортирует три `index.ts`; импортируй его первой строкой в `src/main.tsx`, `server.ts`, `tools/video-pipeline/render.mts` и в тестах (чтобы реестр был заполнен везде).
* Коммиты: `refactor(core): move engine files into src/core`, `feat(core): add subject plugin registry`.

### 2.2. Токенайзеры уезжают в предметы

* Перенеси `tokenizeExpression` (+ вспомогательные, которые нужны только ей) в `src/subjects/algebra/tokenizer.ts`, `tokenizeChemistryExpression` (+ вспомогательные) — в `src/subjects/chemistry/tokenizer.ts`. Что общее (типы `BaseToken`, `normalizeMathText`, `subscriptToAscii`, `lerp`, easing) остаётся в ядре.
* `tokenizeForSubject` в ядре теперь делает `getSubject(subject).tokenize(expr)`. Алгебра — вариант по умолчанию, как сейчас.
* Коммит на каждый перенос: `refactor(algebra): move expression tokenizer into subject`, `refactor(chemistry): move expression tokenizer into subject`.
* Старые экспорты (`tokenizeExpression`, `tokenizeChemistryExpression`) **продолжай реэкспортировать из `core/compiler.ts`**, чтобы существующие тесты не меняли импорты.

### 2.3. Спроектируй хуки действий — **сначала проект, потом код**

* Внимательно прочитай `compileManifest` (в `core/compiler.ts`). Определи, из каких **этапов** она состоит. По грепу видно: этап «подготовка состояния токенов для шага» (ветки `highlight_sign`, `show_valence`, `expand_brackets`, `substitute_mass`/`simplify_indices`, `highlight_terms`/`show_distribution_arcs`, `reveal_hidden_plus`, `show_error_card` — примерно строки 796–912), этап «анимации шага» (`apply_distributive_minus`, `expand_brackets`, `show_distribution_arcs`, `apply_distributive_multiply`, `cross_valence`, группировка/перестановка — примерно 926–1100), этап «ошибочная ветка» (`show_wrong_branch`, ~1148).
* Напиши в `docs/ARCHITECTURE.md` раздел «Хуки действий»: какие этапы, какой тип `ActionHandler` предлагаешь (какие параметры получает: шаг, токены, контекст компиляции; что возвращает), какие действия относятся к ядру (`intro`, `show_final_answer`, `group_terms`, `swap_terms`, `drop_term`, `highlight_terms` — общие), какие к алгебре, какие к химии. **Критерий отнесения:** действие уходит в предмет, только если оно использует понятия, специфичные для этого предмета (валентность, индекс, коэффициент, масса — химия; распределение минуса/множителя, скрытый плюс/множитель — алгебра). Всё остальное остаётся в ядре.
* **ОСТАНОВИСЬ и пришли мне этот документ (отчёт по A.9).** Дальше 2.4 делай только после моего «ок».

### 2.4. Перенос обработчиков (после согласования)

* Реализуй `ActionHandler` и поле `actions` в `SubjectPlugin`. В `compileManifest` в каждой ветке сначала ищем обработчик в плагине предмета (`getSubject(subject).actions[step.action]`), если нет — идёт старая ветка в ядре.
* **По одному действию за раз.** Порядок: химия (`cross_valence`, `show_valence`, `simplify_indices`, `substitute_mass`, `expand_brackets`) → алгебра (`apply_distributive_minus`, `apply_distributive_multiply`, `reveal_hidden_plus`, `reveal_hidden_factor`, `show_distribution_arcs`). После **каждого** перенесённого действия: `npm test` (golden timelines) и `golden:stills -- compare` обязаны остаться `OK`. Коммит на каждое: `refactor(chemistry): move cross_valence handler into subject`.
* Рендерер (`renderer.ts`) пока **не трогай**: рисование химических элементов (бейджи валентности и т.п.) остаётся в ядре. Добавь в `docs/ARCHITECTURE.md` пометку «Хуки отрисовки — будущая работа».

**Критерии приёмки:** `compiler.ts` не содержит слов `valence`, `index`/`coefficient` в химическом смысле (проверь `grep -n "valence\|cross_valence\|substitute_mass\|simplify_indices" src/core/*.ts` — пусто, кроме списка действий в `dsl.ts`); все golden — `OK`; lint, test, build — OK.

---

## ФАЗА 3 — Уроки как данные, модули, автокаталог

**Цель:** каждый урок живёт в своей папке в `src/content/<предмет>/<модуль>/<NN-slug>/lesson.ts`; каталог собирается скриптом; `presets.ts` исчезает.

### 3.1. Модули

Создай `src/subjects/algebra/modules.ts` и `src/subjects/chemistry/modules.ts` и подключи их в плагины (поле `modules`). Распределение (владелец может переименовать — держи его **только в `modules.ts` и в поле `module` урока**):

Алгебра:
* `brackets-signs` — «Скобки и знаки» (order 1): уроки `01`, `02`, `03`, `04`, `10`, `12`
* `multiplication` — «Умножение на скобку» (order 2): `05`, `06`, `07`, `11`
* `like-terms` — «Подобные слагаемые» (order 3): `08`, `09`
* `summary` — «Тема целиком» (order 4): `13`

Химия (по параграфам учебника):
* `formula` — «Химическая формула», `textbookRef: '§7'` (order 1): `chem-01`, `chem-02`
* `molecular-mass` — «Относительная молекулярная масса», `§8` (order 2): `chem-03`, `chem-04`
* `valence` — «Валентность», `§9` (order 3): `chem-05`, `chem-06`

### 3.2. Папки уроков

* Для каждого из 19 уроков создай `src/content/<предмет>/<модуль>/<NN-slug>/lesson.ts`. `NN-slug`: для алгебры — имя txt-файла без хэша и расширения (например `08-podobnye-slagaemye-koeff-1`); для химии — `<номер из manifest.id>-<остаток id>` (например `03-mr-h2so4`).
* Рядом с `lesson.ts` создай `meta.json` (формат см. выше, раздел «Метаинформация урока»). Значения `code`, `title`, `expression`, `topic` **копируй 1:1 из `ALGEBRA_LIBRARY`/`CHEMISTRY_LIBRARY`**; `audio`/`video`/`poster` пока `null`, `status` — `draft` (на этапе 3.6 они заполнятся).
* В `lesson.ts` экспортируй `export const lesson: LessonDefinition = { code, subject, module, fileName, title, expression, topic, durationSec, hasReferenceVideo, manifest }`, где `code`, `title`, `expression`, `topic`, `hasReferenceVideo` берутся из `meta.json`, а `fileName`, `durationSec` копируются 1:1 из старых библиотек. Манифест (бывший `PRESET_xx`) переезжает в этот же файл **целиком, без правок** (`git mv` файла `presetNN.ts` → `.../lesson.ts`, затем допиши в конец объект `lesson`). Для уроков 01 (`PRESET_01_MINUS_BRACKET`) и 02, чьи манифесты сейчас лежат прямо в `presets.ts`, вырежи их оттуда целиком.
* Для шести химических: вырежи каждый манифест из `chemistryPresets.ts` в свою папку. Файл `chemistryPresets.ts` удали после переноса; константу `ALL_CHEMISTRY_PRESETS` (она нужна `chemistry.test.ts`) замени на вычисляемую из каталога и поправь импорт в тесте.
* Выполняй перенос **по одному уроку за коммит**: `refactor(content): move algebra lesson 08 into module folder`. После каждого коммита — `npm test` (golden timelines).

### 3.3. Автокаталог

* Скрипт `tools/msm/catalog.mts` (запуск `npm run catalog`): сканирует `src/content/**/lesson.ts` (отсортировать по предмету, `module.order`, номеру `NN`), пишет `src/catalog.generated.ts` с **явными** `import { lesson as l0 } from './content/…/lesson'` и `export const GENERATED_LESSONS = [l0, l1, …]`. Файл коммитится. Никакого `import.meta.glob` и динамических `import()` — они не работают в Node/tsx.
* Тест `src/catalog.test.ts`: запускает генерацию в память и сравнивает с файлом `catalog.generated.ts` («каталог актуален»); проверяет уникальность `code` в пределах предмета и уникальность `manifest.id`; что у каждого урока `module` существует в `modules.ts` своего предмета.
* Создай `src/catalog.ts`: реэкспортирует `LessonDefinition`, `ScriptLibraryItem` (алиас), `SCRIPT_LIBRARY` (**в точно том же порядке, что сейчас**: сначала химия в порядке `Х-01…Х-06`, затем алгебра в порядке как в `ALGEBRA_LIBRARY` — иначе поменяется порядок в интерфейсе, и golden-снимок сломается), `CHEMISTRY_LIBRARY`, `ALGEBRA_LIBRARY` (фильтры по `subject`), `getLessonsByModule(subject, moduleId)`. Старый `src/engine/presets.ts` удали, импорты в компонентах (`../engine/presets` → `../catalog`) поправь.
  * Порядок внутри предмета задавай **явным полем в `lesson.ts`**: добавь необязательное `order?: number` в `LessonDefinition` и проставь его так, чтобы текущий порядок сохранился. Ключ порядка в `catalog.generated.ts`: сначала предмет (химия, потом алгебра), затем `order`.

### 3.6. Перенос существующих медиафайлов в папки уроков

После того как все 19 уроков переехали и golden-проверки `OK`:
* Для каждого урока, у которого в `public/assets/aistudio/` есть видео или аудио, перенеси файл командой `git mv` в `public/lessons/<предмет>/<модуль>/<NN-slug>/` под новым именем по правилу `<NN-slug>.voice.wav` / `<NN-slug>.video.mp4` и впиши путь в `meta.json` (`audio`/`video`), выставь `status` (`rendered`, если есть видео; `voiced`, если только аудио).
* Соответствие файлов урокам определи по `audioUrl`/`referenceVideoUrl` в манифестах и `hasReferenceVideo`; известные файлы: `algebra-01_fe3ce294.mp4`, `algebra-02_55f831c3.mp4`, `algebra-03.mp4`, `algebra-04.mp4`, `algebra-05/06/07.mp4`, `algebra-03/05/06/07-voice.wav`. **Если однозначно определить, какому уроку принадлежит файл, нельзя — не угадывай: оставь на месте и перечисли в отчёте.** Внимание: номер в имени видео не всегда совпадает с `code` урока (например, `algebra-01_….mp4` — видео урока с кодом `03`); ориентируйся на `audioUrl`/`referenceVideoUrl` манифеста.
* Файлы `.txt` остаются в `public/assets/aistudio/` (их читает `server.ts`).
* Пересчитай эталон golden timelines **только если он изменился исключительно из-за `audioUrl`/`referenceVideoUrl`**, а эти поля уже исключены из хэша (см. A.6), то есть пересоздавать эталон не нужно. Проверь это.
* Коммит на каждый перенесённый урок: `refactor(assets): move lesson 07 media into lesson folder`.

### 3.4. Тексты озвучки химии 03–06

Тексты `script` у `CHEM_03/04/05/06` сейчас содержат цифры и обозначения (`Mr`, `H₂SO₄`, `27`), которые синтез речи читает плохо. Владелец подготовил новые тексты в файле `voiceover-texts.md` (раздел «ХИМИЯ», блоки «Химия 03»…«Химия 06»; абзацы разделены пустой строкой, один абзац = один шаг анимации). **Замени поле `script` у этих четырёх уроков** на тексты из этого файла (дословно, абзацы разделяй пустой строкой, как в остальных манифестах). Поле `script` не входит в golden-хэш, поэтому остальные проверки не должны измениться. Остальные поля (`steps`, `caption` и т.д.) не трогай. Коммит: `content(chemistry): use tts-friendly voiceover scripts for lessons 03-06`.

### 3.5. Проверка текста для озвучки

Добавь в `src/catalog.test.ts` мягкую проверку (предупреждение через `console.warn`, **не падение**): `script` уроков химии не должен содержать латинских букв, цифр и символов `₀-₉`, `→`, `=`, `+`; перечисли нарушителей. Это заготовка для команды `msm check` (Фаза 4).

**Критерии приёмки:** папки уроков на месте, `presets.ts` и `chemistryPresets.ts` удалены; `npm run catalog` не даёт диффа; все golden — `OK`; библиотека в интерфейсе выглядит так же (порядок и подписи); lint, test, build — OK.

---

## ФАЗА 4 — Команды CLI `msm` (пакеты для озвучки, постера, описания)

**Цель:** по команде получать папку с отдельными файлами для разных агентов и общий zip.

### 4.1. Каркас

* Зависимость `fflate` (`npm i fflate`). Файл `tools/msm/cli.mts` — точка входа, парсинг аргументов руками (`process.argv`), **без** сторонних CLI-библиотек. npm-скрипт: `"msm": "tsx tools/msm/cli.mts"`. Команды вызываются как `npm run msm -- <команда> <аргументы>`.
* Идентификатор урока в командах: либо `manifest.id` (`08-podobnye-slagaemye-koeff-1`), либо `code` (`08`, `Х-03`). Если совпадений несколько (код `01` есть и у алгебры, и т.п.) — выведи список и попроси указать `manifest.id`.
* Первой строкой в CLI импортируй `src/subjects/register.ts`.

### 4.2. Команды

1. `catalog` — запускает генерацию каталога (как `npm run catalog`).
2. `list [предмет]` — таблица: предмет / модуль / код / id / название / есть ли аудио (`public/assets/aistudio/*-voice.wav` или `algebra-audio-*`)/ есть ли видео.
3. `check [id]` — проверки качества урока: (а) манифест валиден (`validateManifest` без ошибок); (б) число абзацев `script` равно числу шагов `steps` (предупреждение, не ошибка); (в) для химии текст озвучки без латиницы/цифр/символов формул (см. 3.5); (г) оценка длительности: слов ÷ 4 слов/с против `durationSec` (расхождение больше 25% — предупреждение). Выход с кодом 1 при ошибках.
4. `new <предмет>/<модуль>/<NN-slug> --title "…" --expr "…"` — создаёт папку и шаблон `lesson.ts` с одним шагом `intro`, запускает `catalog`.
5. `pack <id> [--out out]` — **главная команда**. Создаёт `out/<предмет>/<модуль>/<NN-slug>/` с файлами:
   * `01-voiceover.txt` — текст для озвучки: сверху комментарии-строки (название, число абзацев, ожидаемая длительность, **имя файла для ответа**: алгебра — `algebra-audio-<код>.wav`, химия — `chem-audio-<номер из id>.wav`, инструкция «между абзацами пауза ≈0,5 с»), затем абзацы из `manifest.script` через пустую строку.
   * `02-poster-prompt.md` — готовый промт для генерации обложки (по шаблону `prompts/poster.md.tpl`, см. 4.3).
   * `03-description.md` — название ролика, описание и хэштеги для TikTok (по шаблону `prompts/description.md.tpl`).
   * `04-lesson.json` — манифест урока в JSON (`JSON.stringify(manifest, null, 2)`).
   * `05-meta.json` — копия `meta.json` урока.
   * `<NN-slug>-package.zip` — архив, в котором лежат все файлы выше и (если существуют) файлы из `meta.json` (`audio`, `video`, `poster`) под их каноническими именами.
   * Если папка уже есть — перезаписывай файлы, но предупреди.
6. `pack-module <предмет>/<модуль>` — `pack` для всех уроков модуля + общий `README.txt` со списком.
6a. **`attach <id> [--audio файл] [--video файл] [--poster файл]`** — удобная загрузка медиа. Копирует файл в `public/lessons/<предмет>/<модуль>/<NN-slug>/`, переименовывает по правилу `<NN-slug>.voice|video|poster.<ext>` (расширение берётся из исходного файла; допустимы: аудио `.wav`/`.mp3`, видео `.mp4`, постер `.jpg`/`.jpeg`/`.png`; другие — ошибка), обновляет `meta.json` (`audio`/`video`/`poster`), выставляет `status` (есть видео → `rendered`; иначе есть аудио → `voiced`; **`published` ставится только вручную или командой `status`**), запускает `catalog`. Если файл уже есть — спроси подтверждение (флаг `--force` для перезаписи), старый не удаляй, а переименуй в `<имя>.old-<дата>.<ext>` в той же папке. Исходный файл не удаляй.
6b. `status <id> [draft|voiced|rendered|published] [--tiktok URL]` — без аргументов печатает статус и пути, с аргументом меняет статус; `--tiktok` записывает `publish.tiktokUrl` и `publish.publishedAt`.
6c. `list` дополнительно показывает статус и наличие `voice/video/poster` значками (✓/—), берёт данные из `meta.json`.
6d. `doctor` — проверка целостности: для каждого урока `meta.json` валиден; файлы из `audio/video/poster` существуют и названы по правилу; в папках `public/lessons/**` нет «осиротевших» файлов, на которые никто не ссылается; печатает, что исправить. Код выхода 1 при проблемах.
7. `ingest <id> <путь-к-аудио.wav>` — **заглушку не пиши**; реализуется в Фазе 5. В Фазе 4 команда печатает «реализуется в фазе 5».

### 4.3. Шаблоны (`prompts/`) и бренд (`brand/`)

* Папка `brand/posters/` — положи в неё референсы постеров (владелец пришлёт: `1.jpg … 10.jpg`, `AVA1.png`). Это файлы-примеры стиля; **агент их не генерирует и не меняет**. Если файлов нет — создай `brand/posters/.gitkeep` и в `brand/README.md` запиши, что их нужно добавить.
* Файл `brand/poster-style.md` — описание стиля обложек (текст ниже **вставь дословно**):

  > Формат — вертикальный постер 2:3 (около 1663×2496). Фон — очень тёмный сине-чёрный с еле заметной точечной сеткой. Сверху по центру небольшая шапка: название предмета заглавными курсивными жирными буквами белого цвета и три наклонные чёрточки `///` фирменного акцентного цвета. Ниже — крупный заголовок на две строки, жирный курсивный гротеск, заглавными: первая строка белая, вторая — яркого неонового акцентного цвета (алгебра — лайм #D4F32A, химия — мята #2EE6B8, физика — янтарь #FFB703) с мягким свечением. Лозунг-крючок короткий (2–5 слов), без точек. Посередине — крупная формула урока в неоновых цветах (константы — оранжевый, переменные — фиолетовый, акцент — лайм, ошибка — коралловый), при необходимости стрелки или готовый ответ в цветных скруглённых карточках. В нижней половине — автор канала, поясной портрет, выразительная эмоция и жест, подходящие смыслу урока (удивление, «осторожно», озарение с лампочкой, вопрос), светящийся контур в оранжевом/голубом, тёмная однотонная футболка. Небольшие неоновые элементы: знак вопроса, молния, лампочка, плашка «ОСТОРОЖНО С ЗНАКОМ!» — только если уместно по смыслу. Текста на постере минимум; все надписи на русском, без опечаток, без водяных знаков. Не копировать чужих персонажей и логотипы.

* `prompts/poster.md.tpl` — шаблон с плейсхолдерами в двойных фигурных скобках: `{{title}}`, `{{categoryLabel}}`, `{{expression}}`, `{{topic}}`, `{{accentName}}`, `{{accentHex}}`, `{{hookLine1}}`, `{{hookLine2}}`, `{{emotion}}`. Структура: (1) задача («Сгенерируй обложку для видео…»), (2) обязательные элементы с подстановкой, (3) блок стиля (содержимое `brand/poster-style.md`), (4) строка «К этому промту приложено референсное фото автора — сохрани сходство лица», (5) список запретов (нет водяных знаков, нет лишнего текста, нет искажения формулы). Подстановка: `accentHex` и `accentName` берутся из темы урока (`getTheme(themeId ?? defaultThemeId).colors.lime`), `hookLine1/2` — из `title` (разбить пополам по словам; если нет — взять `hook`), `emotion` — по ключевым словам заголовка/темы (содержит «ошиб»/«ловушк» → «осторожно, палец у виска»; «минус» → «настороженное удивление»; иначе — «озарение с лампочкой»).
* `prompts/description.md.tpl` — плейсхолдеры `{{title}}`, `{{hook}}`, `{{topic}}`, `{{hashtags}}`. Содержимое файла: заголовок для TikTok (до 90 символов), описание 2–3 строки (крючок + что разберём + призыв «Подпишись — разбираю школу без скуки»), хэштеги. Хэштеги: фиксированные (`#школа #разборшколы`) + по предмету (`#алгебра #7класс #математика` / `#химия #8класс` / `#физика`) + из `lesson.tags` + 1–2 по теме урока. Всего до 8.
* Бренд-константы (тэглайн и фиксированные хэштеги) вынеси в `brand/brand.json` и читай оттуда, не зашивай в код.

**Критерии приёмки:** `npm run msm -- pack 08` создаёт папку `out/algebra/like-terms/08-podobnye-slagaemye-koeff-1/` с шестью файлами (пять текстовых и zip); zip открывается и содержит файлы; `npm run msm -- check` проходит для всех 19 уроков (допустимы предупреждения); `npm run msm -- pack-module chemistry/valence` создаёт два пакета; `attach` на временной копии: файл `x.WAV` превращается в `<NN-slug>.voice.wav`, `meta.json` обновлён, `status` стал `voiced`; `doctor` ловит неправильное имя файла; тесты на CLI-функции (подстановка шаблона, выбор акцента, разбиение заголовка, правила имён, смена статуса) — в `tools/msm/cli.test.ts`; lint, test, build — OK.

---

## ФАЗА 5 — Конвейер «аудио → видео» внутри репозитория и мелкая правка UI

**Цель:** команда `msm ingest` делает ретайминг по аудио, контрольные кадры и рендер mp4 без ручных Python-запусков.

5.1. **Сначала изучи**, не пиши код: прочитай `src/core/alignment.ts` и его тест, `tools/video-pipeline/build.py` и `retime.py` (они делают выравнивание по паузам через `ffmpeg silencedetect`: порог −38 дБ, минимальная длина паузы 0,12 с; сначала границы абзацев по длинным паузам ≥0,3 с, затем границы предложений; допускается ручная правка `N=секунды`). Запиши в `docs/ARCHITECTURE.md`, умеет ли `alignment.ts` то же самое. **Если умеет — используй его. Если нет — вызывай `python3 tools/video-pipeline/retime.py` из CLI через `child_process`, ничего не переписывая.** Пришли мне это решение в отчёте до реализации 5.2.

5.2. Реализуй `ingest <id> <audio.wav> [--set N=секунды ...]`: (а) прикрепляет аудио так же, как команда `attach --audio` (имя `<NN-slug>.voice.wav` в папке урока, обновление `meta.json`); (б) пересчитывает `startTime/endTime` шагов по аудио и **печатает таблицу** шагов с временами **не перезаписывая `lesson.ts` без флага `--write`**; с `--write` аккуратно меняет только числа `startTime`/`endTime` в файле урока (используй AST-безопасный подход: поиск по `id: 'шаг'` и ближайшим полям; не пересобирай файл целиком); (в) рендерит три контрольных кадра на шаг в `out/<урок>/stills/` (`@napi-rs/canvas`); (г) с флагом `--render` рендерит видео с аудио прямо в `public/lessons/<предмет>/<модуль>/<NN-slug>/<NN-slug>.video.mp4`, обновляет `meta.json` (`video`, `status: rendered`) (параметры как в `tools/video-pipeline/render.mts`: libx264, crf 17, yuv420p, aac 192k, `-movflags +faststart`). Логику рендера **вынеси** из `render.mts` в общий модуль `tools/msm/render.ts` и пусть `render.mts` использует его (поведение прежнее!).

5.3. Укажи путь к шрифтам: переменная окружения `FONTS_DIR` (как сейчас) либо системный Montserrat; если не найдены — понятная ошибка с инструкцией.

5.4. UI (минимум): в `ScriptLibraryView.tsx` сгруппируй уроки по предмету и модулю, используя `getSubject(...).modules` и `getLessonsByModule`. **Верстку, стили и логику выбора урока не менять**, только добавь заголовки групп и передавай тот же список. Если для этого нужна правка более ~40 строк — остановись и спроси.

5.5. Python-пайплайн: в `tools/video-pipeline/README.md` добавь пометку, что он заменён командами `msm` (но файлы **не удаляй**).

**Критерии приёмки:** `npm run msm -- ingest 07 <путь к существующему аудио урока 07>` печатает времена шагов, максимально близкие к текущим в уроке 07 (расхождение ≤0,5 с — это известная точность метода; запиши в отчёт реальные числа); `--render` даёт mp4 нужной длины; golden-проверки `OK`; lint, test, build — OK.

---

## ФАЗА 6 — Документация и финальная проверка

6.1. Допиши `docs/ARCHITECTURE.md`: слои (core / themes / subjects / content), как зарегистрировать новый предмет (5 шагов), как добавить модуль, как добавить урок (`msm new`), конвейер «урок → pack → озвучка → ingest → видео → публикация», список команд CLI с примерами, как устроены golden-проверки и когда можно пересоздавать эталон.

6.2. Допиши в `README.md` раздел «Как выпустить новый ролик» (по шагам, пять-семь пунктов).

6.3. Финальная проверка: чистый клон → `npm install` → `npm run lint` → `npm test` → `npm run build` → `npm run msm -- list` → `npm run msm -- pack 03` — всё должно работать.

6.4. Коммит: `docs(architecture): document layers, plugins and release workflow`.

---

# ЧАСТЬ C. Что делать, если ты застрял

* Ошибка типов после переноса файла → почти всегда забытый импорт: `grep -rn "старый/путь" src server.ts tools`.
* Golden timelines упал после переноса действия → в обработчике потерялся порядок операций или побочный эффект на общее состояние; сравни старую ветку и новую построчно, верни порядок.
* Golden stills упал после замены цвета → проверь, что тема, которая приходит в функцию, та же (`getTheme` по предмету урока), и что `ink`/`caption` совпадают с исходными hex.
* Циклический импорт (`undefined is not a function` при запуске) → `themes/*` и `core/plugin.ts` не должны импортировать `subjects/*`; регистрация предметов происходит только в `src/subjects/register.ts`.
* Не получается — остановись, опиши проблему в формате A.9 и задай вопрос. **Не обходи проверки.**

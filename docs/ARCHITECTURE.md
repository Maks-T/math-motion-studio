# Архитектура Math Motion Studio

Проект разделён на независимые слои, чтобы добавление новых предметов, модулей (глав учебника) и уроков сводилось к данным и небольшим плагинам без правки ядра:

```
src/
  core/          # Универсальное ядро (DSL, компилятор, рендерер 1080×1920, выравнивание, экспорт, схемы)
  themes/        # Цветовые темы и токены (neon-lime, neon-mint, neon-blue)
  subjects/      # Предметные плагины (algebra, chemistry, physics) + реестр register.ts
  content/       # Уроки как данные: <subject>/<module>/<NN-slug>/{lesson.ts, meta.json}
  catalog.ts     # Публичный каталог уроков поверх автогенерируемого catalog.generated.ts
  components/    # Веб-интерфейс студии (CanvasPreview, TimelinePanel, ScriptLibraryView и др.)
brand/           # Брендбук канала, бренд-конфиг brand.json, гайд по обложкам
prompts/         # Шаблоны промптов для обложек и описаний TikTok (*.md.tpl)
public/lessons/  # Медиафайлы уроков по каноничным путям (<slug>.voice.*, <slug>.video.*, <slug>.poster.*)
tools/
  golden/        # Побайтовые golden-проверки кадров (stills.mts)
  msm/           # Единый CLI-конвейер (catalog, list, check, new, pack, attach, ingest, status, doctor)
```

## Цветовые темы (`src/themes/`)

Каждый предмет связан со своей темой по умолчанию (`defaultThemeId`), при этом конкретный урок может переопределить `themeId` в `meta.json`:

| Тема | Предмет | Основной акцент | Вторичный акцент |
|---|---|---|---|
| `neon-lime` | Алгебра | `#D4F32A` (электрический лайм) | `#C084FC` |
| `neon-mint` | Химия | `#2EE6B8` (электрическая мята) | `#38BDF8` |
| `neon-blue` | Физика | `#38BDF8` (электрический голубой) | `#A78BFA` |

В `src/core/renderer.ts` нет зашитых hex-цветов — все цвета берутся из `getTheme(themeId)`.

## Плагины предметов и хуки действий (`src/core/plugin.ts`)

При компиляции каждого шага `ScenarioStep` в `compileManifest` (`src/core/compiler.ts`) выполняются следующие этапы:

1. **Токенизация верхнего выражения** — через `getSubject(subject).tokenize(exprText)`.
2. **Определение карточек шага** — если `step.cards` заданы явно, используются они; иначе проверяется флаг `emptyCardsWhenOmitted` обработчика действия или стандартное наследование `inferCardsForStep`.
3. **Построение визуальных примитивов L1** (`underlines`, `arcs`, `crossArrows`):
   - Если у предметного плагина зарегистрирован обработчик `actions[step.action]`, компилятор вызывает его с контекстом `ActionCompileContext`.
   - Иначе применяется универсальный базовый обработчик в `src/core/compiler.ts` (`intro`, `highlight_sign`, `highlight_terms`, `drop_term`, `group_terms`, `collect_constants`, `swap_terms`, `show_error_card`, `show_wrong_branch`, `show_final_answer`).
4. **Построение кейфреймов карточек** (`cardKeyframes`, `fadeOutMorphCards`, `wrongBranch`) — общая анимационная механика перелётов, обменов и слияний.

```ts
export interface ActionCompileContext {
  step: ScenarioStep;
  baseTokens: BaseToken[];
  prevCards: CardDescriptor[];
  activeCards: CardDescriptor[];
  underlines: L1Underline[];
  arcs: L1ArcTransfer[];
  crossArrows: L1CrossArrow[];
  findTokenIndex: (target?: string) => number;
}

export interface ActionHandler {
  emptyCardsWhenOmitted?: boolean;
  compile(ctx: ActionCompileContext): void;
}
```

Плагин может также задать `resolveTokenIndex(tokens, normalizedTarget, stage)` для предметного поиска токенов (например, `bracket_subscript`, `coefficient` или поиск элемента по валентности в химии).

> **Хуки отрисовки (будущая работа):** отрисовка L1-примитивов в `src/core/renderer.ts` сейчас единая для всех предметов. Вынесение специфических слоёв отрисовки (`renderHooks`, например для векторов и схем цепей в физике) запланировано на следующие итерации.

## Как добавить новый предмет (5 шагов)

На примере физики (плагин-заготовка уже есть в `src/subjects/physics/`):

1. **Тема:** убедитесь, что тема описана в `src/themes/` (для физики готова голубая палитра `neon-blue`) и экспортируется из `src/themes/index.ts`.
2. **Тип предмета:** добавьте идентификатор в `SubjectId` (`src/core/dsl.ts`) и настройте `SUBJECT_THEMES`.
3. **Плагин и модули:** в `src/subjects/<subject>/` создайте `modules.ts` (список глав с `id`, `title`, `order`, `textbookRef`), `tokenizer.ts`, при необходимости `actions.ts`, и соберите `SubjectPlugin` в `index.ts`.
4. **Регистрация:** зарегистрируйте плагин в `src/subjects/register.ts` и добавьте хештеги предмета в `brand/brand.json`.
5. **Первый урок:** создайте заготовку через `npm run msm -- new <subject>/<module>/<NN-slug> --title "..." --expr "..."` и прогоните `npm test`.

## Как добавить модуль и новый урок

1. Добавьте объект модуля (`{ id, title, order, textbookRef }`) в `src/subjects/<subject>/modules.ts`.
2. Сгенерируйте папку урока и обновите каталог одной командой:
   ```bash
   npm run msm -- new chemistry/valence/07-valence-oxides --title "Оксиды по валентности" --expr "Fe₂O₃"
   ```
   Команда создаст `src/content/<subject>/<module>/<slug>/{lesson.ts, meta.json}` и автоматически пересоберёт `src/catalog.generated.ts`.
3. Заполните `script` и `steps` в `lesson.ts`, проверьте корректность:
   ```bash
   npm run msm -- check <id>
   ```

## Конвейер выпуска ролика

```
lesson.ts + meta.json
   │
   ▼  npm run msm -- pack <id>
out/<subject>-<slug>/
   ├── 01-voiceover.txt       ──► озвучка диктором / TTS (.wav)
   ├── 02-poster-prompt.md    ──► генерация обложки (.png / .jpg)
   ├── 03-description.md      ──► текст и хештеги для TikTok
   ├── 04-lesson.json
   ├── 05-meta.json
   └── <slug>-package.zip
   │
   ▼  npm run msm -- ingest <id> voice.wav --write --render
public/lessons/<subject>/<module>/<slug>/
   ├── <slug>.voice.wav       (копируется на каноничный путь)
   └── <slug>.video.mp4       (рендерится 1080×1920 @ 30fps со звуком)
   │
   ▼  npm run msm -- attach <id> --poster cover.png
   ▼  npm run msm -- status <id> published --tiktok https://...
```

## Справочник CLI `msm`

| Команда | Что делает |
|---|---|
| `npm run msm -- list [subject]` | Таблица всех уроков: предмет, модуль, код, статус, наличие аудио/видео/обложки |
| `npm run msm -- catalog` | Перегенерировать `src/catalog.generated.ts` из `src/content/` |
| `npm run msm -- check [id]` | Проверить `meta.json` (Zod), валидацию манифеста, TTS-ошибки для химии и пути медиа |
| `npm run msm -- new <subj>/<mod>/<slug> --title "..." --expr "..."` | Создать шаблон урока и обновить каталог |
| `npm run msm -- pack <id> [--out out]` | Собрать пакет для озвучки/обложки/описания + ZIP |
| `npm run msm -- pack-module <subj>/<mod> [--out out]` | Собрать пакеты сразу для всех уроков модуля |
| `npm run msm -- ingest <id> <audio.wav> [--set N=sec] [--write] [--render] [--force]` | Выровнять тайминги по паузам аудио, отрендерить контрольные кадры и собрать MP4 |
| `npm run msm -- attach <id> [--audio f] [--video f] [--poster f] [--force]` | Прикрепить медиа по каноничному пути и обновить `meta.json` (старый файл архивируется с `.old-YYYY-MM-DD`) |
| `npm run msm -- status <id> [draft\|voiced\|rendered\|published] [--tiktok URL]` | Показать или обновить статус публикации |
| `npm run msm -- doctor` | Проверить целостность всех `meta.json`, отсутствие битых ссылок и «осиротевших» файлов в `public/lessons/` |

## Выравнивание по аудио: браузер vs CLI

В проекте два дополняющих друг друга механизма выравнивания:

- **`src/core/alignment.ts`** — работает прямо в браузере поверх декодированного PCM (`Float32Array`) для интерактивной привязки аудио в веб-студии.
- **`tools/msm/ingest.ts`** — серверный/CLI-пайплайн для пакетной сборки видео: использует `ffprobe` и `ffmpeg silencedetect` (`-38dB`, паузы от `0.12с`) + динамическое программирование по числу гласных в абзацах, поддерживает ручные правки `--set N=секунды` и хирургически обновляет только `startTime`/`endTime`/`durationSec` в `lesson.ts`.

## Golden-тесты и защита от визуальных регрессий

Все существующие уроки защищены двумя уровнями проверок:

- **`npm test`** — включает `src/golden.test.ts`, сверяющий скомпилированные таймлайны всех 19 уроков со снимком `src/__golden__/timelines.json`, а также проверку каталога, тем, химии и CLI.
- **`npm run golden:stills -- compare`** — рендерит по 3 кадра (`start`, `mid`, `end`) для каждого урока через `@napi-rs/canvas` и побайтово сравнивает с эталоном в `out/stills-baseline/` (57/57 кадров).

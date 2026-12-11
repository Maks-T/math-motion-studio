# Math Motion Studio

Студия для создания вертикальных обучающих видеороликов `1080×1920` (30 кадров/с) по алгебре, химии и физике для TikTok и Shorts.

## Быстрый старт

```bash
npm install
npm run dev
```

Приложение откроется на `http://localhost:3000`.

## Как выпустить новый ролик

1. **Создать заготовку урока** (с автоматическим обновлением каталога):
   ```bash
   npm run msm -- new chemistry/valence/07-oxides --title "Формулы оксидов" --expr "Fe₂O₃"
   ```
2. **Описать сценарий и шаги** в `src/content/<subject>/<module>/<slug>/lesson.ts` и проверить:
   ```bash
   npm run msm -- check 07-oxides
   ```
3. **Собрать пакет для производства** (текст для озвучки, промпт обложки, описание с хештегами и ZIP):
   ```bash
   npm run msm -- pack 07-oxides
   ```
4. **Подогнать тайминги под записанную озвучку** (сначала предпросмотр, затем запись и контрольные кадры):
   ```bash
   npm run msm -- ingest 07-oxides voice.wav
   npm run msm -- ingest 07-oxides voice.wav --set 3=8.5 --write
   ```
5. **Отрендерить итоговый MP4** прямо в каноничную папку урока:
   ```bash
   npm run msm -- ingest 07-oxides voice.wav --write --render
   ```
6. **Прикрепить обложку и отметить публикацию**:
   ```bash
   npm run msm -- attach 07-oxides --poster cover.png
   npm run msm -- status 07-oxides published --tiktok https://www.tiktok.com/@...
   ```

## Проверки и сборка

```bash
npm run lint                       # проверка типов TypeScript (tsc --noEmit)
npm test                           # юнит-тесты, каталог, CLI и golden-снимки таймлайнов
npm run golden:stills -- baseline  # создать эталонные кадры (out/stills-baseline/)
npm run golden:stills -- compare   # побайтовое сравнение кадров с эталоном (57/57)
npm run msm -- doctor              # аудит meta.json и медиафайлов в public/lessons/
npm run build                      # продакшн-сборка UI (Vite)
```

## Архитектура

Подробное описание слоёв проекта, тем, плагинов предметов и полного справочника команд `msm` приведено в [`docs/ARCHITECTURE.md`](docs/ARCHITECTURE.md).

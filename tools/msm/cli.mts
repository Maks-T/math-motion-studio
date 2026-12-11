import '../../src/subjects/register';
import fs from 'node:fs';
import path from 'node:path';
import { strToU8, zipSync } from 'fflate';
import { ALL_LESSONS, getLessonsByModule } from '../../src/catalog';
import { compileManifest, validateManifest } from '../../src/core/compiler';
import type { ScenarioManifest, SubjectId } from '../../src/core/dsl';
import {
  canonicalMediaPath,
  LessonDefinition,
  LessonMeta,
  LessonMetaSchema,
  LessonStatus,
  LessonStatusSchema,
  MediaKind,
} from '../../src/core/metaSchema';
import { getSubject, listSubjects } from '../../src/core/plugin';
import { writeCatalogFile } from './catalog.mts';
import {
  backupPathForFile,
  BrandConfig,
  buildHashtags,
  getFlagString,
  getFlagStrings,
  getThemeAccentInfo,
  hasFlag,
  nextStatusAfterAttach,
  parseCliArgs,
  renderTemplate,
  resolveLesson,
  runDoctorAudit,
  splitHeadline,
} from './helpers';
import {
  applyStepTimingsToLessonSource,
  computeRetimedSteps,
  detectSilencePauses,
  parseManualOverrides,
  probeAudioDuration,
} from './ingest';
import { renderStepStills, renderVideoMp4 } from './render';

const REPO_ROOT = process.cwd();
const PUBLIC_DIR = path.join(REPO_ROOT, 'public');

function loadBrand(): BrandConfig {
  const raw = fs.readFileSync(path.join(REPO_ROOT, 'brand/brand.json'), 'utf8');
  return JSON.parse(raw) as BrandConfig;
}

function lessonFilePath(lesson: LessonDefinition): string {
  return path.join(
    REPO_ROOT,
    'src/content',
    lesson.subject,
    lesson.module,
    lesson.slug,
    'lesson.ts'
  );
}

function metaFilePath(lesson: LessonDefinition): string {
  return path.join(
    REPO_ROOT,
    'src/content',
    lesson.subject,
    lesson.module,
    lesson.slug,
    'meta.json'
  );
}

function saveMeta(lesson: LessonDefinition, meta: LessonMeta): void {
  const filePath = metaFilePath(lesson);
  fs.writeFileSync(filePath, JSON.stringify(meta, null, 2) + '\n', 'utf8');
}

function cmdList(subjectArg?: string): number {
  let lessons = ALL_LESSONS;
  if (subjectArg) {
    lessons = lessons.filter((l) => l.subject === subjectArg);
    if (lessons.length === 0) {
      console.error(`Нет уроков для предмета "${subjectArg}".`);
      return 1;
    }
  }

  const header = [
    'SUBJ'.padEnd(10),
    'MODULE'.padEnd(16),
    'CODE'.padEnd(6),
    'STATUS'.padEnd(10),
    'V/M/P',
    'ID',
  ].join('  ');
  console.log(header);
  console.log('-'.repeat(header.length + 24));

  for (const l of lessons) {
    const marks = [
      l.meta.audio ? '✓' : '—',
      l.meta.video ? '✓' : '—',
      l.meta.poster ? '✓' : '—',
    ].join('/');
    console.log(
      [
        l.subject.padEnd(10),
        l.module.padEnd(16),
        l.code.padEnd(6),
        l.meta.status.padEnd(10),
        marks.padEnd(5),
        l.manifest.id,
      ].join('  ')
    );
  }
  console.log(`\nВсего уроков: ${lessons.length}`);
  return 0;
}

function cmdCheck(idArg?: string): number {
  let targets = ALL_LESSONS;
  if (idArg) {
    const res = resolveLesson(ALL_LESSONS, idArg);
    if (!res.ok) {
      console.error(res.error);
      return 1;
    }
    targets = [res.lesson];
  }

  let errorCount = 0;
  let warnCount = 0;
  const rawFormulaPattern =
    /\b(?:Mr|Ar|Al|Fe|SO|CO|PO|H2O|H₂O|H₂SO₄|SO₃|SO₂|P₂O₅|CO₂)\b|[₀₁₂₃₄₅₆₇₈₉]|[0-9]/;

  for (const lesson of targets) {
    const metaParsed = LessonMetaSchema.safeParse(lesson.meta);
    if (!metaParsed.success) {
      errorCount++;
      console.error(`[ERROR] ${lesson.manifest.id} meta.json:`, metaParsed.error.issues);
    }

    const { issues } = validateManifest(lesson.manifest);
    for (const issue of issues) {
      if (issue.severity === 'error') {
        errorCount++;
        console.error(`[ERROR] ${lesson.manifest.id}: ${issue.message}`);
      } else {
        warnCount++;
        console.warn(`[WARN]  ${lesson.manifest.id}: ${issue.message}`);
      }
    }

    if (lesson.subject === 'chemistry') {
      const m = lesson.manifest.script.match(rawFormulaPattern);
      if (m) {
        warnCount++;
        console.warn(
          `[TTS]   ${lesson.manifest.id}: в тексте озвучки встречено "${m[0]}"`
        );
      }
    }
  }

  const report = runDoctorAudit(targets, PUBLIC_DIR);
  for (const m of report.missingFiles) {
    errorCount++;
    console.error(`[ERROR] Отсутствует файл: ${m}`);
  }
  for (const nc of report.nonCanonicalPaths) {
    errorCount++;
    console.error(`[ERROR] Неканоничное имя медиа: ${nc}`);
  }

  console.log(
    `Проверено уроков: ${targets.length} | Ошибок: ${errorCount} | Предупреждений: ${warnCount}`
  );
  return errorCount > 0 ? 1 : 0;
}

function packSingleLesson(lesson: LessonDefinition, outBaseDir: string): string {
  const brand = loadBrand();
  const plugin = getSubject(lesson.subject);
  const accent = getThemeAccentInfo(lesson.meta.themeId);
  const [headlineLine1, headlineLine2] = splitHeadline(
    lesson.meta.title,
    lesson.manifest.steps[0]
  );
  const hashtags = buildHashtags(brand, lesson.subject, lesson.meta.tags);

  const vars: Record<string, string> = {
    code: lesson.code,
    title: lesson.meta.title,
    topic: lesson.meta.topic,
    expression: lesson.meta.expression,
    hook: lesson.meta.hook,
    subject: lesson.subject,
    subjectLabel: plugin.label,
    headlineLine1,
    headlineLine2,
    accentHex: accent.accentHex,
    accentName: accent.accentName,
    secondaryHex: accent.secondaryHex,
    warmHex: accent.warmHex,
    bgHex: accent.bgHex,
    tagline: brand.tagline,
    hashtags,
  };

  const posterTpl = fs.readFileSync(path.join(REPO_ROOT, 'prompts/poster.md.tpl'), 'utf8');
  const descTpl = fs.readFileSync(path.join(REPO_ROOT, 'prompts/description.md.tpl'), 'utf8');

  const voiceoverTxt = lesson.manifest.script.trim() + '\n';
  const posterMd = renderTemplate(posterTpl, vars);
  const descriptionMd = renderTemplate(descTpl, vars);
  const lessonJson = JSON.stringify(lesson.manifest, null, 2) + '\n';
  const metaJson = JSON.stringify(lesson.meta, null, 2) + '\n';

  const outDir = path.resolve(outBaseDir, `${lesson.subject}-${lesson.slug}`);
  fs.mkdirSync(outDir, { recursive: true });

  const files: Record<string, string> = {
    '01-voiceover.txt': voiceoverTxt,
    '02-poster-prompt.md': posterMd,
    '03-description.md': descriptionMd,
    '04-lesson.json': lessonJson,
    '05-meta.json': metaJson,
  };

  const zipInput: Record<string, Uint8Array> = {};
  for (const [name, content] of Object.entries(files)) {
    fs.writeFileSync(path.join(outDir, name), content, 'utf8');
    zipInput[name] = strToU8(content);
  }

  const zipData = zipSync(zipInput, { level: 6 });
  const zipPath = path.join(outDir, `${lesson.slug}-package.zip`);
  fs.writeFileSync(zipPath, zipData);

  return outDir;
}

function cmdPack(idArg: string | undefined, outBase: string): number {
  if (!idArg) {
    console.error('Использование: npm run msm -- pack <id> [--out out]');
    return 1;
  }
  const res = resolveLesson(ALL_LESSONS, idArg);
  if (!res.ok) {
    console.error(res.error);
    return 1;
  }
  const dir = packSingleLesson(res.lesson, outBase);
  console.log(`Пакет собран: ${dir}`);
  return 0;
}

function cmdPackModule(target: string | undefined, outBase: string): number {
  if (!target || !target.includes('/')) {
    console.error('Использование: npm run msm -- pack-module <subject>/<module> [--out out]');
    return 1;
  }
  const [subjectStr, moduleId] = target.split('/');
  const subject = subjectStr as SubjectId;
  const lessons = getLessonsByModule(subject, moduleId);
  if (lessons.length === 0) {
    console.error(`Уроки не найдены для модуля "${target}".`);
    return 1;
  }
  for (const l of lessons) {
    const dir = packSingleLesson(l, outBase);
    console.log(`  ✓ ${l.manifest.id} -> ${dir}`);
  }
  console.log(`Собрано пакетов: ${lessons.length}`);
  return 0;
}

function cmdNew(
  target: string | undefined,
  title: string | undefined,
  expr: string | undefined,
  codeFlag?: string,
  topicFlag?: string
): number {
  if (!target || !title || !expr) {
    console.error(
      'Использование: npm run msm -- new <subject>/<module>/<NN-slug> --title "..." --expr "..."'
    );
    return 1;
  }
  const parts = target.split('/');
  if (parts.length !== 3) {
    console.error('Путь должен быть в формате <subject>/<module>/<NN-slug>');
    return 1;
  }
  const [subjectStr, moduleId, slug] = parts;
  const knownSubjects = new Set(listSubjects().map((s) => s.id));
  if (!knownSubjects.has(subjectStr as SubjectId)) {
    console.error(`Неизвестный предмет "${subjectStr}". Доступные: ${[...knownSubjects].join(', ')}`);
    return 1;
  }
  const subject = subjectStr as SubjectId;
  const plugin = getSubject(subject);
  const mod = plugin.modules.find((m) => m.id === moduleId);
  if (!mod) {
    console.error(
      `Модуль "${moduleId}" не найден у предмета "${subject}". Доступные: ${plugin.modules
        .map((m) => m.id)
        .join(', ')}`
    );
    return 1;
  }

  const lessonDir = path.join(REPO_ROOT, 'src/content', subject, moduleId, slug);
  if (fs.existsSync(lessonDir)) {
    console.error(`Папка урока уже существует: ${lessonDir}`);
    return 1;
  }

  const numPrefix = slug.match(/^(\d+)/)?.[1] ?? '99';
  const code = codeFlag ?? (subject === 'chemistry' ? `Х-${numPrefix}` : numPrefix);
  const topic = topicFlag ?? (mod.textbookRef ? `${mod.textbookRef} ${mod.title}` : mod.title);
  const manifestId = subject === 'algebra' ? slug : `${subject === 'chemistry' ? 'chem' : subject}-${slug}`;
  const existingInSubject = ALL_LESSONS.filter((l) => l.subject === subject);
  const nextOrder = existingInSubject.reduce((max, l) => Math.max(max, l.order), 0) + 1;

  const meta: LessonMeta = {
    code,
    title,
    topic,
    expression: expr,
    hook: `Разбираем ${title.toLowerCase()} за тридцать секунд.`,
    tags: [plugin.label.toLowerCase()],
    themeId: plugin.defaultThemeId,
    status: 'draft',
    audio: null,
    video: null,
    poster: null,
    publish: {
      tiktokUrl: null,
      publishedAt: null,
      caption: null,
    },
  };

  fs.mkdirSync(lessonDir, { recursive: true });
  fs.writeFileSync(path.join(lessonDir, 'meta.json'), JSON.stringify(meta, null, 2) + '\n', 'utf8');

  const [h1, h2] = splitHeadline(title);
  const lessonTs = `import type { ScenarioManifest } from '../../../../core/dsl';
import {
  LessonDefinition,
  LessonMeta,
  resolveManifestMedia,
} from '../../../../core/metaSchema';
import rawMeta from './meta.json';

const meta = rawMeta as LessonMeta;

const rawManifest: ScenarioManifest = {
  id: ${JSON.stringify(manifestId)},
  title: ${JSON.stringify(title.toUpperCase())},
  subject: ${JSON.stringify(subject)},
  category: ${JSON.stringify(plugin.label.toUpperCase())},
  baseExpression: ${JSON.stringify(expr)},
  script: \`Разбираем ${title.toLowerCase()}.

Смотри на выражение шаг за шагом.

Готово! Ответ проверен.\`,
  steps: [
    {
      id: 's1',
      startTime: 0.0,
      endTime: 3.0,
      triggerWord: 'разбираем',
      headlineWhite: ${JSON.stringify(h1)},
      headlineAccent: ${JSON.stringify(h2 || 'РАЗБОР')},
      accentMode: 'lime',
      action: 'intro',
      transitionStyle: 'fade',
      caption: ${JSON.stringify(title)},
      captionAccent: ${JSON.stringify(expr)},
    },
    {
      id: 's2',
      startTime: 3.0,
      endTime: 6.0,
      triggerWord: 'готово',
      headlineWhite: 'ИТОГОВЫЙ',
      headlineAccent: 'ОТВЕТ',
      accentMode: 'lime',
      action: 'show_final_answer',
      transitionStyle: 'fade',
      caption: 'Проверь каждый шаг',
      captionAccent: 'и подпишись на канал.',
      captionAccentColored: true,
    },
  ],
};

export const lesson: LessonDefinition = {
  subject: ${JSON.stringify(subject)},
  module: ${JSON.stringify(moduleId)},
  slug: ${JSON.stringify(slug)},
  order: ${nextOrder},
  code: meta.code,
  fileName: ${JSON.stringify(`${slug}.txt`)},
  durationSec: 6.0,
  meta,
  manifest: {
    ...rawManifest,
    ...resolveManifestMedia(meta),
  },
};
`;

  fs.writeFileSync(path.join(lessonDir, 'lesson.ts'), lessonTs, 'utf8');
  const cat = writeCatalogFile(REPO_ROOT);
  console.log(`Создан урок: ${lessonDir}`);
  console.log(`Обновлён каталог: ${cat.count} уроков`);
  return 0;
}

export function attachMediaToLesson(
  lesson: LessonDefinition,
  attachments: Partial<Record<MediaKind, string>>,
  force: boolean
): { ok: true; updatedFields: string[] } | { ok: false; error: string } {
  const meta: LessonMeta = structuredClone(lesson.meta);
  const updatedFields: string[] = [];

  const kindToField: Record<MediaKind, 'audio' | 'video' | 'poster'> = {
    voice: 'audio',
    video: 'video',
    poster: 'poster',
  };

  for (const kind of ['voice', 'video', 'poster'] as const) {
    const srcPath = attachments[kind];
    if (!srcPath) continue;
    const absSrc = path.resolve(srcPath);
    if (!fs.existsSync(absSrc)) {
      return { ok: false, error: `Файл не найден: ${absSrc}` };
    }
    const ext = path.extname(absSrc).replace(/^\./, '').toLowerCase();
    const relTarget = canonicalMediaPath(lesson.subject, lesson.module, lesson.slug, kind, ext);
    const absTarget = path.join(PUBLIC_DIR, relTarget);
    fs.mkdirSync(path.dirname(absTarget), { recursive: true });

    if (fs.existsSync(absTarget)) {
      if (!force) {
        return {
          ok: false,
          error: `Файл уже существует: ${relTarget}. Добавьте --force для замены (старый файл сохранится с суффиксом .old-<дата>).`,
        };
      }
      const backup = backupPathForFile(absTarget);
      fs.renameSync(absTarget, backup);
      console.log(`  Архивирован старый файл: ${path.relative(PUBLIC_DIR, backup)}`);
    }

    fs.copyFileSync(absSrc, absTarget);
    meta[kindToField[kind]] = relTarget;
    meta.status = nextStatusAfterAttach(meta.status, kind);
    updatedFields.push(`${kindToField[kind]}=${relTarget}`);
  }

  saveMeta(lesson, meta);
  return { ok: true, updatedFields };
}

function cmdAttach(
  idArg: string | undefined,
  flags: Record<string, string | boolean | string[]>
): number {
  if (!idArg) {
    console.error(
      'Использование: npm run msm -- attach <id> [--audio file] [--video file] [--poster file] [--force]'
    );
    return 1;
  }
  const res = resolveLesson(ALL_LESSONS, idArg);
  if (!res.ok) {
    console.error(res.error);
    return 1;
  }
  const audio = getFlagString(flags, 'audio');
  const video = getFlagString(flags, 'video');
  const poster = getFlagString(flags, 'poster');
  if (!audio && !video && !poster) {
    console.error('Укажите хотя бы один флаг: --audio, --video или --poster.');
    return 1;
  }
  const out = attachMediaToLesson(
    res.lesson,
    { voice: audio, video, poster },
    hasFlag(flags, 'force')
  );
  if (!out.ok) {
    console.error(out.error);
    return 1;
  }
  console.log(`Обновлён ${res.lesson.manifest.id}: ${out.updatedFields.join(', ')}`);
  return 0;
}

function cmdStatus(
  idArg: string | undefined,
  newStatusArg: string | undefined,
  flags: Record<string, string | boolean | string[]>
): number {
  if (!idArg) {
    console.error(
      'Использование: npm run msm -- status <id> [draft|voiced|rendered|published] [--tiktok URL]'
    );
    return 1;
  }
  const res = resolveLesson(ALL_LESSONS, idArg);
  if (!res.ok) {
    console.error(res.error);
    return 1;
  }
  const lesson = res.lesson;
  const tiktok = getFlagString(flags, 'tiktok');
  const caption = getFlagString(flags, 'caption');

  if (!newStatusArg && !tiktok && !caption) {
    console.log(`${lesson.manifest.id} (${lesson.code}): status=${lesson.meta.status}`);
    if (lesson.meta.publish.tiktokUrl) {
      console.log(`  tiktok: ${lesson.meta.publish.tiktokUrl}`);
    }
    if (lesson.meta.publish.publishedAt) {
      console.log(`  publishedAt: ${lesson.meta.publish.publishedAt}`);
    }
    return 0;
  }

  const meta: LessonMeta = structuredClone(lesson.meta);
  if (newStatusArg) {
    const parsed = LessonStatusSchema.safeParse(newStatusArg);
    if (!parsed.success) {
      console.error('Неверный статус. Допустимые: draft | voiced | rendered | published');
      return 1;
    }
    meta.status = parsed.data as LessonStatus;
    if (parsed.data === 'published' && !meta.publish.publishedAt) {
      meta.publish.publishedAt = new Date().toISOString();
    }
  }
  if (tiktok) meta.publish.tiktokUrl = tiktok;
  if (caption) meta.publish.caption = caption;

  saveMeta(lesson, meta);
  console.log(`Статус обновлён: ${lesson.manifest.id} -> ${meta.status}`);
  return 0;
}

function cmdDoctor(): number {
  const report = runDoctorAudit(ALL_LESSONS, PUBLIC_DIR);
  const totalIssues =
    report.invalidMeta.length +
    report.missingFiles.length +
    report.nonCanonicalPaths.length +
    report.orphanedFiles.length;

  if (totalIssues === 0) {
    console.log(`Doctor OK: ${ALL_LESSONS.length} уроков, 0 проблем.`);
    return 0;
  }

  if (report.invalidMeta.length > 0) {
    console.error('Невалидные meta.json:');
    report.invalidMeta.forEach((m) => console.error(`  - ${m}`));
  }
  if (report.missingFiles.length > 0) {
    console.error('Отсутствующие медиафайлы:');
    report.missingFiles.forEach((m) => console.error(`  - ${m}`));
  }
  if (report.nonCanonicalPaths.length > 0) {
    console.error('Неканоничные имена медиафайлов:');
    report.nonCanonicalPaths.forEach((m) => console.error(`  - ${m}`));
  }
  if (report.orphanedFiles.length > 0) {
    console.error('Файлы в public/lessons/, не привязанные ни к одному meta.json:');
    report.orphanedFiles.forEach((m) => console.error(`  - ${m}`));
  }
  return 1;
}

async function cmdIngest(
  idArg: string | undefined,
  audioArg: string | undefined,
  flags: Record<string, string | boolean | string[]>
): Promise<number> {
  if (!idArg || !audioArg) {
    console.error(
      'Использование: npm run msm -- ingest <id> <audio.wav> [--set N=sec] [--write] [--render] [--force]'
    );
    return 1;
  }

  const res = resolveLesson(ALL_LESSONS, idArg);
  if (!res.ok) {
    console.error(res.error);
    return 1;
  }
  const lesson = res.lesson;

  const absAudioSrc = path.resolve(audioArg);
  if (!fs.existsSync(absAudioSrc)) {
    console.error(`Аудиофайл не найден: ${absAudioSrc}`);
    return 1;
  }

  let overrides: Record<number, number>;
  try {
    overrides = parseManualOverrides(getFlagStrings(flags, 'set'));
  } catch (err) {
    console.error(err instanceof Error ? err.message : String(err));
    return 1;
  }

  const doWrite = hasFlag(flags, 'write');
  const doRender = hasFlag(flags, 'render');
  const force = hasFlag(flags, 'force');

  let duration: number;
  let pauses: ReturnType<typeof detectSilencePauses>;
  try {
    duration = probeAudioDuration(absAudioSrc);
    pauses = detectSilencePauses(absAudioSrc);
  } catch (err) {
    console.error(err instanceof Error ? err.message : String(err));
    return 1;
  }

  const timings = computeRetimedSteps(
    lesson.manifest.steps,
    lesson.manifest.script,
    duration,
    pauses,
    overrides
  );

  console.log(
    `Урок: ${lesson.manifest.id} (${lesson.code}) | Аудио: ${duration.toFixed(2)}с | Найдено пауз: ${pauses.length}`
  );
  console.log(' #  ID    START    END      DUR     ЗАГОЛОВОК');
  console.log('---------------------------------------------------------------');
  for (let i = 0; i < timings.length; i++) {
    const t = timings[i];
    const step = lesson.manifest.steps[i];
    const dur = (t.endTime - t.startTime).toFixed(2);
    const title = `${step.headlineWhite} ${step.headlineAccent}`.trim();
    console.log(
      `${String(i + 1).padStart(2)}  ${t.id.padEnd(4)}  ${t.startTime.toFixed(2).padStart(6)}с  ${t.endTime.toFixed(2).padStart(6)}с  ${dur.padStart(5)}с  ${title}`
    );
  }

  if (!doWrite && !doRender) {
    console.log(
      '\nРежим предпросмотра (dry-run). Добавьте --write чтобы сохранить тайминги, прикрепить аудио и отрендерить кадры, или --write --render для сборки MP4.'
    );
    return 0;
  }

  // 1. Attach audio into canonical path (skip copy if already canonical)
  const audioExt = path.extname(absAudioSrc).replace(/^\./, '').toLowerCase() || 'wav';
  const relVoice = canonicalMediaPath(lesson.subject, lesson.module, lesson.slug, 'voice', audioExt);
  const absVoice = path.join(PUBLIC_DIR, relVoice);

  let updatedMeta: LessonMeta = structuredClone(lesson.meta);
  if (path.resolve(absAudioSrc) !== path.resolve(absVoice)) {
    const attachRes = attachMediaToLesson(lesson, { voice: absAudioSrc }, force);
    if (!attachRes.ok) {
      console.error(attachRes.error);
      return 1;
    }
    updatedMeta = JSON.parse(fs.readFileSync(metaFilePath(lesson), 'utf8')) as LessonMeta;
    console.log(`Аудио прикреплено: ${relVoice}`);
  } else {
    updatedMeta.audio = relVoice;
    updatedMeta.status = nextStatusAfterAttach(updatedMeta.status, 'voice');
    saveMeta(lesson, updatedMeta);
    console.log(`Аудио уже на каноничном пути: ${relVoice}`);
  }

  // Build updated manifest for compilation/stills/render
  const updatedManifest: ScenarioManifest = {
    ...lesson.manifest,
    audioUrl: `/${relVoice}`,
    steps: lesson.manifest.steps.map((s, idx) => ({
      ...s,
      startTime: timings[idx].startTime,
      endTime: timings[idx].endTime,
    })),
  };

  // 2. Surgically update lesson.ts + render 3 stills per step when --write is set
  if (doWrite) {
    const lessonPath = lessonFilePath(lesson);
    const oldSrc = fs.readFileSync(lessonPath, 'utf8');
    const newSrc = applyStepTimingsToLessonSource(oldSrc, timings);
    fs.writeFileSync(lessonPath, newSrc, 'utf8');
    console.log(`Обновлены тайминги: ${path.relative(REPO_ROOT, lessonPath)}`);

    const tl = compileManifest(updatedManifest);
    const stillsDir = path.resolve(
      getFlagString(flags, 'out') ?? 'out',
      `${lesson.subject}-${lesson.slug}`,
      'stills'
    );
    const stills = renderStepStills(tl, stillsDir);
    console.log(`Отрендерено контрольных кадров: ${stills.length} -> ${stillsDir}`);
  }

  // 3. Render MP4 into canonical path when --render is set
  if (doRender) {
    const relVideo = canonicalMediaPath(lesson.subject, lesson.module, lesson.slug, 'video', 'mp4');
    const absVideo = path.join(PUBLIC_DIR, relVideo);
    if (fs.existsSync(absVideo)) {
      if (!force) {
        console.error(
          `Видео уже существует: ${relVideo}. Добавьте --force для замены (старый файл сохранится с суффиксом .old-<дата>).`
        );
        return 1;
      }
      const backup = backupPathForFile(absVideo);
      fs.renameSync(absVideo, backup);
      console.log(`Архивировано старое видео: ${path.relative(PUBLIC_DIR, backup)}`);
    }

    const tl = compileManifest(updatedManifest);
    console.log(`Рендеринг MP4 (${Math.ceil(tl.duration * 30)} кадров) -> ${relVideo} ...`);
    await renderVideoMp4(tl, absVideo, absVoice);

    updatedMeta.video = relVideo;
    updatedMeta.status = nextStatusAfterAttach(updatedMeta.status, 'video');
    saveMeta(lesson, updatedMeta);
    console.log(`Готово: ${relVideo} (status=${updatedMeta.status})`);
  }

  return 0;
}

function printHelp(): void {
  console.log(`Math Motion Studio CLI (msm)

Команды:
  npm run msm -- catalog
  npm run msm -- list [subject]
  npm run msm -- check [id]
  npm run msm -- new <subject>/<module>/<NN-slug> --title "..." --expr "..."
  npm run msm -- pack <id> [--out out]
  npm run msm -- pack-module <subject>/<module> [--out out]
  npm run msm -- attach <id> [--audio f] [--video f] [--poster f] [--force]
  npm run msm -- status <id> [draft|voiced|rendered|published] [--tiktok URL]
  npm run msm -- doctor
  npm run msm -- ingest <id> <audio.wav> [--set N=sec] [--write] [--render] [--force]
`);
}

async function main(): Promise<void> {
  const { command, positional, flags } = parseCliArgs(process.argv.slice(2));
  let exitCode = 0;

  switch (command) {
    case 'catalog': {
      const res = writeCatalogFile(REPO_ROOT);
      console.log(`Generated ${res.filePath} (${res.count} lessons)`);
      break;
    }
    case 'list':
      exitCode = cmdList(positional[0]);
      break;
    case 'check':
      exitCode = cmdCheck(positional[0]);
      break;
    case 'new':
      exitCode = cmdNew(
        positional[0],
        getFlagString(flags, 'title'),
        getFlagString(flags, 'expr'),
        getFlagString(flags, 'code'),
        getFlagString(flags, 'topic')
      );
      break;
    case 'pack':
      exitCode = cmdPack(positional[0], getFlagString(flags, 'out') ?? 'out');
      break;
    case 'pack-module':
      exitCode = cmdPackModule(positional[0], getFlagString(flags, 'out') ?? 'out');
      break;
    case 'attach':
      exitCode = cmdAttach(positional[0], flags);
      break;
    case 'status':
      exitCode = cmdStatus(positional[0], positional[1], flags);
      break;
    case 'doctor':
      exitCode = cmdDoctor();
      break;
    case 'ingest':
      exitCode = await cmdIngest(positional[0], positional[1], flags);
      break;
    default:
      printHelp();
      exitCode = command === 'help' || command === '--help' ? 0 : 1;
  }

  process.exit(exitCode);
}

main();

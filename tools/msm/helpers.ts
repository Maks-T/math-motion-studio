import fs from 'node:fs';
import path from 'node:path';
import type { SubjectId } from '../../src/core/dsl';
import {
  isCanonicalMediaPath,
  LessonDefinition,
  LessonMetaSchema,
  LessonStatus,
  MediaKind,
} from '../../src/core/metaSchema';
import { getTheme, ThemeId } from '../../src/themes';

export interface BrandConfig {
  channel: string;
  tagline: string;
  fixedHashtags: string[];
  subjectHashtags: Record<string, string[]>;
}

export interface ParsedCliArgs {
  command: string;
  positional: string[];
  flags: Record<string, string | boolean | string[]>;
}

export function parseCliArgs(argv: string[]): ParsedCliArgs {
  const [command = 'help', ...rest] = argv;
  const positional: string[] = [];
  const flags: Record<string, string | boolean | string[]> = {};

  for (let i = 0; i < rest.length; i++) {
    const arg = rest[i];
    if (arg.startsWith('--')) {
      const eqIdx = arg.indexOf('=');
      let key: string;
      let val: string | boolean;
      if (eqIdx !== -1) {
        key = arg.slice(2, eqIdx);
        val = arg.slice(eqIdx + 1);
      } else {
        key = arg.slice(2);
        const next = rest[i + 1];
        if (next !== undefined && !next.startsWith('--')) {
          val = next;
          i++;
        } else {
          val = true;
        }
      }
      const prev = flags[key];
      if (prev === undefined) {
        flags[key] = val;
      } else if (Array.isArray(prev)) {
        prev.push(String(val));
      } else {
        flags[key] = [String(prev), String(val)];
      }
    } else {
      positional.push(arg);
    }
  }

  return { command, positional, flags };
}

export function getFlagString(
  flags: ParsedCliArgs['flags'],
  name: string
): string | undefined {
  const v = flags[name];
  if (typeof v === 'string') return v;
  if (Array.isArray(v) && v.length > 0) return v[v.length - 1];
  return undefined;
}

export function getFlagStrings(flags: ParsedCliArgs['flags'], name: string): string[] {
  const v = flags[name];
  if (typeof v === 'string') return [v];
  if (Array.isArray(v)) return v;
  return [];
}

export function hasFlag(flags: ParsedCliArgs['flags'], name: string): boolean {
  return Boolean(flags[name]);
}

export function renderTemplate(template: string, vars: Record<string, string>): string {
  return template.replace(/\{\{(\w+)\}\}/g, (_match, key: string) => vars[key] ?? '');
}

export function splitHeadline(
  title: string,
  firstStep?: { headlineWhite?: string; headlineAccent?: string }
): [string, string] {
  if (firstStep?.headlineWhite && firstStep?.headlineAccent) {
    return [firstStep.headlineWhite.toUpperCase(), firstStep.headlineAccent.toUpperCase()];
  }
  const clean = title.replace(/[:!?.,]+$/, '').trim().toUpperCase();
  const words = clean.split(/\s+/).filter(Boolean);
  if (words.length <= 1) return [clean, ''];
  const mid = Math.ceil(words.length / 2);
  return [words.slice(0, mid).join(' '), words.slice(mid).join(' ')];
}

const ACCENT_NAMES: Record<ThemeId, string> = {
  'neon-lime': 'электрический лайм',
  'neon-mint': 'электрическая мята',
  'neon-blue': 'электрический голубой',
};

export function getThemeAccentInfo(themeId: ThemeId): {
  accentHex: string;
  accentName: string;
  secondaryHex: string;
  warmHex: string;
  bgHex: string;
} {
  const theme = getTheme(themeId);
  return {
    accentHex: theme.colors.lime,
    accentName: ACCENT_NAMES[themeId] ?? theme.label,
    secondaryHex: theme.colors.purple,
    warmHex: theme.colors.orange,
    bgHex: theme.bgCenter,
  };
}

export function buildHashtags(
  brand: BrandConfig,
  subject: SubjectId,
  lessonTags: string[]
): string {
  const seen = new Set<string>();
  const ordered: string[] = [];
  const all = [
    ...brand.fixedHashtags,
    ...(brand.subjectHashtags[subject] ?? []),
    ...lessonTags,
  ];
  for (const raw of all) {
    const clean = raw.replace(/^#+/, '').trim().toLowerCase();
    if (!clean || seen.has(clean)) continue;
    seen.add(clean);
    ordered.push(`#${clean}`);
  }
  return ordered.join(' ');
}

export function resolveLesson(
  lessons: LessonDefinition[],
  query: string
): { ok: true; lesson: LessonDefinition } | { ok: false; error: string } {
  const q = query.trim();
  const byIdOrSlug = lessons.filter((l) => l.manifest.id === q || l.slug === q);
  if (byIdOrSlug.length === 1) {
    return { ok: true, lesson: byIdOrSlug[0] };
  }
  if (byIdOrSlug.length > 1) {
    return {
      ok: false,
      error: `Неоднозначный идентификатор "${q}": найдено ${byIdOrSlug.map((l) => l.manifest.id).join(', ')}`,
    };
  }

  const byCode = lessons.filter((l) => l.code === q);
  if (byCode.length === 1) {
    return { ok: true, lesson: byCode[0] };
  }
  if (byCode.length > 1) {
    return {
      ok: false,
      error: `Код "${q}" совпадает с несколькими уроками (${byCode
        .map((l) => `${l.subject}/${l.manifest.id}`)
        .join(', ')}). Укажите полный id.`,
    };
  }

  return { ok: false, error: `Урок "${q}" не найден в каталоге.` };
}

export function backupPathForFile(existingFile: string, date: Date = new Date()): string {
  const stamp = date.toISOString().slice(0, 10);
  const ext = path.extname(existingFile);
  const base = existingFile.slice(0, existingFile.length - ext.length);
  let candidate = `${base}.old-${stamp}${ext}`;
  let idx = 2;
  while (fs.existsSync(candidate)) {
    candidate = `${base}.old-${stamp}-${idx}${ext}`;
    idx++;
  }
  return candidate;
}

export function nextStatusAfterAttach(
  current: LessonStatus,
  kind: MediaKind
): LessonStatus {
  if (current === 'published') return 'published';
  if (kind === 'video') return 'rendered';
  if (kind === 'voice' && current === 'draft') return 'voiced';
  return current;
}

export interface DoctorReport {
  invalidMeta: string[];
  missingFiles: string[];
  nonCanonicalPaths: string[];
  orphanedFiles: string[];
}

function walkFiles(dir: string, out: string[]): void {
  if (!fs.existsSync(dir)) return;
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      walkFiles(full, out);
    } else if (entry.isFile()) {
      out.push(full);
    }
  }
}

export function runDoctorAudit(
  lessons: LessonDefinition[],
  publicDir: string
): DoctorReport {
  const invalidMeta: string[] = [];
  const missingFiles: string[] = [];
  const nonCanonicalPaths: string[] = [];
  const referencedAbs = new Set<string>();

  const fieldToKind: Record<'audio' | 'video' | 'poster', MediaKind> = {
    audio: 'voice',
    video: 'video',
    poster: 'poster',
  };

  for (const lesson of lessons) {
    const parsed = LessonMetaSchema.safeParse(lesson.meta);
    if (!parsed.success) {
      invalidMeta.push(
        `${lesson.manifest.id}: ${parsed.error.issues.map((i) => `${i.path.join('.')}: ${i.message}`).join('; ')}`
      );
    }

    for (const field of ['audio', 'video', 'poster'] as const) {
      const rel = lesson.meta[field];
      if (rel === null) continue;
      if (!isCanonicalMediaPath(rel, lesson.subject, lesson.module, lesson.slug, fieldToKind[field])) {
        nonCanonicalPaths.push(`${lesson.manifest.id} (${field}): ${rel}`);
      }
      const abs = path.resolve(publicDir, rel);
      referencedAbs.add(abs);
      if (!fs.existsSync(abs)) {
        missingFiles.push(`${lesson.manifest.id} (${field}): ${rel}`);
      }
    }
  }

  const lessonsMediaDir = path.join(publicDir, 'lessons');
  const diskFiles: string[] = [];
  walkFiles(lessonsMediaDir, diskFiles);

  const orphanedFiles: string[] = [];
  for (const abs of diskFiles) {
    const base = path.basename(abs);
    if (base === '.gitkeep' || /\.old-\d{4}-\d{2}-\d{2}/.test(base)) continue;
    if (!referencedAbs.has(path.resolve(abs))) {
      orphanedFiles.push(path.relative(publicDir, abs).split(path.sep).join('/'));
    }
  }

  return { invalidMeta, missingFiles, nonCanonicalPaths, orphanedFiles };
}

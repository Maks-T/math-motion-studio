import './subjects/register';
import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import assert from 'node:assert/strict';
import { ALL_LESSONS, SCRIPT_LIBRARY } from './catalog';
import { getSubject } from './core/plugin';
import { isCanonicalMediaPath, LessonMetaSchema, MediaKind } from './core/metaSchema';
import { generateCatalogSource } from '../tools/msm/catalog.mts';

test('catalog.generated.ts is up to date with src/content', () => {
  const actual = fs.readFileSync(path.resolve('src/catalog.generated.ts'), 'utf8');
  const expected = generateCatalogSource(process.cwd());
  assert.equal(
    actual,
    expected,
    'src/catalog.generated.ts is stale — run "npm run catalog" to regenerate it.'
  );
});

test('all lessons have unique ids, unique codes per subject, and valid modules', () => {
  const seenIds = new Set<string>();
  const seenCodesBySubject = new Map<string, Set<string>>();

  assert.equal(ALL_LESSONS.length, SCRIPT_LIBRARY.length);
  assert.ok(ALL_LESSONS.length >= 19, 'Expected at least 19 lessons in catalog');

  for (const lesson of ALL_LESSONS) {
    assert.ok(!seenIds.has(lesson.manifest.id), `Duplicate manifest.id: ${lesson.manifest.id}`);
    seenIds.add(lesson.manifest.id);

    const subjectCodes = seenCodesBySubject.get(lesson.subject) ?? new Set<string>();
    assert.ok(
      !subjectCodes.has(lesson.code),
      `Duplicate code "${lesson.code}" in subject "${lesson.subject}"`
    );
    subjectCodes.add(lesson.code);
    seenCodesBySubject.set(lesson.subject, subjectCodes);

    const plugin = getSubject(lesson.subject);
    const validModules = new Set(plugin.modules.map((m) => m.id));
    assert.ok(
      validModules.has(lesson.module),
      `Lesson "${lesson.manifest.id}" references unknown module "${lesson.module}" for subject "${lesson.subject}"`
    );
  }
});

test('every lesson meta.json matches LessonMetaSchema and referenced media files exist with canonical names', () => {
  const fieldToKind: Record<'audio' | 'video' | 'poster', MediaKind> = {
    audio: 'voice',
    video: 'video',
    poster: 'poster',
  };

  for (const lesson of ALL_LESSONS) {
    const parsed = LessonMetaSchema.safeParse(lesson.meta);
    assert.ok(
      parsed.success,
      `Invalid meta.json for ${lesson.manifest.id}: ${parsed.success ? '' : JSON.stringify(parsed.error.issues)}`
    );

    for (const field of ['audio', 'video', 'poster'] as const) {
      const rel = lesson.meta[field];
      if (rel !== null) {
        assert.ok(
          isCanonicalMediaPath(rel, lesson.subject, lesson.module, lesson.slug, fieldToKind[field]),
          `Non-canonical ${field} path for ${lesson.manifest.id}: "${rel}"`
        );
        const full = path.resolve('public', rel);
        assert.ok(
          fs.existsSync(full),
          `Missing ${field} file for ${lesson.manifest.id}: expected ${full}`
        );
      }
    }
  }
});

test('chemistry voiceover scripts TTS hygiene check (soft warnings)', () => {
  const rawFormulaPattern = /\b(?:Mr|Ar|Al|Fe|SO|CO|PO|H2O|H₂O|H₂SO₄|SO₃|SO₂|P₂O₅|CO₂)\b|[₀₁₂₃₄₅₆₇₈₉]|[0-9]/;
  for (const lesson of ALL_LESSONS) {
    if (lesson.subject !== 'chemistry') continue;
    const match = lesson.manifest.script.match(rawFormulaPattern);
    if (match) {
      console.warn(
        `[TTS warning] ${lesson.manifest.id}: script contains "${match[0]}" (consider spelling out in Russian for TTS)`
      );
    }
  }
});

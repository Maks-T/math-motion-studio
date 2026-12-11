import '../../src/subjects/register';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import test from 'node:test';
import assert from 'node:assert/strict';
import { ALL_LESSONS } from '../../src/catalog';
import { isCanonicalMediaPath } from '../../src/core/metaSchema';
import {
  backupPathForFile,
  buildHashtags,
  getThemeAccentInfo,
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
  parseManualOverrides,
  parseSilencedetectOutput,
} from './ingest';
import type { ScenarioStep } from '../../src/core/dsl';

test('renderTemplate substitutes all placeholders cleanly', () => {
  const out = renderTemplate('Hello {{code}}: {{title}} ({{missing}})', {
    code: '08',
    title: 'Подобные',
  });
  assert.equal(out, 'Hello 08: Подобные ()');
});

test('getThemeAccentInfo returns distinct accents for lime, mint, and blue themes', () => {
  const alg = getThemeAccentInfo('neon-lime');
  const chem = getThemeAccentInfo('neon-mint');
  const phys = getThemeAccentInfo('neon-blue');
  assert.equal(alg.accentHex, '#D4F32A');
  assert.equal(chem.accentHex, '#2EE6B8');
  assert.equal(phys.accentHex, '#38BDF8');
});

test('splitHeadline prefers first step headline and falls back to balanced title split', () => {
  assert.deepEqual(
    splitHeadline('Ignored', { headlineWhite: 'МИНУС ПЕРЕД', headlineAccent: 'СКОБКОЙ' }),
    ['МИНУС ПЕРЕД', 'СКОБКОЙ']
  );
  assert.deepEqual(splitHeadline('Закон Ома для участка цепи'), [
    'ЗАКОН ОМА ДЛЯ',
    'УЧАСТКА ЦЕПИ',
  ]);
});

test('buildHashtags deduplicates hashtags across brand, subject, and lesson tags', () => {
  const tags = buildHashtags(
    {
      channel: 'Maks-T',
      tagline: 'test',
      fixedHashtags: ['школа', 'разборшколы'],
      subjectHashtags: { algebra: ['алгебра', '7класс'] },
    },
    'algebra',
    ['алгебра', 'подобные', '#7класс']
  );
  assert.equal(tags, '#школа #разборшколы #алгебра #7класс #подобные');
});

test('resolveLesson resolves by id, slug, and unique code', () => {
  const byCode = resolveLesson(ALL_LESSONS, '08');
  assert.equal(byCode.ok, true);
  if (byCode.ok) assert.equal(byCode.lesson.manifest.id, '08-podobnye-slagaemye-koeff-1');

  const byId = resolveLesson(ALL_LESSONS, 'chem-04-mr-al2so43');
  assert.equal(byId.ok, true);
  if (byId.ok) assert.equal(byId.lesson.code, 'Х-01');

  const missing = resolveLesson(ALL_LESSONS, 'non-existent-id');
  assert.equal(missing.ok, false);
});

test('nextStatusAfterAttach advances draft -> voiced -> rendered without downgrading published', () => {
  assert.equal(nextStatusAfterAttach('draft', 'voice'), 'voiced');
  assert.equal(nextStatusAfterAttach('draft', 'video'), 'rendered');
  assert.equal(nextStatusAfterAttach('voiced', 'video'), 'rendered');
  assert.equal(nextStatusAfterAttach('rendered', 'voice'), 'rendered');
  assert.equal(nextStatusAfterAttach('published', 'video'), 'published');
});

test('canonical media path rules and doctor orphan/missing detection work properly', () => {
  assert.equal(
    isCanonicalMediaPath(
      'lessons/algebra/like-terms/08-podobnye-slagaemye-koeff-1/08-podobnye-slagaemye-koeff-1.voice.wav',
      'algebra',
      'like-terms',
      '08-podobnye-slagaemye-koeff-1',
      'voice'
    ),
    true
  );
  assert.equal(
    isCanonicalMediaPath(
      'assets/aistudio/algebra-05.mp4',
      'algebra',
      'multiplication',
      '05-umnozhenie-na-skobku-so-znakom',
      'video'
    ),
    false
  );

  // Doctor on real workspace should report 0 issues
  const realReport = runDoctorAudit(ALL_LESSONS, path.resolve('public'));
  assert.equal(realReport.invalidMeta.length, 0);
  assert.equal(realReport.missingFiles.length, 0);
  assert.equal(realReport.nonCanonicalPaths.length, 0);
  assert.equal(realReport.orphanedFiles.length, 0);

  // Doctor catches orphan files in temp dir
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'msm-doctor-'));
  try {
    const orphanDir = path.join(tmp, 'lessons/algebra/like-terms/orphan');
    fs.mkdirSync(orphanDir, { recursive: true });
    fs.writeFileSync(path.join(orphanDir, 'stray.mp4'), 'test');
    const tmpReport = runDoctorAudit([], tmp);
    assert.deepEqual(tmpReport.orphanedFiles, ['lessons/algebra/like-terms/orphan/stray.mp4']);
  } finally {
    fs.rmSync(tmp, { recursive: true, force: true });
  }
});

test('parseCliArgs handles flags, repeated flags, and positional arguments', () => {
  const parsed = parseCliArgs([
    'ingest',
    '08',
    'voice.wav',
    '--set',
    '2=5.4',
    '--set',
    '4=12.1',
    '--write',
  ]);
  assert.equal(parsed.command, 'ingest');
  assert.deepEqual(parsed.positional, ['08', 'voice.wav']);
  assert.deepEqual(parsed.flags.set, ['2=5.4', '4=12.1']);
  assert.equal(parsed.flags.write, true);
});

test('backupPathForFile appends dated .old suffix cleanly', () => {
  const p = backupPathForFile('/tmp/nonexistent-demo.video.mp4', new Date('2026-04-12T00:00:00Z'));
  assert.equal(p, '/tmp/nonexistent-demo.video.old-2026-04-12.mp4');
});

test('parseSilencedetectOutput extracts start/end pairs from ffmpeg stderr', () => {
  const sample = `
[silencedetect @ 0x1] silence_start: 3.10
[silencedetect @ 0x1] silence_end: 3.65 | silence_duration: 0.55
[silencedetect @ 0x1] silence_start: 9.20
[silencedetect @ 0x1] silence_end: 9.80 | silence_duration: 0.60
`;
  assert.deepEqual(parseSilencedetectOutput(sample), [
    { start: 3.1, end: 3.65 },
    { start: 9.2, end: 9.8 },
  ]);
});

test('parseManualOverrides parses valid --set flags and rejects malformed ones', () => {
  assert.deepEqual(parseManualOverrides(['2=5.4', '4=12.1']), { 2: 5.4, 4: 12.1 });
  assert.throws(() => parseManualOverrides(['bad']));
  assert.throws(() => parseManualOverrides(['0=2.0']));
});

test('computeRetimedSteps aligns pauses via DP and applies manual --set overrides monotonically', () => {
  const mkStep = (id: string, startTime: number, endTime: number): ScenarioStep => ({
    id,
    startTime,
    endTime,
    triggerWord: id,
    headlineWhite: 'A',
    headlineAccent: 'B',
    accentMode: 'lime',
    action: 'intro',
    transitionStyle: 'fade',
    caption: '',
    captionAccent: '',
  });
  const steps = [mkStep('s1', 0, 4), mkStep('s2', 4, 8), mkStep('s3', 8, 12)];
  const script = 'Первый абзац текста.\n\nВторой абзац текста.\n\nТретий абзац текста.';
  const pauses = [
    { start: 3.5, end: 4.1 },
    { start: 7.4, end: 8.05 },
  ];

  const auto = computeRetimedSteps(steps, script, 12.0, pauses);
  assert.deepEqual(auto, [
    { id: 's1', startTime: 0, endTime: 4.05 },
    { id: 's2', startTime: 4.05, endTime: 8 },
    { id: 's3', startTime: 8, endTime: 12 },
  ]);

  const overridden = computeRetimedSteps(steps, script, 12.0, pauses, { 2: 5.25 });
  assert.deepEqual(overridden, [
    { id: 's1', startTime: 0, endTime: 5.25 },
    { id: 's2', startTime: 5.25, endTime: 8 },
    { id: 's3', startTime: 8, endTime: 12 },
  ]);
});

test('applyStepTimingsToLessonSource surgically updates startTime, endTime, and durationSec only', () => {
  const src = `export const demo = {
  steps: [
    {
      id: 's1',
      startTime: 0.0,
      endTime: 3.0,
      caption: 'Привет',
    },
    {
      id: 's2',
      startTime: 3.0,
      endTime: 6.5,
      caption: 'Пока',
    },
  ],
};
export const lesson = {
  durationSec: 6.5,
};
`;
  const updated = applyStepTimingsToLessonSource(src, [
    { id: 's1', startTime: 0, endTime: 4.15 },
    { id: 's2', startTime: 4.15, endTime: 9.8 },
  ]);
  assert.match(updated, /id: 's1',\s*startTime: 0\.00,\s*endTime: 4\.15,/);
  assert.match(updated, /id: 's2',\s*startTime: 4\.15,\s*endTime: 9\.80,/);
  assert.match(updated, /durationSec: 9\.80,/);
  assert.match(updated, /caption: 'Привет',/);
});

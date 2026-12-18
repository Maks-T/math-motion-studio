import './subjects/register';
import test from 'node:test';
import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { compileManifest, evaluateTimelineAt } from './core/compiler';
import { SCRIPT_LIBRARY } from './catalog';

const GOLDEN_PATH = path.resolve(process.cwd(), 'src/__golden__/timelines.json');
const EXCLUDED_KEYS = new Set(['script', 'audioUrl', 'referenceVideoUrl']);

interface LessonGoldenEntry {
  code: string;
  subject: string;
  duration: number;
  stepCount: number;
  timelineSha256: string;
  framesSha256: string;
}

interface GoldenTimelinesSnapshot {
  order: string[];
  lessons: Record<string, LessonGoldenEntry>;
}

function normalizeForHash(value: unknown): unknown {
  if (value === null || typeof value !== 'object') {
    if (typeof value === 'number' && Object.is(value, -0)) return 0;
    return value;
  }
  if (Array.isArray(value)) {
    return value.map((item) => normalizeForHash(item));
  }
  const obj = value as Record<string, unknown>;
  const sorted: Record<string, unknown> = {};
  for (const key of Object.keys(obj).sort()) {
    if (EXCLUDED_KEYS.has(key)) continue;
    const v = obj[key];
    if (v === undefined) continue;
    sorted[key] = normalizeForHash(v);
  }
  return sorted;
}

function sha256Canonical(value: unknown): string {
  const json = JSON.stringify(normalizeForHash(value));
  return crypto.createHash('sha256').update(json).digest('hex');
}

function computeGoldenSnapshot(): GoldenTimelinesSnapshot {
  const order: string[] = [];
  const lessons: Record<string, LessonGoldenEntry> = {};

  for (const item of SCRIPT_LIBRARY) {
    const timeline = compileManifest(item.manifest);
    const sampleTimes: number[] = [0];
    for (const cs of timeline.compiledSteps) {
      sampleTimes.push((cs.step.startTime + cs.step.endTime) / 2);
    }
    sampleTimes.push(timeline.duration);

    const sampledFrames = sampleTimes.map((t) => evaluateTimelineAt(timeline, t));

    order.push(item.manifest.id);
    lessons[item.manifest.id] = {
      code: item.code,
      subject: item.subject,
      duration: timeline.duration,
      stepCount: timeline.compiledSteps.length,
      timelineSha256: sha256Canonical(timeline),
      framesSha256: sha256Canonical(sampledFrames),
    };
  }

  return { order, lessons };
}

test('golden timelines match snapshot for all catalog lessons', () => {
  const actual = computeGoldenSnapshot();

  if (process.env.UPDATE_GOLDEN === '1') {
    fs.mkdirSync(path.dirname(GOLDEN_PATH), { recursive: true });
    fs.writeFileSync(GOLDEN_PATH, `${JSON.stringify(actual, null, 2)}\n`, 'utf8');
  }

  assert.ok(
    fs.existsSync(GOLDEN_PATH),
    `Golden snapshot missing at ${GOLDEN_PATH}. Generate once with UPDATE_GOLDEN=1 npm test.`
  );

  const expected = JSON.parse(fs.readFileSync(GOLDEN_PATH, 'utf8')) as GoldenTimelinesSnapshot;
  assert.deepEqual(actual.order, expected.order, 'SCRIPT_LIBRARY lesson order changed');
  assert.ok(actual.order.length >= 19, 'Expected at least 19 lessons in SCRIPT_LIBRARY');

  for (const id of expected.order) {
    assert.deepEqual(
      actual.lessons[id],
      expected.lessons[id],
      `Golden timeline mismatch for lesson "${id}"`
    );
  }
});

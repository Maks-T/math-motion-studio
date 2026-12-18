import test from 'node:test';
import assert from 'node:assert/strict';
import {
  DEFAULT_POSTER_DURATION_SEC,
  getPosterIntroDuration,
  ScenarioManifest,
} from './dsl';
import { resolveManifestMedia } from './metaSchema';
import {
  computeManifestFingerprint,
  resolveStoredManifest,
  serializeStoredManifest,
} from './storage';

const makeLesson = (
  endTime = 116,
  overrides: Partial<ScenarioManifest> = {}
): ScenarioManifest => ({
  id: '14-kvadrat-raznosti-lovushka',
  title: 'Квадрат разности',
  subject: 'algebra',
  category: 'Алгебра',
  baseExpression: '(x - b + 1)²',
  script: 'Текст урока',
  steps: [
    {
      id: 'f1',
      startTime: 0,
      endTime,
      triggerWord: 'старт',
      headlineWhite: 'ШАГ',
      headlineAccent: 'ОДИН',
      accentMode: 'lime',
      action: 'intro',
      transitionStyle: 'fade',
      cards: [],
      caption: 'Описание',
    },
  ],
  ...overrides,
});

const fallbackLesson = makeLesson(30, { id: 'fallback-lesson', title: 'Fallback' });

test('legacy v2 cached draft without audio automatically refreshes to updated catalog lesson', () => {
  const staleDraft = makeLesson(116, { audioUrl: undefined });
  const updatedCatalog = makeLesson(264.99, {
    audioUrl: '/lessons/algebra/14.voice.wav',
  });

  const resolved = resolveStoredManifest(
    JSON.stringify(staleDraft),
    [updatedCatalog],
    fallbackLesson
  );

  assert.equal(resolved.steps[0].endTime, 264.99);
  assert.equal(resolved.audioUrl, '/lessons/algebra/14.voice.wav');
});

test('v3 cache refreshes when catalog lesson changes (e.g. new audio attached or retimed)', () => {
  const oldCatalog = makeLesson(116, { audioUrl: undefined });
  const saved = serializeStoredManifest(oldCatalog, [oldCatalog]);

  const newCatalog = makeLesson(264.99, {
    audioUrl: '/lessons/algebra/14.voice.wav',
  });

  const resolved = resolveStoredManifest(saved, [newCatalog], fallbackLesson);
  assert.equal(resolved.steps[0].endTime, 264.99);
  assert.equal(resolved.audioUrl, '/lessons/algebra/14.voice.wav');
});

test('v3 cache refreshes when a poster is newly attached to a catalog lesson', () => {
  const oldCatalog = makeLesson(264.99, {
    audioUrl: '/lessons/algebra/14.voice.wav',
    posterUrl: undefined,
  });
  const saved = serializeStoredManifest(oldCatalog, [oldCatalog]);

  const newCatalog = makeLesson(264.99, {
    audioUrl: '/lessons/algebra/14.voice.wav',
    posterUrl: '/lessons/algebra/14.poster.jpg',
    posterDurationSec: DEFAULT_POSTER_DURATION_SEC,
  });

  const resolved = resolveStoredManifest(saved, [newCatalog], fallbackLesson);
  assert.equal(resolved.posterUrl, '/lessons/algebra/14.poster.jpg');
  assert.equal(resolved.posterDurationSec, DEFAULT_POSTER_DURATION_SEC);
});

test('v3 cache preserves user studio edits when underlying catalog lesson is unchanged', () => {
  const catalogLesson = makeLesson(264.99, {
    audioUrl: '/lessons/algebra/14.voice.wav',
  });
  const userEdited = makeLesson(264.99, {
    audioUrl: '/lessons/algebra/14.voice.wav',
    title: 'Моя правка заголовка',
  });

  const saved = serializeStoredManifest(userEdited, [catalogLesson]);
  const resolved = resolveStoredManifest(saved, [catalogLesson], fallbackLesson);

  assert.equal(resolved.title, 'Моя правка заголовка');
  assert.equal(
    computeManifestFingerprint(catalogLesson) !== computeManifestFingerprint(userEdited),
    true
  );
});

test('custom non-catalog scenario is preserved across reloads', () => {
  const custom = makeLesson(45, { id: 'custom-ai-director-1', title: 'Свой урок' });
  const saved = serializeStoredManifest(custom, [fallbackLesson]);
  const resolved = resolveStoredManifest(saved, [fallbackLesson], fallbackLesson);

  assert.equal(resolved.id, 'custom-ai-director-1');
  assert.equal(resolved.title, 'Свой урок');
});

test('getPosterIntroDuration enforces defaults, zero disable, absent poster, and upper bound', () => {
  assert.equal(getPosterIntroDuration({}), 0);
  assert.equal(getPosterIntroDuration({ posterDurationSec: 2 }), 0);
  assert.equal(
    getPosterIntroDuration({ posterUrl: '/lessons/14.poster.jpg' }),
    DEFAULT_POSTER_DURATION_SEC
  );
  assert.equal(
    getPosterIntroDuration({ posterUrl: '/lessons/14.poster.jpg', posterDurationSec: 0 }),
    0
  );
  assert.equal(
    getPosterIntroDuration({ posterUrl: '/lessons/14.poster.jpg', posterDurationSec: 2 }),
    2
  );
  assert.equal(
    getPosterIntroDuration({ posterUrl: '/lessons/14.poster.jpg', posterDurationSec: 12 }),
    5
  );
});

test('resolveManifestMedia resolves posterUrl and default posterDurationSec when poster is set', () => {
  const withoutPoster = resolveManifestMedia({
    audio: 'lessons/algebra/14.voice.wav',
    video: null,
    poster: null,
  });
  assert.equal(withoutPoster.audioUrl, '/lessons/algebra/14.voice.wav');
  assert.equal(withoutPoster.posterUrl, undefined);
  assert.equal(withoutPoster.posterDurationSec, undefined);

  const withPoster = resolveManifestMedia({
    audio: 'lessons/algebra/14.voice.wav',
    video: null,
    poster: 'lessons/algebra/14.poster.jpg',
  });
  assert.equal(withPoster.posterUrl, '/lessons/algebra/14.poster.jpg');
  assert.equal(withPoster.posterDurationSec, DEFAULT_POSTER_DURATION_SEC);
});

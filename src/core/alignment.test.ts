import test from 'node:test';
import assert from 'node:assert/strict';
import {
  computeWaveformPeaks,
  detectSpeechSegments,
  alignStepsToAudio,
  buildTimestampsJson,
} from './alignment';
import { PRESET_02_MINUS_START } from '../catalog';

test('computeWaveformPeaks normalizes amplitudes into 0..1 buckets', () => {
  const samples = new Float32Array([0, 0.25, -0.5, 0.1, 0.5, 0, -0.25, 0]);
  const peaks = computeWaveformPeaks(samples, 4);
  assert.equal(peaks.length, 4);
  assert.equal(Math.max(...peaks), 1);
  assert.ok(peaks.every((p) => p >= 0 && p <= 1));
});

test('detectSpeechSegments isolates voiced bursts separated by silence', () => {
  const sampleRate = 1000;
  // 4 seconds: [0.2..1.0 voiced], [1.0..1.8 silent], [1.8..3.0 voiced]
  const samples = new Float32Array(4000);
  for (let i = 200; i < 1000; i++) samples[i] = Math.sin(i * 0.2) * 0.8;
  for (let i = 1800; i < 3000; i++) samples[i] = Math.sin(i * 0.2) * 0.8;

  const segments = detectSpeechSegments(samples, sampleRate, {
    frameMs: 40,
    minSilenceSec: 0.2,
    minSpeechSec: 0.2,
  });

  assert.equal(segments.length, 2);
  assert.ok(Math.abs(segments[0].startTime - 0.2) < 0.08);
  assert.ok(Math.abs(segments[1].startTime - 1.8) < 0.08);
});

test('alignStepsToAudio produces monotonic steps spanning exact audio duration', () => {
  const steps = PRESET_02_MINUS_START.steps.slice(0, 4);
  const aligned = alignStepsToAudio(steps, 12.0, [
    { startTime: 0.1, endTime: 2.5, energy: 0.6 },
    { startTime: 3.1, endTime: 5.8, energy: 0.7 },
    { startTime: 6.2, endTime: 8.9, energy: 0.6 },
    { startTime: 9.2, endTime: 11.8, energy: 0.65 },
  ]);

  assert.equal(aligned.length, 4);
  assert.equal(aligned[0].startTime, 0);
  assert.equal(aligned[aligned.length - 1].endTime, 12);
  for (let i = 0; i < aligned.length; i++) {
    assert.ok(aligned[i].endTime > aligned[i].startTime);
    if (i > 0) {
      assert.equal(aligned[i].startTime, aligned[i - 1].endTime);
    }
  }
});

test('buildTimestampsJson formats clean entries for export', () => {
  const payload = buildTimestampsJson(PRESET_02_MINUS_START.steps.slice(0, 2));
  assert.equal(payload.entries.length, 2);
  assert.equal(payload.entries[0].stepId, 'm1');
  assert.ok(payload.entries[0].headline.includes('МИНУС'));
});
